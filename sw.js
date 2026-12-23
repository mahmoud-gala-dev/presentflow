const CACHE = "presentflow-v2";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest"];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      for (const a of ASSETS) {
        try {
          await c.add(new Request(a, { cache: "reload" }));
        } catch (_) {}
      }
      await self.skipWaiting();
    }),
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  const nav = r.mode === "navigate" || (r.headers.get("accept") || "").includes("text/html");
  if (nav) {
    e.respondWith(
      fetch(r, { cache: "no-cache" })
        .then((res) => {
          const cp = res.clone();
          caches.open(CACHE).then((c) => c.put("./index.html", cp)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("./index.html", { ignoreSearch: true })),
    );
    return;
  }
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(r).then((res) => {
          const cp = res.clone();
          caches.open(CACHE).then((c) => c.put(r, cp)).catch(() => {});
          return res;
        }),
    ),
  );
});
