'use strict';
/*
 * Private Rezeptpakete (z. B. gekaufte Kochbücher).
 * Inhalte liegen NICHT im öffentlichen Code, sondern nur
 *   – lokal im Browser (IndexedDB) und
 *   – im eigenen Firebase-Projekt unter packs/<geheimer Paket-Code>.
 * Der Haushalt merkt sich die installierten Pakete (S.packs) – andere Geräte laden sie automatisch nach.
 */
const PACK_DB = 'fitplan-packs';
let installedPacks = {}; // code → pack

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(PACK_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('packs');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbAll() {
  const db = await idb();
  return new Promise((res, rej) => {
    const out = {}, tx = db.transaction('packs'), st = tx.objectStore('packs'), c = st.openCursor();
    c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); };
    c.onerror = () => rej(c.error);
  });
}
async function idbPut(code, pack) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('packs', 'readwrite'); tx.objectStore('packs').put(pack, code); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
async function idbDel(code) { const db = await idb(); return new Promise((res) => { const tx = db.transaction('packs', 'readwrite'); tx.objectStore('packs').delete(code); tx.oncomplete = res; }); }

// Paket in die App-Daten einhängen (Rezepte, Zutaten, Ballaststoffe, Gruppen)
function mergePack(code, pack) {
  for (const [k, v] of Object.entries(pack.ing || {})) if (!ING[k]) ING[k] = v;
  for (const [k, v] of Object.entries(pack.fiber || {})) if (FIBER[k] == null) FIBER[k] = v;
  for (const k of pack.vegfruit || []) if (!VEGFRUIT.includes(k)) VEGFRUIT.push(k);
  for (const [k, v] of Object.entries(pack.group || {})) if (!GROUP[k]) GROUP[k] = v;
  for (const r of pack.recipes || []) {
    if (RECIPES.some(x => x.id === r.id)) continue;
    if (!r.ing.every(([k]) => ING[k])) continue; // unbekannte Zutat → Rezept überspringen
    RECIPES.push(Object.assign({}, r, { pack: code, packName: pack.name }));
  }
  installedPacks[code] = pack;
}
function unmergePack(code) {
  for (let i = RECIPES.length - 1; i >= 0; i--) if (RECIPES[i].pack === code) RECIPES.splice(i, 1);
  delete installedPacks[code];
}

function packCode() {
  const a = new Uint8Array(15); crypto.getRandomValues(a);
  return 'p' + Array.from(a, b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
}
function validPack(p) { return p && typeof p === 'object' && Array.isArray(p.recipes) && p.recipes.length && p.name; }

// Beim Start: lokal gespeicherte Pakete laden, dann fehlende aus Firebase nachladen
async function initPacks() {
  try {
    const all = await idbAll();
    for (const [code, p] of Object.entries(all)) mergePack(code, p);
    if (Object.keys(all).length) refreshUI();
  } catch (e) { console.warn('Pakete konnten nicht geladen werden', e); }
  syncPacks();
}
let syncingPacks = false;
async function syncPacks() {
  if (syncingPacks || !S.packs || !S.packs.length) return;
  syncingPacks = true;
  try {
    for (const p of S.packs) {
      if (installedPacks[p.code]) continue;
      if (!window.FPSync || !window.FPSync.fetchPack) continue;
      const pack = await window.FPSync.fetchPack(p.code);
      if (pack) { await idbPut(p.code, pack); mergePack(p.code, pack); toast(`📚 Rezeptpaket „${pack.name}“ geladen (${pack.recipes.length} Rezepte).`); refreshUI(); }
    }
    // entfernte Pakete auch lokal löschen
    for (const code of Object.keys(installedPacks)) if (!S.packs.some(p => p.code === code)) { unmergePack(code); await idbDel(code); refreshUI(); }
  } catch (e) { console.warn(e); }
  syncingPacks = false;
}
function refreshUI() { if (typeof RUN === 'undefined' || !RUN) { if ($('#modal').classList.contains('hidden')) render(); } }

async function importPackFile(file) {
  let pack;
  try { pack = JSON.parse(await file.text()); } catch (e) { alert('Die Datei ist kein gültiges Rezeptpaket.'); return; }
  if (!validPack(pack)) { alert('Die Datei ist kein gültiges Rezeptpaket.'); return; }
  const code = packCode();
  const live = window.FPSync && window.FPSync.status === 'live';
  if (live) {
    toast('⏳ Rezeptpaket wird hochgeladen …');
    try { await window.FPSync.uploadPack(code, pack); }
    catch (e) { alert('Hochladen fehlgeschlagen: ' + e.message + '\n\nSind die Firebase-Regeln für „packs“ eingetragen?'); return; }
  }
  await idbPut(code, pack); mergePack(code, pack);
  S.packs = (S.packs || []).concat({ code, name: pack.name, count: pack.recipes.length, shared: live });
  save(); render();
  toast(`📚 ${pack.recipes.length} Rezepte aus „${pack.name}“ ${live ? 'für den ganzen Haushalt' : 'auf diesem Gerät'} hinzugefügt.`);
  offerReplan();
}
// Nach dem Import: Essensplan ab morgen neu würfeln, damit die neuen Rezepte gleich vorkommen
function offerReplan() {
  if (!S.profile) return;
  if (!confirm('Essensplan ab morgen mit den neuen Rezepten neu planen?\n\nVergangene Tage und heute bleiben, wie sie sind. Bereits Eingekauftes bleibt abgehakt – die Einkaufsliste zeigt danach nur, was zusätzlich fehlt.')) return;
  const cur = weekKey(new Date()), t = iso(today());
  for (const wk of Object.keys(S.meals)) {
    if (wk < cur) continue;
    if (wk > cur) { delete S.meals[wk]; continue; }
    const old = S.meals[wk]; genMeals(wk); // aktuelle Woche: nur die Tage ab morgen tauschen
    S.meals[wk].days.forEach((d, i) => { if (iso(addDays(parse(wk), i)) <= t) S.meals[wk].days[i] = old.days[i]; });
  }
  save(); render(); toast('🎲 Essensplan ab morgen neu geplant.');
}
async function addPackByCode(code) {
  if (S.packs && S.packs.some(p => p.code === code)) { toast('Dieses Paket ist schon installiert.'); return; }
  if (!window.FPSync || window.FPSync.status === 'unconfigured' || !window.FPSync.fetchPack) { alert('Dafür wird die Firebase-Verbindung benötigt.'); return; }
  toast('⏳ Rezeptpaket wird geladen …');
  const pack = await window.FPSync.fetchPack(code).catch(() => null);
  if (!validPack(pack)) { alert('Unter diesem Code wurde kein Rezeptpaket gefunden.'); return; }
  await idbPut(code, pack); mergePack(code, pack);
  S.packs = (S.packs || []).concat({ code, name: pack.name, count: pack.recipes.length, shared: true });
  save(); render();
  toast(`📚 „${pack.name}“ mit ${pack.recipes.length} Rezepten hinzugefügt.`);
  offerReplan();
}
async function removePack(code) {
  unmergePack(code); await idbDel(code);
  S.packs = (S.packs || []).filter(p => p.code !== code);
  // Gerichte aus dem Paket in künftigen Plänen ersetzen
  const t = iso(today());
  for (const wk of Object.keys(S.meals)) S.meals[wk].days.forEach((day, i) => {
    if (iso(addDays(parse(wk), i)) < t) return;
    for (const mt of MEALTYPES) if (!RECIPES.some(r => r.id === day[mt.id])) day[mt.id] = nextRecipe(mt.id, day[mt.id], S.meals[wk].days);
  });
  save(); render();
}

function packsCard() {
  const list = S.packs || [];
  return `<div class="card"><h2>📚 Private Rezeptpakete</h2>
    <p class="small muted">Für gekaufte Rezepte (z. B. Doc Felix). Sie liegen nur in eurem Haushalt bzw. eurer Firebase-Datenbank – nicht öffentlich.</p>
    ${list.length ? list.map(p => `<div class="rlist"><span class="rn"><b>${p.name}</b> <span class="muted small">· ${p.count} Rezepte${installedPacks[p.code] ? '' : ' · ⏳ wird geladen'}</span></span>
      ${p.shared ? `<button class="btn icon" data-act="packShare" data-k="${p.code}" title="Paket-Code teilen">📤</button>` : ''}
      <button class="btn icon danger" data-act="packDel" data-k="${p.code}" title="Entfernen">✕</button></div>`).join('') : '<p class="small muted">Noch keine Pakete installiert.</p>'}
    <div class="row" style="margin-top:10px">
      <label class="btn">📥 Paket-Datei importieren<input type="file" id="packFile" accept=".json,application/json" hidden></label>
    </div>
    <form id="packForm" class="row" style="margin-top:8px">
      <input type="text" name="code" placeholder="Paket-Code einer anderen Familie" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:200px" required>
      <button class="btn">Hinzufügen</button>
    </form>
    <p class="small muted" style="margin-bottom:0">Gekaufte Inhalte bitte nur im privaten Kreis teilen (Familie, enge Freunde) – so erlauben es die meisten Lizenzen.</p></div>`;
}

document.addEventListener('change', e => { if (e.target.id === 'packFile' && e.target.files[0]) importPackFile(e.target.files[0]); });
document.addEventListener('submit', e => {
  if (e.target.id !== 'packForm') return;
  e.preventDefault(); e.stopImmediatePropagation();
  const code = String(new FormData(e.target).get('code')).trim().toLowerCase();
  if (!/^p[a-z0-9]{12,}$/.test(code)) { alert('Das sieht nicht nach einem gültigen Paket-Code aus.'); return; }
  addPackByCode(code);
}, true);
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-act="packShare"],[data-act="packDel"]');
  if (!t) return;
  e.stopImmediatePropagation();
  const p = (S.packs || []).find(x => x.code === t.dataset.k);
  if (t.dataset.act === 'packDel') {
    if (confirm(`Rezeptpaket „${p.name}“ entfernen? Die Gerichte verschwinden aus allen künftigen Plänen.`)) removePack(p.code);
  } else {
    const text = `Rezeptpaket „${p.name}“ für Leo – unter ⚙️ Profil → 📚 Private Rezeptpakete diesen Paket-Code eingeben: ${p.code}`;
    try { if (navigator.share) await navigator.share({ title: 'Leo-Rezeptpaket', text }); else { await navigator.clipboard.writeText(p.code); toast('📋 Paket-Code kopiert.'); } }
    catch (err) { if (err && err.name !== 'AbortError') prompt('Paket-Code kopieren:', p.code); }
  }
}, true);

initPacks();
