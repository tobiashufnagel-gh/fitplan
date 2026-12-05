// Haushalts-Sync über Firebase Realtime Database (eigenes Projekt des Nutzers).
// Geteilt werden Essensplan, Einkaufsliste, Ernährungs-Einstellungen (hh), Favoriten & Co.
// Persönlich (nur auf den EIGENEN Geräten, optional über einen persönlichen Code abgeglichen): Körperdaten, Gewicht, Training & Co.
// Datenaufbau: households/<Code>/parts/<Teil> = JSON-Text, .../meals/<Woche> = JSON-Text,
//              .../bought/<Einkauf>/<Zutat> = Gramm (einzeln, damit gleichzeitiges Abhaken nichts überschreibt)
//              .../members/<Geräte-ID> = JSON-Text {n: Name, t: Kalorienziel} – für die Portionen aller
const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/';
const PARTS = ['hh', 'feasts', 'catOrder', 'packs', 'myRecipes', 'stockUse'];
// Einzeln gespeichert (pro Eintrag), damit gleichzeitige Änderungen auf mehreren Handys nichts überschreiben
const MAPS = ['fav', 'ban', 'kid', 'stock', 'shopExtra'];
const encK = k => encodeURIComponent(k).replace(/\./g, '%2E'), decK = k => decodeURIComponent(k);
function toMap(p, v) {
  const o = {};
  if (p === 'shopExtra') { for (const x of (Array.isArray(v) ? v : [])) if (x && x.id) o[encK(x.id)] = JSON.stringify(x); }
  else for (const k in (v || {})) if (v[k] != null && v[k] !== false) o[encK(k)] = JSON.stringify(v[k]);
  return o;
}
function fromMap(p, m) {
  const items = Object.entries(m || {}).map(([k, s]) => { try { return [decK(k), JSON.parse(s)]; } catch (e) { return null; } }).filter(Boolean);
  if (p === 'shopExtra') return items.map(x => x[1]).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  return Object.fromEntries(items);
}
const HH_KEYS = ['diet', 'meals', 'meat', 'mealprep', 'persons', 'breakfast', 'breakfastId', 'cake', 'tm6', 'quick', 'med', 'tofu', 'kids', 'shopDays'];
const KEY = 'fitplan_household';
let MID = localStorage.getItem('fitplan_member');
if (!MID) { MID = 'm' + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(36).padStart(2, '0')).join(''); localStorage.setItem('fitplan_member', MID); }

const state = { db: null, api: null, hid: localStorage.getItem(KEY), status: 'off', last: { parts: {}, meals: {}, bought: {}, maps: {} }, lastMe: '', members: {}, timer: null, unsub: null, error: '' };

function setStatus(s, err = '') { state.status = s; state.error = err; window.FP && window.FP.onSyncStatus(); }

async function init() {
  if (typeof FIREBASE_CONFIG === 'undefined' || !FIREBASE_CONFIG) { setStatus('unconfigured'); return; }
  try {
    const [{ initializeApp }, auth, db] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')]);
    const app = initializeApp(FIREBASE_CONFIG);
    // App Check: nur die echte Leo-App darf auf die Datenbank zugreifen (sobald ein Schlüssel eingetragen ist)
    if (typeof FIREBASE_APPCHECK_KEY !== 'undefined' && FIREBASE_APPCHECK_KEY) {
      try { const ac = await import(SDK + 'firebase-app-check.js'); ac.initializeAppCheck(app, { provider: new ac.ReCaptchaV3Provider(FIREBASE_APPCHECK_KEY), isTokenAutoRefreshEnabled: true }); } catch (e) { /* App Check nicht verfügbar */ }
    }
    await auth.signInAnonymously(auth.getAuth(app));
    state.db = db.getDatabase(app); state.api = db;
    if (personal.pid) connectMe();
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
  const maps = {}; for (const p of MAPS) maps[p] = toMap(p, S[p]);
  return { parts, meals, bought, maps };
}

// Nur Geändertes hochladen
async function push() {
  if (!state.db || !state.hid || state.status !== 'live') return;
  const cur = split(window.FP.getState()), upd = {};
  for (const k in cur.parts) if (cur.parts[k] !== state.last.parts[k]) upd[`parts/${k}`] = cur.parts[k];
  for (const wk in cur.meals) if (cur.meals[wk] !== state.last.meals[wk]) upd[`meals/${wk}`] = cur.meals[wk];
  for (const p in cur.bought) for (const k in cur.bought[p]) if (cur.bought[p][k] !== (state.last.bought[p] || {})[k]) upd[`bought/${p}/${k}`] = cur.bought[p][k];
  for (const p in state.last.bought) if (!cur.bought[p]) upd[`bought/${p}`] = null;
  for (const p of MAPS) { const a = cur.maps[p], b = (state.last.maps || {})[p] || {};
    for (const k in a) if (a[k] !== b[k]) upd[`maps/${p}/${k}`] = a[k];
    for (const k in b) if (!(k in a)) upd[`maps/${p}/${k}`] = null; }
  const me = window.FP.getMember ? JSON.stringify(window.FP.getMember()) : 'null';
  // Eintrag pro Person (bei verbundenen eigenen Geräten: persönlicher Code statt Geräte-ID, damit niemand doppelt zählt)
  if (state.lastMk && state.lastMk !== MK()) { upd[`members/${state.lastMk}`] = null; state.lastMe = ''; }
  if (me !== 'null' && me !== state.lastMe) { upd[`members/${MK()}`] = me; state.lastMe = me; state.lastMk = MK(); }
  if (!Object.keys(upd).length) return;
  upd.updated = Date.now();
  // Sofort schreiben: Firebase übernimmt die Änderung direkt in den lokalen Stand, sodass gleichzeitig
  // eintreffende Änderungen anderer Geräte sie nicht mehr überschreiben können.
  state.last = cur;
  try { await state.api.update(ref(), upd); } catch (e) { setStatus('error', e.message); }
}
const schedulePush = () => { push(); pushMe(); };

/* ---------- Persönlicher Abgleich zwischen den EIGENEN Geräten (Handy ↔ PC) ----------
   Liegt unter households/<persönlicher Code>/me/<Teil> (gleiche Firebase-Regeln wie der Haushalt).
   Die anderen Haushaltsmitglieder kennen diesen Code nicht und sehen die Daten daher nicht. */
const ME_PARTS = ['me', 'weights', 'workouts', 'acts', 'supps', 'suppLog', 'health', 'cycle', 'snacks', 'best'];
const personal = { pid: localStorage.getItem('fitplan_personal'), status: 'off', last: {}, unsub: null };
const MK = () => personal.pid || MID;
const pref = p => state.api.ref(state.db, `households/${personal.pid}/me${p ? '/' + p : ''}`);
function splitMe(S) {
  const o = {};
  for (const k of ME_PARTS) {
    if (k === 'me') { const p = S.profile ? { ...S.profile } : null; if (p) for (const h of HH_KEYS) delete p[h]; o.me = JSON.stringify(p); }
    else o[k] = JSON.stringify(S[k] ?? null);
  }
  return o;
}
async function pushMe() {
  if (!state.db || !personal.pid || personal.status !== 'live') return;
  const cur = splitMe(window.FP.getState()), upd = {};
  for (const k of ME_PARTS) if (cur[k] !== personal.last[k] && cur[k] !== 'null') upd[k] = cur[k];
  // Haushalts-Code mitgeben, damit die eigenen anderen Geräte automatisch demselben Haushalt beitreten
  if (state.hid && state.hid !== personal.lastHid) { upd.hid = state.hid; personal.lastHid = state.hid; }
  if (!Object.keys(upd).length) return;
  personal.last = cur;
  try { await state.api.update(pref(), upd); } catch (e) { /* nächster Versuch beim nächsten Speichern */ }
}
function connectMe() {
  if (personal.unsub) personal.unsub();
  personal.status = 'connecting'; window.FP && window.FP.onSyncStatus();
  personal.unsub = state.api.onValue(pref(), snap => {
    const v = snap.val() || {}, S = window.FP.getState(), next = { ...S };
    let any = false;
    for (const k of ME_PARTS) if (k in v) {
      try { const val = JSON.parse(v[k]); any = true;
        if (k === 'me') { // Körperdaten übernehmen, Haushalts-Einstellungen dieses Geräts behalten
          const hh = S.hh || Object.fromEntries(HH_KEYS.filter(h => S.profile && S.profile[h] !== undefined).map(h => [h, S.profile[h]]));
          const def = { diet: 'alles', meals: 3, meat: 'dge', mealprep: false, persons: 1, breakfast: 'abwechslung', breakfastId: 'f8', cake: 'zwei', shopDays: [5] };
          if (val) next.profile = Object.assign(def, val, hh);
        }
        else next[k] = val;
      } catch (e) { /* ignorieren */ }
    }
    personal.last = splitMe(next);
    for (const k of ME_PARTS) if (!(k in v)) delete personal.last[k]; // was online noch fehlt, wird gleich hochgeladen
    personal.status = 'live';
    personal.lastHid = typeof v.hid === 'string' ? v.hid : personal.lastHid;
    if (any) window.FP.setState(next); else window.FP.onSyncStatus();
    // Noch in keinem Haushalt? Dann dem Haushalt des anderen eigenen Geräts beitreten (Essensplan & Einkauf)
    if (typeof v.hid === 'string' && /^[a-z0-9]{12,}$/.test(v.hid) && !state.hid) setTimeout(() => window.FPSync.join(v.hid), 0);
    pushMe(); // neuer Code: eigenen Stand hochladen
  }, () => { personal.status = 'error'; window.FP && window.FP.onSyncStatus(); });
}

// Änderungen der anderen Geräte übernehmen
function connect() {
  if (state.unsub) state.unsub();
  setStatus('connecting');
  state.unsub = state.api.onValue(ref(), snap => {
    const v = snap.val();
    if (!v) { // neuer, leerer Haushalt: eigenen Stand hochladen
      state.last = { parts: {}, meals: {}, bought: {}, maps: {} }; state.lastMe = ''; state.members = {}; setStatus('live'); push(); return;
    }
    const S = window.FP.getState(), next = { ...S };
    const parts = v.parts || {};
    for (const k of PARTS) if (k in parts) { try { next[k] = JSON.parse(parts[k]); } catch (e) { /* ignorieren */ } }
    // Umstellung von älteren App-Versionen (damals wurde das ganze Profil geteilt): Haushalts-Einstellungen daraus übernehmen
    if (!('hh' in parts) && parts.profile) {
      try { const p = JSON.parse(parts.profile) || {}; next.hh = {}; for (const k of HH_KEYS) if (p[k] !== undefined) next.hh[k] = p[k]; } catch (e) { /* ignorieren */ }
    }
    const oldMembers = JSON.stringify(state.members);
    state.members = {};
    for (const id in (v.members || {})) { try { const m = JSON.parse(v.members[id]); if (m && m.t) state.members[id] = m; } catch (e) { /* ignorieren */ } }
    if (JSON.stringify(state.members) !== oldMembers && window.FP.membersChanged) setTimeout(() => window.FP.membersChanged(), 0);
    state.lastMe = v.members && v.members[MK()] || ''; state.lastMk = MK();
    next.meals = {}; for (const wk in (v.meals || {})) { try { next.meals[wk] = JSON.parse(v.meals[wk]); } catch (e) { /* ignorieren */ } }
    next.bought = v.bought || {};
    const maps = v.maps || {};
    for (const p of MAPS) {
      if (maps[p]) next[p] = fromMap(p, maps[p]);
      else if (p in parts) { try { next[p] = JSON.parse(parts[p]); } catch (e) { /* ignorieren */ } } // Umstellung von älteren Versionen
    }
    state.last = split(next);
    for (const p of MAPS) if (!maps[p]) state.last.maps[p] = {}; // noch nicht einzeln gespeichert → gleich hochladen
    // Teile, die der Haushalt noch nicht kennt (z. B. hh nach der Umstellung), von diesem Gerät ergänzen
    for (const k of PARTS) if (!(k in parts)) delete state.last.parts[k];
    setStatus('live');
    window.FP.setState(next);
    pushMe(); // Haushalts-Code für die eigenen anderen Geräte hinterlegen
    push(); // eigenen Eintrag (Name + Kalorienziel) und fehlende Teile hochladen
  }, e => setStatus('error', e.message));
}

function newCode() {
  const a = new Uint8Array(15); crypto.getRandomValues(a);
  return Array.from(a, b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
}

window.FPSync = {
  get status() { return state.status; }, get error() { return state.error; }, get code() { return state.hid; },
  get members() { return state.status === 'live' ? state.members : {}; }, get memberId() { return MK(); },
  onLocalSave: schedulePush,
  async create() { state.hid = newCode(); localStorage.setItem(KEY, state.hid); state.last = { parts: {}, meals: {}, bought: {}, maps: {} }; state.lastMe = ''; connect(); },
  join(code) { state.hid = code; localStorage.setItem(KEY, code); state.lastMe = ''; connect(); },
  leave() {
    // Erst abmelden, dann den eigenen Eintrag entfernen – sonst würde der Listener ihn sofort wieder hochladen
    if (state.unsub) state.unsub(); state.unsub = null; state.status = 'ready';
    if (state.db && state.hid) state.api.set(ref(`members/${MK()}`), null).catch(() => {});
    state.hid = null; state.members = {}; state.lastMe = '';
    localStorage.removeItem(KEY); setStatus(state.db ? 'ready' : state.status);
  },
  // Persönlicher Abgleich
  get personal() { return { code: personal.pid, status: personal.status }; },
  meCreate() { personal.pid = newCode(); localStorage.setItem('fitplan_personal', personal.pid); personal.last = {}; connectMe(); push(); },
  meJoin(code) { personal.pid = code; localStorage.setItem('fitplan_personal', code); personal.last = {}; connectMe(); push(); },
  meLeave() { if (personal.unsub) personal.unsub(); personal.unsub = null; personal.pid = null; personal.status = 'off'; localStorage.removeItem('fitplan_personal'); push(); window.FP.onSyncStatus(); },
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
