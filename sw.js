const CACHE_NAME = "fretnote-songs-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./c-major.html",
  "./songs.html",
  "./songs.css",
  "./songs.js",
  "./guitar.js",
  "./lessons.js",
  "./styles.css?v=caged-2",
  "./app.js?v=caged-2",
  "./c-major.js",
  "./fingering.js",
  "./manifest.webmanifest",
  "./icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (new URL(event.request.url).pathname.endsWith("/songs")) return caches.match("./songs.html");
        return Response.error();
      }),
  );
});
