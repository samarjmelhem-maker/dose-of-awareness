/* Dr Salma: lets the app open at once on a second visit, and without a connection.
   Written by tools/build-app.mjs (npm run build); do not edit by hand.
   - The files of the first screen are saved first; the knowledge, the other screens and the 3D form follow, one
     after another, so that the saving never competes with what the person is doing.
   - The page itself, the settings file (config.js), the server flag and the phone card come from the network
     first, so a change of settings shows at the next opening; the saved copy answers when the network fails or
     is slow.
   - Programs, styles, knowledge, fonts and pictures come from the saved copy. Every change to the app gives the
     saved copy a new name; a new copy takes over only when the app is opened again, so one visit never mixes old
     and new files.
   - Never touched: the campaign server (api/ and admin), other hosts, sound, video, partial downloads and the
     live conversation's own files. */
const VERSION = "drsalma-3057257ef91e";
const FIRST = ["assets/css/app.css","assets/css/avatar.css","assets/fonts/alexandria-arabic.woff2","assets/fonts/alexandria-latin.woff2","assets/img/icons/icon.svg","assets/js/app.js","assets/js/avatar/characters/index.js","assets/js/avatar/characters/omar.js","assets/js/avatar/characters/salma.js","assets/js/avatar/flat/figure.js","assets/js/avatar/flat/hair.js","assets/js/avatar/flat/index.js","assets/js/avatar/flat/man.js","assets/js/avatar/flat/mouths.js","assets/js/avatar/flat/svg.js","assets/js/avatar/index.js","assets/js/avatar/lipsync.js","assets/js/avatar/look.js","assets/js/avatar/math.js","assets/js/config.js","assets/js/core/store.js","assets/js/i18n.js","assets/js/views/talk.js","index.html","manifest.webmanifest"];
const LATER = ["assets/js/core/conversation.js","assets/js/core/engine-artifact.js","assets/js/core/engine-device.js","assets/js/core/engine-live.js","assets/js/core/engine-server.js","assets/js/core/grounding.js","assets/js/core/persona.js","assets/js/core/retrieval.js","assets/js/core/safety.js","assets/js/core/text.js","assets/js/server-flag.js","assets/data/health.js","assets/data/kb.js","assets/data/videos.js","assets/css/views.css","assets/js/i18n-views.js","assets/js/views/about.js","assets/js/views/journey.js","assets/js/views/learn.js","assets/js/views/myths.js","assets/js/views/parts.js","assets/js/views/sources.js","assets/js/views/topic.js","assets/js/views/videos.js","assets/js/views/visit.js","assets/fonts/aref-ruqaa-arabic-700.woff2","assets/voice/clips.json","assets/img/icons/icon-192.png","assets/js/share.js","assets/js/avatar/three/arms.js","assets/js/avatar/three/body.js","assets/js/avatar/three/build.js","assets/js/avatar/three/character.js","assets/js/avatar/three/face-paint.js","assets/js/avatar/three/hair.js","assets/js/avatar/three/head.js","assets/js/avatar/three/index.js","assets/js/avatar/three/loft.js","assets/js/avatar/three/motion.js","assets/js/avatar/three/shading.js","assets/js/avatar/three/util.js","assets/vendor/three/gltf-loader.min.js","assets/vendor/three/three.module.min.js"];
const SCOPE = new URL("./", self.location.href);
const MEDIA = /\.(?:mp3|m4a|aac|ogg|oga|opus|wav|flac|mp4|m4v|webm|mov)$/i;
const FRESH = /(?:\.html|\/assets\/js\/config\.js|\/assets\/js\/server-flag\.js|\.webmanifest)$/i;
const KEPT = /\.(?:js|mjs|css|json|woff2?|ttf|otf|png|jpe?g|webp|gif|svg|ico|glb|gltf|bin|ktx2|wasm)$/i;
const SERVER = /^(?:api|admin)(?:\/|$)/i;
const WAIT = 3000;

const open = () => caches.open(VERSION);
const keyOf = (url) => url.origin + url.pathname;
const add = (cache, file) => cache.add(new Request(file, { cache: "no-cache" })).catch(() => null);
const fill = (cache, list) => Promise.all(list.map((file) => add(cache, file)));
/* One after another, and only what is not saved yet. */
const fillSlowly = (cache, list) => list.reduce((chain, file) => chain.then(() => cache.match(new URL(file, SCOPE).href).then((hit) => (hit ? null : add(cache, file)))), Promise.resolve());
/* If the saved copy was cleared (another page of the same site may do that), it is filled again. */
const refill = () => open().then((cache) => cache.match(new URL("index.html", SCOPE).href).then((hit) => (hit ? null : fill(cache, FIRST))).then(() => fillSlowly(cache, LATER)));

self.addEventListener("install", (event) => {
  event.waitUntil(
    open()
      /* A first installation starts working at once; the rest is saved after it. A newer copy is saved whole and
         then waits until the app is opened again. */
      .then((cache) => fill(cache, FIRST).then(() => (self.registration.active ? fillSlowly(cache, LATER) : self.skipWaiting())))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith("drsalma-") && name !== VERSION).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
      .then(() => open())
      .then((cache) => fillSlowly(cache, LATER))
  );
});

function keep(url, response) {
  if (!response || !response.ok || response.type !== "basic") return Promise.resolve();
  const copy = response.clone();
  return open().then((cache) => cache.put(keyOf(url), copy)).catch(() => null);
}

function saved(url, page) {
  return open().then((cache) => cache.match(keyOf(url)).then((hit) => hit || (page ? cache.match(new URL("index.html", SCOPE).href) : undefined)));
}

/* Network first. A saved copy answers if the network fails, or has not answered after three seconds. */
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
  const inside = url.pathname.slice(SCOPE.pathname.length);
  if (SERVER.test(inside)) return;
  if (request.headers.has("range")) return;
  if (request.destination === "audio" || request.destination === "video" || MEDIA.test(url.pathname)) return;
  if (url.pathname.includes("/assets/vendor/voice/")) return;
  const page = request.mode === "navigate";
  if (page) event.waitUntil(refill());
  if (page || FRESH.test(url.pathname)) {
    event.respondWith(fresh(event, url, page));
  } else if (KEPT.test(url.pathname)) {
    event.respondWith(kept(event, url));
  }
});
