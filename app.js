'use strict';
/* Leo – werde ein geschmeidiger Leopard. Ernährungs- & Trainingsplaner. Alle Daten bleiben lokal im Browser (localStorage). */

const STORE = 'fitplan_v1';
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const DAYS_LONG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const MEALTYPES = [
  { id: 'fruehstueck', n: 'Frühstück',   icon: '🌅', s3: 0.30, s4: 0.25 },
  { id: 'mittag',      n: 'Mittagessen', icon: '🍽️', s3: 0.40, s4: 0.35 },
  { id: 'abend',       n: 'Abendessen',  icon: '🌙', s3: 0.30, s4: 0.30 },
  { id: 'snack',       n: 'Snack',       icon: '🍎', s3: 0,    s4: 0.10 },
];
const ACTIVITY = [
  [1.2,   'Überwiegend sitzend (Büro, wenig Bewegung)'],
  [1.375, 'Leicht aktiv (etwas Gehen im Alltag)'],
  [1.55,  'Mäßig aktiv (viel auf den Beinen)'],
  [1.725, 'Sehr aktiv (körperliche Arbeit)'],
];
const RATES = [[0.25, '0,25 kg/Woche – sanft'], [0.5, '0,5 kg/Woche – empfohlen'], [0.75, '0,75 kg/Woche – ambitioniert']];

/* ---------- Speicher ---------- */
const blank = () => ({ profile: null, meals: {}, workouts: {}, weights: [], bought: {}, fav: {}, ban: {}, catOrder: null, feasts: [], packs: [], myRecipes: [], hh: null, kid: {}, shopExtra: [] });
// Diese Einstellungen gelten für den ganzen Haushalt (werden geteilt); alles andere im Profil ist persönlich
const HH_KEYS = ['diet', 'meals', 'meat', 'mealprep', 'persons', 'breakfast', 'breakfastId', 'cake', 'tm6', 'quick', 'med', 'tofu', 'kids', 'shopDays'];
// Haushalts-Einstellung ändern: im eigenen Profil und im geteilten Teil
const setHH = (k, v) => { if (S.profile) S.profile[k] = v; S.hh = Object.assign(S.hh || {}, { [k]: v }); };
const pickHH = p => { const o = {}; for (const k of HH_KEYS) if (p && p[k] !== undefined) o[k] = p[k]; return o; };

/* ---------- Fotos ---------- */
const hasPhoto = id => typeof PHOTOS !== 'undefined' && !!PHOTOS[id];
const photoSrc = r => r.img || (hasPhoto(r.id) ? `images/${r.id}.jpg` : null);
const thumb = (r, cls = 'thumb') => photoSrc(r)
  ? `<img class="${cls}" src="${photoSrc(r)}" alt="">`
  : `<span class="${cls} ph">${(MEALTYPES.find(m => m.id === r.t) || {}).icon || '🍽️'}</span>`;

/* ---------- Kategorien-Reihenfolge (wie im eigenen Supermarkt) ---------- */
const DEFAULT_CAT_ORDER = ['obst', 'getreide', 'milch', 'fleisch', 'konserve', 'sonst'];
function catOrder() {
  const o = (S.catOrder || DEFAULT_CAT_ORDER).filter(k => CAT[k]);
  return o.concat(Object.keys(CAT).filter(k => !o.includes(k)));
}
let sortMode = false;
let cartOpen = null; // Bereich „Im Wagen“ auf-/zugeklappt (merkt sich die Wahl)
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('cartcard')) cartOpen = e.target.open; }, true);
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s && typeof s === 'object') { delete s.shop; return Object.assign(blank(), s); }
  } catch (e) { /* ignorieren */ }
  return blank();
}
let S = load();
if (S.profile && !S.hh) S.hh = pickHH(S.profile); // Umstellung: bisherige Einstellungen werden Haushalts-Einstellungen
const save = () => { localStorage.setItem(STORE, JSON.stringify(S)); if (window.FPSync) window.FPSync.onLocalSave(); };

/* ---------- Eigene Rezepte (z. B. Lieblingsfrühstück) ---------- */
function applyMyRecipes() {
  for (let i = RECIPES.length - 1; i >= 0; i--) if (RECIPES[i].mine) RECIPES.splice(i, 1);
  for (const r of S.myRecipes || []) if (r && r.id && Array.isArray(r.ing) && r.ing.every(([k]) => ING[k])) RECIPES.push(Object.assign({}, r, { mine: true }));
}
applyMyRecipes();

/* ---------- Haushalts-Sync (sync.js) ---------- */
let pendingJoin = (location.hash.match(/haushalt=([a-z0-9]{12,})/) || [])[1] || null;
window.FP = {
  getState: () => S,
  // Für die Portionen der anderen: nur Name und Kalorienziel werden im Haushalt geteilt (kein Gewicht)
  getMember: () => (S.profile ? { n: String(S.profile.name || '').replace(/[<>"&]/g, '').slice(0, 30), t: calc().target } : null),
  membersChanged() { // Portionen/Einkaufsliste hängen von den Kalorienzielen aller ab
    const typing = document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if (S.profile && !RUN && $('#modal').classList.contains('hidden') && !typing) render();
  },
  setState(next) {
    const hadProfile = !!S.profile, before = JSON.stringify(S);
    S = Object.assign(blank(), next);
    if (S.hh && S.profile) S.profile = Object.assign({}, S.profile, S.hh); // Haushalts-Einstellungen übernehmen, Körperdaten bleiben eigene
    if (JSON.stringify(S) === before) return;
    applyMyRecipes();
    localStorage.setItem(STORE, JSON.stringify(S));
    if (!hadProfile && S.profile) tab = 'heute';
    // Nicht mitten im Training, in einem Rezept oder beim Tippen neu zeichnen
    const typing = document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if (!RUN && $('#modal').classList.contains('hidden') && !typing) render();
    if (typeof syncPacks === 'function') syncPacks(); // neue Rezeptpakete vom Haushalt nachladen
  },
  onSyncStatus() {
    const st = window.FPSync && window.FPSync.status;
    if (pendingJoin && (st === 'ready' || st === 'live' || st === 'unconfigured')) {
      const code = pendingJoin; pendingJoin = null;
      history.replaceState(null, '', location.pathname);
      if (st === 'unconfigured') toast('Sync ist in dieser App-Version noch nicht eingerichtet.');
      else if (window.FPSync.code === code) toast('✅ Dieses Gerät ist schon im Haushalt.');
      else if (confirm('Diesem Haushalt beitreten?\n\nEssensplan, Einkaufsliste und Ernährungs-Einstellungen werden mit den anderen Geräten geteilt. Körperdaten, Gewichtsverlauf und Training bleiben persönlich auf diesem Gerät.')) {
        window.FPSync.join(code); toast('👥 Haushalt beigetreten – Daten werden geladen …');
      }
    }
    if (tab === 'profil' && !RUN && $('#modal').classList.contains('hidden')) render();
  },
};
// Eigene Geräte verbinden (Handy ↔ PC): persönliche Daten abgleichen, nicht mit dem Haushalt teilen
function myDevicesCard() {
  const F = window.FPSync; if (!F || !F.personal || F.status === 'unconfigured') return '';
  const P = F.personal;
  if (P.code) return `<div class="card"><h2>📱 Meine Geräte <span class="small muted">${P.status === 'live' ? '🟢 verbunden' : '⏳ verbinde …'}</span></h2>
    <p class="small">Körperdaten, Gewicht, Training, Supplements, Gesundheit und Zyklus sind auf all <b>deinen</b> Geräten gleich (Fotos bleiben auf dem Handy). Andere im Haushalt sehen davon nichts. Neue eigene Geräte treten automatisch auch deinem Haushalt bei.</p>
    <p class="small">Dein persönlicher Code: <b class="code">${P.code}</b> – auf deinem anderen Gerät unten bei „Meine Geräte“ eingeben.</p>
    <button class="btn danger" data-act="meLeave">Dieses Gerät trennen</button></div>`;
  return `<div class="card"><h2>📱 Meine Geräte</h2>
    <p class="small">Dein Profil, Gewicht & Co. auch am PC oder Tablet sehen? Auf dem Gerät mit deinen Daten (meist dem Handy) einen Code erzeugen und ihn auf dem anderen Gerät eingeben.</p>
    <div class="row"><button class="btn primary" data-act="meCreate">🔑 Code erzeugen</button></div>
    <form id="meForm" class="row" style="margin-top:10px"><input name="code" placeholder="Persönlichen Code eingeben" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:180px" required><button class="btn">Verbinden</button></form>
    <p class="small muted" style="margin-bottom:0">Beim Verbinden übernimmt dieses Gerät die Daten des anderen Geräts. Den Code nicht weitergeben – er gehört nur dir.</p></div>`;
}
function syncCard() {
  const F = window.FPSync, st = F ? F.status : 'loading';
  const label = { loading: '⏳ wird geladen …', unconfigured: '⚙️ noch nicht eingerichtet', ready: '⚪ nicht verbunden', connecting: '⏳ verbinde …', live: '🟢 verbunden', error: '🔴 Fehler', off: '…' }[st] || st;
  let body = '';
  if (st === 'unconfigured') body = '<p class="small muted">Für den gemeinsamen Haushalt muss einmalig ein (kostenloses) Firebase-Projekt verbunden werden.</p>';
  else if (st === 'error') body = `<p class="small">Verbindung fehlgeschlagen: ${String(F.error).replace(/</g, '&lt;')}</p><button class="btn" data-act="syncRetry">Erneut versuchen</button>`;
  else if (F && F.code && (st === 'live' || st === 'connecting')) body = `
    <p class="small">Geteilt werden <b>Essensplan, Einkaufsliste</b> (inkl. Abhaken), Ernährungs-Einstellungen, Favoriten, Genusstage und Rezeptpakete.
    <b>Persönlich</b> auf jedem Gerät bleiben Körperdaten, Gewichtsverlauf, Prognose und Training. Jeder sieht seine eigene Portion; eingekauft wird für alle zusammen.</p>
    ${S.profile && memberNames().length ? `<p class="small">👥 Im Haushalt: ${memberNames().map(m => `${m.me ? '<b>' : ''}${m.n}${m.me ? ' (du)</b>' : ''} · ${num(m.me ? calc().target : m.t)} kcal`).join(' &nbsp;|&nbsp; ')}</p>` : ''}
    ${S.profile ? '<p class="small muted">Nutzt dieses Handy eine andere Person als die, deren Körperdaten hier stehen? <button class="btn" data-act="newPerson">👤 Eigene Körperdaten neu anlegen</button></p>' : ''}
    <div class="row"><button class="btn primary" data-act="syncInvite">📤 Weiteres Gerät einladen</button><button class="btn danger" data-act="syncLeave">Haushalt verlassen</button></div>
    <p class="small">Haushalts-Code: <b class="code">${F.code}</b></p>
    <p class="small muted" style="margin-bottom:0">Der Code bzw. Einladungslink ist geheim – teile ihn nur mit Personen, die mitplanen sollen.
    <b>iPhone:</b> Erst die App über Safari → Teilen → „Zum Home-Bildschirm“ installieren, dann in der installierten App unter „Mit Code beitreten“ den Code eingeben.</p>`;
  else if (st === 'ready') body = `
    <p class="small">Teile Essensplan und Einkaufsliste mit deinem Haushalt – jeder kann Einkäufe abhaken. Körperdaten, Gewicht und Training bleiben für jede Person getrennt.</p>
    <div class="row"><button class="btn primary" data-act="syncCreate">👥 Haushalt erstellen</button></div>
    <form id="joinForm" class="row" style="margin-top:12px">
      <input type="text" name="code" placeholder="Code oder Einladungslink einfügen" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:200px" required>
      <button class="btn">Mit Code beitreten</button>
    </form>
    <p class="small muted" style="margin-bottom:0">Schon jemand im Haushalt? Dann Einladungslink öffnen oder den Code hier eingeben (auf dem iPhone am besten in der installierten App).</p>`;
  return `<div class="card"><h2>👥 Gemeinsam nutzen <span class="small muted">${label}</span></h2>${body}</div>`;
}

/* ---------- Datum ---------- */
const z = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const today = () => addDays(new Date(), 0);
const wd = d => (d.getDay() + 6) % 7; // 0 = Montag
const weekKey = d => iso(addDays(d, -wd(d)));
const todayIdx = () => wd(new Date());
const dm = d => `${z(d.getDate())}.${z(d.getMonth() + 1)}.`;
const dayLabel = d => `${DAYS[wd(d)]} ${dm(d)}`;
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dn = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dn);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y) / 864e5 + 1) / 7);
}
const num = (x, dg = 0) => Number(x).toLocaleString('de-DE', { minimumFractionDigits: dg, maximumFractionDigits: dg });

/* ---------- UI-Zustand ---------- */
let tab = S.profile ? 'heute' : 'profil';
let week = weekKey(new Date());
let period = null; // Startdatum des angezeigten Einkaufszeitraums
const $ = s => document.querySelector(s);

/* ---------- Berechnungen ---------- */
function currentWeight() {
  if (S.weights.length) return [...S.weights].sort((a, b) => a.d.localeCompare(b.d)).at(-1).w;
  return S.profile.weight;
}
const calc = () => calcFor(currentWeight());
function calcFor(w) {
  const p = S.profile;
  const bmr = 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161); // Mifflin-St Jeor
  const tdee = bmr * p.activity;
  const deficit = Math.min(p.rate * 7700 / 7, tdee * 0.25);
  const floor = p.sex === 'm' ? 1500 : 1200;
  const target = Math.max(Math.round((tdee - deficit) / 10) * 10, floor);
  const protein = Math.round(1.6 * p.goal); // ~1,6 g pro kg Zielgewicht schützt die Muskulatur
  const fat = Math.round(target * 0.3 / 9);
  const carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4));
  const bmi = w / (p.height / 100) ** 2;
  const realDeficit = tdee - target;
  return { w, bmr, tdee, target, protein, fat, carbs, bmi, realDeficit };
}
// Prognose: Woche für Woche neu gerechnet (mit sinkendem Gewicht sinkt auch der Bedarf).
// „Realistisch“ rechnet 30 % Puffer ein: Stoffwechselanpassung, Wasser-Schwankungen, Feiertage, Alltag.
function forecast() {
  const goal = S.profile.goal;
  let w = currentWeight(), weeks = 0;
  if (w <= goal) return null;
  while (w > goal && weeks < 520) {
    const d = calcFor(w).realDeficit;
    if (d < 50) return null;
    w -= d * 7 / 7700; weeks++;
  }
  return { best: weeks, real: Math.round(weeks * 1.3) };
}
function bmiLabel(b) {
  if (b < 18.5) return 'Untergewicht';
  if (b < 25) return 'Normalgewicht';
  if (b < 30) return 'Übergewicht';
  if (b < 35) return 'Adipositas Grad I';
  if (b < 40) return 'Adipositas Grad II';
  return 'Adipositas Grad III';
}

const R = id => RECIPES.find(r => r.id === id) || RECIPES[0];
function nut(r, f = 1) {
  const o = { k: 0, p: 0, c: 0, f: 0 };
  for (const [key, g] of r.ing) {
    const i = ING[key], m = g * f / 100;
    o.k += i.k * m; o.p += i.p * m; o.c += i.c * m; o.f += i.f * m;
  }
  return o;
}
// Erweiterte Werte einer Portion: Ballaststoffe, Gemüse & Obst, Lebensmittelgruppen
function mealStats(r, f) {
  const o = Object.assign(nut(r, f), { b: 0, vf: 0, fleisch: 0, fisch: 0, huelsen: 0 });
  for (const [k, g] of r.ing) {
    const m = g * f;
    o.b += (FIBER[k] || 0) * m / 100;
    if (VEGFRUIT.includes(k)) o.vf += m;
    if (GROUP[k] === 'fleisch') o.fleisch += m;
  }
  if (r.ing.some(([k]) => GROUP[k] === 'fisch')) o.fisch = 1;
  if (r.ing.some(([k]) => GROUP[k] === 'huelsen')) o.huelsen = 1;
  return o;
}
const groupIcons = r => [r.ing.some(([k]) => GROUP[k] === 'fleisch') ? '🥩' : '', r.ing.some(([k]) => GROUP[k] === 'fisch') ? '🐟' : '', r.ing.some(([k]) => GROUP[k] === 'huelsen') ? '🫘' : ''].join('');

const activeTypes = () => MEALTYPES.filter(m => S.profile.meals == 4 || m.id !== 'snack');

/* ---------- Genusstage (Feiertage, Geburtstage, Feiern) ---------- */
const HOLIDAYS = [['12-24', 'Heiligabend', 'abend'], ['12-25', '1. Weihnachtstag', 'tag'], ['12-26', '2. Weihnachtstag', 'tag'], ['12-31', 'Silvester', 'abend'], ['01-01', 'Neujahr', 'tag']];
function feastOf(d) {
  const s = iso(d);
  return (S.feasts || []).find(f => f.yearly ? f.d.slice(5) === s.slice(5) : f.d === s) || null;
}
// Welche Mahlzeiten an diesem Tag geplant werden (Genusstag: keine bzw. ohne Abendessen)
function slotsFor(d) {
  const f = feastOf(d);
  // Kuchentag: Der Kuchen kommt als Snack dazu (auch wenn sonst kein Snack geplant ist)
  const wkPlan = S.meals[weekKey(d)], day = wkPlan && wkPlan.days[wd(d)];
  const types = day && day.cake ? MEALTYPES : activeTypes();
  return types.filter(mt => !f || (f.mode === 'abend' && mt.id !== 'abend'));
}
const CAKE_EVERY = { nie: 0, zwei: 2, woche: 1 };
const isCakeWeek = wk => { const n = CAKE_EVERY[S.profile.cake || 'zwei']; return n > 0 && weekIndex(wk) % n === 0; };
function nextOccurrence(f) {
  if (!f.yearly) return f.d;
  const t = iso(today()), y = today().getFullYear();
  const cand = `${y}${f.d.slice(4)}`;
  return cand >= t ? cand : `${y + 1}${f.d.slice(4)}`;
}
function factorFor(r, type, target = calc().target) {
  if (r.cake) return 1; // Kuchen: immer 1 Stück
  const mt = MEALTYPES.find(m => m.id === type);
  if (!mt) return 1; // Genuss, Beilage, Drink: Portion wie im Rezept
  const share = S.profile.meals == 4 ? mt.s4 : mt.s3;
  const raw = target * share / nut(r).k;
  return Math.min(1.8, Math.max(0.6, Math.round(raw * 10) / 10));
}
// Abgewählte Mahlzeiten (z. B. auswärts essen): nicht einkaufen, nicht mitrechnen
function isSkipped(date, type) {
  const wkPlan = S.meals[weekKey(date)], day = wkPlan && wkPlan.days[wd(date)];
  return !!(day && day.skip && day.skip[type]);
}
const plannedSlots = date => slotsFor(date).filter(mt => !isSkipped(date, mt.id));
// Schnell & einfach: ohne Kochen, oder max. 15 Min. und max. 4 Zutaten
// Mediterran: typische Namen oder mehrere typische Zutaten (Olivenöl/Oliven, Tomate, Zucchini, Aubergine, Feta, Hülsenfrüchte, Fisch …)
const MED_ING = ['oliven', 'feta', 'tomate', 'zucchini', 'aubergine', 'paprika', 'mozzarella', 'parmesan', 'rucola', 'kichererbsen', 'weissebohnen', 'linsen',
  'artischocke', 'kapern', 'pesto', 'lachs', 'seelachs', 'thunfisch', 'garnelen', 'griechjog', 'spinat', 'fenchel', 'couscous', 'vknudeln', 'nudeln'];
const MED_RX = /mediterr|griech|ital|toskan|provenz|spani|paella|tapas|pasta|risotto|caprese|bruschetta|antipast|ratatouille|minestrone|shakshuka|hummus|falafel|couscous|tzatziki|zaziki|feta|oliven|gyros|souvlaki|bifteki|frittata|pesto|parmigiana|gazpacho|bulgur|tabouleh/i;
const isMed = r => !r.cake && (MED_RX.test(r.n) || r.ing.filter(([k]) => MED_ING.includes(k)).length >= 3);
const isQuick = r => !r.cake && (r.nocook || (r.min <= 20 && r.ing.length <= 5));
function dayNutrition(date, target) {
  const day = mealDay(date), o = { k: 0, p: 0, c: 0, f: 0, b: 0, vf: 0, fleisch: 0, fisch: 0, huelsen: 0 };
  for (const mt of plannedSlots(date)) {
    const r = R(day[mt.id]), s = mealStats(r, factorFor(r, mt.id, target));
    for (const k in o) o[k] += s[k];
  }
  return o;
}
// Wochenbilanz nach DGE-Empfehlungen (Durchschnitte nur über voll geplante Tage)
const MEAT_MAX = { dge: 300, mittel: 600, frei: Infinity };
const meatMax = () => MEAT_MAX[(S.profile && S.profile.meat) || 'dge'];
const FISH_TARGET = 2, LEG_TARGET = 3, FIBER_TARGET = 30, VF_TARGET = 650;
function weekBalance(wk) {
  const t = calc().target, o = { fleisch: 0, fisch: 0, huelsen: 0, k: 0, p: 0, b: 0, vf: 0, full: 0 };
  for (let i = 0; i < 7; i++) {
    const d = addDays(parse(wk), i), n = dayNutrition(d, t);
    o.fleisch += n.fleisch; o.fisch += n.fisch; o.huelsen += n.huelsen;
    if (!feastOf(d)) { o.full++; o.k += n.k; o.p += n.p; o.b += n.b; o.vf += n.vf; }
  }
  for (const k of ['k', 'p', 'b', 'vf']) o[k] = o.full ? o[k] / o.full : 0;
  return o;
}

/* ---------- Ernährungsplan ---------- */
// Rezepte, die zur Ernährungsweise passen und nicht ausgeschlossen sind
function pool(type) {
  const all = RECIPES.filter(r => r.t === type && !r.cake && (S.profile.diet !== 'veg' || r.veg));
  const ok = all.filter(r => !S.ban[r.id] && (S.profile.tofu || !hasTofu(r)));
  return ok.length ? ok : all;
}
// Kinderfreundlich: bekannte Kinder-Lieblinge bzw. überwiegend „milde“ Zutaten, nichts Scharfes/Exotisches.
// Automatische Einschätzung, im Rezept per Knopf korrigierbar (S.kid, im Haushalt geteilt).
const KID_POS = /nudel|pasta|spaghetti|makkaroni|lasagne|bolognese|pizza|pfannkuchen|pancake|crêpe|waffel|kaiserschmarrn|milchreis|griesbrei|grießbrei|frikadell|bulette|burger|nugget|schnitzel|fischstäbchen|kartoffelpüree|püree|pommes|wrap|quesadilla|toast|sandwich|omelett|rührei|hähnchen|hühnchen|chicken|käse|mac|gnocchi|risotto|reispfanne|muffin|porridge|müsli|kuchen|smoothie|shake|tomatensoße|tomatensauce|suppe/i;
const KID_NEG = /indisch|tandoori|thai|asiat|masala|tikka|\bdal\b|shakshuka|fenchel|pilz|spargel|aubergine|chili|scharf|jalape|curry|kimchi|sriracha|harissa|wasabi|sushi|tatar|carpaccio|leber|niere|innerei|muschel|tintenfisch|kalmar|oktopus|garnele|shrimp|sardelle|kapern|oliven|rucola|sauerkraut|rote bete|rotebete|meerrettich|ingwer|espresso|kaffee|rum|wein|bier|likör|gin|tonic|salat mit|bitter|blauschimmel|gorgonzola|ziegenkäse|lamm/i;
const KID_ING_NEG = ['fenchel', 'aubergine', 'artischocke', 'radieschen', 'currypaste', 'peperoni', 'kapern', 'oliven', 'garnelen', 'hering', 'raeucherlachs', 'rucola', 'sauerkraut', 'rotebete', 'kaffee', 'lamm', 'weichkaese'];
const KID_ING_OK = ['nudeln', 'vknudeln', 'lasagne', 'kartoffel', 'suesskart', 'reis', 'vkreis', 'haehnchen', 'pute', 'putefilet', 'rinderhack', 'ei', 'kaese', 'gouda', 'mozzarella', 'parmesan', 'milch', 'griechjog', 'magerquark', 'skyr', 'joghurt01', 'passiert', 'tomate', 'tomatenmark', 'mais', 'erbsen', 'karotte', 'gurke', 'paprika', 'brokkoli', 'zucchini', 'banane', 'apfel', 'beeren', 'erdbeeren', 'hafer', 'vkbrot', 'weissbrot', 'wrap', 'mehl', 'vkmehl', 'butter', 'oel', 'zwiebel', 'bruehe', 'honig', 'zucker', 'kochschinken', 'schmand', 'sahne', 'frischk', 'huettenk', 'lachs', 'seelachs', 'thunfisch', 'mango', 'trauben', 'birne', 'nuesse', 'mandeln', 'kakao', 'schokolade', 'champignon', 'spinat', 'linsen', 'kichererbsen', 'kidney'];
function isKid(r) {
  if (S.kid && r.id in S.kid) return !!S.kid[r.id];
  if (r.cake) return true;
  if (KID_NEG.test(r.n) || r.ing.some(([k]) => KID_ING_NEG.includes(k))) return false;
  if (r.ing.length > 10) return false;
  const ok = r.ing.filter(([k]) => KID_ING_OK.includes(k)).length;
  return KID_POS.test(r.n) ? ok >= r.ing.length * 0.6 : ok === r.ing.length && r.ing.length <= 6;
}
// Tofu-Gerichte nur auf Wunsch (Schalter im Profil)
const hasTofu = r => r.ing.some(([k]) => /tofu/.test(k)) || /tofu/i.test(r.n);
// Gewichtete Zufallsauswahl, die die Wochenregeln einhält:
// Fleisch-Budget nicht überschreiten, 1–2× Fisch und ≥ 3× Hülsenfrüchte bevorzugen, Favoriten öfter.
function pickBalanced(type, avoid, st, target, mult = 1) {
  const p = pool(type), max = meatMax();
  let c = p.filter(r => !avoid.includes(r.id));
  if (!c.length) c = p;
  // Fleisch-Budget strikt: Gerichte, die es sprengen würden, fallen raus (sofern es Alternativen gibt)
  const fits = r => st.fleisch + mealStats(r, factorFor(r, type, target)).fleisch * mult <= max;
  if (c.some(fits)) c = c.filter(fits);
  else if (p.some(fits)) c = p.filter(fits);
  const w = c.map(r => {
    const s = mealStats(r, factorFor(r, type, target));
    let x = S.fav[r.id] ? 8 : 1; // Favoriten deutlich bevorzugen (bei > 400 Rezepten sonst kaum spürbar)
    if (s.fisch) x *= st.fisch < 1 ? 4 : st.fisch < FISH_TARGET ? 2 : S.fav[r.id] ? 0.6 : 0.1; // Fisch-Favoriten dürfen auch mal öfter
    if (s.huelsen && st.huelsen < LEG_TARGET) x *= 2.5;
    if (isTM(r) && (st.tm || 0) < TM_MIN) x *= 4; // Thermomix-Rezepte bevorzugen, bis 4 erreicht sind
    if (S.profile.quick && isQuick(r)) x *= 2;     // Schnell & einfach bevorzugen (1 pro Tag wird zusätzlich garantiert)
    if (S.profile.med && isMed(r)) x *= 3;         // Mediterrane Küche bevorzugen
    if (S.profile.kids && isKid(r)) x *= 2.5;      // Kinderfreundliche Gerichte bevorzugen
    if (r.healthy) x *= 2;                       // besonders gesunde Rezepte (Programm 21, Frisch und Gut) bevorzugen
    // Eiweißreiche Gerichte bevorzugen (Anteil der Kalorien aus Eiweiß; Ziel ≈ 30 %)
    const share = s.k ? s.p * 4 / s.k : 0;
    x *= Math.min(4, Math.max(0.2, (share / 0.2) ** 2));
    return x;
  });
  let rnd = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < c.length; i++) { rnd -= w[i]; if (rnd <= 0) return c[i].id; }
  return c[c.length - 1].id;
}
const TM_MIN = 4;
const isTM = r => !!(S.profile && S.profile.tm6 && TM_STEPS[r.id]);
// Frühstück „meist gleich“: Mo–Fr das Lieblingsfrühstück, am Wochenende Abwechslung
function fixedBreakfast() {
  if (!S.profile || S.profile.breakfast !== 'gleich') return null;
  const p = pool('fruehstueck');
  return (p.find(r => r.id === S.profile.breakfastId) || p.find(r => r.id === 'f8') || p[0]).id;
}
function genMeals(wk) {
  const days = [], st = { fleisch: 0, fisch: 0, huelsen: 0, tm: 0 }, target = calc().target, fixed = fixedBreakfast();
  const count = (id, type, mult) => {
    const s = mealStats(R(id), factorFor(R(id), type, target));
    st.fleisch += s.fleisch * mult; st.fisch += s.fisch * mult; st.huelsen += s.huelsen * mult;
    if (isTM(R(id))) st.tm++;
  };
  for (let i = 0; i < 7; i++) {
    const date = addDays(parse(wk), i), planned = slotsFor(date).map(m => m.id);
    const d = { eaten: {} };
    for (const mt of MEALTYPES) {
      const prepPair = S.profile.mealprep && mt.id === 'mittag';
      const isCopy = prepPair && i % 2 === 1, mult = prepPair && !isCopy && i < 6 ? 2 : 1;
      let id;
      if (isCopy) id = days[i - 1].mittag;
      else if (fixed && mt.id === 'fruehstueck' && i < 5) id = fixed;
      else id = pickBalanced(mt.id, days.slice(-3).map(x => x[mt.id]).concat(fixed && mt.id === 'fruehstueck' ? [fixed] : []), st, target, mult);
      d[mt.id] = id;
      // Meal-Prep: Die Portion für den Folgetag wird gleich mitgezählt
      if (!isCopy && planned.includes(mt.id)) count(id, mt.id, mult);
    }
    days.push(d);
  }
  // Thermomix: Falls noch keine 4 TM-Gerichte drin sind, Mittag-/Abendessen gezielt ersetzen
  if (S.profile.tm6) {
    const tmIds = type => pool(type).filter(isTM);
    for (let i = 0; i < 7 && st.tm < TM_MIN; i++) {
      if (S.profile.mealprep && i % 2 === 1) continue; // Kopien werden mit dem Vortag getauscht
      for (const type of ['abend', 'mittag']) {
        if (st.tm >= TM_MIN) break;
        const date = addDays(parse(wk), i);
        if (!slotsFor(date).some(m => m.id === type) || isTM(R(days[i][type]))) continue;
        // Mit „Schnell & einfach“: schnelle Gerichte behalten und nicht beide Hauptmahlzeiten zu TM-Gerichten machen
        if (S.profile.quick && (isQuick(R(days[i][type])) || isTM(R(days[i][type === 'abend' ? 'mittag' : 'abend'])))) continue;
        const cur = R(days[i][type]), curMeat = mealStats(cur, factorFor(cur, type, target)).fleisch;
        const opts = tmIds(type).filter(r => st.fleisch - curMeat + mealStats(r, factorFor(r, type, target)).fleisch <= meatMax());
        if (!opts.length) continue;
        const pick = opts[Math.floor(Math.random() * opts.length)];
        st.fleisch += mealStats(pick, factorFor(pick, type, target)).fleisch - curMeat;
        days[i][type] = pick.id;
        if (type === 'mittag' && S.profile.mealprep && i < 6) days[i + 1].mittag = pick.id;
        st.tm += type === 'mittag' && S.profile.mealprep && i < 6 ? 2 : 1;
      }
    }
  }
  // Schnell & einfach: neben Frühstück (und Snack) pro Tag mindestens 1 Hauptmahlzeit schnell oder ohne Kochen.
  // Reste vom Meal-Prep-Vortag zählen auch (nur aufwärmen).
  if (S.profile.quick) {
    for (let i = 0; i < 7; i++) {
      const date = addDays(parse(wk), i), planned = slotsFor(date).map(m => m.id).filter(t => t === 'mittag' || t === 'abend');
      if (!planned.length) continue;
      const leftover = S.profile.mealprep && i % 2 === 1 && planned.includes('mittag');
      if (leftover || planned.some(t => isQuick(R(days[i][t])))) continue;
      for (const type of ['abend', 'mittag']) {
        if (!planned.includes(type)) continue;
        if (type === 'mittag' && S.profile.mealprep && i % 2 === 1) continue;
        const cur = R(days[i][type]);
        if (isTM(cur) && st.tm <= TM_MIN) continue; // Thermomix-Ziel nicht unterschreiten
        const m = type === 'mittag' && S.profile.mealprep && i < 6 ? 2 : 1;
        const curMeat = mealStats(cur, factorFor(cur, type, target)).fleisch * m;
        const near = days.slice(Math.max(0, i - 2), i + 3).map(d => d[type]);
        const c = pool(type).filter(r => isQuick(r) && !near.includes(r.id) &&
          st.fleisch - curMeat + mealStats(r, factorFor(r, type, target)).fleisch * m <= meatMax());
        if (!c.length) continue;
        const w = c.map(r => { const s = mealStats(r, factorFor(r, type, target)), share = s.k ? s.p * 4 / s.k : 0;
          return (S.fav[r.id] ? 3 : 1) * (r.healthy ? 2 : 1) * Math.min(4, Math.max(0.2, (share / 0.2) ** 2)); });
        let rnd = Math.random() * w.reduce((a, b) => a + b, 0), pick = c[c.length - 1];
        for (let j = 0; j < c.length; j++) { rnd -= w[j]; if (rnd <= 0) { pick = c[j]; break; } }
        st.fleisch += mealStats(pick, factorFor(pick, type, target)).fleisch * m - curMeat;
        if (isTM(cur)) st.tm -= m;
        days[i][type] = pick.id;
        if (m === 2) days[i + 1].mittag = pick.id;
        break;
      }
    }
  }
  // Kuchentag am Sonntag (alle 1 oder 2 Wochen): abwechselnd einer der gesunden Kuchen
  if (isCakeWeek(wk) && !feastOf(addDays(parse(wk), 6))) {
    // Weihnachtsgebäck nur vom 15.11. bis 6.1.
    const md = iso(addDays(parse(wk), 6)).slice(5), xmasTime = md >= '11-15' || md <= '01-06';
    const cakes = RECIPES.filter(r => r.cake && !S.ban[r.id] && (!r.xmas || xmasTime) && (S.profile.diet !== 'veg' || r.veg));
    if (cakes.length) {
      const k = cakes[Math.floor(weekIndex(wk) / Math.max(1, CAKE_EVERY[S.profile.cake || 'zwei'])) % cakes.length];
      days[6].snack = k.id; days[6].cake = true;
    }
  }
  S.meals[wk] = { days };
  save();
}
function ensureMeals(wk) { if (!S.meals[wk]) genMeals(wk); return S.meals[wk]; }
const mealDay = d => ensureMeals(weekKey(d)).days[wd(d)];

// Nächstes Rezept beim Durchwechseln: der Reihe nach, bevorzugt eines, das diese Woche noch nicht dran war
// Mit Datum wird zusätzlich das Fleisch-Budget der Woche beachtet.
function nextRecipe(type, current, weekDays, date) {
  const p = pool(type);
  if (p.length < 2) return current;
  const used = new Set(weekDays.map(d => d[type]));
  const start = p.findIndex(r => r.id === current);
  const order = p.slice(start + 1).concat(p.slice(0, start + 1)).filter(r => r.id !== current);
  let fits = () => true;
  if (date && meatMax() !== Infinity && slotsFor(date).some(m => m.id === type)) {
    const t = calc().target, cur = R(current);
    const rest = weekBalance(weekKey(date)).fleisch - mealStats(cur, factorFor(cur, type, t)).fleisch;
    fits = r => rest + mealStats(r, factorFor(r, type, t)).fleisch <= meatMax();
  }
  return (order.find(r => !used.has(r.id) && fits(r)) || order.find(fits) || order.find(r => !used.has(r.id)) || order[0]).id;
}
// Setzt ein Rezept für einen Tag (bei Meal-Prep auch für den Partnertag) und meldet Nachkäufe
function setMeal(date, type, id) {
  const wk = weekKey(date), days = ensureMeals(wk).days, i = wd(date);
  const targets = [i];
  if (S.profile.mealprep && type === 'mittag') {
    const partner = i % 2 === 0 ? i + 1 : i - 1;
    if (partner >= 0 && partner < 7 && days[partner].mittag === days[i].mittag) targets.push(partner);
  }
  for (const t of targets) { days[t][type] = id; if (days[t].eaten) delete days[t].eaten[type]; }
  save();
  notifyShortfall(iso(periodStart(date)));
}

/* ---------- Einkauf ---------- */
function shopDays() {
  const s = (S.profile.shopDays || [5]).map(Number);
  return s.length ? s : [5];
}
const isShopDay = d => shopDays().includes(wd(d));
function periodStart(d) { for (let i = 0; i < 7; i++) { const x = addDays(d, -i); if (isShopDay(x)) return x; } return d; }
function periodEnd(start) { for (let i = 1; i <= 7; i++) { const x = addDays(start, i); if (isShopDay(x)) return addDays(x, -1); } return addDays(start, 6); }
// Der nächste anstehende Einkauf (heute, falls heute Einkaufstag ist)
function upcomingPeriod() { for (let i = 0; i < 7; i++) { const x = addDays(today(), i); if (isShopDay(x)) return iso(x); } return iso(today()); }
const runningPeriod = () => iso(periodStart(today()));

// Benötigte Mengen (gerundet) für einen Einkaufszeitraum
function needs(startIso) {
  const s = parse(startIso), e = periodEnd(s), sum = {}, cakeSum = {};
  for (let d = s; d <= e; d = addDays(d, 1)) {
    const day = mealDay(d);
    for (const mt of plannedSlots(d)) {
      const r = R(day[mt.id]);
      if (r.cake) { for (const [k, g] of r.ing) cakeSum[k] = (cakeSum[k] || 0) + g * r.batch; continue; } // ein Kuchen reicht für alle
      const f = totalFactor(r, mt.id); // Portionen aller Personen im Haushalt, jeweils passend zum eigenen Ziel
      for (const [k, g] of r.ing) sum[k] = (sum[k] || 0) + g * f;
    }
  }
  for (const k of new Set([...Object.keys(sum), ...Object.keys(cakeSum)])) sum[k] = Math.ceil(((sum[k] || 0) + (cakeSum[k] || 0)) / 10) * 10;
  return sum;
}
// Status je Artikel: offen, gekauft, nachkaufen
function shopStatus(startIso) {
  const need = needs(startIso), bought = S.bought[startIso] || {};
  const items = Object.keys(need).map(k => {
    const b = bought[k] || 0, missing = Math.max(0, need[k] - b);
    return { k, need: need[k], bought: b, missing, state: b === 0 ? 'open' : missing > 0 ? 'more' : 'done' };
  });
  const leftovers = Object.keys(bought).filter(k => bought[k] > 0 && !need[k]);
  return { items, leftovers, started: Object.values(bought).some(v => v > 0) };
}
function notifyShortfall(startIso) {
  if (!S.bought[startIso] || !Object.values(S.bought[startIso]).some(v => v > 0)) return;
  const more = shopStatus(startIso).items.filter(i => i.state === 'more' || (i.state === 'open'));
  if (more.length) toast(`🛒 Einkaufsliste angepasst: ${more.length} Artikel ${more.length === 1 ? 'fehlt' : 'fehlen'} noch (${more.slice(0, 3).map(i => ING[i.k].n).join(', ')}${more.length > 3 ? ' …' : ''})`);
  else toast('🛒 Alles Nötige ist schon eingekauft.');
}
function fmtAmount(k, g) {
  const i = ING[k];
  return g >= 1000 ? `${num(g / 1000, 1)} ${i.u === 'ml' ? 'l' : 'kg'}` : `${g} ${i.u || 'g'}`;
}
const fmtPieces = (k, g) => ING[k].pc ? `≈ ${num(Math.ceil(g / ING[k].pc * 2) / 2, 1).replace(',0', '')} ${ING[k].pcn}` : '';

/* ---------- Trainingsplan ---------- */
function weekIndex(wk) {
  const s = weekKey(parse(S.profile.start));
  return Math.max(0, Math.round((parse(wk) - parse(s)) / (7 * 864e5)));
}
function minutesFor(type, wk) {
  if (type === 'ruhe') return 0;
  const lv = S.profile.level === 'fort' ? 1 : 0;
  const base = WORKOUTS[type].min[lv];
  if (type === 'kraft' || type === 'mobil' || WORKOUTS[type].sport) return base;
  if (type === 'hiit' || type === 'pilates') return Math.min(base + 5 * Math.floor(weekIndex(wk) / 4), base + 10); // langsam steigern, max. +10 Min.
  const cap = lv ? 75 : 60; // Ausdauer: alle 2 Wochen +5 Minuten
  return Math.min(base + 5 * Math.floor(weekIndex(wk) / 2), Math.max(cap, base));
}
const kraftSets = wk => (S.profile.level === 'fort' || weekIndex(wk) >= 4) ? 3 : 2;
// Feste Sporttermine der Woche (Volleyball in der Halle bzw. Beach – auf Wunsch saisonal: Beach Mai–Sep, Halle Okt–Apr)
function sportDays(wk) {
  const p = S.profile, m = addDays(parse(wk), 3).getMonth(), summer = m >= 4 && m <= 8, out = {};
  const auto = p.season !== false;
  for (const d of (p.vbDays || [])) if (!auto || !summer) out[d] = 'volleyball';
  for (const d of (p.beachDays || [])) if (!auto || summer) out[d] = 'beach';
  return out;
}
function genWorkouts(wk) {
  const sp = sportDays(wk);
  const sel = S.profile.trainDays.map(Number).filter(d => !(d in sp)).sort((a, b) => a - b);
  const n = sel.length, sc = n >= 5 ? 3 : n >= 2 ? 2 : n === 1 && Object.keys(sp).length ? 1 : 0;
  const kraftDays = new Set();
  for (let k = 0; k < sc; k++) kraftDays.add(sel[Math.ceil(k * n / sc)]);
  const pref = S.profile.cardio || 'gehen';
  const extra = [S.profile.hiit && 'hiit', S.profile.pilates && 'pilates'].filter(Boolean); // je 1× pro Woche statt einer Ausdauereinheit
  let ci = 0;
  const arr = [];
  for (let i = 0; i < 7; i++) {
    let type = 'ruhe';
    if (sp[i]) type = sp[i];
    else if (sel.includes(i)) {
      if (kraftDays.has(i)) type = 'kraft';
      else if (extra.length) type = extra.shift();
      else { type = (S.profile.level === 'fort' && ci % 2 === 1) ? 'intervall' : pref; ci++; }
    }
    arr.push({ type, min: minutesFor(type, wk), done: false });
  }
  S.workouts[wk] = arr;
  save();
}
function ensureWo(wk) { if (!S.workouts[wk]) genWorkouts(wk); return S.workouts[wk]; }
const woKcal = (wo, w) => Math.round(WORKOUTS[wo.type].met * w * wo.min / 60);

/* ---------- Bausteine ---------- */
function weekNav() {
  const m = parse(week), s = addDays(m, 6);
  return `<div class="weeknav">
    <button class="btn" data-act="wprev" aria-label="Vorherige Woche">‹</button>
    <strong>KW ${isoWeek(m)} · ${dm(m)} – ${dm(s)}</strong>
    <button class="btn" data-act="wnext" aria-label="Nächste Woche">›</button>
    ${week !== weekKey(new Date()) ? '<button class="btn" data-act="wtoday">Aktuelle Woche</button>' : ''}
  </div>`;
}
const bar = (val, max) => `<div class="bar ${val > max * 1.05 ? 'over' : ''}"><div style="width:${Math.min(100, max ? val / max * 100 : 0)}%"></div></div>`;
const stat = (v, l) => `<div class="stat"><div class="v">${v}</div><div class="l">${l}</div></div>`;
function goalDate(weeks) {
  if (!weeks) return '–';
  const d = addDays(new Date(), Math.round(weeks * 7));
  return d.toLocaleDateString('de-DE', { month: 'short', year: 'numeric' });
}
function goalRange() {
  const f = forecast();
  if (!f) return '–';
  const a = goalDate(f.best), b = goalDate(f.real);
  return a === b ? a : `${a} – ${b}`;
}

// Kalorienziele aller Esser: Haushaltsmitglieder mit eigener App (geteilt über den Sync) + dieses Gerät.
// Personen ohne App (z. B. Kinder) werden mit dem Durchschnitt gerechnet.
function eaterTargets() {
  const F = window.FPSync, own = calc().target, ts = [];
  const mem = F && F.members ? F.members : {};
  for (const id in mem) if (id !== (F && F.memberId)) ts.push(Number(mem[id].t) || own);
  ts.push(own);
  return ts.sort((a, b) => a - b);
}
const persons = () => Math.max(1, Number(S.profile && S.profile.persons) || 1, S.profile ? eaterTargets().length : 1);
// Summe der Portionen aller Personen für ein Gericht (für Einkauf und Mengen im Rezept)
function totalFactor(r, type) {
  if (r.cake) return 1;
  const ts = eaterTargets(), fs = ts.map(t => factorFor(r, type, t)), sum = fs.reduce((a, b) => a + b, 0);
  return sum + (persons() - ts.length) * (sum / ts.length);
}
function memberNames() {
  const F = window.FPSync, mem = F && F.members ? F.members : {};
  return Object.entries(mem).map(([id, m]) => ({ me: id === F.memberId, n: m.n || (id === F.memberId ? 'Ich' : 'Mitglied'), t: m.t }));
}
// Meal-Prep: an geraden Tagen (Mo, Mi, Fr, So) doppelt kochen, am Folgetag Reste essen
function prepInfo(date, type) {
  if (!S.profile.mealprep || type !== 'mittag') return null;
  const i = wd(date);
  // Wird der Koch- bzw. Resttag ausgelassen (auswärts), kocht man nur einfach
  if (i % 2 === 1) return isSkipped(addDays(date, -1), 'mittag') ? null : 'leftover';
  return i < 6 && !isSkipped(addDays(date, 1), 'mittag') ? 'cook2' : null;
}
// Kurzes Schild für die Herkunft eines Paket-Rezepts
function srcLabel(r) {
  const s = r.src || r.packName || '';
  if (/doc felix/i.test(s)) return '🩺 Doc Felix';
  if (/programm 21/i.test(s)) return '💪 Programm 21';
  if (/frisch und gut/i.test(s)) return '🥬 Frisch und Gut';
  if (/oetker/i.test(s)) return '🧁 Dr. Oetker';
  if (/weber/i.test(s)) return '🔥 Weber Grillbibel';
  if (/ooni|dolce mare/i.test(s)) return '🍕 Pizza-Bibel';
  if (/hellofresh/i.test(s)) return '🥡 HelloFresh';
  if (/eigenes rezept|ramona|usa kulinarisch/i.test(s)) return '🏠 Familienrezept';
  return '📚 ' + (r.packName || 'Rezeptsammlung');
}
function tags(r, date, type) {
  const t = [];
  if (S.profile && S.profile.med && isMed(r)) t.push('<span class="tag healthy">🫒 mediterran</span>');
  if (S.profile && S.profile.kids && isKid(r)) t.push('<span class="tag kid">🧒 kinderfreundlich</span>');
  if (r.mine) t.push('<span class="tag df">🏠 Eigenes Rezept</span>');
  if (r.pack) t.push(`<span class="tag df">${srcLabel(r)}</span>`);
  if (r.healthy && r.pack) t.push('<span class="tag healthy">💚 besonders gesund</span>');
  if (isTM(r)) t.push('<span class="tag tm">TM</span>');
  if (r.t !== 'snack' && r.nocook) t.push('<span class="tag quick">🥗 ohne Kochen</span>');
  else if (r.t !== 'snack' && isQuick(r)) t.push('<span class="tag quick">⚡ schnell & einfach</span>');
  const p = date ? prepInfo(date, type) : null;
  if (p === 'cook2') t.push('<span class="tag prep">🥡 doppelt kochen – für morgen mit</span>');
  if (p === 'leftover') t.push('<span class="tag prep">🥡 vom Vortag – nur aufwärmen</span>');
  return t.length ? `<div class="tags">${t.join('')}</div>` : '';
}
function mealRow(date, mt, target, withCheck) {
  const day = mealDay(date), r = R(day[mt.id]), f = factorFor(r, mt.id, target), n = nut(r, f);
  const eaten = day.eaten && day.eaten[mt.id], ds = iso(date);
  if (isSkipped(date, mt.id)) return `<div class="meal skipped">
    <div class="ic">${thumb(r)}</div>
    <div class="body"><div class="name">${r.n}</div>
      <div class="meta">${mt.n} · 🍴 auswärts / entfällt – nicht auf der Einkaufsliste</div></div>
    <button class="btn icon no-print" title="Wieder einplanen" aria-label="Wieder einplanen" data-act="skip" data-date="${ds}" data-t="${mt.id}">↩️</button>
  </div>`;
  return `<div class="meal ${withCheck && eaten ? 'done' : ''}">
    ${withCheck ? `<input type="checkbox" class="check" data-act="eat" data-date="${ds}" data-t="${mt.id}" ${eaten ? 'checked' : ''} aria-label="gegessen">` : ''}
    <div class="ic" data-act="recipe" data-date="${ds}" data-t="${mt.id}">${thumb(r)}</div>
    <div class="body" data-act="recipe" data-date="${ds}" data-t="${mt.id}">
      <div class="name">${S.fav[r.id] ? '⭐ ' : ''}${r.n}</div>
      <div class="meta">${mt.n} · ${num(n.k)} kcal · ${num(n.p)} g Eiweiß${f !== 1 ? ` · Portion ×${num(f, 1)}` : ''} ${groupIcons(r)}${r.veg ? '🌱' : ''}</div>
      ${tags(r, date, mt.id)}
    </div>
    <div class="mbtns no-print">
      <button class="btn icon" title="Nächstes Gericht" aria-label="Gericht wechseln" data-act="swap" data-date="${ds}" data-t="${mt.id}">🔄</button>
      <button class="btn icon skipbtn" title="Auswärts / entfällt" aria-label="Mahlzeit abwählen" data-act="skip" data-date="${ds}" data-t="${mt.id}">🍴</button>
    </div>
  </div>`;
}

/* ---------- Genusstage: Anzeige ---------- */
const FEAST_TIPS = [
  'Ein Genusstag macht die Woche nicht kaputt – entscheidend ist der Durchschnitt über Wochen.',
  'Nicht „vorsparen“: morgens normal und eiweißreich essen, das verhindert Heißhunger am Abend.',
  'Bewusst auswählen und langsam genießen – ohne schlechtes Gewissen.',
  'Alkohol bringt viele Kalorien und macht Appetit: zwischendurch Wasser trinken.',
  'Nach dem Essen 15–20 Min. spazieren gehen – gut für Verdauung und Blutzucker.',
  'Am nächsten Tag einfach normal nach Plan weiter – keine Hungertage zum „Ausgleichen“.',
  'Die Waage zeigt danach oft 1–2 kg mehr: vor allem Wasser und Salz, nach 2–3 Tagen wieder weg.',
];
// 3 Genuss-Rezepte als Idee für den Genusstag (je Datum gleichbleibend)
function genussIdeas(date) {
  const list = RECIPES.filter(r => r.t === 'genuss' && (S.profile.diet !== 'veg' || r.veg));
  if (!list.length) return '';
  const seed = parse(iso(date)).getTime() / 864e5;
  const pickN = [0, 1, 2].map(i => list[Math.floor(seed * (i + 7)) % list.length]).filter((r, i, a) => a.indexOf(r) === i);
  return `<div class="small" style="margin-top:6px"><b>Ideen zum Genießen:</b> ${pickN.map(r => `<a href="#" data-act="recipeView" data-id="${r.id}">${r.n}</a>`).join(' · ')}</div>`;
}
function feastBox(date, compact) {
  const f = feastOf(date), c = calc();
  if (!f) return '';
  const tips = compact ? FEAST_TIPS.slice(0, 3) : FEAST_TIPS;
  return `<div class="feast">
    <b>🎉 ${f.name}</b> – ${f.mode === 'tag' ? 'Genusstag, heute ist nichts geplant.' : 'das Abendessen ist frei, der Rest läuft nach Plan.'}
    <div class="small">Zur Orientierung: Dein Erhaltungsbedarf liegt bei ca. ${num(Math.round(c.tdee / 50) * 50)} kcal${f.mode === 'abend' ? ` – fürs Abendessen bleiben im Plan ca. ${num(Math.round(Math.max(0, c.tdee - dayNutrition(date, c.target).k) / 50) * 50)} kcal ohne zuzunehmen` : ''}.</div>
    <ul class="small">${tips.map(t => `<li>${t}</li>`).join('')}</ul>
    ${genussIdeas(date)}
  </div>`;
}

function vFeasts() {
  const list = (S.feasts || []).map((f, i) => ({ ...f, i, next: nextOccurrence(f) }))
    .filter(f => f.next >= iso(today())).sort((a, b) => a.next.localeCompare(b.next));
  const y = today().getFullYear();
  const quick = HOLIDAYS.map(([md, name, mode]) => {
    let d = `${y}-${md}`; if (d < iso(today())) d = `${y + 1}-${md}`;
    return { d, name, mode };
  }).filter(h => (parse(h.d) - today()) / 864e5 <= 60 && !feastOf(parse(h.d)));
  return `<div class="card no-print">
    <details ${list.length || quick.length ? 'open' : ''}><summary><b>🎉 Genusstage</b> – Feiertage, Geburtstage, Feiern</summary>
    <p class="small muted">An Genusstagen plant die App nichts (oder nur ohne Abendessen) – es wird dafür auch nichts eingekauft. Studien zeigen: Wer flexibel bleibt statt starr zu verzichten, hält langfristig besser durch.</p>
    ${quick.length ? `<div class="chips" style="margin-bottom:10px">${quick.map(h => `<button class="btn" data-act="feastQuick" data-d="${h.d}" data-n="${h.name}" data-m="${h.mode}">+ ${h.name} ${dm(parse(h.d))}</button>`).join('')}</div>` : ''}
    ${list.length ? list.map(f => `<div class="rlist"><span class="rn">${dayLabel(parse(f.next))} · <b>${f.name}</b> <span class="muted small">· ${f.mode === 'tag' ? 'ganzer Tag frei' : 'Abendessen frei'}${f.yearly ? ' · jährlich' : ''}</span></span>
      <button class="btn icon danger" data-act="feastDel" data-k="${f.i}" aria-label="Entfernen">✕</button></div>`).join('') : '<p class="small muted">Noch keine Genusstage eingetragen.</p>'}
    <form id="fform" class="row" style="margin-top:10px">
      <input type="date" name="d" required min="${iso(today())}">
      <input type="text" name="n" placeholder="z. B. Geburtstag Anna" maxlength="40" required>
      <select name="m"><option value="tag">ganzer Tag frei</option><option value="abend">nur Abendessen frei</option></select>
      <label class="row small"><input type="checkbox" name="y"> jährlich</label>
      <button class="btn primary">Hinzufügen</button>
    </form>
    </details>
  </div>`;
}

function balanceCard(wk) {
  const b = weekBalance(wk), max = meatMax(), c = calc();
  const ok = (good, warn) => good ? 'ok' : warn ? 'warn' : '';
  const tile = (icon, v, l, cls) => `<div class="stat ${cls}"><div class="v">${icon} ${v}</div><div class="l">${l}</div></div>`;
  return `<div class="stats balance">
    ${tile('🥩', `${num(b.fleisch)} g`, max === Infinity ? 'Fleisch/Woche' : `Fleisch/Woche · max. ${max} g`, max === Infinity ? '' : ok(b.fleisch <= max, true))}
    ${tile('🐟', `${b.fisch}×`, 'Fisch · Ziel 1–2×', ok(b.fisch >= 1, true))}
    ${tile('🫘', `${b.huelsen}×`, `Hülsenfrüchte · Ziel ≥ ${LEG_TARGET}×`, ok(b.huelsen >= LEG_TARGET, true))}
    ${tile('🌾', `${num(b.b)} g`, `Ballaststoffe Ø/Tag · Ziel ${FIBER_TARGET} g`, ok(b.b >= FIBER_TARGET * 0.9, true))}
    ${tile('🥦', `${num(b.vf)} g`, `Gemüse & Obst Ø/Tag · Ziel ${VF_TARGET} g`, ok(b.vf >= VF_TARGET * 0.85, true))}
    ${tile('💪', `${num(b.p)} g`, `Eiweiß Ø/Tag · Ziel ${c.protein} g`, ok(b.p >= c.protein * 0.9, true))}
  </div>
  <p class="small muted" style="margin-bottom:0">Grün = Empfehlung erreicht (DGE 2024), orange = noch Luft nach oben. Beim Würfeln und beim 🔄-Wechsel achtet die App automatisch darauf.</p>`;
}

/* ---------- Ansichten ---------- */
function shopReminder() {
  const t = today(), tomorrow = addDays(t, 1);
  let html = '';
  // Fehlen nach einem Rezeptwechsel Artikel in einem bereits begonnenen Einkauf?
  for (const p of new Set([runningPeriod(), upcomingPeriod()])) {
    const st = shopStatus(p), more = st.items.filter(i => i.state !== 'done');
    if (st.started && more.length) {
      html += `<div class="card warnbox"><b>⚠️ Nach Rezeptwechsel ${more.length === 1 ? 'fehlt 1 Artikel' : `fehlen ${more.length} Artikel`}</b> für den Einkauf ${dayLabel(parse(p))} – ${dayLabel(periodEnd(parse(p)))}: ${more.slice(0, 4).map(i => ING[i.k].n).join(', ')}${more.length > 4 ? ' …' : ''}.
        <div class="row" style="margin-top:8px"><button class="btn primary" data-act="gotoShop" data-p="${p}">Nachkaufliste öffnen</button></div></div>`;
    }
  }
  if (isShopDay(t)) {
    const s2 = shopStatus(iso(t));
    const open = s2.items.filter(i => i.state !== 'done').length;
    if (open) html += `<div class="card info"><b>🛒 Heute ist Einkaufstag!</b> ${open} Artikel für ${dayLabel(t)} – ${dayLabel(periodEnd(t))}.
      <div class="row" style="margin-top:8px"><button class="btn primary" data-act="gotoShop" data-p="${iso(t)}">Einkaufsliste öffnen</button></div></div>`;
  } else if (isShopDay(tomorrow)) {
    html += `<div class="card info"><b>🛒 Morgen ist Einkaufstag.</b> Jetzt ist der beste Moment, die Gerichte für ${dayLabel(tomorrow)} – ${dayLabel(periodEnd(tomorrow))} durchzusehen und zu tauschen – die Einkaufsliste passt sich automatisch an.
      <div class="row" style="margin-top:8px"><button class="btn" data-act="gotoPlan" data-p="${iso(tomorrow)}">Gerichte ansehen</button><button class="btn primary" data-act="gotoShop" data-p="${iso(tomorrow)}">Einkaufsliste</button></div></div>`;
  }
  return html;
}

function vHeute() {
  const c = calc(), t = today(), wk = weekKey(t), i = todayIdx();
  const day = mealDay(t), wo = ensureWo(wk)[i];
  let eatenK = 0, eatenP = 0;
  const slots = slotsFor(t), feast = feastOf(t);
  const upcomingFeast = !feast && [1, 2].map(n => addDays(t, n)).find(feastOf);
  for (const mt of slots) {
    if (isSkipped(t, mt.id)) continue;
    if (day.eaten && day.eaten[mt.id]) { const r = R(day[mt.id]); const n = nut(r, factorFor(r, mt.id, c.target)); eatenK += n.k; eatenP += n.p; }
  }
  const sn = suppNutrition(iso(t)); eatenK += sn.k; eatenP += sn.p; // z. B. Eiweißshake
  const W = WORKOUTS[wo.type];
  const lastW = currentWeight();
  const startW = S.weights.length ? [...S.weights].sort((a, b) => a.d.localeCompare(b.d))[0].w : S.profile.weight;
  const lost = Math.abs(startW - lastW) < 0.05 ? 0 : startW - lastW;
  return `
  <h1>${DAYS_LONG[i]}, ${dm(t)}</h1>
  ${feast ? `<div class="card">${feastBox(t, false)}</div>` : ''}
  ${upcomingFeast ? `<div class="card info">🎉 <b>${feastOf(upcomingFeast).name}</b> ist ${(upcomingFeast - t) / 864e5 === 1 ? 'morgen' : 'übermorgen'} – an dem Tag ${feastOf(upcomingFeast).mode === 'tag' ? 'ist nichts geplant' : 'ist das Abendessen frei'}. Bis dahin einfach normal weiter nach Plan.</div>` : ''}
  ${shopReminder()}
  ${cycTodayChip()}
  <div class="card">
    <div class="stats">
      ${stat(num(c.target) + ' kcal', 'Dein Tagesziel')}
      ${stat(num(lastW, 1) + ' kg', 'Aktuelles Gewicht')}
      ${stat((lost > 0 ? '−' : lost < 0 ? '+' : '') + num(Math.abs(lost), 1) + ' kg', 'Seit Start')}
      ${stat(num(Math.max(0, lastW - S.profile.goal), 1) + ' kg', 'Noch bis zum Ziel')}
    </div>
  </div>
  <div class="grid">
    <div class="card">
      <h2>🍽️ Heute essen</h2>
      <div class="row spread small"><span>Gegessen: <b>${num(eatenK)}</b> / ${num(c.target)} kcal</span><span>Eiweiß: ${num(eatenP)} / ${c.protein} g</span></div>
      ${bar(eatenK, c.target)}
      <div style="margin-top:8px">${slots.length ? slots.map(mt => mealRow(t, mt, c.target, true)).join('') : '<p>🎉 Heute ist nichts geplant – genieß den Tag!</p>'}</div>
      <p class="small muted">Abhaken, wenn gegessen. 🔄 wechselt zum nächsten Gericht, Antippen zeigt Rezept & Auswahl. Viel Wasser trinken (ca. 2–3 Liter).</p>
    </div>
    <div class="card">
      <h2>${W.icon} Heutiges Training</h2>
      <h3>${W.n}${wo.min ? ` · ${wo.min} Min.` : ''}</h3>
      ${wo.type !== 'ruhe' ? `<div class="row" style="margin:6px 0">${startBtn(wk, i, wo)}<span class="small muted">mit Timer, Ansagen & Übungsbildern</span></div>` : ''}
      <p class="small muted">${W.desc}</p>
      ${wo.type === 'kraft' ? exerciseTable(wk) : ''}
      ${wo.type !== 'ruhe' ? `
        <p class="small">Geschätzter Verbrauch: ca. <b>${num(woKcal(wo, lastW))} kcal</b></p>
        <label class="row"><input type="checkbox" class="check" data-act="wodone" data-wk="${wk}" data-d="${i}" ${wo.done ? 'checked' : ''}> <b>Erledigt!</b></label>` : ''}
    </div>
  </div>
  ${suppTodayCard()}
  ${healthTodayCard()}
  <div class="card">
    <h2>⚖️ Gewicht eintragen</h2>
    ${weightForm()}
    <p class="small muted" style="margin-bottom:0">Am besten 1–2× pro Woche, morgens nüchtern.</p>
  </div>`;
}

const weightForm = () => `<form id="wform" class="row">
  <input type="date" name="d" value="${iso(new Date())}" max="${iso(new Date())}">
  <input type="number" name="w" step="0.1" min="30" max="350" placeholder="kg" inputmode="decimal" required>
  <button class="btn primary">Speichern</button></form>`;

function vErnaehrung() {
  const c = calc(), plan = ensureMeals(week), ti = week === weekKey(new Date()) ? todayIdx() : -1;
  const days = plan.days.map((day, di) => {
    const date = addDays(parse(week), di), f = feastOf(date);
    const dn = dayNutrition(date, c.target), slots = slotsFor(date);
    return `<div class="card ${di === ti ? 'today' : ''}" id="day-${iso(date)}">
      <div class="row spread"><h2>${DAYS_LONG[di]} <span class="muted small">${dm(date)}</span> ${isShopDay(date) ? '<span class="tag">🛒 Einkauf</span>' : ''} ${f ? `<span class="tag fest">🎉 ${f.name}</span>` : ''}</h2>
      ${slots.length ? `<span class="small muted">${num(dn.k)} kcal · ${num(dn.p)} g Eiweiß · 🌾 ${num(dn.b)} g · 🥦 ${num(dn.vf)} g</span>` : ''}</div>
      ${slots.map(mt => mealRow(date, mt, c.target, false)).join('')}
      ${f ? feastBox(date, true) : ''}
    </div>`;
  }).join('');
  return `<h1>🥗 Ernährungsplan</h1>
  ${weekNav()}
  <div class="card no-print">
    <div><b>Ziel: ${num(c.target)} kcal/Tag</b> <span class="muted small">· Eiweiß ${c.protein} g · KH ${c.carbs} g · Fett ${c.fat} g</span></div>
    <h3 style="margin-top:12px">⚖️ Ausgewogene Woche</h3>
    ${balanceCard(week)}
    <p class="small muted">🔄 = nächstes Gericht · Gericht antippen = Rezept, Auswahlliste, ⭐ Favorit, 🚫 ausschließen · 🥩 Fleisch 🐟 Fisch 🫘 Hülsenfrüchte 🌱 vegetarisch. Die Einkaufsliste aktualisiert sich bei jedem Wechsel.</p>
    <div class="row">
      <button class="btn" data-act="regenMeals">🎲 Woche neu würfeln</button>
      <button class="btn" data-act="tab" data-p="einkauf">🛒 Einkaufsliste</button>
      <button class="btn" data-act="print">🖨️ Drucken</button>
    </div>
    ${S.profile.mealprep ? '<p class="info">🥡 <b>Meal-Prep aktiv:</b> Mo, Mi, Fr und So kochst du das Mittagessen doppelt – am Folgetag gibt es die zweite Portion. Ein Wechsel gilt für beide Tage.</p>' : '<p class="small muted">🥡 Tipp: Unter ⚙️ Profil kannst du Meal-Prep einschalten (Mittagessen für 2 Tage kochen).</p>'}
    ${persons() > 1 ? `<p class="small muted">👥 Kochen & Einkauf für ${persons()} Personen – alle Nährwerte gelten pro Person.</p>` : ''}
    <p class="small muted" style="margin-bottom:0">🎉 Genusstage (Feiertage, Geburtstage) trägst du unter ⚙️ Profil ein.</p>
  </div>
  ${S.profile.tm6 ? `<div class="card no-print"><details><summary><b>🍲 Cookidoo-Inspiration</b> – leichte & eiweißreiche Kollektionen</summary>
    <p class="small muted">Gerichte mit <span class="tag tm">TM</span> sind mit einem Cookidoo-Rezept verknüpft. Weitere Ideen findest du hier:</p>
    <div class="chips">${COOKIDOO_COLLECTIONS.map(([n, id]) => `<a class="btn" href="https://cookidoo.de/collection/de-DE/p/${id}" target="_blank" rel="noopener">${n}</a>`).join('')}</div>
  </details>` : '<div>'}
  </div>
  ${days}
  <div class="card no-print">
    <details><summary><b>📖 Meine Rezepte</b> – Favoriten ⭐ & Ausschlüsse 🚫 verwalten</summary>${recipeManager()}</details>
  </div>`;
}

// Rezeptbuch: alle Rezepte nach Mahlzeit, dazu Backen, Beilagen und Getränke (z. B. aus Rezeptpaketen)
const BOOK = [
  ...MEALTYPES.map(mt => ({ icon: mt.icon, n: mt.n, f: r => r.t === mt.id && !r.cake })),
  { icon: '🍰', n: 'Backen & Kuchentag', f: r => r.cake },
  { icon: '🥦', n: 'Beilagen (zum Kombinieren)', f: r => r.t === 'beilage' },
  { icon: '🥤', n: 'Getränke', f: r => r.t === 'drink' },
  { icon: '🍷', n: 'Genuss & Feiertage (nicht in der Abnehm-Planung)', f: r => r.t === 'genuss' },
];
function recipeManager() {
  return BOOK.map(sec => {
    const list = RECIPES.filter(r => sec.f(r) && (S.profile.diet !== 'veg' || r.veg));
    if (!list.length) return '';
    return `<h3 style="margin-top:14px">${sec.icon} ${sec.n} <span class="muted small">(${list.length})</span></h3>${list.map(r => `
      <div class="rlist ${S.ban[r.id] ? 'banned' : ''}">
        <span data-act="recipeView" data-id="${r.id}">${thumb(r, 'thumb sm')}</span>
        <span class="rn" data-act="recipeView" data-id="${r.id}">${r.n} <span class="muted small">· ${num(nut(r).k)} kcal${r.cake ? '/Stück' : ''} · ${r.min} Min.${r.veg ? ' · 🌱' : ''}${r.pack ? ' · 🩺' : ''}</span></span>
        <button class="btn icon ${S.fav[r.id] ? 'on' : ''}" data-act="fav" data-id="${r.id}" title="Favorit">⭐</button>
        <button class="btn icon ${S.ban[r.id] ? 'on' : ''}" data-act="ban" data-id="${r.id}" title="Nicht mehr vorschlagen">🚫</button>
      </div>`).join('')}`;
  }).join('');
}

function vEinkauf() {
  if (!period) period = upcomingPeriod();
  const s = parse(period), e = periodEnd(s), st = shopStatus(period);
  const byState = x => ({ more: 0, open: 1, done: 2 })[x.state];
  const itemRow = x => {
    const amount = x.state === 'more' ? x.missing : x.need;
    return `<label class="shop-item ${x.state}">
        <input type="checkbox" class="check" data-act="shop" data-k="${x.k}" ${x.state === 'done' ? 'checked' : ''}>
        <span class="n">${ING[x.k].n}${x.state === 'more' ? ` <span class="tag warn">nachkaufen</span>` : ''}</span>
        <span class="amt">${x.state === 'more' ? '+' : ''}${fmtAmount(x.k, amount)}${ING[x.k].pc ? `<br><span class="small">${fmtPieces(x.k, amount)}</span>` : ''}</span>
      </label>`;
  };
  // Oben nur Offenes (nach Supermarkt-Reihenfolge); Abgehaktes wandert unten in „Im Wagen / erledigt“
  const groups = catOrder().map((cat, ci) => {
    const items = st.items.filter(x => ING[x.k].cat === cat && x.state !== 'done').sort((a, b) => byState(a) - byState(b) || ING[a.k].n.localeCompare(ING[b.k].n));
    if (!items.length) return '';
    return `<div class="card"><h2><span class="catno">${ci + 1}</span> ${CAT[cat]}</h2>${items.map(itemRow).join('')}</div>`;
  }).join('');
  const doneItems = st.items.filter(x => x.state === 'done').sort((a, b) => ING[a.k].n.localeCompare(ING[b.k].n));
  const doneExtra = (S.shopExtra || []).filter(x => x.done);
  const allOpenDone = !st.items.some(x => x.state !== 'done') && !(S.shopExtra || []).some(x => !x.done) && (doneItems.length || doneExtra.length);
  const cartIsOpen = cartOpen != null ? cartOpen : (allOpenDone || doneItems.length + doneExtra.length <= 8);
  const cartCard = doneItems.length || doneExtra.length ? `<details class="card cartcard" ${cartIsOpen ? 'open' : ''}>
      <summary><b>🧺 Im Wagen / erledigt</b> <span class="muted">(${doneItems.length + doneExtra.length})</span></summary>
      <p class="small muted" style="margin:6px 0">Versehentlich abgehakt oder doch noch nötig? Antippen holt den Artikel zurück auf die Liste.</p>
      ${doneItems.map(itemRow).join('')}
      ${doneExtra.map(x => `<label class="shop-item done"><input type="checkbox" class="check" data-act="xtoggle" data-id="${x.id}" checked><span class="n">${x.n} <span class="small muted">· eigener Artikel</span></span><span class="amt">${x.a || ''}</span></label>`).join('')}
      ${doneExtra.length ? `<div class="row" style="margin-top:8px"><button class="btn" data-act="xclear">🧹 Erledigte eigene Artikel entfernen</button></div>` : ''}
    </details>` : '';
  const total = st.items.length, done = st.items.filter(x => x.state === 'done').length, more = st.items.filter(x => x.state === 'more').length;
  const run = runningPeriod(), runSt = period !== run ? shopStatus(run) : null;
  const runMissing = runSt && runSt.started ? runSt.items.filter(x => x.state !== 'done').length : 0;
  const prev = iso(periodStart(addDays(s, -1))), next = iso(addDays(e, 1));
  const when = period === run ? 'laufender Einkauf' : period > run ? 'nächster Einkauf' : 'vergangen';
  return `<h1>🛒 Einkaufsliste</h1>
  <div class="weeknav">
    <button class="btn" data-act="pnav" data-p="${prev}" aria-label="Vorheriger Einkauf">‹</button>
    <strong>${dayLabel(s)} – ${dayLabel(e)}<br><span class="small muted">${when}</span></strong>
    <button class="btn" data-act="pnav" data-p="${next}" aria-label="Nächster Einkauf">›</button>
  </div>
  ${runMissing ? `<div class="card warnbox">⚠️ Im laufenden Einkauf (${dayLabel(parse(run))} – ${dayLabel(periodEnd(parse(run)))}) fehlen nach einem Rezeptwechsel ${runMissing} Artikel. <button class="btn" data-act="pnav" data-p="${run}">Anzeigen</button></div>` : ''}
  <div class="card no-print">
    <div class="row spread"><span><b>${done} von ${total}</b> erledigt${more ? ` · <span class="tag warn">${more} nachkaufen</span>` : ''}</span></div>
    ${bar(done, total)}
    <div class="row" style="margin-top:10px">
      <button class="btn primary" data-act="share">📤 Liste teilen</button>
      <button class="btn ${sortMode ? 'on' : ''}" data-act="sortMode">↕️ Reihenfolge</button>
      <button class="btn" data-act="gotoPlan" data-p="${period}">🥗 Gerichte ansehen</button>
      <button class="btn" data-act="shopReset">Häkchen zurücksetzen</button>
      <button class="btn" data-act="print">🖨️ Drucken</button>
    </div>
    <p class="small muted" style="margin-bottom:0">Mengen für ${Math.round((e - s) / 864e5) + 1} Tage bis zum nächsten Einkauf${persons() > 1 ? ` für <b>${persons()} Personen</b>` : ''}, passend zu deinen Portionen. Tauschst du ein Gericht, nachdem du schon eingekauft hast, erscheint hier nur noch, was <b>zusätzlich</b> fehlt. Basics wie Salz, Pfeffer, Gewürze, Zitrone, Knoblauch, Essig und Sojasauce sind nicht aufgeführt.</p>
  </div>
  ${sortMode ? sortPanel() : ''}
  ${extraCard()}
  <div class="shoplist">${groups || (st.items.length ? '<div class="card info">🎉 Alles aus dem Plan ist im Wagen!</div>' : '')}</div>
  ${cartCard}
  <button class="fab no-print" data-act="xadd" aria-label="Eigenen Artikel hinzufügen">＋</button>
  ${st.leftovers.length ? `<div class="card info">♻️ <b>Schon gekauft, aber nicht mehr im Plan:</b> ${st.leftovers.map(k => ING[k].n).join(', ')}. Tipp: Wähle ein Gericht, das diese Zutaten nutzt.</div>` : ''}`;
}

// Kategorien in die Reihenfolge des eigenen Supermarkts bringen
function sortPanel() {
  const o = catOrder();
  return `<div class="card sortpanel no-print">
    <h2>↕️ Reihenfolge wie in deinem Supermarkt</h2>
    <p class="small muted">Mit ▲ ▼ verschieben – die Liste und der geteilte Text folgen dieser Reihenfolge.</p>
    ${o.map((k, i) => `<div class="sortrow">
      <span class="catno">${i + 1}</span><span class="sn">${CAT[k]}</span>
      <button class="btn icon" data-act="catUp" data-k="${k}" ${i === 0 ? 'disabled' : ''} aria-label="nach oben">▲</button>
      <button class="btn icon" data-act="catDown" data-k="${k}" ${i === o.length - 1 ? 'disabled' : ''} aria-label="nach unten">▼</button>
    </div>`).join('')}
    <div class="row" style="margin-top:10px">
      <button class="btn primary" data-act="sortMode">✓ Fertig</button>
      <button class="btn" data-act="catDefault">Standard wiederherstellen</button>
    </div>
  </div>`;
}

function shareText() {
  const s = parse(period), st = shopStatus(period);
  const open = st.items.filter(x => x.state !== 'done');
  let txt = `🛒 Einkauf ${dayLabel(s)} – ${dayLabel(periodEnd(s))}\n`;
  for (const cat of catOrder()) {
    const items = open.filter(x => ING[x.k].cat === cat);
    if (!items.length) continue;
    txt += `\n${CAT[cat]}\n`;
    for (const x of items) {
      const a = x.state === 'more' ? x.missing : x.need;
      txt += `☐ ${ING[x.k].n}: ${fmtAmount(x.k, a)}${ING[x.k].pc ? ` (${fmtPieces(x.k, a)})` : ''}\n`;
    }
  }
  const ex = (S.shopExtra || []).filter(x => !x.done);
  if (ex.length) { txt += `\n✍️ Eigene Artikel\n`; for (const x of ex) txt += `☐ ${x.n}${x.a ? ': ' + x.a : ''}\n`; }
  return open.length || ex.length ? txt : txt + '\nAlles erledigt ✅';
}

/* ---------- Eigene Artikel auf der Einkaufsliste (im Haushalt geteilt) ---------- */
const X_CATS = [['', 'Ohne Kategorie'], ...Object.entries(CAT), ['haushalt', '🧴 Drogerie & Haushalt']];
const xEsc = s => String(s || '').replace(/[<>"&]/g, '').trim();
function extraCard() {
  const sorted = (S.shopExtra || []).filter(x => !x.done).sort((a, b) => a.n.localeCompare(b.n, 'de'));
  if (!sorted.length) return '';
  return `<div class="card xcard"><h2 style="margin:0">✍️ Eigene Artikel</h2>
    ${sorted.map(x => `<div class="shop-item xitem ${x.done ? 'done' : ''}">
      <input type="checkbox" class="check" data-act="xtoggle" data-id="${x.id}" ${x.done ? 'checked' : ''} aria-label="${x.n} erledigt">
      <span class="n" data-act="xtoggle" data-id="${x.id}">${x.n}${x.c ? ` <span class="small muted">· ${(X_CATS.find(c => c[0] === x.c) || [, ''])[1]}</span>` : ''}</span>
      <span class="amt">${x.a || ''}</span>
      <button class="btn icon danger" data-act="xdel" data-id="${x.id}" aria-label="Löschen">✕</button></div>`).join('')}
  </div>`;
}
function openAddItem() {
  const sugg = [...new Set(Object.values(ING).map(i => i.n).concat(['Toilettenpapier', 'Spülmittel', 'Küchenrolle', 'Zahnpasta', 'Duschgel', 'Waschmittel', 'Müllbeutel', 'Kaffee', 'Mineralwasser', 'Brot', 'Butter', 'Eier']))].sort((a, b) => a.localeCompare(b, 'de'));
  $('#modal').innerHTML = `<div class="box" role="dialog" aria-modal="true">
    <div class="row spread"><h2 style="margin:0">✍️ Artikel hinzufügen</h2><button class="btn icon" data-act="close" aria-label="Schließen">✕</button></div>
    <form id="xform" class="form-grid" style="margin-top:12px">
      <label class="f">Was?<input name="n" list="xsugg" required maxlength="40" placeholder="z. B. Spülmittel" autocomplete="off"></label>
      <label class="f">Menge (optional)<input name="a" maxlength="20" placeholder="z. B. 2 Stück, 1 kg"></label>
      <label class="f">Kategorie<select name="c">${X_CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <datalist id="xsugg">${sugg.map(s => `<option value="${s.replace(/"/g, '')}">`).join('')}</datalist>
      <div class="row" style="align-self:end"><button class="btn primary">＋ Hinzufügen</button></div>
    </form>
    <p class="small muted" style="margin-bottom:0">Eigene Artikel sieht der ganze Haushalt. Nach dem Hinzufügen bleibt das Fenster offen – so kannst du mehrere nacheinander eintragen.</p></div>`;
  $('#modal').classList.remove('hidden'); document.body.classList.add('noscroll');
  setTimeout(() => { const i = document.querySelector('#xform [name=n]'); if (i) i.focus(); }, 50);
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'xform') return;
  e.preventDefault();
  const fd = new FormData(e.target), n = xEsc(fd.get('n')).slice(0, 40);
  if (!n) return;
  S.shopExtra = (S.shopExtra || []).concat({ id: 'x' + Date.now().toString(36), n, a: xEsc(fd.get('a')).slice(0, 20), c: String(fd.get('c') || ''), done: false });
  save(); render(); toast(`🛒 „${n}“ hinzugefügt.`);
  const f = e.target; f.n.value = ''; f.a.value = ''; f.n.focus();
});

function exerciseTable(wk) {
  const lv = S.profile.level === 'fort' ? 1 : 0, sets = kraftSets(wk);
  return `<table class="ex">${EXERCISES.map(e => `<tr><td>${animSvg(e[4].a[lv], 'small')}</td><td>${e[lv]}</td><td class="muted" style="white-space:nowrap">${sets} × ${e[2 + lv]}</td></tr>`).join('')}</table>
  <p class="small muted">Vorher 5 Min. aufwärmen (Marschieren auf der Stelle, Armkreisen). Bei Schmerzen abbrechen.</p>`;
}

/* ---------- Geführtes Training: Timer, Ansagen, Animationen ---------- */
const fmtClock = s => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${z(t % 60)}`; };
// Baut die Abfolge der Schritte für eine Einheit
function buildSteps(wo, wk) {
  const lv = S.profile.level === 'fort' ? 1 : 0, steps = [];
  if (wo.type === 'kraft') {
    WARMUP.forEach(([n, sec, a, tip], i) => steps.push({ kind: 'warm', n, sec, anim: a, cues: [tip], label: `Aufwärmen ${i + 1}/${WARMUP.length}` }));
    const rounds = kraftSets(wk), work = lv ? 45 : 40, rest = lv ? 15 : 20;
    for (let r = 0; r < rounds; r++) {
      EXERCISES.forEach((e, i) => {
        const hold = e[4].hold, sec = hold ? (lv ? 40 : 20) : work;
        steps.push({ kind: 'work', n: e[lv], sec, anim: e[4].a[lv], cues: e[4].cues, q: e[4].q,
          target: hold ? `${sec} Sek. halten` : `ca. ${e[2 + lv]} Wdh. – in ruhigem Tempo`,
          label: `Runde ${r + 1}/${rounds} · Übung ${i + 1}/${EXERCISES.length}` });
        const last = i === EXERCISES.length - 1;
        if (!(last && r === rounds - 1)) steps.push({ kind: 'rest', n: last ? 'Rundenpause' : 'Pause', sec: last ? 75 : rest + (hold ? 10 : 0), label: last ? `Runde ${r + 1} geschafft!` : 'Kurz durchatmen' });
      });
    }
    COOLDOWN.forEach(([n, sec, a, tip]) => steps.push({ kind: 'warm', n, sec, anim: a, cues: [tip], label: 'Abschluss' }));
  } else if (wo.type === 'intervall') {
    const total = wo.min * 60, warm = 300, cool = 300;
    steps.push({ kind: 'warm', n: 'Locker einlaufen', sec: warm, anim: 'march', cues: ['Gemütliches Tempo, Schultern locker'], label: 'Aufwärmen' });
    let left = total - warm - cool, k = 1;
    while (left >= 60) {
      const a = Math.min(180, left); steps.push({ kind: 'work', n: 'Zügig gehen', sec: a, anim: 'march', cues: ['Flott, du kannst noch sprechen'], label: `Intervall ${k}` }); left -= a;
      if (left < 60) break;
      const b = Math.min(120, left); steps.push({ kind: 'work', n: 'Sehr schnell / bergauf', sec: b, anim: 'march', cues: ['Arme kräftig mitschwingen', 'Atmung wird deutlich schneller'], label: `Intervall ${k}`, fast: true }); left -= b; k++;
    }
    steps.push({ kind: 'warm', n: 'Locker auslaufen', sec: cool + Math.max(0, left), anim: 'march', cues: ['Puls langsam runterkommen lassen'], label: 'Abschluss' });
  } else if (wo.type === 'hiit') {
    // 3 Min. aufwärmen, dann Runden aus 40/20 (Einsteiger 30/30), 2 Min. auslaufen
    const work = lv ? 40 : 30, rest = lv ? 20 : 30, n = Math.max(6, Math.round((wo.min * 60 - 300) / (work + rest)));
    steps.push({ kind: 'warm', n: 'Locker aufwärmen', sec: 180, anim: 'march', cues: ['Marschieren, Arme kreisen', 'Puls langsam steigern'], label: 'Aufwärmen' });
    for (let i = 0; i < n; i++) {
      const [nm, an, cues] = HIIT_EX[i % HIIT_EX.length];
      steps.push({ kind: 'work', n: nm, sec: work, anim: an, cues, target: `${work} Sek. Vollgas – so viel wie sauber geht`, label: `Intervall ${i + 1}/${n}`, fast: true });
      if (i < n - 1) steps.push({ kind: 'rest', n: 'Pause', sec: rest, label: 'Durchatmen' });
    }
    steps.push({ kind: 'warm', n: 'Auslaufen & Dehnen', sec: 120, anim: 'arms', cues: ['Puls kommt langsam runter'], label: 'Abschluss' });
  } else if (wo.type === 'pilates') {
    const rounds = wo.min >= 25 ? 2 : 1;
    for (let r = 0; r < rounds; r++) PILATES_EX.forEach(([nm, sec, an, cues], i) => {
      steps.push({ kind: 'work', n: nm, sec: lv ? sec + 15 : sec, anim: an, cues, target: 'langsam & kontrolliert', label: `Runde ${r + 1}/${rounds} · Übung ${i + 1}/${PILATES_EX.length}` });
      if (!(r === rounds - 1 && i === PILATES_EX.length - 1)) steps.push({ kind: 'rest', n: 'Kurz lösen', sec: 15, label: 'Übergang' });
    });
  } else {
    const W = WORKOUTS[wo.type];
    steps.push({ kind: 'work', n: W.n, sec: wo.min * 60, anim: wo.type === 'mobil' ? 'arms' : 'march', cues: [W.desc], label: W.sport ? 'Sport' : 'Ausdauer', long: true });
  }
  return steps;
}

let RUN = null;
let audioCtx = null, wakeLock = null;
function beep(freq = 880, dur = 0.12) {
  if (!RUN || !RUN.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.25, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* kein Ton möglich */ }
}
/* Stimme: bevorzugt eine natürlich klingende deutsche Frauenstimme */
const FEMALE = ['anna', 'petra', 'helena', 'katja', 'marlene', 'vicki', 'hedda', 'amala', 'seraphina', 'katharina', 'louisa', 'elke', 'tanja', 'sabine', 'ingrid', 'gisela', 'klara', 'leni', 'maja', 'google deutsch'];
const MALE = ['markus', 'stefan', 'yannick', 'conrad', 'killian', 'hans', 'jonas', 'florian', 'bernd', 'martin', 'viktor', 'ralf', 'eckehard', 'kasper', 'christoph'];
const QUALITY = ['natural', 'neural', 'premium', 'enhanced', 'erweitert', 'online'];
const germanVoices = () => ('speechSynthesis' in window ? speechSynthesis.getVoices() : []).filter(v => v.lang && v.lang.toLowerCase().startsWith('de'));
function voiceScore(v) {
  const n = v.name.toLowerCase();
  let s = 0;
  if (FEMALE.some(f => n.includes(f)) || n.includes('female') || n.includes('weiblich')) s += 10;
  if (MALE.some(m => n.includes(m)) || n.includes('male') && !n.includes('female')) s -= 20;
  if (QUALITY.some(q => n.includes(q))) s += 5;
  if (v.lang === 'de-DE') s += 1;
  return s;
}
// Standard: die am Handy eingestellte Stimme (Systemstimme). Eine bestimmte Stimme nur, wenn ausdrücklich gewählt.
const voiceKey = v => v.voiceURI || v.name;
function chosenVoice() {
  const saved = localStorage.getItem('fitplan_voice');
  if (!saved || saved === 'system') return null;
  const all = germanVoices();
  if (saved === 'auto') return [...all].sort((a, b) => voiceScore(b) - voiceScore(a))[0] || null;
  return all.find(v => voiceKey(v) === saved) || all.find(v => v.name === saved) || null;
}
const voiceRate = () => Number(localStorage.getItem('fitplan_rate')) || 0.95;
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE'; u.rate = voiceRate(); u.pitch = 1.0;
  const v = chosenVoice();
  if (v) { u.voice = v; u.lang = v.lang; }
  speechSynthesis.speak(u);
}
function say(text) { if (RUN && RUN.sound) speak(text); }
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => { if (tab === 'profil' && !RUN) render(); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const CHEER = {
  start: ['Los geht’s!', 'Auf geht’s, du schaffst das!', 'Und los!', 'Komm, wir legen los!'],
  half: ['Halbzeit – super machst du das!', 'Halbzeit! Schön gleichmäßig weiter.', 'Die Hälfte ist geschafft, weiter so!'],
  last10: ['Noch zehn Sekunden – durchhalten!', 'Zehn Sekunden noch, gib alles!', 'Gleich geschafft, noch zehn Sekunden!'],
  rest: ['Stark gemacht! Kurz durchatmen.', 'Sehr gut! Kurze Pause.', 'Klasse! Schüttel dich kurz aus.'],
  round: ['Runde geschafft – richtig stark!', 'Wow, Runde geschafft! Trink einen Schluck Wasser.'],
  done: ['Geschafft! Ich bin richtig stolz auf dich.', 'Fertig! Das war ein super Training.', 'Geschafft! Jeder Schritt bringt dich deinem Ziel näher.'],
};
function voiceCard() {
  const vs = germanVoices(), saved = localStorage.getItem('fitplan_voice') || 'system', rate = voiceRate();
  return `<div class="card"><h2>🗣️ Stimme fürs Training</h2>
    <div class="row voicerow">
      <select id="voiceSel">
        <option value="system" ${saved === 'system' ? 'selected' : ''}>Handy-Stimme (empfohlen)</option>
        <option value="auto" ${saved === 'auto' ? 'selected' : ''}>Automatisch: Frauenstimme</option>
        ${[...vs].sort((a, b) => voiceScore(b) - voiceScore(a)).map((v, i) => `<option value="${voiceKey(v)}" ${saved === voiceKey(v) ? 'selected' : ''}>${i + 1}. ${v.name}${v.localService === false ? ' (online)' : ''}</option>`).join('')}
      </select>
      <select id="rateSel">${[[0.85, 'ruhig'], [0.95, 'normal'], [1.05, 'flott']].map(([r, l]) => `<option value="${r}" ${Math.abs(rate - r) < 0.01 ? 'selected' : ''}>Tempo: ${l}</option>`).join('')}</select>
      <button class="btn" data-act="voiceTest">▶ Probe hören</button>
    </div>
    <p class="small muted" style="margin-bottom:0"><b>Tipp:</b> Am schönsten klingt meist „Handy-Stimme“ – dann gilt die Stimme, die du in den Handy-Einstellungen ausgewählt hast. Natürlichere Stimmen gibt es kostenlos zum Download:<br>
    <b>iPhone:</b> Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch → z. B. „Anna (Erweitert)“ oder „Helena (Premium)“ laden.<br>
    <b>Android (z. B. Pixel):</b> Einstellungen → System → Sprachen → Sprachausgabe → ⚙️ bei „Sprachdienste von Google“ → Sprachdaten installieren → Deutsch (Deutschland) → Stimme wählen. Danach Chrome unter Einstellungen → Apps → Chrome → „Beenden erzwingen“, damit die neue Stimme geladen wird.</p></div>`;
}
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* egal */ } };
async function keepAwake() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* nicht unterstützt */ }
}
document.addEventListener('visibilitychange', () => { if (RUN && !RUN.finished && document.visibilityState === 'visible') keepAwake(); });

function startRun(wk, di) {
  const wo = ensureWo(wk)[di];
  RUN = { wk, di, wo, steps: buildSteps(wo, wk), i: 0, left: 0, paused: false, sound: localStorage.getItem('fitplan_sound') !== '0', finished: false, startedAt: Date.now() };
  // Ton & Sprache müssen durch einen Tipp freigeschaltet werden (iOS)
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* egal */ }
  keepAwake();
  document.body.classList.add('running');
  enterStep(0);
  RUN.timer = setInterval(tick, 250);
}
function enterStep(i) {
  RUN.i = i; RUN.left = RUN.steps[i].sec; RUN.last = Date.now(); RUN.spoken = {};
  const st = RUN.steps[i], nx = RUN.steps[i + 1];
  let text;
  const dur = st.sec >= 120 ? Math.round(st.sec / 60) + ' Minuten' : st.sec + ' Sekunden';
  if (st.kind === 'rest') text = `${st.n === 'Rundenpause' ? pick(CHEER.round) : pick(CHEER.rest)} ${nx ? 'Als Nächstes: ' + nx.n + '.' : ''}`;
  else if (i === 0) text = `Hallo! Schön, dass du da bist. Wir starten mit: ${st.n}. ${dur}. ${pick(CHEER.start)}`;
  else text = `${st.n}. ${dur}. ${st.kind === 'work' ? pick(CHEER.start) : ''}`;
  say(text);
  vibrate(st.kind === 'rest' ? [80] : [120, 60, 120]);
  renderRunner();
}
function tick() {
  if (!RUN || RUN.paused || RUN.finished) return;
  const now = Date.now(), dt = (now - RUN.last) / 1000; RUN.last = now;
  const prev = RUN.left; RUN.left -= dt;
  const st = RUN.steps[RUN.i];
  // Countdown-Pieptöne bei 3-2-1
  for (const s of [3, 2, 1]) if (prev > s && RUN.left <= s && st.sec > 8) beep(s === 1 ? 660 : 520);
  // Bei langen Einheiten: Halbzeit und Restzeit ansagen
  if (st.sec >= 600) {
    const marks = { [Math.round(st.sec / 2)]: 'Halbzeit! Weiter so.', 300: 'Noch fünf Minuten.', 60: 'Noch eine Minute.' };
    for (const m in marks) if (prev > m && RUN.left <= m && !RUN.spoken[m]) { RUN.spoken[m] = 1; say(marks[m]); }
  } else if (st.kind === 'work' && st.sec >= 30) {
    if (prev > st.sec / 2 && RUN.left <= st.sec / 2 && !RUN.spoken.half && st.sec >= 120) { RUN.spoken.half = 1; say(pick(CHEER.half)); }
    else if (prev > st.sec / 2 && RUN.left <= st.sec / 2 && !RUN.spoken.half) { RUN.spoken.half = 1; beep(440, 0.08); }
    if (prev > 10.5 && RUN.left <= 10.5 && !RUN.spoken.l10) { RUN.spoken.l10 = 1; say(pick(CHEER.last10)); }
  }
  if (RUN.left <= 0) {
    beep(990, 0.25);
    if (RUN.i + 1 < RUN.steps.length) enterStep(RUN.i + 1); else finishRun();
    return;
  }
  updateClock();
}
function finishRun() {
  RUN.finished = true; clearInterval(RUN.timer);
  const wo = S.workouts[RUN.wk][RUN.di]; wo.done = true; save();
  say(pick(CHEER.done)); vibrate([200, 100, 200, 100, 300]);
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  renderRunner();
}
function stopRun() {
  if (!RUN) return;
  clearInterval(RUN.timer);
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  RUN = null; document.body.classList.remove('running');
  const el = $('#runner'); if (el) el.remove();
  render();
}
function updateClock() {
  const st = RUN.steps[RUN.i], el = $('#runner');
  if (!el) return;
  el.querySelector('.t').textContent = fmtClock(RUN.left);
  const C = 2 * Math.PI * 84;
  el.querySelector('.fg').style.strokeDashoffset = String(C * (1 - Math.max(0, RUN.left) / st.sec));
}
function renderRunner() {
  let el = $('#runner');
  if (!el) { el = document.createElement('div'); el.id = 'runner'; document.body.appendChild(el); }
  const W = WORKOUTS[RUN.wo.type];
  if (RUN.finished) {
    const mins = Math.round((Date.now() - RUN.startedAt) / 60000);
    el.className = 'runner';
    el.innerHTML = `<div class="done"><div class="big">🏆</div><h2>Geschafft!</h2>
      <p>${W.n} · ${mins} Min. · ca. ${num(woKcal(RUN.wo, currentWeight()))} kcal</p>
      <p class="muted small">Die Einheit ist als erledigt markiert. Trink etwas Wasser – und sei stolz auf dich! 💪</p>
      <button class="btn primary" data-act="runClose" style="min-height:52px;min-width:160px">Fertig</button></div>`;
    return;
  }
  const st = RUN.steps[RUN.i], nx = RUN.steps[RUN.i + 1], C = 2 * Math.PI * 84;
  const phase = st.kind === 'rest' ? '⏸ Pause' : st.kind === 'warm' ? '🔥 ' + st.label : (st.fast ? '⚡ ' : '💪 ') + st.label;
  el.className = `runner ${st.kind === 'rest' ? 'rest' : 'work'} ${RUN.paused ? 'paused' : ''}`;
  el.innerHTML = `
    <div class="rtop">
      <button class="btn icon" data-act="runStop" aria-label="Training beenden">✕</button>
      ${bar(RUN.i, RUN.steps.length - 1)}
      <button class="btn icon" data-act="runSound" aria-label="Ton an/aus">${RUN.sound ? '🔊' : '🔇'}</button>
    </div>
    <div class="phase">${phase}</div>
    <h2>${st.kind === 'rest' ? (nx ? 'Gleich: ' + nx.n : st.n) : st.n}</h2>
    ${st.target ? `<div class="target">${st.target}</div>` : st.kind === 'rest' ? `<div class="target">${st.label}</div>` : ''}
    ${st.kind === 'rest' ? (nx && nx.anim ? animSvg(nx.anim) : '') : (st.anim ? animSvg(st.anim) : '')}
    <div class="clock"><svg viewBox="0 0 190 190"><circle class="bg" cx="95" cy="95" r="84"/><circle class="fg" cx="95" cy="95" r="84" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - RUN.left / st.sec)}"/></svg><div class="t">${fmtClock(RUN.left)}</div></div>
    ${st.kind !== 'rest' && st.cues ? `<ul class="cues">${st.cues.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
    ${st.q ? `<div class="vid"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(st.q)}" target="_blank" rel="noopener">▶ Video-Beispiele ansehen (YouTube)</a></div>` : ''}
    ${st.kind !== 'rest' && nx ? `<div class="next">Als Nächstes: ${nx.kind === 'rest' ? (RUN.steps[RUN.i + 2] ? RUN.steps[RUN.i + 2].n : 'Pause') : nx.n}</div>` : ''}
    <div class="ctrl">
      <button class="btn" data-act="runPrev" aria-label="Zurück" ${RUN.i === 0 ? 'disabled' : ''}>⏮</button>
      <button class="btn primary" data-act="runPause" aria-label="${RUN.paused ? 'Weiter' : 'Pause'}">${RUN.paused ? '▶' : '⏸'}</button>
      <button class="btn" data-act="runNext" aria-label="Überspringen">⏭</button>
    </div>`;
}
// Zusätzliche Aktivitäten (nicht geplant, z. B. spontanes Beachvolleyball) – persönlich
const actsOfWeek = wk => (S.acts || []).filter(a => weekKey(parse(a.d)) === wk);
const actKcal = (a, w) => Math.round(WORKOUTS[a.type] ? WORKOUTS[a.type].met * w * a.min / 60 : 0);
function actsCard(wk) {
  const list = actsOfWeek(wk).sort((a, b) => a.d.localeCompare(b.d)), w = currentWeight();
  const types = Object.entries(WORKOUTS).filter(([k]) => k !== 'ruhe');
  const def = parse(wk) <= today() && today() <= addDays(parse(wk), 6) ? iso(today()) : wk;
  return `<div class="card actcard"><h2>📝 Zusätzlich gemacht</h2>
    <p class="small muted">Spontanes Training, Volleyball, Schwimmen, Radtour … eintragen – zählt bei Bewegung, Kalorien und Erfolgen mit.</p>
    ${list.map(a => `<div class="actrow"><span class="aic">${WORKOUTS[a.type] ? WORKOUTS[a.type].icon : '🏅'}</span>
      <span class="atx"><b>${WORKOUTS[a.type] ? WORKOUTS[a.type].n : a.type}</b><span class="small muted">${DAYS_LONG[wd(parse(a.d))]} ${dm(parse(a.d))} · ${a.min} Min. · ≈ ${num(actKcal(a, w))} kcal</span></span>
      <button class="btn icon danger" data-act="actDel" data-id="${a.id}" aria-label="Löschen">✕</button></div>`).join('')}
    <form id="actForm" class="actform">
      <select name="type">${types.map(([k, v]) => `<option value="${k}" ${k === 'volleyball' ? 'selected' : ''}>${v.icon} ${v.n}</option>`).join('')}</select>
      <input type="date" name="d" value="${def}" max="${iso(today())}">
      <span class="row" style="gap:6px"><input type="number" name="min" min="5" max="300" step="5" value="60" inputmode="numeric" style="width:80px"> Min.</span>
      <button class="btn primary">＋ Eintragen</button>
    </form></div>`;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'actForm') return;
  e.preventDefault();
  const fd = new FormData(e.target), type = String(fd.get('type')), min = Math.max(5, Math.min(300, +fd.get('min') || 0)), d = String(fd.get('d') || iso(today()));
  if (!WORKOUTS[type] || d > iso(today())) return;
  S.acts = (S.acts || []).concat({ id: 'a' + Date.now().toString(36), d, type, min });
  save(); const y = window.scrollY; render(); window.scrollTo(0, y);
  toast(`${WORKOUTS[type].icon} ${WORKOUTS[type].n} eingetragen – stark!`);
});
const startBtn = (wk, di, wo) => wo.type === 'ruhe' || WORKOUTS[wo.type].sport ? '' :
  `<button class="btn primary" data-act="runStart" data-wk="${wk}" data-d="${di}">▶ ${wo.done ? 'Nochmal trainieren' : 'Training starten'}</button>`;

function vTraining() {
  const wos = ensureWo(week), w = currentWeight(), ti = week === weekKey(new Date()) ? todayIdx() : -1;
  const active = wos.filter(x => x.type !== 'ruhe'), acts = actsOfWeek(week);
  const mins = active.reduce((a, x) => a + Number(x.min), 0) + acts.reduce((a, x) => a + x.min, 0);
  const kcal = active.reduce((a, x) => a + woKcal(x, w), 0) + acts.reduce((a, x) => a + actKcal(x, w), 0);
  const done = active.filter(x => x.done).length + acts.length;
  const opts = sel => Object.entries(WORKOUTS).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v.icon} ${v.n}</option>`).join('');
  return `<h1>💪 Trainingsplan</h1>
  ${weekNav()}
  <div class="card">
    <div class="stats">
      ${stat(`${done}/${active.length + acts.length}`, 'Einheiten erledigt')}
      ${stat(num(mins) + ' Min.', 'Geplante Bewegung')}
      ${stat('≈ ' + num(kcal) + ' kcal', 'Zusätzlicher Verbrauch')}
      ${stat('Woche ' + (weekIndex(week) + 1), 'seit Start')}
    </div>
    <div class="row no-print" style="margin-top:10px">
      <button class="btn" data-act="regenWo">🔁 Woche neu aus Profil erstellen</button>
      <button class="btn" data-act="print">🖨️ Drucken</button>
    </div>
    <p class="small muted" style="margin-bottom:0">Ziel laut WHO: mind. 150 Min. moderate Bewegung pro Woche plus 2× Kraft. Ausdauer-Einheiten werden alle 2 Wochen automatisch um 5 Min. länger.</p>
  </div>
  ${wos.map((wo, di) => {
    const W = WORKOUTS[wo.type];
    return `<div class="card ${di === ti ? 'today' : ''}">
      <div class="wo-head">
        <span class="day">${DAYS_LONG[di]}</span>
        <select data-act="woType" data-d="${di}">${opts(wo.type)}</select>
        ${wo.type !== 'ruhe' ? `<span class="row" style="gap:6px"><input type="number" min="5" max="180" step="5" value="${wo.min}" data-act="woMin" data-d="${di}" inputmode="numeric"> Min.</span>
        <span class="small muted">≈ ${num(woKcal(wo, w))} kcal</span>
        <label class="row right"><input type="checkbox" class="check" data-act="wodone" data-wk="${week}" data-d="${di}" ${wo.done ? 'checked' : ''}> erledigt</label>` : ''}
      </div>
      <p class="small muted" style="margin:6px 0 0">${W.desc}</p>
      ${wo.type !== 'ruhe' ? `<div style="margin-top:8px">${startBtn(week, di, wo)}</div>` : ''}
      ${wo.type === 'kraft' ? `<details><summary>Übungen anzeigen</summary>${exerciseTable(week)}</details>` : ''}
    </div>`;
  }).join('')}
  ${actsCard(week)}`;
}

function chart() {
  const pts = [...S.weights].sort((a, b) => a.d.localeCompare(b.d));
  if (pts.length < 2) return '<div class="empty-chart">📉<p>Ab zwei Einträgen erscheint hier dein Verlauf – mit Trendlinie und Prognose.</p></div>';
  const W = 400, H = 250, pl = 30, pr = 10, pt = 16, pb = 26, DAY = 864e5;
  const t0 = parse(pts[0].d).getTime(), tl = parse(pts.at(-1).d).getTime();
  const goal = S.profile.goal, f = forecast(), cur = pts.at(-1).w;
  // Prognose höchstens 12 Wochen in die Zukunft zeichnen, damit der bisherige Verlauf gut lesbar bleibt
  const fw = f && cur > goal ? Math.min(f.best, 12) : 0;
  const fEndW = fw ? cur - (cur - goal) * (fw / f.best) : cur;
  const t1 = Math.max(tl + fw * 7 * DAY, t0 + 7 * DAY);
  const ws = pts.map(p => p.w).concat([goal, fEndW]);
  const lo = Math.floor(Math.min(...ws) - 1), hi = Math.ceil(Math.max(...ws) + 1);
  const x = t => pl + (t - t0) / (t1 - t0) * (W - pl - pr);
  const y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
  const step = Math.max(1, Math.ceil((hi - lo) / 5));
  let grid = '';
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step)
    grid += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${pl - 5}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`;
  // x-Achse: Monate (bei langen Zeiträumen) oder Wochen
  let ticks = '';
  const spanDays = (t1 - t0) / DAY;
  if (spanDays > 70) {
    const d = new Date(parse(pts[0].d)); d.setDate(1); d.setMonth(d.getMonth() + 1);
    for (; d.getTime() <= t1; d.setMonth(d.getMonth() + 1))
      ticks += `<text x="${x(d.getTime())}" y="${H - 9}" text-anchor="middle" class="ax">${d.toLocaleDateString('de-DE', { month: 'short' })}</text>`;
  } else {
    const every = spanDays > 35 ? 14 : 7;
    for (let t = t0; t <= t1; t += every * DAY) ticks += `<text x="${x(t)}" y="${H - 9}" text-anchor="middle" class="ax">${dm(new Date(t))}</text>`;
  }
  // geglätteter Trend (gleitender 7-Tage-Durchschnitt)
  const trend = pts.map(p => { const t = parse(p.d).getTime(); const win = pts.filter(q => Math.abs(parse(q.d).getTime() - t) <= 3.5 * DAY); return [t, win.reduce((a, q) => a + q.w, 0) / win.length]; });
  const line = pts.map(p => `${x(parse(p.d).getTime()).toFixed(1)},${y(p.w).toFixed(1)}`);
  const area = `M${line[0]} L${line.join(' L')} L${x(tl).toFixed(1)},${H - pb} L${x(t0).toFixed(1)},${H - pb} Z`;
  const tr = trend.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const dots = pts.map((p, i) => `<circle cx="${x(parse(p.d).getTime())}" cy="${y(p.w)}" r="${i === pts.length - 1 ? 6 : 3.2}" class="${i === pts.length - 1 ? 'dot last' : 'dot'}"><title>${dm(parse(p.d))}: ${num(p.w, 1)} kg</title></circle>`).join('');
  const lx = x(tl), ly = y(cur);
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gewichtsverlauf">
    <defs><linearGradient id="wgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8ee0c" stop-opacity=".30"/><stop offset="1" stop-color="#a8ee0c" stop-opacity="0"/></linearGradient></defs>
    ${grid}${ticks}
    <line x1="${pl}" x2="${W - pr}" y1="${y(goal)}" y2="${y(goal)}" class="goal"/>
    <text x="${pl + 6}" y="${y(goal) - 6}" class="goalt">🎯 Ziel ${num(goal, 1)} kg</text>
    <path d="${area}" fill="url(#wgrad)"/>
    <polyline points="${line.join(' ')}" class="wline"/>
    ${pts.length >= 4 ? `<polyline points="${tr}" class="tline"/>` : ''}
    ${fw ? `<line x1="${lx}" y1="${ly}" x2="${x(tl + fw * 7 * DAY)}" y2="${y(fEndW)}" class="fline"/><text x="${x(tl + fw * 7 * DAY)}" y="${y(fEndW) - 8}" text-anchor="end" class="ft">Prognose</text>` : ''}
    ${dots}
    <g class="bubble" transform="translate(${Math.min(lx, W - pr - 40)},${Math.max(ly - 30, 4)})"><rect x="-36" y="0" width="72" height="22" rx="11"/><text x="0" y="15" text-anchor="middle">${num(cur, 1)} kg</text></g>
  </svg>
  <div class="legend"><span><i class="lg w"></i>Gewicht</span>${pts.length >= 4 ? '<span><i class="lg t"></i>Trend (Ø 7 Tage)</span>' : ''}${fw ? '<span><i class="lg f"></i>Prognose</span>' : ''}<span><i class="lg g"></i>Ziel</span></div></div>`;
}

// Erfolge / Abzeichen
function achievements(start, cur, pts, woDone) {
  const lost = Math.max(0, start - cur), total = Math.max(0.1, start - S.profile.goal), pct = lost / total * 100;
  const wset = new Set(pts.map(p => weekKey(parse(p.d))));
  const bmi0 = start / (S.profile.height / 100) ** 2, bmi = cur / (S.profile.height / 100) ** 2;
  const list = [
    { i: '🚀', n: 'Losgelegt', d: 'Erstes Gewicht eingetragen', v: pts.length, of: 1 },
    { i: '📅', n: 'Dranbleiber', d: '4 Wochen gewogen', v: wset.size, of: 4 },
    { i: '🗓️', n: 'Gewohnheit', d: '12 Wochen gewogen', v: wset.size, of: 12 },
  ];
  for (const k of [1, 2, 3, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40]) if (k <= total + 0.01 || k <= 3)
    list.push({ i: k >= 10 ? '🏆' : k >= 5 ? '🥇' : '🎉', n: `−${num(k, k % 1 ? 1 : 0)} kg`, d: `${num(k * 4, k % 1 ? 0 : 0)} Packungen Butter weniger 🧈`, v: lost, of: k, kg: true });
  list.push({ i: '🌓', n: 'Halbzeit', d: '50 % des Weges geschafft', v: pct, of: 50, pctb: true });
  list.push({ i: '👑', n: 'Ziel erreicht', d: `${num(S.profile.goal, 1)} kg`, v: pct, of: 100, pctb: true });
  if (bmi0 >= 30) list.push({ i: '💪', n: 'BMI unter 30', d: 'Raus aus der Adipositas-Klasse', v: bmi < 30 ? 1 : 0, of: 1, bmi: [bmi, 30] });
  if (bmi0 >= 25) list.push({ i: '💚', n: 'BMI unter 25', d: 'Normalgewicht', v: bmi < 25 ? 1 : 0, of: 1, bmi: [bmi, 25] });
  for (const k of [1, 10, 25, 50, 100]) list.push({ i: k >= 50 ? '🔥' : '🏃', n: k === 1 ? 'Erstes Training' : `${k} Trainings`, d: 'Einheiten erledigt', v: woDone, of: k });
  if (typeof healthAch === 'function') list.push(...healthAch()); // Bauchumfang, Schritte, Schlaf, Blutdruck
  return list.map(a => {
    const done = a.v >= a.of - 1e-9;
    let prog = Math.max(0, Math.min(1, a.v / a.of));
    if (a.bmi) prog = done ? 1 : Math.max(0, Math.min(1, 1 - (a.bmi[0] - a.bmi[1]) / 10));
    const left = a.kg ? `noch ${num(Math.max(0, a.of - a.v), 1)} kg` : a.cm ? `noch ${num(Math.max(0, a.of - a.v), 1)} cm` : a.pctb ? `${num(Math.min(a.v, 100))} %` : a.bmi ? `BMI ${num(a.bmi[0], 1)}` : `${num(Math.min(a.v, a.of))} / ${a.of}`;
    return Object.assign(a, { done, prog, left });
  });
}

function vFortschritt() {
  const c = calc();
  const pts = [...S.weights].sort((a, b) => a.d.localeCompare(b.d));
  const start = pts.length ? pts[0].w : S.profile.weight, cur = c.w, goal = S.profile.goal;
  const lost = start - cur, total = Math.max(0.1, start - goal), pct = Math.max(0, Math.min(100, lost / total * 100));
  let trend = null;
  if (pts.length >= 2) {
    const days = (parse(pts.at(-1).d) - parse(pts[0].d)) / 864e5;
    if (days >= 7) trend = (pts.at(-1).w - pts[0].w) / days * 7;
  }
  let woDone = 0;
  for (const k in S.workouts) woDone += S.workouts[k].filter(x => x.done && x.type !== 'ruhe').length;
  woDone += (S.acts || []).length;
  const ach = achievements(start, cur, pts, woDone);
  const earned = ach.filter(a => a.done), next = ach.filter(a => !a.done).sort((a, b) => b.prog - a.prog).slice(0, 3);
  // Fortschrittsring
  const R0 = 54, C = 2 * Math.PI * R0;
  const ring = `<svg viewBox="0 0 140 140" class="ring"><circle cx="70" cy="70" r="${R0}" class="rb"/><circle cx="70" cy="70" r="${R0}" class="rf" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg>
    <div class="ringt"><b>${num(pct)}%</b><span>geschafft</span></div>`;
  const msg = pct >= 100 ? '👑 Ziel erreicht – unglaublich stark!' : pct >= 75 ? '🔥 Fast geschafft – der Endspurt läuft!' : pct >= 50 ? '🌓 Mehr als die Hälfte – weiter so!' : lost >= 1 ? '💪 Es geht voran – jedes Kilo zählt!' : '🚀 Der Anfang ist gemacht!';
  // Wochenbilanz: Durchschnitt je Woche, Veränderung zur Vorwoche
  const byWeek = {};
  for (const p of pts) (byWeek[weekKey(parse(p.d))] = byWeek[weekKey(parse(p.d))] || []).push(p.w);
  const weeks = Object.keys(byWeek).sort().map(k => ({ k, avg: byWeek[k].reduce((a, b) => a + b, 0) / byWeek[k].length }));
  const wrows = weeks.slice(-8).map((w, i, arr) => {
    const prev = i ? arr[i - 1] : weeks[weeks.indexOf(w) - 1];
    const d = prev ? w.avg - prev.avg : null;
    const cls = d == null ? '' : d < -0.05 ? 'down' : d > 0.05 ? 'up' : 'flat';
    const wdo = (S.workouts[w.k] || []).filter(x => x.done && x.type !== 'ruhe').length;
    return `<div class="wrow"><span class="wk">KW ${kw(parse(w.k))}</span><span class="wv">${num(w.avg, 1)} kg</span>
      <span class="chip ${cls}">${d == null ? 'Start' : (d < 0 ? '▼ ' : d > 0 ? '▲ ' : '● ') + num(Math.abs(d), 1) + ' kg'}</span><span class="wt">${wdo ? '🏃 ' + wdo : ''}</span></div>`;
  }).reverse().join('');
  return `<h1>📈 Dein Fortschritt</h1>
  <div class="card herocard">
    <div class="ringwrap">${ring}</div>
    <div class="herotxt">
      <div class="big">${lost >= 0 ? '−' : '+'}${num(Math.abs(lost), 1)} kg</div>
      <div class="sub">${lost >= 0 ? 'abgenommen' : 'seit Start'} · noch <b>${num(Math.max(0, cur - goal), 1)} kg</b> bis ${num(goal, 1)} kg</div>
      <div class="msg">${msg}</div>
      <div class="kv"><span>🎯 ${goalRange()}</span>${trend != null ? `<span>${trend <= 0 ? '📉' : '📈'} ${num(trend, 2)} kg/Woche</span>` : ''}</div>
    </div>
  </div>
  <div class="stats pretty">
    ${stat(num(start, 1) + ' kg', 'Start')}
    ${stat(num(cur, 1) + ' kg', 'Aktuell')}
    ${stat(num(c.bmi, 1), 'BMI · ' + bmiLabel(c.bmi))}
    ${stat(woDone, 'Trainings erledigt')}
  </div>
  <div class="card"><h2>Gewichtsverlauf</h2>${chart()}</div>
  <div class="card"><div class="row spread"><h2 style="margin:0">🏅 Erfolge</h2><span class="small muted">${earned.length} von ${ach.length}</span></div>
    ${next.length ? `<p class="small muted" style="margin:10px 0 6px">Als Nächstes:</p><div class="nextlist">${next.map(a => `<div class="nexta"><span class="bi">${a.i}</span><div class="nb"><b>${a.n}</b><span class="small muted">${a.d}</span><div class="bar"><div style="width:${Math.round(a.prog * 100)}%"></div></div></div><span class="small nl">${a.left}</span></div>`).join('')}</div>` : ''}
    <div class="badges">${ach.map(a => `<div class="badge ${a.done ? 'on' : ''}" title="${a.d}"><span class="bi">${a.i}</span><span class="bn">${a.n}</span></div>`).join('')}</div>
  </div>
  ${suppStatsCard()}
  <div class="card linkcard" data-tab="gesundheit">❤️ <b>Gesundheit</b> <span class="small muted">– Bauchumfang, Schlaf, Schritte, Blutdruck, Blutwerte, Fotos ›</span></div>
  <div class="grid">
    <div class="card">
      <h2>⚖️ Gewicht eintragen</h2>
      ${weightForm()}
      <p class="small muted">Am besten morgens nach dem Aufstehen wiegen. Gewicht schwankt täglich um 1–2 kg (Wasser, Salz) – entscheidend ist der Trend über Wochen.</p>
    </div>
    <div class="card">
      <h2>📆 Wochenbilanz</h2>
      ${wrows || '<p class="muted small">Noch keine Einträge.</p>'}
      ${pts.length ? `<details style="margin-top:10px"><summary>Alle Einträge (${pts.length})</summary><table class="t">
      ${[...pts].reverse().slice(0, 30).map(p => `<tr><td>${parse(p.d).toLocaleDateString('de-DE')}</td><td>${num(p.w, 1)} kg</td><td class="n"><button class="btn icon danger" data-act="delW" data-k="${p.d}" title="Löschen">✕</button></td></tr>`).join('')}</table></details>` : ''}
    </div>
  </div>`;
}
// Kalenderwoche nach ISO 8601
function kw(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn);
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
}

/* ---------- Einstellungen: Übersicht mit Untermenüs ---------- */
let psec = null; // geöffneter Bereich (null = Übersicht)
const PSECS = [
  ['me', '👤', 'Körperdaten & Ziel', () => `${num(currentWeight(), 1)} kg → ${num(S.profile.goal, 1)} kg · ${num(calc().target)} kcal/Tag`],
  ['food', '🥗', 'Ernährung & Einkauf', () => [S.profile.persons > 1 ? `${S.profile.persons} Personen` : '1 Person', S.profile.tm6 && 'Thermomix', S.profile.quick && 'Schnell', S.profile.med && 'Mediterran', S.profile.kids && 'Kinder', S.profile.mealprep && 'Meal-Prep'].filter(Boolean).join(' · ')],
  ['train', '💪', 'Training', () => `${(S.profile.trainDays || []).length}× pro Woche · ${S.profile.level === 'fort' ? 'Fortgeschritten' : 'Einsteiger'}`],
  ['supp', '💊', 'Supplements & Wasser', () => (suppList().length ? suppList().map(s => s.i).join(' ') : 'noch nichts ausgewählt')],
  ['health', '❤️', 'Gesundheitsdaten', () => H_MODS.filter(([k]) => hOn(k)).map(m => m[1]).join(' ')],
  ['feast', '🎉', 'Genusstage & Feiern', () => { const n = (S.feasts || []).length; return n ? `${n} eingetragen` : 'Feiertage, Geburtstage …'; }],
  ['packs', '📚', 'Rezeptpakete', () => { const n = (S.packs || []).reduce((a, p) => a + (p.count || 0), 0); return n ? `${(S.packs || []).length} Paket(e) · ${n} Rezepte` : 'eigene Kochbücher importieren'; }],
  ['share', '👥', 'Haushalt & meine Geräte', () => { const F = window.FPSync; return [F && F.code ? `Haushalt verbunden (${Math.max(1, memberNames().length)} Pers.)` : 'kein Haushalt', F && F.personal && F.personal.code ? 'Geräte verbunden' : ''].filter(Boolean).join(' · '); }],
  ['voice', '🗣️', 'Stimme fürs Training', () => (localStorage.getItem('fitplan_voice') || 'system') === 'system' ? 'Handy-Stimme' : 'eigene Auswahl'],
  ['data', '💾', 'Daten & Backup', () => 'Backup speichern / laden'],
];
function profileHead(mode) {
  if (mode === 'all') return '<img class="welcomelogo" src="images/logo-leo.jpg" alt="Leo"><p class="tagline">werde ein geschmeidiger Leopard</p><h1 style="text-align:center">Willkommen bei Leo!</h1>';
  if (mode === 'menu') return `<h1>⚙️ Einstellungen</h1>`;
  const s = PSECS.find(x => x[0] === mode) || PSECS[0];
  return `<button class="btn back" data-act="psecBack">‹ Einstellungen</button><h1>${s[1]} ${s[2]}</h1>`;
}
function settingsMenu() {
  let sub = k => { try { return PSECS.find(x => x[0] === k)[3](); } catch (e) { return ''; } };
  const group = (title, keys) => `<div class="smenu"><div class="smh">${title}</div>${keys.map(k => { const s = PSECS.find(x => x[0] === k);
    return `<button class="smi" data-act="psec" data-k="${k}"><span class="smic">${s[1]}</span><span class="smt"><b>${s[2]}</b><span>${sub(k)}</span></span><span class="smc">›</span></button>`; }).join('')}</div>`;
  return `<div class="profchip"><span class="pav">${(S.profile.name || '🙂').slice(0, 1).toUpperCase()}</span><div><b>${S.profile.name || 'Mein Profil'}</b><div class="small muted">${num(calc().target)} kcal/Tag · BMI ${num(calc().bmi, 1)}</div></div></div>
    ${group('Ich', ['me', 'train', 'supp', 'health'])}
    ${group('Essen & Planung', ['food', 'feast', 'packs'])}
    ${group('App', ['share', 'voice', 'data'])}`;
}
function vProfil() {
  const p = S.profile || Object.assign({ sex: 'm', age: 40, height: 178, weight: 100, goal: 85, activity: 1.2, rate: 0.5, diet: 'alles', meals: 3, mealprep: false, trainDays: [0, 2, 4], level: 'ein', cardio: 'gehen', shopDays: [5] }, S.hh || {});
  const sd = (p.shopDays || [5]).map(Number);
  const sel = (name, options, val) => `<select name="${name}">${options.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  let result = '';
  if (S.profile) {
    const c = calc();
    result = `<div class="card"><h2>Deine Werte</h2><div class="stats">
      ${stat(num(c.bmi, 1), 'BMI · ' + bmiLabel(c.bmi))}
      ${stat(num(c.bmr) + ' kcal', 'Grundumsatz')}
      ${stat(num(c.tdee) + ' kcal', 'Gesamtumsatz (Alltag)')}
      ${stat(num(c.target) + ' kcal', 'Tagesziel')}
      ${stat(c.protein + ' g', 'Eiweiß/Tag')}
      ${stat(goalRange(), 'Ziel voraussichtlich')}
    </div>
    <p class="small muted" style="margin-bottom:0">Defizit ca. ${num(c.realDeficit)} kcal/Tag. Training kommt als Bonus dazu – die Kalorien musst du nicht „zurückessen“.
    Die Prognose wird Woche für Woche mit sinkendem Bedarf berechnet; der spätere Wert rechnet einen realistischen Puffer ein (der Körper passt sich an, Feiertage, Alltag). Plateaus von 1–3 Wochen sind normal.</p></div>`;
  }
  const saveBtn = S.profile ? '<div class="row" style="margin-top:12px"><button class="btn primary" data-stay="1">💾 Speichern</button></div>' : '';
  const chips = (name, sel) => `<div class="chips">${DAYS.map((d, i) => `<label><input type="checkbox" name="${name}" value="${i}" ${sel.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div>`;
  const mode = !S.profile ? 'all' : (psec || 'menu'), sx = k => (mode === 'all' || mode === k ? '' : ' hid');
  return `${profileHead(mode)}
  ${S.profile ? '' : '<div class="card info">Gib ein paar Daten ein – daraus berechnet die App dein Kalorienziel, einen Wochen-Ernährungsplan mit Einkaufsliste und einen Trainingsplan. Alle Daten bleiben nur auf diesem Gerät.</div>'}
  <div class="${sx('me')}">${result}</div>
  ${mode === 'menu' ? settingsMenu() : ''}
  <form id="pform">
    <div class="card${sx('me')}"><h2>Körperdaten & Ziel <span class="small muted">· persönlich</span></h2><div class="form-grid">
      <label class="f">Name (für den Haushalt)<input name="name" maxlength="30" value="${String(p.name || '').replace(/"/g, '')}" placeholder="z. B. Tobias"></label>
      <label class="f">Geschlecht ${sel('sex', [['m', 'männlich'], ['w', 'weiblich']], p.sex)}</label>
      <label class="f">Alter (Jahre)<input type="number" name="age" min="16" max="99" value="${p.age}" inputmode="numeric" required></label>
      <label class="f">Größe (cm)<input type="number" name="height" min="120" max="230" value="${p.height}" inputmode="numeric" required></label>
      <label class="f">Gewicht heute (kg)<input type="number" name="weight" step="0.1" min="35" max="350" value="${S.profile ? currentWeight() : p.weight}" inputmode="decimal" required></label>
      <label class="f">Zielgewicht (kg)<input type="number" name="goal" step="0.1" min="35" max="300" value="${p.goal}" inputmode="decimal" required></label>
      <label class="f">Alltagsaktivität ${sel('activity', ACTIVITY, p.activity)}</label>
      <label class="f">Abnehm-Tempo ${sel('rate', RATES, p.rate)}</label>
    </div>${saveBtn}</div>
    <div class="card${sx('food')}"><h2>Ernährung & Einkauf <span class="small muted">· gilt für den ganzen Haushalt</span></h2><div class="form-grid">
      <label class="f">Ernährungsweise ${sel('diet', [['alles', 'Mischkost (mit Fleisch & Fisch)'], ['veg', 'Vegetarisch']], p.diet)}</label>
      <label class="f">Mahlzeiten pro Tag ${sel('meals', [[3, '3 Mahlzeiten'], [4, '3 Mahlzeiten + 1 Snack']], p.meals)}</label>
      <label class="f">Fleisch pro Woche ${sel('meat', [['dge', 'max. 300 g (DGE-Empfehlung)'], ['mittel', 'max. 600 g'], ['frei', 'keine Begrenzung']], p.meat || 'dge')}</label>
      <label class="f">Meal-Prep ${sel('mealprep', [['0', 'Nein – täglich frisch'], ['1', 'Ja – Mittagessen für 2 Tage vorkochen']], p.mealprep ? '1' : '0')}</label>
      <label class="f">Personen im Haushalt ${sel('persons', [1, 2, 3, 4, 5, 6].map(n => [n, n === 1 ? '1 Person' : `${n} Personen`]), p.persons || 1)}</label>
      <label class="f">Frühstück ${sel('breakfast', [['abwechslung', 'Abwechslungsreich'], ['gleich', 'Meist gleich (Mo–Fr)']], p.breakfast || 'abwechslung')}</label>
      <label class="f">Lieblingsfrühstück ${sel('breakfastId', RECIPES.filter(r => r.t === 'fruehstueck' && (isMuesli(r) || r.mine || r.id === (p.breakfastId || 'f8'))).map(r => [r.id, (r.mine ? '🏠 ' : '') + r.n]), p.breakfastId || 'f8')}
        ${S.profile ? '<span class="row" style="margin-top:6px;gap:6px"><button type="button" class="btn" data-act="findBreakfast">🔍 Anderes suchen</button><button type="button" class="btn" data-act="myBreakfast">＋ Eigenes</button></span>' : ''}</label>
      <label class="f">Gesunder Kuchen (Sonntag) ${sel('cake', [['zwei', 'Alle 2 Wochen'], ['woche', 'Jede Woche'], ['nie', 'Nie']], p.cake || 'zwei')}</label>
      <label class="f">Thermomix TM6 ${sel('tm6', [['0', 'Nein'], ['1', 'Ja – mind. 4 TM-Rezepte pro Woche']], p.tm6 ? '1' : '0')}</label>
      <label class="f">Schnell & einfach ${sel('quick', [['0', 'Normal'], ['1', 'Bevorzugen – täglich 1 Hauptgericht schnell (≤ 20 Min., ≤ 5 Zutaten) oder ohne Kochen']], p.quick ? '1' : '0')}</label>
      <label class="f">Mediterrane Küche ${sel('med', [['0', 'Normal'], ['1', 'Bevorzugen (Olivenöl, Gemüse, Hülsenfrüchte, Fisch, Feta …)']], p.med ? '1' : '0')}</label>
      <label class="f">Kinderfreundliche Gerichte ${sel('kids', [['0', 'Normal'], ['1', 'Bevorzugen & markieren 🧒']], p.kids ? '1' : '0')}</label>
      <label class="f">Tofu-Gerichte ${sel('tofu', [['0', 'Nein, nicht einplanen'], ['1', 'Ja, dürfen vorkommen']], p.tofu ? '1' : '0')}</label>
    </div>
    <p class="small muted">An welchen Tagen gehst du einkaufen? Die Einkaufsliste deckt jeweils die Tage bis zum nächsten Einkauf ab.</p>
    ${chips('sd', sd)}
    ${saveBtn}
    </div>
    <div class="card${sx('train')}"><h2>Training <span class="small muted">· persönlich</span></h2>
      <p class="small muted">An welchen Tagen kannst du trainieren?</p>
      ${chips('td', p.trainDays.map(Number))}
      <div class="form-grid" style="margin-top:12px">
        <label class="f">Fitness-Level ${sel('level', [['ein', 'Einsteiger / lange nichts gemacht'], ['fort', 'Etwas Erfahrung / regelmäßig aktiv']], p.level)}</label>
        <label class="f">Lieblings-Ausdauersport ${sel('cardio', [['gehen', '🚶 Zügiges Gehen'], ['rad', '🚴 Radfahren / Ergometer'], ['schwimmen', '🏊 Schwimmen'], ['cardio', '🏃 Laufen / Crosstrainer']], p.cardio)}</label>
        <label class="f">HIIT 1× pro Woche ${sel('hiit', [['0', 'Nein'], ['1', 'Ja – kurz & intensiv 🔥']], p.hiit ? '1' : '0')}</label>
        <label class="f">Pilates 1× pro Woche ${sel('pil', [['0', 'Nein'], ['1', 'Ja – Rumpf & Haltung 🤸']], p.pilates ? '1' : '0')}</label>
      </div>
      <h3 style="margin-top:14px">🏐 Feste Sporttermine</h3>
      <p class="small muted">Zählen als Trainingstage – Kraft & Ausdauer werden auf die übrigen Tage verteilt.</p>
      <p class="small" style="margin:6px 0 4px">Hallenvolleyball (Training):</p>${chips('vb', (p.vbDays || []).map(Number))}
      <p class="small" style="margin:10px 0 4px">Beachvolleyball:</p>${chips('bv', (p.beachDays || []).map(Number))}
      <div class="form-grid" style="margin-top:10px"><label class="f">Saison ${sel('season', [['1', 'Automatisch: Beach Mai–Sep, Halle Okt–Apr'], ['0', 'Ganzjährig wie eingetragen']], p.season === false ? '0' : '1')}</label></div>
      ${saveBtn}
    </div>
    <div class="row${S.profile ? ' hid' : ''}"><button class="btn primary">Los geht’s – Pläne erstellen</button></div>
  </form>
  <div class="card note${sx('me')}" style="margin-top:14px">⚠️ Alle Werte sind Richtwerte und ersetzen keine ärztliche Beratung. Bei einem BMI über 35, Gelenk-, Herz-Kreislauf-Problemen, Diabetes oder Medikamenten bitte vor dem Trainingsstart kurz mit dem Hausarzt sprechen.</div>
  <div class="${sx('share')}">${syncCard()}${myDevicesCard()}</div>
  <div class="${sx('packs')}">${S.profile ? packsCard() : ''}</div>
  <div class="${sx('feast')}">${S.profile ? vFeasts() : ''}</div>
  <div class="${sx('supp')}">${S.profile ? suppSettingsCard() : ''}</div>
  <div class="${sx('health')}">${S.profile ? healthSettingsCard() : ''}</div>
  <div class="${sx('voice')}">${S.profile ? voiceCard() : ''}</div>
  <div class="card${sx('data')}"><h2>Daten & Backup</h2><div class="row">
    ${S.profile ? '<button class="btn" data-act="export">⬇️ Backup speichern</button>' : ''}
    <label class="btn">⬆️ Backup laden<input type="file" id="importFile" accept=".json,application/json" hidden></label>
    ${S.profile ? '<button class="btn danger" data-act="reset">Alles löschen</button>' : ''}
  </div><p class="small muted" style="margin-bottom:0">Daten werden nur auf diesem Gerät gespeichert. Mit „Backup speichern“ und „Backup laden“ kannst du deine Daten z. B. vom PC aufs Handy übertragen.</p></div>`;
}

/* ---------- Seiten aus dem ☰-Menü ---------- */
const vGesundheit = () => `<p class="small muted" style="margin-top:-6px">Persönlich – nur auf deinen eigenen Geräten.</p>${healthStatsCards() || `<div class="card">Alle Gesundheitsdaten sind ausgeschaltet. <button class="btn" data-act="gosettings" data-k="health">Auswählen</button></div>`}`;
const vArzt = () => `<p class="small muted" style="margin-top:-6px">Persönlich – nur auf deinen eigenen Geräten.</p>${docsCard()}${vaccCard()}`;
// Rezeptbuch zum Schmökern: Kacheln mit Foto, Suche, Filter, ⭐ direkt auf der Kachel
const RB = { type: 'alle', q: '', fav: false, flt: '', theme: '', limit: 40 };
const hasIng = (r, keys) => r.ing.some(([k]) => keys.includes(k));
const RB_THEMES = [
  ['pasta', '🍝 Pasta', r => /nudel|pasta|spaghetti|lasagne|penne|makkaroni|gnocchi|tagliatelle|linguine/i.test(r.n) || hasIng(r, ['nudeln', 'vknudeln', 'lasagne'])],
  ['huhn', '🍗 Hähnchen & Pute', r => hasIng(r, ['haehnchen', 'pute', 'putefilet'])],
  ['fisch', '🐟 Fisch & Meeresfrüchte', r => hasIng(r, ['lachs', 'seelachs', 'thunfisch', 'garnelen', 'hering', 'raeucherlachs'])],
  ['fleisch', '🥩 Rind, Hack & Co.', r => hasIng(r, ['rind', 'rinderhack', 'schwein', 'lamm', 'speck', 'salami', 'gans'])],
  ['huelsen', '🫘 Hülsenfrüchte', r => hasIng(r, ['linsen', 'kichererbsen', 'kidney', 'schwarzebohnen', 'weissebohnen', 'erbsen', 'trockenbohnen'])],
  ['suppe', '🍲 Suppen & Eintöpfe', r => /suppe|eintopf|pot\b|chili|gulasch|ramen/i.test(r.n)],
  ['salat', '🥗 Salate & Bowls', r => /salat|bowl/i.test(r.n)],
  ['auflauf', '🧀 Aufläufe & Ofen', r => /auflauf|gratin|lasagne|ofen|blech|überbacken|quiche|tarte/i.test(r.n)],
  ['asia', '🍛 Curry & Asia', r => /curry|asia|thai|indisch|wok|teriyaki|\bdal\b|masala|tikka|sushi|poke|kimchi|ramen|satay/i.test(r.n) || hasIng(r, ['currypaste', 'kokosmilch'])],
  ['brot', '🥪 Brot, Wraps & Pizza', r => /wrap|brot|toast|sandwich|stulle|burger|quesadilla|pizza|flammkuchen|focaccia/i.test(r.n) || hasIng(r, ['wrap'])],
];
const RB_TYPES = [['alle', 'Alle'], ['fruehstueck', '🌅 Frühstück'], ['mittag', '🍽️ Mittag'], ['abend', '🌙 Abend'], ['snack', '🍎 Snacks'], ['kuchen', '🍰 Kuchen'], ['beilage', '🥗 Beilagen'], ['drink', '🥤 Drinks'], ['genuss', '🍷 Genuss']];
const RB_FLT = [['', 'Alle Arten'], ['healthy', '💚 Besonders gesund'], ['quick', '⚡ Schnell & einfach'], ['tm', 'TM Thermomix'], ['med', '🫒 Mediterran'], ['kid', '🧒 Kinder'], ['veg', '🌱 Vegetarisch'], ['ban', '🚫 Ausgeschlossene']];
function rbList() {
  const words = RB.q.toLowerCase().split(/\s+/).filter(Boolean);
  return RECIPES.filter(r => {
    if (S.profile.diet === 'veg' && !r.veg) return false;
    if (RB.type === 'kuchen' ? !r.cake : RB.type !== 'alle' && (r.t !== RB.type || r.cake)) return false;
    if (RB.fav && !S.fav[r.id]) return false;
    if (RB.theme && !RB_THEMES.find(t => t[0] === RB.theme)[2](r)) return false;
    if (RB.flt === 'ban' ? !S.ban[r.id] : S.ban[r.id] && RB.flt !== '') return false;
    if (RB.flt && RB.flt !== 'ban' && !({ healthy: r.healthy, quick: isQuick(r), tm: TM_STEPS[r.id], med: isMed(r), kid: isKid(r), veg: r.veg })[RB.flt]) return false;
    if (words.length) { const hay = (r.n + ' ' + r.ing.map(([k]) => ING[k] ? ING[k].n : k).join(' ') + ' ' + (r.src || r.packName || '')).toLowerCase(); if (!words.every(w => hay.includes(w))) return false; }
    return true;
  }).sort((a, b) => (S.fav[b.id] ? 1 : 0) - (S.fav[a.id] ? 1 : 0) || a.n.localeCompare(b.n, 'de'));
}
function rbGrid() {
  const list = rbList(), shown = list.slice(0, RB.limit);
  return `<div class="small muted" style="margin:2px 0 8px">${list.length} Rezepte${RB.fav ? ' · nur Favoriten' : ''}</div>
    <div class="ggrid">${shown.map(r => `<div class="gtile rtile ${S.ban[r.id] ? 'banned' : ''}">
      <button class="rimg" data-act="recipeView" data-id="${r.id}">${thumb(r, 'gimg')}</button>
      <button class="rstar ${S.fav[r.id] ? 'on' : ''}" data-act="fav" data-id="${r.id}" aria-label="Favorit">${S.fav[r.id] ? '★' : '☆'}</button>
      <button class="rtxt" data-act="recipeView" data-id="${r.id}"><span class="gn">${r.n}</span>
        <span class="gk">${num(nut(r).k)} kcal${r.cake ? '/Stück' : ''} · ${r.min} Min.${r.veg ? ' · 🌱' : ''}${TM_STEPS[r.id] ? ' · TM' : ''}</span></button></div>`).join('') || '<p class="small muted">Nichts gefunden – andere Suche oder Filter probieren.</p>'}</div>
    ${list.length > shown.length ? `<div class="row" style="justify-content:center;margin-top:12px"><button class="btn" data-act="rbmore">Weitere ${Math.min(40, list.length - shown.length)} anzeigen</button></div>` : ''}`;
}
const vRezepte = () => `<div class="card rbbar">
    <input type="search" id="rbq" value="${RB.q.replace(/"/g, '')}" placeholder="Suchen: Name oder Zutat, z. B. Lachs, Linsen …" autocomplete="off" style="width:100%">
    <div class="chips rbchips">${RB_TYPES.map(([k, l]) => `<button class="chipbtn ${RB.type === k ? 'on' : ''}" data-act="rbtype" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="chips rbchips rbthemes"><button class="chipbtn ${!RB.theme ? 'on' : ''}" data-act="rbtheme" data-k="">✨ Alle Themen</button>${RB_THEMES.map(([k, l]) => `<button class="chipbtn ${RB.theme === k ? 'on' : ''}" data-act="rbtheme" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:8px"><select id="rbflt" style="flex:1">${RB_FLT.map(([k, l]) => `<option value="${k}" ${RB.flt === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn ${RB.fav ? 'on' : ''}" data-act="rbfav">⭐ Nur Favoriten</button></div>
  </div>
  <p class="small muted">⭐ Favoriten werden <b>deutlich öfter</b> eingeplant (ein paar Favoriten → fast jede Woche einer), 🚫 ausgeschlossene gar nicht mehr. Antippen öffnet das Rezept. Neu gesetzte Favoriten wirken ab der nächsten neu gewürfelten Woche.</p>
  <div id="rbgrid">${rbGrid()}</div>`;
document.addEventListener('input', e => { if (e.target.id === 'rbq') { RB.q = e.target.value; RB.limit = 40; $('#rbgrid').innerHTML = rbGrid(); } });
document.addEventListener('change', e => { if (e.target.id === 'rbflt') { RB.flt = e.target.value; RB.limit = 40; $('#rbgrid').innerHTML = rbGrid(); } });
// Genuss-Seite: eingetragene Feste + Genuss-Rezepte zum Stöbern + Tipps
let gFilter = 'alle';
const G_CATS = [['alle', '✨ Alle'], ['pizza', '🍕 Pizza & Flammkuchen', /pizza|flammkuchen/i], ['burger', '🍔 Burger & Co.', /burger|sandwich|pulled|hot ?dog|toast/i],
  ['grill', '🔥 Grill & Steak', /steak|rib|bistecca|grill|spareribs|bbq|barbecue|braten/i], ['suess', '🍰 Süßes', /schoko|kuchen|dessert|eis|s.mores|banan|muffin|waffel|pfannkuchen|kaiserschmarrn|tiramisu|creme|crème|mousse|torte|keks|plätzchen|stollen/i]];
const gCat = r => (G_CATS.slice(1).find(c => c[2].test(r.n)) || ['sonst'])[0];
function genussCard() {
  const list = RECIPES.filter(r => r.t === 'genuss' && !S.ban[r.id] && (S.profile.diet !== 'veg' || r.veg)).sort((a, b) => (S.fav[b.id] ? 1 : 0) - (S.fav[a.id] ? 1 : 0) || a.n.localeCompare(b.n, 'de'));
  const shown = gFilter === 'alle' ? list : list.filter(r => gCat(r) === gFilter);
  const cats = G_CATS.filter(([k]) => k === 'alle' || list.some(r => gCat(r) === k));
  return `<div class="card"><h2>🍽️ Genuss-Rezepte <span class="small muted">· ${list.length}</span></h2>
    <p class="small muted">Für Feiertage, Grillabende und Pizza-Abende – diese Gerichte plant die App nicht in den Abnehm-Plan ein.</p>
    <div class="chips gchips">${cats.map(([k, l]) => `<button class="chipbtn ${gFilter === k ? 'on' : ''}" data-act="gfilter" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="ggrid">${shown.map(r => `<button class="gtile" data-act="recipeView" data-id="${r.id}">${thumb(r, 'gimg')}
      <span class="gn">${S.fav[r.id] ? '⭐ ' : ''}${r.n}</span><span class="gk">${num(nut(r).k)} kcal · ${r.min} Min.</span></button>`).join('') || '<p class="small muted">Keine Rezepte in dieser Kategorie.</p>'}</div></div>`;
}
const genussTips = () => `<div class="card gtips"><h2>💡 Genießen ohne schlechtes Gewissen</h2><ul>
  <li><b>Ein Genusstag macht nichts kaputt.</b> Entscheidend ist der Durchschnitt der Woche – danach einfach normal weiter nach Plan.</li>
  <li><b>Tagsüber leicht & eiweißreich</b> (z. B. Skyr, Eier, Salat mit Hähnchen) – dann bleibt am Abend Spielraum.</li>
  <li><b>Erst Eiweiß und Gemüse</b>, dann Pizza oder Nudeln – das sättigt und bremst den Blutzucker.</li>
  <li><b>Bewusst genießen:</b> langsam essen, kleiner Teller, beim Nachschlag kurz 10 Minuten warten.</li>
  <li><b>Getränke zählen mit:</b> Wasser zwischendurch, Alkohol in Maßen (1 Glas ≈ 120 kcal).</li>
  <li><b>Am Tag danach:</b> viel trinken, Spaziergang – die Waage zeigt oft 1–2 kg mehr, das ist Wasser, kein Fett.</li></ul></div>`;
const vFeste = () => `${vFeasts()}${genussCard()}${genussTips()}`;
const vHaushalt = () => `${syncCard()}${myDevicesCard()}`;
const VIEWS = { heute: vHeute, ernaehrung: vErnaehrung, einkauf: vEinkauf, training: vTraining, fortschritt: vFortschritt, zyklus: vZyklus, profil: vProfil,
  gesundheit: vGesundheit, arzt: vArzt, rezepte: vRezepte, feste: vFeste, haushalt: vHaushalt };
// Untere Leiste: die täglichen Bereiche, jeweils mit eigener dezenter Farbe
const TABS = [['heute', 'Heute', '🏠', '#a8ee0c'], ['ernaehrung', 'Essen', '🥗', '#a8ee0c'], ['einkauf', 'Einkauf', '🛒', '#a8ee0c'], ['training', 'Training', '💪', '#a8ee0c'], ['fortschritt', 'Verlauf', '📈', '#a8ee0c']];
// ☰-Menü: seltener genutzte Bereiche (Platz für Erweiterungen)
const DRAWER = [
  ['zyklus', '🌸', 'Zyklus', '#e8789f', () => isWoman()],
  ['gesundheit', '❤️', 'Gesundheit', '#a8ee0c', () => true],
  ['arzt', '🩺', 'Arzttermine & Impfungen', '#a8ee0c', () => true],
  ['rezepte', '📖', 'Rezeptbuch', '#a8ee0c', () => true],
  ['feste', '🎉', 'Genusstage & Feiern', '#a8ee0c', () => true],
  ['haushalt', '👥', 'Haushalt & Geräte', '#a8ee0c', () => true],
];
const PAGE_TITLES = Object.fromEntries([...TABS.map(t => [t[0], t[1]]), ...DRAWER.map(d => [d[0], d[2]]), ['profil', 'Einstellungen']]);
const pageColor = () => (TABS.find(t => t[0] === tab) || DRAWER.find(d => d[0] === tab) || [, , , '#a8ee0c'])[3];
function drawerHtml() {
  const p = S.profile, F = window.FPSync;
  return `<div class="dpanel" role="dialog" aria-label="Menü"><img class="dlogo" src="images/logo-leo.jpg" alt="Leo"><div class="dtag" style="text-align:center;padding-bottom:12px">werde ein geschmeidiger Leopard</div>
    <div class="dhead"><span class="pav">${p ? (p.name || '🙂').slice(0, 1).toUpperCase() : '🙂'}</span><div><b>${p ? p.name || 'Mein Profil' : 'Leo'}</b>
      <div class="small muted">${F && F.code ? '👥 Haushalt verbunden' : 'kein Haushalt verbunden'}</div></div></div>
    <div class="dsec">Mehr Bereiche</div>
    ${DRAWER.filter(d => d[4]()).map(([k, i, n, c]) => `<button class="ditem ${tab === k ? 'on' : ''}" data-tab="${k}" style="--c:${c}"><span class="dic">${i}</span>${n}</button>`).join('')}
    <div class="dfoot"><button class="ditem" data-act="gosettings" style="--c:#a8ee0c"><span class="dic">⚙️</span>Einstellungen</button></div></div>`;
}
function openDrawer(open) {
  const d = $('#drawer'); if (open) d.innerHTML = drawerHtml();
  d.classList.toggle('open', open); d.setAttribute('aria-hidden', open ? 'false' : 'true'); document.body.classList.toggle('noscroll', open);
}

// Bereits geplante Tofu-Gerichte (ab heute) austauschen, solange Tofu nicht gewünscht ist
function purgeTofu() {
  if (!S.profile || S.profile.tofu) return false;
  const t = iso(today()); let n = 0;
  for (const wk of Object.keys(S.meals)) S.meals[wk].days.forEach((day, i) => {
    const d = addDays(parse(wk), i); if (iso(d) < t) return;
    for (const mt of MEALTYPES) { const r = RECIPES.find(x => x.id === day[mt.id]); if (r && hasTofu(r)) { const nx = nextRecipe(mt.id, r.id, S.meals[wk].days, d); if (nx !== r.id && !hasTofu(R(nx))) { day[mt.id] = nx; n++; } } }
  });
  return n > 0;
}
function render() {
  if (tab === 'zyklus' && !isWoman()) tab = S.profile ? 'heute' : 'profil';
  if (purgeTofu()) save();
  if (!VIEWS[tab]) tab = 'heute';
  $('#nav').innerHTML = TABS.map(([id, n, i, c]) =>
    `<button class="${tab === id ? 'on' : ''}" data-tab="${id}" style="--c:${c}" ${!S.profile ? 'disabled' : ''}><span>${i}</span>${n}</button>`).join('');
  $('#apptitle').innerHTML = `<img class="amini" src="images/logo-mini.png" alt="">${S.profile ? (PAGE_TITLES[tab] || 'Leo') : 'Leo'}`;
  document.body.style.setProperty('--pc', pageColor());
  document.body.classList.toggle('nosetup', !S.profile);
  $('#view').innerHTML = VIEWS[tab]();
}
function go(t) { openDrawer(false); if (t === 'profil' && tab !== 'profil') psec = null; tab = t; week = weekKey(new Date()); period = null; render(); window.scrollTo(0, 0); }

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 4500);
}

/* ---------- Rezept-Detail ---------- */
let modalCtx = null; // { date, type, id }
function openRecipe(ctx) {
  modalCtx = ctx;
  const r = R(ctx.date ? mealDay(parse(ctx.date))[ctx.type] : ctx.id);
  const type = r.t, f = S.profile ? factorFor(r, type) : 1, n = nut(r, f);
  const mt = MEALTYPES.find(m => m.id === type) || { genuss: { icon: '🍷', n: 'Genuss' }, beilage: { icon: '🥗', n: 'Beilage' }, drink: { icon: '🥤', n: 'Getränk' } }[type] || { icon: '🍽️', n: 'Rezept' };
  const date = ctx.date ? parse(ctx.date) : null;
  const alts = ctx.date ? pool(type).filter(x => x.id !== r.id)
    .sort((a, b) => (S.fav[b.id] ? 1 : 0) - (S.fav[a.id] ? 1 : 0) || a.n.localeCompare(b.n))
    .map(x => `<button class="alt" data-act="choose" data-id="${x.id}">${thumb(x, 'thumb sm')}
      <span class="altt"><span>${S.fav[x.id] ? '⭐ ' : ''}${isTM(x) ? '<span class="tag tm">TM</span> ' : ''}${x.n}</span>
      <span class="muted small">${num(nut(x, factorFor(x, type)).k)} kcal · ${x.min} Min. · ${x.ing.length} Zutaten ${groupIcons(x)}${x.veg ? '🌱' : ''}</span></span></button>`).join('') : '';
  const ph = r.img ? { own: true } : hasPhoto(r.id) ? PHOTOS[r.id] : null, tm = isTM(r);
  // Zutatenmengen: × Personen, bei Meal-Prep doppelt (heute + morgen)
  const pers = S.profile ? persons() : 1, prep = date && prepInfo(date, type) === 'cook2' ? 2 : 1;
  const mult = r.cake ? r.batch : pers * prep;
  const tf = r.cake ? r.batch : (S.profile ? totalFactor(r, type) : 1) * prep; // Gesamtmenge = Portionen aller (je nach Kalorienziel)
  const portionsLabel = r.cake ? `(ganzer Kuchen = ${r.batch} Stück)` : mult === 1 ? '(1 Portion)' : `(${mult} Portionen: ${pers > 1 ? pers + ' Personen' : '1 Person'}${prep > 1 ? ' × 2 Tage' : ''})`;
  const ck = COOKIDOO[r.id];
  const ckLink = ck ? `<a class="btn primary cookidoo" href="${ck.r ? `https://cookidoo.de/recipes/recipe/de-DE/${ck.r}` : `https://cookidoo.de/search/de-DE?query=${encodeURIComponent(ck.q)}`}" target="_blank" rel="noopener">🍲 ${ck.r ? 'In Cookidoo öffnen' : 'In Cookidoo suchen'}${ck.mine ? ' – aus deinen Rezepten' : ''}</a>
    <p class="small muted">${ck.r ? `„${ck.n}“ – ` : ''}mit Guided Cooking am TM6. Über das Kalender-Symbol in Cookidoo kannst du es in deinen Cookidoo-Wochenplan legen. Für deine Portionsgröße gelten die Mengen oben.</p>` : '';
  $('#modal').innerHTML = `<div class="box" role="dialog" aria-modal="true">
    ${ph ? `<div class="hero"><img src="${photoSrc(r)}" alt="${r.n}"><button class="btn icon close" data-act="close" aria-label="Schließen">✕</button></div>
      ${ph.own ? `<p class="credit">Foto & Rezept: ${r.src || r.packName} · privat</p>` : `<p class="credit">Beispielfoto: ${ph.by} · ${ph.lic} · <a href="${ph.src}" target="_blank" rel="noopener">Quelle</a></p>`}` : ''}
    <div class="row spread"><span class="tag">${mt.icon} ${mt.n}${date ? ' · ' + DAYS_LONG[wd(date)] + ' ' + dm(date) : ''}</span>${ph ? '' : '<button class="btn icon" data-act="close" aria-label="Schließen">✕</button>'}</div>
    <h2 style="margin-top:10px">${r.n}</h2>
    ${tags(r, date, type)}
    <p class="small muted">⏱️ ${r.min} Min. · ${r.ing.length} Zutaten${r.veg ? ' · 🌱 vegetarisch' : ''} · Portion ×${num(f, 1)} (auf dein Ziel angepasst)</p>
    ${!r.cake && S.profile && memberNames().length > 1 ? `<p class="small muted">👥 Portionen im Haushalt: ${memberNames().map(m => `${m.me ? '<b>' : ''}${m.n} ×${num(factorFor(r, type, m.me ? calc().target : m.t), 1)}${m.me ? '</b>' : ''}`).join(' · ')}</p>` : ''}
    <h3 style="margin-top:12px">Nährwerte ${r.cake ? 'pro Stück' : 'pro Person'}</h3>
    <div class="stats">${stat(num(n.k), 'kcal')}${stat(num(n.p) + ' g', 'Eiweiß')}${stat(num(n.c) + ' g', 'Kohlenhydrate')}${stat(num(n.f) + ' g', 'Fett')}</div>
    <h3 style="margin-top:14px">Zutaten ${portionsLabel}</h3>
    <table class="t">${r.ing.map(([k, g]) => { const i = ING[k], tot = g * tf, a = Math.round(tot / 5) * 5 || Math.round(tot);
      return `<tr><td>${i.n}</td><td class="n">${a} ${i.u || 'g'}${i.pcn === 'Stk' ? ` <span class="muted">(≈ ${num(Math.round(tot / i.pc * 2) / 2, 1).replace(',0', '')} Stk)</span>` : ''}</td></tr>`; }).join('')}</table>
    ${tm ? `<h3 style="margin-top:14px"><span class="tag tm">TM</span> Zubereitung mit dem Thermomix TM6</h3>
      ${ckLink}
      <p class="small"><b>Oder direkt nach dieser Kurzanleitung:</b></p>
      <ol>${TM_STEPS[r.id].map(s => `<li>${s}</li>`).join('')}</ol>
      <details><summary>Klassische Zubereitung (Herd/Ofen)</summary><ol>${r.steps.map(s => `<li>${s}</li>`).join('')}</ol></details>`
    : `<h3 style="margin-top:14px">Zubereitung</h3><ol>${r.steps.map(s => `<li>${s}</li>`).join('')}</ol>`}
    ${r.note ? `<p class="small muted">ℹ️ ${r.note}</p>` : ''}
    ${r.hack ? `<div class="hack"><b>${/doc felix/i.test(r.src || '') ? '🩺 Health-Hack' : '💡 Tipp & Wissen'}</b><p>${r.hack}</p></div>` : ''}
    <div class="row" style="margin-top:12px">
      ${ctx.date ? `<button class="btn" data-act="skip" data-date="${ctx.date}" data-t="${type}">🍴 Auswärts / entfällt</button>` : ''}
      <button class="btn ${S.fav[r.id] ? 'on' : ''}" data-act="fav" data-id="${r.id}">⭐ ${S.fav[r.id] ? 'Favorit' : 'Als Favorit'}</button>
      <button class="btn ${S.ban[r.id] ? 'on' : ''}" data-act="ban" data-id="${r.id}">🚫 ${S.ban[r.id] ? 'Ausgeschlossen' : 'Nicht mehr vorschlagen'}</button>
      ${S.profile && S.profile.kids ? `<button class="btn ${isKid(r) ? 'on' : ''}" data-act="kidToggle" data-id="${r.id}" title="Einschätzung korrigieren">🧒 ${isKid(r) ? 'Kinderfreundlich ✓' : 'Für Kinder? Markieren'}</button>` : ''}
    </div>
    ${ctx.date ? `<h3 style="margin-top:18px">🔁 Stattdessen essen</h3><div class="alts">${alts}</div>` : ''}
  </div>`;
  $('#modal').classList.remove('hidden');
  document.body.classList.add('noscroll');
}
function closeModal() { $('#modal').classList.add('hidden'); document.body.classList.remove('noscroll'); modalCtx = null; }

// Eigenes Frühstück anlegen (Zutaten aus der Nährwert-Datenbank, damit Kalorien & Einkaufsliste stimmen)
function openMyBreakfast() {
  const opts = '<option value="">– Zutat wählen –</option>' + Object.entries(ING).sort((a, b) => a[1].n.localeCompare(b[1].n, 'de'))
    .map(([k, i]) => `<option value="${k}">${i.n} (${i.u || 'g'})</option>`).join('');
  const mine = (S.myRecipes || []).filter(r => r.t === 'fruehstueck');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $('#modal').innerHTML = `<div class="box" role="dialog" aria-modal="true">
    <div class="row spread"><h2 style="margin:0">🌅 Eigenes Frühstück</h2><button class="btn icon" data-act="close" aria-label="Schließen">✕</button></div>
    <p class="small muted">Menge für <b>1 Portion</b> angeben. Die App rechnet daraus Kalorien und Eiweiß, passt die Portion an dein Ziel an und setzt die Zutaten auf die Einkaufsliste.</p>
    <form id="bform">
      <label class="f">Name<input name="n" required maxlength="60" placeholder="z. B. Joghurt mit Beeren & Nüssen"></label>
      ${[0, 1, 2, 3, 4, 5].map(i => `<div class="form-grid" style="grid-template-columns:2fr 1fr;margin-top:6px">
        <select name="k${i}" aria-label="Zutat ${i + 1}">${opts}</select>
        <input name="g${i}" type="number" min="1" max="1000" inputmode="numeric" placeholder="Menge" aria-label="Menge ${i + 1}"></div>`).join('')}
      <label class="f" style="margin-top:8px">Zubereitungszeit (Min.)<input name="min" type="number" min="1" max="120" value="5" inputmode="numeric"></label>
      <label class="f">Zubereitung (eine Zeile pro Schritt, optional)<textarea name="steps" rows="3"></textarea></label>
      <div class="row" style="margin-top:10px"><button class="btn primary">💾 Speichern & als Lieblingsfrühstück wählen</button></div>
    </form>
    ${mine.length ? `<h3 style="margin-top:16px">Deine eigenen Frühstücke</h3>
      <table class="t">${mine.map(r => `<tr><td>${esc(r.n)}</td><td class="n"><button class="btn" data-act="myDel" data-id="${r.id}">🗑️ Löschen</button></td></tr>`).join('')}</table>` : ''}
  </div>`;
  $('#modal').classList.remove('hidden');
  document.body.classList.add('noscroll');
}
// Müsli-/Haferflocken-Frühstücke für die Kurzauswahl; alle anderen über die Suche
const isMuesli = r => /müsli|muesli|granola|porridge|oats|bircher/i.test(r.n) && !/drink|pancake/i.test(r.n);
function breakfastList(q) {
  const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const list = RECIPES.filter(r => r.t === 'fruehstueck' && !S.ban[r.id] && words.every(w => (r.n + ' ' + r.ing.map(([k]) => ING[k].n).join(' ')).toLowerCase().includes(w)))
    .sort((a, b) => a.n.localeCompare(b.n, 'de'));
  const cur = S.profile && S.profile.breakfastId;
  return list.length ? list.map(r => { const s = mealStats(r); return `<button class="btn" style="display:block;width:100%;text-align:left;margin-top:6px" data-act="pickBreakfast" data-id="${r.id}">${r.id === cur ? '✅ ' : ''}${r.mine ? '🏠 ' : ''}${r.n} <span class="small muted">· ${Math.round(s.k)} kcal · ${Math.round(s.p)} g Eiweiß · ${r.min} Min.${r.pack ? ' · ' + srcLabel(r) : ''}</span></button>`; }).join('')
    : '<p class="small muted">Nichts gefunden.</p>';
}
function openFindBreakfast() {
  $('#modal').innerHTML = `<div class="box" role="dialog" aria-modal="true">
    <div class="row spread"><h2 style="margin:0">🔍 Frühstück suchen</h2><button class="btn icon" data-act="close" aria-label="Schließen">✕</button></div>
    <input id="bsearch" type="search" placeholder="z. B. Ei, Quark, Brot, Smoothie …" style="width:100%;margin-top:10px" autocomplete="off">
    <div id="blist">${breakfastList('')}</div>
  </div>`;
  $('#modal').classList.remove('hidden');
  document.body.classList.add('noscroll');
}
document.addEventListener('input', e => { if (e.target.id === 'bsearch') $('#blist').innerHTML = breakfastList(e.target.value); });
function resetFutureMeals() { const cur = weekKey(new Date()); for (const k of Object.keys(S.meals)) if (k >= cur) delete S.meals[k]; }

// Ausgeschlossenes Rezept ab heute aus allen geplanten Tagen entfernen
function replaceBanned(id) {
  const t = iso(today()); let n = 0;
  for (const wk of Object.keys(S.meals)) {
    S.meals[wk].days.forEach((day, i) => {
      const d = addDays(parse(wk), i);
      if (iso(d) < t) return;
      for (const mt of MEALTYPES) if (day[mt.id] === id) { day[mt.id] = nextRecipe(mt.id, id, S.meals[wk].days); n++; }
    });
  }
  return n;
}

/* ---------- Events ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-tab],[data-act]');
  if (!t) { if (e.target.id === 'modal') closeModal(); if (e.target.id === 'drawer') openDrawer(false); return; }
  if (t.dataset.tab) { go(t.dataset.tab); return; }
  const a = t.dataset.act, di = Number(t.dataset.d), ty = t.dataset.t;
  if (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type !== 'checkbox')) return; // via change-Event
  switch (a) {
    case 'wprev': week = iso(addDays(parse(week), -7)); break;
    case 'wnext': week = iso(addDays(parse(week), 7)); break;
    case 'wtoday': week = weekKey(new Date()); break;
    case 'pnav': period = t.dataset.p; window.scrollTo(0, 0); break;
    case 'tab': go(t.dataset.p); return;
    case 'gotoShop': go('einkauf'); period = t.dataset.p; render(); return;
    case 'gotoPlan': {
      go('ernaehrung'); week = weekKey(parse(t.dataset.p)); render();
      const el = document.getElementById('day-' + t.dataset.p); if (el) el.scrollIntoView({ block: 'start' });
      return;
    }
    case 'regenMeals': {
      if (!confirm('Alle Gerichte dieser Woche neu auswählen? (Ab heute – vergangene Tage bleiben.)')) return;
      const old = S.meals[week], tIso = iso(today());
      genMeals(week);
      if (old) S.meals[week].days.forEach((d, i) => { if (iso(addDays(parse(week), i)) < tIso) S.meals[week].days[i] = old.days[i]; });
      save();
      notifyShortfall(runningPeriod());
      break;
    }
    case 'regenWo': if (!confirm('Trainingswoche neu aus deinem Profil erstellen? Häkchen dieser Woche gehen verloren.')) return; genWorkouts(week); break;
    case 'print': window.print(); return;
    case 'swap': {
      const date = parse(t.dataset.date), days = ensureMeals(weekKey(date)).days;
      setMeal(date, ty, nextRecipe(ty, days[wd(date)][ty], days, date));
      break;
    }
    case 'recipe': openRecipe({ date: t.dataset.date, type: ty }); return;
    case 'recipeView': openRecipe({ id: t.dataset.id }); return;
    case 'choose': {
      const date = parse(modalCtx.date);
      setMeal(date, modalCtx.type, t.dataset.id);
      closeModal(); break;
    }
    case 'fav': {
      const id = t.dataset.id;
      if (S.fav[id]) delete S.fav[id]; else { S.fav[id] = true; delete S.ban[id]; }
      save(); render(); if (modalCtx) openRecipe(modalCtx); return;
    }
    case 'ban': {
      const id = t.dataset.id;
      if (S.ban[id]) { delete S.ban[id]; save(); render(); if (modalCtx) openRecipe(modalCtx); return; }
      S.ban[id] = true; delete S.fav[id];
      const n = replaceBanned(id); save();
      closeModal(); render();
      toast(`🚫 „${R(id).n}“ wird nicht mehr vorgeschlagen${n ? ` – in ${n} geplanten Mahlzeiten ersetzt` : ''}.`);
      notifyShortfall(runningPeriod());
      return;
    }
    case 'eat': {
      const day = mealDay(parse(t.dataset.date));
      day.eaten = day.eaten || {}; day.eaten[ty] = t.checked; save(); break;
    }
    case 'wodone': S.workouts[t.dataset.wk][di].done = t.checked; save(); break;
    case 'shop': {
      const need = needs(period)[t.dataset.k] || 0;
      S.bought[period] = S.bought[period] || {};
      S.bought[period][t.dataset.k] = t.checked ? need : 0;
      save(); break;
    }
    case 'skip': {
      const date = parse(t.dataset.date), day = mealDay(date);
      day.skip = day.skip || {};
      if (day.skip[ty]) delete day.skip[ty]; else { day.skip[ty] = true; if (day.eaten) delete day.eaten[ty]; }
      save();
      if (day.skip[ty]) toast('🍴 Abgewählt – das Gericht ist von der Einkaufsliste genommen.'); else notifyShortfall(iso(periodStart(date)));
      if (modalCtx) closeModal();
      break;
    }
    case 'runStart': startRun(t.dataset.wk, di); return;
    case 'syncCreate': await window.FPSync.create(); toast('👥 Haushalt erstellt – jetzt weitere Geräte einladen.'); return;
    case 'syncRetry': location.reload(); return;
    case 'syncLeave':
      if (!confirm('Haushalt auf diesem Gerät verlassen? Die Daten bleiben auf diesem Gerät, werden aber nicht mehr abgeglichen.')) return;
      window.FPSync.leave(); render(); return;
    case 'syncInvite': {
      const link = window.FPSync.link();
      const text = `Mach mit bei unserem Leo-Haushalt (Ernährungsplan & Einkaufsliste): ${link}\n\niPhone: Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“, dann in der installierten App unter ⚙️ Profil → „Mit Code beitreten“ diesen Code eingeben: ${window.FPSync.code}`;
      try {
        if (navigator.share) await navigator.share({ title: 'Leo-Haushalt', text });
        else { await navigator.clipboard.writeText(link); toast('📋 Einladungslink kopiert.'); }
      } catch (err) { if (err && err.name !== 'AbortError') prompt('Einladungslink kopieren:', link); }
      return;
    }
    case 'voiceTest': speak('Hallo! Ich begleite dich durchs Training. Du schaffst das – los geht’s!'); return;
    case 'runPause': RUN.paused = !RUN.paused; RUN.last = Date.now(); if (RUN.paused) { say('Pause'); } renderRunner(); return;
    case 'runNext': if (RUN.i + 1 < RUN.steps.length) enterStep(RUN.i + 1); else finishRun(); return;
    case 'runPrev': if (RUN.i > 0) enterStep(RUN.i - 1); return;
    case 'runSound': RUN.sound = !RUN.sound; localStorage.setItem('fitplan_sound', RUN.sound ? '1' : '0'); if (!RUN.sound && 'speechSynthesis' in window) speechSynthesis.cancel(); renderRunner(); return;
    case 'runStop': if (!confirm('Training beenden? Der Fortschritt dieser Einheit wird nicht gespeichert.')) return; stopRun(); return;
    case 'runClose': stopRun(); return;
    case 'feastQuick': {
      S.feasts = S.feasts || [];
      S.feasts.push({ d: t.dataset.d, name: t.dataset.n, mode: t.dataset.m, yearly: false });
      save(); toast(`🎉 ${t.dataset.n} eingetragen – an dem Tag wird nichts eingekauft.`); break;
    }
    case 'feastDel': S.feasts.splice(Number(t.dataset.k), 1); save(); break;
    case 'sortMode': sortMode = !sortMode; break;
    case 'catUp': case 'catDown': {
      const o = catOrder(), i = o.indexOf(t.dataset.k), j = a === 'catUp' ? i - 1 : i + 1;
      if (j < 0 || j >= o.length) return;
      [o[i], o[j]] = [o[j], o[i]]; S.catOrder = o; save(); break;
    }
    case 'catDefault': S.catOrder = null; save(); break;
    case 'shopReset': if (!confirm('Alle Häkchen dieses Einkaufs entfernen?')) return; S.bought[period] = {}; save(); break;
    case 'xadd': openAddItem(); return;
    case 'actDel': if (!confirm('Aktivität löschen?')) return; S.acts = (S.acts || []).filter(a => a.id !== t.dataset.id); save(); { const y = window.scrollY; render(); window.scrollTo(0, y); } return;
    case 'xtoggle': { const x = (S.shopExtra || []).find(i => i.id === t.dataset.id); if (!x) return; if (t.tagName === 'INPUT') x.done = t.checked; else x.done = !x.done; save(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    case 'xdel': S.shopExtra = (S.shopExtra || []).filter(i => i.id !== t.dataset.id); save(); { const y = window.scrollY; render(); window.scrollTo(0, y); } return;
    case 'xclear': S.shopExtra = (S.shopExtra || []).filter(i => !i.done); save(); { const y = window.scrollY; render(); window.scrollTo(0, y); } toast('🧹 Erledigte Artikel entfernt.'); return;
    case 'share': {
      const text = shareText();
      try {
        if (navigator.share) await navigator.share({ title: 'Einkaufsliste', text });
        else { await navigator.clipboard.writeText(text); toast('📋 Einkaufsliste in die Zwischenablage kopiert.'); }
      } catch (err) { if (err && err.name !== 'AbortError') toast('Teilen nicht möglich.'); }
      return;
    }
    case 'delW': if (!confirm('Eintrag löschen?')) return; S.weights = S.weights.filter(x => x.d !== t.dataset.k); save(); break;
    case 'close': closeModal(); return;
    case 'myBreakfast': openMyBreakfast(); return;
    case 'findBreakfast': openFindBreakfast(); return;
    case 'drawer': if (!S.profile) return; openDrawer(!$('#drawer').classList.contains('open')); return;
    case 'gosettings': openDrawer(false); if (!S.profile) return; tab = 'profil'; psec = t.dataset.k || null; render(); window.scrollTo(0, 0); return;
    case 'psec': psec = t.dataset.k; render(); window.scrollTo(0, 0); return;
    case 'rbtype': RB.type = t.dataset.k; RB.limit = 40; { const y = window.scrollY; render(); window.scrollTo(0, y); } return;
    case 'rbtheme': RB.theme = t.dataset.k; RB.limit = 40; { const y = window.scrollY; render(); window.scrollTo(0, y); } return;
    case 'rbfav': RB.fav = !RB.fav; RB.limit = 40; { const y = window.scrollY; render(); window.scrollTo(0, y); } return;
    case 'rbmore': RB.limit += 40; $('#rbgrid').innerHTML = rbGrid(); return;
    case 'gfilter': { gFilter = t.dataset.k; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    case 'psecBack': psec = null; render(); window.scrollTo(0, 0); return;
    case 'kidToggle': { // automatische Einschätzung „kinderfreundlich“ korrigieren (gilt für den Haushalt)
      const id = t.dataset.id, now = isKid(R(id)); S.kid = S.kid || {};
      delete S.kid[id]; if (isKid(R(id)) === now) S.kid[id] = !now;
      save(); render(); if (modalCtx) openRecipe(modalCtx);
      toast(isKid(R(id)) ? '🧒 Als kinderfreundlich markiert.' : 'Nicht mehr als kinderfreundlich markiert.'); return;
    }
    case 'meCreate': window.FPSync.meCreate(); toast('🔑 Code erzeugt – jetzt auf dem anderen Gerät eingeben.'); setTimeout(render, 800); return;
    case 'meLeave': if (!confirm('Dieses Gerät vom persönlichen Abgleich trennen? Die Daten bleiben auf diesem Gerät erhalten.')) return; window.FPSync.meLeave(); render(); return;
    case 'newPerson': {
      if (!confirm('Eigene Körperdaten neu anlegen?\n\nKörperdaten, Gewichtsverlauf und Trainingsplan auf DIESEM Gerät werden gelöscht. Essensplan, Einkaufsliste und Haushalts-Einstellungen bleiben erhalten.')) return;
      S.profile = null; S.weights = []; S.workouts = {};
      save(); tab = 'profil'; render(); window.scrollTo(0, 0);
      toast('👤 Bitte jetzt deine eigenen Körperdaten eingeben.');
      return;
    }
    case 'pickBreakfast': {
      if (!S.profile) return;
      setHH('breakfastId', t.dataset.id);
      resetFutureMeals(); save(); closeModal(); render();
      toast('🌅 Lieblingsfrühstück: ' + R(t.dataset.id).n);
      return;
    }
    case 'myDel': {
      if (!confirm('Dieses eigene Frühstück löschen?')) return;
      S.myRecipes = (S.myRecipes || []).filter(r => r.id !== t.dataset.id);
      if (S.profile && S.profile.breakfastId === t.dataset.id) setHH('breakfastId', 'f8');
      resetFutureMeals(); save(); applyMyRecipes(); render(); openMyBreakfast(); toast('🗑️ Gelöscht.');
      return;
    }
    case 'export': {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = `fitplan-backup-${iso(new Date())}.json`; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000); return;
    }
    case 'reset':
      if (!confirm('Wirklich ALLE Daten (Profil, Pläne, Gewichtsverlauf) löschen?')) return;
      S = blank(); save(); tab = 'profil'; break;
    default: return;
  }
  render();
});

document.addEventListener('change', e => {
  const t = e.target, a = t.dataset.act, di = Number(t.dataset.d);
  if (t.id === 'voiceSel' || t.id === 'rateSel') {
    localStorage.setItem(t.id === 'voiceSel' ? 'fitplan_voice' : 'fitplan_rate', t.value);
    speak('So klinge ich. Bereit fürs Training?');
    return;
  }
  if (a === 'woType') {
    const wo = S.workouts[week][di]; wo.type = t.value; wo.min = minutesFor(t.value, week); wo.done = false; save(); render();
  } else if (a === 'woMin') {
    S.workouts[week][di].min = Math.max(5, Math.min(180, Number(t.value) || 0)); save(); render();
  } else if (t.id === 'importFile' && t.files[0]) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const d = JSON.parse(fr.result);
        if (!d || typeof d !== 'object' || !('profile' in d)) throw new Error();
        delete d.shop;
        S = Object.assign(blank(), d); save(); tab = S.profile ? 'heute' : 'profil'; render(); toast('✅ Backup geladen.');
      } catch { alert('Die Datei ist kein gültiges Leo-Backup.'); }
    };
    fr.readAsText(t.files[0]);
  }
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  if (e.target.id === 'bform') {
    const acc = {};
    for (let i = 0; i < 6; i++) { const k = fd.get('k' + i), g = +fd.get('g' + i); if (k && ING[k] && g > 0) acc[k] = (acc[k] || 0) + g; }
    const ing = Object.entries(acc);
    if (!ing.length) { alert('Bitte mindestens eine Zutat mit Menge angeben.'); return; }
    const clean = s => String(s || '').replace(/&/g, '+').replace(/[<>"]/g, '').trim(); // wird im Haushalt geteilt und als HTML angezeigt
    const steps = clean(fd.get('steps')).split('\n').map(s => s.trim()).filter(Boolean).slice(0, 12);
    const r = { id: 'u' + Date.now().toString(36), t: 'fruehstueck', n: clean(fd.get('n')).slice(0, 60) || 'Mein Frühstück', min: Math.max(1, +fd.get('min') || 5),
      ing, veg: !ing.some(([k]) => GROUP[k] === 'fleisch' || GROUP[k] === 'fisch'), steps: steps.length ? steps : ['Alle Zutaten zusammen anrichten.'] };
    S.myRecipes = (S.myRecipes || []).concat(r);
    setHH('breakfastId', r.id);
    resetFutureMeals(); save(); applyMyRecipes(); closeModal(); render();
    toast('🌅 Eigenes Frühstück gespeichert und als Lieblingsfrühstück gewählt.');
    return;
  }
  if (e.target.id === 'meForm') {
    const code = String(fd.get('code')).trim().toLowerCase();
    if (!/^[a-z0-9]{12,}$/.test(code)) { alert('Das sieht nicht nach einem gültigen Code aus.'); return; }
    if (!confirm('Mit deinem anderen Gerät verbinden?\n\nKörperdaten, Gewicht, Training, Supplements, Gesundheit und Zyklus werden von dort übernommen – und dieses Gerät tritt automatisch deinem Haushalt bei (Essensplan & Einkaufsliste).')) return;
    window.FPSync.meJoin(code); toast('📱 Verbunden – deine Daten werden geladen …'); setTimeout(render, 1500);
    return;
  }
  if (e.target.id === 'joinForm') {
    const raw = String(fd.get('code')).trim().toLowerCase();
    const code = (raw.match(/haushalt=([a-z0-9]{12,})/) || raw.match(/^([a-z0-9]{12,})$/) || [])[1];
    if (!code) { alert('Das sieht nicht nach einem gültigen Haushalts-Code aus.'); return; }
    if (!confirm('Diesem Haushalt beitreten?\n\nDie bisherigen Daten auf diesem Gerät werden durch die des Haushalts ersetzt.')) return;
    window.FPSync.join(code); toast('👥 Haushalt beigetreten – Daten werden geladen …');
    return;
  }
  if (e.target.id === 'fform') {
    const d = fd.get('d'), name = String(fd.get('n')).trim();
    if (!d || !name) return;
    S.feasts = (S.feasts || []).filter(f => !(f.d === d && !f.yearly));
    S.feasts.push({ d, name, mode: fd.get('m'), yearly: fd.get('y') === 'on' });
    save(); render(); toast(`🎉 ${name} eingetragen.`);
    return;
  }
  if (e.target.id === 'wform') {
    const d = fd.get('d') || iso(new Date()), w = parseFloat(String(fd.get('w')).replace(',', '.'));
    if (!(w > 30)) return;
    S.weights = S.weights.filter(x => x.d !== d).concat({ d, w });
    save(); render(); toast('⚖️ Gewicht gespeichert.');
  } else if (e.target.id === 'pform') {
    const old = S.profile;
    const p = {
      sex: fd.get('sex'), age: +fd.get('age'), height: +fd.get('height'), weight: +fd.get('weight'), goal: +fd.get('goal'),
      activity: +fd.get('activity'), rate: +fd.get('rate'), diet: fd.get('diet'), meals: +fd.get('meals'),
      mealprep: fd.get('mealprep') === '1', meat: fd.get('meat') || 'dge', persons: +fd.get('persons') || 1,
      breakfast: fd.get('breakfast') || 'abwechslung', breakfastId: fd.get('breakfastId') || 'f8', tm6: fd.get('tm6') === '1', quick: fd.get('quick') === '1', med: fd.get('med') === '1', tofu: fd.get('tofu') === '1', kids: fd.get('kids') === '1', name: String(fd.get('name') || '').replace(/[<>"&]/g, '').trim().slice(0, 30), cake: fd.get('cake') || 'zwei', trainDays: fd.getAll('td').map(Number), shopDays: fd.getAll('sd').map(Number),
      level: fd.get('level'), cardio: fd.get('cardio'), start: old ? old.start : iso(new Date()),
      hiit: fd.get('hiit') === '1', pilates: fd.get('pil') === '1', vbDays: fd.getAll('vb').map(Number), beachDays: fd.getAll('bv').map(Number), season: fd.get('season') !== '0',
    };
    if (!p.shopDays.length) p.shopDays = [5];
    if (p.goal >= p.weight && !confirm('Dein Zielgewicht ist nicht niedriger als dein aktuelles Gewicht. Trotzdem speichern?')) return;
    S.profile = p;
    if (!S.weights.length || Math.abs(currentWeight() - p.weight) > 0.01) {
      const d = iso(new Date());
      S.weights = S.weights.filter(x => x.d !== d).concat({ d, w: p.weight });
    }
    const cur = weekKey(new Date());
    const changed = k => !old || JSON.stringify(old[k]) !== JSON.stringify(p[k]);
    // Essensplan nur neu würfeln, wenn sich Haushalts-Einstellungen wirklich ändern (nicht, wenn ein neues Mitglied nur seine Körperdaten anlegt)
    const hhChanged = k => S.hh ? JSON.stringify(S.hh[k]) !== JSON.stringify(p[k]) : changed(k);
    if (['diet', 'mealprep', 'meat', 'breakfast', 'breakfastId', 'tm6', 'quick', 'med', 'tofu', 'kids', 'cake'].some(hhChanged)) for (const k of Object.keys(S.meals)) if (k >= cur) delete S.meals[k];
    S.hh = pickHH(p);
    if (['trainDays', 'level', 'cardio', 'hiit', 'pilates', 'vbDays', 'beachDays', 'season'].some(changed)) for (const k of Object.keys(S.workouts)) if (k >= cur) delete S.workouts[k];
    save();
    tab = old ? 'profil' : 'heute';
    const stay = old && e.submitter && e.submitter.dataset.stay, y = window.scrollY;
    render();
    window.scrollTo(0, stay ? y : 0);
    toast(old ? '✅ Gespeichert.' : '🎉 Deine Pläne sind fertig!');
  }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// Als App installierbar & offline nutzbar (nur über https oder localhost)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

render();
