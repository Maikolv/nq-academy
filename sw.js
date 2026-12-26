// Servicio sin conexión de NQ Academy.
// Red primero: con internet siempre se sirve lo último publicado; sin internet, lo último que se guardó en este equipo.
const CACHE = "nqa-v2";
const SHELL = ["./", "assets/diario-import.js", "assets/documentos-locales.js", "manifest.webmanifest", "assets/logo.svg", "assets/favicon.ico", "assets/favicon-32.png", "assets/icon-96.png", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-192.png", "assets/icon-maskable-512.png", "assets/apple-touch-icon.png",
  "data/market.json", "data/feed.json", "data/replay.json", "data/streams.json", "data/calendar.json", "data/news.json", "data/alerts.json", "data/holidays.json", "data/gamma.json", "data/cot.json", "data/academy.json"];

function put(key, res) {
  if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}); }
  return res;
}
self.addEventListener("install", e => {
  // Un archivo que falle no impide instalar: se guardará la primera vez que se pida con conexión.
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith("nqa-") || k.startsWith("nqfa-")) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url), own = u.origin === self.location.origin, font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !font) return; // precios en vivo, YouTube y el puente local van directos, sin pasar por aquí
  if (font) { e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => put(r, res)))); return; }
  const key = u.origin + u.pathname; // sin parámetros: «?t=123» no crea una copia nueva cada vez
  e.respondWith(fetch(r).then(res => put(key, res)).catch(() => caches.match(key).then(hit => hit || (r.mode === "navigate" ? caches.match(new URL("./", self.location).href) : Response.error()))));
});
