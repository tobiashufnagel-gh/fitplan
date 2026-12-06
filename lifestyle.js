'use strict';
/*
 * Lifestyle & Erholung: Wellness, Freizeit und Me-Time festhalten (persönlich).
 * S.life = [{ id, d: 'JJJJ-MM-TT', t: Art, min: Minuten, x: Zusatz (z. B. Saunagänge / Wassertemperatur), mood: 1–3, n: Notiz }]
 */
// [Schlüssel, Symbol, Name, Gruppe, MET (für bewegte Aktivitäten, sonst 0), Zusatzfeld, Standard-Minuten, Tipp]
const LIFE = [
  ['sauna', '🧖', 'Sauna', 'well', 0, ['Gänge', 3], 60, 'Pro Gang 8–15 Min., danach abkühlen und ruhen. Vorher und nachher viel trinken – nicht mit vollem Magen oder Alkohol.'],
  ['infrarot', '🔴', 'Infrarotkabine', 'well', 0, null, 30, 'Sanfter als Sauna, gut für Rücken und Muskeln nach dem Training. Danach Wasser trinken.'],
  ['eisbad', '🧊', 'Eisbad / Kaltwasser', 'well', 0, ['°C Wasser', 8], 3, 'Langsam steigern: Anfangs 1–2 Min. reichen. Nie allein, ruhig atmen, danach warm anziehen. Bei Herz-Kreislauf-Problemen vorher ärztlich abklären.'],
  ['kaltdusche', '🚿', 'Kalt duschen', 'well', 0, null, 2, 'Am Ende der Dusche 30–60 Sek. kalt – weckt auf und stärkt die Abwehr.'],
  ['therme', '♨️', 'Therme & Spa', 'well', 0, null, 180, 'Zwischendurch ruhen und trinken – Thermalwasser kreislaufschonend genießen.'],
  ['massage', '💆', 'Massage', 'well', 0, null, 60, 'Danach viel trinken und den Tag ruhig ausklingen lassen.'],
  ['meditation', '🧘', 'Meditation / Atemübung', 'well', 0, null, 10, 'Schon 5–10 Min. täglich senken Stress messbar. Feste Uhrzeit hilft.'],
  ['nap', '😴', 'Powernap', 'well', 0, null, 20, 'Ideal sind 10–20 Min. am frühen Nachmittag – länger macht eher müde.'],
  ['natur', '🌳', 'Spaziergang in der Natur', 'aktiv', 3.0, null, 45, 'Wald & Grün senken Stresshormone – ohne Handy doppelt erholsam.'],
  ['wandern', '🥾', 'Ausflug / Wandern', 'aktiv', 5.3, null, 180, 'Wasser, Snack und Sonnenschutz mitnehmen.'],
  ['rad', '🚲', 'Radtour (gemütlich)', 'aktiv', 4.0, null, 90, 'Gemütliches Tempo zählt als Erholung und Bewegung.'],
  ['garten', '🌱', 'Gartenarbeit', 'aktiv', 3.8, null, 60, 'Rücken gerade, aus den Knien heben.'],
  ['tanzen', '💃', 'Tanzen', 'aktiv', 5.0, null, 90, 'Macht gute Laune und trainiert Koordination.'],
  ['stadt', '🏙️', 'Stadtbesuch', 'freizeit', 2.5, null, 240, 'Viele Schritte nebenbei – bequeme Schuhe!'],
  ['shopping', '🛍️', 'Shopping', 'freizeit', 2.0, null, 120, 'Zählt als lockere Bewegung – Treppe statt Rolltreppe.'],
  ['kino', '🎬', 'Kino', 'freizeit', 0, null, 150, 'Tipp: Wasser oder ungesüßter Tee statt Riesen-Cola und Popcorn.'],
  ['kultur', '🎭', 'Konzert / Theater', 'freizeit', 0, null, 150, ''],
  ['museum', '🖼️', 'Museum / Ausstellung', 'freizeit', 2.0, null, 120, ''],
  ['restaurant', '🍽️', 'Essen gehen', 'freizeit', 0, null, 120, 'Genießen! Trag es bei Bedarf als Snack/Extra auf „Heute“ ein.'],
  ['freunde', '👫', 'Freunde / Familie treffen', 'sozial', 0, null, 120, 'Soziale Kontakte sind einer der stärksten Faktoren für Gesundheit und Lebensfreude.'],
  ['spiele', '🎲', 'Spieleabend', 'sozial', 0, null, 120, ''],
  ['date', '❤️', 'Date / Zeit zu zweit', 'sozial', 0, null, 120, ''],
  ['lesen', '📚', 'Lesen', 'zeit', 0, null, 30, 'Abends lesen statt Bildschirm verbessert den Schlaf.'],
  ['hobby', '🎨', 'Hobby / kreativ sein', 'zeit', 0, null, 60, ''],
  ['musik', '🎸', 'Musik machen', 'zeit', 0, null, 45, ''],
  ['detox', '📵', 'Digital Detox', 'zeit', 0, null, 120, 'Handy bewusst weglegen – schon 1–2 Stunden machen den Kopf frei.'],
];
const LIFE_GROUPS = { well: '🧖 Wellness & Erholung', aktiv: '🌳 Draußen & aktiv', freizeit: '🎬 Freizeit & Kultur', sozial: '👫 Miteinander', zeit: '📚 Me-Time' };
const LIFE_RELAX = new Set(['well', 'zeit']); // zählt als „Erholung“
const lifeOf = k => LIFE.find(x => x[0] === k);
const lifeList = () => (S.life || []).filter(x => lifeOf(x.t));
const lifeWeek = wk => lifeList().filter(x => weekKey(parse(x.d)) === wk);
// nur der Mehrverbrauch gegenüber Ruhe (MET − 1), damit lange Ausflüge nicht überschätzt werden
const lifeKcal = (x, w) => { const L = lifeOf(x.t); return L && L[4] > 1 ? Math.round((L[4] - 1) * w * (x.min || 0) / 60) : 0; };
let lifePick = null, lifeTab = 'well';

function lifeGoal() { return (S.profile && S.profile.lifeGoal) || 2; } // Erholungs-Momente pro Woche
function lifeStreak() { // Wochen in Folge mit erreichtem Erholungsziel
  let n = 0, wk = weekKey(today());
  if (lifeWeek(wk).filter(x => LIFE_RELAX.has(lifeOf(x.t)[3])).length < lifeGoal()) wk = iso(addDays(parse(wk), -7)); // laufende Woche noch offen
  for (let i = 0; i < 104; i++, wk = iso(addDays(parse(wk), -7))) { if (lifeWeek(wk).filter(x => LIFE_RELAX.has(lifeOf(x.t)[3])).length >= lifeGoal()) n++; else break; }
  return n;
}

function vLifestyle() {
  const wk = weekKey(today()), week = lifeWeek(wk), w = currentWeight();
  const relax = week.filter(x => LIFE_RELAX.has(lifeOf(x.t)[3])).length, goal = lifeGoal();
  const mins = week.reduce((a, x) => a + (x.min || 0), 0), kcal = week.reduce((a, x) => a + lifeKcal(x, w), 0);
  const month = lifeList().filter(x => x.d >= iso(addDays(today(), -30)));
  const top = Object.entries(month.reduce((o, x) => (o[x.t] = (o[x.t] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const pct = Math.min(1, relax / goal), C = 2 * Math.PI * 34;
  const L = lifePick && lifeOf(lifePick);
  const recent = lifeList().slice().sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id)).slice(0, 12);
  return `<h1>🌿 Lifestyle & Erholung</h1>
  <div class="card lifehero">
    <svg viewBox="0 0 80 80" class="lring"><circle cx="40" cy="40" r="34" class="bg"/><circle cx="40" cy="40" r="34" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/><text x="40" y="44" text-anchor="middle">${relax}/${goal}</text></svg>
    <div><b>${relax >= goal ? 'Erholungsziel erreicht 🎉' : 'Erholung diese Woche'}</b>
      <div class="small muted">${relax >= goal ? 'Super, dein Akku dankt es dir.' : `Noch ${goal - relax} × Wellness oder Me-Time bis zu deinem Wochenziel.`}</div>
      <div class="small" style="margin-top:4px">⏱ ${num(mins)} Min. Freizeit${kcal ? ` · 🔥 ≈ ${num(kcal)} kcal nebenbei` : ''}${lifeStreak() > 1 ? ` · 🔥 ${lifeStreak()} Wochen in Folge` : ''}</div></div>
  </div>
  <div class="card">
    <h2>＋ Eintragen</h2>
    <div class="seg lifeseg">${Object.entries(LIFE_GROUPS).map(([g, n]) => `<button class="btn ${lifeTab === g ? 'on' : ''}" data-life="tab" data-g="${g}">${n.split(' ')[0]}</button>`).join('')}</div>
    <p class="small muted" style="margin:4px 0 8px">${LIFE_GROUPS[lifeTab]}</p>
    <div class="lifegrid">${LIFE.filter(x => x[3] === lifeTab).map(([k, i, n]) => `<button class="lifebtn ${lifePick === k ? 'on' : ''}" data-life="pick" data-k="${k}"><span>${i}</span>${n}</button>`).join('')}</div>
    ${L ? `<form class="lifeform" data-k="${L[0]}">
      ${L[7] ? `<p class="small info" style="margin:8px 0">💡 ${L[7]}</p>` : ''}
      <div class="form-grid">
        <label class="f">Datum<input type="date" name="d" value="${iso(today())}" max="${iso(today())}"></label>
        <label class="f">Dauer (Min.)<input type="number" name="min" min="1" max="1440" value="${L[6]}" inputmode="numeric"></label>
        ${L[5] ? `<label class="f">${L[5][0]}<input type="number" name="x" min="0" max="40" value="${L[5][1]}" inputmode="numeric"></label>` : ''}
        <label class="f">Wie war's?<select name="mood"><option value="3">😊 richtig gut</option><option value="2" selected>🙂 gut</option><option value="1">😐 naja</option></select></label>
        <label class="f" style="grid-column:1/-1">Notiz (optional)<input name="n" maxlength="60" placeholder="z. B. Therme Erding mit Lisa"></label>
      </div>
      <div class="row" style="margin-top:8px"><button class="btn primary">${L[1]} ${L[2]} speichern</button></div></form>` : '<p class="small muted" style="margin-bottom:0">Antippen, was du gemacht hast.</p>'}
  </div>
  ${top.length ? `<div class="card"><h2>📊 Deine Favoriten (30 Tage)</h2><div class="lifetop">${top.map(([k, c]) => `<div><span>${lifeOf(k)[1]}</span><b>${c}×</b><span class="small muted">${lifeOf(k)[2]}</span></div>`).join('')}</div></div>` : ''}
  <div class="card"><h2>🗓️ Zuletzt</h2>
    ${recent.length ? recent.map(x => { const Lx = lifeOf(x.t); return `<div class="liferow"><span class="lic">${Lx[1]}</span><span class="ltx"><b>${Lx[2]}</b>${x.n ? ` <span class="small">· ${x.n}</span>` : ''}<span class="small muted">${DAYS[wd(parse(x.d))]} ${dm(parse(x.d))} · ${x.min || '–'} Min.${x.x != null && Lx[5] ? ` · ${x.x} ${Lx[5][0]}` : ''}${lifeKcal(x, w) ? ` · ≈ ${lifeKcal(x, w)} kcal` : ''} · ${['', '😐', '🙂', '😊'][x.mood || 2]}</span></span>
      <button class="btn icon" data-life="del" data-id="${x.id}" aria-label="Löschen">✕</button></div>`; }).join('')
      : emptyBox('Noch nichts eingetragen', 'Sauna, Kino, Stadtbummel oder ein Abend mit Freunden – alles, was dir guttut, zählt.', '🌿')}
  </div>
  <div class="card"><h2>⚙️ Ziel</h2><label class="f">Erholungs-Momente pro Woche (Wellness & Me-Time)
    <select data-life="goal">${[1, 2, 3, 4, 5, 7].map(n => `<option value="${n}" ${n === goal ? 'selected' : ''}>${n}×</option>`).join('')}</select></label>
    <p class="small muted" style="margin-bottom:0">Erholung gehört zum Training dazu: Schlaf, Wärme, Kälte und Zeit für dich senken Stress, verbessern die Regeneration und helfen beim Abnehmen (weniger Heißhunger durch Stress).</p></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-life]'); if (!b || b.tagName === 'SELECT') return;
  if (b.dataset.life === 'tab') { lifeTab = b.dataset.g; lifePick = null; }
  if (b.dataset.life === 'pick') lifePick = lifePick === b.dataset.k ? null : b.dataset.k;
  if (b.dataset.life === 'del') {
    const arr = S.life || [], i = arr.findIndex(x => x.id === b.dataset.id); if (i < 0) return;
    const [gone] = arr.splice(i, 1); save();
    undoToast(`${lifeOf(gone.t)[1]} ${lifeOf(gone.t)[2]} entfernt.`, () => { arr.splice(i, 0, gone); save(); keepRender(); });
  }
  keepRender();
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || t.dataset.life !== 'goal' || !S.profile) return;
  S.profile.lifeGoal = Number(t.value); save(); keepRender();
});
document.addEventListener('submit', e => {
  const f = e.target; if (!f.classList || !f.classList.contains('lifeform')) return;
  e.preventDefault(); const fd = new FormData(f), k = f.dataset.k, L = lifeOf(k); if (!L) return;
  const d = String(fd.get('d') || iso(today())), x = fd.get('x');
  const before = lifeWeek(weekKey(parse(d))).filter(y => LIFE_RELAX.has(lifeOf(y.t)[3])).length;
  S.life = (S.life || []).concat({ id: 'l' + Date.now().toString(36), d, t: k, min: Math.max(0, Math.min(1440, +fd.get('min') || 0)), x: x != null && x !== '' ? Number(x) : undefined, mood: Number(fd.get('mood')) || 2, n: String(fd.get('n') || '').replace(/[<>"&]/g, '').slice(0, 60) });
  const lim = iso(addDays(today(), -730)); S.life = S.life.filter(y => y.d >= lim);
  save(); lifePick = null;
  const after = before + (LIFE_RELAX.has(L[3]) ? 1 : 0);
  if (before < lifeGoal() && after >= lifeGoal() && weekKey(parse(d)) === weekKey(today())) celebrate('🌿 Erholungsziel der Woche erreicht!');
  else toast(`${L[1]} ${L[2]} eingetragen – schön!`);
  keepRender();
});
// Kleine Übersicht für „Heute“ und „Verlauf“
function lifeTodayChip() {
  const t = iso(today()), todays = lifeList().filter(x => x.d === t);
  const wk = lifeWeek(weekKey(today())), relax = wk.filter(x => LIFE_RELAX.has(lifeOf(x.t)[3])).length;
  return `<button class="card lifechip" data-tab="lifestyle">🌿 <b>Lifestyle</b> – ${todays.length ? 'heute: ' + todays.map(x => lifeOf(x.t)[1]).join(' ') : 'Sauna, Kino, Natur …? Antippen zum Eintragen'}<span class="small muted"> · Erholung ${relax}/${lifeGoal()} diese Woche ›</span></button>`;
}
function lifeStatsCard() {
  const list = lifeList(); if (!list.length) return '';
  const weeks = Array.from({ length: 8 }, (_, i) => weekKey(addDays(today(), -7 * (7 - i))));
  const vals = weeks.map(wk => lifeWeek(wk).length), mx = Math.max(1, ...vals);
  return `<div class="card"><h2>🌿 Lifestyle & Erholung</h2>
    <div class="lifebars">${vals.map((v, i) => `<div title="KW ${isoWeek(parse(weeks[i]))}: ${v}"><i style="height:${Math.round(v / mx * 100)}%"></i><span class="small muted">${v}</span></div>`).join('')}</div>
    <p class="small muted" style="margin-bottom:0">Einträge pro Woche (letzte 8 Wochen) · insgesamt ${list.length} · ${lifeStreak()} ${lifeStreak() === 1 ? 'Woche' : 'Wochen'} in Folge Erholungsziel erreicht</p></div>`;
}
