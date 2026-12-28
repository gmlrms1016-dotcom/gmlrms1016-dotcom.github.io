// 인터넷 없이 열리게 — 앱 파일은 버전마다 통째로, 지도 조각과 라이브러리는 쓴 것만 저장
const V = 'tk-12281715', F = ['./', 'style.css', 'app.js', 'ui.js', 'more.js', 'sync.js', 'map.js', 'core.js', 'state.js', 'icons.js', 'data/places.js', 'data/prep.js', 'data/info.js', 'data/phrases.js', 'data/poi.json', 'icon-180.png', 'icon-192.png', 'manifest.webmanifest'], KEEP = ['tk-map', 'tk-cdn', 'tk-cal'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('tk-') && k !== V && !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const first = async (box, r) => { const c = await caches.open(box), h = await c.match(r.url); if (h) return h; const n = await fetch(r); if (n.ok && n.type !== 'opaque') c.put(r.url, n.clone()); return n; };
const net = async (box, r) => { const c = await caches.open(box); try { const a = new AbortController(), t = setTimeout(() => a.abort(), 4000), n = await fetch(r, { signal: a.signal }); clearTimeout(t); if (n.ok) c.put(r.url, n.clone()); return n; } catch (e) { const h = await c.match(r.url); if (h) return h; throw e; } };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) { if (!u.href.startsWith(self.registration.scope)) return; const p = u.href.slice(self.registration.scope.length).split(/[?#]/)[0]; if (p.startsWith('cal/')) return e.respondWith(caches.open('tk-cal').then(c => c.match(u.href)).then(h => h || Response.redirect('./'))); return e.respondWith(caches.open(V).then(c => c.match(p === '' || p === 'index.html' || r.mode === 'navigate' ? './' : p)).then(h => h || fetch(r))); }
  if (u.host === 'cdn.jsdelivr.net') return e.respondWith(first('tk-cdn', r));
  if (u.host === 'tiles.openfreemap.org') return e.respondWith(/^\/(styles\/|planet$)/.test(u.pathname) ? net('tk-map', r) : first('tk-map', r));
});
