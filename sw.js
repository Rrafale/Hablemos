// Cache de l'application : démarrage rapide et fonctionnement hors ligne.
// Toujours la dernière version en ligne quand il y a du réseau (le cache ne sert qu'hors connexion).
const CACHE = 'hablemos-v5';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/core.js', 'js/lesson.js', 'js/convo.js', 'js/curriculum.js',
  'js/ai.js', 'js/tts.js', 'js/translate.js', 'js/data.js', 'js/speech.js', 'js/conjugation.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    // « no-cache » : le navigateur revérifie auprès du serveur au lieu de ressortir une vieille copie.
    fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
