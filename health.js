// FitPlan – Gesundheitsdaten (persönlich, nur auf diesem Gerät; werden NICHT mit dem Haushalt geteilt):
// Bauchumfang, Schlaf, Schritte, Stimmung, Alkohol, Blutdruck & Puls, Blutwerte, Vorher-Nachher-Fotos.
// Täglich bei „Heute“ eintragen, Auswertung im Verlauf. Wird vor app.js geladen.

const H_MODS = [
  ['waist', '📏', 'Bauchumfang'], ['sleep', '😴', 'Schlaf'], ['steps', '🚶', 'Schritte'], ['mood', '😊', 'Stimmung & Energie'],
  ['bp', '❤️', 'Blutdruck & Puls'], ['photos', '📸', 'Vorher-Nachher-Fotos'], ['labs', '🧪', 'Blutwerte'], ['alc', '🍷', 'Alkohol'],
];
const MOODS = ['😞', '😕', '😐', '🙂', '😄'];
const LABS = [ // Schlüssel, Name, Einheit, Bewertung (gut/mittel/schlecht) – grobe Richtwerte für Erwachsene
  ['hba1c', 'HbA1c (Langzeit-Blutzucker)', '%', v => v < 5.7 ? 'g' : v < 6.5 ? 'm' : 'b', '< 5,7 normal · 5,7–6,4 Vorstufe · ≥ 6,5 Diabetes'],
  ['gluc', 'Nüchtern-Blutzucker', 'mg/dl', v => v < 100 ? 'g' : v < 126 ? 'm' : 'b', '< 100 normal · 100–125 erhöht'],
  ['ldl', 'LDL-Cholesterin', 'mg/dl', v => v < 116 ? 'g' : v < 160 ? 'm' : 'b', 'Zielwert je nach Risiko, meist < 116'],
  ['hdl', 'HDL-Cholesterin', 'mg/dl', v => v >= 40 ? 'g' : v >= 35 ? 'm' : 'b', '> 40 (Männer) bzw. > 50 (Frauen) günstig'],
  ['tg', 'Triglyceride', 'mg/dl', v => v < 150 ? 'g' : v < 200 ? 'm' : 'b', '< 150 normal'],
  ['chol', 'Gesamtcholesterin', 'mg/dl', v => v < 200 ? 'g' : v < 240 ? 'm' : 'b', '< 200 wünschenswert'],
  ['vitd', 'Vitamin D (25-OH)', 'ng/ml', v => v >= 30 ? 'g' : v >= 20 ? 'm' : 'b', '30–60 gut · 20–29 knapp · < 20 Mangel'],
  ['ferritin', 'Ferritin (Eisenspeicher)', 'ng/ml', v => v >= 30 ? 'g' : v >= 15 ? 'm' : 'b', '≥ 30 ausreichend'],
  ['tsh', 'TSH (Schilddrüse)', 'mU/l', v => v >= 0.4 && v <= 4 ? 'g' : 'm', '0,4–4,0 normal'],
];
const hS = () => (S.health = S.health || { waist: [], bp: [], labs: [], sleep: {}, steps: {}, mood: {}, alc: {}, off: {}, stepGoal: 8000 });
const hOn = k => !hS().off[k];
const hEsc = s => String(s).replace(/[<>"&]/g, '');
const hLast = (obj, n) => Array.from({ length: n }, (_, i) => iso(addDays(today(), i - n + 1))).map(d => [d, obj[d]]);
const hAvg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

/* ---------- Mini-Diagramme ---------- */
function hLine(pts, { goal = null, color = '#1f8a5b', unit = '', h = 150, lines = null } = {}) {
  // pts: [[isoDatum, Wert], ...] ; lines: weitere Reihen [{pts, color}]
  const all = [pts].concat(lines ? lines.map(l => l.pts) : []).flat();
  if (pts.length < 2) return `<p class="small muted">Ab zwei Einträgen erscheint hier ein Diagramm.</p>`;
  const W = 400, pl = 32, pr = 10, pt = 12, pb = 22, t0 = parse(all.map(p => p[0]).sort()[0]).getTime(), t1 = Math.max(t0 + 864e5, ...all.map(p => parse(p[0]).getTime()));
  const vs = all.map(p => p[1]).concat(goal != null ? [goal] : []), lo = Math.floor(Math.min(...vs) - 1), hi = Math.ceil(Math.max(...vs) + 1);
  const x = d => pl + (parse(d).getTime() - t0) / (t1 - t0) * (W - pl - pr), y = v => pt + (hi - v) / (hi - lo) * (h - pt - pb);
  const series = [{ pts, color }].concat(lines || []);
  return `<svg viewBox="0 0 ${W} ${h}" class="hchart">
    <line x1="${pl}" x2="${W - pr}" y1="${y(hi)}" y2="${y(hi)}" class="gl"/><line x1="${pl}" x2="${W - pr}" y1="${y(lo)}" y2="${y(lo)}" class="gl"/>
    <text x="${pl - 5}" y="${y(hi) + 4}" text-anchor="end" class="ax">${hi}</text><text x="${pl - 5}" y="${y(lo) + 4}" text-anchor="end" class="ax">${lo}</text>
    ${goal != null ? `<line x1="${pl}" x2="${W - pr}" y1="${y(goal)}" y2="${y(goal)}" class="goal"/>` : ''}
    ${series.map(s => `<polyline points="${s.pts.map(p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${s.pts.map(p => `<circle cx="${x(p[0])}" cy="${y(p[1])}" r="3.2" fill="#fff" stroke="${s.color}" stroke-width="2"><title>${dm(parse(p[0]))}: ${num(p[1], 1)} ${unit}</title></circle>`).join('')}`).join('')}
    <text x="${pl}" y="${h - 6}" class="ax">${dm(new Date(t0))}</text><text x="${W - pr}" y="${h - 6}" text-anchor="end" class="ax">${dm(new Date(t1))}</text></svg>`;
}
function hBars(rows, { goal = null, color = '#1f8a5b', fmt = v => num(v), h = 130 } = {}) {
  // rows: [[Label, Wert|undefined], ...]
  const W = 400, pb = 20, pt = 14, max = Math.max(goal || 0, ...rows.map(r => r[1] || 0)) * 1.1 || 1, bw = (W - 10) / rows.length;
  const y = v => pt + (1 - v / max) * (h - pt - pb);
  return `<svg viewBox="0 0 ${W} ${h}" class="hchart">
    ${goal ? `<line x1="0" x2="${W}" y1="${y(goal)}" y2="${y(goal)}" class="goal"/>` : ''}
    ${rows.map(([l, v], i) => `<g><rect x="${5 + i * bw + bw * .18}" y="${v ? y(v) : h - pb - 2}" width="${bw * .64}" height="${v ? h - pb - y(v) : 2}" rx="4" fill="${v ? (goal && v >= goal ? color : color + '99') : '#e6ebe8'}"><title>${l}: ${v ? fmt(v) : '–'}</title></rect>
      ${rows.length <= 14 ? `<text x="${5 + i * bw + bw / 2}" y="${h - 6}" text-anchor="middle" class="ax">${l}</text>` : ''}</g>`).join('')}</svg>`;
}

/* ---------- Heute: tägliche Eingabe ---------- */
function healthTodayCard() {
  if (!S.profile) return '';
  const h = hS(), d = iso(today()), sl = h.sleep[d] || {}, on = ['sleep', 'steps', 'mood', 'alc'].filter(hOn);
  if (!on.length) return '';
  return `<div class="card hcard"><h2>❤️ Wie war dein Tag?</h2>
    ${hOn('sleep') ? `<div class="hrow"><span class="hi">😴</span><div class="hb"><b>Schlaf letzte Nacht</b>
      <div class="row" style="gap:6px;margin-top:4px"><button class="btn icon" data-h="slm">−</button><span class="hval">${sl.h != null ? num(sl.h, 1) + ' h' : '– h'}</span><button class="btn icon plus" data-h="slp">＋</button>
      <span class="stars">${[1, 2, 3, 4, 5].map(i => `<button class="star ${sl.q >= i ? 'on' : ''}" data-h="slq" data-v="${i}" aria-label="${i} Sterne">★</button>`).join('')}</span></div></div></div>` : ''}
    ${hOn('steps') ? `<div class="hrow"><span class="hi">🚶</span><div class="hb"><b>Schritte heute</b> <span class="small muted">Ziel ${num(h.stepGoal)}</span>
      <div class="row" style="gap:6px;margin-top:4px"><input type="number" inputmode="numeric" min="0" max="100000" step="100" data-h="steps" value="${h.steps[d] || ''}" placeholder="z. B. 7500" style="width:120px">
      ${h.steps[d] ? `<div class="bar" style="flex:1;min-width:80px"><div style="width:${Math.min(100, h.steps[d] / h.stepGoal * 100)}%"></div></div>` : '<span class="small muted">am Abend vom Handy/Uhr abschreiben</span>'}</div></div></div>` : ''}
    ${hOn('mood') ? `<div class="hrow"><span class="hi">😊</span><div class="hb"><b>Stimmung & Energie</b>
      <div class="moods">${MOODS.map((m, i) => `<button class="mood ${h.mood[d] === i + 1 ? 'on' : ''}" data-h="mood" data-v="${i + 1}">${m}</button>`).join('')}</div></div></div>` : ''}
    ${hOn('alc') ? `<div class="hrow"><span class="hi">🍷</span><div class="hb"><b>Alkohol</b> <span class="small muted">Gläser (≈ 120 kcal je Glas)</span>
      <div class="row" style="gap:6px;margin-top:4px"><button class="btn icon" data-h="alm" ${h.alc[d] ? '' : 'disabled'}>−</button><span class="hval">${h.alc[d] || 0}</span><button class="btn icon plus" data-h="alp">＋</button></div></div></div>` : ''}
  </div>`;
}

/* ---------- Verlauf: Auswertung ---------- */
const waistRisk = v => { const m = S.profile.sex !== 'w'; const [a, b] = m ? [94, 102] : [80, 88]; return v < a ? ['g', 'günstig'] : v <= b ? ['m', 'erhöht'] : ['b', 'deutlich erhöht']; };
const bpClass = (s, d) => s < 120 && d < 80 ? ['g', 'optimal'] : s < 130 && d < 85 ? ['g', 'normal'] : s < 140 && d < 90 ? ['m', 'hoch-normal'] : ['b', 'erhöht – ärztlich abklären'];
const amp = (c, t) => `<span class="amp ${c}">${t}</span>`;
function healthStatsCards() {
  if (!S.profile) return '';
  const h = hS(), out = [], DAYS14 = hLast(h.steps, 14);
  if (hOn('waist')) {
    const w = [...h.waist].sort((a, b) => a.d.localeCompare(b.d)), last = w.at(-1);
    const whr = last ? last.v / S.profile.height : null;
    out.push(`<div class="card"><h2>📏 Bauchumfang</h2>
      ${last ? `<div class="stats">${stat(num(last.v, 1) + ' cm', 'Aktuell · ' + amp(...waistRisk(last.v)))}${stat((w.length > 1 ? (last.v - w[0].v <= 0 ? '−' : '+') + num(Math.abs(last.v - w[0].v), 1) : '0') + ' cm', 'Seit Start')}
        ${stat(num(whr, 2), 'Taille/Größe · ' + amp(whr < .5 ? 'g' : whr < .6 ? 'm' : 'b', whr < .5 ? 'gut' : whr < .6 ? 'erhöht' : 'hoch'))}</div>
        ${hLine(w.map(x => [x.d, x.v]), { goal: S.profile.sex === 'w' ? 80 : 94, unit: 'cm', color: '#2f6fb0' })}` : ''}
      <form class="row hform" data-hf="waist"><input type="date" name="d" value="${iso(today())}" max="${iso(today())}"><input type="number" name="v" step="0.5" min="40" max="250" placeholder="cm" inputmode="decimal" required><button class="btn primary">Speichern</button></form>
      <p class="small muted" style="margin-bottom:0">Messen auf Höhe des Bauchnabels, morgens, entspannt ausatmen. Ideal: Taille kleiner als die halbe Körpergröße (${num(S.profile.height / 2)} cm). Die gestrichelte Linie zeigt die Grenze für ein günstiges Risiko.</p></div>`);
  }
  if (hOn('sleep') || hOn('steps')) {
    const sl = hLast(h.sleep, 14), slH = sl.map(([, v]) => v && v.h).filter(v => v != null), slQ = sl.map(([, v]) => v && v.q).filter(Boolean);
    const st = DAYS14.map(([, v]) => v).filter(Boolean); let streak = 0;
    for (let i = 13; i >= 0; i--) { const v = DAYS14[i][1]; if (v >= h.stepGoal) streak++; else if (i === 13) continue; else break; }
    out.push(`<div class="grid">
      ${hOn('sleep') ? `<div class="card"><h2>😴 Schlaf – 14 Tage</h2>
        <div class="row spread small"><span>Ø <b>${slH.length ? num(hAvg(slH), 1) + ' h' : '–'}</b></span><span>Qualität Ø ${slQ.length ? '★ ' + num(hAvg(slQ), 1) : '–'}</span></div>
        ${hBars(sl.map(([d, v]) => [DAYS[wd(parse(d))].slice(0, 2), v && v.h]), { goal: 7, color: '#6b5fc7', fmt: v => num(v, 1) + ' h' })}
        <p class="small muted" style="margin-bottom:0">${slH.length && hAvg(slH) < 6.5 ? '⚠️ Wenig Schlaf erhöht Hunger- und Stresshormone – versuch 7–9 Stunden.' : '7–9 Stunden Schlaf helfen beim Abnehmen: weniger Heißhunger, mehr Energie fürs Training.'}</p></div>` : ''}
      ${hOn('steps') ? `<div class="card"><h2>🚶 Schritte – 14 Tage</h2>
        <div class="row spread small"><span>Ø <b>${st.length ? num(hAvg(st)) : '–'}</b></span><span>${streak > 1 ? `🔥 ${streak} Tage Ziel in Folge` : `Ziel ${num(h.stepGoal)}`}</span></div>
        ${hBars(DAYS14.map(([d, v]) => [DAYS[wd(parse(d))].slice(0, 2), v]), { goal: h.stepGoal, color: '#1f8a5b' })}
        <p class="small muted" style="margin-bottom:0">${st.length ? `≈ ${num(hAvg(st) * 0.04)} kcal pro Tag durch Gehen.` : ''} Alltagsbewegung zählt oft mehr als das Training selbst.</p></div>` : ''}
    </div>`);
  }
  if (hOn('mood')) {
    const m = hLast(h.mood, 28), vals = m.map(([, v]) => v).filter(Boolean);
    out.push(`<div class="card"><h2>😊 Stimmung & Energie – 4 Wochen</h2>
      <div class="moodgrid">${m.map(([d, v]) => `<span class="mg ${v ? 'm' + v : ''}" title="${dm(parse(d))}">${v ? MOODS[v - 1] : ''}</span>`).join('')}</div>
      <p class="small muted" style="margin-bottom:0">${vals.length ? `Ø ${MOODS[Math.round(hAvg(vals)) - 1]} · an ${vals.filter(v => v >= 4).length} von ${vals.length} Tagen gut drauf` : 'Tipp jeden Tag kurz bei „Heute“ an, wie es dir geht.'}</p></div>`);
  }
  if (hOn('bp')) {
    const b = [...h.bp].sort((a, c) => a.d.localeCompare(c.d)), last = b.at(-1);
    out.push(`<div class="card"><h2>❤️ Blutdruck & Puls</h2>
      ${last ? `<div class="stats">${stat(`${last.s}/${last.di}`, 'mmHg · ' + amp(...bpClass(last.s, last.di)))}${stat(last.p ? last.p + ' /min' : '–', 'Ruhepuls · ' + (last.p ? amp(last.p < 70 ? 'g' : last.p < 85 ? 'm' : 'b', last.p < 70 ? 'gut' : last.p < 85 ? 'ok' : 'hoch') : ''))}
        ${b.length > 1 ? stat((last.s - b[0].s <= 0 ? '−' : '+') + Math.abs(last.s - b[0].s), 'Oberer Wert seit Start') : ''}</div>
        ${hLine(b.map(x => [x.d, x.s]), { color: '#d0453f', unit: 'mmHg', lines: [{ pts: b.map(x => [x.d, x.di]), color: '#ef8f6b' }].concat(b.some(x => x.p) ? [{ pts: b.filter(x => x.p).map(x => [x.d, x.p]), color: '#9aa7a1' }] : []) })}
        <div class="legend"><span><i class="lg" style="border-color:#d0453f"></i>oben (systolisch)</span><span><i class="lg" style="border-color:#ef8f6b"></i>unten (diastolisch)</span>${b.some(x => x.p) ? '<span><i class="lg" style="border-color:#9aa7a1"></i>Puls</span>' : ''}</div>` : ''}
      <form class="row hform" data-hf="bp"><input type="date" name="d" value="${iso(today())}" max="${iso(today())}"><input type="number" name="s" min="70" max="250" placeholder="oben" inputmode="numeric" required style="width:76px">
        <input type="number" name="di" min="40" max="150" placeholder="unten" inputmode="numeric" required style="width:76px"><input type="number" name="p" min="30" max="200" placeholder="Puls" inputmode="numeric" style="width:70px"><button class="btn primary">Speichern</button></form>
      <p class="small muted" style="margin-bottom:0">Morgens vor dem Frühstück im Sitzen nach 5 Minuten Ruhe messen. Pro 1 kg weniger sinkt der Blutdruck im Schnitt um etwa 1 mmHg.</p></div>`);
  }
  if (hOn('alc')) {
    const weeks = Array.from({ length: 8 }, (_, i) => weekKey(addDays(today(), -7 * (7 - i))));
    const sums = weeks.map(wk => { let s = 0; for (let i = 0; i < 7; i++) s += h.alc[iso(addDays(parse(wk), i))] || 0; return s; });
    out.push(`<div class="card"><h2>🍷 Alkohol – 8 Wochen</h2>
      ${hBars(weeks.map((wk, i) => ['KW' + kw(parse(wk)), sums[i]]), { color: '#a2557a', fmt: v => v + ' Gläser' })}
      <p class="small muted" style="margin-bottom:0">Diese Woche ${sums.at(-1)} Gläser ≈ ${num(sums.at(-1) * 120)} kcal. Alkohol bremst die Fettverbrennung und macht Appetit – weniger ist für dein Ziel besser; die DGE rät generell zu möglichst wenig.</p></div>`);
  }
  if (hOn('labs')) {
    const byKey = {}; for (const l of [...h.labs].sort((a, b) => a.d.localeCompare(b.d))) (byKey[l.k] = byKey[l.k] || []).push(l);
    out.push(`<div class="card"><h2>🧪 Blutwerte</h2>
      ${Object.keys(byKey).length ? `<table class="t">${LABS.filter(L => byKey[L[0]]).map(([k, n, u, f, ref]) => { const a = byKey[k], last = a.at(-1), prev = a.at(-2);
        return `<tr><td><b>${n}</b><div class="small muted">${ref}</div></td><td class="n">${amp(f(last.v), num(last.v, last.v % 1 ? 1 : 0) + ' ' + u)}<div class="small muted">${dm(parse(last.d))}${parse(last.d).getFullYear()}${prev ? ` · vorher ${num(prev.v, prev.v % 1 ? 1 : 0)}` : ''}</div></td>
          <td class="n"><button class="btn icon danger" data-h="labdel" data-k="${k}" data-d="${last.d}" title="Letzten Wert löschen">✕</button></td></tr>`; }).join('')}</table>` : ''}
      <form class="row hform" data-hf="labs"><input type="date" name="d" value="${iso(today())}" max="${iso(today())}"><select name="k">${LABS.map(([k, n, u]) => `<option value="${k}">${n} (${u})</option>`).join('')}</select>
        <input type="number" name="v" step="any" placeholder="Wert" inputmode="decimal" required style="width:90px"><button class="btn primary">Speichern</button></form>
      <p class="small muted" style="margin-bottom:0">Werte vom Laborbefund übernehmen. Die Ampel ist ein grober Richtwert und ersetzt nicht die Bewertung durch deine Ärztin bzw. deinen Arzt.</p></div>`);
  }
  if (hOn('photos')) out.push(`<div class="card"><h2>📸 Vorher-Nachher</h2><div id="photobox"><p class="small muted">Lade …</p></div>
      <label class="btn primary" style="display:inline-block;margin-top:8px">📷 Foto hinzufügen<input type="file" accept="image/*" capture="environment" id="photoIn" hidden></label>
      <p class="small muted" style="margin-bottom:0">Fotos bleiben nur auf diesem Gerät (nicht im Haushalt, nicht im Backup). Tipp: einmal im Monat, gleiches Licht, gleiche Stelle, gleiche Kleidung.</p></div>`);
  if (hOn('photos')) setTimeout(renderPhotos, 0);
  return out.length ? `<h2 class="sect">❤️ Gesundheit</h2>${out.join('')}` : '';
}

/* ---------- Fotos (IndexedDB, nur lokal) ---------- */
function photoDb() { return new Promise((res, rej) => { const r = indexedDB.open('fitplan-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function photoAll() { const db = await photoDb(); return new Promise(res => { const q = db.transaction('p').objectStore('p').getAll(); q.onsuccess = () => res(q.result.sort((a, b) => a.d.localeCompare(b.d))); q.onerror = () => res([]); }); }
async function photoPut(p) { const db = await photoDb(); return new Promise(res => { const tx = db.transaction('p', 'readwrite'); tx.objectStore('p').put(p); tx.oncomplete = res; }); }
async function photoDel(id) { const db = await photoDb(); return new Promise(res => { const tx = db.transaction('p', 'readwrite'); tx.objectStore('p').delete(id); tx.oncomplete = res; }); }
async function renderPhotos() {
  const box = document.getElementById('photobox'); if (!box) return;
  let ps = []; try { ps = await photoAll(); } catch (e) { box.innerHTML = '<p class="small muted">Fotos werden in diesem Browser nicht unterstützt.</p>'; return; }
  if (!ps.length) { box.innerHTML = '<p class="small muted">Noch keine Fotos. Das erste Foto ist dein „Vorher“ – du wirst es später lieben. 💪</p>'; return; }
  const a = ps[0], b = ps.at(-1), wAt = d => { const w = [...S.weights].filter(x => x.d <= d).sort((x, y) => x.d.localeCompare(y.d)).at(-1); return w ? num(w.w, 1) + ' kg' : ''; };
  box.innerHTML = `${ps.length > 1 ? `<div class="compare"><figure><img src="${a.img}" alt="Vorher"><figcaption>Vorher · ${dm(parse(a.d))}${parse(a.d).getFullYear()}<br>${wAt(a.d)}</figcaption></figure>
    <figure><img src="${b.img}" alt="Jetzt"><figcaption>Jetzt · ${dm(parse(b.d))}${parse(b.d).getFullYear()}<br>${wAt(b.d)}</figcaption></figure></div>` : ''}
    <div class="pgrid">${ps.map(p => `<div class="pthumb"><img src="${p.img}" alt="${dm(parse(p.d))}"><span>${dm(parse(p.d))}</span><button class="btn icon danger" data-h="phdel" data-id="${p.id}" aria-label="Löschen">✕</button></div>`).join('')}</div>`;
}
function shrinkImage(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const m = 900, sc = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .82)); };
    img.onerror = rej; img.src = url;
  });
}

/* ---------- Einstellungen im Profil ---------- */
function healthSettingsCard() {
  const h = hS();
  return `<div class="card"><h2>❤️ Gesundheitsdaten <span class="small muted">· persönlich</span></h2>
    <p class="small muted">Was möchtest du tracken? Tägliches trägst du bei „Heute“ ein, die Auswertung findest du im Verlauf.</p>
    <form id="hsetform"><div class="chips">${H_MODS.map(([k, i, n]) => `<label><input type="checkbox" name="m_${k}" ${hOn(k) ? 'checked' : ''}> ${i} ${n}</label>`).join('')}</div>
      <label class="f" style="margin-top:10px;max-width:220px">Schritte-Ziel pro Tag<input type="number" name="sg" value="${h.stepGoal}" min="1000" max="30000" step="500" inputmode="numeric"></label>
      <div class="row" style="margin-top:10px"><button class="btn primary">💾 Speichern</button></div></form>
    <p class="small muted" style="margin-bottom:0">Diese Daten bleiben nur auf diesem Gerät und werden nicht mit dem Haushalt geteilt.</p></div>`;
}

/* ---------- Erfolge (werden in den Verlauf-Erfolgen ergänzt) ---------- */
function healthAch() {
  if (!S.profile) return [];
  const h = hS(), out = [];
  if (hOn('waist') && h.waist.length) {
    const w = [...h.waist].sort((a, b) => a.d.localeCompare(b.d)), lost = Math.max(0, w[0].v - w.at(-1).v);
    for (const k of [2, 5, 10, 15]) out.push({ i: '📏', n: `−${k} cm Bauch`, d: 'Bauchumfang reduziert', v: lost, of: k, cm: true });
  }
  if (hOn('steps')) { let best = 0, cur = 0; for (const [, v] of hLast(h.steps, 60)) { cur = v >= h.stepGoal ? cur + 1 : 0; best = Math.max(best, cur); }
    out.push({ i: '👟', n: '7 Tage Schrittziel', d: `${num(h.stepGoal)} Schritte 7 Tage in Folge`, v: best, of: 7 }); }
  if (hOn('sleep')) { let n = 0; for (const [, v] of hLast(h.sleep, 7)) if (v && v.h >= 7) n++; out.push({ i: '🌙', n: 'Gut geschlafen', d: '7 Nächte mit ≥ 7 h in einer Woche', v: n, of: 7 }); }
  if (hOn('bp') && h.bp.length) { const l = [...h.bp].sort((a, b) => a.d.localeCompare(b.d)).at(-1); out.push({ i: '❤️', n: 'Blutdruck normal', d: 'unter 130/85 mmHg', v: l.s < 130 && l.di < 85 ? 1 : 0, of: 1 }); }
  return out;
}

/* ---------- Ereignisse ---------- */
const hRerender = () => { save(); const y = window.scrollY; render(); window.scrollTo(0, y); };
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-h]'); if (!t || t.tagName === 'INPUT') return;
  const h = hS(), d = iso(today()), a = t.dataset.h;
  if (a === 'slm' || a === 'slp') { const s = (h.sleep[d] = h.sleep[d] || {}); s.h = Math.min(14, Math.max(0, (s.h != null ? s.h : 7) + (a === 'slp' ? .5 : -.5))); }
  else if (a === 'slq') { const s = (h.sleep[d] = h.sleep[d] || {}); s.q = +t.dataset.v; if (s.h == null) s.h = 7; }
  else if (a === 'mood') h.mood[d] = h.mood[d] === +t.dataset.v ? undefined : +t.dataset.v;
  else if (a === 'alp') h.alc[d] = (h.alc[d] || 0) + 1;
  else if (a === 'alm') { h.alc[d] = Math.max(0, (h.alc[d] || 0) - 1); if (!h.alc[d]) delete h.alc[d]; }
  else if (a === 'labdel') { if (!confirm('Diesen Wert löschen?')) return; h.labs = h.labs.filter(l => !(l.k === t.dataset.k && l.d === t.dataset.d)); }
  else if (a === 'phdel') { if (!confirm('Foto löschen?')) return; await photoDel(t.dataset.id); renderPhotos(); return; }
  else return;
  hRerender();
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset && t.dataset.h === 'steps') { const v = Math.max(0, Math.round(+t.value || 0)), h = hS(), d = iso(today()); if (v) h.steps[d] = v; else delete h.steps[d]; hRerender(); if (v >= h.stepGoal) toast('👟 Schrittziel erreicht – stark!'); }
  if (t.id === 'photoIn' && t.files && t.files[0]) {
    try { const img = await shrinkImage(t.files[0]); await photoPut({ id: 'p' + Date.now().toString(36), d: iso(today()), img }); toast('📸 Foto gespeichert (nur auf diesem Gerät).'); renderPhotos(); }
    catch (err) { alert('Das Foto konnte nicht gespeichert werden.'); }
  }
});
document.addEventListener('submit', e => {
  const f = e.target, h = hS();
  if (f.dataset && f.dataset.hf) {
    e.preventDefault(); const fd = new FormData(f), d = String(fd.get('d') || iso(today())), n = k => parseFloat(String(fd.get(k) || '').replace(',', '.'));
    if (f.dataset.hf === 'waist') { const v = n('v'); if (!(v > 30)) return; h.waist = h.waist.filter(x => x.d !== d).concat({ d, v }); toast('📏 Bauchumfang gespeichert.'); }
    if (f.dataset.hf === 'bp') { const s = Math.round(n('s')), di = Math.round(n('di')), p = Math.round(n('p')) || null; if (!(s > 60 && di > 30)) return; h.bp = h.bp.filter(x => x.d !== d).concat({ d, s, di, p }); toast('❤️ Blutdruck gespeichert.'); }
    if (f.dataset.hf === 'labs') { const k = String(fd.get('k')), v = n('v'); if (!LABS.some(L => L[0] === k) || !(v >= 0)) return; h.labs = h.labs.filter(x => !(x.k === k && x.d === d)).concat({ d, k, v }); toast('🧪 Blutwert gespeichert.'); }
    hRerender();
  }
  if (f.id === 'hsetform') {
    e.preventDefault(); const fd = new FormData(f);
    h.off = {}; for (const [k] of H_MODS) if (!fd.get('m_' + k)) h.off[k] = true;
    h.stepGoal = Math.min(30000, Math.max(1000, +fd.get('sg') || 8000));
    hRerender(); toast('❤️ Gesundheitsdaten-Auswahl gespeichert.');
  }
});
