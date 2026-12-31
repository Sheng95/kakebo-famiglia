// ───────── Spese: dove, quando, quanto ─────────
const K = window.KAKEBO; const {all, eur, eur2, pct, piu, mk, ok, errore, mese, giorno, uscita, catDi, mesiCompleti} = K;
const CL = {'Sopravvivenza': 'kk-bis', 'Extra e imprevisti': 'kk-bis2', 'Piaceri e svago': 'kk-des', 'Cultura e tempo libero': 'kk-des2', 'Contanti': 'kk-con'};
const S = {per: 'tutto', mese: null, bimbi: false, via: [], cerca: '', ev: null, n: 25}; const DR = ['sp_via', 'sp_modo', 'sp_tot', 'sp_mesi', 'sp_periodi', 'sp_perche', 'sp_lista', 'sp_mov'];
const ridisegna = () => DR.forEach(n => dash.draw(n));
const senza = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); const nn = (s) => String(s).replace(/,/g, '');
let memo = {};
const base = () => { const d = ok('tutti'); if (!d) return null; if (memo.d !== d) { const m = mesiCompleti(d); memo = {d, mesi: m, usc: d.filter(r => uscita(r) && m.includes(r.mese))}; } return memo; };
const vista = () => { const b = base(); if (!b) return null; const mesi = S.per === 'tutto' ? b.mesi : b.mesi.slice(-+S.per); const q = senza(S.cerca.trim());
  const nel = b.usc.filter(r => (!S.bimbi || r.bambini === 'sì') && S.via.every(v => v.t === 'cat' ? catDi(r) === v.v : v.t === 'sc' ? r.sottocategoria === v.v : r.esercente === v.v) && (!q || senza(r.esercente + ' ' + r.sottocategoria + ' ' + r.descrizione).includes(q)));
  const per = nel.filter(r => mesi.includes(r.mese)); let qui = per; const e = evento(); if (S.mese) qui = per.filter(r => r.mese === S.mese); else if (e) { const sc = String(e.sottocategorie).split('|').map(nn); qui = per.filter(r => r.data >= e.dal && r.data <= e.al && sc.includes(nn(r.sottocategoria))); }
  return {mesi, nel, per, qui, tutti: b.mesi}; };
const evento = () => S.ev ? (ok('periodi') || []).find(x => x.nome === S.ev) : null;
const somma = (r) => -r.reduce((a, x) => a + +x.importo, 0);
const colore = () => { const c = S.via.find(v => v.t === 'cat'); return c ? CL[c.v] : 'kk-bis'; };
K.speseMese = (m) => { S.mese = m; S.via = []; S.ev = null; S.per = 'tutto'; premi(); ridisegna(); };
const premi = () => all('[data-periodo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.periodo === S.per)));
all('[data-periodo]').forEach(b => b.addEventListener('click', () => { S.per = b.dataset.periodo; S.mese = null; S.ev = null; premi(); ridisegna(); }));
all('#kk-bimbi').forEach(c => c.addEventListener('change', () => { S.bimbi = c.checked; ridisegna(); }));
let t = null; all('#kk-cerca').forEach(i => i.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { S.cerca = i.value; S.n = 25; ridisegna(); }, 160); }));

dash.draw('sp_via', (el) => { el.replaceChildren(); const pezzi = [{n: 'Tutte le spese', f: () => { S.via = []; }}].concat(S.via.map((v, i) => ({n: v.v, f: () => { S.via = S.via.slice(0, i + 1); }})));
  pezzi.forEach((p, i) => { if (i) el.appendChild(mk('span', '', '›')); if (i === pezzi.length - 1) el.appendChild(mk('b', '', p.n)); else { const b = mk('button', '', p.n); b.type = 'button'; b.addEventListener('click', () => { p.f(); S.n = 25; ridisegna(); }); el.appendChild(b); } }); });
dash.draw('sp_tot', (el) => { const v = vista(); if (!v) return errore(el, 'tutti'); el.replaceChildren(); const n = v.mesi.length || 1, tot = somma(v.per), med = tot / n;
  if (S.mese) { const q = somma(v.qui), d = q - med; el.append(mk('span', 'kk-n', eur(q)), mk('span', 'kk-mut', 'a ' + mese(S.mese, true) + ', '), mk('span', d > 0 ? 'kk-su' : 'kk-giu', eur(Math.abs(d)) + (d > 0 ? ' più della media' : ' meno della media')));
    const b = mk('button', 'kk-link', 'Tutti i mesi'); b.type = 'button'; b.addEventListener('click', () => { S.mese = null; ridisegna(); }); el.appendChild(b); }
  else if (evento()) el.append(mk('span', 'kk-n', eur(somma(v.qui))), mk('span', 'kk-mut', `dal ${giorno(evento().dal)} al ${giorno(evento().al)}`));
  else el.append(mk('span', 'kk-n', eur(med)), mk('span', 'kk-mut', 'al mese · ' + eur(tot) + ' in ' + n + ' mesi')); });
dash.draw('sp_mesi', (el) => { const v = vista(); if (!v) return errore(el, 'tutti'); const e = S.ev && (ok('periodi') || []).find(x => x.nome === S.ev), m = new Map(v.mesi.map(x => [x, 0])); v.per.forEach(r => m.set(r.mese, m.get(r.mese) - +r.importo));
  K.colonne(el, Array.from(m, ([k, x]) => ({k, et: mese(k), v: x, cls: colore(), spento: S.mese ? k !== S.mese : e ? k < e.dal.slice(0, 7) || k > e.al.slice(0, 7) : false, tip: `${mese(k, true)}|${eur(x)}`})), {h: 200, nome: 'Spesa di ogni mese per quello che avete scelto', valori: true, clic: (k) => { S.mese = S.mese === k ? null : k; S.ev = null; S.n = 25; ridisegna(); }}); });
dash.draw('sp_periodi', (el) => { const d = ok('periodi'); el.replaceChildren(); if (!d) return; d.forEach(p => { const b = mk('button', 'kk-chip', p.nome); b.type = 'button'; b.setAttribute('aria-pressed', String(S.ev === p.nome)); b.addEventListener('click', () => { S.ev = S.ev === p.nome ? null : p.nome; S.mese = null; S.per = 'tutto'; premi(); ridisegna(); }); el.appendChild(b); }); });
dash.draw('sp_perche', (el) => { const e = S.ev && (ok('periodi') || []).find(x => x.nome === S.ev); el.replaceChildren(); if (!e) return; el.append(mk('b', 'kk-su', piu(e.in_piu)), document.createTextNode(' rispetto al solito. ' + e.perche)); });
dash.draw('sp_modo', (el) => { el.textContent = S.mese ? 'In totale a ' + mese(S.mese, true) : S.ev ? 'In totale nel periodo' : 'In media al mese'; });
dash.draw('sp_lista', (el) => {
  const v = vista(); if (!v) return errore(el, 'tutti'); el.replaceChildren(); const liv = S.via.length, chiave = [catDi, r => r.sottocategoria, r => r.esercente][liv];
  if (!v.qui.length) { el.appendChild(mk('p', 'kk-mut', 'Nessuna spesa qui.')); return; }
  if (liv > 2) { el.appendChild(mk('p', 'kk-mut', v.qui.length + ' movimenti: li trovate nell’elenco.')); return; }
  const uno = S.mese || S.ev, n = uno ? 1 : v.mesi.length || 1, g = d3.rollups(v.qui, somma, chiave).sort((a, b) => b[1] - a[1]), tot = d3.sum(g, x => x[1]) || 1, max = g[0][1] || 1; const ult = v.tutti.slice(-6), pri = v.tutti.slice(0, -6), prova = S.per === 'tutto' && !uno && liv < 2 && pri.length > 2;
  g.slice(0, liv === 2 ? 15 : 30).forEach(([k, x]) => { const b = mk('button', 'kk-riga ' + (liv ? colore() : CL[k])); b.type = 'button'; const p = mk('span', 'kk-pista'), i = mk('i'); i.style.width = Math.max(x, 0) / max * 100 + '%'; p.appendChild(i); const num = mk('span', 'kk-n', eur(x / n)); b.append(mk('span', 'kk-nome', k), num, p, mk('small', '', pct(x / tot * 100)));
    if (prova) { const s = (mm) => somma(v.nel.filter(r => chiave(r) === k && mm.includes(r.mese))) / mm.length, d = s(ult) - s(pri); if (Math.abs(d) >= 20) b.appendChild(mk('small', d > 0 ? 'kk-su' : 'kk-giu', (d > 0 ? '▲ ' : '▼ ') + eur(Math.abs(d)) + ' negli ultimi 6 mesi')); }
    b.addEventListener('click', () => { S.via = S.via.concat({t: ['cat', 'sc', 'es'][liv], v: k}); S.n = 25; ridisegna(); }); el.appendChild(b); });
  if (liv === 2 && g.length > 15) el.appendChild(mk('p', 'kk-mut kk-pic', 'e altri ' + (g.length - 15) + ' negozi'));
});
dash.draw('sp_mov', (el) => { const v = vista(); if (!v) return errore(el, 'tutti'); el.replaceChildren(); let R = v.qui;
  const grandi = !S.mese && !S.via.length && !S.cerca; R = R.slice().sort(grandi ? (a, b) => +a.importo - +b.importo : (a, b) => b.data.localeCompare(a.data)); if (grandi) el.appendChild(mk('p', 'kk-mut kk-pic', 'I più grandi del periodo'));
  R.slice(0, S.n).forEach(r => { const d = mk('div', 'kk-mv'); const c = mk('span', '', r.esercente); c.appendChild(mk('small', 'kk-mut', ' ' + (S.via.length > 1 ? '' : r.sottocategoria))); d.append(mk('span', 'kk-mut', giorno(r.data)), c, mk('span', '', eur2(-r.importo))); el.appendChild(d); });
  if (!R.length) el.appendChild(mk('p', 'kk-mut', 'Nessun movimento.')); if (R.length > S.n) { const b = mk('button', 'kk-link', 'Mostrane altri (' + (R.length - S.n) + ')'); b.type = 'button'; b.addEventListener('click', () => { S.n += 50; dash.draw('sp_mov'); }); el.appendChild(b); } });
