// ───────── Lettore di file: tutto nel browser, nessun invio ─────────
// KL.leggi(bytes, nome) → {formato, righe:[{data, importo, testo, nome, extra}], avvisi:[…], tabella?}
const KL = window.KL = window.KL || {};
const pulisciSpazi = (s) => String(s ?? '').replace(/[\u00a0\s]+/g, ' ').trim();
const norm = (s) => pulisciSpazi(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
KL.norm = norm;

// ── numeri e date ──
const RE_NUM = /^[^\d(+\-−–]*([(+\-−–]?)\s*(?:€|eur|euro)?\s*([\d.,' ]*\d)\s*([)+\-−–]?)\s*(?:€|eur|euro|cr|db|d|c)?\.?$/i;
KL.numero = (v, decimale) => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = pulisciSpazi(v); if (!s || !/\d/.test(s)) return null;
  const m = s.match(RE_NUM); if (!m) return null;
  let n = m[2].replace(/[' ]/g, '');
  const v1 = n.lastIndexOf(','), p1 = n.lastIndexOf('.');
  let dec = decimale;
  if (v1 >= 0 && p1 >= 0) dec = v1 > p1 ? ',' : '.';
  else if (!dec) {
    const sep = v1 >= 0 ? ',' : p1 >= 0 ? '.' : ''; const coda = sep ? n.length - n.lastIndexOf(sep) - 1 : 0;
    const quante = sep ? n.split(sep).length - 1 : 0;
    dec = quante > 1 || (coda === 3 && sep === '.') ? (sep === ',' ? '.' : ',') : sep || ',';
  }
  n = dec === ',' ? n.replace(/\./g, '').replace(',', '.') : n.replace(/,/g, '');
  const x = Number(n); if (!isFinite(x)) return null;
  return /[(\-−–]/.test(m[1]) || /[)\-−–]/.test(m[3]) ? -x : x;
};
const MESI = {gen:1, jan:1, feb:2, mar:3, apr:4, mag:5, may:5, giu:6, jun:6, lug:7, jul:7, ago:8, aug:8, set:9, sep:9, ott:10, oct:10, nov:11, dic:12, dec:12};
const iso = (y, m, d) => { y = +y; if (y < 100) y += 2000; m = +m; d = +d; if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null; return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
KL.data = (v, meseprima, anno) => {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v)) return iso(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : null;
  const s = pulisciSpazi(v); let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return iso(m[1], m[2], m[3]);
  if ((m = s.match(/^(\d{4})(\d{2})(\d{2})(?:\D|\d{6}|$)/))) return iso(m[1], m[2], m[3]);
  if ((m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?!\d)/))) return meseprima ? iso(m[3], m[1], m[2]) : iso(m[3], m[2], m[1]);
  if ((m = s.match(/^(?:[a-z]{3,9}\.?,? )?(\d{1,2})[-/. ]?([a-z]{3})[a-z]*\.?[-/. ,]*(\d{4}|\d{2})?(?!\d)/i)) && MESI[m[2].toLowerCase()]) return m[3] || anno ? iso(m[3] || anno, MESI[m[2].toLowerCase()], m[1]) : null;
  if ((m = s.match(/^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/i)) && MESI[m[1].toLowerCase()]) return iso(m[3], MESI[m[1].toLowerCase()], m[2]);
  if (anno && (m = s.match(/^(\d{1,2})[/.](\d{1,2})(?!\d|[/.]\d)/))) return iso(anno, m[2], m[1]);
  return null;
};

// ── testo: codifica ──
const decodifica = (b) => {
  if (b[0] === 0xEF && b[1] === 0xBB) return new TextDecoder('utf-8').decode(b.subarray(3));
  if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b.subarray(2));
  if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b.subarray(2));
  if (b.length > 3 && b[1] === 0 && b[3] === 0) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); }
};

// ── zip (serve per .xlsx, .ods, .numbers e per gli archivi) ──
const gonfia = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
KL.zip = async (b) => {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Archivio zip rovinato.');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = new Map();
  for (let i = 0; i < n && i < 2000; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const flag = dv.getUint16(p + 8, true), met = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), us = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    out.set(nome, {us, leggi: async () => {
      if (flag & 1) throw new Error('L\'archivio è protetto da password: toglietela e riprovate.');
      if (us > 80e6) throw new Error('File troppo grande.');
      const s = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), d = b.subarray(s, s + cs);
      return met === 0 ? d : gonfia(d);
    }});
    p += 46 + nl + xl + cl;
  }
  return out;
};
const xml = (t) => new DOMParser().parseFromString(t.replace(/^\s+/, ''), 'application/xml');
const loc = (el, nome) => Array.from(el.getElementsByTagName('*')).filter(x => x.localName === nome);
const figlio = (el, ...via) => { let x = el; for (const n of via) { x = x && Array.from(x.children).find(c => c.localName === n); } return x || null; };
const testo = (el) => pulisciSpazi(el ? el.textContent : '');

// ── .xlsx senza librerie ──
const colonna = (r) => { let n = 0; for (const c of r.replace(/\d/g, '')) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
const leggiXlsx = async (z) => {
  const apri = async (n) => { const f = z.get(n); return f ? xml(new TextDecoder().decode(await f.leggi())) : null; };
  const ss = await apri('xl/sharedStrings.xml'); const str = ss ? loc(ss, 'si').map(si => loc(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
  const st = await apri('xl/styles.xml'); const dataFmt = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
  if (st) loc(st, 'numFmt').forEach(f => { const c = (f.getAttribute('formatCode') || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''); if (/[dy]/i.test(c) || /m.*[/-]|[/-].*m/i.test(c)) dataFmt.add(+f.getAttribute('numFmtId')); });
  const xfs = st ? loc(st, 'cellXfs')[0] : null; const stile = xfs ? Array.from(xfs.children).map(x => dataFmt.has(+x.getAttribute('numFmtId'))) : [];
  const nomi = Array.from(z.keys()).filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort((a, b) => a.localeCompare(b, 'en', {numeric: true}));
  const fogli = [];
  for (const n of nomi) {
    const d = await apri(n); if (!d) continue; const righe = [];
    loc(d, 'row').forEach(r => { const riga = []; let i = 0;
      Array.from(r.children).forEach(c => { if (c.localName !== 'c') return; const ref = c.getAttribute('r'); if (ref) i = colonna(ref);
        const t = c.getAttribute('t'), v = figlio(c, 'v'); let x = '';
        if (t === 's') x = str[+testo(v)] ?? ''; else if (t === 'inlineStr') x = loc(c, 't').map(q => q.textContent).join('');
        else if (t === 'str' || t === 'e' || t === 'b') x = testo(v); else if (t === 'd') x = testo(v);
        else if (v) { x = Number(v.textContent); if (stile[+c.getAttribute('s')]) x = KL.data(x) || x; }
        riga[i++] = x; });
      righe.push(Array.from(riga, x => x ?? '')); });
    fogli.push(righe);
  }
  return fogli;
};

// ── librerie caricate solo quando servono (.xls, .ods, .numbers, .pdf) ──
KL.LIB = KL.LIB || {};
const libreria = (quale, globale) => {
  if (window[globale]) return Promise.resolve(window[globale]);
  return new Promise((ok, no) => {
    if (!KL.LIB[quale]) return no(new Error('lettore assente'));
    const s = document.createElement('script');
    if (KL.dentro) { KL.dentro(quale).then(t => { s.textContent = t; document.head.appendChild(s); return window[globale] ? ok(window[globale]) : no(new Error('lettore assente')); }, no); return; } // file unico: il lettore è già nella pagina
    s.src = KL.LIB[quale];
    s.onload = () => window[globale] ? ok(window[globale]) : no(new Error('lettore assente')); s.onerror = () => no(new Error('lettore assente'));
    document.head.appendChild(s);
  });
};
const conXls = async (b) => {
  let X; try { X = await libreria('xls', 'KK_XLS'); } catch (e) { throw new Error('Questo formato qui non si apre: salvatelo come .xlsx o .csv e riprovate.'); }
  let wb; try { wb = X.read(b, {type: 'array', cellDates: true, UTC: true}); } catch (e) { throw new Error(/password/i.test(String(e.message)) ? 'Il file è protetto da password: toglietela e riprovate.' : 'File non leggibile: salvatelo come .xlsx o .csv e riprovate.'); }
  return wb.SheetNames.map(n => X.utils.sheet_to_json(wb.Sheets[n], {header: 1, raw: true, defval: '', UTC: true}).map(r => r.map(c => Object.prototype.toString.call(c) === '[object Date]' ? KL.data(c) : c)));
};

// ── testo delimitato ──
KL.csv = (t) => {
  const prime = t.split(/\r?\n/).filter(x => x.trim()).slice(0, 40);
  const cand = [';', '\t', ',', '|'].map(s => { const c = prime.map(r => r.replace(/"[^"]*"/g, '').split(s).length - 1); const f = {}; c.filter(x => x > 0).forEach(x => { f[x] = (f[x] || 0) + 1; }); const best = Object.entries(f).sort((a, b) => b[1] - a[1])[0]; return {s, p: best ? best[1] * Math.min(+best[0], 12) : 0}; }).sort((a, b) => b.p - a.p);
  const sep = cand[0].p ? cand[0].s : ';'; const righe = []; let riga = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) { const k = t[i];
    if (q) { if (k === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += k; }
    else if (k === '"' && !c.trim()) { q = true; c = ''; } else if (k === sep) { riga.push(c); c = ''; }
    else if (k === '\n') { riga.push(c.replace(/\r$/, '')); righe.push(riga); riga = []; c = ''; } else c += k; }
  if (c || riga.length) { riga.push(c); righe.push(riga); }
  return righe;
};

// ── da tabella a movimenti ──
const SIN = {
  data: ['data operazione', 'data contabile', 'data movimento', 'data transazione', 'data registrazione', 'data contab.', 'data op.', 'data', 'booking date', 'transaction date', 'completed date', 'date', 'started date', 'dateiso', 'data valuta', 'giorno', 'buchungstag', 'fecha', 'created'],
  importo: ['importo in euro', 'importo (eur)', 'importo eur', 'importo (€)', 'importo €', 'importo', 'amount (eur)', 'amount', 'totale', 'valore', 'somma', 'betrag', 'importe', 'euro', 'net'],
  dare: ['dare', 'addebiti', 'addebito', 'uscite', 'uscita', 'importo dare', 'debit', 'debit amount', 'money out', 'paid out', 'spese'],
  avere: ['avere', 'accrediti', 'accredito', 'entrate', 'entrata', 'importo avere', 'credit', 'credit amount', 'money in', 'paid in'],
  testo: ['descrizione estesa', 'descrizione operazione', 'descrizione', 'dettagli', 'dettaglio', 'causale', 'causale descrittiva', 'operazione', 'esercente', 'merchant', 'description', 'details', 'nome', 'name', 'beneficiario', 'controparte', 'ordinante', 'payee', 'partner name', 'payment reference', 'reference', 'memo', 'note', 'title', 'tipo operazione', 'tipologia', 'descrizione movimento', 'to', 'transaction type'],
  stato: ['stato', 'status', 'state'], tipo: ['tipo', 'type', 'kind'], valuta: ['valuta', 'currency', 'divisa']
};
const NOMI_COL = new Set(['beneficiario', 'controparte', 'ordinante', 'payee', 'partner name', 'nome', 'name', 'to']);
const ruolo = (h) => { const n = norm(h).replace(/\s*[*:]$/, ''); if (!n || n.length > 40) return null; for (const k of Object.keys(SIN)) { const i = SIN[k].indexOf(n); if (i >= 0) return {k, i}; }
  if (/^data\b/.test(n) && !/valuta/.test(n)) return {k: 'data', i: 50}; if (/^importo\b/.test(n)) return {k: 'importo', i: 50}; if (/descrizion|causale/.test(n)) return {k: 'testo', i: 50}; return null; };
KL.mappa = (righe) => {
  let best = null;
  righe.slice(0, 60).forEach((r, i) => {
    const m = {}, testi = []; r.forEach((h, j) => { const x = typeof h === 'string' ? ruolo(h) : null; if (!x) return; if (x.k === 'testo') testi.push([x.i, j]); else if (!m[x.k] || x.i < m[x.k][0]) m[x.k] = [x.i, j]; });
    const p = (m.data ? 3 : 0) + (m.importo ? 3 : 0) + (m.dare || m.avere ? 3 : 0) + (testi.length ? 1 : 0);
    if (m.data && (m.importo || m.dare || m.avere) && (!best || p > best.p)) best = {p, riga: i, data: m.data[1], importo: m.importo ? m.importo[1] : null, dare: m.dare ? m.dare[1] : null, avere: m.avere ? m.avere[1] : null,
      testo: testi.sort((a, b) => a[1] - b[1]).map(x => x[1]), stato: m.stato ? m.stato[1] : null, tipo: m.tipo ? m.tipo[1] : null, intest: r.map(pulisciSpazi)};
  });
  if (best) { if (best.dare !== null && best.avere !== null) best.importo = null; else if (best.importo !== null) best.dare = best.avere = null; return best; }
  // nessuna intestazione: si decide dal contenuto
  const L = Math.max(0, ...righe.map(r => r.length)), conta = Array.from({length: L}, () => ({d: 0, n: 0, t: 0, l: 0}));
  const pieni = righe.filter(r => r.filter(c => pulisciSpazi(c)).length >= 2);
  pieni.forEach(r => r.forEach((c, j) => { if (KL.data(c) && !(typeof c === 'number' && c % 1)) conta[j].d++; else if (KL.numero(c) !== null) conta[j].n++; else if (pulisciSpazi(c)) { conta[j].t++; conta[j].l += pulisciSpazi(c).length; } }));
  const top = (k) => conta.map((c, j) => [c[k], j]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0] || [0, 0];
  const d = top('d'), n = top('n'), t = conta.map((c, j) => [c.l, j]).sort((a, b) => b[0] - a[0])[0] || [0, 0];
  if (d[0] < Math.max(1, pieni.length * 0.4) || n[0] < Math.max(1, pieni.length * 0.4)) return null;
  return {riga: -1, data: d[1], importo: n[1], dare: null, avere: null, testo: t[0] ? [t[1]] : [], stato: null, tipo: null, intest: conta.map((_, j) => 'Colonna ' + (j + 1))};
};
KL.daTabella = (righe, m) => {
  const corpo = righe.slice(m.riga + 1); const col = (r, j) => j === null || j === undefined ? '' : r[j] ?? '';
  const primoNum = corpo.map(r => String(col(r, m.data)).match(/^\s*(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}/)).filter(Boolean);
  const meseprima = primoNum.some(x => +x[2] > 12) && !primoNum.some(x => +x[1] > 12);
  const importi = corpo.flatMap(r => [col(r, m.importo), col(r, m.dare), col(r, m.avere)]).filter(x => typeof x === 'string');
  const vir = importi.filter(x => /,\d{1,2}\D*$/.test(x)).length, pun = importi.filter(x => /\.\d{1,2}\D*$/.test(x)).length; const dec = vir || pun ? (vir >= pun ? ',' : '.') : null;
  const h = m.intest.map(norm); const welfare = h.map((x, j) => /^(buoni pasto|buoni acquisto|flexben|fringe|welfare)/.test(x) ? j : -1).filter(j => j >= 0);
  const out = []; let saltate = 0, interne = 0;
  corpo.forEach(r => {
    const data = KL.data(col(r, m.data), meseprima); let imp;
    if (m.importo !== null) imp = KL.numero(col(r, m.importo), dec);
    else { const a = KL.numero(col(r, m.dare), dec), b = KL.numero(col(r, m.avere), dec); imp = a || b ? (b ? Math.abs(b) : 0) - (a ? Math.abs(a) : 0) : null; }
    if (!data || imp === null || !imp) { if (data || imp) saltate++; return; }
    if (/annullat|rifiutat|declined|failed|cancel|reverted|respint|pending|in attesa/i.test(String(col(r, m.stato)))) { saltate++; return; }
    if (/dalla banca|alla banca|from bank|to bank/i.test(String(col(r, m.tipo)))) { interne++; return; }
    const pezzi = []; let nome = '';
    m.testo.forEach(j => { const x = pulisciSpazi(col(r, j)); if (!x) return; if (NOMI_COL.has(h[j]) && !nome) nome = x; const i = pezzi.findIndex(p => x.includes(p)); if (i >= 0) pezzi[i] = x; else if (!pezzi.some(p => p.includes(x))) pezzi.push(x); });
    const w = welfare.reduce((s, j) => s + Math.abs(KL.numero(col(r, j), dec) || 0), 0);
    out.push({data, importo: Math.round(imp * 100) / 100, testo: pezzi.join(' · '), nome, tipo: pulisciSpazi(col(r, m.tipo)), welfare: Math.round(w * 100) / 100});
  });
  return {righe: out, saltate, interne};
};
const scegliTabella = (tabelle, formato) => {
  let best = null;
  tabelle.forEach(t => { const m = KL.mappa(t); if (!m) return; const r = KL.daTabella(t, m); if (!best || r.righe.length > best.righe.length) best = {...r, tabella: t, mappa: m}; });
  if (!best) { const t = tabelle.slice().sort((a, b) => b.length - a.length)[0] || []; return {formato, righe: [], avvisi: ['Non trovo da solo le colonne giuste.'], tabella: t.length > 1 ? t : null, mappa: null}; }
  return {formato, righe: best.righe, avvisi: best.interne ? [`${best.interne} ricariche dalla banca lasciate fuori: sul conto ci sono già.`] : [], tabella: best.tabella, mappa: best.mappa};
};

// ── formati bancari ──
const cbi = (d) => {
  const out = [];
  loc(d, 'Ntry').forEach(n => {
    const amt = Number(testo(figlio(n, 'Amt'))), seg = testo(figlio(n, 'CdtDbtInd')) === 'DBIT' ? -1 : 1; const st = figlio(n, 'RvslInd');
    const data = KL.data(testo(figlio(n, 'BookgDt')) || testo(figlio(n, 'ValDt'))); if (!data || !amt) return;
    const info = loc(n, 'AddtlTxInf').concat(loc(n, 'Ustrd'), loc(n, 'AddtlNtryInf')).map(testo).filter(Boolean);
    const parti = loc(n, 'RltdPties')[0]; const nome = parti ? testo(loc(seg < 0 ? (loc(parti, 'Cdtr')[0] || parti) : (loc(parti, 'Dbtr')[0] || parti), 'Nm')[0]) : '';
    const t = []; [nome].concat(info).forEach(x => { if (x && !t.some(y => y.includes(x))) t.push(x); });
    out.push({data, importo: Math.round(seg * amt * 100) / 100, testo: t.join(' · '), nome, storno: testo(st) === 'true'});
  });
  return out;
};
const ofx = (t) => {
  const out = []; const val = (b, k) => { const m = b.match(new RegExp('<' + k + '>([^<\\r\\n]*)', 'i')); return m ? pulisciSpazi(m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')) : ''; };
  t.split(/<STMTTRN>/i).slice(1).forEach(b => { b = b.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0]; const data = KL.data(val(b, 'DTPOSTED').slice(0, 8)), imp = KL.numero(val(b, 'TRNAMT'), val(b, 'TRNAMT').includes(',') ? ',' : '.'); if (!data || !imp) return;
    const n = val(b, 'NAME') || val(b, 'PAYEE'), m = val(b, 'MEMO'); out.push({data, importo: imp, testo: m.startsWith(n) ? m : [n, m].filter(Boolean).join(' · '), nome: n}); });
  return out;
};
const qif = (t) => {
  const out = []; let r = {}; const rr = [];
  t.split(/\r?\n/).forEach(l => { const k = l[0], v = l.slice(1).trim(); if (k === '^') { rr.push(r); r = {}; } else if (k && k !== '!') r[k] = r[k] ? r[k] + ' ' + v : v; }); if (r.D) rr.push(r);
  const d = rr.map(x => (x.D || '').replace(/'/g, '/').replace(/\s/g, '').match(/^(\d{1,2})[/.-](\d{1,2})/)).filter(Boolean); const mp = d.some(x => +x[2] > 12) && !d.some(x => +x[1] > 12);
  rr.forEach(x => { const data = KL.data((x.D || '').replace(/'/g, '/').replace(/\s/g, ''), mp), imp = KL.numero(x.T ?? x.U); if (data && imp) out.push({data, importo: imp, testo: (x.M || '').startsWith(x.P || '') ? x.M || '' : [x.P, x.M].filter(Boolean).join(' · '), nome: x.P || ''}); });
  return out;
};
const mt940 = (t) => {
  const out = []; let cur = null, in86 = false;
  t.replace(/\r/g, '').split('\n').forEach(l => {
    let m = l.match(/^:61:(\d{2})(\d{2})(\d{2})(?:\d{4})?(R?[CD])[A-Z]?(\d+,\d*)/);
    if (m) { cur = {data: iso(m[1], m[2], m[3]), importo: Number(m[5].replace(',', '.')) * (m[4] === 'D' || m[4] === 'RC' ? -1 : 1), testo: ''}; if (cur.data && cur.importo) out.push(cur); in86 = false; return; }
    if (/^:86:/.test(l)) { in86 = true; if (cur) cur.testo += l.slice(4); return; }
    if (/^:\d{2}[A-Z]?:|^-/.test(l)) { in86 = false; return; }
    if (in86 && cur) cur.testo += l;
  });
  out.forEach(r => { r.testo = pulisciSpazi(r.testo.replace(/^\d{3}(?=\?)/, '').replace(/\?\d{2}/g, ' ')); });
  return out;
};
const appiattisci = (o, pre = '') => Object.entries(o || {}).reduce((a, [k, v]) => { if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(a, appiattisci(v, pre + k + '.')); else if (!Array.isArray(v)) a[pre + k] = v; return a; }, {});
const daOggetti = (lista) => {
  const righe = lista.map(o => appiattisci(o)); const chiavi = Array.from(new Set(righe.flatMap(Object.keys)));
  return [chiavi.map(k => k.split('.').pop())].concat(righe.map(r => chiavi.map(k => r[k] ?? '')));
};
const cercaListe = (x, liste = []) => { if (Array.isArray(x)) { if (x.length && typeof x[0] === 'object' && !Array.isArray(x[0])) liste.push(x); x.forEach(y => cercaListe(y, liste)); } else if (x && typeof x === 'object') Object.values(x).forEach(y => cercaListe(y, liste)); return liste; };
const xmlRighe = (d) => { // righe ripetute con campi semplici: l'elemento più frequente che ha almeno 3 figli
  const f = new Map(); Array.from(d.getElementsByTagName('*')).forEach(e => { if (e.children.length + e.attributes.length >= 3) { const a = f.get(e.localName) || []; a.push(e); f.set(e.localName, a); } });
  return Array.from(f.values()).sort((a, b) => b.length - a.length).slice(0, 4).map(a => daOggetti(a.map(e => { const o = {}; Array.from(e.attributes).forEach(x => { o[x.name] = x.value; }); Array.from(e.children).forEach(c => { o[c.localName] = testo(c); }); return o; })));
};
const htmlTabelle = (t) => {
  const d = new DOMParser().parseFromString(t, 'text/html');
  return Array.from(d.querySelectorAll('table')).filter(x => !x.querySelector('table')).map(tb => Array.from(tb.querySelectorAll('tr')).map(tr => Array.from(tr.children).map(c => pulisciSpazi(c.textContent))));
};
const foglioXml = (d) => loc(d, 'Worksheet').map(w => loc(w, 'Row').map(r => { const riga = []; let i = 0; Array.from(r.children).forEach(c => { if (c.localName !== 'Cell') return; const ix = Array.from(c.attributes).find(a => a.localName === 'Index'); if (ix) i = +ix.value - 1; const dt = figlio(c, 'Data'); const ty = dt && Array.from(dt.attributes).find(a => a.localName === 'Type'); riga[i++] = dt ? (ty && ty.value === 'Number' ? Number(dt.textContent) : testo(dt)) : ''; }); return Array.from(riga, x => x ?? ''); }));

// ── PDF: righe di testo → movimenti ──
KL.daRighePdf = (pagine) => {
  // pagine: [[{x, x2, y, t}…]…]
  const out = []; let colD = null, colA = null, cur = null, anno = null, anni = []; const tutte = [];
  pagine.forEach(items => {
    const it = items.filter(i => i.t.trim()).sort((a, b) => b.y - a.y || a.x - b.x); const righe = []; let r = null;
    it.forEach(i => { if (!r || Math.abs(r.y - i.y) > 3) { r = {y: i.y, p: []}; righe.push(r); } r.p.push(i); });
    righe.forEach(q => { q.p.sort((a, b) => a.x - b.x); const u = []; q.p.forEach(i => { const l = u[u.length - 1]; if (l && i.x - l.x2 < 7) { l.t += (i.x - l.x2 > 0.8 ? ' ' : '') + i.t; l.x2 = i.x2; } else u.push({...i}); }); q.p = u.map(x => ({...x, t: pulisciSpazi(x.t)})); });
    tutte.push(...righe, {fine: true});
  });
  const tuttoTesto = tutte.map(r => r.fine ? '' : r.p.map(x => x.t).join(' ')).join('\n');
  anni = (tuttoTesto.match(/\b\d{1,2}[/.]\d{1,2}[/.](20\d{2})\b/g) || []).map(x => x.slice(-4)); anno = anni.sort((a, b) => anni.filter(x => x === b).length - anni.filter(x => x === a).length)[0] || null;
  if (!anno) { const m = tuttoTesto.match(/\b(20[2-3]\d)\b/); anno = m ? m[1] : null; }
  const eImporto = (t) => /^[+\-−–(]?\s*(?:€|EUR)?\s*\d{1,3}(?:[. ']?\d{3})*[,.]\d{2}\s*[)+\-−–]?\s*(?:€|EUR|D|C)?$/i.test(t);
  tutte.forEach(r => {
    if (r.fine) { cur = null; return; }
    const intest = r.p.map(x => norm(x.t)); const iD = intest.findIndex(x => /^(dare|addebiti|uscite|movimenti dare|importo dare|addebito)\b/.test(x)), iA = intest.findIndex(x => /^(avere|accrediti|entrate|movimenti avere|importo avere|accredito)\b/.test(x));
    if (iD >= 0 && iA >= 0) { colD = (r.p[iD].x + r.p[iD].x2) / 2; colA = (r.p[iA].x + r.p[iA].x2) / 2; cur = null; return; }
    let p = r.p.slice(); let data = null, k = 0;
    // «01/12/26 03/12/26 descrizione… 12,30»: la data può stare da sola o in testa al testo
    const testa = p[0].t.match(/^(\d{1,2}[/.\-]\d{1,2}(?:[/.\-]\d{2,4})?|\d{4}-\d{2}-\d{2}|\d{1,2} [a-z]{3,9}\.?(?: \d{2,4})?)(?=\s|$)\s*(.*)$/i);
    if (testa) { data = KL.data(testa[1], false, anno); if (data) { p[0] = {...p[0], t: testa[2]}; } }
    if (data) {
      const rest = []; p.forEach(x => { let t = x.t.replace(/^(\d{1,2}[/.\-]\d{1,2}(?:[/.\-]\d{2,4})?)(?=\s|$)\s*/, (m, a) => KL.data(a, false, anno) && !rest.length ? '' : m); if (t) rest.push({...x, t}); });
      const imp = []; for (let i = rest.length - 1; i >= 0; i--) { if (eImporto(rest[i].t)) imp.unshift(rest[i]); else { const m = rest[i].t.match(/^(.*\S)\s+([+\-−–]?\s?\d{1,3}(?:\.?\d{3})*,\d{2}\s?[+\-−–]?)$/); if (m && !imp.length) { imp.unshift({...rest[i], t: m[2]}); rest[i] = {...rest[i], t: m[1]}; } break; } }
      if (imp.length) {
        const des = rest.filter(x => !imp.some(y => y.x2 === x.x2 && y.t === x.t)).map(x => x.t).join(' ');
        const sc = colD !== null ? imp.map(x => ({x, c: (x.x + x.x2) / 2})).map(o => ({...o, d: Math.min(Math.abs(o.c - colD), Math.abs(o.c - colA))})).sort((a, b) => a.d - b.d)[0] : null;
        const sx = sc ? sc.x : imp[0]; let v = KL.numero(sx.t); if (v !== null && v !== 0) {
          let certo = true;
          if (sc) v = Math.abs(sc.c - colD) <= Math.abs(sc.c - colA) ? -Math.abs(v) : Math.abs(v);
          else if (/[+\-−–(]/.test(sx.t)) { /* segno scritto */ }
          else { certo = false; v = /accredit|stipend|bonifico a vostro favore|bonifico da|storno|rimborso|versament|ricaric[ao] ricevut/i.test(des) ? v : -v; }
          if (!/^(saldo|totale|riporto)\b/i.test(des)) { cur = {data, importo: v, testo: des, nome: '', certo, righe: 0}; out.push(cur); return; }
        }
      }
      cur = null; return;
    }
    if (cur && cur.righe < 3 && r.p.length <= 3 && !r.p.some(x => eImporto(x.t))) { const t = r.p.map(x => x.t).join(' '); if (/^(saldo|totale|pagina|pag\.|riporto|segue)\b/i.test(t)) { cur = null; return; } cur.testo += ' ' + t; cur.righe++; }
    else if (r.p.some(x => eImporto(x.t))) cur = null;
  });
  return out;
};
const pdf = async (b) => {
  let P; try { P = await libreria('pdf', 'KK_PDF'); } catch (e) { throw new Error('Il lettore dei PDF qui non parte: esportate i movimenti in CSV o Excel dall\'app della banca.'); }
  let doc; try { doc = await P.getDocument({data: b, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, verbosity: 0}).promise; }
  catch (e) { throw new Error(/password/i.test(String(e && (e.name + e.message))) ? 'Il PDF è protetto da password: salvatene una copia senza password e riprovate.' : 'PDF non leggibile.'); }
  const pagine = [];
  for (let i = 1; i <= Math.min(doc.numPages, 80); i++) { const pg = await doc.getPage(i), c = await pg.getTextContent(); pagine.push(c.items.filter(x => x.str).map(x => ({x: x.transform[4], x2: x.transform[4] + x.width, y: x.transform[5], t: x.str}))); }
  return pagine;
};

// ── punto d'ingresso ──
KL.FORMATI = 'CSV, Excel, PDF, XML bancario, OFX, QIF, MT940, JSON, ODS, HTML, ZIP';
KL.leggi = async (bytes, nome = '') => {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes); const est = (nome.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
  if (!b.length) throw new Error('Il file è vuoto.');
  const sig = String.fromCharCode(...b.subarray(0, 8));
  if (sig.includes('%PDF')) { const pg = await pdf(b), r = KL.daRighePdf(pg); const testoTot = pg.flat().length;
    if (!r.length) throw new Error(testoTot < 20 ? 'Il PDF è una scansione, senza testo: serve il file scaricato dalla banca.' : 'Nel PDF non trovo movimenti. Provate con CSV o Excel.');
    return {formato: 'PDF', righe: r, avvisi: r.some(x => x.certo === false) ? ['Nel PDF il segno di alcuni importi è dedotto dal testo: controllate entrate e uscite.'] : [], tabella: null, mappa: null}; }
  if (/^(\x89PNG|\xff\xd8\xff|GIF8|RIFF)/.test(sig) || /^(png|jpe?g|heic|webp|gif)$/.test(est)) throw new Error('È un\'immagine: serve il file dei movimenti, non la foto.');
  if (sig.startsWith('PK')) {
    const z = await KL.zip(b), nomi = Array.from(z.keys());
    if (z.has('xl/workbook.xml')) return scegliTabella(await leggiXlsx(z), 'Excel');
    if (nomi.some(n => /^xl\/workbook\.bin/.test(n)) || z.has('content.xml') || nomi.some(n => /\.iwa$|Index\.zip$/.test(n))) return scegliTabella(await conXls(b), z.has('content.xml') ? 'ODS' : 'Foglio di calcolo');
    const parti = nomi.filter(n => !n.endsWith('/') && !/(^|\/)(\.|__MACOSX)/.test(n)); const tot = {formato: 'ZIP', righe: [], avvisi: [], tabella: null, mappa: null, file: []};
    for (const n of parti.slice(0, 40)) { try { const r = await KL.leggi(await z.get(n).leggi(), n); tot.file.push({nome: n, ...r}); } catch (e) { tot.avvisi.push(n + ': ' + e.message); } }
    if (!tot.file.length) throw new Error(tot.avvisi[0] || 'Nello zip non ci sono file leggibili.');
    return tot;
  }
  if (b[0] === 0xD0 && b[1] === 0xCF) return scegliTabella(await conXls(b), 'Excel');
  const t = decodifica(b), s = t.trimStart(), ini = s.slice(0, 4000);
  if (/^OFXHEADER|<OFX>/i.test(ini)) return {formato: 'OFX', righe: ofx(t), avvisi: [], tabella: null, mappa: null};
  if (/^!(Type|Account|Option)/i.test(ini)) return {formato: 'QIF', righe: qif(t), avvisi: [], tabella: null, mappa: null};
  if (/(^|\n):61:/.test(t) && /(^|\n):(20|25|60F|60M):/.test(t)) return {formato: 'MT940', righe: mt940(t), avvisi: [], tabella: null, mappa: null};
  if (/^[[{]/.test(s)) { let j; try { j = JSON.parse(t); } catch (e) { throw new Error('JSON non valido.'); } const l = cercaListe(j); if (!l.length) throw new Error('Nel JSON non trovo un elenco di movimenti.'); return scegliTabella(l.map(daOggetti), 'JSON'); }
  if (/^<!doctype html|^<html|<table[\s>]/i.test(ini) && !/^<\?xml[\s\S]{0,400}<(Workbook|\w+:?Document)/i.test(ini)) return scegliTabella(htmlTabelle(t), est === 'xls' ? 'Excel (pagina web)' : 'HTML');
  if (/^</.test(s)) { const d = xml(t); if (d.getElementsByTagName('parsererror').length) throw new Error('XML rovinato.');
    if (loc(d, 'Ntry').length) return {formato: /CBI/i.test(ini) ? 'XML CBI' : 'XML CAMT', righe: cbi(d), avvisi: [], tabella: null, mappa: null};
    const f = foglioXml(d); if (f.length) return scegliTabella(f, 'Excel XML'); return scegliTabella(xmlRighe(d), 'XML'); }
  const righe = KL.csv(t); const r = scegliTabella([righe], est === 'tsv' ? 'TSV' : est === 'txt' || !est ? 'Testo' : 'CSV');
  if (!r.mappa || r.mappa.riga < 0) { // testo incollato: una riga per movimento, come in un PDF
    const p = KL.daRighePdf([t.split(/\r?\n/).map((l, i) => l.trim()).filter(Boolean).flatMap((l, i) => l.split(/\t|\s{3,}/).filter(x => x.trim()).map((x, j) => ({x: j * 1000, x2: j * 1000 + 500, y: 1e6 - i * 20, t: x})))]);
    if (p.length > r.righe.length) return {formato: 'Testo', righe: p, avvisi: p.some(x => x.certo === false) ? ['Il segno di alcuni importi è dedotto dal testo: controllate entrate e uscite.'] : [], tabella: null, mappa: null};
  }
  return r;
};
