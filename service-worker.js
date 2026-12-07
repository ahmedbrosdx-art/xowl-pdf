const CACHE = 'pdf-tool-v2';
const FILES = ['./', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function store(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const same = new URL(req.url).origin === self.location.origin;
  if (same) {
    // الملفات الخاصة بالتطبيق: الشبكة أولًا ثم الذاكرة عند انقطاع الاتصال
    e.respondWith(
      fetch(req).then(res => store(req, res))
        .catch(() => caches.match(req).then(h => h || caches.match('./index.html')))
    );
  } else {
    // مكتبات التحويل: الذاكرة أولًا
    e.respondWith(caches.match(req).then(h => h || fetch(req).then(res => store(req, res))));
  }
});
