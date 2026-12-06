'use strict';
/*
 * Video-Kurse: YouTube-Trainings (Playlists/Kurse oder einzelne Videos) direkt in Leo abspielen.
 * Eingebettet über den offiziellen YouTube-Player im erweiterten Datenschutzmodus (youtube-nocookie.com),
 * geladen erst nach Tipp auf ▶. Nichts wird heruntergeladen – Aufrufe zählen weiter für die Trainer.
 * S.vcourses = { key: { n, by, list, vid, total, kind, mode: 'challenge'|'free', done: { index: 'JJJJ-MM-TT' }, added, fin } }  (persönlich)
 * Erledigte Lektionen landen zusätzlich in S.acts → zählen bei Bewegung, kcal, Wochenrückblick.
 */

// Art → [Symbol, Name, Trainingsart für die kcal-Schätzung]
const VKIND = {
  fit: ['💪', 'Ganzkörper / Fatburn', 'kraft'], cardio: ['🔥', 'Cardio / HIIT', 'hiit'], kraft: ['🏋️', 'Kraft', 'kraft'],
  walk: ['🚶', 'Walking', 'gehen'], yoga: ['🧘', 'Yoga & Mobilität', 'mobil'], pilates: ['🤸', 'Pilates', 'pilates'],
};
// Vorschläge: [Schlüssel, Name, Trainer, Playlist, Lektionen, Art, Modus, Hinweis]
const VPRESETS = [
  ['move28', '28 Day Move Reset', 'Tess & Yoann', 'PLUVYgejtdKb-PArUo0mF--AILl_-i7jui', 28, 'fit', 'challenge', 'Ganzkörper-Fatburn ohne Geräte · Englisch'],
  ['move7', '7 Day Move Anywhere', 'Tess & Yoann', 'PLUVYgejtdKb9qOmx8MY-qJl-0K9Uvn0md', 7, 'fit', 'challenge', 'Bodyweight Sculpt & Burn · Englisch'],
  ['step7', '7 Day Step Up – Walking', 'Tess & Yoann', 'PLUVYgejtdKb_DrNx0czLs-ZlPfwdxSXv9', 7, 'walk', 'challenge', 'Walking zu Hause, gelenkschonend · Englisch'],
  ['cxp', 'Cardio X Power – 4 Wochen', 'Tess & Yoann', 'PLUVYgejtdKb_FZnUuZG-F_EEflzzgTJb-', 21, 'cardio', 'challenge', 'Cardio-Programm, 21 Einheiten · Englisch'],
  ['yoga31', '31-Tage-Yoga-Challenge', 'Mady Morrison', 'PL-G7EJFoxFceVcR0maU8bqz7CkJIrvDOh', 31, 'yoga', 'challenge', 'Jeden Tag Yoga · Deutsch'],
  ['yin', 'Yin Yoga – ruhige Einheiten', 'Mady Morrison', 'PL-G7EJFoxFcfiXcqYUX_0zymTEcFVLd0n', 16, 'yoga', 'free', 'Entspannend, zum Abschalten · Deutsch'],
  ['pil', 'Pilates Sessions', 'Mady Morrison', 'PL-G7EJFoxFcetpVHo98Rsv0gUOW0rGxSb', 5, 'pilates', 'free', 'Core & Haltung · Deutsch'],
];
const vcS = () => (S.vcourses = S.vcourses || {});
const vDone = c => Object.keys(c.done || {}).length;
const vPos = c => { for (let i = 0; i < (c.total || 1); i++) if (!(c.done || {})[i]) return i; return 0; };
const vLab = (c, i) => c.vid ? 'Video' : (c.mode === 'challenge' ? 'Tag ' : 'Lektion ') + (i + 1);
const vFinished = c => !c.vid && c.total && vDone(c) >= c.total;
function vStreak(c) { // Tage in Folge mit einer Lektion
  const days = new Set(Object.values(c.done || {})); let n = 0, d = today();
  if (!days.has(iso(d))) d = addDays(d, -1);
  while (days.has(iso(d)) && n < 400) { n++; d = addDays(d, -1); }
  return n;
}
// YouTube-Link erkennen: Playlist (list=…) oder einzelnes Video (v=…, youtu.be/…, /shorts/…, /live/…)
function vParse(s) {
  const m = String(s || '').match(/https?:\/\/\S+/); if (!m) return null;
  let u; try { u = new URL(m[0]); } catch (e) { return null; }
  if (!/(^|\.)youtube(-nocookie)?\.com$|(^|\.)youtu\.be$/.test(u.hostname)) return null;
  const list = u.searchParams.get('list'), vid = u.hostname.endsWith('youtu.be') ? u.pathname.slice(1, 12) : u.searchParams.get('v') || (u.pathname.match(/\/(shorts|live|embed)\/([\w-]{11})/) || [])[2];
  if (list && /^[\w-]{10,}$/.test(list)) return { list };
  if (vid && /^[\w-]{11}$/.test(vid)) return { vid };
  return null;
}
function vAdd(o) {
  const k = o.key || 'c' + Date.now().toString(36);
  vcS()[k] = Object.assign({ done: {}, added: iso(today()) }, o); delete vcS()[k].key; save();
  return k;
}

/* ---------- Karte auf der Trainingsseite ---------- */
let vOpenList = null;
function vidCard() {
  if (!S.profile) return '';
  const C = vcS(), keys = Object.keys(C).sort((a, b) => (C[b].added || '').localeCompare(C[a].added || ''));
  const rows = keys.map(k => {
    const c = C[k], [ic, kn] = VKIND[c.kind] || VKIND.fit, p = vPos(c), dn = vDone(c), st = vStreak(c), fin = vFinished(c);
    if (c.vid) return `<div class="vcrow"><div class="vchead"><span class="lic">${ic}</span><span class="ltx"><b>${nfEsc(c.n)}</b><span class="small muted">${nfEsc(c.by || 'YouTube')} · ${kn}${dn ? ` · ${dn}× gemacht` : ''}</span></span>
      <button class="btn primary" data-vid="play" data-k="${k}" data-i="0">▶ Start</button><button class="btn icon" data-vid="del" data-k="${k}" aria-label="Entfernen">✕</button></div></div>`;
    return `<div class="vcrow"><div class="vchead"><span class="lic">${ic}</span><span class="ltx"><b>${nfEsc(c.n)}</b><span class="small muted">${nfEsc(c.by || 'YouTube')} · ${kn} · ${dn}/${c.total || '?'}${st > 1 ? ` · 🔥 ${st} Tage in Folge` : ''}</span></span>
      <button class="btn icon" data-vid="del" data-k="${k}" aria-label="Kurs entfernen">✕</button></div>
      <div class="bar"><div style="width:${c.total ? Math.round(dn / c.total * 100) : 0}%"></div></div>
      <div class="row" style="margin-top:8px;gap:6px">${fin ? `<span class="small"><b>🏆 Geschafft!</b></span><button class="btn" data-vid="reset" data-k="${k}">↺ Nochmal von vorn</button>`
        : `<button class="btn primary" data-vid="play" data-k="${k}" data-i="${p}">▶ ${vLab(c, p)} starten</button>`}<button class="btn" data-vid="list" data-k="${k}">📋 ${vOpenList === k ? 'Zuklappen' : 'Alle Lektionen'}</button></div>
      ${vOpenList === k ? `<div class="vgrid">${Array.from({ length: c.total || 0 }, (_, i) => `<button class="btn ${c.done[i] ? 'on' : ''}" data-vid="play" data-k="${k}" data-i="${i}" title="${c.done[i] ? 'geschafft am ' + dm(parse(c.done[i])) : vLab(c, i)}">${c.done[i] ? '✓' : i + 1}</button>`).join('')}</div>` : ''}</div>`;
  }).join('');
  const free = VPRESETS.filter(p => !C[p[0]]);
  return `<div class="card vcard"><h2>📺 Video-Kurse</h2>
    <p class="small muted" style="margin-top:0">Trainings von YouTube direkt in Leo. Leo merkt sich, bei welchem Tag du bist – geschaffte Lektionen zählen bei Bewegung, Kalorien und im Wochenrückblick.</p>
    <details class="vhow" ${keys.length ? '' : 'open'}><summary><b>ℹ️ So funktioniert's</b></summary>
      <ol class="vsteps">
        <li><b>Kurs auswählen:</b> unten bei „＋ Kurs oder Video hinzufügen“ einen Vorschlag antippen – oder ein eigenes YouTube-Training hinzufügen:
          <ul><li>in der <b>YouTube-App</b> bei einer Playlist, einem Kurs oder Video auf <b>Teilen → Leo</b> tippen (Android), oder</li>
          <li>den Link in YouTube <b>kopieren</b> und unten ins Feld „YouTube-Link“ einfügen.</li></ul></li>
        <li><b>Starten:</b> auf <b>▶ Tag … starten</b> tippen. Das Video läuft im Vollbild direkt in Leo, Leo springt automatisch zur richtigen Lektion. Bei Challenges steht die Lektion des Tages auch auf <b>„Heute“</b>.</li>
        <li><b>Abhaken:</b> Läuft das Video bis zum Ende, ist die Lektion automatisch geschafft – sonst auf <b>✓ Geschafft</b> tippen. Minuten und Kalorien landen bei „Zusätzlich gemacht“ und im Wochenrückblick.</li>
        <li><b>Challenge oder frei:</b> Bei einer <b>Challenge</b> machst du eine Lektion pro Tag und sammelst eine 🔥-Serie. <b>Frei</b> heißt: beliebige Reihenfolge über „📋 Alle Lektionen“.</li>
      </ol>
      <p class="small muted" style="margin:6px 0 0">Gut zu wissen: Videos brauchen Internet und können Werbung enthalten. YouTube wird erst geladen, wenn du auf ▶ tippst (erweiterter Datenschutzmodus). Erlaubt ein Trainer das Abspielen in anderen Apps nicht, öffnet Leo das Video in YouTube.</p></details>
    ${rows || emptyBoxV()}
    <details class="vadd" ${keys.length ? '' : 'open'}><summary><b>＋ Kurs oder Video hinzufügen</b></summary>
      ${free.length ? `<p class="small muted">Vorschläge:</p>${free.map(p => `<button class="btn mvopt" data-vid="preset" data-k="${p[0]}"><b>${VKIND[p[5]][0]} ${p[1]}</b><span class="small muted">${p[2]} · ${p[4]} ${p[6] === 'challenge' ? 'Tage' : 'Einheiten'} · ${p[7]}</span></button>`).join('')}` : ''}
      <form id="vform" class="form-grid" style="margin-top:12px">
        <label class="f">YouTube-Link (Playlist, Kurs oder Video)<input name="u" placeholder="https://www.youtube.com/playlist?list=…" required autocomplete="off"></label>
        <label class="f">Name<input name="n" maxlength="50" placeholder="z. B. Yoga am Morgen"></label>
        <label class="f">Art<select name="kind">${Object.entries(VKIND).map(([k, [i, n]]) => `<option value="${k}">${i} ${n}</option>`).join('')}</select></label>
        <label class="row small" style="align-self:end"><input type="checkbox" class="check" name="ch"> Als Challenge (eine Lektion pro Tag)</label>
        <div class="row" style="align-self:end"><button class="btn primary">＋ Hinzufügen</button></div>
      </form>
      <p class="small muted">Tipp: In der YouTube-App bei einer Playlist oder einem Video auf <b>Teilen → Leo</b> tippen – dann landet es direkt hier.</p></details>
</div>`;
}
const emptyBoxV = () => '<p class="small">Noch kein Kurs – wähle unten einen Vorschlag oder füge einen YouTube-Link hinzu.</p>';
// Kleine Karte für „Heute“: nächste Challenge-Lektion
function vidTodayCard() {
  if (!S.profile) return '';
  const C = vcS(), t = iso(today());
  const due = Object.entries(C).filter(([, c]) => c.mode === 'challenge' && !vFinished(c) && !Object.values(c.done || {}).includes(t));
  if (!due.length) return '';
  return `<div class="card vtoday">${due.slice(0, 2).map(([k, c]) => { const p = vPos(c); return `<div class="row spread" style="gap:8px"><span><b>${(VKIND[c.kind] || VKIND.fit)[0]} ${nfEsc(c.n)}</b><br><span class="small muted">${vLab(c, p)} von ${c.total}${vStreak(c) > 1 ? ` · 🔥 ${vStreak(c)} Tage in Folge` : ''}</span></span>
    <button class="btn primary" data-vid="play" data-k="${k}" data-i="${p}">▶ Los</button></div>`; }).join('<hr>')}</div>`;
}

/* ---------- Player ---------- */
let ytLoading = null, V = null; // V = { k, i, player, watched, timer, wl, finished }
function loadYT() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (!ytLoading) ytLoading = new Promise((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ytLoading = null; rej(new Error('offline')); }; document.head.appendChild(s);
    setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytLoading = null; rej(new Error('timeout')); } }, 15000);
  });
  return ytLoading;
}
function vPlay(k, i) {
  const c = vcS()[k]; if (!c) return;
  vClose(true);
  const ov = document.createElement('div'); ov.id = 'vplayer'; ov.className = 'vplayer';
  ov.innerHTML = `<div class="vptop"><b>${(VKIND[c.kind] || VKIND.fit)[0]} ${nfEsc(c.n)} · ${vLab(c, i)}</b><button class="btn icon" data-vid="close" aria-label="Schließen">✕</button></div>
    <div class="vpframe"><div id="ytp"></div><div class="vpwait">⏳ Video wird geladen …</div></div>
    <div class="vpbar"><span id="vpinfo" class="small"></span><span class="row" style="gap:6px" id="vpbtns"><button class="btn primary" data-vid="done">✓ Geschafft</button></span></div>`;
  document.body.appendChild(ov); document.body.classList.add('noscroll');
  V = { k, i, watched: 0, finished: false };
  if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { if (V) V.wl = w; }).catch(() => {});
  loadYT().then(() => {
    if (!V || V.k !== k) return;
    const vars = { playsinline: 1, rel: 0, modestbranding: 1, autoplay: 1 };
    if (c.list) Object.assign(vars, { listType: 'playlist', list: c.list, index: i });
    V.player = new YT.Player('ytp', Object.assign(c.vid ? { videoId: c.vid } : {}, {
      host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', playerVars: vars,
      events: {
        onReady: e => { const w = document.querySelector('.vpwait'); if (w) w.remove();
          if (c.list) { const pl = e.target.getPlaylist(); if (pl && pl.length && c.total !== pl.length && !VPRESETS.some(p => p[0] === k)) { c.total = pl.length; save(); }
            if (e.target.getPlaylistIndex() !== i) e.target.playVideoAt(i); }
          e.target.playVideo(); },
        onStateChange: e => {
          if (!V || V.finished) return;
          if (e.data === 0) vFinish(false); // Video zu Ende
          // Playlist springt von selbst zum nächsten Video → aktuelle Lektion gilt als geschafft
          if (e.data === 1 && c.list && V.player.getPlaylistIndex && V.player.getPlaylistIndex() > V.i && V.watched > 120) vFinish(false);
        },
        onError: e => { const f = document.querySelector('.vpframe'); if (!f) return;
          const url = c.vid ? `https://www.youtube.com/watch?v=${c.vid}` : `https://www.youtube.com/playlist?list=${c.list}`;
          f.innerHTML = `<div class="vpwait">${e.data === 101 || e.data === 150 ? 'Der Trainer erlaubt das Abspielen in anderen Apps nicht.' : 'Das Video konnte nicht geladen werden.'}<br><br><a class="btn primary" href="${url}" target="_blank" rel="noopener">▶ In YouTube öffnen</a></div>`; },
      },
    }));
    V.timer = setInterval(() => { try { if (V && V.player && V.player.getPlayerState && V.player.getPlayerState() === 1) V.watched++; } catch (err) { /* egal */ } }, 1000);
  }).catch(() => {
    const f = document.querySelector('.vpframe'); if (!f) return;
    const url = c.vid ? `https://www.youtube.com/watch?v=${c.vid}` : `https://www.youtube.com/playlist?list=${c.list}`;
    f.innerHTML = window.YT && window.YT.Player ? `<div class="vpwait">Das Video konnte nicht gestartet werden.<br><br><a class="btn primary" href="${url}" target="_blank" rel="noopener">▶ In YouTube öffnen</a></div>`
      : '<div class="vpwait">📡 Keine Verbindung – Videos brauchen Internet.</div>';
  });
}
function vFinish(manual) {
  if (!V || V.finished) return;
  const c = vcS()[V.k]; if (!c) return;
  V.finished = true;
  let dur = 0; try { dur = V.player && V.player.getDuration ? V.player.getDuration() : 0; } catch (e) { /* egal */ }
  const sec = V.watched >= 120 ? V.watched : manual && dur ? dur : Math.max(V.watched, 1200);
  const min = Math.max(5, Math.min(180, Math.round(sec / 60))), type = (VKIND[c.kind] || VKIND.fit)[2];
  const was = vFinished(c);
  c.done = c.done || {}; c.done[V.i] = iso(today());
  S.acts = (S.acts || []).concat({ id: 'a' + Date.now().toString(36), d: iso(today()), type, min, note: `${c.n} · ${vLab(c, V.i)}` });
  save();
  try { V.player && V.player.pauseVideo && V.player.pauseVideo(); } catch (e) { /* egal */ }
  const kcal = typeof actKcal === 'function' ? actKcal({ type, min }, currentWeight()) : 0;
  const info = document.getElementById('vpinfo'), btns = document.getElementById('vpbtns');
  if (info) info.innerHTML = `🎉 <b>${vLab(c, V.i)} geschafft!</b> ${min} Min.${kcal ? ` · ≈ ${num(kcal)} kcal` : ''}`;
  const nx = vPos(c);
  if (btns) btns.innerHTML = `${!c.vid && !vFinished(c) && c.mode !== 'challenge' ? `<button class="btn" data-vid="play" data-k="${V.k}" data-i="${nx}">▶ ${vLab(c, nx)}</button>` : ''}<button class="btn primary" data-vid="close">Fertig</button>`;
  if (!was && vFinished(c)) { c.fin = iso(today()); save(); celebrate(`🏆 ${c.n} komplett geschafft!`); }
  else if (c.mode === 'challenge' && vStreak(c) >= 3 && vStreak(c) % 7 === 0) celebrate(`🔥 ${vStreak(c)} Tage in Folge!`);
}
function vClose(silent) {
  if (!V) { const o = document.getElementById('vplayer'); if (o) o.remove(); return; }
  clearInterval(V.timer); if (V.wl) V.wl.release().catch(() => {});
  try { V.player && V.player.destroy && V.player.destroy(); } catch (e) { /* egal */ }
  const fin = V.finished; V = null;
  const o = document.getElementById('vplayer'); if (o) o.remove(); document.body.classList.remove('noscroll');
  if (!silent) { if (!fin) toast('Nicht als geschafft markiert – tipp beim nächsten Mal auf „✓ Geschafft“.'); keepRender(); }
}

/* ---------- Bedienung ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vid]'); if (!b) return;
  const a = b.dataset.vid, k = b.dataset.k;
  if (a === 'play') { vPlay(k, +b.dataset.i || 0); return; }
  if (a === 'done') { vFinish(true); return; }
  if (a === 'close') { vClose(false); return; }
  if (a === 'list') { vOpenList = vOpenList === k ? null : k; keepRender(); }
  if (a === 'preset') { const p = VPRESETS.find(x => x[0] === k); if (p) { vAdd({ key: p[0], n: p[1], by: p[2], list: p[3], total: p[4], kind: p[5], mode: p[6] }); toast(`📺 „${p[1]}“ hinzugefügt – viel Spaß!`); keepRender(); } }
  if (a === 'del') { const c = vcS()[k]; if (c && confirm(`„${c.n}“ entfernen? Dein Fortschritt geht verloren (eingetragene Aktivitäten bleiben).`)) { delete S.vcourses[k]; save(); keepRender(); } }
  if (a === 'reset') { const c = vcS()[k]; if (c && confirm('Kurs von vorn beginnen?')) { c.done = {}; delete c.fin; save(); keepRender(); } }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'vform') return; e.preventDefault();
  const fd = new FormData(e.target), v = vParse(fd.get('u'));
  if (!v) { toast('Das ist kein YouTube-Link (Playlist oder Video).'); return; }
  const n = String(fd.get('n') || '').replace(/[<>"&]/g, '').trim().slice(0, 50) || (v.vid ? 'Mein Video' : 'Mein Video-Kurs');
  vAdd(Object.assign({ n, by: 'YouTube', kind: fd.get('kind') || 'fit', mode: fd.get('ch') && v.list ? 'challenge' : 'free', total: v.vid ? 1 : 0 }, v));
  toast('📺 Hinzugefügt – tipp auf ▶ zum Starten.'); keepRender();
});
// „Teilen → Leo“ aus der YouTube-App: Text enthält Titel + Link
function vidFromShare(txt) {
  const v = vParse(txt); if (!v || !S.profile) return false;
  const title = String(txt).split('\n').map(s => s.trim()).find(s => s && !/https?:\/\//.test(s)) || '';
  const n = title.replace(/[<>"&]/g, '').slice(0, 50) || (v.vid ? 'Mein Video' : 'Mein Video-Kurs');
  vAdd(Object.assign({ n, by: 'YouTube', kind: /yoga|stretch|mobil/i.test(title) ? 'yoga' : /walk/i.test(title) ? 'walk' : /pilates/i.test(title) ? 'pilates' : /hiit|cardio/i.test(title) ? 'cardio' : 'fit', mode: v.list ? 'challenge' : 'free', total: v.vid ? 1 : 0 }, v));
  if (typeof go === 'function') go('training');
  toast(`📺 „${n}“ hinzugefügt – du findest es unter Training → Video-Kurse.`);
  return true;
}
