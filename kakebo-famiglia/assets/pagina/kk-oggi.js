// ───────── Oggi: 100 monete ─────────
const K = window.KAKEBO; const {all, eur, pct, mk, ok, errore, riquadro, mese, campo} = K;
const CL = {Bisogni: 'kk-bis', Desideri: 'kk-des', Risparmio: 'kk-ris'}; const S = {stato: 'finora', aperto: null};
// 100 monete: si arrotonda in modo che la somma faccia sempre 100
const cento = (r) => { const v = r.map(x => Math.max(x.quota, 0)), t = v.reduce((a, b) => a + b, 0) || 1, q = v.map(x => x / t * 100), b = q.map(Math.floor); let resto = 100 - b.reduce((a, c) => a + c, 0); q.map((x, i) => [x - b[i], i]).sort((a, c) => c[0] - a[0]).forEach(([, i]) => { if (resto-- > 0) b[i]++; }); return b; };
const righe = () => { const d = ok('cento'); return d ? d.filter(r => r.stato === S.stato) : null; };
['finora', 'piano', 'obiettivo'].forEach(s => campo('cento_' + s, 'cento', d => { const r = d.filter(x => x.stato === s), n = r[2].quota < 0 ? 0 : cento(r)[2]; return n + '\u00a0€'; }));

dash.draw('monete', {
  mount: (el) => { const g = mk('div', 'kk-monete'); g.setAttribute('role', 'img'); for (let i = 0; i < 100; i++) g.appendChild(mk('i')); el.replaceChildren(g); riquadro(el);
    g.addEventListener('pointerover', (e) => { const c = e.target.dataset && e.target.dataset.g; if (!c) return; g.classList.add('kk-foc'); all('i', g).forEach(i => i.classList.toggle('kk-on', i.dataset.g === c)); }); g.addEventListener('pointerleave', () => g.classList.remove('kk-foc'));
    g.addEventListener('click', (e) => { const c = e.target.dataset && e.target.dataset.g; if (c) { S.aperto = S.aperto === c ? null : c; dash.draw('gruppi'); } }); return {g}; },
  update: (el, m) => { const r = righe(); if (!r) return; const n = cento(r); let k = 0; const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    m.g.setAttribute('aria-label', r.map((x, i) => x.gruppo + ' ' + n[i] + ' su 100').join(', '));
    r.forEach((x, i) => { for (let j = 0; j < n[i]; j++, k++) { const c = m.g.children[k]; c.className = CL[x.gruppo] + (c.classList.contains('kk-on') && c.dataset.g === x.gruppo ? ' kk-on' : ''); c.dataset.g = x.gruppo; c.style.transitionDelay = calmo ? '0s' : (k * 5) + 'ms'; c.setAttribute('data-tip', `${x.gruppo}: ${pct(x.quota)}|${eur(x.mese)} al mese`); } }); }
});
dash.draw('gruppi', (el) => {
  const r = righe(); if (!r) return errore(el, 'cento'); const n = cento(r), f = ok('fette') || []; el.replaceChildren();
  r.forEach((x, i) => { const b = mk('button', 'kk-gr ' + CL[x.gruppo]); b.type = 'button'; const voci = f.filter(v => v.gruppo === x.gruppo), apre = S.stato === 'finora' && voci.length; const su = apre && S.aperto === x.gruppo; if (apre) b.setAttribute('aria-expanded', String(su));
    const t = mk('span'); t.append(mk('b', '', x.gruppo), mk('span', 'kk-mut kk-pic', eur(x.mese) + ' al mese')); const nn = mk('strong', '', (x.quota < 0 ? '−' + Math.round(-x.quota) : n[i]) + '\u00a0€'); b.append(mk('s'), t, nn, mk('em', '', apre ? '›' : '')); b.disabled = !apre; if (!apre) b.style.cursor = 'default';
    b.addEventListener('click', () => { S.aperto = su ? null : x.gruppo; dash.draw('gruppi'); }); el.appendChild(b);
    if (su) { const d = mk('div', 'kk-det'); voci.slice(0, 7).forEach(v => { const q = mk('div'); q.append(mk('span', '', v.voce), mk('span', '', pct(v.quota) + ' · ' + eur(v.mese))); d.appendChild(q); }); const l = mk('button', 'kk-link', 'Vedi tutte le spese →'); l.type = 'button'; l.addEventListener('click', () => K.vai('spese')); d.appendChild(l); el.appendChild(d); }
  });
});
all('[data-stato]').forEach(b => b.addEventListener('click', () => { S.stato = b.dataset.stato; all('[data-stato]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); all('[data-frase]').forEach(p => { p.hidden = p.dataset.frase !== S.stato; }); ['cento_' + S.stato, 'monete', 'gruppi'].forEach(n => dash.draw(n)); }));

dash.draw('mesi_graf', (el) => { const d = ok('mesi'); if (!d) return errore(el, 'mesi'); K.colonne(el, d.map(m => ({k: m.mese, et: mese(m.mese), v: m.resta, cls: m.resta < 0 ? 'kk-neg' : 'kk-ris', tip: `${mese(m.mese, true)}|Entrate ${eur(m.entrate)}|Uscite ${eur(m.uscite)}|Resta ${eur(m.resta)}`})), {h: 240, nome: 'Quanto resta ogni mese tra entrate e uscite', valori: true, clic: (m) => { K.vai('spese'); K.speseMese(m); }}); });
dash.draw('tre_mosse', (el) => { const d = ok('voci_piano'); if (!d) return errore(el, 'voci_piano'); el.replaceChildren(); const t = d.filter(v => v.libera > 0).sort((a, b) => b.libera - a.libera).slice(0, 3);
  if (!t.length) { el.appendChild(mk('p', 'kk-mut', 'Nello scenario scelto non c’è ancora nessuna mossa.')); return; }
  t.forEach(v => { const c = mk('div', 'kk-mossa'); const n = mk('span', 'kk-n', '+' + eur(v.libera)); c.append(n, mk('span', 'kk-mut kk-pic', 'al mese'), mk('b', '', v.voce), mk('span', 'kk-mut kk-pic', v.azione || '')); el.appendChild(c); }); });
