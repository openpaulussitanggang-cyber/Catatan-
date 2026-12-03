/* Service worker Catatan.
   index.html: network-first (update cukup menimpa 1 file), cache hanya sebagai cadangan offline.
   Berkas lain: cache dulu, lalu jaringan. */
const V = 'catatan-v1';
const ASET = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASET)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;

  const halaman = r.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');
  if (halaman) {
    e.respondWith(
      fetch(u.origin + u.pathname, { cache: 'no-store' })
        .then(res => {
          if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put('./index.html', cp)); }
          return res;
        })
        .catch(() => caches.match('./index.html').then(m => m || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    }))
  );
});
