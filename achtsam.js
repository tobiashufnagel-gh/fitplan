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
  breathStop();
  const B = BREATH.find(x => x[0] === k); if (!B) return;
  br = { k, i: -1, end: Date.now() + min * 60000, min, started: Date.now() };
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* ohne Ton */ }
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { br.wl = w; }).catch(() => {});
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
function breathStop() { if (!br) return; clearTimeout(br.timer); clearInterval(br.cd); if (br.wl) br.wl.release().catch(() => {}); br = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); if (vAudio) vAudio.pause(); }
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
  breathStop(); relaxStop();
  const R = RELAX.find(x => x[0] === k); if (!R) return;
  rx = { k, i: -1, started: Date.now() };
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { /* egal */ }
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { rx.wl = w; }).catch(() => {});
  loadMindVoice().finally(() => { if (rx) relaxNext(); });
}
function relaxNext() {
  if (!rx) return; const R = RELAX.find(x => x[0] === rx.k); rx.i++;
  if (rx.i >= R[4].length) { const min = Math.max(1, Math.round((Date.now() - rx.started) / 60000)); relaxStop(); mindLog(min); chime(432); toast('🧘 Schön, dass du dir die Zeit genommen hast.'); keepRender(); return; }
  const [txt, sec] = R[4][rx.i]; speak(txt); keepRender();
  clearTimeout(rx.timer); rx.timer = setTimeout(relaxNext, sec * 1000);
}
function relaxStop() { if (!rx) return; clearTimeout(rx.timer); if (rx.wl) rx.wl.release().catch(() => {}); rx = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); if (vAudio) vAudio.pause(); }

/* ---------- Zitate (gemeinfreie Klassiker in eigener Übersetzung + Leo-Gedanken) ---------- */
const QUOTES = [
  ['Nicht weil es schwer ist, wagen wir es nicht, sondern weil wir es nicht wagen, ist es schwer.', 'Seneca'],
  ['Das Glück deines Lebens hängt von der Beschaffenheit deiner Gedanken ab.', 'Marc Aurel'],
  ['Es sind nicht die Dinge selbst, die uns beunruhigen, sondern unsere Meinungen über die Dinge.', 'Epiktet'],
  ['Auch eine Reise von tausend Meilen beginnt mit dem ersten Schritt.', 'Laotse'],
  ['Es ist nicht wichtig, wie langsam du gehst, solange du nicht stehen bleibst.', 'Konfuzius'],
  ['Wir sind, was wir wiederholt tun. Vortrefflichkeit ist daher keine Handlung, sondern eine Gewohnheit.', 'nach Aristoteles'],
  ['Es ist nicht genug zu wissen, man muss auch anwenden; es ist nicht genug zu wollen, man muss auch tun.', 'Johann Wolfgang von Goethe'],
  ['Wer immer strebend sich bemüht, den können wir erlösen.', 'Johann Wolfgang von Goethe'],
  ['Der Mensch ist nur da ganz Mensch, wo er spielt.', 'Friedrich Schiller'],
  ['Wer ein Warum zum Leben hat, erträgt fast jedes Wie.', 'Friedrich Nietzsche'],
  ['In zwanzig Jahren wirst du mehr enttäuscht sein über die Dinge, die du nicht getan hast, als über die, die du getan hast.', 'Mark Twain zugeschrieben'],
  ['Das Geheimnis des Vorwärtskommens besteht darin, den ersten Schritt zu tun.', 'Mark Twain zugeschrieben'],
  ['Was hinter uns liegt und was vor uns liegt, ist klein im Vergleich zu dem, was in uns liegt.', 'Ralph Waldo Emerson zugeschrieben'],
  ['Ob du denkst, du kannst es, oder du kannst es nicht – du wirst auf jeden Fall recht behalten.', 'Henry Ford zugeschrieben'],
  ['Wer nichts weiß, muss alles glauben.', 'Marie von Ebner-Eschenbach'],
  ['Die Zeit ist das Einzige, was wir wirklich besitzen.', 'nach Seneca'],
  ['Behandle deinen Körper, als würdest du ihn noch hundert Jahre brauchen.', 'Leo'],
  ['Du musst nicht perfekt sein. Du musst nur heute ein bisschen besser für dich sorgen als gestern.', 'Leo'],
  ['Ein Leopard jagt nicht jeden Tag – aber er bleibt jeden Tag in Bewegung.', 'Leo'],
  ['Kleine Schritte, jeden Tag: Daraus werden große Veränderungen.', 'Leo'],
  ['Ruhe ist kein Stillstand. Erholung ist Teil des Trainings.', 'Leo'],
  ['Feiere deine Fortschritte – auch die kleinen.', 'Leo'],
  ['Dein Tempo ist das richtige Tempo.', 'Leo'],
  ['Disziplin ist, sich daran zu erinnern, was man wirklich will.', 'Leo'],
  ['Heute ist ein guter Tag, um nett zu dir selbst zu sein.', 'Leo'],
  ['Atme. Du hast schon viele schwere Tage geschafft.', 'Leo'],
  ['Motivation bringt dich in Gang. Gewohnheit bringt dich weiter.', 'Leo'],
  ['Es geht nicht um das Ziel allein – es geht darum, wer du auf dem Weg wirst.', 'Leo'],
  ['Wer Freude an kleinen Dingen hat, hat jeden Tag Grund zur Freude.', 'Leo'],
  ['Geschmeidig wie ein Leopard: stark, ruhig und bereit für den nächsten Sprung.', 'Leo'],
  ['Der beste Zeitpunkt, einen Baum zu pflanzen, war vor zwanzig Jahren. Der zweitbeste ist jetzt.', 'Sprichwort'],
  ['Fall siebenmal hin, steh achtmal auf.', 'Japanisches Sprichwort'],
  ['Das Leben ist wie Fahrradfahren. Um die Balance zu halten, musst du in Bewegung bleiben.', 'Albert Einstein zugeschrieben'],
  ['Freude ist die einfachste Form der Dankbarkeit.', 'nach Karl Barth'],
  ['Man muss das Unmögliche versuchen, um das Mögliche zu erreichen.', 'Hermann Hesse zugeschrieben'],
  ['Gesundheit ist nicht alles, aber ohne Gesundheit ist alles nichts.', 'Arthur Schopenhauer zugeschrieben'],
  ['Wer sich Zeit für Bewegung nimmt, muss sich später keine Zeit für Krankheit nehmen.', 'nach Sebastian Kneipp'],
  ['Achte auf deine Gedanken, denn sie werden zu Worten. Achte auf deine Worte, denn sie werden zu Taten.', 'Sprichwort'],
  ['Glück ist kein Ziel, sondern eine Art zu reisen.', 'Sprichwort'],
  ['Mut steht am Anfang des Handelns, Glück am Ende.', 'Demokrit'],
];
const quoteToday = () => { const d = today(), n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) + d.getFullYear() * 7; return QUOTES[n % QUOTES.length]; };
const quoteCard = (small) => { const [q, a] = quoteToday(); return `<div class="card quote ${small ? 'qsmall' : ''}"><div class="qmark">“</div><p class="qtext">${q}</p><p class="qauth">— ${a}</p></div>`; };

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
function journalHistory() {
  const days = Object.keys(S.journal || {}).sort().reverse().slice(0, 14);
  if (!days.length) return '';
  const moodDays = Object.keys(S.journal).filter(d => d >= iso(addDays(today(), -29)) && S.journal[d].mood);
  const avg = moodDays.length ? moodDays.reduce((a, d) => a + S.journal[d].mood, 0) / moodDays.length : 0;
  return `<div class="card"><h2>🗓️ Rückblick</h2>
    ${avg ? `<p class="small">Stimmung der letzten 30 Tage: <b>${JMOODS[Math.round(avg) - 1][0]} ${JMOODS[Math.round(avg) - 1][1]}</b> · ${moodDays.length} Einträge</p>
      <div class="moodbars">${Array.from({ length: 14 }, (_, i) => { const d = iso(addDays(today(), i - 13)), m = jDay(d).mood; return `<div title="${dm(parse(d))}"><i style="height:${m ? m * 20 : 4}%;opacity:${m ? 1 : .25}"></i><span>${m ? JMOODS[m - 1][0] : '·'}</span></div>`; }).join('')}</div>` : ''}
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
  return `<div class="card quote qsmall"><div class="qmark">“</div><p class="qtext">${q}</p><p class="qauth">— ${a}</p>${todo}</div>`;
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
      <div class="row" style="justify-content:center"><button class="btn" data-mind="stop">⏹ Beenden</button></div></div>`
    : `<div class="card"><p class="small muted" style="margin-top:0">Such dir eine Übung aus, wähle die Dauer – Ingrid sagt dir, wann du ein- und ausatmest. Der Kreis atmet mit.</p>
      ${BREATH.map(([k, i, n, d]) => `<div class="brrow"><span class="lic">${i}</span><span class="ltx"><b>${n}</b><span class="small muted">${d}</span></span>
        <span class="brmins">${BREATH_MIN.map(m => `<button class="btn" data-mind="breath" data-k="${k}" data-m="${m}">${m}′</button>`).join('')}</span></div>`).join('')}
      <label class="row small" style="margin-top:10px"><input type="checkbox" class="check" id="mindVoice" ${localStorage.getItem('fitplan_mindvoice') !== '0' ? 'checked' : ''}> Ansagen mit Ingrids Stimme (sonst sanfter Klang)</label></div>`)
  : mindTab === 'relax' ? (R ? `<div class="card brbox"><h2 style="text-align:center">${R[1]} ${R[2]}</h2>
      <div class="rxstep">${R[4][Math.max(0, rx.i)][0]}</div><div class="bar"><div style="width:${Math.round((rx.i + 1) / R[4].length * 100)}%"></div></div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" data-mind="rxnext">⏭ Weiter</button><button class="btn" data-mind="stop">⏹ Beenden</button></div></div>`
    : RELAX.map(([k, i, n, d, steps]) => `<div class="card brrow"><span class="lic">${i}</span><span class="ltx"><b>${n}</b><span class="small muted">${d}</span></span><button class="btn primary" data-mind="relax" data-k="${k}">▶ Start</button></div>`).join(''))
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
  if (a === 'stop') { const t = br ? Math.round((Date.now() - br.started) / 60000) : rx ? Math.round((Date.now() - rx.started) / 60000) : 0; breathStop(); relaxStop(); mindLog(t); keepRender(); }
  if (a === 'jopen') { jDate = b.dataset.d; mindTab = 'journal'; keepRender(); window.scrollTo(0, 0); }
  if (a === 'jtoday') { jDate = null; keepRender(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'mindVoice') localStorage.setItem('fitplan_mindvoice', e.target.checked ? '1' : '0');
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
document.addEventListener('click', e => { if ((br || rx) && e.target.closest('[data-tab],[data-act="drawer"]') && !e.target.closest('[data-tab="achtsam"]')) { breathStop(); relaxStop(); } }, true);

/* ---------- Stimme (Ingrid) für Atem- und Entspannungsübungen ---------- */
const LEO_MIND_VOICE = 'voice/ingrid-achtsam-1.json';
let mindVoiceLoaded = false, mindVoiceLoading = null;
function loadMindVoice() {
  if (mindVoiceLoaded) return Promise.resolve();
  if (!mindVoiceLoading) mindVoiceLoading = (loadVoice() || Promise.resolve()).then(() => fetch(LEO_MIND_VOICE)).then(r => { if (!r.ok) throw new Error('offline'); return r.json(); })
    .then(j => { voiceClips = Object.assign(voiceClips || {}, j); mindVoiceLoaded = true; }).catch(() => {}).finally(() => { mindVoiceLoading = null; });
  return mindVoiceLoading;
}
