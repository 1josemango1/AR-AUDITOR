/* AR Auditor · service worker: la app funciona sin cobertura.
   Al publicar cambios, sube el número de VERSION para que los móviles descarguen la nueva. */
const VERSION = 'ar-auditor-v2';
const CORE = ["./","index.html","app.js","pdf.js","cloud.js","graph.js","camera.js","config.js","catalog.json","audit.json","manifest.webmanifest","jspdf.umd.min.js","jszip.min.js","msal-browser.min.js","ACU.jpg","AMBULIFT.jpg","ASU.jpg","AUTOBUS.jpg","BARRA.jpg","CINTA_DIESEL.jpg","CINTA_ELECTRICA.jpg","CUBA.jpg","CUBA_REMOLCABLE.jpg","DEICER.jpg","ESCALERA.jpg","ESCALERA_ELECTRICA.jpg","ESCALERA_REMOLCABLE.jpg","FURGONETA.jpg","GPU.jpg","JARDINERA.jpg","LOADER_3_5.jpg","LOADER_7_15.jpg","MULA.jpg","PUSHBACK.jpg","TOWBARLESS.jpg","TOWBARLESS_ELECTRICO.jpg","TRACTOR_ELECTRICO.jpg","TRACTOR_TERMICO.jpg","TRANSFER.jpg","banner.jpg","logo.png","apple-touch-icon.png","favicon-32.png","icon-192.png","icon-512.png","icon-maskable-192.png","icon-maskable-512.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/redirect.html')) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return r; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
