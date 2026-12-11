// Service Worker: macht Leo offline nutzbar.
// Strategie "erst Netz, dann Cache": Updates kommen sofort an, ohne Netz läuft die gespeicherte Version.
const CACHE = 'fitplan-v63';
const VOICE_FILES = ['voice/ingrid-2.json', 'voice/ingrid-anleitung-1.json', 'voice/ingrid-notfall-4.json', 'voice/ingrid-achtsam-1.json', 'sounds/voegel.mp3', 'sounds/bach.mp3']; // aktuelle Stimm-Dateien
const FILES = ['./', 'index.html', 'styles.css', 'data.js', 'anim.js', 'app.js', 'extras.js', 'health.js', 'alltag.js', 'lifestyle.js', 'notfall.js', 'wetter.js', 'achtsam.js', 'video.js', 'ical.js', 'packs.js', 'sync-config.js', 'sync.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'images/logo-leo.jpg', 'images/logo-mini.png', 'images/credits.js', 'fonts/montserrat.woff2',
  'images/a1.jpg', 'images/a10.jpg', 'images/a11.jpg', 'images/a12.jpg', 'images/a13.jpg', 'images/a2.jpg', 'images/a3.jpg', 'images/a4.jpg', 'images/a5.jpg', 'images/a6.jpg', 'images/a7.jpg', 'images/a8.jpg', 'images/a9.jpg', 'images/f1.jpg', 'images/f2.jpg', 'images/f3.jpg', 'images/f4.jpg', 'images/f5.jpg', 'images/f6.jpg', 'images/f7.jpg', 'images/f8.jpg', 'images/k1.jpg', 'images/k2.jpg', 'images/k3.jpg', 'images/m1.jpg', 'images/m10.jpg', 'images/m11.jpg', 'images/m12.jpg', 'images/m13.jpg', 'images/m14.jpg', 'images/m2.jpg', 'images/m3.jpg', 'images/m4.jpg', 'images/m5.jpg', 'images/m6.jpg', 'images/m7.jpg', 'images/m8.jpg', 'images/m9.jpg', 'images/s1.jpg', 'images/s2.jpg', 'images/s3.jpg', 'images/s5.jpg', 'images/s6.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'leo-share' && k !== 'leo-voice').map(k => caches.delete(k))))
    // veraltete Stimm-Dateien aus dem Speicher entfernen
    .then(() => caches.open('leo-voice')).then(c => c.keys().then(ks => Promise.all(ks.filter(r => !VOICE_FILES.some(f => r.url.endsWith(f))).map(r => c.delete(r))))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  // „Teilen mit Leo“: geteilte Datei/Text ablegen und die App öffnen
  if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData(), f = fd.get('file');
        const txt = f && typeof f !== 'string' ? await f.text() : [fd.get('title'), fd.get('text'), fd.get('url')].filter(Boolean).join('\n');
        const c = await caches.open('leo-share'); await c.put('inbox', new Response(txt));
      } catch (err) { /* ignorieren */ }
      return Response.redirect('./?share=1', 303);
    })());
    return;
  }
  // Leo-Stimme (große Datei): einmal laden und dauerhaft behalten – neue Aufnahmen bekommen einen neuen Dateinamen
  if (req.method === 'GET' && /\/(voice|sounds)\//.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open('leo-voice').then(c => c.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // cache: 'no-cache' = beim Server nachfragen, ob es eine neuere Version gibt (sonst bis zu 10 Min. alter Stand)
  e.respondWith(
    fetch(req.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
