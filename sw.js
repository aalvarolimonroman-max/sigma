// Primero la red, y la copia guardada si no hay conexión. Los modelos pesados se guardan al usarlos.
const C = 'cara-a-cara-1', BIG = /\.(task|wasm)$/;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'mesh.js', 'measure.js', 'plan.js', 'fig.js', 'body.js', 'cuts.js', 'app.js', 'fisico.js']))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C), hit = await c.match(e.request, { ignoreSearch: true }); if (hit && BIG.test(e.request.url)) return hit;
    try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})); return r; } catch (x) { if (hit) return hit; throw x; }
  })());
});
