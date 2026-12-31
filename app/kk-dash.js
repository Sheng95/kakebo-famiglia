// ───────── Guscio per usare la pagina fuori da Claude ─────────
// Fa quello che dentro Claude fa l'artefatto Data: conti, disegni, parametri e salvataggio. Tutto resta nel browser.
(() => {
  const DS = {}, CALC = {}, DRAW = new Map(), SUB = []; let par = {}, turno = 0, inCorso = false;
  const radice = () => document.getElementById('kk');
  const conParametri = (f) => /dash\.params|scenarioAttivo|K\.offerta/.test(Function.prototype.toString.call(f));
  const data = (id) => {
    if (DS[id]) return DS[id]; const c = CALC[id]; if (!c) return {status: 'missing', data: null};
    const inp = c.inputs.map(data); if (inp.some(x => x.status !== 'ok')) return {status: inp.some(x => x.status === 'error') ? 'error' : 'loading', data: null};
    if (c.ult && c.ult.every((x, i) => x === inp[i].data) && (!c.par || c.turno === turno)) return c.ris;
    try { c.ris = {status: 'ok', data: c.fn(...inp.map(x => x.data))}; } catch (e) { console.error(id, e); c.ris = {status: 'error', data: null, message: String(e)}; }
    c.ult = inp.map(x => x.data); c.turno = turno; return c.ris;
  };
  const fatti = new WeakMap(); const visibile = (el) => !el.closest('[hidden]');
  const esegui = (el, d) => { try { if (typeof d === 'function') return d(el); let m = fatti.get(el); if (!m || m.d !== d) { el.replaceChildren(); m = {d, v: d.mount ? d.mount(el) : undefined}; fatti.set(el, m); } if (d.update) d.update(el, m.v); } catch (e) { console.error(el.dataset.draw, e); } };
  const disegna = (n, dentro) => { const d = DRAW.get(n); if (d) (dentro || document).querySelectorAll(`[data-draw="${n}"]`).forEach(el => { if (visibile(el)) esegui(el, d); }); };
  const tutto = () => { SUB.forEach(f => { try { f(); } catch (e) { console.error(e); } }); DRAW.forEach((d, n) => disegna(n)); };
  const presto = () => { if (inCorso) return; inCorso = true; requestAnimationFrame(() => { inCorso = false; tutto(); }); };
  window.dash = {
    data, colors: [], calc: (id, c) => { CALC[id] = {...c, par: conParametri(c.fn)}; }, onData: (f) => { SUB.push(f); f(); },
    draw: (n, d) => { if (d !== undefined) DRAW.set(n, d); disegna(n); },
    params: () => ({scenario: '', ...par}), setParams: (o) => { par = {...par, ...o}; turno++; presto(); }, resetParams: () => { par = {}; turno++; presto(); },
    setLink: (id) => { try { history.replaceState(null, '', '#' + id); } catch (e) { /* file aperto da un'app */ } },
    metti: (id, righe) => { DS[id] = {status: 'ok', data: righe}; presto(); }, attendi: (id) => { DS[id] = {status: 'loading', data: []}; }
  };
  // una scheda appena aperta si disegna subito
  new MutationObserver((m) => { m.forEach(x => { if (x.target.hidden || !visibile(x.target)) return; x.target.querySelectorAll('[data-draw]').forEach(el => { const d = DRAW.get(el.dataset.draw); if (d && visibile(el)) esegui(el, d); }); const d = DRAW.get(x.target.dataset && x.target.dataset.draw); if (d) esegui(x.target, d); }); }).observe(document.documentElement, {subtree: true, attributes: true, attributeFilter: ['hidden']});
  let largo = 0; addEventListener('load', () => { const r = radice(); if (r && window.ResizeObserver) new ResizeObserver(() => { if (r.clientWidth !== largo) { largo = r.clientWidth; presto(); } }).observe(r); });

  // ── archivio nel telefono: IndexedDB, poi localStorage, poi solo memoria ──
  const mem = new Map(); let tipo = 'memoria', idb = null;
  const apri = () => new Promise((ok) => { let q; try { q = indexedDB.open('kakebo-famiglia', 1); } catch (e) { return ok(null); } q.onupgradeneeded = () => q.result.createObjectStore('doc'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null); setTimeout(() => ok(null), 3000); });
  const chiedi = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const pronto = (async () => {
    idb = await apri(); if (idb) { try { const s = idb.transaction('doc').objectStore('doc'); const [k, v] = await Promise.all([chiedi(s.getAllKeys()), chiedi(s.getAll())]); k.forEach((x, i) => mem.set(x, v[i])); tipo = 'telefono'; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return; } catch (e) { idb = null; } }
    try { localStorage.setItem('kk-prova', '1'); localStorage.removeItem('kk-prova'); Object.keys(localStorage).filter(k => k.startsWith('kk:')).forEach(k => mem.set(k.slice(3), JSON.parse(localStorage.getItem(k)))); tipo = 'locale'; } catch (e) { tipo = 'memoria'; }
  })();
  const scrivi = async (k, v) => { if (v === undefined) mem.delete(k); else mem.set(k, v); if (idb) { const t = idb.transaction('doc', 'readwrite'); if (v === undefined) t.objectStore('doc').delete(k); else t.objectStore('doc').put(v, k); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); } else if (tipo === 'locale') { if (v === undefined) localStorage.removeItem('kk:' + k); else localStorage.setItem('kk:' + k, JSON.stringify(v)); } };
  const finti = new Map(); const elenco = (pre) => Array.from(K.esempio && pre === SCE ? finti : mem).filter(([k]) => k.startsWith(pre + '/')).map(([k, v]) => ({id: k.slice(pre.length + 1), ...v}));
  const IMP = 'data/famiglia/importi', SCE = 'data/users/io/kakebo/scenari'; const K = window.KK_ARCHIVIO = {pronto, scrivi, leggi: (k) => mem.get(k), tutto: () => Object.fromEntries(mem), dove: () => tipo, IMP, SCE, dopo: () => {}, esempio: false,
    aggiorna: () => { if (!K.esempio) dash.metti('importi', elenco(IMP)); dash.metti('scenari', elenco(SCE)); K.dopo(); }};
  const doc = (k) => ({get: async () => { await pronto; const v = mem.get(k); return {exists: v !== undefined, data: () => v}; }, set: async (v) => { await pronto; if (K.esempio) { finti.set(k, JSON.parse(JSON.stringify(v))); K.aggiorna(); return; } await scrivi(k, JSON.parse(JSON.stringify(v))); K.aggiorna(); }, delete: async () => { await pronto; if (K.esempio) finti.delete(k); else await scrivi(k, undefined); K.aggiorna(); }});
  const TIPI = {csv: 'text/csv', json: 'application/json', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
  const salva = async ({filename, data: d}) => { const est = filename.split('.').pop(), f = new File([d], filename, {type: TIPI[est] || 'application/octet-stream'});
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({files: [f]})) { try { await navigator.share({files: [f]}); return {status: 'saved'}; } catch (e) { if (e && e.name === 'AbortError') throw Object.assign(new Error('declined'), {code: 'declined'}); } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return {status: 'saved'}; };
  const CAP = {db: {doc}, user: {id: async () => 'io'}, downloads: {save: salva}}; window.claude = {use: async (n) => CAP[n] || null};

  // ── lettori di PDF e fogli di calcolo, compressi dentro la pagina ──
  const KL = window.KL = window.KL || {}; KL.LIB = {pdf: 'x', xls: 'x'};
  KL.dentro = async (quale) => { const t = document.getElementById('kk-lib-' + quale).textContent.trim(), b = Uint8Array.from(atob(t), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); };
})();
