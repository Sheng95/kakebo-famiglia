// ───────── Piano, abbonamenti, mutuo ─────────
const K = window.KAKEBO; const {all, eur, prezzo, pct, tasso, piu, mk, ok, errore, riquadro, mese, campo, num, f0, profiloMap} = K;
const S = {cur: null, vista: null}; const P = () => profiloMap(ok('profilo') || []);

// ── scenario in uso, modifiche e salvataggio (solo per chi guarda) ──
const attivo = () => { const p = ok('profilo'); return p ? K.scenarioAttivo(dash.data('scenari').data || [], P()) : null; };
const doc = (c) => { const d = {nome: c.nome || 'Scenario', aggiornato: new Date().toISOString(), periodo: c.periodo || 'tutto', voci: JSON.stringify(c.voci || {}), abb: JSON.stringify(c.abb || {}), extra: JSON.stringify(c.extra || [])}; K.CAMPI.forEach(k => { d[k] = c[k] ?? null; }); return d; };
const dove = async (id) => { const [db, u] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !u) throw new Error('db'); return db.doc(`data/users/${await u.id()}/kakebo/scenari/${id}`); };
const esito = (si) => { all('#kk-salvato').forEach(p => { p.hidden = si !== true; }); all('#kk-nonsalvato').forEach(p => { p.hidden = si !== false; }); };
let t = null, coda = Promise.resolve();
const salva = () => { clearTimeout(t); t = setTimeout(() => { const c = S.cur; if (!c || !c.id) return; coda = coda.then(async () => { try { await (await dove(c.id)).set(doc(c)); esito(true); } catch (e) { esito(false); } }); }, 600); };
let rf = 0; const mostra = () => { cancelAnimationFrame(rf); rf = requestAnimationFrame(() => dash.setParams({scenario: S.cur.id, bozza: JSON.stringify({id: S.cur.id, ...doc(S.cur)})})); };
const nome = (base) => { const l = K.listaScenari(dash.data('scenari').data || []).map(s => s.nome); let n = base, i = 2; while (l.includes(n)) n = base + ' ' + i++; return n; };
const copia = (da, n) => { // da uno scenario pronto a uno vostro: i valori diventano espliciti
  const c = JSON.parse(JSON.stringify({...K.vuoto(), ...da})); delete c.auto; if (da.auto && da.auto !== 'base') { (ok('voci_piano') || []).forEach(v => { if (!v.calcolo && v.scenario !== v.base) c.voci[v.voce] = v.scenario; }); const p = P(); c.m_tasso = num(p.offerta_tasso); c.m_anni = num(p.offerta_anni); }
  c.id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); c.nome = nome(n); return c; };
const corrente = () => { const a = attivo(); if (S.cur && a && S.cur.id === a.id) return S.cur; S.cur = !a || a.auto ? copia(a || K.vuoto(), 'Il mio piano') : JSON.parse(JSON.stringify(a)); return S.cur; };
const cambia = (f) => { const c = corrente(); f(c); mostra(); salva(); };
K.cambiaScenario = cambia;

dash.draw('pi_scelta', (sel) => { const d = ok('scelte'); if (!d) return; const a = attivo(); const g1 = document.createElement('optgroup'), g2 = document.createElement('optgroup'); g1.label = 'Pronti'; g2.label = 'Salvati da voi';
  d.forEach(s => (s.pronto ? g1 : g2).appendChild(new Option(`${s.nome} · ${pct(s.quota)}`, s.id))); if (a && !d.some(s => s.id === a.id)) g2.appendChild(new Option(a.nome, a.id)); sel.replaceChildren(g1); if (g2.children.length) sel.appendChild(g2); sel.value = a ? a.id : 'piano';
  sel.onchange = () => { S.cur = null; esito(null); dash.setParams({scenario: sel.value, bozza: ''}); }; });
dash.onData(() => { const a = attivo(); if (!a) return; const suo = !a.auto; all('#kk-elimina').forEach(b => { b.hidden = !suo; }); if (S.vista !== a.id) { S.vista = a.id; all('#kk-elimina-ok').forEach(b => { b.hidden = true; }); }
  const p = P(), d = {entrate: null, ob_r: num(p.obiettivo_risparmio), pac: num(p.pac_mensile), fondo: num(p.fondo_emergenza_mesi), nome: a.nome}; const k = ok('kpi'); if (k) d.entrate = k[0].entrate;
  all('#kk-campi [data-k]').forEach(i => { if (i !== document.activeElement) { const v = i.dataset.k === 'nome' ? a.nome : a[i.dataset.k] ?? d[i.dataset.k]; i.value = v === null || v === undefined ? '' : v; } }); });
all('#kk-campi [data-k]').forEach(i => i.addEventListener('input', () => cambia(c => { const k = i.dataset.k; c[k] = k === 'nome' ? i.value.trim() || 'Scenario' : num(i.value); })));
all('#kk-copia').forEach(b => b.addEventListener('click', () => { const a = attivo(); if (!a) return; S.cur = copia(a, a.auto ? 'Il mio piano' : a.nome); mostra(); salva(); }));
all('#kk-elimina').forEach(b => b.addEventListener('click', () => all('#kk-elimina-ok').forEach(x => { x.hidden = false; x.focus(); })));
all('#kk-elimina-ok').forEach(b => b.addEventListener('click', async () => { b.hidden = true; const a = attivo(); if (!a || a.auto) return; clearTimeout(t); try { await coda; await (await dove(a.id)).delete(); S.cur = null; esito(null); dash.setParams({scenario: 'piano', bozza: ''}); } catch (e) { esito(false); } }));

// ── risultato ──
dash.draw('pi_tot', (el) => { const d = ok('piano'); if (!d) return errore(el, 'piano'); const p = d[0]; const a = mk('span', 'kk-n', eur(p.risparmio)); a.dataset.source = 'piano'; a.dataset.field = 'risparmio'; a.dataset.row = '0';
  el.replaceChildren(a, mk('span', '', `da parte al mese, il ${pct(p.quota)}`), mk('span', 'kk-mut', p.manca > 0 ? `All’obiettivo mancano ${eur(p.manca)}` : 'Obiettivo raggiunto')); });
dash.draw('pi_term', (el) => { const d = ok('piano'); if (!d) return errore(el, 'piano'); const p = d[0], mx = Math.max(p.obiettivo_quota * 1.12, p.quota, p.base_quota, 1), w = (q) => Math.max(0, Math.min(q / mx * 100, 100)); let b = el.querySelector('.kk-term');
  if (!b) { el.replaceChildren(); b = mk('div', 'kk-term'); b.append(mk('i'), mk('i', 'kk-gia'), mk('u')); el.append(b, mk('div', 'kk-tacche')); }
  const [i, g, u] = b.children; i.style.width = w(p.quota) + '%'; g.style.width = w(Math.min(p.base_quota, p.quota)) + '%'; u.style.left = w(p.obiettivo_quota) + '%'; b.setAttribute('role', 'img'); b.setAttribute('aria-label', `Oggi ${pct(p.base_quota)}, scenario ${pct(p.quota)}, obiettivo ${pct(p.obiettivo_quota)}`);
  i.setAttribute('data-tip', `Con questo scenario: ${pct(p.quota)}|${eur(p.risparmio)} al mese, ${eur(p.risparmio_anno)} l’anno`); g.setAttribute('data-tip', `Senza cambiare niente: ${pct(p.base_quota)}|${eur(p.base)} al mese`); u.setAttribute('data-tip', `Obiettivo ${pct(p.obiettivo_quota)}|${eur(p.obiettivo)} al mese`);
  const tk = el.querySelector('.kk-tacche'), o = mk('span', '', 'Obiettivo ' + pct(p.obiettivo_quota)); o.style.right = (100 - w(p.obiettivo_quota)) + '%'; tk.replaceChildren(mk('span', '', 'Senza cambiare ' + pct(p.base_quota)), o); riquadro(el); });

// ── mosse: interruttore e cursore; le righe restano ferme mentre si trascina ──
const leve = (filtro) => ({
  mount: (el) => { el.replaceChildren(); return {r: new Map()}; },
  update: (el, m) => { const d = ok('voci_piano'); if (!d) return errore(el, 'voci_piano'); const L = d.filter(v => !(v.calcolo === 'abbonamenti') && filtro(v)).sort((a, b) => (b.base - (b.budget ?? b.base)) - (a.base - (a.budget ?? a.base)));
    const vivi = new Set(L.map(v => v.voce)); m.r.forEach((x, k) => { if (!vivi.has(k)) { x.riga.remove(); m.r.delete(k); } });
    L.forEach((v) => { let x = m.r.get(v.voce);
      if (!x) { const riga = mk('div', 'kk-leva'), sw = mk('input', 'kk-sw'), t1 = mk('div'), b = mk('b', '', v.voce), s1 = mk('small'), lr = mk('div', 'kk-lr'), n = mk('span', 'kk-n'); sw.type = 'checkbox'; sw.setAttribute('aria-label', v.voce); t1.append(b, s1); riga.append(sw, t1, lr, n); let rg = null; const sm = mk('small');
        if (v.calcolo === 'mutuo') { const l = mk('button', 'kk-link', 'Vedi i conti →'); l.type = 'button'; l.addEventListener('click', () => K.vai('mutuo')); lr.append(sm, l); sw.addEventListener('change', () => { const on = sw.checked, p = P(); cambia(c => { c.m_tasso = on ? num(p.offerta_tasso) : null; c.m_anni = on ? num(p.offerta_anni) : null; c.m_debito = null; }); }); }
        else { rg = mk('input'); rg.type = 'range'; rg.min = 0; const mx = Math.max(v.base, v.budget || 0, v.scenario); rg.step = mx > 100 ? 5 : 1; rg.max = Math.ceil(mx * 1.25 / 10) * 10 || 10; rg.setAttribute('aria-label', v.voce + ', euro al mese'); lr.append(rg, sm);
          rg.addEventListener('input', () => cambia(c => { c.voci[v.voce] = +rg.value; })); sw.addEventListener('change', () => { const on = sw.checked, y = m.r.get(v.voce).v; cambia(c => { if (on) c.voci[v.voce] = y.budget !== null && y.budget < y.base ? y.budget : Math.round(y.base * 0.9); else delete c.voci[v.voce]; }); }); }
        x = {riga, sw, s1, rg, sm, n}; m.r.set(v.voce, x); el.appendChild(riga); }
      x.v = v; x.sw.checked = v.scenario !== v.base; x.s1.textContent = v.azione || ''; x.s1.hidden = !v.azione; if (x.rg && x.rg !== document.activeElement) x.rg.value = v.scenario; else if (x.rg && +x.rg.value !== v.scenario && Math.abs(+x.rg.value - v.scenario) > 5) x.rg.value = v.scenario;
      x.sm.textContent = v.scenario === v.base ? eur(v.base) + ' al mese' : `da ${eur(v.base)} a ${eur(v.scenario)}`; x.n.textContent = v.libera ? piu(v.libera) : '–'; x.n.className = 'kk-n ' + (v.libera > 0 ? 'kk-giu' : v.libera < 0 ? 'kk-su' : 'kk-mut'); }); }
});
const taglio = (v) => v.calcolo === 'mutuo' || (v.budget !== null && v.budget < v.base - 3);
dash.draw('pi_leve', leve(taglio)); dash.draw('pi_altre', leve(v => !taglio(v) && (v.base > 0 || v.scenario > 0)));

campo('pi_abbtot', 'abb', d => prezzo(d.reduce((a, x) => a + x.mese, 0)));
dash.draw('pi_abb', {mount: (el) => { el.replaceChildren(); return {r: new Map()}; }, update: (el, m) => { const d = ok('abb'); if (!d) return errore(el, 'abb'); d.forEach(a => { let x = m.r.get(a.nome); if (!x) { const l = mk('label'), sw = mk('input', 'kk-sw'), p = mk('small', 'kk-mut'); sw.type = 'checkbox'; l.append(sw, mk('span', '', a.nome), p); x = {l, sw, p}; m.r.set(a.nome, x); el.appendChild(l);
    sw.addEventListener('change', () => { const on = sw.checked, y = x.a; cambia(c => { if (y.extra) c.extra = (c.extra || []).map(e => e.n === y.nome ? {...e, a: on} : e); else if (on === !!y.attivo0) { if (c.abb[y.nome] && c.abb[y.nome].p === undefined) delete c.abb[y.nome]; else c.abb[y.nome] = {...c.abb[y.nome], a: on}; } else c.abb[y.nome] = {...(c.abb[y.nome] || {}), a: on}; }); }); }
  x.a = a; x.sw.checked = !!a.attivo; x.p.textContent = prezzo(a.prezzo); x.l.style.opacity = a.attivo ? 1 : .6; }); }});

campo('pi_sett', 'piano', d => eur(d[0].settimana)); campo('pi_fondo', 'piano', d => eur(d[0].fondo)); campo('pi_fm', 'piano', d => String(d[0].fondo_mesi));
campo('pi_fquando', 'piano', d => { const m = d[0].mesi_fondo; return m === null ? 'Con questo scenario non ci arrivate' : m === 0 ? 'Ce l’avete già' : m > 24 ? `Pronto in circa ${Math.round(m / 12)} anni` : `Pronto in ${m} mesi`; });
campo('pi_5', 'cinque', d => eur(d[d.length - 1].piano)); campo('pi_5b', 'cinque', d => eur(d[d.length - 1].oggi)); campo('pi_rend', 'profilo', d => pct(num(profiloMap(d).rendimento_pac) || 0));

// ── linee: una tacca per anno, valore esatto al passaggio del mouse ──
const linee = (el, dati, o) => { all(':scope > svg', el).forEach(s => s.remove()); const W = el.clientWidth || 600, H = o.h, tutti = dati.flatMap(d => o.serie.map(s => d[s.k])).filter(v => v !== null && v !== undefined).concat(o.rif ? [o.rif.v] : []); const y0 = o.zero ? Math.min(0, d3.min(tutti)) : d3.min(tutti), y1 = d3.max(tutti), pad = (y1 - y0) * .1 || 10;
  const y = d3.scaleLinear().domain([o.zero ? y0 : y0 - pad, y1 + pad]).nice(5); const svg = d3.select(el).insert('svg', ':first-child').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.nome); const f = (v) => K.nascosti() ? '' : f0.format(v).replace('-', '−');
  const prova = svg.append('text').text(f(y.domain()[1])); const ml = K.nascosti() ? 6 : Math.ceil(prova.node().getComputedTextLength ? prova.node().getComputedTextLength() : 40) + 12; prova.remove(); const mr = 14, mb = 26; y.range([H - mb, 10]); const x = d3.scaleLinear().domain([0, dati.length - 1]).range([ml + 18, W - mr - 8]);
  y.ticks(5).forEach(v => { svg.append('line').attr('x1', ml).attr('x2', W - mr).attr('y1', y(v)).attr('y2', y(v)).style('stroke', 'var(--lin)'); svg.append('text').attr('x', ml - 8).attr('y', y(v) + 4).attr('text-anchor', 'end').text(f(v)); });
  const et = dati.map((d, i) => ({i, t: o.et(d, i)})).filter(e => e.t), passo = Math.ceil(et.length * 50 / (W - ml - 26)); et.filter((e, i) => i % passo === 0).forEach(e => svg.append('text').attr('x', x(e.i)).attr('y', H - 6).attr('text-anchor', 'middle').text(e.t));
  if (o.rif) svg.append('line').attr('x1', ml).attr('x2', W - mr).attr('y1', y(o.rif.v)).attr('y2', y(o.rif.v)).style('stroke', 'var(--con)').attr('stroke-width', 2).attr('stroke-dasharray', '5 5');
  o.serie.forEach(s => svg.append('path').datum(dati.map((d, i) => [i, d[s.k]]).filter(d => d[1] !== null && d[1] !== undefined)).attr('class', s.cls).attr('d', d3.line().x(d => x(d[0])).y(d => y(d[1]))).attr('fill', 'none').style('stroke', 'var(--c)').attr('stroke-width', s.w || 3).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round'));
  const cur = svg.append('g').style('display', 'none'); cur.append('line').attr('y1', 10).attr('y2', H - mb).style('stroke', 'var(--mut)'); const pt = o.serie.map(s => cur.append('circle').attr('class', s.cls).attr('r', 5).style('fill', 'var(--c)').style('stroke', 'var(--bg)').attr('stroke-width', 2)); riquadro(el);
  svg.append('rect').attr('x', ml).attr('width', Math.max(W - ml - mr, 1)).attr('height', H).attr('fill', 'transparent').style('touch-action', 'pan-y').on('pointermove pointerdown', (e) => { const i = Math.max(0, Math.min(dati.length - 1, Math.round(x.invert(d3.pointer(e)[0])))), d = dati[i]; cur.style('display', null); cur.select('line').attr('x1', x(i)).attr('x2', x(i)); o.serie.forEach((s, j) => pt[j].style('display', d[s.k] === null || d[s.k] === undefined ? 'none' : null).attr('cx', x(i)).attr('cy', y(d[s.k] ?? 0))); el._mostra(o.tip(d, i), x(i) + (x(i) > W / 2 ? -110 : 110), 0); }).on('pointerleave', () => { cur.style('display', 'none'); el._via(); }); };
dash.draw('pi_graf', (el) => { const d = ok('cinque'); if (!d) return errore(el, 'cinque'); linee(el, d, {h: 250, zero: true, nome: 'Conto e PAC nei prossimi cinque anni, con lo scenario e senza cambiare niente', serie: [{k: 'oggi', cls: 'kk-con'}, {k: 'piano', cls: 'kk-ris'}], et: (r) => r.mese.endsWith('-12') ? r.mese.slice(0, 4) : '', tip: (r) => `${mese(r.mese, true)}|Con lo scenario ${eur(r.piano)}|Senza cambiare ${eur(r.oggi)}`}); });

// ── mutuo ──
all('#mutuo [data-p]').forEach(i => i.addEventListener('input', () => dash.setParams({[i.dataset.p]: +i.value})));
dash.onData(() => { const p = ok('profilo'); if (!p) return; const casa = K.haMutuo(P()); all('#mu-vuoto').forEach(x => { x.hidden = casa; }); all('#mu-pieno').forEach(x => { x.hidden = !casa; }); if (!casa) return; all('#mu-cap').forEach(x => { x.hidden = num(P().mutuo_tasso_cap) === null; }); const o = K.offerta(P()); [['mt', o.tasso], ['ma', o.anni], ['md', o.delta]].forEach(([k, v]) => all(`#mutuo [data-p="${k}"]`).forEach(i => { if (i !== document.activeElement) i.value = v; })); const m = ok('mutuo'); if (m) { all('#mu-si').forEach(h => { h.hidden = !m[0].conviene; }); all('#mu-no').forEach(h => { h.hidden = !!m[0].conviene; }); } });
campo('mu_tot', 'mutuo', d => eur(d[0].delta_interessi)); campo('mu_ro', 'mutuo', d => eur(d[0].rata_oggi)); campo('mu_rf', 'mutuo', d => eur(d[0].rata_fissa)); campo('mu_t', 'mutuo', d => tasso(d[0].tasso_fisso)); campo('mu_a', 'mutuo', d => d[0].anni + ' anni');
campo('mu_d', 'mutuo', d => tasso(d[0].tasso_var) + (d[0].cap_tasso && d[0].tasso_var >= d[0].cap_tasso ? ' (cap)' : d[0].tasso_var === d[0].tasso_oggi ? ' (oggi)' : '')); campo('mu_d2', 'mutuo', d => tasso(d[0].tasso_var)); campo('mu_dm', 'mutuo', d => (d[0].delta_mese >= 0 ? '−' : '+') + eur(Math.abs(d[0].delta_mese))); campo('mu_p', 'mutuo', d => tasso(d[0].pareggio)); campo('mu_deb', 'mutuo', d => eur(d[0].debito));
dash.draw('mu_graf', (el) => { const d = ok('mutuoanni'), m = ok('mutuo'); if (!d || !m) return errore(el, 'mutuoanni'); linee(el, d, {h: 280, nome: 'Rata mensile media anno per anno, variabile e fisso', serie: [{k: 'variabile', cls: 'kk-des'}, {k: 'fisso', cls: 'kk-bis'}], rif: m[0].cap_rata ? {v: m[0].cap_rata} : null, et: (r) => String(r.anno), tip: (r) => `${r.anno}|Variabile ${r.variabile === null ? 'finito' : eur(r.variabile)}|Fisso ${r.fisso === null ? 'finito' : eur(r.fisso)}` + (m[0].cap_rata ? `|Massimo ${eur(m[0].cap_rata)}` : '')}); });
all('#mu-reset').forEach(b => b.addEventListener('click', () => dash.setParams({mt: null, ma: null, md: null})));
all('#mu-usa').forEach(b => b.addEventListener('click', () => { const o = K.offerta(P()); cambia(c => { c.m_tasso = o.tasso; c.m_anni = o.anni; c.m_debito = null; }); K.vai('piano'); }));
