'use strict';
/*
 * Kalender: Termine aus .ics-Dateien übernehmen (z. B. Doctolib-Mail-Anhang)
 * und Termine/Training/Einkauf als .ics in Google-/Handy-Kalender exportieren (mit Erinnerungen).
 */

/* ---------- Import ---------- */
function icsParse(text) {
  const lines = String(text).replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/); // gefaltete Zeilen zusammenführen
  const out = []; let ev = null;
  const un = v => v.replace(/\\n/gi, ' · ').replace(/\\([,;\\])/g, '$1').trim();
  for (const ln of lines) {
    if (ln === 'BEGIN:VEVENT') { ev = {}; continue; }
    if (ln === 'END:VEVENT') { if (ev && ev.start) out.push(ev); ev = null; continue; }
    if (!ev) continue;
    const i = ln.indexOf(':'); if (i < 0) continue;
    const head = ln.slice(0, i), val = ln.slice(i + 1), key = head.split(';')[0].toUpperCase();
    if (key === 'DTSTART') ev.start = icsDate(val, head);
    else if (key === 'SUMMARY') ev.sum = un(val);
    else if (key === 'LOCATION') ev.loc = un(val);
    else if (key === 'DESCRIPTION') ev.desc = un(val);
    else if (key === 'UID') ev.uid = val.trim();
    else if (key === 'STATUS') ev.status = val.trim().toUpperCase();
  }
  return out;
}
// 20261212T083000Z (UTC) · 20261212T093000 (Ortszeit) · 20261212 (ganztägig)
function icsDate(v, head) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(v.trim());
  if (!m) return null;
  if (!m[4]) return { d: `${m[1]}-${m[2]}-${m[3]}`, t: '' };
  let dt;
  if (m[7]) dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
  else dt = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); // TZID=Europe/Berlin bzw. Ortszeit
  return { d: iso(dt), t: `${z(dt.getHours())}:${z(dt.getMinutes())}` };
}
// Arzt/Anlass aus dem Doctolib-Titel herauslösen („Termin bei Dr. Muster“, „Dr. Muster - Allgemeinmedizin“ …)
function icsWho(ev) {
  let s = (ev.sum || 'Arzttermin').replace(/^(ihr\s+)?termin\s+(bei|mit)\s+/i, '').replace(/\s*\(doctolib\)\s*/i, '').trim();
  return s.slice(0, 40) || 'Arzttermin';
}
function icsImportText(text) {
  const evs = icsParse(text).filter(e => e.status !== 'CANCELLED');
  if (!evs.length) { toast('📅 In der Datei wurde kein Termin gefunden.'); return 0; }
  const h = hS(); h.appts = h.appts || [];
  let n = 0, upd = 0;
  for (const e of evs) {
    const note = [e.loc, !e.loc && e.desc ? e.desc : ''].filter(Boolean).join(' ').slice(0, 60);
    const a = { d: e.start.d, t: e.start.t, who: hEsc(icsWho(e)), note: hEsc(note), uid: e.uid || '' };
    const old = a.uid && h.appts.find(x => x.uid === a.uid) || h.appts.find(x => x.d === a.d && x.t === a.t && x.who === a.who);
    if (old) { Object.assign(old, a); upd++; } else { h.appts.push({ id: 'a' + Date.now().toString(36) + n, ...a }); n++; }
  }
  // abgesagte Termine (Doctolib schickt bei Absage STATUS:CANCELLED) entfernen
  const gone = icsParse(text).filter(e => e.status === 'CANCELLED' && e.uid).map(e => e.uid);
  if (gone.length) h.appts = h.appts.filter(a => !gone.includes(a.uid));
  hRerender();
  const first = evs[0].start;
  toast(gone.length ? '🩺 Abgesagter Termin entfernt.' : `🩺 ${n ? n + ' Termin' + (n > 1 ? 'e' : '') + ' übernommen' : 'Termin aktualisiert'}: ${DAYS[wd(parse(first.d))]} ${dm(parse(first.d))}${first.t ? ' · ' + first.t : ''}`);
  return n + upd;
}
document.addEventListener('change', async e => {
  const t = e.target; if (!t.dataset || t.dataset.h !== 'icsin' || !t.files[0]) return;
  try { icsImportText(await t.files[0].text()); } catch (err) { toast('📅 Die Datei konnte nicht gelesen werden.'); }
  t.value = '';
});
// „Teilen mit Leo“ (Android): der Service Worker legt die geteilte Datei ab, hier wird sie abgeholt
async function icsShareInbox() {
  if (!/[?&]share=1/.test(location.search) || !('caches' in window)) return;
  history.replaceState(null, '', location.pathname);
  try {
    const c = await caches.open('leo-share'), r = await c.match('inbox');
    if (!r) return;
    const txt = await r.text(); await c.delete('inbox');
    if (/BEGIN:VCALENDAR/i.test(txt)) {
      if (S.profile && icsImportText(txt) && typeof go === 'function') go('arzt');
    } else if (typeof vidFromShare === 'function' && vidFromShare(txt)) { /* YouTube-Link → Video-Kurse */ }
    else toast('📎 Geteilter Inhalt ist keine Kalenderdatei (.ics) und kein YouTube-Link.');
  } catch (err) { /* nichts geteilt */ }
}

/* ---------- Export ---------- */
const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
const icsD = d => d.replace(/-/g, '');
const icsStamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
function icsFold(l) { const o = []; while (l.length > 74) { o.push(l.slice(0, 74)); l = ' ' + l.slice(74); } o.push(l); return o.join('\r\n'); }
function icsEvent({ uid, d, t, dur = 60, sum, loc, desc, alarms = [], rrule }) {
  const L = ['BEGIN:VEVENT', `UID:${uid}@leo-app`, `DTSTAMP:${icsStamp()}`];
  if (t) {
    const [hh, mm] = t.split(':').map(Number), s = new Date(parse(d)); s.setHours(hh, mm); const e = new Date(s.getTime() + dur * 60000);
    const f = x => `${iso(x).replace(/-/g, '')}T${z(x.getHours())}${z(x.getMinutes())}00`;
    L.push(`DTSTART:${f(s)}`, `DTEND:${f(e)}`);
  } else L.push(`DTSTART;VALUE=DATE:${icsD(d)}`, `DTEND;VALUE=DATE:${icsD(iso(addDays(parse(d), 1)))}`);
  if (rrule) L.push('RRULE:' + rrule);
  L.push(`SUMMARY:${icsEsc(sum)}`);
  if (loc) L.push(`LOCATION:${icsEsc(loc)}`);
  if (desc) L.push(`DESCRIPTION:${icsEsc(desc)}`);
  for (const [trig, txt] of alarms) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(txt || sum)}`, `TRIGGER:${trig}`, 'END:VALARM');
  L.push('END:VEVENT');
  return L.map(icsFold).join('\r\n');
}
function icsCalendar(events, name) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Leo//Leo App//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsEsc(name)}`, ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
function icsEvents(kind) {
  const ev = [], t = iso(today());
  if (kind === 'arzt' || kind === 'alle') {
    for (const a of (hS().appts || []).filter(a => a.d >= t))
      ev.push(icsEvent({ uid: 'arzt-' + (a.uid || a.id), d: a.d, t: a.t, dur: 45, sum: '🩺 ' + a.who, loc: a.note, alarms: [['-P1D', 'Morgen: ' + a.who], a.t ? ['-PT2H', 'In 2 Stunden: ' + a.who] : ['PT8H', 'Heute: ' + a.who]] }));
  }
  if (kind === 'training' || kind === 'alle') {
    const tm = (S.profile.trainTime || '18:00');
    for (const off of [0, 7]) {
      const wk = weekKey(addDays(today(), off)), wos = ensureWo(wk);
      wos.forEach((wo, di) => {
        const d = iso(addDays(parse(wk), di));
        if (wo.type === 'ruhe' || d < t) return;
        const W = WORKOUTS[wo.type], title = typeof woTitle === 'function' ? woTitle(wo, wk, di) : W.n;
        ev.push(icsEvent({ uid: `train-${d}`, d, t: W.sport ? '' : tm, dur: wo.min || 30, sum: `${W.icon} ${title}`, desc: `${wo.min} Min. · ${W.desc}`, alarms: [W.sport ? ['PT8H', `Heute: ${W.n}`] : ['-PT30M', `Gleich Training: ${title}`]] }));
      });
    }
  }
  if (kind === 'einkauf' || kind === 'alle') {
    for (let i = 0; i < 28; i++) {
      const d = addDays(today(), i);
      if (isShopDay(d)) ev.push(icsEvent({ uid: `shop-${iso(d)}`, d: iso(d), sum: '🛒 Einkaufstag (Leo)', desc: 'Einkaufsliste in Leo öffnen', alarms: [['PT8H', 'Heute ist Einkaufstag – Liste in Leo']] }));
    }
  }
  return ev;
}
async function icsExport(kind) {
  const ev = icsEvents(kind);
  if (!ev.length) { toast('📅 Keine anstehenden Einträge zum Exportieren.'); return; }
  const names = { arzt: 'Arzttermine', training: 'Training', einkauf: 'Einkaufstage', alle: 'Leo' };
  const text = icsCalendar(ev, 'Leo – ' + names[kind]), fn = `leo-${kind}.ics`;
  const file = new File([text], fn, { type: 'text/calendar' });
  // Handy: direkt an die Kalender-App teilen; sonst als Datei herunterladen
  if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: 'Leo – ' + names[kind] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = fn; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  toast(`📅 ${ev.length} Einträge exportiert – Datei öffnen, um sie in den Kalender zu übernehmen.`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ics]'); if (!b) return;
  icsExport(b.dataset.ics);
});
window.addEventListener('load', () => setTimeout(icsShareInbox, 600));
