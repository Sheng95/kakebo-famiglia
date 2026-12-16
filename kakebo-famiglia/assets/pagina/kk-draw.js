const K = window.KAKEBO = window.KAKEBO || {};
const spesa = (r) => K.spesa(r);

let kkHide = false;
try { kkHide = localStorage.getItem('kk-nascondi') === '1'; } catch (e) {}
const _eur0 = new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const _eur2 = new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',minimumFractionDigits:2});
const eur0 = {format: (v) => kkHide ? '••• €' : _eur0.format(v)};
const eur2 = {format: (v) => kkHide ? '••• €' : _eur2.format(v)};
const soldi = (t) => String(t).replace(/\[\[(\d+)\]\]/g, (_, n) => eur0.format(+n));
const pct = (v) => new Intl.NumberFormat('it-IT',{maximumFractionDigits:1}).format(v) + '%';
const sign = (v) => (v>0?'+':'');
const fdate = (s) => String(s).replace(/(\d{4})-(\d{2})-(\d{2})/g, (_,y,m,d)=>d+'/'+m+'/'+y.slice(2));
const enc = (t) => String(t).replace(/%/g,'%25').replace(/&/g,'%26').replace(/=/g,'%3D');
const mark = (el, src, field, where) => { el.setAttribute('data-source',src); el.setAttribute('data-field',field); if (where) el.setAttribute('data-where', where); return el; };
const mk = (tag, text, cls) => { const e=document.createElement(tag); if (text!=null) e.textContent=text; if (cls) e.className=cls; return e; };

function field(name, src, f, fmt, cls){
  dash.draw(name, (el) => {
    const d = dash.data(src);
    if (d.status !== 'ok' || !d.data || !d.data.length) { el.textContent = '—'; if (d.status!=='loading') el.classList.remove('dash-skeleton'); return; }
    const v = typeof f === 'function' ? f(d.data) : d.data[0][f];
    el.textContent = typeof fmt === 'function' ? fmt(v) : fmt.format(v); el.classList.remove('dash-skeleton');
    if (cls) { el.classList.toggle('kk-bad', cls(v)==='bad'); el.classList.toggle('kk-ok', cls(v)==='ok'); }
  });
}
const saldo = (voce) => (rows) => +rows.find(r=>r.voce===voce).saldo;
const reg = (voce, f) => (rows) => rows.find(r=>r.voce===voce)[f];
field('mesi','kpi','mesi',String);
field('k_entrate','kpi','entrate',eur0); field('k_uscite','kpi','uscite',eur0); field('k_risp','kpi','risparmio_pct',pct);
field('k_bis','regola',reg('Bisogni','quota'),pct);
field('c_entrate','kpi','entrate',eur0); field('c_entmese','kpi','entrate_mese',eur0);
field('c_uscite','kpi','uscite',eur0); field('c_uscmese','kpi','uscite_mese',eur0);
field('c_avanzo','kpi','avanzo',(v)=>sign(v)+eur0.format(v),(v)=>v<0?'bad':null);
field('c_sf','saldi',saldo('Saldo finale'),eur2);
field('c_var','kpi','variazione',(v)=>sign(v)+eur2.format(v),(v)=>v<0?'bad':'ok');
field('b_tot','kpi','bambini_spesa',eur0); field('b_ass','kpi','bambini_entrate',eur0);
field('r_carte','kpi','giro_carte',eur0); field('r_welfare','kpi','welfare',eur0); field('r_stima','kpi','stima',eur0); field('r_escl','kpi','esclusi',eur0);
field('p_nuovo','pianotot','risparmio_nuovo',eur0); field('p_quota','pianotot','quota_nuova',pct); field('p_target','pianotot','target',eur0);
field('p_int','pianotot','interessi_mese',eur0); field('p_tb','pianotot','taglio_bisogni',eur0); field('p_td','pianotot','taglio_desideri',eur0);
field('p_tbq','pianotot','quota_tagli_bisogni',(v)=>v+'%'); field('p_bn','pianotot','bisogni_nuovi',pct); field('p_dn','pianotot','desideri_nuovi',pct); field('p_cap','pianotot','capitale_mese',eur0);
field('v_tot','kpi','da_chiarire',eur0);
field('bt_risp','budgettot','risparmio',eur0); field('bt_rq','budgettot','risparmio_quota',pct); field('bt_bq','budgettot','bisogni_quota',pct); field('bt_dq','budgettot','desideri_quota',pct); field('bt_rata','budgettot','rata_oggi',eur0); field('bt_r2','budgettot','risparmio_rata_oggi',eur0); field('k_pac','kpi','pac',eur0); field('c_pac','kpi','pac',eur0);

const colorOf = (g) => g === 'Non dettagliate' ? 'var(--cds-chart-muted)' : dash.colors[KK_GROUPS.indexOf(g) % dash.colors.length];
[0,1,2,3,4].forEach(i => dash.draw('lg'+i, (el) => { el.style.background = colorOf(KK_GROUPS[i]); }));

function bars(el, rows, labelKey, valKey, src, colorFn, extra){
  el.replaceChildren();
  const max = d3.max(rows, r=>Math.abs(r[valKey])) || 1;
  rows.forEach(r=>{
    const row = mk('div',null,'kk-row');
    const t = mk('div',null,'kk-track'); const b = mk('div',null,'kk-bar');
    b.style.width = (Math.abs(r[valKey])/max*100)+'%'; b.style.background = colorFn(r); t.appendChild(b);
    const n = mk('span',null,'kk-num');
    n.appendChild(mark(mk('b', (valKey==='delta'?sign(r[valKey]):'')+eur0.format(r[valKey])), src, valKey, labelKey+'='+enc(r[labelKey])));
    if (extra) { const e = extra(r); if (e) n.appendChild(e); }
    row.append(mk('span', r[labelKey]), t, n); el.appendChild(row);
  });
}
const nota = (src, keyName, keyVal, parts) => { const s = mk('span',null,'kk-note'); parts.forEach(p => s.append(typeof p==='string' ? p : mark(mk('span', p.text), src, p.field, keyName+'='+enc(keyVal)))); return s; };
const fail = (el, d) => { el.textContent = d.status==='loading' ? '' : 'Dati non disponibili.'; };

dash.draw('cat', (el) => {
  const d = dash.data('categorie'); if (d.status !== 'ok') return fail(el,d);
  bars(el, d.data, 'categoria', 'totale', 'categorie', (r)=>colorOf(r.categoria),
    (r)=>nota('categorie','categoria',r.categoria,[' · ',{text:eur0.format(r.mese),field:'mese'},'/mese · ',{text:pct(r.quota),field:'quota'}]));
});
const subOf = (cat) => (el) => {
  const d = dash.data('sottocat'); if (d.status !== 'ok') return fail(el,d);
  bars(el, d.data.filter(r=>r.kakebo===cat), 'sottocategoria', 'totale', 'sottocat', ()=>colorOf(cat),
    (r)=>nota('sottocat','sottocategoria',r.sottocategoria,[' · ',{text:eur0.format(r.mese),field:'mese'},'/mese · ',{text:pct(r.quota),field:'quota'}]));
};
dash.draw('sopr', subOf('Sopravvivenza'));
dash.draw('piac', subOf('Piaceri e svago'));
dash.draw('kids', (el) => {
  const d = dash.data('bambini'); if (d.status !== 'ok') return fail(el,d);
  bars(el, d.data, 'sottocategoria', 'totale', 'bambini', (r)=>colorOf(r.kakebo), (r)=>{ const s=mk('span',' · '+r.kakebo,'kk-note'); return s; });
});
dash.draw('aum', (el) => {
  const d = dash.data('sottocat'); if (d.status !== 'ok') return fail(el,d);
  const rows = d.data.filter(r=>r.delta>=15).sort((a,b)=>b.delta-a.delta).slice(0,12);
  bars(el, rows, 'sottocategoria', 'delta', 'sottocat', ()=>'var(--cds-chart-status-critical)',
    (r)=>nota('sottocat','sottocategoria',r.sottocategoria,[' al mese · da ',{text:eur0.format(r.primi6),field:'primi6'},' a ',{text:eur0.format(r.ultimi6),field:'ultimi6'}]));
});

function rowsTable(tb, src, rows, cells){
  tb.replaceChildren();
  rows.forEach(r => { const tr = mk('tr'); cells(r).forEach(([v,cls]) => tr.appendChild(mk('td', v, cls||''))); tb.appendChild(tr); });
}
dash.draw('regtab', (tb) => {
  const d = dash.data('regola'); if (d.status !== 'ok') { tb.replaceChildren(); return; }
  rowsTable(tb, 'regola', d.data, r => [[r.voce],[eur0.format(r.mese),'kk-r'],[pct(r.quota),'kk-r'],[eur0.format(r.obiettivo_mese)+' ('+r.obiettivo+'%)','kk-r'],
    [sign(r.scarto)+eur0.format(r.scarto),'kk-r '+((r.voce==='Risparmio') === (r.scarto<0) ? 'kk-bad' : 'kk-ok')]]);
});
// Testo e valori al passaggio del mouse (o al tocco/focus) sui segmenti di una barra divisa
const tipSu = (el) => {
  const tip = mk('div', null, 'kk-tip'); tip.hidden = true; el.appendChild(tip);
  el.querySelectorAll('[data-tip]').forEach(s => {
    s.tabIndex = 0;
    const show = () => { tip.textContent = s.dataset.tip; tip.hidden = false;
      const x = s.offsetLeft + s.offsetWidth/2 - tip.offsetWidth/2;
      tip.style.left = Math.max(0, Math.min(x, el.clientWidth - tip.offsetWidth)) + 'px'; tip.style.top = (el.clientHeight + 4) + 'px'; };
    const hide = () => { tip.hidden = true; };
    s.addEventListener('pointerenter', show); s.addEventListener('focus', show); s.addEventListener('pointerleave', hide); s.addEventListener('blur', hide);
  });
};
const split = (useTarget) => (el) => {
  const d = dash.data('regola'); el.replaceChildren(); if (d.status !== 'ok') return;
  const cols = {Bisogni:dash.colors[0], Desideri:dash.colors[3 % dash.colors.length], Risparmio:'var(--color-ok)'};
  d.data.forEach(r => { const q = useTarget ? r.obiettivo : Math.max(r.quota,0);
    const b = mk('div', r.voce+' '+pct(q)); b.style.width = q+'%'; b.style.background = cols[r.voce];
    b.dataset.tip = useTarget ? `${r.voce}: obiettivo ${r.obiettivo}% delle entrate · ${eur0.format(r.obiettivo_mese)} al mese`
      : `${r.voce}: ${pct(r.quota)} delle entrate · ${eur0.format(r.mese)} al mese`;
    if (!useTarget) mark(b,'regola','quota','voce='+enc(r.voce)); el.appendChild(b); });
  tipSu(el);
};
dash.draw('split_now', split(false)); dash.draw('split_target', split(true));
dash.draw('pianotab', (tb) => {
  const d = dash.data('piano'); if (d.status !== 'ok') { tb.replaceChildren(); return; }
  rowsTable(tb, 'piano', d.data, r => [[r.gruppo],[r.leva],[eur0.format(r.oggi),'kk-r'],[eur0.format(r.obiettivo),'kk-r'],['+'+eur0.format(r.risparmio),'kk-r kk-ok'],[soldi(r.come)]]);
});
dash.draw('pontetab', (tb) => {
  const d = dash.data('ponte'); if (d.status !== 'ok') { tb.replaceChildren(); return; }
  rowsTable(tb, 'ponte', d.data, (r,i) => [[r.voce],[sign(r.importo)+eur0.format(r.importo),'kk-r'],[r.nota]]);
  const rs = tb.querySelectorAll('tr'); [rs[0], rs[rs.length-1]].forEach(tr => tr && (tr.style.fontWeight = '600'));
});
dash.draw('budgettab', (tb) => {
  const d = dash.data('budget'); if (d.status !== 'ok') { tb.replaceChildren(); return; }
  rowsTable(tb, 'budget', d.data, (r) => [[r.gruppo],[r.voce],[eur0.format(r.oggi),'kk-r'],[eur0.format(r.budget),'kk-r'],[sign(r.differenza)+eur0.format(r.differenza),'kk-r'+(r.differenza<0?' kk-ok':r.differenza>0?' kk-bad':'')],[soldi(r.azione)]]);
});
dash.draw('esertab', (tb) => {
  const d = dash.data('esercenti'); if (d.status !== 'ok') { tb.replaceChildren(); return; }
  rowsTable(tb, 'esercenti', d.data, r => [[r.esercente],[r.tipo],[String(r.n),'kk-r'],[eur0.format(r.totale),'kk-r']]);
});
dash.draw('vertab', (tb) => {
  const d = dash.data('verifica'); if (d.status !== 'ok') { tb.replaceChildren(); return; }
  rowsTable(tb, 'verifica', d.data, r => [[r.esercente],[r.sottocategoria],[String(r.n),'kk-r'],[eur0.format(r.totale),'kk-r'],[fdate(r.periodo)]]);
});
dash.draw('subtab', (tb) => {
  const d = dash.data('sottocat'); if (d.status !== 'ok') { tb.replaceChildren(); return; }
  rowsTable(tb, 'sottocat', d.data, r => [[r.kakebo],[r.sottocategoria],[eur0.format(r.totale),'kk-r'],[eur0.format(r.mese),'kk-r'],[eur0.format(r.primi6),'kk-r'],[eur0.format(r.ultimi6),'kk-r'],
    [sign(r.delta)+eur0.format(r.delta),'kk-r'+(r.delta>20?' kk-bad':r.delta<-20?' kk-ok':'')]]);
});

dash.draw('eventi', (el) => {
  const d = dash.data('eventicalc'); el.replaceChildren(); if (d.status !== 'ok') return fail(el,d);
  d.data.forEach(e => {
    const c = mk('div', null, 'kk-card kk-alert'+(e.in_piu>500?' kk-red':''));
    const w = 'nome='+enc(e.nome);
    const p1 = mk('p', null, 'kk-note'); p1.textContent = fdate(e.periodo);
    const p2 = mk('p'); p2.append('Spesa nelle voci collegate: ', mark(mk('b', eur0.format(e.totale)),'eventicalc','totale',w), ', cioè ',
      mark(mk('b', sign(e.in_piu)+eur0.format(e.in_piu)),'eventicalc','in_piu',w), ' rispetto a un periodo normale.');
    c.append(mk('h3', e.nome), p1, p2, mk('p', soldi(e.perche), 'kk-sub'));
    el.appendChild(c);
  });
});

const mfmt = (s, short) => { const [yy,mm] = s.split('-'); return ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][+mm-1] + (short ? '' : ' '+yy.slice(2)); };
dash.draw('heathead', (th) => {
  const d = dash.data('mensile'); th.replaceChildren(); if (d.status !== 'ok') return;
  const tr = mk('tr'); tr.appendChild(mk('th','Categoria')); d.data.forEach(r => tr.appendChild(mk('th', mfmt(r.mese), 'kk-r'))); tr.appendChild(mk('th','Media','kk-r')); th.appendChild(tr);
});
dash.draw('heatbody', (tb) => {
  const d = dash.data('mensile'); tb.replaceChildren(); if (d.status !== 'ok') return;
  KK_GROUPS.concat(['Entrate']).forEach(g => {
    const vals = d.data.map(r=>r[g]); const avg = d3.mean(vals); const mx = d3.max(vals);
    const tr = mk('tr'); tr.appendChild(mk('td', g));
    d.data.forEach(r => { const td = mk('td', eur0.format(r[g]), 'kk-r');
      if (g!=='Entrate' && r[g] > avg && mx > avg) { const a = 0.12 + 0.6*(r[g]-avg)/(mx-avg); td.style.background = `color-mix(in srgb, var(--cds-chart-status-critical) ${Math.round(a*100)}%, transparent)`; }
      tr.appendChild(td); });
    tr.appendChild(mk('td', eur0.format(avg), 'kk-r')); tb.appendChild(tr);
  });
});

dash.draw('month', {
  mount: (el) => { const tip = mk('div',null,'kk-tip'); tip.hidden = true; return {tip}; },
  update: (el, made) => {
    const d = dash.data('mensile');
    el.querySelectorAll('svg,.kk-msg').forEach(n=>n.remove());
    if (d.status !== 'ok') { if (d.status!=='loading') el.appendChild(mk('p','Grafico non disponibile.','kk-msg kk-note')); return; }
    if (!made.tip.isConnected) el.appendChild(made.tip);
    const rows = d.data, W = el.clientWidth || 600, H = 300, m = {t:10,r:10,b:28,l:56};
    const x = d3.scaleBand().domain(rows.map(r=>r.mese)).range([m.l, W-m.r]).padding(0.25);
    const ymax = d3.max(rows, r=>Math.max(r.Entrate, d3.sum(KK_GROUPS, g=>r[g])));
    const y = d3.scaleLinear().domain([0, ymax]).nice().range([H-m.b, m.t]);
    const svg = d3.select(el).insert('svg', ':first-child').attr('width', W).attr('height', H).attr('role','img').attr('aria-label','Uscite mensili per categoria Kakebo, impilate, con la linea delle entrate');
    svg.append('g').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W-m.l-m.r)).tickFormat(v=>kkHide ? '' : eur0.format(v)))
      .call(g=>{g.select('.domain').remove(); g.selectAll('line').attr('stroke','var(--cds-chart-grid)');});
    const xa = svg.append('g').attr('transform',`translate(0,${H-m.b})`).call(d3.axisBottom(x).tickFormat(s=>mfmt(s, W<520)).tickSize(0));
    xa.select('.domain').attr('stroke','var(--cds-chart-axis)');
    if (W < 440) xa.selectAll('text').filter((_,i)=>i%2).remove();
    d3.stack().keys(KK_GROUPS)(rows).forEach(s => svg.append('g').selectAll('rect').data(s).join('rect')
      .attr('x', p=>x(p.data.mese)).attr('width', x.bandwidth()).attr('y', p=>y(p[1])).attr('height', p=>Math.max(0,y(p[0])-y(p[1]))).style('fill', colorOf(s.key)));
    svg.append('path').datum(rows).attr('fill','none').style('stroke','var(--color-fg)').attr('stroke-width',2)
      .attr('d', d3.line().x(r=>x(r.mese)+x.bandwidth()/2).y(r=>y(r.Entrate)));
    svg.append('g').selectAll('circle').data(rows).join('circle').attr('r',3).attr('cx',r=>x(r.mese)+x.bandwidth()/2).attr('cy',r=>y(r.Entrate)).style('fill','var(--color-fg)');
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x',r=>x(r.mese)-x.step()*x.paddingInner()/2).attr('width',x.step()).attr('y',m.t).attr('height',H-m.t-m.b).attr('fill','transparent')
      .on('pointerenter pointermove', (ev, r) => {
        const tip = made.tip; tip.hidden = false; tip.replaceChildren();
        const tot = d3.sum(KK_GROUPS, g=>r[g]);
        [[mfmt(r.mese)+' — entrate', r.Entrate], ...KK_GROUPS.map(g=>[g, r[g]]), ['Totale uscite', tot]].forEach(([k,v],i)=>{ const dv=mk('div', k+': '+eur0.format(v)); if(i===0||i===6) dv.style.fontWeight='600'; tip.appendChild(dv); });
        const [px,py] = d3.pointer(ev, el); const tw = tip.offsetWidth;
        tip.style.left = Math.min(Math.max(0, px+12), W - tw) + 'px'; tip.style.top = Math.max(0, py-20) + 'px';
      })
      .on('pointerleave', () => { made.tip.hidden = true; });
  }
});

window.kkFiltro = '';
document.querySelectorAll('#kk-nascondi').forEach(c => {
  c.checked = kkHide;
  c.addEventListener('change', () => {
    kkHide = c.checked;
    try { localStorage.setItem('kk-nascondi', kkHide ? '1' : '0'); } catch (e) {}
    new Set(Array.from(document.querySelectorAll('[data-draw]'), el => el.getAttribute('data-draw'))).forEach(n => dash.draw(n));
  });
});
document.querySelectorAll('#kk-filtro').forEach(s => s.addEventListener('change', () => { window.kkFiltro = s.value; dash.draw('tx'); dash.draw('txcount'); }));
function filtrati(){
  const d = dash.data('movimenti'); if (d.status !== 'ok') return null;
  const f = window.kkFiltro; if (!f) return d.data;
  const k = f.slice(0,1), v = f.slice(2);
  return d.data.filter(r => k==='k' ? (r.kakebo===v && spesa(r)) : k==='b' ? r.bambini==='sì' : k==='t' ? r.tipo===v : k==='f' ? r.fonte===v : r.verificare==='sì');
}
dash.draw('txcount', (el) => {
  const rows = filtrati(); if (!rows) { el.textContent='—'; return; }
  el.textContent = rows.length + ' movimenti · somma ' + eur2.format(d3.sum(rows, r=>+r.importo)) + (rows.length>500 ? ' · mostrati i 500 più recenti' : '');
});
dash.draw('tx', (tb) => {
  const rows = filtrati(); tb.replaceChildren(); if (!rows) return;
  rows.slice().sort((a,b)=> a.data<b.data?1:a.data>b.data?-1:(+b.id)-(+a.id)).slice(0,500).forEach(r => {
    const tr = mk('tr'); tr.setAttribute('data-key', r.id); const amt = +r.importo;
    [[fdate(r.data)],[r.fonte],[eur2.format(amt),'kk-r'+(amt>0?' kk-ok':'')],[r.kakebo || r.tipo],[r.sottocategoria + (r.verificare==='sì' ? ' (da chiarire)' : '')],[r.esercente],[r.nota || '']]
      .forEach(([v,cls]) => tr.appendChild(mk('td', v, cls||'')));
    tb.appendChild(tr);
  });
});

Object.assign(K, {tipSu, eur0, eur2, pct, sign, fdate, enc, mark, mk, field, bars, nota, fail, rowsTable, colorOf, soldi, mfmt, isHidden: () => kkHide});
