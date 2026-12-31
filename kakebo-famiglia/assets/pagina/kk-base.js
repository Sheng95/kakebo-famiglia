// ───────── Base: numeri, tema, schede, riquadri al passaggio del mouse ─────────
const K = window.KAKEBO;
const all = (s, r) => Array.from((r || document).querySelectorAll(s));
let nascosti = false; try { nascosti = localStorage.getItem('kk-nascondi') === '1'; } catch (e) {}
const f0 = new Intl.NumberFormat('it-IT', {maximumFractionDigits: 0, useGrouping: 'always'}), f1 = new Intl.NumberFormat('it-IT', {maximumFractionDigits: 1}), f2 = new Intl.NumberFormat('it-IT', {minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always'}), ft = new Intl.NumberFormat('it-IT', {maximumFractionDigits: 2});
const NB = '\u00a0', meno = (s) => s.replace('-', '−');
const eur = (v) => nascosti ? '•••' + NB + '€' : meno(f0.format(v)) + NB + '€';
const eur2 = (v) => nascosti ? '•••' + NB + '€' : meno(f2.format(v)) + NB + '€';
const prezzo = (v) => f2.format(v) + NB + '€';           // prezzi di listino: restano visibili
const pct = (v) => meno(f1.format(v)) + '%', tasso = (v) => ft.format(v) + '%';
const piu = (v) => (v > 0 ? '+' : '') + eur(v);
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'], LUNGHI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const mese = (m, lungo) => { const [y, mm] = m.split('-'); return lungo ? LUNGHI[mm - 1] + ' ' + y : MESI[mm - 1]; };
const giorno = (d) => +d.slice(8, 10) + ' ' + MESI[+d.slice(5, 7) - 1];
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined && txt !== null) e.textContent = txt; return e; };
const ok = (id) => { const d = dash.data(id); return d.status === 'ok' && d.data && (!Array.isArray(d.data) || d.data.length) ? d.data : null; };
const errore = (el, id) => { const s = dash.data(id).status; el.replaceChildren(); if (s === 'error') el.appendChild(mk('p', 'kk-err', 'Questi dati non si sono caricati.')); };

// riquadro: ogni elemento con data-tip dentro un contenitore disegnato mostra testo e valori (mouse, tocco, tastiera)
const riquadro = (el) => {
  let tip = el.querySelector(':scope > .kk-tip'); if (!tip) { tip = mk('div', 'kk-tip'); tip.hidden = true; el.appendChild(tip); }
  const mostra = (t, x, y) => { tip.textContent = t.replace(/\|/g, '\n'); tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight, W = el.clientWidth; tip.style.left = Math.max(0, Math.min(x - w / 2, W - w)) + 'px'; tip.style.top = (y - h - 10 < -40 ? y + 18 : y - h - 10) + 'px'; };
  if (!el._kk) { el._kk = true;
    const su = (ev) => { const t = ev.target.closest('[data-tip]'); if (!t || !el.contains(t)) { el._via(); return; } const b = t.getBoundingClientRect(), c = el.getBoundingClientRect(); el._mostra(t.getAttribute('data-tip'), b.left - c.left + b.width / 2, b.top - c.top); };
    el.addEventListener('pointerover', su); el.addEventListener('focusin', su); el.addEventListener('pointerleave', () => el._via()); el.addEventListener('focusout', () => el._via()); }
  el._mostra = mostra; el._via = () => { tip.hidden = true; }; return tip;
};
Object.assign(K, {all, eur, eur2, prezzo, pct, tasso, piu, mese, giorno, mk, ok, errore, riquadro, f0, nascosti: () => nascosti});

const campo = (nome, id, f) => dash.draw(nome, (el) => { const d = ok(id); el.textContent = d ? f(d) : '—'; });
K.campo = campo;
campo('periodo', 'kpi', d => { const a = d[0].dal, b = d[0].al, m = (x) => mese(x) + ' ' + x.slice(0, 4); return !a ? '' : a === b ? m(a) : m(a) + ' – ' + m(b); });
campo('k_entrate', 'kpi', d => eur(d[0].entrate)); campo('k_uscite', 'kpi', d => eur(d[0].uscite)); campo('k_risparmio', 'kpi', d => eur(d[0].risparmio)); campo('k_pac', 'kpi', d => eur(d[0].pac));
campo('mesi_tot', 'kpi', d => String(d[0].mesi)); campo('mesi_rossi', 'mesi', d => String(d.filter(m => m.resta < 0).length));
dash.onData(() => { const d = ok('kpi'); all('#nota-pac').forEach(p => { p.hidden = !(d && d[0].pac > 0 && d[0].pac > d[0].risparmio); }); all('#oggi-entrate').forEach(p => { p.hidden = !(d && d[0].uscite > 0 && d[0].entrate <= 0); }); });

// tema: i colori delle serie cambiano passo sul fondo scuro
const tema = () => all('#kk').forEach(k => { const c = document.createElement('canvas').getContext('2d', {willReadFrequently: true}); let bg = 'rgb(255,255,255)'; let e = k; while (e) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) { bg = b; break; } e = e.parentElement; }
  if (!c) return; c.fillStyle = bg; c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; k.classList.toggle('kk-scuro', 0.299 * r + 0.587 * g + 0.114 * b < 110); });
tema(); dash.onData(tema); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setTimeout(tema, 60)); new MutationObserver(() => setTimeout(tema, 30)).observe(document.documentElement, {attributes: true});

// nascondi importi
all('#kk-nascondi').forEach(c => { c.checked = nascosti; c.addEventListener('change', () => { nascosti = c.checked; try { localStorage.setItem('kk-nascondi', nascosti ? '1' : '0'); } catch (e) {} new Set(all('[data-draw]').map(e => e.getAttribute('data-draw'))).forEach(n => dash.draw(n)); }); });

// schede
K.vai = (id, su) => { if (!all('#' + id + '[data-pagina]').length) return; all('[data-pagina]').forEach(s => { s.hidden = s.id !== id; }); all('.kk-nav [data-vai]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.vai === id))); if (dash.setLink) dash.setLink(id); if (su !== false) all('#kk').forEach(k => { if (k.getBoundingClientRect().top < 0) k.scrollIntoView({block: 'start'}); }); };
all('[data-vai]').forEach(b => b.addEventListener('click', () => K.vai(b.dataset.vai)));
const h = (location.hash || '').slice(1); if (['oggi', 'spese', 'piano', 'mutuo', 'file'].includes(h)) K.vai(h, false);
all('.kk-nav').forEach(n => n.addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const t = all('[data-vai]', n), i = t.indexOf(document.activeElement); if (i < 0) return; const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + t.length) % t.length; t[j].focus(); K.vai(t[j].dataset.vai, false); }));

// colonne mensili, usate in Oggi e in Spese
K.colonne = (el, dati, o) => {
  // dati: [{k, et, v, tip, cls, spento}]
  all(':scope > svg', el).forEach(s => s.remove()); const W = el.clientWidth || 600, H = o.h || 200, m = {t: 22, b: 24}; const min = Math.min(0, d3.min(dati, d => d.v)), max = Math.max(0, d3.max(dati, d => d.v)) || 1;
  const x = d3.scaleBand().domain(dati.map(d => d.k)).range([0, W]).paddingInner(0.22).paddingOuter(0.05), y = d3.scaleLinear().domain([min, max]).range([H - m.b - (min < 0 ? 18 : 0), m.t]);
  const svg = d3.select(el).insert('svg', ':first-child').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.nome);
  svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--mut)').style('opacity', .5);
  const g = svg.selectAll('g.c').data(dati).join('g').attr('class', d => 'c ' + d.cls).attr('data-tip', d => d.tip).style('cursor', o.clic ? 'pointer' : 'default').style('opacity', d => d.spento ? .3 : 1);
  if (o.clic) g.attr('tabindex', 0).attr('role', 'button').attr('aria-label', d => d.tip.replace(/\|/g, ', ')).on('click', (e, d) => o.clic(d.k)).on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.clic(d.k); } });
  g.append('rect').attr('x', d => x(d.k)).attr('width', x.bandwidth()).attr('y', 0).attr('height', H).attr('fill', 'transparent');
  const rr = Math.min(4, x.bandwidth() / 3);
  g.append('path').attr('d', d => { const X = x(d.k), w = x.bandwidth(), a = y(0), b = y(d.v), s = Math.abs(a - b) < rr ? 0 : rr, q = d.v >= 0 ? 1 : -1; return `M${X},${a}V${b + q * s}Q${X},${b} ${X + s},${b}H${X + w - s}Q${X + w},${b} ${X + w},${b + q * s}V${a}Z`; }).style('fill', 'var(--c)');
  const stretto = x.bandwidth() < 26;
  svg.selectAll('text.e').data(dati.filter((d, i) => !stretto || i % 2 === 0)).join('text').attr('class', 'e').attr('x', d => x(d.k) + x.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text(d => d.et);
  if (o.valori && !stretto && x.bandwidth() > 44) g.append('text').attr('x', d => x(d.k) + x.bandwidth() / 2).attr('y', d => d.v >= 0 ? y(d.v) - 6 : y(d.v) + 16).attr('text-anchor', 'middle').style('fill', 'var(--ink)').text(d => nascosti ? '' : meno(f0.format(d.v)));
  riquadro(el);
};
