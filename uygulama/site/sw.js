// Manevi Bahçem servis çalışanı: uygulama kabuğu önbellekte, veriler ağdan.
const SURUM = 'mb-v1';
const KABUK = ['/', '/style.css?v=1', '/bahce.js?v=1', '/app.js?v=1', '/icerik/gorevler.json', '/icerik/hadisler.json',
  '/manifest.webmanifest', '/ikon/ikon.svg', '/ikon/ikon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(KABUK)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // Önce ağ, olmazsa önbellek (içerik güncel kalsın)
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const k = r.clone(); caches.open(SURUM).then(c => c.put(e.request, k)); }
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('/')))
  );
});

self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let m = { baslik: 'Manevi Bahçem', govde: 'Bahçene bir göz at.', url: '/' };
    try {
      const sub = await self.registration.pushManager.getSubscription();
      if (sub) {
        const r = await fetch('/api/push.php?islem=mesaj&e=' + encodeURIComponent(sub.endpoint), { cache: 'no-store' });
        if (r.ok) m = await r.json();
      }
    } catch (er) { /* varsayılan mesaj */ }
    await self.registration.showNotification(m.baslik, {
      body: m.govde, icon: '/ikon/ikon-192.png', badge: '/ikon/rozet-96.png', data: { url: m.url || '/' }, lang: 'tr',
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    for (const c of l) if ('focus' in c) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
