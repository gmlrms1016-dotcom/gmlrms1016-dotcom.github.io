// 새 버전이 있으면 새것, 인터넷이 안 되면 저장해 둔 것 (지도 그림은 저장하지 않음)
const C = 'petmap-3.3.0', F = ['./', 'index.html', 'style.css', 'app.js', 'config.js', 'icons.js', 'data.json', 'detail.json', 'park.json', 'manifest.webmanifest', 'privacy.html', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('petmap-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), S = new URL(self.registration.scope).pathname; if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(S) || u.pathname.startsWith(S + 'area/') || u.pathname === S + 'sitemap.xml') return;   // 지역 페이지는 손대지 않음 — 저장하지도, 첫 화면으로 바꾸지도 않음
  e.respondWith((async () => {
    const c = await caches.open(C), hit = () => c.match(e.request, { ignoreSearch: true });
    try { const r = await Promise.race([fetch(e.request, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 5000))]); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch { return (await hit()) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error()); }
  })());
});
