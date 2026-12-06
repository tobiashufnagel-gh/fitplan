'use strict';
/*
 * Wetter & Pollen (Open-Meteo, kostenlos, ohne Anmeldung) · Wochenrückblick zum Teilen · Trainings-Protokoll ·
 * Einkaufsliste als Bild.
 * S.profile.loc = { n, lat, lon }   S.profile.pollen = ['birke', …]   (persönlich)
 * S.tlog = { Übungsname: [{ d, v, lv }] }                              (persönlich)
 */

/* ======================= Wetter & Pollen ======================= */
const WX_KEY = 'fitplan_wx';
const POLLEN = [['erle', 'Erle', 'alder_pollen'], ['birke', 'Birke', 'birch_pollen'], ['graeser', 'Gräser', 'grass_pollen'], ['beifuss', 'Beifuß', 'mugwort_pollen'], ['ambrosia', 'Ambrosia', 'ragweed_pollen']];
const WMO = c => c === 0 ? ['☀️', 'sonnig'] : c <= 2 ? ['🌤️', 'heiter'] : c === 3 ? ['☁️', 'bewölkt'] : c <= 48 ? ['🌫️', 'Nebel'] : c <= 57 ? ['🌦️', 'Niesel'] : c <= 67 ? ['🌧️', 'Regen'] : c <= 77 ? ['🌨️', 'Schnee'] : c <= 82 ? ['🌧️', 'Schauer'] : c <= 86 ? ['🌨️', 'Schneeschauer'] : ['⛈️', 'Gewitter'];
const pollenLevel = v => v == null ? null : v < 10 ? ['gering', 'g'] : v < 50 ? ['mäßig', 'm'] : v < 200 ? ['hoch', 'b'] : ['sehr hoch', 'b'];
let wxLoading = false, locHits = null;
function wxData() { try { const c = JSON.parse(localStorage.getItem(WX_KEY) || 'null'); const L = S.profile && S.profile.loc; return c && L && c.lat === L.lat && c.lon === L.lon ? c : null; } catch (e) { return null; } }
async function wxLoad(force) {
  const L = S.profile && S.profile.loc; if (!L || wxLoading) return;
  const c = wxData(); if (!force && c && Date.now() - c.t < 3600e3) return;
  wxLoading = true;
  try {
    const q = `latitude=${L.lat}&longitude=${L.lon}&timezone=Europe%2FBerlin`;
    const [w, p] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?${q}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max&forecast_days=3`).then(r => r.json()),
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}&hourly=${POLLEN.map(x => x[2]).join(',')}&forecast_days=2`).then(r => r.json()).catch(() => null),
    ]);
    const pol = {};
    if (p && p.hourly) for (const [k, , api] of POLLEN) {
      const vals = p.hourly[api] || [], times = p.hourly.time || [];
      for (let day = 0; day < 2; day++) { const d = iso(addDays(today(), day)); const vs = vals.filter((_, i) => (times[i] || '').startsWith(d)).filter(v => v != null); (pol[d] = pol[d] || {})[k] = vs.length ? Math.max(...vs) : null; }
    }
    localStorage.setItem(WX_KEY, JSON.stringify({ t: Date.now(), lat: L.lat, lon: L.lon, d: w.daily, pol }));
    if (['heute', 'gesundheit', 'training'].includes(tab)) keepRender();
  } catch (e) { /* offline – später nochmal */ } finally { wxLoading = false; }
}
const OUTDOOR = new Set(['gehen', 'intervall', 'rad', 'cardio', 'beach']);
function wxCard() {
  if (!S.profile) return '';
  const L = S.profile.loc;
  if (!L) return `<div class="card wxcard"><b>🌤️ Wetter & Pollen</b> <span class="small muted">– für Tipps zum Training draußen und bei Heuschnupfen</span>
    <form id="locform" class="row" style="margin-top:8px"><input name="q" placeholder="Wohnort, z. B. München" maxlength="40" style="flex:1"><button class="btn">Suchen</button></form>
    ${locHits ? locHits.map((h, i) => `<button class="btn" style="margin:6px 6px 0 0" data-wx="pick" data-i="${i}">📍 ${nfEsc(h.name)}${h.admin1 ? ', ' + nfEsc(h.admin1) : ''}${h.country_code && h.country_code !== 'DE' ? ' (' + nfEsc(h.country_code) + ')' : ''}</button>`).join('') || '<p class="small muted">Nichts gefunden.</p>' : ''}
    <p class="small muted" style="margin-bottom:0">Der Ort wird nur an Open-Meteo gesendet (freier Wetterdienst, ohne Anmeldung) und bleibt auf deinem Gerät.</p></div>`;
  const c = wxData(); setTimeout(wxLoad, 300);
  if (!c || !c.d) return `<div class="card wxcard">🌤️ Wetter für ${nfEsc(L.n)} wird geladen …</div>`;
  const d = c.d, i0 = 0, [ic, tx] = WMO(d.weathercode[i0]), tips = [];
  const wk = weekKey(today()), wo = (S.workouts[wk] || [])[todayIdx()], tmw = (S.workouts[weekKey(addDays(today(), 1))] || [])[wd(addDays(today(), 1))];
  const rain0 = d.precipitation_probability_max[0], rain1 = d.precipitation_probability_max[1], tmax = d.temperature_2m_max[0], uv = d.uv_index_max[0];
  if (wo && OUTDOOR.has(wo.type) && !wo.done) {
    if (rain0 >= 60) tips.push(`🌧️ Heute ${rain0} % Regenrisiko – für „${WORKOUTS[wo.type].n}“ Regenjacke einpacken oder drinnen das Leo-Workout machen.`);
    else if (rain0 <= 20 && tmax >= 8) tips.push(`👍 Gutes Wetter für „${WORKOUTS[wo.type].n}“ draußen.`);
  }
  if (tmw && tmw.type === 'beach' && rain1 >= 60) tips.push(`🏐 Morgen ${rain1} % Regenrisiko beim Beachvolleyball – vielleicht Halle oder Athletik-Training einplanen.`);
  if (tmax >= 28) tips.push('🥵 Hitze: Training früh morgens oder abends, mindestens 0,5 l extra pro Stunde Sport trinken.');
  if (d.temperature_2m_min[0] <= 0) tips.push('❄️ Frost: länger aufwärmen, auf Glätte achten, Mütze & Handschuhe.');
  if (uv >= 6) tips.push(`🧴 UV-Index ${num(uv, 0)}: Sonnencreme, Kappe und Schatten – besonders beim Beach.`);
  const mine = S.profile.pollen || [], pol = (c.pol || {})[iso(today())] || {};
  const polRows = POLLEN.filter(([k]) => mine.includes(k) && pol[k] != null).map(([k, n]) => { const lv = pollenLevel(pol[k]); return `<span class="amp ${lv[1]}">${n}: ${lv[0]}</span>`; });
  if (POLLEN.some(([k]) => mine.includes(k) && pol[k] >= 50)) tips.push('🤧 Viel Pollenflug: Training eher drinnen oder nach Regen, abends Haare waschen, Fenster tagsüber zu.');
  return `<div class="card wxcard"><div class="row spread"><b>${ic} ${nfEsc(L.n)}: ${num(tmax, 0)}° / ${num(d.temperature_2m_min[0], 0)}° · ${tx}</b><button class="btn icon" data-wx="reset" title="Ort ändern">📍</button></div>
    <div class="wxdays">${[0, 1, 2].map(i => { const [ic2] = WMO(d.weathercode[i]); return `<div><span class="small muted">${i ? DAYS[wd(addDays(today(), i))] : 'Heute'}</span><span>${ic2}</span><b>${num(d.temperature_2m_max[i], 0)}°</b><span class="small muted">💧${d.precipitation_probability_max[i]}%</span></div>`; }).join('')}</div>
    ${polRows.length ? `<div class="wxpol">🌿 Pollen heute: ${polRows.join(' ')}</div>` : mine.length ? '' : '<p class="small muted" style="margin:6px 0 0">Heuschnupfen? Pollen unter Einstellungen → Gesundheit auswählen.</p>'}
    ${tips.map(t => `<p class="small" style="margin:6px 0 0">${t}</p>`).join('')}</div>`;
}
function pollenSettings() {
  const mine = (S.profile && S.profile.pollen) || [];
  return `<div class="card"><h2>🌿 Pollenallergie</h2><p class="small muted" style="margin-top:0">Wähle aus, worauf du reagierst – Leo zeigt dann auf „Heute“ die Belastung (Daten: Copernicus/Open-Meteo).</p>
    <div class="chips">${POLLEN.map(([k, n]) => `<label><input type="checkbox" data-wx="pol" value="${k}" ${mine.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</div></div>`;
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'locform') return; e.preventDefault();
  const q = String(new FormData(e.target).get('q') || '').trim(); if (q.length < 2) return;
  // Postleitzahl: 5 Ziffern = Deutschland, 4 Ziffern = Österreich/Schweiz; bei Ortsnamen DACH zuerst
  const geo = cc => fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=de&format=json${cc ? '&countryCode=' + cc : ''}`).then(r => r.json()).then(j => j.results || []);
  try {
    const osm = cc => fetch(`https://nominatim.openstreetmap.org/search?postalcode=${q}&country=${cc}&format=json&addressdetails=1&limit=3`).then(r => r.json())
      .then(a => a.map(x => ({ name: x.address.city || x.address.town || x.address.village || x.address.municipality || x.address.suburb || q, admin1: x.address.state || '', latitude: +x.lat, longitude: +x.lon, country_code: cc.toUpperCase() }))).catch(() => []);
    if (/^\d{5}$/.test(q)) { locHits = await geo('DE'); if (!locHits.length) locHits = await osm('de'); }
    else if (/^\d{4}$/.test(q)) { locHits = [...await geo('AT'), ...await geo('CH')]; if (!locHits.length) locHits = [...await osm('at'), ...await osm('ch')]; }
    else { const rank = c => ({ DE: 0, AT: 1, CH: 2 })[c] ?? 3; locHits = (await geo()).sort((a, b) => rank(a.country_code) - rank(b.country_code)); }
    locHits = locHits.slice(0, 6);
  }
  catch (err) { locHits = []; toast('Keine Verbindung – bitte später nochmal.'); }
  keepRender();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wx]'); if (!b || b.tagName === 'INPUT') return;
  if (b.dataset.wx === 'pick') { const h = locHits[+b.dataset.i]; S.profile.loc = { n: h.name, lat: Math.round(h.latitude * 100) / 100, lon: Math.round(h.longitude * 100) / 100 }; locHits = null; save(); wxLoad(true); keepRender(); }
  if (b.dataset.wx === 'reset') { delete S.profile.loc; localStorage.removeItem(WX_KEY); save(); keepRender(); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || t.dataset.wx !== 'pol') return;
  const set = new Set(S.profile.pollen || []); if (t.checked) set.add(t.value); else set.delete(t.value); S.profile.pollen = [...set]; save();
});

/* ======================= Wochenrückblick & Challenge ======================= */
function weekStats(wk) {
  const w0 = parse(wk), dates = Array.from({ length: 7 }, (_, i) => iso(addDays(w0, i)));
  const wos = (S.workouts[wk] || []).filter(x => x.type !== 'ruhe'), done = wos.filter(x => x.done);
  const acts = (S.acts || []).filter(a => dates.includes(a.d)), life = (S.life || []).filter(x => dates.includes(x.d));
  const mins = done.reduce((a, x) => a + (+x.min || 0), 0) + acts.reduce((a, x) => a + (x.min || 0), 0);
  const h = typeof hS === 'function' ? hS() : { steps: {} }, steps = dates.map(d => h.steps[d] || 0).filter(Boolean);
  const stepGoalDays = steps.filter(s => s >= (h.stepGoal || 8000)).length;
  const ws = [...S.weights].sort((a, b) => a.d.localeCompare(b.d)), before = ws.filter(x => x.d < dates[0]).at(-1), inWk = ws.filter(x => dates.includes(x.d)).at(-1);
  const dW = before && inWk ? inWk.w - before.w : null;
  const relax = life.filter(x => typeof LIFE_RELAX !== 'undefined' && lifeOf(x.t) && LIFE_RELAX.has(lifeOf(x.t)[3])).length;
  const eatenDays = dates.filter(d => { const day = S.meals[wk] && S.meals[wk].days[wd(parse(d))]; return day && day.eaten && Object.values(day.eaten).some(Boolean); }).length;
  // Challenge-Punkte: fair für alle Ziele (nicht nur Abnehmen)
  const pts = done.length * 10 + acts.length * 6 + Math.min(70, Math.round(mins / 10)) + stepGoalDays * 4 + relax * 5 + eatenDays * 2;
  return { wk, planned: wos.length, done: done.length, acts: acts.length, mins, stepsAvg: steps.length ? Math.round(steps.reduce((a, b) => a + b, 0) / steps.length) : null, stepGoalDays, dW, relax, eatenDays, pts };
}
function weekReviewCard() {
  if (!S.profile) return '';
  const wd0 = wd(today()), wk = wd0 >= 5 ? weekKey(today()) : weekKey(addDays(today(), -7)); // ab Samstag die laufende, sonst die letzte Woche
  const s = weekStats(wk), prev = weekStats(iso(addDays(parse(wk), -7)));
  const trend = s.pts > prev.pts ? `▲ ${s.pts - prev.pts} mehr als in der Vorwoche` : s.pts < prev.pts ? `▼ ${prev.pts - s.pts} weniger als in der Vorwoche` : 'gleich wie in der Vorwoche';
  return `<div class="card weekrev"><div class="row spread"><h2 style="margin:0">📅 Wochenrückblick KW ${isoWeek(parse(wk))}</h2><span class="wrpts">${s.pts}<small> Pkt.</small></span></div>
    <p class="small muted" style="margin:2px 0 8px">${trend}</p>
    <div class="stats">${stat(`${s.done}/${s.planned}`, 'Trainings')}${stat(num(s.mins) + ' Min.', 'Bewegung')}${stat(s.stepsAvg ? num(s.stepsAvg) : '–', 'Schritte Ø')}${stat(s.dW == null ? '–' : (s.dW > 0 ? '+' : s.dW < 0 ? '−' : '') + num(Math.abs(s.dW), 1) + ' kg', 'Gewicht')}</div>
    <div class="row" style="margin-top:10px"><button class="btn primary" data-wr="share" data-wk="${wk}">🏆 Als Challenge-Karte teilen</button></div>
    <p class="small muted" style="margin-bottom:0">Punkte: Training 10 · Extra-Aktivität 6 · je 10 Min. Bewegung 1 · Schrittziel-Tag 4 · Erholung 5 · Essensplan eingehalten 2 pro Tag. Schick die Karte deiner Schwester – wer hat mehr? 😉</p></div>`;
}
function weekCardImage(wk) {
  const s = weekStats(wk), c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), name = (S.profile.name || 'Ich').slice(0, 20);
  const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#16191d'); g.addColorStop(1, '#08090b'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  const draw = () => {
    x.fillStyle = '#a8ee0c'; x.font = '800 54px Montserrat, sans-serif'; x.fillText('LEO WOCHEN-CHALLENGE', 70, 270);
    x.fillStyle = '#fff'; x.font = '700 46px Montserrat, sans-serif'; x.fillText(`${name} · KW ${isoWeek(parse(wk))}`, 70, 340);
    x.fillStyle = '#a8ee0c'; x.font = '800 230px Montserrat, sans-serif'; x.fillText(String(s.pts), 70, 590); x.font = '700 60px Montserrat, sans-serif'; x.fillStyle = '#fff'; x.fillText('Punkte', 80 + x.measureText(String(s.pts)).width * 0 + 20, 660);
    const rows = [['💪 Trainings', `${s.done} von ${s.planned}`], ['⏱️ Bewegung', `${s.mins} Min.`], ['👟 Schritte Ø', s.stepsAvg ? s.stepsAvg.toLocaleString('de-DE') : '–'], ['🌿 Erholung', `${s.relax}×`], ['⚖️ Gewicht', s.dW == null ? '–' : `${s.dW > 0 ? '+' : s.dW < 0 ? '−' : ''}${Math.abs(s.dW).toFixed(1).replace('.', ',')} kg`]];
    let y = 780; for (const [l, v] of rows) { x.fillStyle = '#b4bcc0'; x.font = '500 46px sans-serif'; x.fillText(l, 70, y); x.fillStyle = '#fff'; x.font = '700 50px Montserrat, sans-serif'; x.textAlign = 'right'; x.fillText(v, 1010, y); x.textAlign = 'left'; y += 92; }
    x.fillStyle = '#a8ee0c'; x.font = '600 38px sans-serif'; x.fillText('werde ein geschmeidiger Leopard 🐆', 70, 1290);
    c.toBlob(async b => {
      const file = new File([b], `leo-challenge-kw${isoWeek(parse(wk))}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: `Meine Leo-Woche: ${s.pts} Punkte! Und du? 🐆` }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); toast('🏆 Challenge-Karte gespeichert.');
    }, 'image/png');
  };
  const logo = new Image(); logo.onload = () => { x.drawImage(logo, 70, 60, 150, 150); draw(); }; logo.onerror = draw; logo.src = 'images/logo-leo.jpg';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-wr]'); if (b) weekCardImage(b.dataset.wk); });

/* ======================= Trainings-Protokoll ======================= */
// Nach dem Training: Wiederholungen (bzw. Sekunden) des besten Satzes je Übung eintragen
function tlogForm(steps) {
  const seen = new Map();
  for (const s of steps) if (s.kind === 'work' && (s.howto || s.q) && !seen.has(s.n)) seen.set(s.n, s);
  if (!seen.size) return '';
  const last = n => { const l = (S.tlog || {})[n]; return l && l.length ? l[l.length - 1].v : ''; };
  return `<form id="tlogform" class="tlog"><p><b>📈 Wie viele hast du geschafft?</b><br><span class="small muted">Bester Satz – leer lassen, was du nicht notieren willst.</span></p>
    ${[...seen.values()].map((s, i) => `<label class="tlrow"><span>${s.n}</span><input type="number" min="0" max="999" inputmode="numeric" name="v${i}" data-n="${s.n.replace(/"/g, '')}" placeholder="${last(s.n) || (/Sek\./.test(s.target || '') ? 'Sek.' : 'Wdh.')}"></label>`).join('')}
    <button class="btn primary" style="margin-top:8px">💾 Speichern</button></form>`;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'tlogform') return; e.preventDefault();
  S.tlog = S.tlog || {}; let n = 0, records = [];
  e.target.querySelectorAll('input[data-n]').forEach(inp => {
    const v = +inp.value; if (!(v > 0)) return; const k = inp.dataset.n, l = (S.tlog[k] = S.tlog[k] || []);
    const best = l.length ? Math.max(...l.map(x => x.v)) : 0; if (l.length && v > best) records.push(k);
    l.push({ d: iso(today()), v, lv: typeof leoLv === 'function' ? leoLv() : 0 }); if (l.length > 120) l.shift(); n++;
  });
  save(); e.target.innerHTML = `<p>✅ ${n} ${n === 1 ? 'Wert' : 'Werte'} gespeichert.${records.length ? ` 🏅 Neuer Bestwert: ${records.join(', ')}!` : ''}</p>`;
  if (records.length) celebrate();
});
function tlogCard() {
  const L = S.tlog || {}, keys = Object.keys(L).filter(k => L[k].length);
  if (!keys.length) return `<div class="card"><h2>📈 Trainings-Protokoll</h2>${emptyBox('Noch keine Werte', 'Nach jedem geführten Training kannst du eintragen, wie viele Wiederholungen du geschafft hast – hier siehst du dann deinen Fortschritt.', '📈')}</div>`;
  const rows = keys.map(k => { const l = L[k], first = l[0].v, lastV = l[l.length - 1].v, best = Math.max(...l.map(x => x.v)); return { k, l, first, lastV, best, gain: lastV - first }; }).sort((a, b) => b.l.at(-1).d.localeCompare(a.l.at(-1).d));
  const spark = l => { const vs = l.slice(-10).map(x => x.v), mx = Math.max(...vs), mn = Math.min(...vs); return `<svg viewBox="0 0 100 24" class="spark"><polyline points="${vs.map((v, i) => `${vs.length < 2 ? 50 : i / (vs.length - 1) * 100},${22 - (mx === mn ? 10 : (v - mn) / (mx - mn) * 20)}`).join(' ')}"/></svg>`; };
  return `<div class="card"><h2>📈 Trainings-Protokoll</h2>
    ${rows.slice(0, 12).map(r => `<div class="tlline"><span class="ltx"><b>${r.k}</b><span class="small muted">zuletzt ${r.lastV} · Bestwert ${r.best}${r.l.length > 1 && r.gain ? ` · ${r.gain > 0 ? '+' : ''}${r.gain} seit Start` : ''}</span></span>${spark(r.l)}</div>`).join('')}
    ${rows.length > 12 ? `<p class="small muted">… und ${rows.length - 12} weitere Übungen</p>` : ''}</div>`;
}

/* ======================= Einkaufsliste als Bild ======================= */
function shopImage() {
  const st = shopStatus(period), open = st.items.filter(x => x.state !== 'done'), extras = (S.shopExtra || []).filter(x => !x.done);
  const groups = catOrder().map(cat => [CAT[cat], open.filter(x => ING[x.k].cat === cat)]).filter(g => g[1].length);
  const lines = groups.reduce((a, g) => a + 1 + g[1].length, 0) + (extras.length ? extras.length + 1 : 0);
  const c = document.createElement('canvas'); c.width = 1080; c.height = Math.max(900, 260 + lines * 62);
  const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#16191d'; x.fillRect(0, 0, 1080, 170); x.fillStyle = '#a8ee0c'; x.font = '800 60px Montserrat, sans-serif'; x.fillText('🛒 Einkaufsliste', 60, 105);
  x.fillStyle = '#ffffff'; x.font = '500 34px sans-serif'; x.fillText(`${dayLabel(parse(period))} – ${dayLabel(periodEnd(parse(period)))}`, 60, 150);
  let y = 240; const row = (txt, amt) => { x.fillStyle = '#16191d'; x.font = '500 40px sans-serif'; x.strokeStyle = '#9aa5a0'; x.lineWidth = 3; x.strokeRect(60, y - 32, 34, 34); x.fillText(txt, 115, y); if (amt) { x.textAlign = 'right'; x.fillStyle = '#5b6760'; x.fillText(amt, 1020, y); x.textAlign = 'left'; } y += 62; };
  for (const [name, items] of groups) { x.fillStyle = '#4b8a00'; x.font = '700 38px Montserrat, sans-serif'; x.fillText(name, 60, y); y += 58; items.forEach(it => row(ING[it.k].n, fmtAmount(it.k, it.state === 'done' ? it.need : it.missing))); y += 10; }
  if (extras.length) { x.fillStyle = '#4b8a00'; x.font = '700 38px Montserrat, sans-serif'; x.fillText('Eigene Artikel', 60, y); y += 58; extras.forEach(it => row(it.n, it.a || '')); }
  c.toBlob(async b => {
    const file = new File([b], 'einkaufsliste.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Einkaufsliste' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'einkaufsliste.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); toast('🖼️ Bild gespeichert.');
  }, 'image/png');
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-shopimg]')) shopImage();
  if (e.target.closest('[data-shoppdf]')) { toast('Im Druckfenster „Als PDF speichern“ wählen.'); setTimeout(() => window.print(), 400); }
});
