/* سرویس‌ورکر: همیشه اول از اینترنت می‌گیرد (نسخهٔ جدید فوراً دیده شود)، اگر اینترنت نبود از حافظه. */
const V = 'ofogh-v4';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.all(['./','index.html','store.html','store-admin.html'].map(u => c.add(new Request(u,{cache:'reload'})).catch(() => {}))))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;       // درخواست‌های Supabase و سایت‌های دیگر دست‌نخورده
  e.respondWith(
    fetch(r, { cache: 'no-store' }).then(res => {
      if (res && res.ok) { const c = res.clone(); caches.open(V).then(ch => ch.put(r, c)); }
      return res;
    }).catch(() => caches.match(r).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
self.addEventListener('push', () => {});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.openWindow('./')); });
