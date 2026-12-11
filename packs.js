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
  // Texte aus fremden Dateien entschärfen (kein HTML), Bilder nur als eingebettete Fotos
  const txt = s => String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/[<>]/g, '').replace(/"/g, '“');
  const name = txt(pack.name);
  for (const r of pack.recipes || []) {
    if (!r || typeof r.id !== 'string' || !Array.isArray(r.ing) || RECIPES.some(x => x.id === r.id)) continue;
    if (!r.ing.every(([k]) => ING[k])) continue; // unbekannte Zutat → Rezept überspringen
    const c = Object.assign({}, r, { pack: code, packName: name, n: txt(r.n), id: r.id.replace(/[^\w-]/g, '') });
    for (const k of ['src', 'note', 'hack']) if (c[k] != null) c[k] = txt(c[k]);
    c.steps = (Array.isArray(r.steps) ? r.steps : []).map(txt);
    c.min = Math.max(1, Math.min(600, +r.min || 20));
    if (r.img && !(typeof r.img === 'string' && /^(data:image\/[a-z+]+;base64,|https:\/\/|images\/)[^"'<>\s]*$/.test(r.img))) delete c.img;
    RECIPES.push(c);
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
const packName = s => String(s || '').replace(/<[^>]*>/g, '').replace(/[<>"&]/g, '').trim().slice(0, 60) || 'Rezeptpaket';
function validPack(p) { return p && typeof p === 'object' && Array.isArray(p.recipes) && (p.recipes.length || (Array.isArray(p.fav) && p.fav.length)) && p.name; }

/* ---------- Eigene Rezepte & Favoriten exportieren (als Paket-Datei, die andere Leo-Nutzer importieren können) ---------- */
// Rezepte aus gekauften Kochbüchern (Pakete) werden bewusst NICHT exportiert – nur selbst angelegte Rezepte
// und Favoriten aus Leos eigener Sammlung (die hat jede Leo-App ohnehin, exportiert wird dort nur die Markierung).
function exportStats() {
  const mine = (S.myRecipes || []).filter(r => r && r.id);
  const favIds = Object.keys(S.fav || {}).filter(id => S.fav[id]);
  const favOk = favIds.filter(id => { const r = RECIPES.find(x => x.id === id); return r && !r.pack && !r.mine; });
  return { mine, favOk, favSkip: favIds.filter(id => { const r = RECIPES.find(x => x.id === id); return r && r.pack; }).length };
}
function openExport() {
  const s = exportStats();
  if (!s.mine.length && !s.favOk.length) { alert('Du hast noch keine eigenen Rezepte oder Favoriten zum Exportieren.\n\nEigene Rezepte legst du im Essensplan bzw. Rezeptbuch über „＋ Eigenes Rezept“ an, Favoriten mit ⭐.'); return; }
  $('#modal').innerHTML = `<div class="box" role="dialog" aria-modal="true">
    <div class="row spread"><h2 style="margin:0">📤 Rezepte exportieren</h2><button class="btn icon" data-act="close" aria-label="Schließen">✕</button></div>
    <p class="small muted">Leo erstellt eine Datei, die du z. B. per WhatsApp oder Mail weitergeben kannst. Andere importieren sie unter ⚙️ Einstellungen → 📚 Rezeptpakete → „📥 Paket-Datei importieren“ – bei ihnen wird dabei nichts überschrieben.</p>
    <form id="expForm">
      <label class="tgl"><input type="checkbox" name="mine" ${s.mine.length ? 'checked' : 'disabled'}><span class="tsw"></span><span class="tlb"><b>🏠 Eigene Rezepte (${s.mine.length})</b><span>mit Zutaten, Zubereitung und Foto</span></span></label>
      <label class="tgl"><input type="checkbox" name="fav" ${s.favOk.length ? 'checked' : 'disabled'}><span class="tsw"></span><span class="tlb"><b>⭐ Favoriten (${s.favOk.length})</b><span>werden beim Empfänger als Favoriten markiert</span></span></label>
      ${s.favSkip ? `<p class="small muted">${s.favSkip} Favorit(en) aus gekauften Kochbüchern bleiben privat und werden nicht exportiert.</p>` : ''}
      <label class="f" style="margin-top:10px">Name der Sammlung<input name="n" maxlength="50" value="${String('Rezepte von ' + ((S.profile && S.profile.name) || 'Leo')).replace(/"/g, '')}"></label>
      <div class="row" style="margin-top:12px"><button class="btn primary">📤 Datei erstellen</button></div>
    </form></div>`;
  $('#modal').classList.remove('hidden'); document.body.classList.add('noscroll');
}
async function doExport(fd) {
  const s = exportStats(), recipes = fd.get('mine') ? s.mine.map(r => JSON.parse(JSON.stringify(r))) : [], fav = fd.get('fav') ? s.favOk : [];
  if (fd.get('mine') && fd.get('fav')) for (const r of recipes) if (S.fav[r.id]) fav.push(r.id); // eigene Favoriten bleiben Favoriten
  if (!recipes.length && !fav.length) { alert('Bitte mindestens eins auswählen.'); return; }
  const ing = {};
  for (const r of recipes) for (const [k] of r.ing) if (ING[k]) ing[k] = ING[k]; // Nährwerte der Zutaten mitgeben, falls der Empfänger sie nicht kennt
  const group = {}; for (const k in ing) if (GROUP[k]) group[k] = GROUP[k];
  const name = String(fd.get('n') || 'Meine Rezepte').replace(/[<>"&]/g, '').trim().slice(0, 50) || 'Meine Rezepte';
  const pack = { name, kind: 'leo-export', created: iso(new Date()), recipes, fav, ing, group };
  const fn = `leo-rezepte-${iso(new Date())}.json`, blob = new Blob([JSON.stringify(pack)], { type: 'application/json' });
  const file = new File([blob], fn, { type: 'application/json' });
  closeModal();
  const msg = `📤 ${recipes.length ? recipes.length + ' Rezepte' : ''}${recipes.length && fav.length ? ' und ' : ''}${fav.length ? fav.length + ' Favoriten' : ''} exportiert.`;
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); toast(msg); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fn; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500); toast(msg);
}
// Favoriten aus einer Export-Datei übernehmen (nur Rezepte, die es hier gibt)
function applyImportedFavs(pack) {
  const ids = (Array.isArray(pack.fav) ? pack.fav : []).filter(id => typeof id === 'string' && RECIPES.some(r => r.id === id) && !S.fav[id]);
  if (!ids.length) return 0;
  if (!confirm(`${ids.length} Favorit(en) aus „${pack.name}“ auch bei dir als ⭐ Favorit markieren?\n\nFavoriten gelten für den ganzen Haushalt und werden öfter eingeplant.`)) return 0;
  for (const id of ids) S.fav[id] = true;
  return ids.length;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'expForm') return;
  e.preventDefault(); e.stopImmediatePropagation();
  doExport(new FormData(e.target));
}, true);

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
  pack.name = packName(pack.name);
  // Nur Favoriten (keine neuen Rezepte): kein Paket anlegen, nur die Sterne setzen
  if (!pack.recipes.length) {
    const n = applyImportedFavs(pack);
    if (n) { save(); render(); toast(`⭐ ${n} Favoriten übernommen.`); } else toast('Keine neuen Favoriten – alle sind schon markiert oder hier nicht vorhanden.');
    return;
  }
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
  if (applyImportedFavs(pack)) { save(); render(); }
  offerReplan();
}
// Nach dem Import: Essensplan ab morgen neu würfeln, damit die neuen Rezepte gleich vorkommen
function offerReplan(what = 'mit den neuen Rezepten') {
  if (!S.profile) return;
  if (!confirm(`Essensplan ab morgen ${what} neu planen?\n\nVergangene Tage und heute bleiben, wie sie sind. Bereits Eingekauftes bleibt abgehakt – die Einkaufsliste zeigt danach nur, was zusätzlich fehlt.`)) return;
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
  pack.name = packName(pack.name);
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

/* ---------- Rezeptlisten im Essensplan: an/aus + alle als Favorit ---------- */
const MT_SHORT = { fruehstueck: 'Frühstück', mittag: 'Mittag', abend: 'Abend', snack: 'Snack' };
function srcLists() {
  const m = new Map();
  for (const r of RECIPES) { const k = listKey(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
  return [...m.entries()].sort((a, b) => (a[0].startsWith('🐆') ? -1 : b[0].startsWith('🐆') ? 1 : a[0].localeCompare(b[0], 'de')));
}
function srcCard() {
  const lists = srcLists(), off = srcOff();
  if (lists.length < 2) return '';
  const veg = S.profile.diet === 'veg';
  // Reicht die Auswahl? Pro Mahlzeit zählen, was aus den eingeschalteten Listen übrig bleibt
  const short = (S.profile.meals === 4 ? ['fruehstueck', 'mittag', 'abend', 'snack'] : ['fruehstueck', 'mittag', 'abend']).map(t => {
    const n = RECIPES.filter(r => r.t === t && !r.cake && !S.ban[r.id] && (!veg || r.veg) && !off.includes(listKey(r))).length;
    return n < SRC_MIN ? `${MT_SHORT[t]}: ${n}` : null;
  }).filter(Boolean);
  const rows = lists.map(([k, rs]) => {
    const on = !off.includes(k), favN = rs.filter(r => S.fav[r.id]).length, allFav = favN === rs.length;
    const esc = k.replace(/"/g, '&quot;');
    return `<div class="srcrow"><label class="tgl"><input type="checkbox" role="switch" data-src="${esc}" ${on ? 'checked' : ''}><span class="tsw" aria-hidden="true"></span>
      <span class="tlb"><b>${k}</b><span>${rs.length} Rezepte${favN ? ` · ⭐ ${favN}` : ''}${on ? '' : ' · nicht im Plan'}</span></span></label>
      <button class="btn small ${allFav ? 'on' : ''}" data-act="srcFav" data-k="${esc}" title="${allFav ? 'Favoriten dieser Liste entfernen' : 'Alle Rezepte dieser Liste als Favorit markieren'}">${allFav ? '★ Alle Favorit' : '☆ Alle als Favorit'}</button></div>`;
  }).join('');
  return `<div class="card"><h2>🍽️ Rezeptlisten im Essensplan</h2>
    <p class="small muted">Gilt für den ganzen Haushalt und wirkt sofort. Ausgeschaltete Listen bleiben im Rezeptbuch, werden aber nicht mehr eingeplant. „☆ Alle als Favorit“ markiert jedes Rezept der Liste mit ⭐ – Favoriten plant Leo deutlich öfter ein.</p>
    ${rows}
    ${short.length ? `<p class="small warnline">⚠️ Wenig Auswahl in den gewählten Listen (${short.join(', ')} Rezepte). Damit sich nichts ständig wiederholt, ergänzt Leo dort mit Rezepten aus den anderen Listen.</p>` : ''}</div>`;
}
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.src;
  if (k == null) return;
  const off = new Set(srcOff());
  if (e.target.checked) off.delete(k); else off.add(k);
  if (RECIPES.every(r => off.has(listKey(r)))) { e.target.checked = true; alert('Mindestens eine Rezeptliste muss eingeschaltet bleiben.'); return; }
  setHH('srcOff', [...off]); save(); render();
  toast(e.target.checked ? `✅ ${k} wird wieder eingeplant.` : `⏸️ ${k} wird nicht mehr eingeplant.`);
  offerReplan('mit den gewählten Rezeptlisten');
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act="srcFav"]');
  if (!t) return;
  e.stopImmediatePropagation();
  const k = t.dataset.k, rs = RECIPES.filter(r => listKey(r) === k), allFav = rs.every(r => S.fav[r.id]);
  if (allFav) {
    if (!confirm(`Bei allen ${rs.length} Rezepten aus „${k}“ den Favoriten-Stern entfernen?`)) return;
    for (const r of rs) delete S.fav[r.id];
    save(); render(); toast(`☆ Favoriten aus „${k}“ entfernt.`);
  } else {
    const n = rs.filter(r => !S.fav[r.id]).length;
    if (rs.length > 40 && !confirm(`Wirklich alle ${rs.length} Rezepte aus „${k}“ als Favorit markieren?\n\nBei so vielen Favoriten verliert der Stern seine Wirkung etwas.`)) return;
    for (const r of rs) S.fav[r.id] = true;
    save(); render(); toast(`⭐ ${n} Rezepte aus „${k}“ als Favorit markiert.`);
  }
  offerReplan('mit den neuen Favoriten');
}, true);

function packsCard() {
  const list = S.packs || [];
  return `<div class="card"><h2>📚 Private Rezeptpakete</h2>
    <p class="small muted">Für gekaufte Rezepte (z. B. Doc Felix). Sie liegen nur in eurem Haushalt bzw. eurer Firebase-Datenbank – nicht öffentlich.</p>
    ${list.length ? list.map(p => `<div class="rlist"><span class="rn"><b>${packName(p.name)}</b> <span class="muted small">· ${p.count} Rezepte${installedPacks[p.code] ? '' : ' · ⏳ wird geladen'}</span></span>
      ${p.shared ? `<button class="btn icon" data-act="packShare" data-k="${p.code}" title="Paket-Code teilen">📤</button>` : ''}
      <button class="btn icon danger" data-act="packDel" data-k="${p.code}" title="Entfernen">✕</button></div>`).join('') : '<p class="small muted">Noch keine Pakete installiert.</p>'}
    <div class="row" style="margin-top:10px">
      <label class="btn">📥 Paket-Datei importieren<input type="file" id="packFile" accept=".json,application/json" hidden></label>
      <button class="btn" data-act="recExport">📤 Meine Rezepte & Favoriten exportieren</button>
    </div>
    <p class="small muted">📤 Export: deine eigenen Rezepte und ⭐ Favoriten als Datei zum Weitergeben – z. B. an Freunde, die auch Leo nutzen. Gekaufte Kochbuch-Rezepte bleiben dabei privat.</p>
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
  const t = e.target.closest('[data-act="packShare"],[data-act="packDel"],[data-act="recExport"]');
  if (!t) return;
  e.stopImmediatePropagation();
  if (t.dataset.act === 'recExport') { openExport(); return; }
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
