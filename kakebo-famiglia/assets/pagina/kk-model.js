const K = window.KAKEBO = window.KAKEBO || {};
const KKCATS = ['Sopravvivenza','Cultura e tempo libero','Extra e imprevisti','Piaceri e svago'];
window.KK_GROUPS = KKCATS.concat(['Non dettagliate']);
K.CATS = KKCATS; K.GROUPS = window.KK_GROUPS;
const spesa = (r) => r.tipo === 'Uscita' || r.tipo === 'Rimborso (storno)';
const uscita = (r) => spesa(r) || r.tipo === 'Uscita non dettagliata';
const gruppo = (r) => spesa(r) ? r.kakebo : (r.tipo === 'Uscita non dettagliata' ? 'Non dettagliate' : null);
function periodi(rows, inizio){
  const last = rows.reduce((m,r)=> r.data > m ? r.data : m, '');
  let mesi = Array.from(new Set(rows.map(r=>r.mese))).sort();
  if (+last.slice(8,10) < 15) mesi = mesi.filter(m => m !== last.slice(0,7));
  const completi = mesi.filter(m => !inizio || m >= inizio);
  return {mesi, primi: completi.slice(0, completi.length - 6), ultimi: completi.slice(-6)};
}
window.kkPeriodi = periodi;
const sum = (rows, f) => rows.filter(f).reduce((a,r)=>a+(+r.importo),0);
// helpers shared by all scripts
const num = (v) => { if (v === null || v === undefined || v === '') return null; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const profiloMap = (profilo) => { const o = {}; (profilo || []).forEach(r => { o[r.chiave] = r.valore; }); return o; };
const vociCfg = (voci) => (voci || []).map(v => ({ordine:num(v.ordine)||0, gruppo:v.gruppo, voce:v.voce, sc:String(v.sottocategorie||'').split('|').map(x=>x.trim()).filter(Boolean),
  natura:v.natura||'variabile', calcolo:v.calcolo||'', previsto:num(v.previsto), budget:num(v.budget), taglio:num(v.taglio_piano), azione:v.azione||''})).sort((a,b)=>a.ordine-b.ordine);
const meseIdx = (m) => { const [y,mm] = String(m).split('-').map(Number); return y*12 + (mm-1); };
const mesiTra = (da, a) => meseIdx(a) - meseIdx(da) + 1;
const rataMutuo = (debito, tasso, n) => { if (!(n > 0) || !(debito > 0)) return 0; const i = tasso/1200; return i === 0 ? debito/n : debito*i/(1-Math.pow(1+i,-n)); };
const pct1 = (v) => Math.round(v*10)/10;
Object.assign(K, {spesa, uscita, gruppo, periodi, sum, num, profiloMap, vociCfg, meseIdx, mesiTra, rataMutuo});

dash.calc('kpi', {
  title: 'Totali del periodo',
  description: 'Entrate, uscite al netto degli storni, risparmio, giroconti verso le carte, welfare, stime ed esclusi, spese per i bambini.',
  inputs: ['movimenti','saldi'],
  fn: (movimenti, saldi) => {
    const p = kkPeriodi(movimenti), n = p.mesi.length;
    const s = (f) => sum(movimenti, f);
    const entrate = s(r=>r.tipo==='Entrata'), uscite = -s(uscita);
    const si = +saldi.find(r=>r.voce==='Saldo iniziale').saldo, sf = +saldi.find(r=>r.voce==='Saldo finale').saldo;
    return [{
      mesi: n, entrate: Math.round(entrate), uscite: Math.round(uscite), entrate_mese: Math.round(entrate/n), uscite_mese: Math.round(uscite/n),
      avanzo: Math.round(entrate-uscite), pac: Math.round(-s(r=>r.sottocategoria==='Risparmio / PAC')), variazione: Math.round((sf-si)*100)/100,
      risparmio_pct: Math.round((entrate-uscite)/entrate*1000)/10,
      giro_carte: Math.round(-s(r=>r.tipo==='Giroconto' && r.sottocategoria!=='Risparmio / PAC')),
      welfare: Math.round(s(r=>r.tipo==='Entrata' && /^Welfare/i.test(r.sottocategoria||''))),
      stima: Math.round(-s(r=>r.nota==='Stima' && uscita(r))),
      esclusi: Math.round(-s(r=>r.tipo==='Escluso (rimborsato)' && +r.importo<0)),
      da_chiarire: Math.round(-s(r=>r.verificare==='sì' && spesa(r))),
      bambini_spesa: Math.round(-s(r=>r.bambini==='sì'&&spesa(r))),
      bambini_entrate: Math.round(s(r=>r.bambini==='sì'&&r.tipo==='Entrata'))
    }];
  }
});

dash.calc('ponte', {
  title: 'Dal risparmio alla variazione del conto',
  description: 'Risparmio del periodo, meno quello che è finito nel PAC, sulle carte o fuori dal conto, fino alla variazione del saldo del conto principale.',
  inputs: ['movimenti','saldi'],
  fn: (movimenti, saldi) => {
    const s = (f) => sum(movimenti, f);
    const mov = (r) => uscita(r) || r.tipo==='Entrata';
    const rows = [['Risparmio del periodo', s(mov), 'Entrate meno uscite, su tutti i conti e le carte.'],
      ['Versato nel PAC o in altri investimenti', s(r=>r.sottocategoria==='Risparmio / PAC'), 'È risparmio investito: non sta più sul conto.']];
    // Ogni giroconto verso una carta si chiama «Giroconto verso <fonte>»: la differenza con quello che la carta ha speso è rimasta lì o cade in un altro mese.
    const carte = Array.from(new Set(movimenti.filter(r=>r.tipo==='Giroconto' && /^Giroconto verso /.test(r.sottocategoria||'')).map(r=>r.sottocategoria.slice(16))));
    carte.forEach(f => rows.push(['Rimasto o sfasato su ' + f, s(r=>r.tipo==='Giroconto' && r.sottocategoria==='Giroconto verso ' + f) - s(r=>String(r.fonte).startsWith(f) && mov(r)), 'Passato dal conto alla carta ma non ancora speso, o addebiti caduti in un mese diverso.']));
    const escl = s(r=>r.tipo==='Escluso (rimborsato)');
    if (Math.abs(escl) >= 1) rows.push(['Spese escluse perché rimborsate fuori dal conto', escl, 'Pagate dal conto, con il rimborso arrivato in contanti, come credito o dopo il periodo.']);
    const si = +saldi.find(r=>r.voce==='Saldo iniziale').saldo, sf = +saldi.find(r=>r.voce==='Saldo finale').saldo;
    const conto = sf - si, altro = conto - rows.reduce((a,r)=>a+r[1],0);
    if (Math.abs(altro) >= 1) rows.push(['Altre differenze', altro, 'Differenze non spiegate dai movimenti: altri conti, contanti versati, periodi non coperti.']);
    rows.push(['Variazione del saldo del conto principale', conto, 'Dal saldo iniziale al saldo finale del periodo.']);
    return rows.map(([voce,importo,nota]) => ({voce, importo:Math.round(importo), nota}));
  }
});

dash.calc('regola', {
  title: 'Regola 50/30/20',
  description: 'Bisogni (Sopravvivenza ed Extra non regali), desideri (Piaceri, Cultura, regali) e risparmio, in quota sulle entrate; il contante è diviso nella stessa proporzione.',
  inputs: ['movimenti','profilo'],
  fn: (movimenti, profilo) => {
    const n = kkPeriodi(movimenti).mesi.length; const P = profiloMap(profilo);
    const E = sum(movimenti, r=>r.tipo==='Entrata');
    const bis = -sum(movimenti, r=>spesa(r) && (r.kakebo==='Sopravvivenza' || (r.kakebo==='Extra e imprevisti' && r.sottocategoria!=='Regali e ricorrenze')));
    const des = -sum(movimenti, r=>spesa(r) && (r.kakebo==='Piaceri e svago' || r.kakebo==='Cultura e tempo libero' || r.sottocategoria==='Regali e ricorrenze'));
    const cash = -sum(movimenti, r=>r.tipo==='Uscita non dettagliata');
    const B = bis + cash*bis/(bis+des), D = des + cash*des/(bis+des), R = E - B - D;
    return [['Bisogni',B,num(P.obiettivo_bisogni)??50],['Desideri',D,num(P.obiettivo_desideri)??30],['Risparmio',R,num(P.obiettivo_risparmio)??20]].map(([voce,v,t])=>({
      voce, totale:Math.round(v), mese:Math.round(v/n), quota:Math.round(v/E*1000)/10, obiettivo:t,
      obiettivo_mese:Math.round(E/n*t/100), scarto:Math.round(v/n - E/n*t/100)}));
  }
});

dash.calc('piano', {
  title: 'Piano di rientro',
  description: 'Per ogni voce con una riduzione proposta, divisa tra bisogni e desideri: spesa media mensile di oggi (per il mutuo, i soli interessi), obiettivo con la riduzione e quanto si libera al mese.',
  inputs: ['movimenti','voci'],
  fn: (movimenti, voci) => {
    const n = kkPeriodi(movimenti).mesi.length;
    return vociCfg(voci).filter(v => v.taglio !== null && v.gruppo !== 'Contanti').map(v => {
      const interessi = v.calcolo === 'mutuo';
      const oggi = interessi
        ? movimenti.filter(r=>v.sc.includes(r.sottocategoria)).reduce((a,r)=>a+(+r.mutuo_interessi||0),0)/n
        : -sum(movimenti, r=>spesa(r) && v.sc.includes(r.sottocategoria))/n;
      return {gruppo:v.gruppo, leva:interessi ? 'Interessi del mutuo' : v.voce, oggi:Math.round(oggi), obiettivo:Math.round(oggi*(1-v.taglio)), risparmio:Math.round(oggi)-Math.round(oggi*(1-v.taglio)), come:v.azione};
    }).sort((a,b)=> a.gruppo===b.gruppo ? b.risparmio-a.risparmio : (a.gruppo==='Bisogni'?-1:1));
  }
});

dash.calc('pianotot', {
  title: 'Effetto del piano',
  description: 'Quanto liberano le leve sui bisogni e sui desideri, nuove quote 50/30/20, risparmio mensile con il piano, interessi e quota capitale media del mutuo.',
  inputs: ['movimenti','piano','regola','profilo'],
  fn: (movimenti, piano, regola, profilo) => {
    const n = kkPeriodi(movimenti).mesi.length;
    const E = sum(movimenti, r=>r.tipo==='Entrata')/n;
    const oggi = regola.find(r=>r.voce==='Risparmio').mese;
    const tb = piano.filter(r=>r.gruppo==='Bisogni').reduce((a,r)=>a+r.risparmio,0);
    const td = piano.filter(r=>r.gruppo==='Desideri').reduce((a,r)=>a+r.risparmio,0);
    const nuovo = oggi + tb + td;
    const B = regola.find(r=>r.voce==='Bisogni').mese, D = regola.find(r=>r.voce==='Desideri').mese;
    const mu = movimenti.filter(r=>r.sottocategoria==='Mutuo');
    const interessi = mu.reduce((a,r)=>a+(+r.mutuo_interessi||0),0)/mu.length;
    const rata = -mu.reduce((a,r)=>a+(+r.importo),0)/mu.length;
    return [{taglio_bisogni:tb, taglio_desideri:td, quota_tagli_bisogni:Math.round(tb/(tb+td)*100),
      bisogni_nuovi:Math.round((B-tb)/E*1000)/10, desideri_nuovi:Math.round((D-td)/E*1000)/10,
      risparmio_nuovo:Math.round(nuovo), quota_nuova:Math.round(nuovo/E*1000)/10, target:Math.round(E*(num(profiloMap(profilo).obiettivo_risparmio)??20)/100), interessi_mese:Math.round(interessi), capitale_mese:Math.round(rata-interessi)}];
  }
});

dash.calc('budget', {
  title: 'Budget mensile per voce',
  description: 'Spesa media mensile di oggi e budget mensile per ogni voce, con la differenza e cosa fare.',
  inputs: ['movimenti','voci'],
  fn: (movimenti, voci) => {
    const n = kkPeriodi(movimenti).mesi.length;
    return vociCfg(voci).map(b => {
      const oggi = -sum(movimenti, r=>uscita(r) && b.sc.includes(r.sottocategoria))/n;
      return {gruppo:b.gruppo, voce:b.voce, oggi:Math.round(oggi), budget:b.budget, differenza:b.budget-Math.round(oggi), azione:b.azione};
    });
  }
});

dash.calc('budgettot', {
  title: 'Effetto del budget',
  description: 'Risparmio mensile e quote 50/30/20 rispettando il budget; il contante è diviso tra bisogni e desideri in proporzione; variante con la prossima rata del mutuo, calcolata da debito, tasso e scadenza.',
  inputs: ['movimenti','budget','profilo'],
  fn: (movimenti, budget, profilo) => {
    const n = kkPeriodi(movimenti).mesi.length; const P = profiloMap(profilo);
    const E = sum(movimenti, r=>r.tipo==='Entrata')/n;
    const g = (k) => budget.filter(r=>r.gruppo===k).reduce((a,r)=>a+r.budget,0);
    const B = g('Bisogni'), D = g('Desideri'), C = g('Contanti');
    const rata = rataMutuo(num(P.mutuo_debito), num(P.mutuo_tasso), mesiTra(P.mutuo_riferimento, P.mutuo_scadenza));
    const mb = budget.find(r=>r.voce==='Mutuo (rata)'); const rb = mb ? mb.budget : rata;
    const risp = E - B - D - C;
    return [{risparmio:Math.round(risp), risparmio_quota:Math.round(risp/E*1000)/10,
      bisogni_quota:Math.round((B + C*B/(B+D))/E*1000)/10, desideri_quota:Math.round((D + C*D/(B+D))/E*1000)/10,
      rata_oggi:Math.round(rata), risparmio_rata_oggi:Math.round(risp - (rata - rb))}];
  }
});

dash.calc('categorie', {
  title: 'Uscite per categoria Kakebo',
  description: 'Totale, media mensile e quota sulle uscite di ciascuna categoria Kakebo e del contante.',
  inputs: ['movimenti'],
  fn: (movimenti) => {
    const n = kkPeriodi(movimenti).mesi.length; const tot = {}; let all = 0;
    movimenti.forEach(r=>{ const g = gruppo(r); if(!g) return; tot[g]=(tot[g]||0)-(+r.importo); all-= +r.importo; });
    return KK_GROUPS.map(g=>({categoria:g, totale:Math.round(tot[g]||0), mese:Math.round((tot[g]||0)/n), quota:Math.round((tot[g]||0)/all*1000)/10}));
  }
});

dash.calc('sottocat', {
  title: 'Sottocategorie: totale e andamento',
  description: 'Totale, media mensile, quota sulla propria categoria Kakebo e confronto tra la media degli ultimi 6 mesi completi e quella dei mesi completi precedenti.',
  inputs: ['movimenti','profilo'],
  fn: (movimenti, profilo) => {
    const p = kkPeriodi(movimenti, profiloMap(profilo).mese_dati_completi), n = p.mesi.length, np = p.primi.length; const m = new Map();
    movimenti.filter(uscita).forEach(r=>{
      const k=r.sottocategoria; const o=m.get(k)||{kakebo: r.kakebo || 'Non dettagliate', sottocategoria:k, totale:0, a:0, b:0};
      const v=-(+r.importo); o.totale+=v; if(p.primi.includes(r.mese)) o.a+=v; if(p.ultimi.includes(r.mese)) o.b+=v; m.set(k,o);});
    const cat = {}; m.forEach(o => { cat[o.kakebo] = (cat[o.kakebo]||0) + o.totale; });
    return Array.from(m.values()).map(o=>({kakebo:o.kakebo, sottocategoria:o.sottocategoria, totale:Math.round(o.totale), mese:Math.round(o.totale/n), quota:Math.round(o.totale/cat[o.kakebo]*1000)/10, primi6:Math.round(o.a/np), ultimi6:Math.round(o.b/6), delta:Math.round(o.b/6)-Math.round(o.a/np)})).sort((x,y)=>y.totale-x.totale);
  }
});

dash.calc('esercenti', {
  title: 'Esercenti principali in Piaceri e svago',
  description: 'I 15 esercenti con la spesa più alta in Piaceri e svago, con il tipo di spesa più frequente e il numero di pagamenti.',
  inputs: ['movimenti'],
  fn: (movimenti) => {
    const m = new Map();
    movimenti.filter(r=>spesa(r) && r.kakebo==='Piaceri e svago' && r.nota!=='Stima').forEach(r=>{
      const o = m.get(r.esercente) || {esercente:r.esercente, totale:0, n:0, tipi:{}};
      o.totale -= +r.importo; if (+r.importo<0) o.n++; o.tipi[r.sottocategoria]=(o.tipi[r.sottocategoria]||0)-(+r.importo); m.set(r.esercente,o);});
    return Array.from(m.values()).sort((a,b)=>b.totale-a.totale).slice(0,15)
      .map(o=>({esercente:o.esercente, tipo:Object.entries(o.tipi).sort((a,b)=>b[1]-a[1])[0][0], n:o.n, totale:Math.round(o.totale)}));
  }
});

dash.calc('bambini', {
  title: 'Spese per i bambini',
  description: 'Spese marcate come bambini, raggruppate per sottocategoria.',
  inputs: ['movimenti'],
  fn: (movimenti) => {
    const m = new Map();
    movimenti.filter(r=>r.bambini==='sì'&&spesa(r)).forEach(r=>{
      const k=r.sottocategoria; const o=m.get(k)||{sottocategoria:k,kakebo:r.kakebo,totale:0}; o.totale-= +r.importo; m.set(k,o);});
    return Array.from(m.values()).map(o=>({...o,totale:Math.round(o.totale)})).sort((a,b)=>b.totale-a.totale);
  }
});

dash.calc('mensile', {
  title: 'Uscite ed entrate per mese',
  description: 'Per ogni mese completo: uscite per categoria Kakebo, contante ed entrate.',
  inputs: ['movimenti'],
  fn: (movimenti) => {
    const p = kkPeriodi(movimenti);
    return p.mesi.map(m=>{
      const o={mese:m,Entrate:0}; KK_GROUPS.forEach(g=>o[g]=0);
      movimenti.filter(r=>r.mese===m).forEach(r=>{
        if(r.tipo==='Entrata') o.Entrate+= +r.importo;
        const g=gruppo(r); if(g) o[g]-= +r.importo;});
      Object.keys(o).forEach(k=>{ if(k!=='mese') o[k]=Math.round(o[k]); });
      return o;
    });
  }
});

dash.calc('eventicalc', {
  title: 'Periodi che spostano il bilancio',
  description: 'Per ogni periodo: spesa nelle voci indicate e differenza rispetto alla media delle stesse voci su un periodo della stessa durata.',
  inputs: ['movimenti','eventi'],
  fn: (movimenti, eventi) => {
    const norm = (s) => String(s).replace(/,/g,'');
    const n = kkPeriodi(movimenti).mesi.length;
    return eventi.map(e => {
      const voci = String(e.sottocategorie).split('|').map(norm);
      const rows = movimenti.filter(r=>spesa(r) && voci.includes(norm(r.sottocategoria)));
      const nel = -sum(rows, r=>r.data>=e.dal && r.data<=e.al);
      const giorni = (new Date(e.al) - new Date(e.dal))/864e5 + 1;
      const media = -sum(rows, ()=>true) / (n*30.4) * giorni;
      return {ordine:+e.ordine, nome:e.nome, periodo:e.dal+' – '+e.al, totale:Math.round(nel), in_piu:Math.round(nel-media), perche:e.perche};
    }).sort((a,b)=>a.ordine-b.ordine);
  }
});

dash.calc('verifica', {
  title: 'Spese da chiarire',
  description: 'Esercenti con classificazione incerta, raggruppati, dal più grande.',
  inputs: ['movimenti'],
  fn: (movimenti) => {
    const m = new Map();
    movimenti.filter(r=>r.verificare==='sì' && spesa(r)).forEach(r=>{
      const o = m.get(r.esercente) || {esercente:r.esercente, sottocategoria:r.sottocategoria, totale:0, n:0, dal:r.data, al:r.data};
      o.totale -= +r.importo; o.n++; if (r.data<o.dal) o.dal=r.data; if (r.data>o.al) o.al=r.data; m.set(r.esercente,o);});
    return Array.from(m.values()).sort((a,b)=>b.totale-a.totale)
      .map(o=>({esercente:o.esercente, sottocategoria:o.sottocategoria, n:o.n, totale:Math.round(o.totale), periodo:o.dal===o.al?o.dal:o.dal+' – '+o.al}));
  }
});

// ───────────────────────── Simulatore: modello ─────────────────────────
// Uno scenario è una riga salvata dalla pagina (data/users/<id>/kakebo/scenari/<scenario>).
// Ogni campo vuoto vuol dire «come oggi»: entrate medie, previsioni note, valori del profilo.
const SIM_NATURE = {fissa:'Fisse e contratti', debito:'Rate e debiti', annuale:'Da accantonare (spese non mensili)', variabile:'Variabili di tutti i giorni'};
K.SIM_NATURE = SIM_NATURE;
const parseJSON = (v, d) => { if (v && typeof v === 'object') return v; try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : d; } catch (e) { return d; } };
K.parseJSON = parseJSON;
const leggiScenario = (r) => ({
  id: r.id, nome: r.nome || 'Scenario', aggiornato: r.aggiornato || '',
  periodo: r.periodo || 'tutto', entrate: num(r.entrate),
  ob_b: num(r.ob_b), ob_d: num(r.ob_d), ob_r: num(r.ob_r),
  pac: num(r.pac), rend: num(r.rend), fondo: num(r.fondo), liquidita: num(r.liquidita),
  m_debito: num(r.m_debito), m_tasso: num(r.m_tasso), m_anni: num(r.m_anni),
  voci: parseJSON(r.voci, {}), abb: parseJSON(r.abb, {}), extra: parseJSON(r.extra, [])
});
K.leggiScenario = leggiScenario;
K.listaScenari = (rows) => (rows || []).filter(r => r && r.id).map(leggiScenario).sort((a,b) => String(b.aggiornato).localeCompare(String(a.aggiornato)));
// Scenario attivo: quello scelto (parametro «scenario»), altrimenti l'ultimo modificato; «base» = com'è oggi.
K.scenarioAttivo = (rows) => {
  const p = String((dash.params() || {}).scenario || '');
  if (p === 'base') return null;
  const list = K.listaScenari(rows);
  if (p) return list.find(s => s.id === p) || null;
  return list[0] || null;
};
K.vuoto = () => ({id:null, nome:'Com\'è oggi', periodo:'tutto', entrate:null, ob_b:null, ob_d:null, ob_r:null, pac:null, rend:null, fondo:null, liquidita:null, m_debito:null, m_tasso:null, m_anni:null, voci:{}, abb:{}, extra:[]});

const PERIODI = {tutto:'Tutto il periodo', u12:'Ultimi 12 mesi', u6:'Ultimi 6 mesi', u3:'Ultimi 3 mesi'};
K.PERIODI = PERIODI;
const mesiPeriodo = (movimenti, periodo) => {
  const m = periodi(movimenti).mesi;
  const k = {u12:12, u6:6, u3:3}[periodo];
  return k ? m.slice(-k) : m;
};

// Aggregati per mese (calcolati una volta per insieme di movimenti)
const aggCache = new WeakMap();
const aggregati = (movimenti) => {
  if (aggCache.has(movimenti)) return aggCache.get(movimenti);
  const perMese = new Map(); // mese -> {entrate, sc: Map(sottocategoria -> uscita positiva), kak: Map(sottocategoria -> kakebo)}
  const kak = new Map();
  movimenti.forEach(r => {
    let o = perMese.get(r.mese); if (!o) { o = {entrate:0, sc:new Map()}; perMese.set(r.mese, o); }
    if (r.tipo === 'Entrata') o.entrate += +r.importo;
    else if (uscita(r)) {
      const k = r.sottocategoria; o.sc.set(k, (o.sc.get(k)||0) - (+r.importo));
      if (!kak.has(k)) kak.set(k, r.tipo === 'Uscita non dettagliata' ? 'Non dettagliate' : r.kakebo);
    }
  });
  const res = {perMese, kak}; aggCache.set(movimenti, res); return res;
};

const gruppoDiSottocategoria = (kakebo, sc) => kakebo === 'Non dettagliate' ? 'Contanti'
  : (kakebo === 'Sopravvivenza' || (kakebo === 'Extra e imprevisti' && sc !== 'Regali e ricorrenze')) ? 'Bisogni' : 'Desideri';

// Il cuore: dato lo scenario, calcola ogni voce, i totali, il mutuo e il Kakebo del mese.
K.simula = (ctx, scen) => {
  const {movimenti, voci, abbonamenti, profilo, saldi} = ctx;
  const s = scen || K.vuoto();
  const P = profiloMap(profilo);
  const mesi = mesiPeriodo(movimenti, s.periodo); const n = Math.max(mesi.length, 1);
  const A = aggregati(movimenti);
  const tot = new Map(); let entrateTot = 0;
  mesi.forEach(m => { const o = A.perMese.get(m); if (!o) return; entrateTot += o.entrate; o.sc.forEach((v,k) => tot.set(k, (tot.get(k)||0) + v)); });
  const media = (scs) => scs.reduce((a,k) => a + (tot.get(k)||0), 0) / n;
  const E0 = entrateTot / n;
  const E = s.entrate ?? E0;

  // Mutuo
  const debito0 = num(P.mutuo_debito) || 0, tasso0 = num(P.mutuo_tasso) || 0;
  const nRes = P.mutuo_riferimento && P.mutuo_scadenza ? mesiTra(P.mutuo_riferimento, P.mutuo_scadenza) : 0;
  const debito = s.m_debito ?? debito0, tasso = s.m_tasso ?? tasso0, nSc = s.m_anni ? Math.round(s.m_anni*12) : nRes;
  const rata0 = rataMutuo(debito0, tasso0, nRes), rataSc = rataMutuo(debito, tasso, nSc);

  // Abbonamenti
  const mensile = (prezzo, freq) => String(freq||'').startsWith('ann') ? prezzo/12 : prezzo;
  const abbRows = (abbonamenti || []).map(a => {
    const prezzo0 = num(a.prezzo) || 0, attivo0 = String(a.stato||'').toLowerCase() === 'attivo';
    const o = s.abb[a.nome] || {};
    const prezzo = num(o.p) ?? prezzo0, attivo = typeof o.a === 'boolean' ? o.a : attivo0;
    return {nome:a.nome, frequenza:a.frequenza || 'mensile', note:a.note || '', prezzo_base:prezzo0, attivo_base:attivo0, prezzo, attivo,
      base:attivo0 ? mensile(prezzo0, a.frequenza) : 0, scenario:attivo ? mensile(prezzo, a.frequenza) : 0, extra:false};
  });
  (Array.isArray(s.extra) ? s.extra : []).forEach(x => {
    const prezzo = num(x.p) || 0, attivo = x.a !== false;
    abbRows.push({nome:String(x.n||'Nuovo'), frequenza:x.f || 'mensile', note:'Aggiunto nello scenario', prezzo_base:0, attivo_base:false, prezzo, attivo,
      base:0, scenario:attivo ? mensile(prezzo, x.f) : 0, extra:true});
  });
  const abb0 = abbRows.reduce((a,r)=>a+r.base,0), abbSc = abbRows.reduce((a,r)=>a+r.scenario,0);

  // Voci configurate + quelle non configurate (raccolte per gruppo, così i totali restano completi)
  const cfg = vociCfg(voci);
  const usate = new Set(cfg.flatMap(v => v.sc));
  const extra = new Map();
  tot.forEach((v,k) => { if (usate.has(k)) return; const g = gruppoDiSottocategoria(A.kak.get(k), k); const nome = 'Altre voci: ' + g.toLowerCase();
    const e = extra.get(nome) || {ordine:900, gruppo:g, voce:nome, sc:[], natura:'variabile', calcolo:'', previsto:null, budget:null, taglio:null, azione:'Sottocategorie non assegnate a una voce del budget.'};
    e.sc.push(k); extra.set(nome, e); });
  const tutte = cfg.concat(Array.from(extra.values()));
  const righe = tutte.map(v => {
    const med = media(v.sc);
    let base, sc, manuale = false;
    if (v.calcolo === 'mutuo') { base = rata0; sc = rataSc; }
    else if (v.calcolo === 'abbonamenti') { base = abb0; sc = abbSc; }
    else {
      base = v.previsto ?? med;
      const o = num(s.voci[v.voce]);
      sc = o ?? base; manuale = o !== null;
    }
    return {voce:v.voce, gruppo:v.gruppo, natura:v.natura, calcolo:v.calcolo, media:med, base, scenario:sc, budget:v.budget, manuale, azione:v.azione};
  });

  const somma = (rows, k, f) => rows.filter(f).reduce((a,r)=>a+r[k],0);
  const quote = (k, Eref) => {
    const B = somma(righe,k,r=>r.gruppo==='Bisogni'), D = somma(righe,k,r=>r.gruppo==='Desideri'), C = somma(righe,k,r=>r.gruppo==='Contanti');
    const Bt = B + (B+D ? C*B/(B+D) : 0), Dt = D + (B+D ? C*D/(B+D) : 0);
    return {B, D, C, Bt, Dt, R: Eref - B - D - C};
  };
  const q0 = quote('base', E0), q = quote('scenario', E);
  const ob_b = s.ob_b ?? num(P.obiettivo_bisogni) ?? 50, ob_d = s.ob_d ?? num(P.obiettivo_desideri) ?? 30, ob_r = s.ob_r ?? num(P.obiettivo_risparmio) ?? 20;
  const gap0 = E0*ob_r/100 - q0.R, gap = E*ob_r/100 - q.R;
  const pac = s.pac ?? num(P.pac_mensile) ?? 0, rend = s.rend ?? num(P.rendimento_pac) ?? 0, fondoMesi = s.fondo ?? num(P.fondo_emergenza_mesi) ?? 6;
  const sf = (saldi || []).find(r => r.voce === 'Saldo finale');
  const liquidita = s.liquidita ?? (sf ? num(sf.saldo) : 0) ?? 0;
  const fondo = q.Bt * fondoMesi;
  const alMeseConto = q.R - pac;
  const mesiFondo = liquidita >= fondo ? 0 : (alMeseConto > 0 ? Math.ceil((fondo - liquidita) / alMeseConto) : null);
  const rate = somma(righe,'scenario',r=>r.natura==='debito');
  const fisse = somma(righe,'scenario',r=>r.gruppo!=='Contanti' && (r.natura==='fissa' || r.natura==='debito' || r.natura==='annuale'));
  const variabili = somma(righe,'scenario',r=>r.gruppo==='Contanti' || r.natura==='variabile');
  const accantonare = somma(righe,'scenario',r=>r.natura==='annuale');
  const obiettivoEuro = E*ob_r/100, disponibile = E - obiettivoEuro - fisse;
  return {s, P, mesi, n, E0, E, righe, abbRows, q0, q, ob_b, ob_d, ob_r, gap0, gap, pac, rend, fondoMesi, liquidita, fondo, alMeseConto, mesiFondo,
    rata0, rataSc, debito, tasso, nRes, nSc, tasso0, debito0, rate, fisse, variabili, accantonare, obiettivoEuro, disponibile};
};

const ctxDi = (movimenti, voci, abbonamenti, profilo, saldi) => ({movimenti, voci, abbonamenti, profilo, saldi});
const SIM_INPUTS = ['movimenti','voci','abbonamenti','profilo','saldi','scenari'];
const r0 = (v) => Math.round(v);

dash.calc('simscenari', {
  title: 'Scenari salvati',
  description: 'Gli scenari che avete salvato nel simulatore, dal più recente, più «Com\'è oggi».',
  inputs: ['scenari'],
  fn: (scenari) => [{id:'base', nome:'Com\'è oggi (nessuna modifica)', aggiornato:''}].concat(K.listaScenari(scenari).map(s => ({id:s.id, nome:s.nome, aggiornato:s.aggiornato})))
});

dash.calc('simvoci', {
  title: 'Simulatore: voci di spesa',
  description: 'Per ogni voce del budget: media del periodo scelto, valore di partenza (media o previsione nota), valore dello scenario e quanto cambia il risparmio, in euro, in punti sulle entrate e in quota della distanza dall\'obiettivo.',
  inputs: SIM_INPUTS,
  fn: (movimenti, voci, abbonamenti, profilo, saldi, scenari) => {
    const m = K.simula(ctxDi(movimenti, voci, abbonamenti, profilo, saldi), K.scenarioAttivo(scenari));
    return m.righe.map(r => {
      const risparmio = r.base - r.scenario;
      return {voce:r.voce, gruppo:r.gruppo, natura:r.natura, calcolo:r.calcolo, media:r0(r.media), base:r0(r.base), scenario:r0(r.scenario), budget:r.budget,
        risparmio_mese:r0(risparmio), risparmio_anno:r0(risparmio*12), punti:pct1(risparmio/m.E*100),
        quota_distanza: m.gap0 > 0 ? pct1(risparmio/m.gap0*100) : null, manuale:r.manuale};
    });
  }
});

dash.calc('simtot', {
  title: 'Simulatore: risultato dello scenario',
  description: 'Entrate, bisogni, desideri e risparmio dello scenario contro com\'è oggi e contro l\'obiettivo; mutuo, rate sul reddito, fondo di emergenza e Kakebo del mese.',
  inputs: SIM_INPUTS,
  fn: (movimenti, voci, abbonamenti, profilo, saldi, scenari) => {
    const m = K.simula(ctxDi(movimenti, voci, abbonamenti, profilo, saldi), K.scenarioAttivo(scenari));
    const delta = m.q.R - m.q0.R;
    return [{nome:m.s.nome, periodo:PERIODI[m.s.periodo] || PERIODI.tutto, mesi:m.n,
      entrate_base:r0(m.E0), entrate:r0(m.E),
      bisogni:r0(m.q.Bt), desideri:r0(m.q.Dt), contanti:r0(m.q.C),
      bisogni_quota:pct1(m.q.Bt/m.E*100), desideri_quota:pct1(m.q.Dt/m.E*100),
      risparmio:r0(m.q.R), risparmio_anno:r0(m.q.R*12), risparmio_quota:pct1(m.q.R/m.E*100),
      risparmio_base:r0(m.q0.R), risparmio_base_anno:r0(m.q0.R*12), risparmio_base_quota:pct1(m.q0.R/m.E0*100),
      delta:r0(delta), delta_anno:r0(delta*12), delta_punti:pct1(m.q.R/m.E*100 - m.q0.R/m.E0*100),
      ob_b:m.ob_b, ob_d:m.ob_d, ob_r:m.ob_r, obiettivo:r0(m.obiettivoEuro), obiettivo_anno:r0(m.obiettivoEuro*12),
      distanza:r0(Math.max(m.gap,0)), distanza_anno:r0(Math.max(m.gap,0)*12), distanza_punti:pct1(Math.max(m.gap,0)/m.E*100),
      distanza_base:r0(Math.max(m.gap0,0)), oltre:r0(Math.max(m.q.R - m.obiettivoEuro, 0)), coperto: m.gap0 > 0 ? pct1(Math.min(delta/m.gap0, 9.99)*100) : null,
      pac:r0(m.pac), sul_conto:r0(m.alMeseConto), sul_conto_anno:r0(m.alMeseConto*12),
      rata:r0(m.rataSc), rata_base:r0(m.rata0), tasso:m.tasso, tasso_base:m.tasso0, anni:pct1(m.nSc/12),
      rate_quota:pct1(m.rate/m.E*100), soglia_rate:num(m.P.soglia_rata_reddito) ?? 33,
      fondo:r0(m.fondo), fondo_mesi:m.fondoMesi, liquidita:r0(m.liquidita), mesi_fondo:m.mesiFondo,
      kk_entrate:r0(m.E), kk_risparmio:r0(m.obiettivoEuro), kk_fisse:r0(m.fisse), kk_disponibile:r0(m.disponibile),
      kk_settimana:r0(m.disponibile/(52/12)), kk_variabili:r0(m.variabili), kk_margine:r0(m.disponibile - m.variabili),
      kk_accantonare:r0(m.accantonare)}];
  }
});

dash.calc('simabb', {
  title: 'Simulatore: abbonamenti',
  description: 'Abbonamenti dell\'elenco con stato e prezzo di oggi e quelli dello scenario, in euro al mese.',
  inputs: SIM_INPUTS,
  fn: (movimenti, voci, abbonamenti, profilo, saldi, scenari) => {
    const m = K.simula(ctxDi(movimenti, voci, abbonamenti, profilo, saldi), K.scenarioAttivo(scenari));
    return m.abbRows.map(a => ({nome:a.nome, frequenza:a.frequenza, note:a.note, prezzo:a.prezzo, attivo:a.attivo, attivo_base:a.attivo_base, extra:a.extra,
      base:Math.round(a.base*100)/100, scenario:Math.round(a.scenario*100)/100}));
  }
});

dash.calc('simmutuo', {
  title: 'Simulatore: mutuo',
  description: 'Rata, interessi del primo mese e interessi fino alla fine per il mutuo di oggi, per due rialzi del variabile e per lo scenario, con e senza allungamento a 30 anni.',
  inputs: SIM_INPUTS,
  fn: (movimenti, voci, abbonamenti, profilo, saldi, scenari) => {
    const m = K.simula(ctxDi(movimenti, voci, abbonamenti, profilo, saldi), K.scenarioAttivo(scenari));
    const riga = (variante, debito, tasso, n) => { const rata = rataMutuo(debito, tasso, n);
      return {variante, tasso, anni:pct1(n/12), rata:r0(rata), interessi_mese:r0(debito*tasso/1200), interessi_totali:r0(rata*n - debito), differenza:r0(rata - m.rata0), quota_entrate:pct1(rata/m.E*100)}; };
    const out = [riga('Oggi', m.debito0, m.tasso0, m.nRes)];
    if ((m.P.mutuo_tipo || 'variabile') === 'variabile') { out.push(riga('Variabile +0,5 punti', m.debito0, m.tasso0 + 0.5, m.nRes)); out.push(riga('Variabile +1 punto', m.debito0, m.tasso0 + 1, m.nRes)); }
    out.push(riga('Scenario', m.debito, m.tasso, m.nSc));
    if (m.nSc !== 360) out.push(riga('Scenario allungato a 30 anni', m.debito, m.tasso, 360));
    return out;
  }
});

dash.calc('simproj', {
  title: 'Simulatore: proiezione a 5 anni',
  description: 'Mese per mese, soldi accumulati sul conto e nel PAC se lo scenario si ripete ogni mese, contro com\'è oggi, con l\'obiettivo del fondo di emergenza.',
  inputs: SIM_INPUTS,
  fn: (movimenti, voci, abbonamenti, profilo, saldi, scenari) => {
    const m = K.simula(ctxDi(movimenti, voci, abbonamenti, profilo, saldi), K.scenarioAttivo(scenari));
    const pacBase = num(m.P.pac_mensile) ?? 0, pacVal0 = num(m.P.pac_valore) ?? 0;
    const start = m.P.inizio_simulazione || new Date().toISOString().slice(0,7);
    let conto = m.liquidita, contoBase = m.liquidita, pacV = pacVal0, pacB = pacVal0;
    const out = [];
    for (let i = 0; i < 60; i++) {
      const idx = meseIdx(start) + i, mese = Math.floor(idx/12) + '-' + String(idx%12 + 1).padStart(2,'0');
      conto += m.q.R - m.pac; contoBase += m.q0.R - pacBase;
      pacV = pacV*(1 + m.rend/1200) + m.pac; pacB = pacB*(1 + m.rend/1200) + pacBase;
      out.push({mese, conto:r0(conto), pac:r0(pacV), totale:r0(conto + pacV), conto_base:r0(contoBase), totale_base:r0(contoBase + pacB), fondo:r0(m.fondo)});
    }
    return out;
  }
});

dash.calc('simcmp', {
  title: 'Simulatore: scenari a confronto',
  description: 'Per ogni scenario salvato e per com\'è oggi: risparmio al mese e all\'anno, quote sulle entrate e distanza dall\'obiettivo.',
  inputs: SIM_INPUTS,
  fn: (movimenti, voci, abbonamenti, profilo, saldi, scenari) => {
    const ctx = ctxDi(movimenti, voci, abbonamenti, profilo, saldi);
    return [K.vuoto()].concat(K.listaScenari(scenari)).map(s => {
      const m = K.simula(ctx, s);
      return {id:s.id || 'base', nome:s.id ? s.nome : 'Com\'è oggi', risparmio:r0(m.q.R), risparmio_anno:r0(m.q.R*12), risparmio_quota:pct1(m.q.R/m.E*100),
        bisogni_quota:pct1(m.q.Bt/m.E*100), desideri_quota:pct1(m.q.Dt/m.E*100), obiettivo:m.ob_b + '/' + m.ob_d + '/' + m.ob_r,
        distanza:r0(Math.max(m.gap,0)), rata:r0(m.rataSc)};
    });
  }
});
