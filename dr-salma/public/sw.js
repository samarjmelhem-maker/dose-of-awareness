/* Dr Salma: lets the app open without a connection. Written by tools/build-app.mjs (npm run build); do not edit by hand.
   Pages, scripts, styles and data come from the network first, so a visit never mixes a new page with old code;
   the saved copy is used when the network fails or is very slow. Fonts, pictures and the 3D library come from the
   saved copy. Requests to other hosts, sound, video, partial downloads and the live conversation's own files are
   never touched. */
const VERSION = "drsalma-e1af9cad7c35";
const SHELL = ["assets/css/app.css","assets/css/avatar.css","assets/css/views.css","assets/data/health.js","assets/data/kb.js","assets/data/kb.json","assets/fonts/alexandria-arabic.woff2","assets/fonts/alexandria-latin.woff2","assets/fonts/aref-ruqaa-arabic-700.woff2","assets/img/icons/icon-192.png","assets/img/icons/icon.svg","assets/js/app.js","assets/js/avatar/flat/figure.js","assets/js/avatar/flat/hair.js","assets/js/avatar/flat/index.js","assets/js/avatar/flat/mouths.js","assets/js/avatar/flat/svg.js","assets/js/avatar/index.js","assets/js/avatar/lipsync.js","assets/js/avatar/look.js","assets/js/avatar/math.js","assets/js/avatar/three/arms.js","assets/js/avatar/three/body.js","assets/js/avatar/three/character.js","assets/js/avatar/three/face-paint.js","assets/js/avatar/three/hair.js","assets/js/avatar/three/head.js","assets/js/avatar/three/index.js","assets/js/avatar/three/loft.js","assets/js/avatar/three/motion.js","assets/js/avatar/three/shading.js","assets/js/avatar/three/util.js","assets/js/config.js","assets/js/core/conversation.js","assets/js/core/engine-artifact.js","assets/js/core/engine-device.js","assets/js/core/engine-live.js","assets/js/core/engine-server.js","assets/js/core/grounding.js","assets/js/core/persona.js","assets/js/core/retrieval.js","assets/js/core/safety.js","assets/js/core/store.js","assets/js/core/text.js","assets/js/i18n-views.js","assets/js/i18n.js","assets/js/server-flag.js","assets/js/views/about.js","assets/js/views/journey.js","assets/js/views/learn.js","assets/js/views/myths.js","assets/js/views/sources.js","assets/js/views/talk.js","assets/js/views/topic.js","assets/js/views/visit.js","assets/vendor/three/gltf-loader.min.js","assets/vendor/three/three.module.min.js","assets/voice/clips.json","index.html","manifest.webmanifest"];
const SCOPE = new URL("./", self.location.href);
const MEDIA = /\.(?:mp3|m4a|aac|ogg|oga|opus|wav|flac|mp4|m4v|webm|mov)$/i;
const FRESH = /\.(?:html|js|mjs|css|json|webmanifest)$/i;
const KEPT = /\.(?:woff2?|ttf|otf|png|jpe?g|webp|gif|svg|ico|glb|gltf|bin|ktx2)$/i;
const WAIT = 4000;

const open = () => caches.open(VERSION);
const keyOf = (url) => url.origin + url.pathname;
const fill = (cache) => Promise.all(SHELL.map((file) => cache.add(new Request(file, { cache: "reload" })).catch(() => null)));
/* If the saved copy was cleared (another page of the same site may do that), it is filled again. */
const refill = () => open().then((cache) => cache.match("index.html").then((hit) => (hit ? null : fill(cache))));

self.addEventListener("install", (event) => {
  event.waitUntil(open().then(fill).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("drsalma-") && name !== VERSION).map((name) => caches.delete(name))))
      .then(refill)
      .then(() => self.clients.claim())
  );
});

function keep(url, response) {
  if (!response || !response.ok || response.type !== "basic") return Promise.resolve();
  const copy = response.clone();
  return open().then((cache) => cache.put(keyOf(url), copy)).catch(() => null);
}

function saved(url, page) {
  return open().then((cache) => cache.match(keyOf(url)).then((hit) => hit || (page ? cache.match("index.html") : undefined)));
}

/* Network first. A saved copy answers if the network fails, or has not answered after four seconds. */
function fresh(event, url, page) {
  const network = fetch(event.request).then((response) => {
    event.waitUntil(keep(url, response));
    return response;
  });
  const failed = {};
  const patient = new Promise((resolve) => setTimeout(resolve, WAIT)).then(() => saved(url, page));
  event.waitUntil(network.catch(() => null));
  return Promise.race([network.catch(() => failed), patient]).then((first) => {
    if (first === failed) return saved(url, page).then((hit) => hit || Response.error());
    if (first) return first;
    return network.catch(() => Response.error());
  });
}

/* Saved copy first. Every change to the app gives the saved copy a new name, so nothing here goes stale. */
function kept(event, url) {
  return saved(url, false).then((hit) => hit || fetch(event.request).then((response) => {
    event.waitUntil(keep(url, response));
    return response;
  }));
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (request.headers.has("range")) return;
  if (request.destination === "audio" || request.destination === "video" || MEDIA.test(url.pathname)) return;
  if (url.pathname.includes("/assets/vendor/voice/")) return;
  const page = request.mode === "navigate";
  if (page) event.waitUntil(refill());
  if (url.pathname.includes("/assets/vendor/three/") || KEPT.test(url.pathname)) {
    event.respondWith(kept(event, url));
  } else if (page || FRESH.test(url.pathname)) {
    event.respondWith(fresh(event, url, page));
  }
});
