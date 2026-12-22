/* RandoMuse : mode hors-ligne.
   La page elle-même : réseau d'abord (pour recevoir les mises à jour), copie en cache si pas de réseau.
   Le reste (piano, partitions, polices, icônes) : servi depuis le cache, rafraîchi en arrière-plan. */
const CACHE = 'randomuse-v3';   // v532 : nouvelles icônes (logo dé)
const CORE = ['./', './index.html', './piano.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !/^https?:/.test(r.url)) return;
  // la page et le manifest : toujours la version en ligne d'abord (le cache ne sert que sans réseau)
  if (r.mode === 'navigate' || /manifest\.webmanifest/.test(r.url)) {
    if (r.mode !== 'navigate') {
      e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => caches.match(r)));
      return;
    }
    e.respondWith(
      fetch(r, { cache: 'no-cache' }).then(res => {
        if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); }
        return res;
      }).catch(() => caches.match('./index.html').then(m => m || caches.match('./')))
    );
    return;
  }
  e.respondWith(
    caches.match(r).then(hit => {
      const net = fetch(r).then(res => {
        if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
