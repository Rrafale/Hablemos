// Cache de l'application pour un démarrage rapide (et la conjugaison / le carnet hors ligne).
const CACHE = 'hablemos-v4';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/core.js', 'js/lesson.js', 'js/convo.js', 'js/curriculum.js', 'js/ai.js', 'js/tts.js', 'js/translate.js', 'js/data.js', 'js/speech.js', 'js/conjugation.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
