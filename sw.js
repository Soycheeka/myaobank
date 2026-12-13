// Мяобанк — service worker v1.2.4b
// Сторінку завжди беремо свіжу з інтернету. Збережена копія — лише запасний варіант:
// коли немає мережі або сайт тимчасово недоступний (наприклад, кілька хвилин під час оновлення).
// Запити до Firebase і шрифтів не чіпаємо взагалі.
// Основний і тестовий сайт живуть на одній адресі soycheeka.github.io, тому в кожного свій кеш.
const VER = 'v1.2.4b';
const SCOPE = self.registration.scope;
const CACHE = 'myaobank-' + VER + '@' + SCOPE;
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const fromCache = req => caches.match(req, { cacheName: CACHE })
  .then(r => r || (req.mode === 'navigate' ? caches.match('./index.html', { cacheName: CACHE }) : undefined));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // прибираємо лише старі кеші цього ж сайту і старі кеші без позначки сайту
      .then(keys => Promise.all(keys
        .filter(k => k !== CACHE && (k.endsWith('@' + SCOPE) || /^myaobank-v[\d.]+$/.test(k)))
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(SCOPE)) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
          return res;
        }
        return fromCache(req).then(r => r || res);
      })
      .catch(() => fromCache(req).then(r => r || Response.error()))
  );
});
