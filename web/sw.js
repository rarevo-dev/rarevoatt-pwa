// RarevoAtt web app service worker: works offline (app files cached on the phone) and shows push notifications.
const VERSION = '__BUILD__';
const CACHE = 'rarevoatt-' + VERSION;
const CORE = ['./', 'index.html', 'flutter_bootstrap.js', 'main.dart.js', 'manifest.json', 'simplewebauthn-browser.umd.min.js', 'icons/Icon-192.png', 'favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('rarevoatt-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Only the app's own files; the API (/api) always goes to the network (the app queues offline actions itself).
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL('./', location).pathname)) return;
  if (e.request.mode === 'navigate') {
    // Page: newest when online, saved copy when offline.
    e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  // App files: saved copy first, refreshed in the background.
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});

// Server push: { title, body, type }
const OPEN = { shift_start: 'shift_start', checkout_reminder: 'checkout', arrived: 'arrived', checkout: 'checkout' };
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch (_) { d = { title: 'RarevoAtt', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'RarevoAtt', { body: d.body || '', icon: 'icons/Icon-192.png', badge: 'icons/Icon-192.png', tag: d.tag || d.type, data: { type: d.type } }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const n = OPEN[(e.notification.data || {}).type];
  const target = new URL(n ? './?n=' + n : './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url.startsWith(self.registration.scope)) { c.focus(); return n ? c.navigate(target) : c; }
    return self.clients.openWindow(target);
  }));
});
