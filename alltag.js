'use strict';
/*
 * Alltag: Snacks/Extras eintragen · Lager (Kühlschrank, Gefriertruhe, Vorrat) mit Einfluss auf die Einkaufsliste
 * und Resteverwertung („Was ist im Kühlschrank?“) · Barcode-Scanner (Open Food Facts).
 * S.snacks  = { 'JJJJ-MM-TT': [{ id, n, k, p }] }                       – persönlich
 * S.stock   = { <Zutat>: { g: Menge in g/ml (null = vorhanden, Menge egal), loc: 'kuehl'|'tk'|'vorrat', always: bool } } – Haushalt
 * S.stockUse= { 'JJJJ-MM-TT': { <Mahlzeit>: 1 }, _closed: 'JJJJ-MM-TT' }  – welche Mahlzeiten schon vom Lager abgezogen wurden
 */

/* ---------- Snacks & Extras ---------- */
const SNACK_PRESETS = [
  ['🍰', 'Stück Kuchen', 350, 5], ['🥐', 'Croissant', 230, 5], ['🍫', 'Schokoriegel', 250, 3], ['🥜', 'Handvoll Nüsse', 180, 6],
  ['🍎', 'Apfel', 80, 0], ['🍌', 'Banane', 105, 1], ['🍦', 'Kugel Eis', 120, 2], ['☕', 'Latte macchiato', 130, 7],
  ['🍺', 'Bier 0,5 l', 210, 2], ['🍷', 'Glas Wein', 120, 0], ['🍕', 'Pizza (ganz)', 900, 35], ['🥙', 'Döner', 700, 35],
  ['🍽️', 'Restaurant-Hauptgericht', 850, 35], ['🥨', 'Brezel', 220, 6],
];
const snacksOf = d => (S.snacks && S.snacks[d]) || [];
function snackAdd(d, n, k, p) {
  S.snacks = S.snacks || {};
  (S.snacks[d] = S.snacks[d] || []).push({ id: 's' + Date.now().toString(36), n: String(n).replace(/[<>"&]/g, '').slice(0, 40), k: Math.round(k), p: Math.round(p || 0) });
  const lim = iso(addDays(today(), -400)); for (const x of Object.keys(S.snacks)) if (x < lim) delete S.snacks[x];
  save();
}
function snackBlock(d) {
  const list = snacksOf(d);
  return `<div class="snacks">
    ${list.map(x => `<div class="snackrow"><span>🍪 ${x.n}</span><span class="muted small">${num(x.k)} kcal${x.p ? ' · ' + x.p + ' g Eiweiß' : ''}</span><button class="btn icon" data-sn="del" data-d="${d}" data-id="${x.id}" aria-label="Entfernen">✕</button></div>`).join('')}
    <details class="snackadd"><summary>＋ Snack / Extra eintragen</summary>
      <div class="chips">${SNACK_PRESETS.map(([i, n, k], j) => `<button type="button" class="chip" data-sn="pre" data-d="${d}" data-i="${j}">${i} ${n} <span class="muted">${k}</span></button>`).join('')}</div>
      <form class="snform" data-d="${d}"><input name="n" placeholder="Was? (z. B. Kuchen im Büro)" maxlength="40" required>
        <input name="k" type="number" inputmode="numeric" min="1" max="3000" placeholder="kcal" required style="width:90px">
        <input name="p" type="number" inputmode="numeric" min="0" max="200" placeholder="Eiweiß g" style="width:90px">
        <button class="btn primary">Eintragen</button></form>
      <div class="row" style="margin-top:8px"><button type="button" class="btn" data-scan="snack" data-d="${d}">📷 Barcode scannen</button><span class="small muted">Nährwerte aus Open Food Facts</span></div>
    </details></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sn]'); if (!b) return;
  const d = b.dataset.d;
  if (b.dataset.sn === 'pre') { const [i, n, k, p] = SNACK_PRESETS[+b.dataset.i]; snackAdd(d, n, k, p); toast(`${i} ${n} eingetragen (${k} kcal).`); }
  if (b.dataset.sn === 'del') {
    const arr = snacksOf(d), idx = arr.findIndex(x => x.id === b.dataset.id); if (idx < 0) return;
    const [gone] = arr.splice(idx, 1); save();
    undoToast(`🍪 „${gone.n}“ entfernt.`, () => { arr.splice(idx, 0, gone); save(); keepRender(); });
  }
  keepRender();
});
document.addEventListener('submit', e => {
  const f = e.target; if (!f.classList || !f.classList.contains('snform')) return;
  e.preventDefault(); const fd = new FormData(f), k = +fd.get('k');
  if (!fd.get('n') || !(k > 0)) return;
  snackAdd(f.dataset.d, fd.get('n'), k, +fd.get('p') || 0); toast('🍪 Eingetragen – zählt bei „Gegessen“ mit.'); keepRender();
});
const keepRender = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
// Hinweis mit „Rückgängig“-Knopf
function undoToast(msg, undo) {
  const old = document.getElementById('undobar'); if (old) old.remove();
  const b = document.createElement('div'); b.id = 'undobar'; b.className = 'updbar';
  b.innerHTML = `<span>${msg}</span><button class="btn primary" type="button">↩ Rückgängig</button>`;
  b.querySelector('button').onclick = () => { b.remove(); undo(); };
  document.body.appendChild(b); setTimeout(() => b.remove(), 6000);
}

/* ---------- Lager: Kühlschrank / Gefriertruhe / Vorrat ---------- */
const LOCS = { kuehl: ['🧊', 'Kühlschrank'], tk: ['❄️', 'Gefriertruhe'], vorrat: ['🥫', 'Vorrat / Speisekammer'] };
// Standard-Lagerort nach Zutat-Kategorie (beim Einkauf automatisch einsortiert)
const LOC_BY_CAT = { obst: 'kuehl', milch: 'kuehl', fleisch: 'kuehl', getreide: 'vorrat', konserve: 'vorrat', sonst: 'vorrat' };
const VORRAT_OBST = /kartoffel|zwiebel|knoblauch|banane|apfel|süßkartoffel|kürbis/i; // lagern eher nicht im Kühlschrank
const TK_HINT = /\(tk\)|tiefkühl|\btk-|gefror/i;
function defaultLoc(k) {
  const i = ING[k]; if (!i) return 'vorrat';
  if (TK_HINT.test(i.n)) return 'tk';
  if (i.cat === 'obst' && VORRAT_OBST.test(i.n)) return 'vorrat';
  return LOC_BY_CAT[i.cat] || 'vorrat';
}
const stockOn = () => !!(S.stock && Object.keys(S.stock).length);
const stockOf = k => (S.stock && S.stock[k]) || null;
// verfügbare Menge (Infinity = „habe ich immer da“ bzw. vorhanden ohne Mengenangabe)
const stockAmt = k => { const s = stockOf(k); if (!s) return 0; if (s.always || s.g == null) return Infinity; return Math.max(0, s.g); };
function stockPut(k, g, loc) {
  S.stock = S.stock || {};
  const s = S.stock[k];
  if (s) { if (s.g != null && !s.always) s.g = Math.max(0, s.g + g); if (loc) s.loc = loc; }
  else if (g > 0) S.stock[k] = { g: Math.round(g), loc: loc || defaultLoc(k), d: iso(today()) };
  if (S.stock[k] && S.stock[k].g != null && S.stock[k].g <= 0 && !S.stock[k].always) delete S.stock[k];
}
// Zutaten einer geplanten Mahlzeit (alle Personen im Haushalt)
function mealIngs(d, mt) {
  const r = R(mealDay(d)[mt]); if (!r || !r.ing) return [];
  const f = r.cake ? r.batch : totalFactor(r, mt);
  return r.ing.map(([k, g]) => [k, g * f]);
}
// Mahlzeit vom Lager abziehen (einmalig) bzw. zurückbuchen
function stockConsume(d, mt, back) {
  if (!stockOn()) return;
  const di = iso(d), U = (S.stockUse = S.stockUse || {}), day = (U[di] = U[di] || {});
  if (!back && day[mt]) return; if (back && !day[mt]) return;
  for (const [k, g] of mealIngs(d, mt)) if (S.stock[k] && !S.stock[k].always && S.stock[k].g != null) stockPut(k, back ? g : -g);
  if (back) delete day[mt]; else day[mt] = 1;
}
// Vergangene Tage abschließen: Geplantes gilt als verbraucht (falls nicht schon abgehakt)
function stockCloseDays() {
  if (!stockOn()) return;
  const U = (S.stockUse = S.stockUse || {}), y = iso(addDays(today(), -1));
  let d = U._closed ? addDays(parse(U._closed), 1) : parse(y);
  let changed = false;
  for (let n = 0; iso(d) <= y && n < 21; d = addDays(d, 1), n++) {
    for (const mt of plannedSlots(d)) if (!isSkipped(d, mt.id)) { stockConsume(d, mt.id); changed = true; }
    U._closed = iso(d);
  }
  for (const k of Object.keys(U)) if (k !== '_closed' && k < iso(addDays(today(), -30))) delete U[k];
  if (changed) save();
}
// Restbedarf bis zum Beginn eines Einkaufs (was vorher noch gegessen wird, braucht Lagerbestand)
function needBetween(fromD, toD) {
  const sum = {}, U = S.stockUse || {};
  for (let d = fromD; d < toD; d = addDays(d, 1)) for (const mt of plannedSlots(d)) {
    if (isSkipped(d, mt.id) || (U[iso(d)] || {})[mt.id]) continue;
    for (const [k, g] of mealIngs(d, mt.id)) sum[k] = (sum[k] || 0) + g;
  }
  return sum;
}
// Wie viel vom Bedarf eines Einkaufs deckt das Lager? { Zutat: Gramm }
function stockCover(startIso) {
  if (!stockOn()) return {};
  const s = parse(startIso), t = today(), out = {};
  const before = s > t ? needBetween(t, s) : {};
  // im laufenden Einkauf: schon Verbrauchtes zählt nicht mehr zum Bedarf → Lager deckt nur den Rest
  for (const k of Object.keys(S.stock)) {
    const a = stockAmt(k); if (!a) continue;
    out[k] = a === Infinity ? Infinity : Math.max(0, a - (before[k] || 0));
  }
  return out;
}
// bereits verbrauchter Anteil des laufenden Einkaufs (abgehakte/abgeschlossene Mahlzeiten)
function usedInPeriod(startIso) {
  const s = parse(startIso), e = periodEnd(s), U = S.stockUse || {}, sum = {};
  for (let d = s; d <= e; d = addDays(d, 1)) for (const mt of plannedSlots(d)) if ((U[iso(d)] || {})[mt.id]) for (const [k, g] of mealIngs(d, mt.id)) sum[k] = (sum[k] || 0) + g;
  return sum;
}
const stockCount = () => S.stock ? Object.keys(S.stock).length : 0;

/* Lager-Seite */
let stockLoc = 'kuehl', stockQ = '';
function vLager() {
  stockCloseDays();
  const all = Object.entries(S.stock || {}).filter(([k]) => ING[k]);
  const by = l => all.filter(([, s]) => s.loc === l).sort((a, b) => ING[a[0]].n.localeCompare(ING[b[0]].n));
  const row = ([k, s]) => `<div class="stockrow ${s.always ? 'always' : ''}">
      <span class="sn"><b>${ING[k].n}</b><span class="small muted">${s.always ? '✓ immer da' : s.g == null ? 'vorhanden' : fmtAmount(k, Math.round(s.g)) + (ING[k].pc ? ' · ' + fmtPieces(k, s.g) : '')}</span></span>
      ${s.always || s.g == null ? '' : `<button class="btn icon" data-st="minus" data-k="${k}" aria-label="weniger">−</button><button class="btn icon" data-st="plus" data-k="${k}" aria-label="mehr">＋</button>`}
      <select data-st="move" data-k="${k}" aria-label="Lagerort">${Object.entries(LOCS).map(([l, [i]]) => `<option value="${l}" ${l === s.loc ? 'selected' : ''}>${i}</option>`).join('')}</select>
      <button class="btn icon" data-st="del" data-k="${k}" aria-label="Aufgebraucht">✕</button></div>`;
  const q = stockQ.trim().toLowerCase();
  const hits = q.length >= 2 ? Object.keys(ING).filter(k => ING[k].n.toLowerCase().includes(q)).slice(0, 12) : [];
  const cooks = leftoverRecipes();
  return `<h1>🧊 Kühlschrank & Vorrat</h1>
  <div class="card">
    <p class="small muted" style="margin-top:0">Was du einkaufst, wird automatisch einsortiert. Was hier liegt, ist auf der Einkaufsliste <b>schon abgehakt</b>. Gegessene bzw. vergangene Mahlzeiten werden automatisch abgezogen.</p>
    <div class="seg">${Object.entries(LOCS).map(([l, [i, n]]) => `<button class="btn ${stockLoc === l ? 'on' : ''}" data-st="tab" data-l="${l}">${i} ${n.split(' ')[0]} <span class="muted">${by(l).length}</span></button>`).join('')}</div>
    <div class="stocklist">${by(stockLoc).map(row).join('') || emptyBox(`${LOCS[stockLoc][1]} ist noch leer`, `Einfach einkaufen und abhaken – Leo sortiert automatisch ein. Oder unten suchen bzw. scannen${stockLoc === 'vorrat' ? ' und Dinge mit ∞ als „immer da“ markieren' : ''}.`, LOCS[stockLoc][0])}</div>
  </div>
  <div class="card">
    <h2>＋ Hinzufügen</h2>
    <input class="stocksearch" data-st="q" value="${stockQ.replace(/"/g, '')}" placeholder="Zutat suchen, z. B. Paprika, Quark …" autocomplete="off">
    ${hits.map(k => `<div class="stockrow"><span class="sn"><b>${ING[k].n}</b><span class="small muted">${LOCS[defaultLoc(k)][0]} ${LOCS[defaultLoc(k)][1]}</span></span>
      <input type="number" inputmode="numeric" min="0" step="10" placeholder="${ING[k].u || 'g'}" data-st="amt" data-k="${k}" style="width:80px">
      <button class="btn" data-st="add" data-k="${k}">＋</button><button class="btn" data-st="always" data-k="${k}" title="Habe ich immer da">∞</button></div>`).join('')}
    <div class="row" style="margin-top:8px"><button class="btn" data-scan="stock">📷 Barcode scannen</button>
    <span class="small muted">∞ = „Habe ich immer da“ (z. B. Öl, Haferflocken) – kommt nie auf die Einkaufsliste.</span></div>
  </div>
  <div class="card">
    <h2>🍳 Was koche ich mit meinen Vorräten?</h2>
    ${cooks.length ? cooks.map(([r, have, miss]) => `<button class="leftrow" data-act="recipeView" data-id="${r.id}">
        <b>${r.n}</b><span class="small muted">${have.length} von ${have.length + miss.length} Zutaten da${miss.length ? ' · fehlt: ' + miss.slice(0, 3).map(k => ING[k].n).join(', ') : ' · alles da ✓'}</span>
        <span class="small" style="color:var(--accent)">${have.slice(0, 4).map(k => ING[k].n).join(', ')}</span></button>`).join('')
      : emptyBox('Noch nichts zum Verwerten', 'Sobald Lebensmittel im Kühlschrank oder in der Gefriertruhe liegen, schlägt Leo hier passende Gerichte vor.', '🍳')}
    ${cooks.length ? '<p class="small muted" style="margin-bottom:0">Antippen öffnet das Rezept – dort kannst du es direkt für heute oder morgen einplanen.</p>' : ''}
  </div>`;
}
// Resteverwertung: Rezepte, die möglichst viel aus Kühlschrank (und Gefriertruhe) verbrauchen
function leftoverRecipes() {
  const fresh = Object.entries(S.stock || {}).filter(([k, s]) => ING[k] && !s.always && (s.loc === 'kuehl' || s.loc === 'tk')).map(([k]) => k);
  if (!fresh.length) return [];
  const stockSet = new Set(Object.keys(S.stock || {})), freshSet = new Set(fresh);
  const pool = RECIPES.filter(r => r && r.ing && r.ing.length && !r.cake && ['mittag', 'abend', 'fruehstueck', 'snack'].includes(r.t) && !S.ban[r.id] && !(S.profile.diet === 'veg' && !r.veg) && (S.profile.tofu || typeof hasTofu !== 'function' || !hasTofu(r)));
  const scored = [];
  for (const r of pool) {
    const ks = r.ing.map(x => x[0]).filter(k => ING[k] && !BASICS_HAVE.has(k));
    const fr = ks.filter(k => freshSet.has(k)).length; if (!fr) continue;
    const have = ks.filter(k => stockSet.has(k)), miss = ks.filter(k => !stockSet.has(k));
    scored.push([r, have, miss, fr * 3 + have.length - miss.length * 1.5]);
  }
  return scored.sort((a, b) => b[3] - a[3]).slice(0, 8);
}
const BASICS_HAVE = new Set(['salz', 'pfeffer', 'wasser']);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-st]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
  const k = b.dataset.k, s = k && stockOf(k);
  switch (b.dataset.st) {
    case 'tab': stockLoc = b.dataset.l; break;
    case 'plus': if (s) s.g = Math.round(s.g + stepFor(k)); save(); break;
    case 'minus': if (s) { s.g = Math.max(0, Math.round(s.g - stepFor(k))); if (!s.g) delete S.stock[k]; } save(); break;
    case 'del': if (s) { const old = { ...s }; delete S.stock[k]; save(); undoToast(`${ING[k].n} entfernt.`, () => { S.stock[k] = old; save(); keepRender(); }); } break;
    case 'add': {
      const inp = document.querySelector(`[data-st="amt"][data-k="${k}"]`), g = +(inp && inp.value) || 0;
      S.stock = S.stock || {};
      if (S.stock[k]) { if (g) stockPut(k, g); } else S.stock[k] = { g: g || null, loc: defaultLoc(k), d: iso(today()) };
      stockLoc = S.stock[k].loc; save(); toast(`${LOCS[S.stock[k].loc][0]} ${ING[k].n} hinzugefügt.`); break;
    }
    case 'always': S.stock = S.stock || {}; S.stock[k] = { g: null, loc: 'vorrat', always: true, d: iso(today()) }; stockLoc = 'vorrat'; save(); toast(`∞ ${ING[k].n}: immer da – nicht mehr auf der Einkaufsliste.`); break;
    default: return;
  }
  keepRender();
});
const stepFor = k => ING[k].pc || (ING[k].u === 'ml' ? 100 : 50);
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset && t.dataset.st === 'move') { const s = stockOf(t.dataset.k); if (s) { s.loc = t.value; save(); keepRender(); } }
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset || t.dataset.st !== 'q') return;
  stockQ = t.value; const pos = t.selectionStart; render();
  const n = document.querySelector('[data-st="q"]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
});

/* ---------- Barcode-Scanner (Open Food Facts) ---------- */
let scanCtx = null;
async function offLookup(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_de,brands,nutriments,serving_quantity,quantity,categories_tags`);
  const j = await r.json();
  if (!j || j.status !== 1 || !j.product) return null;
  const p = j.product, nu = p.nutriments || {};
  return { n: (p.product_name_de || p.product_name || 'Produkt').trim(), brand: (p.brands || '').split(',')[0].trim(),
    k100: Math.round(nu['energy-kcal_100g'] || (nu.energy_100g ? nu.energy_100g / 4.184 : 0)), p100: +(nu.proteins_100g || 0),
    serving: +p.serving_quantity || 0, qty: p.quantity || '', cats: p.categories_tags || [] };
}
// Produkt einer Leo-Zutat zuordnen (für Lager/Einkaufsliste)
function offToIng(prod) {
  const name = (prod.n + ' ' + prod.cats.join(' ')).toLowerCase();
  let best = null, bl = 0;
  for (const [k, i] of Object.entries(ING)) {
    const w = i.n.toLowerCase().replace(/\(.*?\)/g, '').trim().split(/[ ,/]+/)[0];
    if (w.length >= 4 && name.includes(w) && w.length > bl) { best = k; bl = w.length; }
  }
  return best;
}
async function startScan(mode, d) {
  scanCtx = { mode, d, stream: null, stop: false };
  const ov = document.createElement('div'); ov.id = 'scanov'; ov.className = 'scanov';
  ov.innerHTML = `<div class="scanbox"><div class="row spread"><b>📷 Barcode scannen</b><button class="btn icon" data-scanx aria-label="Schließen">✕</button></div>
    <video playsinline muted></video><div class="scanline"></div>
    <form class="row" id="scanman" style="margin-top:8px"><input name="c" inputmode="numeric" placeholder="oder Nummer eintippen (EAN)" style="flex:1"><button class="btn">Suchen</button></form>
    <div class="scanres small muted">Strichcode in den Rahmen halten …</div></div>`;
  document.body.appendChild(ov);
  const res = ov.querySelector('.scanres');
  ov.querySelector('#scanman').onsubmit = ev => { ev.preventDefault(); const c = String(new FormData(ev.target).get('c') || '').replace(/\D/g, ''); if (c.length >= 8) scanFound(c); };
  if (!('BarcodeDetector' in window)) { res.textContent = 'Dieser Browser kann keine Strichcodes erkennen – bitte die Nummer unter dem Strichcode eintippen.'; ov.querySelector('video').remove(); return; }
  try {
    const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    scanCtx.stream = st; const v = ov.querySelector('video'); v.srcObject = st; await v.play();
    const loop = async () => {
      if (!scanCtx || scanCtx.stop) return;
      try { const c = await det.detect(v); if (c.length) return scanFound(c[0].rawValue); } catch (err) { /* weiter */ }
      setTimeout(loop, 250);
    };
    loop();
  } catch (err) { res.textContent = 'Kamera nicht verfügbar – bitte die Nummer eintippen.'; }
}
function stopScan() {
  if (scanCtx) { scanCtx.stop = true; if (scanCtx.stream) scanCtx.stream.getTracks().forEach(t => t.stop()); }
  const ov = document.getElementById('scanov'); if (ov) ov.remove();
}
async function scanFound(code) {
  if (!scanCtx) return; scanCtx.stop = true;
  if (scanCtx.stream) scanCtx.stream.getTracks().forEach(t => t.stop());
  const ov = document.getElementById('scanov'), res = ov && ov.querySelector('.scanres'); if (!res) return;
  res.innerHTML = `Suche ${code} …`;
  let p = null; try { p = await offLookup(code); } catch (err) { /* offline */ }
  if (!p) { res.innerHTML = `Produkt ${code} nicht gefunden (oder offline). <button class="btn" data-scanx>Schließen</button>`; return; }
  const ing = offToIng(p), mode = scanCtx.mode;
  const portion = p.serving || 100;
  res.innerHTML = `<div class="scanprod"><b>${p.n.replace(/[<>&"]/g, '')}</b> <span class="muted">${p.brand.replace(/[<>&"]/g, '')} ${p.qty.replace(/[<>&"]/g, '')}</span><br>
    ${p.k100 ? `${p.k100} kcal · ${num(p.p100, 1)} g Eiweiß je 100 g` : 'keine Nährwerte hinterlegt'}</div>
    ${mode === 'snack' ? `<form id="scanuse" class="row" style="margin-top:8px"><label>Menge <input name="g" type="number" inputmode="numeric" value="${Math.round(portion)}" style="width:80px"> g</label><button class="btn primary">Als gegessen eintragen</button></form>` : ''}
    ${mode === 'stock' ? (ing ? `<p>Als <b>${ING[ing].n}</b> ins Lager (${LOCS[defaultLoc(ing)][0]} ${LOCS[defaultLoc(ing)][1]}).</p><form id="scanuse" class="row"><label>Menge <input name="g" type="number" inputmode="numeric" value="${parseInt(p.qty) || ''}" style="width:80px"> g</label><button class="btn primary">Einlagern</button></form>`
      : '<p>Keine passende Leo-Zutat gefunden – füge sie über die Suche hinzu.</p>') : ''}`;
  const f = res.querySelector('#scanuse');
  if (f) f.onsubmit = ev => {
    ev.preventDefault(); const g = +new FormData(f).get('g') || 0;
    if (mode === 'snack') { snackAdd(scanCtx.d, p.n, p.k100 * g / 100, p.p100 * g / 100); toast(`🍪 ${p.n} eingetragen (${Math.round(p.k100 * g / 100)} kcal).`); }
    else if (ing) { S.stock = S.stock || {}; if (S.stock[ing]) stockPut(ing, g); else S.stock[ing] = { g: g || null, loc: defaultLoc(ing), d: iso(today()) }; save(); toast(`${LOCS[S.stock[ing].loc][0]} ${ING[ing].n} eingelagert.`); }
    stopScan(); scanCtx = null; keepRender();
  };
}
document.addEventListener('click', e => {
  const s = e.target.closest('[data-scan]'); if (s) { startScan(s.dataset.scan, s.dataset.d); return; }
  if (e.target.closest('[data-scanx]')) { stopScan(); scanCtx = null; }
});

// Vergangene Tage einige Sekunden nach dem Start abschließen (erst nachdem der Haushalts-Abgleich angekommen ist)
setTimeout(() => { try { if (S.profile && stockOn()) stockCloseDays(); } catch (e) { /* egal */ } }, 6000);

/* ---------- Erfolgs-Momente (Konfetti) ---------- */
function celebrate(msg) {
  if (msg) toast(msg);
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#a8ee0c', '#ffffff', '#9fd8ff', '#ffd54a', '#e8789f'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw'; p.style.background = cols[i % cols.length];
    p.style.animationDelay = (Math.random() * 0.5) + 's'; p.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
    p.style.setProperty('--x', (Math.random() * 160 - 80) + 'px'); p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    if (i % 3 === 0) p.style.borderRadius = '50%';
    box.appendChild(p);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3500);
}

/* ---------- Freundliche leere Bereiche ---------- */
const emptyBox = (title, tip, icon = '') => `<div class="emptybox"><img src="images/logo-mini.png" alt=""><div><b>${icon} ${title}</b><div class="small muted">${tip}</div></div></div>`;

/* ---------- Startbildschirm ---------- */
(function splash() {
  const el = document.getElementById('splash'); if (!el) return;
  if (sessionStorage.getItem('fitplan_splash')) { el.remove(); return; }
  sessionStorage.setItem('fitplan_splash', '1');
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 600); }, 1100);
})();

/* ---------- Fehler-Melder ---------- */
const ERR_KEY = 'fitplan_errors';
function logError(msg, src) {
  try {
    const list = JSON.parse(localStorage.getItem(ERR_KEY) || '[]');
    list.unshift({ t: new Date().toISOString(), m: String(msg).slice(0, 300), s: String(src || '').slice(0, 300), v: (typeof APP_VERSION !== 'undefined' ? APP_VERSION : ''), tab: typeof tab !== 'undefined' ? tab : '' });
    localStorage.setItem(ERR_KEY, JSON.stringify(list.slice(0, 15)));
    if (!document.getElementById('errbar')) {
      const b = document.createElement('div'); b.id = 'errbar'; b.className = 'updbar';
      b.innerHTML = '<span>⚠️ Da ist etwas schiefgegangen.</span><button class="btn" type="button">Fehler melden</button><button class="btn icon" type="button" aria-label="Schließen">✕</button>';
      b.querySelector('.btn:not(.icon)').onclick = () => { b.remove(); showErrors(); };
      b.querySelector('.icon').onclick = () => b.remove();
      document.body.appendChild(b); setTimeout(() => b.remove(), 12000);
    }
  } catch (e) { /* nichts */ }
}
window.addEventListener('error', e => logError(e.message, (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno + (e.error && e.error.stack ? '\n' + e.error.stack : '')));
window.addEventListener('unhandledrejection', e => { const r = e.reason || {}; if (/Failed to fetch|NetworkError|AbortError/i.test(r.message || r)) return; logError(r.message || r, r.stack || 'Promise'); });
function errorReport() {
  const list = JSON.parse(localStorage.getItem(ERR_KEY) || '[]');
  return `Leo-Fehlerbericht\nGerät: ${navigator.userAgent}\nBildschirm: ${innerWidth}×${innerHeight}\n\n` + (list.map(x => `${x.t} [${x.tab}] ${x.m}\n${x.s}`).join('\n\n') || 'Keine Fehler gespeichert.');
}
function showErrors() {
  const m = document.getElementById('modal'); if (!m) return;
  const txt = errorReport().replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true"><div class="row spread"><h2 style="margin:0">⚠️ Fehlerbericht</h2><button class="btn icon" data-act="close" aria-label="Schließen">✕</button></div>
    <p class="small muted">Kopiere den Bericht und schick ihn an Claude – damit lässt sich der Fehler schnell finden. Es sind keine persönlichen Daten enthalten.</p>
    <textarea readonly rows="10" style="width:100%;font-size:.75rem">${txt}</textarea>
    <div class="row" style="margin-top:8px"><button class="btn primary" type="button" id="errCopy">📋 Kopieren</button><button class="btn" type="button" id="errClear">🗑️ Liste leeren</button></div></div>`;
  m.classList.remove('hidden'); document.body.classList.add('noscroll');
  m.querySelector('#errCopy').onclick = async () => { try { await navigator.clipboard.writeText(errorReport()); toast('📋 Kopiert.'); } catch (e) { m.querySelector('textarea').select(); document.execCommand('copy'); toast('📋 Kopiert.'); } };
  m.querySelector('#errClear').onclick = () => { localStorage.removeItem(ERR_KEY); toast('🗑️ Fehlerliste geleert.'); m.querySelector('textarea').value = 'Keine Fehler gespeichert.'; };
}

/* ---------- Hell / Dunkel ---------- */
function setTheme(light) {
  document.documentElement.classList.toggle('light', light);
  localStorage.setItem('fitplan_theme', light ? 'light' : 'dark');
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', light ? '#f3f5f2' : '#0e1013');
}
if (localStorage.getItem('fitplan_theme') === 'light') setTheme(true);
document.addEventListener('click', e => {
  if (!e.target.closest('[data-theme]')) return;
  setTheme(!document.documentElement.classList.contains('light')); if (typeof render === 'function') render();
});

/* ---------- Monatliche Backup-Erinnerung ---------- */
function backupReminder() {
  if (!S.profile) return '';
  const t = iso(today()), last = localStorage.getItem('fitplan_lastbackup'), snooze = localStorage.getItem('fitplan_lastbackup_snooze');
  if (snooze && snooze > t) return '';
  const due = last ? iso(addDays(parse(last), 30)) : iso(addDays(parse(S.profile.start || t), 14));
  if (due > t) return '';
  return `<div class="card info no-print">💾 <b>Zeit für eine Sicherung</b> – ${last ? 'die letzte ist über einen Monat her' : 'du hast noch keine'}. Das Backup enthält alles inkl. Fortschrittsfotos.
    <div class="row" style="margin-top:8px"><button class="btn primary" data-act="export">💾 Jetzt sichern</button><button class="btn" data-act="backupLater">Später</button></div></div>`;
}
