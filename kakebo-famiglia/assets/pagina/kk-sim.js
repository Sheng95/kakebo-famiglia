// ───────────────────────── Simulatore: comandi e disegni ─────────────────────────
const K = window.KAKEBO;
const {eur0, pct, sign, mk, mark, enc, field, fail} = K;
const S = K.sim = {cur: null, loadedId: null};
const num = (v) => { if (v === null || v === undefined || String(v).trim() === '') return null; const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const newId = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const all = (sel) => Array.from(document.querySelectorAll(sel));
const fmtTasso = (v) => (Math.round(v * 100) / 100).toLocaleString('it-IT', {maximumFractionDigits: 2}) + '%';

// ── Salvataggio: ogni scenario è una riga di questa persona, visibile solo a lei
const toDoc = (c) => ({nome: c.nome || 'Scenario', aggiornato: new Date().toISOString(), periodo: c.periodo || 'tutto',
  entrate: c.entrate, ob_b: c.ob_b, ob_d: c.ob_d, ob_r: c.ob_r, pac: c.pac, rend: c.rend, fondo: c.fondo, liquidita: c.liquidita,
  m_debito: c.m_debito, m_tasso: c.m_tasso, m_anni: c.m_anni,
  voci: JSON.stringify(c.voci || {}), abb: JSON.stringify(c.abb || {}), extra: JSON.stringify(c.extra || [])});
async function percorso(id) {
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  if (!db || !user) throw new Error('db');
  return {db, path: `data/users/${await user.id()}/kakebo/scenari/${id}`};
}
function stato(ok) { all('#sim-salvato').forEach(p => { p.hidden = !ok; }); all('#sim-nonsalvato').forEach(p => { p.hidden = ok; }); }
let timer = null;
function salva(subito) { clearTimeout(timer); timer = setTimeout(scrivi, subito ? 0 : 500); }
async function scrivi() {
  const c = S.cur; if (!c || !c.id) return;
  try { const {db, path} = await percorso(c.id); await db.doc(path).set(toDoc(c)); stato(true); } catch (e) { stato(false); }
}

// ── Valori di partenza mostrati nei campi (dal profilo e dal saldo del conto)
function partenza() {
  const p = dash.data('profilo'), s = dash.data('saldi'), P = {};
  (p.status === 'ok' ? p.data : []).forEach(r => { P[r.chiave] = r.valore; });
  const sf = (s.status === 'ok' ? s.data : []).find(r => r.voce === 'Saldo finale');
  return {periodo: 'tutto', entrate: null, ob_b: num(P.obiettivo_bisogni), ob_d: num(P.obiettivo_desideri), ob_r: num(P.obiettivo_risparmio),
    pac: num(P.pac_mensile), rend: num(P.rendimento_pac), fondo: num(P.fondo_emergenza_mesi), liquidita: sf ? num(sf.saldo) : null,
    m_debito: num(P.mutuo_debito), m_tasso: num(P.mutuo_tasso), m_anni: null};
}
function nuovo(nome, da) {
  const base = da ? JSON.parse(JSON.stringify(da)) : K.vuoto();
  base.id = newId(); base.nome = nome;
  S.cur = base; S.loadedId = base.id;
  riempi(); dash.setParams({scenario: base.id}); salva(true);
  return base;
}
function corrente() {
  if (S.cur) return S.cur;
  const n = (dash.data('simscenari').data || []).length;
  return nuovo(n > 1 ? 'Scenario ' + n : 'Il mio scenario');
}
function sincronizzaPreset() {
  const c = S.cur || {}, d = partenza();
  const v = [c.ob_b ?? d.ob_b, c.ob_d ?? d.ob_d, c.ob_r ?? d.ob_r].join('/');
  all('#sim-preset').forEach(sel => { sel.value = Array.from(sel.options).some(o => o.value === v) ? v : ''; });
}
function riempi() {
  const c = S.cur, d = partenza();
  all('#simulatore [data-k]').forEach(el => {
    if (el === document.activeElement) return;
    const k = el.dataset.k; const v = c && c[k] !== null && c[k] !== undefined ? c[k] : d[k];
    el.value = v === null || v === undefined ? '' : String(v);
  });
  all('#sim-nome').forEach(el => { if (el !== document.activeElement) el.value = c ? c.nome : ''; });
  all('#sim-elimina-ok').forEach(b => { b.hidden = true; });
  sincronizzaPreset();
  dash.draw('sim_voci'); dash.draw('sim_abb'); dash.draw('sim_scelta');
}

// Quando cambiano i dati o lo scenario scelto, i campi mostrano lo scenario attivo (mai mentre si scrive)
dash.onData(() => {
  const d = dash.data('scenari'); if (d.status !== 'ok') return;
  const p = String((dash.params() || {}).scenario || '');
  const list = K.listaScenari(d.data);
  let act;
  if (p === 'base') act = null;
  else if (p) act = list.find(s => s.id === p) || (S.cur && S.cur.id === p ? S.cur : null);
  else act = list[0] || null;
  const id = act ? act.id : 'base';
  if (id !== S.loadedId) { S.cur = act && act !== S.cur ? JSON.parse(JSON.stringify(act)) : act; S.loadedId = id; riempi(); }
});

// ── Campi generali, obiettivo e mutuo
all('#simulatore [data-k]').forEach(el => {
  const ev = el.tagName === 'SELECT' ? 'change' : 'input';
  el.addEventListener(ev, () => {
    const c = corrente(), k = el.dataset.k;
    c[k] = k === 'periodo' ? (el.value || 'tutto') : num(el.value);
    if (k.startsWith('ob_')) sincronizzaPreset();
    salva();
  });
});
all('#sim-preset').forEach(sel => sel.addEventListener('change', () => {
  if (!sel.value) return;
  const [b, d, r] = sel.value.split('/').map(Number), c = corrente();
  Object.assign(c, {ob_b: b, ob_d: d, ob_r: r});
  all('#simulatore [data-k="ob_b"]').forEach(el => { el.value = b; });
  all('#simulatore [data-k="ob_d"]').forEach(el => { el.value = d; });
  all('#simulatore [data-k="ob_r"]').forEach(el => { el.value = r; });
  salva(true);
}));
all('#simulatore [data-mutuo]').forEach(b => b.addEventListener('click', () => {
  const c = corrente(), d = partenza(), a = b.dataset.mutuo;
  const t = c.m_tasso ?? d.m_tasso ?? 0;
  if (a === 'reset') Object.assign(c, {m_tasso: null, m_anni: null, m_debito: null});
  else if (a === '30') c.m_anni = 30;
  else c.m_tasso = Math.max(0, Math.round((t + Number(a)) * 100) / 100);
  const v = {m_tasso: c.m_tasso ?? d.m_tasso, m_anni: c.m_anni, m_debito: c.m_debito ?? d.m_debito};
  Object.keys(v).forEach(k => all(`#simulatore [data-k="${k}"]`).forEach(el => { el.value = v[k] === null || v[k] === undefined ? '' : v[k]; }));
  salva(true);
}));
all('#sim-nome').forEach(el => el.addEventListener('input', () => { const c = corrente(); c.nome = el.value.trim() || 'Scenario'; salva(); }));
all('#sim-nuovo').forEach(b => b.addEventListener('click', () => { const n = (dash.data('simscenari').data || []).length; nuovo('Scenario ' + n); }));
all('#sim-duplica').forEach(b => b.addEventListener('click', () => { const c = S.cur; nuovo(c ? c.nome + ' (copia)' : 'Scenario', c); }));
all('#sim-elimina').forEach(b => b.addEventListener('click', () => { if (S.cur) all('#sim-elimina-ok').forEach(x => { x.hidden = false; }); }));
all('#sim-elimina-ok').forEach(b => b.addEventListener('click', async () => {
  b.hidden = true; const c = S.cur; if (!c) return;
  try { const {db, path} = await percorso(c.id); await db.doc(path).delete(); stato(true); } catch (e) { stato(false); return; }
  S.cur = null; S.loadedId = null; dash.setParams({scenario: 'base'});
}));

// ── Voci di spesa: valori dello scenario
function impostaVoce(voce, valore) {
  const c = corrente(); if (valore === null) delete c.voci[voce]; else c.voci[voce] = Math.round(valore);
}
all('#simulatore [data-preset]').forEach(b => b.addEventListener('click', () => {
  const d = dash.data('simvoci'); if (d.status !== 'ok' || !d.data) return;
  const [azione, gruppo] = b.dataset.preset.split('-');
  const c = corrente();
  d.data.forEach(r => {
    if (r.calcolo) return;
    if (gruppo && r.gruppo !== gruppo) return;
    if (azione === 'reset') delete c.voci[r.voce];
    else if (azione === 'budget' && r.budget !== null && r.budget !== undefined && r.budget !== '') c.voci[r.voce] = Number(r.budget);
    else if (azione === 'meno10') c.voci[r.voce] = Math.round((num(c.voci[r.voce]) ?? r.base) * 0.9);
  });
  all('#simulatore tbody[data-draw="sim_voci"] input').forEach(inp => { const v = c.voci[inp.dataset.voce]; inp.value = v === undefined ? '' : v; });
  salva(true);
}));

const GRUPPI = ['Bisogni', 'Desideri', 'Contanti'];
dash.draw('sim_voci', {
  mount: () => ({sig: ''}),
  update: (tb, made) => {
    const d = dash.data('simvoci');
    if (d.status !== 'ok' || !d.data) { if (d.status !== 'loading') { tb.replaceChildren(); made.sig = ''; } return; }
    const rows = d.data, sig = rows.map(r => r.voce + ':' + r.calcolo).join('|');
    if (sig !== made.sig) {
      tb.replaceChildren(); made.sig = sig;
      GRUPPI.concat(Array.from(new Set(rows.map(r => r.gruppo))).filter(g => !GRUPPI.includes(g))).forEach(g => {
        const rg = rows.filter(r => r.gruppo === g); if (!rg.length) return;
        const h = mk('tr', null, 'kk-grp'); const td = mk('td', g); td.colSpan = 6; h.appendChild(td); tb.appendChild(h);
        rg.forEach(r => {
          const tr = mk('tr'); tr.setAttribute('data-key', r.voce);
          const tdV = mk('td'); tdV.append(mk('span', r.voce)); tdV.append(mk('span', ' · ' + ({fissa:'fissa', debito:'rata', annuale:'da accantonare', variabile:'variabile'}[r.natura] || r.natura), 'kk-note'));
          const tdS = mk('td');
          if (r.calcolo) { tdS.append(mk('span', '', 'kk-calc')); tdS.append(mk('span', r.calcolo === 'mutuo' ? ' dal riquadro Mutuo' : ' dagli abbonamenti', 'kk-note')); }
          else {
            const inp = mk('input', null, 'kk-in kk-num'); inp.type = 'number'; inp.step = '5'; inp.min = '0'; inp.dataset.voce = r.voce; inp.setAttribute('aria-label', r.voce + ' nello scenario');
            inp.addEventListener('input', () => { impostaVoce(r.voce, num(inp.value)); salva(); });
            tdS.appendChild(inp);
          }
          const tdB = mk('td', null, 'kk-r kk-acts');
          if (!r.calcolo) [['−10%', 'meno'], ['Budget', 'budget'], ['↺', 'reset']].forEach(([t, a]) => {
            const b = mk('button', t, 'kk-chip'); b.type = 'button';
            b.setAttribute('aria-label', {meno: 'Riduci del 10%', budget: 'Porta al budget', reset: 'Come oggi'}[a] + ': ' + r.voce);
            b.addEventListener('click', () => {
              const inp = tr.querySelector('input'); const base = Number(tr.dataset.base), budget = tr.dataset.budget;
              const c = corrente(); const att = num(c.voci[r.voce]) ?? base;
              const v = a === 'meno' ? Math.round(att * 0.9) : a === 'budget' ? (budget === '' ? null : Number(budget)) : null;
              impostaVoce(r.voce, v); if (inp) inp.value = v === null ? '' : v; salva(true);
            });
            tdB.appendChild(b);
          });
          tr.append(tdV, mk('td', '', 'kk-r kk-base'), mk('td', '', 'kk-r kk-bud'), tdS, mk('td', '', 'kk-r kk-diff'), tdB);
          tb.appendChild(tr);
        });
      });
    }
    const c = S.cur;
    rows.forEach(r => {
      const tr = Array.from(tb.querySelectorAll('tr[data-key]')).find(x => x.getAttribute('data-key') === r.voce); if (!tr) return;
      tr.dataset.base = r.base; tr.dataset.budget = r.budget === null || r.budget === undefined ? '' : r.budget;
      tr.querySelector('.kk-base').textContent = eur0.format(r.base);
      tr.querySelector('.kk-bud').textContent = r.budget === null || r.budget === undefined || r.budget === '' ? '—' : eur0.format(Number(r.budget));
      const df = tr.querySelector('.kk-diff'); df.textContent = r.risparmio_mese ? sign(r.risparmio_mese) + eur0.format(r.risparmio_mese) : '—';
      df.classList.toggle('kk-ok', r.risparmio_mese > 0); df.classList.toggle('kk-bad', r.risparmio_mese < 0);
      const calc = tr.querySelector('.kk-calc'); if (calc) calc.textContent = eur0.format(r.scenario);
      const inp = tr.querySelector('input');
      if (inp) {
        inp.placeholder = K.isHidden() ? 'come oggi' : String(r.base);
        if (inp !== document.activeElement) { const v = c ? c.voci[r.voce] : undefined; inp.value = v === undefined || v === null ? '' : v; }
      }
    });
  }
});

// ── Abbonamenti dello scenario
function impostaAbb(nome, extra, cambio) {
  const c = corrente();
  if (extra) { const x = (c.extra || []).find(e => e.n === nome); if (x) Object.assign(x, cambio); }
  else { c.abb[nome] = Object.assign({}, c.abb[nome] || {}, cambio); }
}
dash.draw('sim_abb', {
  mount: () => ({sig: ''}),
  update: (tb, made) => {
    const d = dash.data('simabb');
    if (d.status !== 'ok' || !d.data) { if (d.status !== 'loading') { tb.replaceChildren(); made.sig = ''; } return; }
    const rows = d.data, sig = rows.map(r => r.nome + ':' + r.extra).join('|');
    if (sig !== made.sig) {
      tb.replaceChildren(); made.sig = sig;
      rows.forEach(r => {
        const tr = mk('tr'); tr.setAttribute('data-key', r.nome);
        const cb = mk('input'); cb.type = 'checkbox'; cb.className = 'kk-cb'; cb.setAttribute('aria-label', 'Attivo: ' + r.nome);
        cb.addEventListener('change', () => { impostaAbb(r.nome, r.extra, {a: cb.checked}); salva(true); });
        const tdN = mk('td'); tdN.append(mk('span', r.nome)); if (r.note) tdN.append(mk('span', ' · ' + r.note, 'kk-note'));
        const pr = mk('input', null, 'kk-in kk-num'); pr.type = 'number'; pr.step = '0.01'; pr.min = '0'; pr.setAttribute('aria-label', 'Prezzo: ' + r.nome);
        pr.addEventListener('input', () => { impostaAbb(r.nome, r.extra, {p: num(pr.value)}); salva(); });
        const tdX = mk('td', null, 'kk-r');
        if (r.extra) { const x = mk('button', 'Togli', 'kk-chip'); x.type = 'button'; x.addEventListener('click', () => { const c = corrente(); c.extra = (c.extra || []).filter(e => e.n !== r.nome); salva(true); }); tdX.appendChild(x); }
        const tdC = mk('td'); tdC.appendChild(cb); const tdP = mk('td', null, 'kk-r'); tdP.appendChild(pr);
        tr.append(tdC, tdN, tdP, mk('td', '', 'kk-r kk-mese'), tdX); tb.appendChild(tr);
      });
      const tot = mk('tr', null, 'kk-tot'); const t1 = mk('td', 'Totale al mese'); t1.colSpan = 3;
      tot.append(t1, mark(mk('td', '', 'kk-r kk-abbtot'), 'simvoci', 'scenario', 'voce=Abbonamenti'), mk('td')); tb.appendChild(tot);
    }
    rows.forEach(r => {
      const tr = Array.from(tb.querySelectorAll('tr[data-key]')).find(x => x.getAttribute('data-key') === r.nome); if (!tr) return;
      const cb = tr.querySelector('.kk-cb'); if (cb !== document.activeElement) cb.checked = !!r.attivo;
      const pr = tr.querySelector('input[type=number]'); if (pr !== document.activeElement) pr.value = r.prezzo;
      tr.querySelector('.kk-mese').textContent = K.isHidden() ? eur0.format(r.scenario) : (Math.round(r.scenario * 100) / 100).toLocaleString('it-IT', {style: 'currency', currency: 'EUR'});
      tr.classList.toggle('kk-off', !r.attivo);
    });
    const tot = rows.reduce((a, r) => a + r.scenario, 0);
    tb.querySelectorAll('.kk-abbtot').forEach(td => { td.textContent = eur0.format(Math.round(tot)); });
  }
});
all('#sim-abb-add').forEach(b => b.addEventListener('click', () => {
  const n = all('#sim-abb-nome').map(x => x.value.trim()).find(Boolean), p = all('#sim-abb-prezzo').map(x => num(x.value)).find(v => v !== null);
  if (!n) return;
  const c = corrente(); c.extra = (c.extra || []).filter(e => e.n !== n).concat([{n, p: p ?? 0, a: true, f: 'mensile'}]);
  all('#sim-abb-nome, #sim-abb-prezzo').forEach(x => { x.value = ''; });
  salva(true);
}));

// ── Scelta dello scenario
dash.draw('sim_scelta', (sel) => {
  const d = dash.data('simscenari');
  const rows = d.status === 'ok' && d.data ? d.data.slice() : [{id: 'base', nome: 'Com\'è oggi (nessuna modifica)'}];
  if (S.cur && !rows.some(r => r.id === S.cur.id)) rows.push({id: S.cur.id, nome: S.cur.nome});
  sel.replaceChildren(...rows.map(r => new Option(r.nome, r.id)));
  sel.value = S.cur ? S.cur.id : 'base';
  sel.onchange = () => { dash.setParams({scenario: sel.value}); };
});

// ── Risultati
const euroS = (v) => sign(v) + eur0.format(v);
const buonoSePositivo = (v) => v > 0 ? 'ok' : v < 0 ? 'bad' : null;
field('sim_eb', 'simtot', 'entrate_base', eur0);
field('sim_rata', 'simtot', 'rata', eur0); field('sim_rata0', 'simtot', 'rata_base', eur0);
field('sr_r', 'simtot', 'risparmio', eur0, (v) => v < 0 ? 'bad' : null); field('sr_ra', 'simtot', 'risparmio_anno', eur0); field('sr_rq', 'simtot', 'risparmio_quota', pct);
field('sr_d', 'simtot', 'delta', euroS, buonoSePositivo); field('sr_da', 'simtot', 'delta_anno', euroS); field('sr_dp', 'simtot', 'delta_punti', (v) => sign(v) + String(v).replace('.', ','));
field('sr_obr', 'simtot', 'ob_r', (v) => v + '%'); field('sr_ob', 'simtot', 'obiettivo', eur0);
field('sr_dist', 'simtot', 'distanza', eur0); field('sr_dista', 'simtot', 'distanza_anno', eur0); field('sr_distp', 'simtot', 'distanza_punti', (v) => String(v).replace('.', ','));
field('sr_cop', 'simtot', 'coperto', (v) => v === null || v === undefined ? '—' : pct(v), buonoSePositivo); field('sr_extra', 'simtot', 'oltre', eur0);
field('kk_e', 'simtot', 'kk_entrate', eur0); field('kk_r', 'simtot', 'kk_risparmio', eur0); field('kk_f', 'simtot', 'kk_fisse', eur0); field('kk_a', 'simtot', 'kk_accantonare', eur0);
field('kk_d', 'simtot', 'kk_disponibile', eur0); field('kk_s', 'simtot', 'kk_settimana', eur0);
field('kk_v', 'simtot', 'kk_variabili', eur0); field('kk_m', 'simtot', 'kk_margine', eur0); field('kk_v2', 'simtot', 'kk_variabili', eur0); field('kk_m2', 'simtot', 'kk_margine', (v) => eur0.format(Math.abs(v)));
field('sf_m', 'simtot', 'fondo_mesi', String); field('sf_t', 'simtot', 'fondo', eur0); field('sf_l', 'simtot', 'liquidita', eur0);
field('sf_n', 'simtot', 'mesi_fondo', (v) => v === null || v === undefined ? '—' : String(v)); field('sf_c', 'simtot', 'sul_conto', eur0); field('sf_c2', 'simtot', 'sul_conto', eur0);
field('sf_rq', 'simtot', 'rate_quota', pct); field('sf_rs', 'simtot', 'soglia_rate', (v) => v + '%');

// Frasi alternative: una sola resta visibile
const mostra = (ids, quale) => ids.forEach(id => all('#' + id).forEach(p => { p.hidden = id !== quale; }));
dash.draw('sr_sw', () => { const d = dash.data('simtot'); if (d.status !== 'ok' || !d.data || !d.data[0]) return; mostra(['sr-manca', 'sr-raggiunto'], d.data[0].distanza > 0 ? 'sr-manca' : 'sr-raggiunto'); });
dash.draw('kk_sw', () => { const d = dash.data('simtot'); if (d.status !== 'ok' || !d.data || !d.data[0]) return; mostra(['kk-ok', 'kk-no'], d.data[0].kk_margine >= 0 ? 'kk-ok' : 'kk-no'); });
dash.draw('sf_sw', () => {
  const d = dash.data('simtot'); if (d.status !== 'ok' || !d.data || !d.data[0]) return; const t = d.data[0];
  mostra(['sf-mesi', 'sf-ok', 'sf-mai'], t.mesi_fondo === 0 ? 'sf-ok' : t.mesi_fondo === null || t.mesi_fondo === undefined ? 'sf-mai' : 'sf-mesi');
  all('#simulatore [data-draw="sf_rq"]').forEach(el => { el.classList.toggle('kk-bad', t.rate_quota > t.soglia_rate); el.classList.toggle('kk-ok', t.rate_quota <= t.soglia_rate); });
});

const splitDi = (useTarget) => (el) => {
  const d = dash.data('simtot'); el.replaceChildren(); if (d.status !== 'ok' || !d.data || !d.data[0]) return; const t = d.data[0];
  const cols = {Bisogni: dash.colors[0], Desideri: dash.colors[3 % dash.colors.length], Risparmio: 'var(--color-ok)'};
  const v = useTarget ? {Bisogni: t.ob_b, Desideri: t.ob_d, Risparmio: t.ob_r} : {Bisogni: t.bisogni_quota, Desideri: t.desideri_quota, Risparmio: Math.max(t.risparmio_quota, 0)};
  const f = useTarget ? {} : {Bisogni: 'bisogni_quota', Desideri: 'desideri_quota', Risparmio: 'risparmio_quota'};
  const totale = Object.values(v).reduce((a, x) => a + x, 0) || 1;
  Object.keys(v).forEach(k => { const b = mk('div', k + ' ' + pct(v[k])); b.style.width = (v[k] / Math.max(totale, 100) * 100) + '%'; b.style.background = cols[k];
    const euro = useTarget ? t.entrate * v[k] / 100 : {Bisogni: t.bisogni, Desideri: t.desideri, Risparmio: t.risparmio}[k];
    b.dataset.tip = useTarget ? `${k}: obiettivo ${pct(v[k])} delle entrate · ${K.eur0.format(euro)} al mese`
      : `${k}: ${pct(v[k])} delle entrate · ${K.eur0.format(euro)} al mese`;
    if (!useTarget) mark(b, 'simtot', f[k], null).setAttribute('data-row', '0'); el.appendChild(b); });
  K.tipSu(el);
};
dash.draw('sim_split', splitDi(false)); dash.draw('sim_split_ob', splitDi(true));

// Cosa sposta il risparmio
dash.draw('sim_contrib', (el) => {
  const d = dash.data('simvoci'), t = dash.data('simtot');
  if (d.status !== 'ok' || t.status !== 'ok' || !d.data || !t.data || !t.data[0]) return fail(el, d.status !== 'ok' ? d : t);
  const tt = t.data[0];
  const rows = d.data.filter(r => Math.abs(r.risparmio_mese) >= 1).map(r => ({label: r.voce, mese: r.risparmio_mese, anno: r.risparmio_anno, punti: r.punti, quota: r.quota_distanza, src: 'simvoci', key: 'voce=' + enc(r.voce)}));
  const de = tt.entrate - tt.entrate_base;
  if (Math.abs(de) >= 1) rows.push({label: 'Entrate', mese: de, anno: de * 12, punti: null, quota: null, src: null});
  el.replaceChildren();
  if (!rows.length) { const p = mk('p', 'Nessuna modifica rispetto a oggi: cambiate un valore nel simulatore.', 'kk-note'); p.style.gridColumn = '1 / -1'; el.appendChild(p); return; }
  rows.sort((a, b) => Math.abs(b.mese) - Math.abs(a.mese));
  const max = d3.max(rows, r => Math.abs(r.mese)) || 1;
  rows.forEach(r => {
    const row = mk('div', null, 'kk-row'); const tr = mk('div', null, 'kk-track'); const b = mk('div', null, 'kk-bar');
    b.style.width = (Math.abs(r.mese) / max * 100) + '%'; b.style.background = r.mese > 0 ? 'var(--color-ok)' : 'var(--cds-chart-status-critical)'; tr.appendChild(b);
    const n = mk('span', null, 'kk-num');
    const v = mk('b', euroS(r.mese)); if (r.src) mark(v, r.src, 'risparmio_mese', r.key); n.appendChild(v);
    const nt = mk('span', null, 'kk-note'); nt.append(' (');
    const a = mk('span', euroS(r.anno)); if (r.src) mark(a, r.src, 'risparmio_anno', r.key); nt.append(a, ' l\'anno');
    if (r.punti !== null) { const p = mk('span', String(r.punti).replace('.', ',')); mark(p, r.src, 'punti', r.key); nt.append(' · ', p, ' punti'); }
    if (r.quota !== null && r.quota !== undefined) { const q = mk('span', pct(r.quota)); mark(q, r.src, 'quota_distanza', r.key); nt.append(' · ', q, ' della distanza'); }
    nt.append(')'); n.appendChild(nt);
    row.append(mk('span', r.label), tr, n); el.appendChild(row);
  });
  const row = mk('div', null, 'kk-row kk-totrow'); const n = mk('span', null, 'kk-num');
  n.append(mark(mk('b', euroS(tt.delta)), 'simtot', 'delta', null)); n.lastChild.setAttribute('data-row', '0');
  const nt = mk('span', null, 'kk-note'); const a = mark(mk('span', euroS(tt.delta_anno)), 'simtot', 'delta_anno', null); a.setAttribute('data-row', '0');
  nt.append(' (', a, ' l\'anno)'); n.appendChild(nt);
  row.append(mk('b', 'Totale'), mk('span'), n); el.appendChild(row);
});

// Proiezione a 5 anni
const PCOL = () => [dash.colors[0], dash.colors[1 % dash.colors.length], 'var(--cds-chart-muted)', 'var(--cds-chart-reference)'];
[0, 1, 2, 3].forEach(i => dash.draw('plg' + i, (el) => { el.style.background = PCOL()[i]; if (i === 2) el.style.opacity = '0.8'; }));
dash.draw('sim_proj', {
  mount: () => { const tip = mk('div', null, 'kk-tip'); tip.hidden = true; return {tip}; },
  update: (el, made) => {
    const d = dash.data('simproj');
    el.querySelectorAll('svg,.kk-msg').forEach(n => n.remove());
    if (d.status !== 'ok' || !d.data || !d.data.length) { if (d.status !== 'loading') el.appendChild(mk('p', 'Proiezione non disponibile.', 'kk-msg kk-note')); return; }
    if (!made.tip.isConnected) el.appendChild(made.tip);
    const rows = d.data, W = el.clientWidth || 600, H = 300, m = {t: 12, r: 12, b: 28, l: 64};
    const x = d3.scalePoint().domain(rows.map(r => r.mese)).range([m.l + 18, W - m.r - 18]);
    const ext = d3.extent(rows.flatMap(r => [r.totale, r.conto, r.totale_base, r.fondo, 0]));
    const y = d3.scaleLinear().domain(ext).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).insert('svg', ':first-child').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Proiezione a cinque anni dei soldi accumulati sul conto e nel PAC, scenario contro com\'è oggi');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(v => K.isHidden() ? '' : eur0.format(v)))
      .call(g => { g.select('.domain').remove(); g.selectAll('line').attr('stroke', 'var(--cds-chart-grid)'); });
    const anni = rows.filter(r => r.mese.endsWith('-01') || r === rows[0]).map(r => r.mese).filter((s, i) => W >= 420 || i % 2 === 0);
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(anni).tickFormat(s => s.slice(0, 4)).tickSize(0)).select('.domain').attr('stroke', 'var(--cds-chart-axis)');
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--cds-chart-axis)');
    const c = PCOL();
    const linea = (k, col, dash_) => svg.append('path').datum(rows).attr('fill', 'none').style('stroke', col).attr('stroke-width', 2).attr('stroke-dasharray', dash_ || null).attr('d', d3.line().x(r => x(r.mese)).y(r => y(r[k])));
    linea('fondo', c[3], '4 4'); linea('totale_base', c[2], '6 4'); linea('conto', c[1]); linea('totale', c[0]);
    const hit = svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', m.t).attr('height', H - m.t - m.b).attr('fill', 'transparent');
    const pts = rows.map(r => x(r.mese));
    hit.on('pointerenter pointermove', (ev) => {
      const [px, py] = d3.pointer(ev, el); const i = d3.bisectCenter(pts, px); const r = rows[Math.max(0, Math.min(rows.length - 1, i))];
      const tip = made.tip; tip.hidden = false; tip.replaceChildren();
      [[K.mfmt(r.mese), null], ['Conto più PAC', r.totale], ['Solo conto', r.conto], ['Com\'è oggi', r.totale_base], ['Fondo di emergenza', r.fondo]]
        .forEach(([k, v], j) => { const dv = mk('div', v === null ? k : k + ': ' + eur0.format(v)); if (j === 0) dv.style.fontWeight = '600'; tip.appendChild(dv); });
      const tw = tip.offsetWidth; tip.style.left = Math.min(Math.max(0, px + 12), W - tw) + 'px'; tip.style.top = Math.max(0, py - 20) + 'px';
    }).on('pointerleave', () => { made.tip.hidden = true; });
  }
});

// Tabelle: mutuo e confronto scenari
dash.draw('sim_mutuo', (tb) => {
  const d = dash.data('simmutuo'); tb.replaceChildren(); if (d.status !== 'ok' || !d.data) return;
  d.data.forEach(r => {
    const tr = mk('tr'); tr.setAttribute('data-key', r.variante);
    [[r.variante], [fmtTasso(r.tasso), 'kk-r'], [String(r.anni).replace('.', ','), 'kk-r'], [eur0.format(r.rata), 'kk-r'],
     [r.differenza ? euroS(r.differenza) : '—', 'kk-r' + (r.differenza < 0 ? ' kk-ok' : r.differenza > 0 ? ' kk-bad' : '')], [pct(r.quota_entrate), 'kk-r'],
     [eur0.format(r.interessi_mese), 'kk-r'], [eur0.format(r.interessi_totali), 'kk-r']].forEach(([v, cl]) => tr.appendChild(mk('td', v, cl || '')));
    tb.appendChild(tr);
  });
});
dash.draw('sim_cmp', (tb) => {
  const d = dash.data('simcmp'); tb.replaceChildren(); if (d.status !== 'ok' || !d.data) return;
  const att = S.cur ? S.cur.id : 'base';
  d.data.forEach(r => {
    const tr = mk('tr', null, 'kk-click' + (r.id === att ? ' kk-sel' : '')); tr.setAttribute('data-key', r.id); tr.tabIndex = 0;
    [[r.nome], [eur0.format(r.risparmio), 'kk-r' + (r.risparmio < 0 ? ' kk-bad' : '')], [eur0.format(r.risparmio_anno), 'kk-r'], [pct(r.risparmio_quota), 'kk-r'],
     [pct(r.bisogni_quota), 'kk-r'], [pct(r.desideri_quota), 'kk-r'], [r.distanza ? eur0.format(r.distanza) : 'raggiunto', 'kk-r'], [eur0.format(r.rata), 'kk-r']]
      .forEach(([v, cl]) => tr.appendChild(mk('td', v, cl || '')));
    const apri = () => dash.setParams({scenario: r.id});
    tr.addEventListener('click', apri); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') apri(); });
    tb.appendChild(tr);
  });
});
