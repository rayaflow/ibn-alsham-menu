/* منيو ابن الشام — service worker */
const CACHE = "ibnsham-v1";
const ASSETS = [
"app.js",
"data/menu.json",
"icons/apple-touch-icon.png",
"icons/favicon.svg",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"img/broast-480.avif",
"img/broast-480.webp",
"img/broast-960.avif",
"img/broast-960.webp",
"img/burger-480.avif",
"img/burger-480.webp",
"img/burger-960.avif",
"img/burger-960.webp",
"img/chicken-480.avif",
"img/chicken-480.webp",
"img/chicken-960.avif",
"img/chicken-960.webp",
"img/crepe-480.avif",
"img/crepe-480.webp",
"img/crepe-960.avif",
"img/crepe-960.webp",
"img/family-480.avif",
"img/family-480.webp",
"img/family-960.avif",
"img/family-960.webp",
"img/fries-480.avif",
"img/fries-480.webp",
"img/fries-960.avif",
"img/fries-960.webp",
"img/grill-480.avif",
"img/grill-480.webp",
"img/grill-960.avif",
"img/grill-960.webp",
"img/kebab-480.avif",
"img/kebab-480.webp",
"img/kebab-960.avif",
"img/kebab-960.webp",
"img/mixed-480.avif",
"img/mixed-480.webp",
"img/mixed-960.avif",
"img/mixed-960.webp",
"img/og.jpg",
"img/pasta-480.avif",
"img/pasta-480.webp",
"img/pasta-960.avif",
"img/pasta-960.webp",
"img/pizza-480.avif",
"img/pizza-480.webp",
"img/pizza-960.avif",
"img/pizza-960.webp",
"img/rice-480.avif",
"img/rice-480.webp",
"img/rice-960.avif",
"img/rice-960.webp",
"img/sandwich-480.avif",
"img/sandwich-480.webp",
"img/sandwich-960.avif",
"img/sandwich-960.webp",
"img/shawarma-480.avif",
"img/shawarma-480.webp",
"img/shawarma-960.avif",
"img/shawarma-960.webp",
"index.html",
"manifest.webmanifest",
"styles.css"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // المنيو: نجيب الجديد لو النت شغال، ولو فشل نرجع للنسخة المخزنة
  if (url.pathname.endsWith("/data/menu.json")) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(() => caches.match("index.html"))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => hit))
  );
});
