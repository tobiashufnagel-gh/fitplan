// Haushalts-Sync über Firebase Realtime Database (eigenes Projekt des Nutzers).
// Alle Geräte eines Haushalts teilen Profil, Pläne, Einkaufsliste & Co.
// Datenaufbau: households/<Code>/parts/<Teil> = JSON-Text, .../meals/<Woche> = JSON-Text,
//              .../bought/<Einkauf>/<Zutat> = Gramm (einzeln, damit gleichzeitiges Abhaken nichts überschreibt)
const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/';
const PARTS = ['profile', 'weights', 'workouts', 'fav', 'ban', 'feasts', 'catOrder', 'packs', 'myRecipes'];
const KEY = 'fitplan_household';

const state = { db: null, api: null, hid: localStorage.getItem(KEY), status: 'off', last: { parts: {}, meals: {}, bought: {} }, timer: null, unsub: null, error: '' };

function setStatus(s, err = '') { state.status = s; state.error = err; window.FP && window.FP.onSyncStatus(); }

async function init() {
  if (typeof FIREBASE_CONFIG === 'undefined' || !FIREBASE_CONFIG) { setStatus('unconfigured'); return; }
  try {
    const [{ initializeApp }, auth, db] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')]);
    const app = initializeApp(FIREBASE_CONFIG);
    await auth.signInAnonymously(auth.getAuth(app));
    state.db = db.getDatabase(app); state.api = db;
    if (state.hid) connect(); else setStatus('ready');
    if (typeof syncPacks === 'function') syncPacks();
  } catch (e) { setStatus('error', e.message || String(e)); }
}

const ref = p => state.api.ref(state.db, `households/${state.hid}${p ? '/' + p : ''}`);

// Lokalen Stand in die Teile zerlegen
function split(S) {
  const parts = {}; for (const k of PARTS) parts[k] = JSON.stringify(S[k] ?? null);
  const meals = {}; for (const wk in S.meals) meals[wk] = JSON.stringify(S.meals[wk]);
  const bought = {}; for (const p in S.bought) { bought[p] = {}; for (const k in S.bought[p]) bought[p][k] = Number(S.bought[p][k]) || 0; }
  return { parts, meals, bought };
}

// Nur Geändertes hochladen
async function push() {
  if (!state.db || !state.hid || state.status !== 'live') return;
  const cur = split(window.FP.getState()), upd = {};
  for (const k in cur.parts) if (cur.parts[k] !== state.last.parts[k]) upd[`parts/${k}`] = cur.parts[k];
  for (const wk in cur.meals) if (cur.meals[wk] !== state.last.meals[wk]) upd[`meals/${wk}`] = cur.meals[wk];
  for (const p in cur.bought) for (const k in cur.bought[p]) if (cur.bought[p][k] !== (state.last.bought[p] || {})[k]) upd[`bought/${p}/${k}`] = cur.bought[p][k];
  for (const p in state.last.bought) if (!cur.bought[p]) upd[`bought/${p}`] = null;
  if (!Object.keys(upd).length) return;
  upd.updated = Date.now();
  // Sofort schreiben: Firebase übernimmt die Änderung direkt in den lokalen Stand, sodass gleichzeitig
  // eintreffende Änderungen anderer Geräte sie nicht mehr überschreiben können.
  state.last = cur;
  try { await state.api.update(ref(), upd); } catch (e) { setStatus('error', e.message); }
}
const schedulePush = () => { push(); };

// Änderungen der anderen Geräte übernehmen
function connect() {
  if (state.unsub) state.unsub();
  setStatus('connecting');
  state.unsub = state.api.onValue(ref(), snap => {
    const v = snap.val();
    if (!v) { // neuer, leerer Haushalt: eigenen Stand hochladen
      state.last = { parts: {}, meals: {}, bought: {} }; setStatus('live'); push(); return;
    }
    const S = window.FP.getState(), next = { ...S };
    const parts = v.parts || {};
    for (const k of PARTS) if (k in parts) { try { next[k] = JSON.parse(parts[k]); } catch (e) { /* ignorieren */ } }
    next.meals = {}; for (const wk in (v.meals || {})) { try { next.meals[wk] = JSON.parse(v.meals[wk]); } catch (e) { /* ignorieren */ } }
    next.bought = v.bought || {};
    state.last = split(next);
    setStatus('live');
    window.FP.setState(next);
  }, e => setStatus('error', e.message));
}

function newCode() {
  const a = new Uint8Array(15); crypto.getRandomValues(a);
  return Array.from(a, b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
}

window.FPSync = {
  get status() { return state.status; }, get error() { return state.error; }, get code() { return state.hid; },
  onLocalSave: schedulePush,
  async create() { state.hid = newCode(); localStorage.setItem(KEY, state.hid); state.last = { parts: {}, meals: {}, bought: {} }; connect(); },
  join(code) { state.hid = code; localStorage.setItem(KEY, code); connect(); },
  leave() { if (state.unsub) state.unsub(); state.unsub = null; state.hid = null; localStorage.removeItem(KEY); setStatus(state.db ? 'ready' : state.status); },
  link() { return `${location.origin}${location.pathname}#haushalt=${state.hid}`; },
  // Private Rezeptpakete: packs/<Code>/meta (ohne Fotos) + packs/<Code>/img/<Rezept-ID>
  async uploadPack(code, pack) {
    if (!state.db) throw new Error('keine Firebase-Verbindung');
    const meta = { ...pack, recipes: pack.recipes.map(({ img, ...r }) => ({ ...r, hasImg: !!img })) };
    // Fotos in Portionen (< ca. 3 MB) hochladen – Firebase begrenzt einzelne Schreibvorgänge auf 16 MB
    let upd = {}, size = 0;
    for (const r of pack.recipes) {
      if (!r.img) continue;
      upd[`packs/${code}/img/${r.id}`] = r.img; size += r.img.length;
      if (size > 3e6) { await state.api.update(state.api.ref(state.db), upd); upd = {}; size = 0; }
    }
    upd[`packs/${code}/meta`] = JSON.stringify(meta);  // Meta zuletzt: erst dann ist das Paket für andere sichtbar
    await state.api.update(state.api.ref(state.db), upd);
  },
  async fetchPack(code) {
    if (!state.db) return null;
    const snap = await state.api.get(state.api.ref(state.db, `packs/${code}`));
    const v = snap.val();
    if (!v || !v.meta) return null;
    const meta = JSON.parse(v.meta), imgs = v.img || {};
    meta.recipes = meta.recipes.map(({ hasImg, ...r }) => (imgs[r.id] ? { ...r, img: imgs[r.id] } : r));
    return meta;
  },
};
init();
