// ───────── Modello: tutti i conti della pagina ─────────
const K = window.KAKEBO = window.KAKEBO || {};
const num = (v) => { if (v === null || v === undefined || v === '') return null; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const r0 = (v) => Math.round(v), r1 = (v) => Math.round(v * 10) / 10;
const spesa = (r) => r.tipo === 'Uscita' || r.tipo === 'Rimborso (storno)';
const uscita = (r) => spesa(r) || r.tipo === 'Uscita non dettagliata';
const CAT = ['Sopravvivenza', 'Piaceri e svago', 'Cultura e tempo libero', 'Extra e imprevisti', 'Contanti'];
const catDi = (r) => r.tipo === 'Uscita non dettagliata' ? 'Contanti' : r.kakebo;
const gruppoDi = (r) => r.tipo === 'Uscita non dettagliata' ? 'Contanti' : (r.kakebo === 'Sopravvivenza' || (r.kakebo === 'Extra e imprevisti' && r.sottocategoria !== 'Regali e ricorrenze')) ? 'Bisogni' : 'Desideri';
const meseIdx = (m) => { const [y, mm] = String(m).split('-').map(Number); return y * 12 + mm - 1; };
const idxMese = (i) => Math.floor(i / 12) + '-' + String(i % 12 + 1).padStart(2, '0');
const mesiTra = (da, a) => meseIdx(a) - meseIdx(da) + 1;
const profiloMap = (p) => { const o = {}; (p || []).forEach(r => { o[r.chiave] = r.valore; }); return o; };
const rataFissa = (D, tasso, n) => { if (!(n > 0) || !(D > 0)) return 0; const i = tasso / 1200; return i === 0 ? D / n : D * i / (1 - Math.pow(1 + i, -n)); };
const vociCfg = (voci) => (voci || []).map(v => ({ordine: num(v.ordine) || 0, gruppo: v.gruppo, voce: v.voce, sc: String(v.sottocategorie || '').split('|').map(x => x.trim()).filter(Boolean), natura: v.natura || 'variabile', calcolo: v.calcolo || '', previsto: num(v.previsto), budget: num(v.budget), taglio: num(v.taglio_piano), azione: v.azione || ''})).sort((a, b) => a.ordine - b.ordine);
// Mesi completi: l'ultimo conta solo se il conto arriva almeno al 26
const mesiCompleti = (rows) => {
  const conto = rows.filter(r => r.fonte === 'Conto corrente'), base = conto.length ? conto : rows; const last = base.reduce((m, r) => r.data > m ? r.data : m, '');
  let mesi = Array.from(new Set(rows.map(r => r.mese))).sort().filter(m => m <= last.slice(0, 7)); if (+last.slice(8, 10) < 26 && mesi.length > 1) mesi = mesi.filter(m => m < last.slice(0, 7));
  const primo = base.reduce((m, r) => !m || r.data < m ? r.data : m, ''); if (mesi.length > 2 && +primo.slice(8, 10) > 7) mesi = mesi.filter(m => m > primo.slice(0, 7)); return mesi;
};
Object.assign(K, {num, r0, r1, spesa, uscita, CAT, catDi, gruppoDi, meseIdx, idxMese, mesiTra, profiloMap, rataFissa, vociCfg, mesiCompleti});

dash.calc('tutti', {
  title: 'Movimenti, con i file aggiunti', description: 'I movimenti di partenza più quelli dei file ripuliti e aggiunti dalla pagina.', inputs: ['movimenti', 'importi'],
  fn: (movimenti, importi) => { const out = movimenti.slice(); (importi || []).forEach(d => { let r = []; try { r = JSON.parse(d.righe || '[]'); } catch (e) { r = []; } r.forEach((x, i) => out.push({...x, id: d.id + '-' + i, importo: String(x.importo), importato: d.id})); });
    // la ricarica o il saldo di una carta di cui non c'è il file resta una spesa, senza dettaglio
    const mm = new Map(); out.forEach(r => { const s = mm.get(r.fonte) || new Set(); s.add(meseIdx(r.data)); mm.set(r.fonte, s); });
    return out.map(r => { const m = r.importato && r.tipo === 'Giroconto' && +r.importo < 0 && String(r.sottocategoria).match(/^Giroconto verso (.+)$/); if (!m) return r; const s = mm.get(m[1]), i = meseIdx(r.data); return s && [i - 1, i, i + 1].some(x => s.has(x)) ? r : {...r, tipo: 'Uscita non dettagliata', sottocategoria: m[1] + ' senza dettaglio', esercente: m[1]}; }); }
});

dash.calc('kpi', {
  title: 'Entrate, uscite e risparmio', description: 'Medie mensili sui mesi completi. Le uscite sono al netto dei rimborsi; il PAC conta come risparmio.', inputs: ['tutti'],
  fn: (tutti) => {
    const mesi = mesiCompleti(tutti), n = mesi.length || 1, R = tutti.filter(r => mesi.includes(r.mese)); const s = (f) => R.filter(f).reduce((a, r) => a + (+r.importo), 0);
    const E = s(r => r.tipo === 'Entrata'), U = -s(uscita), P = -s(r => r.sottocategoria === 'Risparmio / PAC');
    return [{mesi: n, dal: mesi[0], al: mesi[mesi.length - 1], entrate: r0(E / n), uscite: r0(U / n), risparmio: r0((E - U) / n), quota: E > 0 ? r1((E - U) / E * 100) : 0, pac: r0(P / n), totale: r0(E - U)}];
  }
});

dash.calc('mesi', {
  title: 'Mese per mese', description: 'Per ogni mese completo: entrate, uscite e quello che resta.', inputs: ['tutti'],
  fn: (tutti) => mesiCompleti(tutti).map(m => { let e = 0, u = 0; tutti.forEach(r => { if (r.mese !== m) return; if (r.tipo === 'Entrata') e += +r.importo; else if (uscita(r)) u -= +r.importo; }); return {mese: m, entrate: r0(e), uscite: r0(u), resta: r0(e) - r0(u)}; })
});

// ───────── Mutuo ─────────
// Il variabile di oggi: la quota capitale segue il piano al tasso massimo (cap), gli interessi seguono il tasso del mese.
K.mutuoOggi = (P, tasso) => {
  const n = P.mutuo_riferimento ? mesiTra(P.mutuo_riferimento, P.mutuo_scadenza) : 0, cap = num(P.mutuo_tasso_cap); let D = num(P.mutuo_debito) || 0; const Rc = num(P.mutuo_rata_cap) ?? (cap ? rataFissa(D, cap, n) : null); const t = Math.min(tasso, cap ?? tasso); const out = [];
  if (!cap || !Rc) { const R = rataFissa(D, t, n); for (let k = 0; k < n; k++) { const i = D * t / 1200; D -= R - i; out.push({rata: R, interessi: i, debito: D}); } return out; }
  for (let k = 0; k < n; k++) { const c = k === n - 1 ? D : Math.min(D, Rc - D * cap / 1200), i = D * t / 1200; D -= c; out.push({rata: c + i, interessi: i, debito: D}); }
  return out;
};
K.mutuoFisso = (D, tasso, n) => { const R = rataFissa(D, tasso, n), out = []; for (let k = 0; k < n; k++) { const i = D * tasso / 1200; D -= R - i; out.push({rata: R, interessi: i, debito: Math.max(D, 0)}); } return out; };
K.haMutuo = (P) => num(P.mutuo_debito) > 0 && !!P.mutuo_riferimento && !!P.mutuo_scadenza && mesiTra(P.mutuo_riferimento, P.mutuo_scadenza) > 0;
K.offerta = (P) => { const p = dash.params() || {}; return {tasso: num(p.mt) ?? num(P.offerta_tasso) ?? 3.5, anni: num(p.ma) ?? num(P.offerta_anni) ?? 25, delta: num(p.md) ?? 0}; };

dash.calc('mutuo', {
  title: 'Mutuo: variabile di oggi contro surroga', description: 'Rata e interessi del variabile (con il cap) se il tasso cambia come avete scelto, contro il fisso offerto.', inputs: ['profilo'],
  fn: (profilo) => {
    const P = profiloMap(profilo); if (!K.haMutuo(P)) return []; const o = K.offerta(P), D = num(P.mutuo_debito), t0 = num(P.mutuo_tasso), tv = Math.max(0, t0 + o.delta), V = K.mutuoOggi(P, tv), nF = r0(o.anni * 12), F = K.mutuoFisso(D, o.tasso, nF);
    const tot = (a) => a.reduce((s, x) => s + x.interessi, 0), rv = V.slice(0, 12).reduce((s, x) => s + x.rata, 0) / Math.min(12, V.length || 1); const iF = tot(F);
    let lo = 0, hi = 12; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (tot(K.mutuoOggi({...P, mutuo_tasso_cap: P.mutuo_tasso_cap}, m)) > iF) hi = m; else lo = m; }
    const cap = num(P.mutuo_tasso_cap), capRata = num(P.mutuo_rata_cap) ?? (cap ? rataFissa(D, cap, V.length) : null);
    return [{debito: r0(D), rate: V.length, rata_oggi: r0(num(P.mutuo_rata) ?? rv), tasso_oggi: t0, tasso_var: Math.round(Math.min(tv, cap ?? tv) * 100) / 100, rata_var: r0(rv), rata_fissa: r0(F[0] ? F[0].rata : 0), tasso_fisso: o.tasso, anni: o.anni,
      delta_mese: r0(rv) - r0(F[0] ? F[0].rata : 0), interessi_var: r0(tot(V)), interessi_fisso: r0(iF), delta_interessi: r0(tot(V)) - r0(iF), cap_tasso: cap, cap_rata: capRata ? r0(capRata) : null, pareggio: Math.round(lo * 100) / 100, conviene: tot(V) > iF ? 1 : 0}];
  }
});
dash.calc('mutuoanni', {
  title: 'Rata media anno per anno', description: 'Rata mensile media di ogni anno: variabile nello scenario scelto e fisso offerto.', inputs: ['profilo'],
  fn: (profilo) => {
    const P = profiloMap(profilo); if (!K.haMutuo(P)) return []; const o = K.offerta(P), V = K.mutuoOggi(P, Math.max(0, num(P.mutuo_tasso) + o.delta)), F = K.mutuoFisso(num(P.mutuo_debito), o.tasso, r0(o.anni * 12)), s = meseIdx(P.mutuo_riferimento), m = new Map();
    const add = (a, k) => a.forEach((x, i) => { if (i && i === a.length - 1) return; // l'ultima rata è solo il resto
       const y = Math.floor((s + i) / 12), q = m.get(y) || {anno: y, v: 0, nv: 0, f: 0, nf: 0}; q[k] += x.rata; q['n' + k]++; m.set(y, q); }); add(V, 'v'); add(F, 'f');
    return Array.from(m.values()).sort((a, b) => a.anno - b.anno).map(q => ({anno: q.anno, variabile: q.nv ? r0(q.v / q.nv) : null, fisso: q.nf ? r0(q.f / q.nf) : null}));
  }
});

// ───────── Piano: scenari ─────────
// Uno scenario salvato è una riga di questa persona. Campo vuoto = com'è oggi. «piano» e «bisogni» sono pronti e non si salvano.
const parse = (v, d) => { if (v && typeof v === 'object') return v; try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : d; } catch (e) { return d; } };
K.CAMPI = ['entrate', 'ob_b', 'ob_d', 'ob_r', 'pac', 'rend', 'fondo', 'liquidita', 'm_debito', 'm_tasso', 'm_anni'];
K.leggiScenario = (r) => { const s = {id: r.id, nome: r.nome || 'Scenario', aggiornato: r.aggiornato || '', periodo: r.periodo || 'tutto', voci: parse(r.voci, {}), abb: parse(r.abb, {}), extra: parse(r.extra, [])}; K.CAMPI.forEach(k => { s[k] = num(r[k]); }); return s; };
K.vuoto = () => { const s = {id: null, nome: 'Senza cambiare niente', aggiornato: '', periodo: 'tutto', voci: {}, abb: {}, extra: []}; K.CAMPI.forEach(k => { s[k] = null; }); return s; };
K.PRONTI = [{id: 'piano', nome: 'Piano consigliato'}, {id: 'bisogni', nome: 'Solo sui bisogni'}, {id: 'base', nome: 'Senza cambiare niente'}];
K.listaScenari = (rows) => (rows || []).filter(r => r && r.id && r.voci !== undefined).map(K.leggiScenario).sort((a, b) => String(b.aggiornato).localeCompare(String(a.aggiornato)));
K.pronto = (id) => { const p = K.PRONTI.find(x => x.id === id); return p ? {...K.vuoto(), id, nome: p.nome, auto: id} : null; };
K.scenarioAttivo = (rows, P) => { const bz = (dash.params() || {}).bozza; if (bz) { const o = parse(bz, null); if (o) return K.leggiScenario(o); }
  const p = String((dash.params() || {}).scenario || ''), l = K.listaScenari(rows); if (p) return K.pronto(p) || l.find(s => s.id === p) || K.pronto('piano'); const u = l[0]; return u && P && u.aggiornato >= String(P.piano_aggiornato || '') ? u : K.pronto('piano'); };

const cache = new WeakMap();
const aggrega = (rows) => { if (cache.has(rows)) return cache.get(rows); const mesi = mesiCompleti(rows), n = mesi.length || 1, tot = new Map(), g = new Map(); let E = 0; rows.forEach(r => { if (!mesi.includes(r.mese)) return; if (r.tipo === 'Entrata') E += +r.importo; else if (uscita(r)) { tot.set(r.sottocategoria, (tot.get(r.sottocategoria) || 0) - +r.importo); if (!g.has(r.sottocategoria)) g.set(r.sottocategoria, gruppoDi(r)); } }); const o = {n, tot, g, E: E / n}; cache.set(rows, o); return o; };
const mens = (p, f) => String(f || '').startsWith('ann') ? p / 12 : p;

K.simula = (tutti, voci, abbonamenti, profilo, saldi, s) => {
  s = s || K.vuoto(); const P = profiloMap(profilo), A = aggrega(tutti); const E0 = A.E, E = s.entrate ?? E0;
  const nRes = P.mutuo_riferimento ? mesiTra(P.mutuo_riferimento, P.mutuo_scadenza) : 0, D0 = num(P.mutuo_debito) || 0, t0 = num(P.mutuo_tasso) || 0; const rata0 = num(P.mutuo_rata) ?? rataFissa(D0, t0, nRes);
  const casa = K.haMutuo(P); const mt = !casa ? null : s.auto === 'piano' || s.auto === 'bisogni' ? num(P.offerta_tasso) : s.m_tasso, ma = !casa ? null : s.auto === 'piano' || s.auto === 'bisogni' ? num(P.offerta_anni) : s.m_anni; const cambia = casa && (mt !== null || ma !== null || s.m_debito !== null);
  const rataS = cambia ? rataFissa(s.m_debito ?? D0, mt ?? t0, ma ? r0(ma * 12) : nRes) : rata0;
  const abb = (abbonamenti || []).map(a => { const p0 = num(a.prezzo) || 0, a0 = a.stato === 'attivo', o = s.abb[a.nome] || {}, p = num(o.p) ?? p0, at = typeof o.a === 'boolean' ? o.a : a0; return {nome: a.nome, prezzo: p, attivo: at, prezzo0: p0, attivo0: a0, base: a0 ? mens(p0, a.frequenza) : 0, scenario: at ? mens(p, a.frequenza) : 0, extra: false}; })
    .concat((Array.isArray(s.extra) ? s.extra : []).map(x => ({nome: String(x.n || 'Nuovo'), prezzo: num(x.p) || 0, attivo: x.a !== false, prezzo0: 0, attivo0: false, base: 0, scenario: x.a !== false ? mens(num(x.p) || 0, x.f) : 0, extra: true})));
  const abb0 = abb.reduce((a, r) => a + r.base, 0), abbS = abb.reduce((a, r) => a + r.scenario, 0);
  const cfg = vociCfg(voci), usate = new Set(cfg.flatMap(v => v.sc)), altre = new Map(); A.tot.forEach((v, k) => { if (usate.has(k)) return; const g = A.g.get(k), nome = 'Altro: ' + g.toLowerCase(), e = altre.get(nome) || {gruppo: g, voce: nome, sc: [], natura: 'variabile', calcolo: '', previsto: null, budget: null, azione: ''}; e.sc.push(k); altre.set(nome, e); });
  const righe = cfg.concat(Array.from(altre.values())).map(v => {
    const media = v.sc.reduce((a, k) => a + (A.tot.get(k) || 0), 0) / A.n; let base, sc, budget = v.budget;
    if (budget === null && v.taglio && !v.calcolo) budget = r0((v.previsto ?? media) * (1 - v.taglio) / 5) * 5;
    if (v.calcolo === 'mutuo' && !casa) { base = v.previsto ?? media; sc = num(s.voci[v.voce]) ?? base; budget = null; }
    else if (v.calcolo === 'mutuo') { base = rata0; sc = rataS; budget = num(P.offerta_tasso) === null ? null : rataFissa(D0, num(P.offerta_tasso), r0((num(P.offerta_anni) || nRes / 12) * 12)); }
    else if (v.calcolo === 'abbonamenti') { base = abb0; sc = abbS; budget = null; }
    else { base = v.previsto ?? media; const auto = budget !== null && budget < base - 1 && (s.auto === 'piano' || (s.auto === 'bisogni' && v.gruppo === 'Bisogni')); sc = num(s.voci[v.voce]) ?? (auto ? budget : base); }
    return {voce: v.voce, gruppo: v.gruppo, natura: v.natura, calcolo: v.calcolo, azione: v.azione, media, base, scenario: sc, budget};
  });
  const q = (k, En) => { const S = (g) => righe.filter(r => r.gruppo === g).reduce((a, r) => a + r[k], 0), B = S('Bisogni'), D = S('Desideri'), C = S('Contanti'), t = B + D || 1; return {B: B + C * B / t, D: D + C * D / t, R: En - B - D - C}; };
  const q0 = q('base', E0), qs = q('scenario', E); const ob = s.ob_r ?? num(P.obiettivo_risparmio) ?? 20, obD = s.ob_d ?? num(P.obiettivo_desideri) ?? 30, obB = s.ob_b ?? num(P.obiettivo_bisogni) ?? 50;
  const pac = s.pac ?? num(P.pac_mensile) ?? 0, rend = s.rend ?? num(P.rendimento_pac) ?? 0, fm = s.fondo ?? num(P.fondo_emergenza_mesi) ?? 6; const sf = (saldi || []).find(r => r.voce === 'Saldo finale'), liq = s.liquidita ?? (sf ? num(sf.saldo) : 0) ?? 0;
  const vari = righe.filter(r => r.gruppo === 'Contanti' || (r.natura === 'variabile' && !r.calcolo)).reduce((a, r) => a + r.scenario, 0);
  return {s, P, E0, E, righe, abb, q0, q: qs, ob, obD, obB, pac, rend, fm, liq, fondo: qs.B * fm, vari, rata0, rataS, mt: mt ?? t0, ma: ma ?? nRes / 12, cambia, D0};
};
const IN = ['tutti', 'voci', 'abbonamenti', 'profilo', 'saldi', 'scenari'];

dash.calc('scelte', {title: 'Scenari', description: 'Gli scenari pronti e quelli salvati da voi, con la quota di risparmio.', inputs: IN,
  fn: (tutti, voci, abbonamenti, profilo, saldi, scenari) => K.PRONTI.map(p => K.pronto(p.id)).concat(K.listaScenari(scenari)).map(s => { const m = K.simula(tutti, voci, abbonamenti, profilo, saldi, s); return {id: s.id, nome: s.nome, pronto: s.auto ? 1 : 0, risparmio: r0(m.q.R), quota: m.E > 0 ? r1(m.q.R / m.E * 100) : 0}; })});

dash.calc('voci_piano', {title: 'Le mosse del piano', description: 'Per ogni voce: quanto spendete di solito al mese (o il valore già noto), quanto nel piano, e quanto si libera.', inputs: IN,
  fn: (tutti, voci, abbonamenti, profilo, saldi, scenari) => { const m = K.simula(tutti, voci, abbonamenti, profilo, saldi, K.scenarioAttivo(scenari, profiloMap(profilo)));
    return m.righe.map(r => ({voce: r.voce, gruppo: r.gruppo, calcolo: r.calcolo === 'mutuo' && !K.haMutuo(m.P) ? '' : r.calcolo, azione: r.azione, base: r0(r.base), scenario: r0(r.scenario), budget: r.budget === null ? null : r0(r.budget), libera: r0(r.base) - r0(r.scenario), libera_anno: (r0(r.base) - r0(r.scenario)) * 12})); }});

dash.calc('piano', {title: 'Risultato del piano', description: 'Risparmio, quote e distanza dall\'obiettivo dello scenario scelto, contro oggi.', inputs: IN,
  fn: (tutti, voci, abbonamenti, profilo, saldi, scenari) => { const m = K.simula(tutti, voci, abbonamenti, profilo, saldi, K.scenarioAttivo(scenari, profiloMap(profilo))); const ob = m.E * m.ob / 100, q1 = (v, e) => e > 0 ? r1(v / e * 100) : 0;
    return [{id: m.s.id, nome: m.s.nome, pronto: m.s.auto ? 1 : 0, entrate: r0(m.E), base: r0(m.q0.R), base_quota: q1(m.q0.R, m.E0), risparmio: r0(m.q.R), risparmio_anno: r0(m.q.R) * 12, quota: q1(m.q.R, m.E), bisogni: r0(m.q.B), desideri: r0(m.q.D), bisogni_quota: q1(m.q.B, m.E), desideri_quota: q1(m.q.D, m.E),
      delta: r0(m.q.R) - r0(m.q0.R), obiettivo: r0(ob), obiettivo_quota: m.ob, manca: Math.max(r0(ob) - r0(m.q.R), 0), settimana: r0(m.vari * 12 / 52), fondo: r0(m.fondo), fondo_mesi: m.fm, mesi_fondo: m.liq >= m.fondo ? 0 : m.q.R - m.pac > 0 ? Math.ceil((m.fondo - m.liq) / (m.q.R - m.pac)) : null,
      rata: r0(m.rataS), rata_base: r0(m.rata0), tasso: m.mt, anni: r1(m.ma), surroga: m.cambia ? 1 : 0}]; }});

dash.calc('abb', {title: 'Abbonamenti', description: 'Gli abbonamenti con il prezzo di oggi e lo stato nello scenario.', inputs: IN,
  fn: (tutti, voci, abbonamenti, profilo, saldi, scenari) => K.simula(tutti, voci, abbonamenti, profilo, saldi, K.scenarioAttivo(scenari, profiloMap(profilo))).abb.map(a => ({nome: a.nome, prezzo: a.prezzo, attivo: a.attivo ? 1 : 0, attivo0: a.attivo0 ? 1 : 0, extra: a.extra ? 1 : 0, mese: Math.round(a.scenario * 100) / 100}))});

dash.calc('cinque', {title: 'Tra 5 anni', description: 'Soldi accumulati sul conto e nel PAC se ogni mese va come nello scenario, contro come oggi.', inputs: IN,
  fn: (tutti, voci, abbonamenti, profilo, saldi, scenari) => { const m = K.simula(tutti, voci, abbonamenti, profilo, saldi, K.scenarioAttivo(scenari, profiloMap(profilo))); const st = meseIdx(m.P.inizio_simulazione || new Date().toISOString().slice(0, 7)), p0 = num(m.P.pac_mensile) ?? 0; let c = m.liq, cb = m.liq, v = num(m.P.pac_valore) ?? 0, vb = v; const out = [{mese: idxMese(st - 1), piano: r0(c + v), oggi: r0(cb + vb), pac: r0(v)}];
    for (let i = 0; i < 60; i++) { c += m.q.R - m.pac; cb += m.q0.R - p0; v = v * (1 + m.rend / 1200) + m.pac; vb = vb * (1 + m.rend / 1200) + p0; out.push({mese: idxMese(st + i), piano: r0(c + v), oggi: r0(cb + vb), pac: r0(v)}); } return out; }});

// ───────── 100 euro ─────────
dash.calc('cento', {title: 'Di ogni 100 € che entrano', description: 'Come si dividono 100 € di entrate tra bisogni, desideri e risparmio: finora, nel piano scelto e nell\'obiettivo. I contanti sono divisi in proporzione.', inputs: ['tutti', 'profilo', 'piano'],
  fn: (tutti, profilo, piano) => { const P = profiloMap(profilo), mesi = mesiCompleti(tutti), n = mesi.length || 1; const g = {Bisogni: 0, Desideri: 0, Contanti: 0}; let E = 0; tutti.forEach(r => { if (!mesi.includes(r.mese)) return; if (r.tipo === 'Entrata') E += +r.importo; else if (uscita(r)) g[gruppoDi(r)] -= +r.importo; });
    if (E <= 0) return [];
    const t = g.Bisogni + g.Desideri || 1, B = g.Bisogni * (1 + g.Contanti / t), D = g.Desideri * (1 + g.Contanti / t), p = piano[0]; const ob = [num(P.obiettivo_bisogni) ?? 50, num(P.obiettivo_desideri) ?? 30, num(P.obiettivo_risparmio) ?? 20];
    const f = (stato, v, En) => ['Bisogni', 'Desideri', 'Risparmio'].map((k, i) => ({stato, gruppo: k, quota: r1(v[i] / En * 100), mese: r0(v[i])}));
    return [...f('finora', [B / n, D / n, (E - B - D) / n], E / n), ...f('piano', [p.bisogni, p.desideri, p.risparmio], p.entrate), ...f('obiettivo', ob.map(x => x * E / n / 100), E / n)]; }});
dash.calc('fette', {title: 'Cosa c\'è dentro', description: 'Le voci più grandi di bisogni e desideri, in euro su 100 di entrate e in media al mese.', inputs: ['tutti', 'voci'],
  fn: (tutti, voci) => { const A = aggrega(tutti), cfg = vociCfg(voci); return cfg.filter(v => v.gruppo !== 'Contanti').map(v => { const m = v.sc.reduce((a, k) => a + (A.tot.get(k) || 0), 0) / A.n; return {gruppo: v.gruppo, voce: v.voce, mese: r0(m), quota: A.E > 0 ? r1(m / A.E * 100) : 0}; }).filter(x => x.mese > 0).sort((a, b) => b.mese - a.mese); }});

dash.calc('periodi', {title: 'I periodi speciali', description: 'Quanto è costato in più ogni periodo, nelle voci collegate, rispetto a una stagione normale.', inputs: ['tutti', 'eventi'],
  fn: (tutti, eventi) => { const nn = (s) => String(s).replace(/,/g, ''), n = mesiCompleti(tutti).length || 1; return (eventi || []).map(e => { const v = String(e.sottocategorie).split('|').map(nn), R = tutti.filter(r => spesa(r) && v.includes(nn(r.sottocategoria))); const nel = -R.filter(r => r.data >= e.dal && r.data <= e.al).reduce((a, r) => a + +r.importo, 0), gg = (new Date(e.al) - new Date(e.dal)) / 864e5 + 1, med = -R.reduce((a, r) => a + +r.importo, 0) / (n * 30.4) * gg; return {ordine: +e.ordine, nome: e.nome, dal: e.dal, al: e.al, sottocategorie: e.sottocategorie, in_piu: r0(nel - med), perche: e.perche}; }).sort((a, b) => a.dal.localeCompare(b.dal)); }});

dash.calc('fonti', {title: 'Fin dove arrivano i dati', description: 'Per ogni conto o carta: numero di movimenti, prima e ultima data.', inputs: ['tutti'],
  fn: (tutti) => { const m = new Map(); tutti.forEach(r => { if (/stima/i.test(r.fonte)) return; const o = m.get(r.fonte) || {fonte: r.fonte, movimenti: 0, dal: r.data, al: r.data}; o.movimenti++; if (r.data < o.dal) o.dal = r.data; if (r.data > o.al) o.al = r.data; m.set(r.fonte, o); }); return Array.from(m.values()).sort((a, b) => b.movimenti - a.movimenti); }});
