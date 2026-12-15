const CACHE = 'monjez-v1';
const CORE = ['./', './index.html', './manifest.json',
  './assets/style.css', './assets/app.js', './assets/chat.js',
  './assets/img/logo-nav-light.svg', './assets/img/logo-nav-dark.svg',
  './assets/img/icon-192.png', './assets/img/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (isPage) {
    e.respondWith(fetch(req).then(r => {
      const cp = r.clone();
      caches.open(CACHE).then(c => c.put(req, cp));
      return r;
    }).catch(() => caches.match(req).then(m => m || caches.match('./index.html'))));
  } else {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => {
      const cp = r.clone();
      caches.open(CACHE).then(c => c.put(req, cp));
      return r;
    }).catch(() => m)));
  }
});
