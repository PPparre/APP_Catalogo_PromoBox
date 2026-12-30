/* Service worker: app utilizzabile anche senza rete. Le foto in img/ restano salvate dopo il primo utilizzo. */
const CACHE = 'catalogo-expo-v6.1';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) {                 /* librerie esterne (PDF, Excel): salvate dopo il primo uso per lavorare anche senza rete */
    if (u.hostname === 'cdnjs.cloudflare.com') {
      e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => {
        if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return r;
      })));
    }
    return;
  }
  if (u.pathname.indexOf('/img/') >= 0) {            /* foto: prima la copia salvata, poi la rete */
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    })));
    return;
  }
  e.respondWith(                                      /* pagina e file dell'app: prima la rete (aggiornamenti), poi la copia */
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(m => m || caches.match('index.html')))
  );
});
