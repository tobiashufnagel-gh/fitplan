'use strict';
/*
 * Achtsamkeit: Atemübungen (animiert, mit Stimme), geführte Entspannung, Tages-Journal und Zitat des Tages.
 * S.journal = { 'JJJJ-MM-TT': { mood, dank: [..3], ziel, gluck, ich, gut, lern } }  (persönlich)
 * S.mind    = { 'JJJJ-MM-TT': Minuten Achtsamkeit }                                 (persönlich)
 */

/* ---------- Atemübungen: [Schlüssel, Symbol, Name, Wofür, Phasen [Text, Sekunden]] ---------- */
const BREATH = [
  ['ruhe', '🌊', 'Beruhigend (4 – 6)', 'Stress abbauen – längeres Ausatmen beruhigt das Nervensystem.', [['Einatmen', 4], ['Ausatmen', 6]]],
  ['box', '⬜', 'Box-Atmung (4 – 4 – 4 – 4)', 'Konzentration und Ruhe vor wichtigen Momenten.', [['Einatmen', 4], ['Halten', 4], ['Ausatmen', 4], ['Halten', 4]]],
  ['schlaf', '🌙', 'Einschlafen (4 – 7 – 8)', 'Zum Runterkommen am Abend oder im Bett.', [['Einatmen', 4], ['Halten', 7], ['Ausatmen', 8]]],
  ['kohaerent', '💚', 'Herz-Atmung (5 – 5)', 'Sechs ruhige Atemzüge pro Minute – bringt Herz und Atem in Einklang.', [['Einatmen', 5], ['Ausatmen', 5]]],
  ['seufzer', '😮‍💨', 'Erleichterungs-Seufzer', 'Schnelle Hilfe bei Anspannung: zweimal kurz ein, lange aus.', [['Einatmen', 2], ['Nachatmen', 1], ['Ausatmen', 6]]],
];
const BREATH_MIN = [1, 3, 5, 10];
let br = null; // laufende Atemübung { k, i (Phase), left, end, timer }
function breathStart(k, min) {
  breathStop(); musicOnlyStop();
  const B = BREATH.find(x => x[0] === k); if (!B) return;
  br = { k, i: -1, end: Date.now() + min * 60000, min, started: Date.now() };
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* ohne Ton */ }
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { br.wl = w; }).catch(() => {});
  if (musOn()) musicStart();
  loadMindVoice().finally(() => { if (br) breathNext(); });
  keepRender();
}
function breathNext() {
  if (!br) return;
  const B = BREATH.find(x => x[0] === br.k), ph = B[4];
  br.i = (br.i + 1) % ph.length;
  if (br.i === 0 && Date.now() >= br.end) { breathDone(); return; }
  const [txt, sec] = ph[br.i];
  if (localStorage.getItem('fitplan_mindvoice') !== '0') speak(txt); else chime(txt === 'Einatmen' ? 528 : 396);
  const el = document.getElementById('brcircle'), lab = document.getElementById('brtxt');
  if (el) { el.style.transitionDuration = sec + 's'; el.className = 'brcircle ' + (/Ein|Nach/.test(txt) ? 'in' : /Aus/.test(txt) ? 'out' : 'hold'); }
  if (lab) lab.textContent = txt;
  const cnt = document.getElementById('brcnt'); let left = sec; if (cnt) cnt.textContent = left;
  clearInterval(br.cd); br.cd = setInterval(() => { left--; const c = document.getElementById('brcnt'); if (c && left > 0) c.textContent = left; }, 1000);
  br.timer = setTimeout(breathNext, sec * 1000);
  const rest = document.getElementById('brrest'); if (rest) rest.textContent = fmtClock(Math.max(0, (br.end - Date.now()) / 1000));
}
function breathDone() {
  const min = Math.round((Date.now() - br.started) / 60000); breathStop(); mindLog(min);
  speak('Schön gemacht. Spür noch einen Moment nach.'); toast(`🧘 ${min} Min. geatmet – gut gemacht.`); keepRender();
}
function breathStop() { if (!br) return; musicStop(); clearTimeout(br.timer); clearInterval(br.cd); if (br.wl) br.wl.release().catch(() => {}); br = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); if (vAudio) vAudio.pause(); }
function chime(f = 528) { try { const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination); g.gain.setValueAtTime(0.0001, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.2, audioCtx.currentTime + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.6); o.start(); o.stop(audioCtx.currentTime + 1.7); } catch (e) { /* egal */ } }
function mindLog(min) { if (!(min > 0)) return; const d = iso(today()); S.mind = S.mind || {}; S.mind[d] = (S.mind[d] || 0) + min; save(); }

/* ---------- Geführte Entspannung: [Schlüssel, Symbol, Name, Dauer-Text, Schritte [Text, Sekunden]] ---------- */
const RELAX = [
  ['erdung', '🌳', '5-4-3-2-1 – zurück ins Hier und Jetzt', '3 Min. · hilft bei Grübeln und Unruhe', [
    ['Setz dich bequem hin und atme einmal tief aus.', 10], ['Schau dich um und nenne in Gedanken 5 Dinge, die du sehen kannst.', 30], ['Spüre 4 Dinge: den Boden unter den Füßen, die Kleidung auf der Haut, die Lehne im Rücken, die Luft.', 30],
    ['Lausche: 3 Geräusche, die du gerade hörst.', 25], ['Nimm 2 Gerüche wahr – oder stell dir zwei schöne Düfte vor.', 20], ['Und 1 Geschmack in deinem Mund.', 15], ['Atme noch einmal tief ein und langsam aus. Du bist hier, jetzt, in Sicherheit.', 15]]],
  ['bodyscan', '🫶', 'Kurzer Body-Scan', '5 Min. · zum Entspannen und Ankommen', [
    ['Leg dich hin oder setz dich bequem. Schließ die Augen, wenn du magst.', 15], ['Richte deine Aufmerksamkeit auf deine Füße. Spür, wie sie aufliegen. Lass sie schwer werden.', 35], ['Wandere zu den Unterschenkeln und Knien. Lass alle Spannung los.', 35],
    ['Jetzt die Oberschenkel und das Becken. Bei jedem Ausatmen sinkst du ein Stück tiefer.', 35], ['Spüre deinen Bauch. Er hebt und senkt sich ganz von allein mit dem Atem.', 35], ['Der Rücken und die Schultern. Lass die Schultern sinken, weg von den Ohren.', 35],
    ['Arme und Hände – schwer und warm.', 30], ['Dein Gesicht: Stirn glatt, Kiefer locker, Zunge entspannt.', 30], ['Spür deinen ganzen Körper als Ganzes. Ruhig und entspannt.', 30], ['Bewege langsam Finger und Zehen, streck dich und komm in deinem Tempo zurück.', 15]]],
  ['pmr', '💪', 'Muskeln an- und entspannen', '6 Min. · nach Jacobson, gut bei Verspannung', [
    ['Setz dich bequem hin. Wir spannen nacheinander Muskeln kurz an und lassen dann bewusst los.', 15], ['Balle beide Hände zu Fäusten. Fest halten …', 7], ['… und loslassen. Spür, wie die Wärme in die Hände strömt.', 25],
    ['Zieh die Schultern hoch zu den Ohren. Halten …', 7], ['… und fallen lassen. Spür den Unterschied.', 25], ['Kneif die Augen zusammen und runzle die Stirn …', 7], ['… und loslassen. Das Gesicht wird weich.', 25],
    ['Spann den Bauch an, als würdest du ihn einziehen …', 7], ['… und loslassen. Der Atem fließt frei.', 25], ['Drück die Füße fest in den Boden und spann die Beine an …', 7], ['… und loslassen. Die Beine werden schwer und warm.', 25],
    ['Spür noch einmal in den ganzen Körper. Atme ruhig weiter und genieße die Entspannung.', 30]]],
  ['dank', '🙏', 'Dankbarkeits-Moment', '3 Min. · für mehr Zufriedenheit', [
    ['Atme ein paar Mal ruhig ein und aus.', 15], ['Denk an einen Menschen, für den du dankbar bist. Stell dir sein Gesicht vor.', 35], ['Denk an etwas Kleines von heute oder gestern, das schön war.', 35],
    ['Denk an etwas, das dein Körper heute für dich leistet.', 35], ['Lächle kurz – auch wenn es sich erst komisch anfühlt. Nimm dieses Gefühl mit in deinen Tag.', 20]]],
];
let rx = null;
function relaxStart(k) {
  breathStop(); relaxStop(); musicOnlyStop();
  const R = RELAX.find(x => x[0] === k); if (!R) return;
  rx = { k, i: -1, started: Date.now() };
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* egal */ }
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { rx.wl = w; }).catch(() => {});
  if (musOn()) musicStart();
  loadMindVoice().finally(() => { if (rx) relaxNext(); });
}
function relaxNext() {
  if (!rx) return; const R = RELAX.find(x => x[0] === rx.k); rx.i++;
  if (rx.i >= R[4].length) { const min = Math.max(1, Math.round((Date.now() - rx.started) / 60000)); relaxStop(); mindLog(min); chime(432); toast('🧘 Schön, dass du dir die Zeit genommen hast.'); keepRender(); return; }
  const [txt, sec] = R[4][rx.i]; speak(txt); keepRender();
  clearTimeout(rx.timer); rx.timer = setTimeout(relaxNext, sec * 1000);
}
function relaxStop() { if (!rx) return; musicStop(); clearTimeout(rx.timer); if (rx.wl) rx.wl.release().catch(() => {}); rx = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); if (vAudio) vAudio.pause(); }

/* ---------- Zitate (gemeinfreie Klassiker in eigener Übersetzung + Leo-Gedanken) ---------- */
const QUOTES = [ // „|“ = Zeilenumbruch (zweizeilig)
  ['Nicht weil es schwer ist, zögern wir –|weil wir zögern, wird es schwer.', 'nach Seneca'],
  ['Auch eine Reise von tausend Meilen|beginnt mit dem ersten Schritt.', 'Laotse'],
  ['Egal, wie langsam du gehst –|Hauptsache, du bleibst nicht stehen.', 'nach Konfuzius'],
  ['Wir sind, was wir wiederholt tun.|Exzellenz ist eine Gewohnheit.', 'nach Aristoteles'],
  ['Es ist nicht genug zu wollen,|man muss auch tun.', 'Johann Wolfgang von Goethe'],
  ['Wer ein Warum zum Leben hat,|erträgt fast jedes Wie.', 'Friedrich Nietzsche'],
  ['Ob du denkst, du kannst es, oder nicht –|du wirst recht behalten.', 'Henry Ford zugeschrieben'],
  ['Das Geheimnis des Vorwärtskommens:|einfach anfangen.', 'nach Mark Twain'],
  ['Fall siebenmal hin,|steh achtmal auf.', 'Japanisches Sprichwort'],
  ['Der beste Zeitpunkt war gestern.|Der zweitbeste ist jetzt.', 'Sprichwort'],
  ['Mut steht am Anfang des Handelns,|Glück am Ende.', 'Demokrit'],
  ['Man muss das Unmögliche versuchen,|um das Mögliche zu erreichen.', 'Hermann Hesse zugeschrieben'],
  ['Um die Balance zu halten,|musst du in Bewegung bleiben.', 'nach Albert Einstein'],
  ['Fang an, wo du bist. Nutze, was du hast.|Tu, was du kannst.', 'Arthur Ashe zugeschrieben'],
  ['Erfolg ist die Summe kleiner Schritte,|Tag für Tag wiederholt.', 'nach Robert Collier'],
  ['Wer kämpft, kann verlieren.|Wer nicht kämpft, hat schon verloren.', 'Bertolt Brecht zugeschrieben'],
  ['Es ist nie zu spät, das zu werden,|was du hättest sein können.', 'George Eliot zugeschrieben'],
  ['Wer aufhört, besser zu werden,|hat aufgehört, gut zu sein.', 'Philip Rosenthal zugeschrieben'],
  ['Ein Ziel ohne Plan ist nur ein Wunsch.|Mach heute den ersten Schritt.', 'nach Antoine de Saint-Exupéry'],
  ['Steter Tropfen|höhlt den Stein.', 'Sprichwort'],
  ['Schweiß ist nur Schwäche,|die den Körper verlässt.', 'Sportler-Weisheit'],
  ['Kleine Schritte, jeden Tag –|daraus werden große Veränderungen.', 'Leo'],
  ['Motivation bringt dich in Gang.|Gewohnheit bringt dich weiter.', 'Leo'],
  ['Du musst nicht perfekt sein.|Du musst nur dranbleiben.', 'Leo'],
  ['Ein Leopard jagt nicht jeden Tag –|aber er bleibt immer in Bewegung.', 'Leo'],
  ['Feiere deine Fortschritte –|auch die kleinen.', 'Leo'],
  ['Dein Tempo ist das richtige Tempo.|Hauptsache, du gehst los.', 'Leo'],
  ['Disziplin heißt, sich zu erinnern,|was man wirklich will.', 'Leo'],
  ['Du hast schon so viel geschafft.|Heute kommt der nächste Schritt.', 'Leo'],
  ['Stark, ruhig und geschmeidig –|bereit für den nächsten Sprung.', 'Leo'],
  ['Jedes Training zählt –|auch das kurze.', 'Leo'],
  ['Der Muskelkater von morgen|ist der Stolz von übermorgen.', 'Leo'],
  ['Kein Training bereut man.|Nur das, das man ausgelassen hat.', 'Leo'],
  ['Heute ein bisschen besser als gestern –|mehr braucht es nicht.', 'Leo'],
  ['Glaub an dich –|du bist stärker, als du denkst.', 'Leo'],
  ['Erholung ist kein Stillstand –|sie ist Teil des Trainings.', 'Leo'],
  ['Bewegung ist die beste Medizin –|und du hast sie selbst in der Hand.', 'Leo'],
  ['Was du heute tust,|spürt dein Körper morgen.', 'Leo'],
  ['Zweifle nie an dir –|ein Leopard zählt nicht seine Flecken.', 'Leo'],
  ['Jeder Tag ist eine neue Chance,|es besser zu machen.', 'Leo'],
  ['Der Weg ist das Ziel –|und du bist schon mittendrin.', 'Leo'],
  ['Ausreden verbrennen keine Kalorien.|Bewegung schon.', 'Leo'],
];
const quoteToday = () => { const d = today(), n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) + d.getFullYear() * 7; return QUOTES[n % QUOTES.length]; };
const qHtml = q => q.split('|').map(nfEsc).join('<br>');
const quoteCard = (small) => { const [q, a] = quoteToday(); return `<div class="card quote ${small ? 'qsmall' : ''}"><div class="qmark">“</div><p class="qtext">${qHtml(q)}</p><p class="qauth">— ${a}</p></div>`; };

/* ---------- Tages-Journal ---------- */
const JMOODS = [['😣', 'schwer'], ['😕', 'mäh'], ['😐', 'okay'], ['🙂', 'gut'], ['😄', 'super']];
let jDate = null;
const jDay = d => (S.journal || {})[d] || {};
function journalStreak() { let n = 0, d = today(); if (!Object.keys(jDay(iso(d))).length) d = addDays(d, -1); while (Object.keys(jDay(iso(d))).length && n < 3650) { n++; d = addDays(d, -1); } return n; }
function journalCard() {
  const d = jDate || iso(today()), j = jDay(d), isToday = d === iso(today()), evening = new Date().getHours() >= 17;
  const inp = (k, ph) => `<input name="${k}" value="${nfEsc(j[k] || '')}" placeholder="${ph}" maxlength="140">`;
  return `<div class="card journal"><div class="row spread"><h2 style="margin:0">📔 Mein Tag ${isToday ? '' : '· ' + dm(parse(d))}</h2><span class="small muted">${journalStreak() > 1 ? `🔥 ${journalStreak()} Tage in Folge` : ''}</span></div>
    <form id="jform" data-d="${d}">
      <p class="jq">Wie geht es mir gerade?</p>
      <div class="moods">${JMOODS.map(([e, t], i) => `<label class="mood ${j.mood === i + 1 ? 'on' : ''}"><input type="radio" name="mood" value="${i + 1}" ${j.mood === i + 1 ? 'checked' : ''} hidden><span>${e}</span><small>${t}</small></label>`).join('')}</div>
      <details ${!evening || !isToday ? 'open' : ''}><summary class="jq">☀️ Morgens</summary>
        <p class="jq">Heute bin ich dankbar für …</p>${[0, 1, 2].map(i => `<input name="dank${i}" value="${nfEsc((j.dank || [])[i] || '')}" placeholder="${['z. B. meine Familie', 'z. B. den ersten Kaffee', 'z. B. dass ich gesund bin'][i]}" maxlength="100">`).join('')}
        <p class="jq">Mein wichtigstes Ziel für heute</p>${inp('ziel', 'z. B. Training durchziehen, früh ins Bett')}
        <p class="jq">Das würde den Tag großartig machen</p>${inp('gluck', 'z. B. Spaziergang mit Lisa')}
        <p class="jq">Ich bin …</p>${inp('ich', 'z. B. stark, geduldig, auf einem guten Weg')}</details>
      <details ${evening && isToday ? 'open' : ''}><summary class="jq">🌙 Abends</summary>
        <p class="jq">Was war heute schön?</p>${inp('gut', 'drei Dinge, auch kleine')}
        <p class="jq">Was nehme ich mit oder mache ich morgen besser?</p>${inp('lern', '…')}</details>
      <div class="row" style="margin-top:10px"><button class="btn primary">💾 Speichern</button>${isToday ? '' : '<button type="button" class="btn" data-mind="jtoday">Zu heute</button>'}</div></form></div>`;
}
let jMonth = null; // gewählter Monat im Archiv 'JJJJ-MM'
const monthName = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
function journalHistory() {
  const all = Object.keys(S.journal || {}).sort().reverse();
  if (!all.length) return '';
  const moodDays = all.filter(d => d >= iso(addDays(today(), -29)) && S.journal[d].mood);
  const avg = moodDays.length ? moodDays.reduce((a, d) => a + S.journal[d].mood, 0) / moodDays.length : 0;
  const months = [...new Set(all.map(d => d.slice(0, 7)))]; // neueste zuerst
  const cur = jMonth && months.includes(jMonth) ? jMonth : months[0], mi = months.indexOf(cur);
  const days = all.filter(d => d.startsWith(cur)), mm = days.filter(d => S.journal[d].mood);
  const mAvg = mm.length ? Math.round(mm.reduce((a, d) => a + S.journal[d].mood, 0) / mm.length) : 0;
  const best = days.filter(d => S.journal[d].mood === 5).length;
  return `<div class="card"><h2>🗓️ Rückblick</h2>
    ${avg ? `<p class="small">Stimmung der letzten 30 Tage: <b>${JMOODS[Math.round(avg) - 1][0]} ${JMOODS[Math.round(avg) - 1][1]}</b> · ${moodDays.length} Einträge</p>
      <div class="moodbars">${Array.from({ length: 14 }, (_, i) => { const d = iso(addDays(today(), i - 13)), m = jDay(d).mood; return `<div title="${dm(parse(d))}"><i style="height:${m ? m * 20 : 4}%;opacity:${m ? 1 : .25}"></i><span>${m ? JMOODS[m - 1][0] : '·'}</span></div>`; }).join('')}</div>` : ''}
    <div class="jmon"><button class="btn icon" data-mind="jmon" data-k="${months[mi + 1] || ''}" ${mi + 1 < months.length ? '' : 'disabled'} aria-label="Früherer Monat">◀</button>
      <select id="jmonsel" aria-label="Monat wählen">${months.map(x => `<option value="${x}" ${x === cur ? 'selected' : ''}>📚 ${monthName(x)}</option>`).join('')}</select>
      <button class="btn icon" data-mind="jmon" data-k="${months[mi - 1] || ''}" ${mi > 0 ? '' : 'disabled'} aria-label="Späterer Monat">▶</button></div>
    <p class="small muted" style="margin:6px 0">${days.length} ${days.length === 1 ? 'Eintrag' : 'Einträge'}${mAvg ? ` · Stimmung im Schnitt ${JMOODS[mAvg - 1][0]} ${JMOODS[mAvg - 1][1]}` : ''}${best ? ` · ${best}× 😄 super` : ''}</p>
    ${days.map(d => { const j = S.journal[d]; return `<button class="jhist" data-mind="jopen" data-d="${d}"><b>${DAYS[wd(parse(d))]} ${dm(parse(d))}</b> ${j.mood ? JMOODS[j.mood - 1][0] : ''}<span class="small muted">${nfEsc([j.ziel, (j.dank || []).filter(Boolean).join(', '), j.gut].filter(Boolean).join(' · ')).slice(0, 110)}</span></button>`; }).join('')}
    <p class="small muted" style="margin-bottom:0">Dein Journal ist privat – es wird nur zwischen deinen eigenen Geräten abgeglichen, nie im Haushalt geteilt.</p></div>`;
}
// Kleine Karte für „Heute“: Zitat + Erinnerung ans Journal
function mindTodayCard() {
  if (!S.profile || S.profile.mindOff) return '';
  const j = jDay(iso(today())), h = new Date().getHours();
  const todo = !Object.keys(j).length && h >= 5 && h < 12 ? '<button class="btn" data-tab="achtsam" style="margin-top:8px">📔 Morgen-Journal ausfüllen</button>'
    : !j.gut && h >= 19 ? '<button class="btn" data-tab="achtsam" style="margin-top:8px">🌙 Was war heute schön?</button>' : '';
  const [q, a] = quoteToday();
  return `<div class="card quote qsmall"><div class="qmark">“</div><p class="qtext">${qHtml(q)}</p><p class="qauth">— ${a}</p>${todo}</div>`;
}

/* ---------- Seite ---------- */
let mindTab = 'atem';
function vAchtsam() {
  const B = br && BREATH.find(x => x[0] === br.k), R = rx && RELAX.find(x => x[0] === rx.k);
  const weekMin = Array.from({ length: 7 }, (_, i) => (S.mind || {})[iso(addDays(today(), -i))] || 0).reduce((a, b) => a + b, 0);
  return `<h1>🧘 Achtsamkeit</h1>
  ${quoteCard()}
  <div class="seg">${[['atem', '🌬️ Atmen'], ['relax', '🫶 Entspannen'], ['journal', '📔 Journal']].map(([k, n]) => `<button class="btn ${mindTab === k ? 'on' : ''}" data-mind="tab" data-k="${k}">${n}</button>`).join('')}</div>
  ${mindTab === 'atem' ? (B ? `<div class="card brbox"><h2 style="text-align:center">${B[1]} ${B[2]}</h2>
      <div class="brstage"><div id="brcircle" class="brcircle"></div><div class="brlabel"><b id="brtxt">Gleich geht's los …</b><span id="brcnt"></span></div></div>
      <p class="small muted" style="text-align:center">Noch <span id="brrest">${fmtClock((br.end - Date.now()) / 1000)}</span></p>
      <div class="row" style="justify-content:center"><button class="btn" data-mind="stop">⏹ Beenden</button></div>${musicToggle()}</div>`
    : `<div class="card"><p class="small muted" style="margin-top:0">Such dir eine Übung aus, wähle die Dauer – Ingrid sagt dir, wann du ein- und ausatmest. Der Kreis atmet mit.</p>
      ${BREATH.map(([k, i, n, d]) => `<div class="brrow"><span class="lic">${i}</span><span class="ltx"><b>${n}</b><span class="small muted">${d}</span></span>
        <span class="brmins">${BREATH_MIN.map(m => `<button class="btn" data-mind="breath" data-k="${k}" data-m="${m}">${m}′</button>`).join('')}</span></div>`).join('')}
      <label class="row small" style="margin-top:10px"><input type="checkbox" class="check" id="mindVoice" ${localStorage.getItem('fitplan_mindvoice') !== '0' ? 'checked' : ''}> Ansagen mit Ingrids Stimme (sonst sanfter Klang)</label>
      ${musicToggle()}</div>`)
  : mindTab === 'relax' ? (R ? `<div class="card brbox"><h2 style="text-align:center">${R[1]} ${R[2]}</h2>
      <div class="rxstep">${R[4][Math.max(0, rx.i)][0]}</div><div class="bar"><div style="width:${Math.round((rx.i + 1) / R[4].length * 100)}%"></div></div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" data-mind="rxnext">⏭ Weiter</button><button class="btn" data-mind="stop">⏹ Beenden</button></div>${musicToggle()}</div>`
    : mo ? `<div class="card brbox"><h2 style="text-align:center">🎵 Klangreise</h2>
      <div class="brstage"><div class="brcircle float"></div><div class="brlabel"><b>Augen zu, einfach atmen</b><span id="morest">${fmtClock((mo.end - Date.now()) / 1000)}</span></div></div>
      <div class="row" style="justify-content:center"><button class="btn" data-mind="stop">⏹ Beenden</button></div>${musicToggle()}</div>`
    : RELAX.map(([k, i, n, d, steps]) => `<div class="card brrow"><span class="lic">${i}</span><span class="ltx"><b>${n}</b><span class="small muted">${d}</span></span><button class="btn primary" data-mind="relax" data-k="${k}">▶ Start</button></div>`).join('')
      + `<div class="card brrow"><span class="lic">🎵</span><span class="ltx"><b>Klangreise – Melodie & Natur</b><span class="small muted">ohne Ansagen · Klang unten wählen · zum Abschalten oder Einschlafen</span></span>
        <span class="brmins">${[5, 10, 20, 30].map(m => `<button class="btn" data-mind="music" data-m="${m}">${m}′</button>`).join('')}</span></div>
      <div class="card">${musicToggle()}</div>`)
  : journalCard() + journalHistory()}
  <p class="small muted">Diese Woche: ${weekMin} Min. Achtsamkeit${weekMin >= 30 ? ' – wunderbar 🌿' : ''}. Bei anhaltender Niedergeschlagenheit oder Ängsten: Telefonseelsorge 0800 111 0 111 (rund um die Uhr) oder Hausarzt.</p>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mind]'); if (!b) return;
  const a = b.dataset.mind;
  if (a === 'tab') { mindTab = b.dataset.k; keepRender(); }
  if (a === 'breath') breathStart(b.dataset.k, +b.dataset.m);
  if (a === 'relax') relaxStart(b.dataset.k);
  if (a === 'rxnext') { clearTimeout(rx.timer); relaxNext(); }
  if (a === 'stop') { const s0 = (br || rx || mo || {}).started, t = s0 ? Math.round((Date.now() - s0) / 60000) : 0; breathStop(); relaxStop(); musicOnlyStop(); mindLog(t); keepRender(); }
  if (a === 'jopen') { jDate = b.dataset.d; mindTab = 'journal'; keepRender(); window.scrollTo(0, 0); }
  if (a === 'jtoday') { jDate = null; keepRender(); }
  if (a === 'jmon' && b.dataset.k) { jMonth = b.dataset.k; keepRender(); }
  if (a === 'music') musicOnlyStart(+b.dataset.m);
});
document.addEventListener('change', e => {
  if (e.target.id === 'mindVoice') localStorage.setItem('fitplan_mindvoice', e.target.checked ? '1' : '0');
  if (e.target.id === 'jmonsel') { jMonth = e.target.value; keepRender(); }
  if (e.target.id === 'mindMusic') { localStorage.setItem('fitplan_mindmusic', e.target.checked ? '1' : '0'); musicRestart(); }
  if (e.target.id === 'mindNature') { localStorage.setItem('fitplan_mindnature', e.target.value); musicRestart(); }
  if (e.target.name === 'mood' && e.target.closest('#jform')) { e.target.closest('.moods').querySelectorAll('.mood').forEach(m => m.classList.toggle('on', m.contains(e.target))); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'jform') return; e.preventDefault();
  const fd = new FormData(e.target), d = e.target.dataset.d, c = v => String(v || '').replace(/[<>"&]/g, '').trim().slice(0, 140);
  const j = { mood: +fd.get('mood') || undefined, dank: [0, 1, 2].map(i => c(fd.get('dank' + i))), ziel: c(fd.get('ziel')), gluck: c(fd.get('gluck')), ich: c(fd.get('ich')), gut: c(fd.get('gut')), lern: c(fd.get('lern')) };
  const empty = !j.mood && !j.dank.some(Boolean) && !j.ziel && !j.gluck && !j.ich && !j.gut && !j.lern;
  S.journal = S.journal || {}; if (empty) delete S.journal[d]; else S.journal[d] = j;
  const before = journalStreak(); save(); keepRender();
  if (!empty && journalStreak() >= 7 && journalStreak() % 7 === 0 && journalStreak() !== before) celebrate(`📔 ${journalStreak()} Tage Journal in Folge!`); else toast('📔 Gespeichert. Hab einen schönen Tag!');
});
// Atemübung stoppt beim Verlassen der Seite
document.addEventListener('click', e => { if ((br || rx || mo) && e.target.closest('[data-tab],[data-act="drawer"]') && !e.target.closest('[data-tab="achtsam"]')) { breathStop(); relaxStop(); musicOnlyStop(); } }, true);

/* ---------- Stimme (Ingrid) für Atem- und Entspannungsübungen ---------- */
const LEO_MIND_VOICE = 'voice/ingrid-achtsam-1.json';
let mindVoiceLoaded = false, mindVoiceLoading = null;
function loadMindVoice() {
  if (mindVoiceLoaded) return Promise.resolve();
  if (!mindVoiceLoading) mindVoiceLoading = (loadVoice() || Promise.resolve()).then(() => fetch(LEO_MIND_VOICE)).then(r => { if (!r.ok) throw new Error('offline'); return r.json(); })
    .then(j => { voiceClips = Object.assign(voiceClips || {}, j); mindVoiceLoaded = true; }).catch(() => {}).finally(() => { mindVoiceLoading = null; });
  return mindVoiceLoading;
}

/* ---------- Klang im Hintergrund: Melodie + Naturklänge, live im Browser erzeugt (keine Dateien, läuft offline) ---------- */
let mus = null, mo = null, NOISE = null, BROWN = null; // mus = laufender Klang, mo = Klangreise ohne Übung
const NATURE = [['', 'keine'], ['voegel', '🐦 Vogelgezwitscher im Wald'], ['meer', '🌊 Meeresrauschen'], ['regen', '🌧️ Sanfter Regen'], ['bach', '💧 Plätschernder Bach'], ['wind', '🍃 Wind in den Bäumen'], ['feuer', '🔥 Knisterndes Lagerfeuer']];
const melOn = () => localStorage.getItem('fitplan_mindmusic') === '1';
const natType = () => localStorage.getItem('fitplan_mindnature') || '';
const mindVol = () => +(localStorage.getItem('fitplan_mindvol') || 75);
const volGain = () => mindVol() / 100 * 1.8;
const musOn = () => melOn() || !!natType();
const musicToggle = () => `<div class="bgset"><b class="small">🎧 Klang im Hintergrund</b>
  <label class="row small"><input type="checkbox" class="check" id="mindMusic" ${melOn() ? 'checked' : ''}> 🎵 Sanfte Melodie</label>
  <label class="f small">🌿 Naturklang<select id="mindNature">${NATURE.map(([k, nm]) => `<option value="${k}" ${natType() === k ? 'selected' : ''}>${nm}</option>`).join('')}</select></label>
  <label class="f small">🔊 Lautstärke<input type="range" id="mindVol" min="10" max="100" step="5" value="${mindVol()}"></label></div>`;
const MUS_CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]]; // Am7 – Fmaj7 – C – G (MIDI)
const MUS_PENTA = [69, 72, 74, 76, 79, 81, 84]; // A-Moll-Pentatonik – passt zu jedem Akkord
const mhz = m => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
function musicStart(force) {
  if (mus) return;
  const nat = natType(), mel = melOn() || (force && !nat);
  if (!mel && !nat) return;
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { return; }
  const ac = audioCtx, out = ac.createGain(), comp = ac.createDynamicsCompressor(), bus = ac.createGain(), nb = ac.createGain();
  const dry = ac.createGain(), wet = ac.createGain(), rev = ac.createConvolver(), nsend = ac.createGain();
  if (!NOISE || NOISE.sampleRate !== ac.sampleRate) { // Rauschen (weiß + „braun“) einmal erzeugen
    const L = ac.sampleRate * 4; NOISE = ac.createBuffer(1, L, ac.sampleRate); BROWN = ac.createBuffer(1, L, ac.sampleRate);
    const w = NOISE.getChannelData(0), br2 = BROWN.getChannelData(0); let last = 0;
    for (let i = 0; i < L; i++) { w[i] = Math.random() * 2 - 1; last = (last + 0.02 * w[i]) / 1.02; br2[i] = last * 3.5; }
  }
  const len = ac.sampleRate * 3, ir = ac.createBuffer(2, len, ac.sampleRate); // Hall: abklingendes Rauschen
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  rev.buffer = ir; dry.gain.value = 0.55; wet.gain.value = 0.6; nsend.gain.value = 0.2;
  bus.connect(dry); bus.connect(rev); rev.connect(wet); dry.connect(out); wet.connect(out);
  nb.connect(out); nb.connect(nsend); nsend.connect(rev);
  out.connect(comp); comp.connect(ac.destination);
  out.gain.setValueAtTime(0.0001, ac.currentTime); out.gain.linearRampToValueAtTime(volGain(), ac.currentTime + 3);
  const now = ac.currentTime;
  mus = { ac, out, bus, nb, mel, nat, srcs: [], next: now + 0.1, melT: now + 2.5, ci: 0, waveT: now, evT: now };
  if (nat) natStart(nat);
  mus.timer = setInterval(musicTick, 300); musicTick();
}
function musTone(f, type, cutoff, dest) {
  const o = mus.ac.createOscillator(), g = mus.ac.createGain(), lp = mus.ac.createBiquadFilter();
  o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cutoff;
  o.connect(lp); lp.connect(g); g.connect(dest || mus.bus); return { o, g };
}
// Rauschquelle → Filter → Lautstärke (für Meer, Regen, Bach, Wind, Feuer)
function natLayer(buf, type, f, q, gain) {
  const ac = mus.ac, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q; g.gain.value = gain;
  s.connect(fl); fl.connect(g); g.connect(mus.nb); s.start(ac.currentTime, Math.random() * 3); mus.srcs.push(s);
  return { fl, g };
}
function natStart(k) {
  const L = mus.L = {};
  if (k === 'meer') { L.a = natLayer(BROWN, 'lowpass', 700, 0, 0.1); L.b = natLayer(NOISE, 'lowpass', 2200, 0, 0.02); }
  if (k === 'regen') { natLayer(NOISE, 'bandpass', 3500, 0.4, 0.16); natLayer(BROWN, 'lowpass', 400, 0, 0.18); }
  if (k === 'bach') natSample('bach', 0.75);
  if (k === 'wind') { L.a = natLayer(BROWN, 'bandpass', 450, 0.8, 0.5); L.b = natLayer(NOISE, 'highpass', 3500, 0, 0.015); }
  if (k === 'feuer') { L.a = natLayer(BROWN, 'lowpass', 220, 0, 0.45); }
  if (k === 'voegel') natSample('voegel', 1);
}
// echte Naturaufnahmen (CC0, Wikimedia Commons) als nahtlose 60-Sekunden-Schleife – einmal laden, danach offline
const NAT_FILES = { voegel: 'sounds/voegel.mp3', bach: 'sounds/bach.mp3' }, NAT_BUF = {};
function natSample(k, vol) {
  const ac = mus.ac, m = mus;
  const buf = NAT_BUF[k] ? Promise.resolve(NAT_BUF[k]) : fetch(NAT_FILES[k]).then(r => { if (!r.ok) throw new Error('offline'); return r.arrayBuffer(); })
    .then(a => new Promise((res, rej) => ac.decodeAudioData(a, res, rej))).then(b => (NAT_BUF[k] = b));
  buf.then(b => {
    if (mus !== m) return; // inzwischen beendet
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b; s.loop = true; s.loopStart = 0.08; s.loopEnd = b.duration - 0.08; // MP3-Ränder überspringen
    g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.linearRampToValueAtTime(vol, ac.currentTime + 3);
    s.connect(g); g.connect(m.nb); s.start(ac.currentTime, 0.08 + Math.random() * 40); m.srcs.push(s);
  }).catch(() => toast('🌿 Der Naturklang braucht beim ersten Mal Internet.'));
}
// kurzer Rausch-Impuls (Regentropfen, Knistern)
function natClick(t, f, q, peak, dur, type) {
  const ac = mus.ac, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = NOISE; fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(mus.nb); s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
}
function musicTick() {
  if (!mus) return;
  const ac = mus.ac, now = ac.currentTime, ahead = now + 1.5;
  if (mus.mel) {
    while (mus.next < ahead) { // Klangfläche: alle 8 Sekunden ein neuer Akkord, weich überblendet
      const t = mus.next, D = 8, ch = MUS_CHORDS[mus.ci++ % MUS_CHORDS.length];
      ch.forEach((m, k) => [-5, 5].forEach(det => {
        const { o, g } = musTone(mhz(k ? m : m - 12), 'triangle', 700); o.detune.value = det;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 3); g.gain.setValueAtTime(0.045, t + D - 1); g.gain.linearRampToValueAtTime(0.0001, t + D + 3);
        o.start(t); o.stop(t + D + 3.2);
      }));
      mus.next += D;
    }
    while (mus.melT < ahead) { // leise Glockentöne, unregelmäßig wie ein Windspiel
      const t = mus.melT, m = MUS_PENTA[Math.floor(Math.random() * MUS_PENTA.length)];
      if (Math.random() < 0.7) [[1, 0.07], [2, 0.015], [3, 0.006]].forEach(([h, pk]) => {
        const { o, g } = musTone(mhz(m) * h, 'sine', 4000);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
        o.start(t); o.stop(t + 4.6);
      });
      mus.melT += [1.8, 2.6, 3.4, 4.2][Math.floor(Math.random() * 4)];
    }
  }
  const k = mus.nat, L = mus.L || {};
  if (k === 'meer' && mus.waveT < ahead) { // Wellen: anschwellen und auslaufen
    const t = Math.max(mus.waveT, now), up = rnd(2.5, 4), down = rnd(4, 6.5), pk = rnd(0.5, 1);
    L.a.g.gain.setValueAtTime(L.a.g.gain.value, t); L.a.g.gain.linearRampToValueAtTime(0.75 * pk, t + up); L.a.g.gain.linearRampToValueAtTime(0.12, t + up + down);
    L.b.g.gain.setValueAtTime(L.b.g.gain.value, t); L.b.g.gain.linearRampToValueAtTime(0.16 * pk, t + up + 0.4); L.b.g.gain.linearRampToValueAtTime(0.015, t + up + down);
    mus.waveT = t + up + down - 1;
  }
  if (k === 'regen') for (let i = 0; i < 5; i++) natClick(now + 0.3 + Math.random() * 0.3, rnd(2000, 6000), 3, rnd(0.02, 0.09), rnd(0.02, 0.05));
  if (k === 'wind' && mus.evT < now) { L.a.fl.frequency.setTargetAtTime(rnd(250, 750), now, 1.5); L.a.g.gain.setTargetAtTime(rnd(0.25, 0.8), now, 1.5); L.b.g.gain.setTargetAtTime(rnd(0.005, 0.03), now, 1.2); mus.evT = now + rnd(2, 4); }
  if (k === 'feuer') {
    L.a.g.gain.setTargetAtTime(rnd(0.3, 0.55), now, 0.4);
    const c = Math.floor(rnd(0, 6)); for (let i = 0; i < c; i++) natClick(now + 0.3 + Math.random() * 0.3, rnd(1500, 5000), 1, rnd(0.03, 0.35), rnd(0.004, 0.02), 'highpass');
    if (Math.random() < 0.06) natClick(now + 0.4, rnd(400, 900), 2, 0.5, 0.06);
  }
}
function musicStop() {
  if (!mus) return; const m = mus; mus = null; clearInterval(m.timer);
  try { const t = m.ac.currentTime; m.out.gain.cancelScheduledValues(t); m.out.gain.setValueAtTime(m.out.gain.value, t); m.out.gain.linearRampToValueAtTime(0.0001, t + 2.5); } catch (e) { /* egal */ }
  setTimeout(() => { m.srcs.forEach(s => { try { s.stop(); } catch (e) { /* schon aus */ } }); try { m.out.disconnect(); } catch (e) { /* egal */ } }, 3000);
}
function musicRestart() { if (br || rx || mo) { musicStop(); musicStart(!!mo); } }
// Klangreise: nur Musik für eine bestimmte Zeit
function musicOnlyStart(min) {
  breathStop(); relaxStop(); musicOnlyStop();
  mo = { started: Date.now(), end: Date.now() + min * 60000 };
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { if (mo) mo.wl = w; }).catch(() => {});
  musicStart(true);
  mo.timer = setTimeout(() => { const m = Math.round((Date.now() - mo.started) / 60000); musicOnlyStop(); mindLog(m); toast('🎵 Schön, dass du dir die Ruhe gegönnt hast.'); keepRender(); }, min * 60000);
  mo.tick = setInterval(() => { const el = document.getElementById('morest'); if (el && mo) el.textContent = fmtClock(Math.max(0, (mo.end - Date.now()) / 1000)); }, 1000);
  keepRender();
}
function musicOnlyStop() { if (!mo) return; clearTimeout(mo.timer); clearInterval(mo.tick); if (mo.wl) mo.wl.release().catch(() => {}); mo = null; musicStop(); }
document.addEventListener('input', e => { if (e.target.id !== 'mindVol') return; localStorage.setItem('fitplan_mindvol', e.target.value); if (mus) mus.out.gain.setTargetAtTime(volGain(), mus.ac.currentTime, 0.1); });
