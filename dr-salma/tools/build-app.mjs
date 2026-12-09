// Prepares the web app in public/ for publishing. Run with: npm run build
//
// What it does, in order:
//   0. Writes the name of Dr Salma's own app ("appName" in public/assets/js/config.js) into the app's card for
//      phones (public/manifest.webmanifest) and into the title lines of public/index.html.
//   1. Checks the app's card for phones (public/manifest.webmanifest) and that every icon it names exists
//      at the size it states.
//   2. While the pre-launch preview is on, asks search engines not to list the app; after launch, removes
//      that request. It reads "preview" and "launch" in public/assets/js/config.js and changes one marked
//      line of public/index.html, nothing else.
//   3. Writes the share pages in public/s/ (one small page per film, rumour, topic and answer, in each language),
//      then public/sw.js, the small file that lets the app open without a connection.
//   4. Checks that every program file the first screen needs is announced in public/index.html (so the browser
//      fetches them side by side) and is among the files saved first.
//   5. Prints every published file with its size.
// A step whose file does not exist yet is skipped with a note.
//
// Options, for trying things out:
//   --today=2026-12-27   pretend it is that day (to see what happens on launch day)
//   --root=some/folder   work on a copy of the project in that folder

import { createHash } from "node:crypto";
import { readFile, writeFile, readdir, stat, mkdir, unlink } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const options = Object.fromEntries(
  process.argv.slice(2).map((word) => {
    const match = /^--([a-z]+)(?:=(.*))?$/.exec(word);
    return match ? [match[1], match[2] ?? "true"] : [word, "true"];
  })
);
const root = options.root ? path.resolve(options.root) : path.resolve(here, "..");
const pub = path.join(root, "public");
const notes = [];
const problems = [];

// ---------------------------------------------------------------------------------------------------------
// Small helpers

const toPosix = (file) => file.split(path.sep).join("/");
const exists = (file) => stat(file).then((info) => info.isFile(), () => false);

async function walk(folder, base = folder) {
  const found = [];
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => []);
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(full, base)));
    else if (entry.isFile()) found.push({ rel: toPosix(path.relative(base, full)), full, size: (await stat(full)).size });
  }
  return found;
}

function kilobytes(bytes) {
  return bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(2) + " MB" : (bytes / 1024).toFixed(1) + " KB";
}

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.toString("latin1", 1, 4) !== "PNG") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

// The settings file is read as text. Comments are taken out first, so an example inside a comment is never
// mistaken for the setting itself. Quoted text (an address with // in it, for instance) is left untouched.
function withoutComments(source) {
  let out = "";
  let quote = "";
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];
    if (quote) {
      out += char;
      if (char === "\\") {
        out += next ?? "";
        i += 1;
      } else if (char === quote) quote = "";
    } else if (char === '"' || char === "'" || char === "`") {
      quote = char;
      out += char;
    } else if (char === "/" && next === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
      out += "\n";
    } else if (char === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      i = end < 0 ? source.length : end + 1;
      out += " ";
    } else out += char;
  }
  return out;
}

function setting(source, key) {
  const match = new RegExp(`(?:^|[\\s{,])["']?${key}["']?\\s*:\\s*(true|false|"[^"\\n]*"|'[^'\\n]*')`).exec(source);
  if (!match) return undefined;
  if (match[1] === "true") return true;
  if (match[1] === "false") return false;
  return match[1].slice(1, -1);
}

// Today's date in Jordan, as 2026-12-08, so that the answer does not depend on where the tool runs.
function todayInJordan() {
  if (/^\d{4}-\d{2}-\d{2}$/.test(options.today || "")) return options.today;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Amman", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

// ---------------------------------------------------------------------------------------------------------
// 0. The name of her own app, from the settings file, into the phone card and the page's title lines

async function writeAppName() {
  const settings = path.join(pub, "assets", "js", "config.js");
  const cardFile = path.join(pub, "manifest.webmanifest");
  const page = path.join(pub, "index.html");
  if (!(await exists(settings)) || !(await exists(cardFile)) || !(await exists(page))) return;
  let config;
  try {
    ({ config } = await import(pathToFileURL(settings).href + "?t=" + Date.now()));
  } catch (error) {
    problems.push("public/assets/js/config.js could not be read: " + error.message);
    return;
  }
  const app = config.appName || {};
  const who = (config.salma && config.salma.name) || { ar: "د. سلمى", en: "Dr Salma" };
  const camp = config.campaign || { ar: "جرعة وعي", en: "A Dose of Awareness" };
  if (!app.ar || !app.en) {
    problems.push('config.js: "appName" needs an Arabic and an English name, for example { ar: "مامادوز", en: "Mamadose" }.');
    return;
  }
  const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  let card;
  try { card = JSON.parse(await readFile(cardFile, "utf8")); } catch (error) { return; }
  const description = `«${app.ar}» تطبيق ${who.ar}، مثقِّفة صحية تعمل بالذكاء الاصطناعي من حملة «${camp.ar}» في الجامعة الأردنية، تقدّم نصائح تعليمية مسندة بالأدلة العلمية عن المطاعيم وصحة المرأة والطفل بالعربية والإنجليزية، وتعرض مصدر كل معلومة.`;
  const next = { ...card, name: app.ar, short_name: app.ar, description };
  next.translations = { ...(card.translations || {}), en: {
    name: app.en, short_name: app.en,
    description: `${app.en}: ${who.en}, a health educator from the ${camp.en} campaign at The University of Jordan who works with artificial intelligence. She gives evidence-based educational advice on vaccines and on women's and children's health in Arabic and English, and shows the source of every fact.`
  } };
  const cardText = JSON.stringify(next, null, 2) + "\n";
  if (cardText !== (await readFile(cardFile, "utf8"))) await writeFile(cardFile, cardText);

  const title = `${app.ar} · ${who.ar}`;
  const before = await readFile(page, "utf8");
  const after = before
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
    .replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*(")/, `$1${esc(app.ar)}$2`)
    .replace(/(<meta name="application-name" content=")[^"]*(")/, `$1${esc(app.ar)}$2`);
  if (after !== before) await writeFile(page, after);
  notes.push(`The app's name is ${app.ar} / ${app.en} (config.js, appName): written into the phone card and the page's title lines.`);
}

// ---------------------------------------------------------------------------------------------------------
// 1. The app's card for phones

async function checkManifest() {
  const file = path.join(pub, "manifest.webmanifest");
  if (!(await exists(file))) {
    problems.push("public/manifest.webmanifest is missing.");
    return;
  }
  let card;
  try {
    card = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    problems.push("public/manifest.webmanifest is not valid JSON: " + error.message);
    return;
  }
  const bad = (text) => problems.push("manifest.webmanifest: " + text);
  const local = (value) => typeof value === "string" && value !== "" && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(value) && !value.includes("..");
  for (const key of ["name", "short_name", "start_url", "scope", "display", "background_color", "theme_color", "lang", "dir"]) {
    if (typeof card[key] !== "string" || card[key].trim() === "") bad(`"${key}" is missing.`);
  }
  for (const key of ["start_url", "scope"]) {
    if (typeof card[key] === "string" && !local(card[key])) bad(`"${key}" must be a path inside the app that starts with ./`);
  }
  if (card.display && !["standalone", "fullscreen", "minimal-ui"].includes(card.display)) bad(`"display" is "${card.display}"; an installed app needs standalone.`);
  for (const key of ["background_color", "theme_color"]) {
    if (typeof card[key] === "string" && !/^#[0-9a-f]{6}$/i.test(card[key])) bad(`"${key}" must be a colour such as #0B67B2.`);
  }
  if (card.dir && !["rtl", "ltr", "auto"].includes(card.dir)) bad(`"dir" must be rtl, ltr or auto.`);

  const icons = Array.isArray(card.icons) ? card.icons : [];
  if (!icons.length) bad("no icons are listed.");
  const seen = { any192: false, any512: false, maskable: false };
  for (const icon of icons) {
    if (!local(icon.src)) {
      bad(`icon "${icon.src}" must be a file inside the app.`);
      continue;
    }
    const iconFile = path.join(pub, icon.src);
    if (!(await exists(iconFile))) {
      bad(`icon ${icon.src} does not exist. Run: npm run icons`);
      continue;
    }
    const purposes = String(icon.purpose || "any").split(/\s+/);
    if (/\.png$/i.test(icon.src)) {
      const size = pngSize(await readFile(iconFile));
      if (!size) bad(`icon ${icon.src} is not a PNG picture.`);
      else if (icon.sizes !== `${size.width}x${size.height}`) bad(`icon ${icon.src} is ${size.width}x${size.height} but the card says ${icon.sizes}.`);
      if (icon.type !== "image/png") bad(`icon ${icon.src} needs "type": "image/png".`);
      if (size && purposes.includes("any") && size.width === 192) seen.any192 = true;
      if (size && purposes.includes("any") && size.width === 512) seen.any512 = true;
    }
    if (purposes.includes("maskable")) seen.maskable = true;
  }
  if (icons.length && !seen.any192) bad("an ordinary icon of 192x192 is needed.");
  if (icons.length && !seen.any512) bad("an ordinary icon of 512x512 is needed.");
  if (icons.length && !seen.maskable) bad("a maskable icon is needed, so phones can cut the icon to their own shape.");

  for (const shortcut of Array.isArray(card.shortcuts) ? card.shortcuts : []) {
    if (!shortcut.name || !local(shortcut.url)) bad(`shortcut "${shortcut.name || "?"}" needs a name and an address inside the app.`);
    for (const icon of shortcut.icons || []) {
      if (!local(icon.src) || !(await exists(path.join(pub, icon.src)))) bad(`shortcut icon ${icon.src} does not exist.`);
    }
  }
  if (!problems.length) notes.push(`The app's card is in order: ${icons.length} icons, ${(card.shortcuts || []).length} shortcuts.`);
}

// ---------------------------------------------------------------------------------------------------------
// 2. Search engines during the preview

const MARK = "preview-robots:";
const MANAGED = /(?:<meta\s+name=["']robots["'][^>]*>[ \t]*)?<!--\s*preview-robots:[^>]*-->/i;
const PLAIN = /<meta\s+name=["']robots["'][^>]*>/i;

async function previewLine() {
  const page = path.join(pub, "index.html");
  const settings = path.join(pub, "assets", "js", "config.js");
  if (!(await exists(page))) {
    notes.push("public/index.html does not exist yet: the search-engine line was skipped.");
    return;
  }
  if (!(await exists(settings))) {
    notes.push("public/assets/js/config.js does not exist yet: the search-engine line was skipped.");
    return;
  }
  const source = withoutComments(await readFile(settings, "utf8"));
  const preview = setting(source, "preview");
  const launch = setting(source, "launch");
  const today = todayInJordan();
  let hidden;
  let why;
  if (preview === true) {
    hidden = true;
    why = "preview is true";
  } else if (preview === false) {
    hidden = false;
    why = "preview is false";
  } else if (preview === "auto" && typeof launch === "string" && /^\d{4}-\d{2}-\d{2}$/.test(launch)) {
    hidden = today < launch;
    why = hidden ? `preview is "auto" and the launch date ${launch} has not come yet (today is ${today})` : `preview is "auto" and the launch date ${launch} has come`;
  } else {
    hidden = true;
    why = "the preview and launch settings could not be read, so the careful choice was made";
    notes.push('config.js: "preview" should be true, false or "auto", and "launch" a date such as "2026-12-27".');
  }

  const line = hidden
    ? `<meta name="robots" content="noindex, nofollow"><!-- ${MARK} on. This line is kept by tools/build-app.mjs; change "preview" in assets/js/config.js instead. -->`
    : `<!-- ${MARK} off. This line is kept by tools/build-app.mjs; change "preview" in assets/js/config.js instead. -->`;
  const before = await readFile(page, "utf8");
  let after;
  if (MANAGED.test(before)) after = before.replace(MANAGED, line);
  else if (PLAIN.test(before)) after = before.replace(PLAIN, line);
  else {
    const anchor = /^([ \t]*)<meta\s+charset[^>]*>[ \t]*(\r?\n)/im.exec(before) || /^([ \t]*)<head[^>]*>[ \t]*(\r?\n)/im.exec(before);
    if (!anchor) {
      notes.push("public/index.html has no <head> line to put the search-engine line under: skipped.");
      return;
    }
    const at = anchor.index + anchor[0].length;
    after = before.slice(0, at) + anchor[1] + line + anchor[2] + before.slice(at);
  }
  if (after !== before) await writeFile(page, after);
  notes.push(`Search engines are ${hidden ? "asked not to list the app" : "free to list the app"}: ${why}.${after !== before ? " The marked line of index.html was updated." : ""}`);
}

// ---------------------------------------------------------------------------------------------------------
// 3. The offline file

// What is saved on the phone the first time the app opens. Folders stand for everything inside them.
const SHELL = [
  "index.html",
  "manifest.webmanifest",
  "assets/css/",
  "assets/js/",
  "assets/data/",
  "assets/fonts/",
  "assets/vendor/three/",
  "assets/avatar/",
  "assets/voice/clips.json",
  "assets/img/icons/icon.svg",
  "assets/img/icons/icon-192.png",
];
const SAVED_KINDS = /\.(html|js|mjs|css|json|webmanifest|woff2|svg|png|jpe?g|webp|glb|gltf|bin|ktx2|wasm)$/i;
// Kept in public/ for other tools, never asked for by the app itself: not worth a place on the phone.
const NOT_USED_BY_THE_APP = ["assets/data/kb.json"];

// The files of the first screen (the frame, her greeting, her drawn figure). They are saved before anything else,
// so that the app opens at once on the next visit even if the rest was still on its way. Everything else follows
// in this order: the knowledge and the conversation part, the other screens, then her 3D form.
const FIRST_SCREEN = [
  "index.html",
  "manifest.webmanifest",
  "assets/css/app.css",
  "assets/css/avatar.css",
  "assets/js/app.js",
  "assets/js/config.js",
  "assets/js/i18n.js",
  "assets/js/core/store.js",
  "assets/js/views/talk.js",
  "assets/js/avatar/index.js",
  "assets/js/avatar/look.js",
  "assets/js/avatar/lipsync.js",
  "assets/js/avatar/math.js",
  "assets/js/avatar/flat/",
  "assets/js/avatar/characters/",
  "assets/fonts/alexandria-arabic.woff2",
  "assets/fonts/alexandria-latin.woff2",
  "assets/img/icons/icon.svg",
];
const LATER_ORDER = ["assets/js/core/", "assets/js/server-flag.js", "assets/data/", "assets/css/", "assets/js/i18n", "assets/js/views/", "assets/fonts/", "assets/voice/", "assets/img/", "assets/js/avatar/three/", "assets/vendor/three/"];
const inList = (list, rel) => list.some((entry) => (entry.endsWith("/") ? rel.startsWith(entry) : rel === entry));
const laterRank = (rel) => { const at = LATER_ORDER.findIndex((entry) => rel.startsWith(entry)); return at < 0 ? LATER_ORDER.length - 2.5 : at; };
const TOO_BIG = 6 * 1024 * 1024;

async function shellFiles(files) {
  const chosen = [];
  const left = [];
  // A folder such as assets/js/avatar-b/ holds a trial version. It is left out unless the app itself uses it.
  const trials = new Map();
  for (const file of files) {
    const match = /^assets\/js\/(avatar-[^/]+)\//.exec(file.rel);
    if (match && !trials.has(match[1])) trials.set(match[1], false);
  }
  if (trials.size) {
    for (const file of files) {
      if (!/\.(html|js|mjs)$/i.test(file.rel) || /^avatar-lab/.test(file.rel)) continue;
      const text = await readFile(file.full, "utf8");
      for (const name of trials.keys()) {
        if (!file.rel.startsWith(`assets/js/${name}/`) && text.includes(`${name}/`)) trials.set(name, true);
      }
    }
  }
  for (const file of files) {
    const wanted = SHELL.some((entry) => (entry.endsWith("/") ? file.rel.startsWith(entry) : file.rel === entry));
    if (!wanted || !SAVED_KINDS.test(file.rel) || NOT_USED_BY_THE_APP.includes(file.rel)) continue;
    const trial = /^assets\/js\/(avatar-[^/]+)\//.exec(file.rel);
    if (trial && !trials.get(trial[1])) {
      left.push(`${file.rel} (trial version, used only by a test page)`);
      continue;
    }
    if (file.size > TOO_BIG) {
      left.push(`${file.rel} (${kilobytes(file.size)}: too large to save in advance; it is saved when first used)`);
      continue;
    }
    chosen.push(file);
  }
  return { chosen, left };
}

function offlineFile(version, first, later) {
  return `/* Dr Salma: lets the app open at once on a second visit, and without a connection.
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
const VERSION = ${JSON.stringify(version)};
const FIRST = ${JSON.stringify(first)};
const LATER = ${JSON.stringify(later)};
const SCOPE = new URL("./", self.location.href);
const MEDIA = /\\.(?:mp3|m4a|aac|ogg|oga|opus|wav|flac|mp4|m4v|webm|mov)$/i;
const FRESH = /(?:\\.html|\\/assets\\/js\\/config\\.js|\\/assets\\/js\\/server-flag\\.js|\\.webmanifest)$/i;
const KEPT = /\\.(?:js|mjs|css|json|woff2?|ttf|otf|png|jpe?g|webp|gif|svg|ico|glb|gltf|bin|ktx2|wasm)$/i;
const SERVER = /^(?:api|admin)(?:\\/|$)/i;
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
`;
}

// ---------------------------------------------------------------------------------------------------------
// 3b. Share pages
//
// A shared link points at a small page in public/s/ (for example s/rumour-rm-vaccines-01.html, and -en.html for
// English). Each page has its own title, description and picture for the preview that chat and social apps draw,
// then sends the reader on to the right screen of the app with a refresh line and a plain link. No program runs
// in these pages. The text comes from the knowledge files as it stands: a rumour page carries the fact only.

function sentencesOf(text, max = 200) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const parts = clean.match(/[^.!؟?]+[.!؟?]+["»”')]*\s*|[^.!؟?]+$/g) || [clean];
  let out = "";
  for (const part of parts) {
    if (out && (out + part).length > max) break;
    out += part;
  }
  out = out.trim();
  if (out.length > max + 60) out = out.slice(0, max).replace(/\s+\S*$/, "") + "…";
  return out || clean.slice(0, max);
}

// A title: the first sentence, without its full stop. A bare verdict at the start ("True.", «صحيح.») is skipped.
const VERDICT_ONLY = /^(?:(?:this|that|it) is |it's )?(?:true|partly(?: true)?|false|correct|not true|right|wrong)[.!]?$|^(?:هذا |هذه )?(?:صحيح|صحيحة|خطأ|غير صحيح|صحيح جزئيًا|صحيح جزئيا|صحيح جزئياً)[.!]?$/i;
function skipVerdict(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const match = /^.+?[.!؟?](?=\s|$)/.exec(clean);
  if (match && match[0].length < 26 && VERDICT_ONLY.test(match[0].trim()) && clean.length > match[0].length) return clean.slice(match[0].length).trim();
  return clean;
}
const headline = (text) => sentencesOf(skipVerdict(text), 110).replace(/[.。]+$/, "");

const SHARE_WORDS = {
  ar: { open: "افتح في التطبيق", going: "ننقلك الآن إلى التطبيق. إن لم يحدث ذلك، اضغط الرابط.", fact: "الحقيقة", journey: "رحلة المطاعيم", journeyText: "مواعيد مطاعيم الطفل خطوة بخطوة، مع مصدر كل معلومة.", appText: "نصائح تعليمية عن المطاعيم وصحة المرأة والطفل، مع مصدر كل معلومة." },
  en: { open: "Open in the app", going: "Taking you to the app now. If nothing happens, follow the link.", fact: "The fact", journey: "Vaccine journey", journeyText: "A child's vaccine visits step by step, with the source of every fact.", appText: "Educational advice on vaccines and on women's and children's health, with the source of every fact." },
};

async function writeSharePages() {
  const settings = path.join(pub, "assets", "js", "config.js");
  const healthFile = path.join(pub, "assets", "data", "health.js");
  const kbFile = path.join(pub, "assets", "data", "kb.js");
  const videosFile = path.join(pub, "assets", "data", "videos.js");
  if (!(await exists(settings)) || !(await exists(kbFile))) {
    notes.push("Share pages skipped: config.js or the knowledge file is not there yet.");
    return;
  }
  const load = async (file) => ((await exists(file)) ? import(pathToFileURL(file).href + "?t=" + Date.now()) : {});
  let config, kb, health, films;
  try {
    ({ config } = await load(settings));
    ({ kb } = await load(kbFile));
    ({ health } = await load(healthFile));
    ({ videos: films } = await load(videosFile));
  } catch (error) {
    problems.push("Share pages: a data file could not be read: " + error.message);
    return;
  }
  health = health || {};
  const who = (config.salma && config.salma.name) || { ar: "د. سلمى", en: "Dr Salma" };
  const site = typeof config.siteUrl === "string" && /^https:\/\//i.test(config.siteUrl.trim()) ? config.siteUrl.trim().replace(/\/+$/, "") : "";
  const esc = (text) => String(text == null ? "" : text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const pick = (value, lang) => (value && typeof value === "object" ? value[lang] || value.en || value.ar || "" : String(value || ""));
  const safeId = (id) => String(id || "").replace(/[^A-Za-z0-9_-]/g, "");
  const localFile = (value) => typeof value === "string" && value && !/^([a-z][a-z0-9+.-]*:|\/)/i.test(value) && !value.includes("..");

  const items = [];
  for (const item of (films && films.items) || []) {
    if (!item || !item.id || item.reviewed === false) continue;
    const poster = item.source && localFile(item.source.poster) ? item.source.poster : "";
    items.push({ kind: "video", id: item.id, route: "video-" + item.id, image: poster, title: (lang) => pick(item.title, lang), text: (lang) => sentencesOf(pick(item.summary, lang)) });
  }
  const cards = new Map(((kb && kb.cards) || []).map((card) => [card.id, card]));
  for (const item of health.rumours || []) {
    if (!item || !item.id || !item.fact) continue;
    items.push({ kind: "rumour", id: item.id, route: "rumour-" + item.id, title: (lang) => SHARE_WORDS[lang].fact + ": " + headline(pick(item.fact, lang)), text: (lang) => sentencesOf(pick(item.fact, lang)) });
  }
  for (const item of (kb && kb.mythfact) || []) {
    const card = cards.get(item.cardId);
    if (!item || !item.id || !card) continue;
    items.push({ kind: "rumour", id: item.id, route: "rumour-" + item.id, title: (lang) => SHARE_WORDS[lang].fact + ": " + headline(card[lang] || card.en), text: (lang) => sentencesOf(card[lang] || card.en) });
  }
  for (const topic of health.topics || []) {
    if (!topic || !topic.id) continue;
    items.push({ kind: "topic", id: topic.id, route: "topic-" + topic.id, title: (lang) => pick(topic.title, lang), text: (lang) => sentencesOf(pick(topic.summary, lang)) });
  }
  for (const card of cards.values()) {
    if (!card.id || !card.en || !card.ar) continue;
    items.push({ kind: "card", id: card.id, route: "card-" + card.id, title: (lang) => pick(card.chip, lang) || pick(who, lang), text: (lang) => sentencesOf(card[lang]) });
  }
  items.push({ kind: "journey", id: "", route: "journey", title: (lang) => SHARE_WORDS[lang].journey, text: (lang) => SHARE_WORDS[lang].journeyText });
  items.push({ kind: "app", id: "", route: "talk", title: (lang) => pick(who, lang), text: (lang) => SHARE_WORDS[lang].appText });

  // Two sets: s/ opens the page inside the merged app, s/solo/ opens her own app (?solo=1), so that a link shared
  // from her own app comes back to it.
  let total = 0, changed = 0, removed = 0;
  for (const solo of [false, true]) {
    const folder = solo ? path.join(pub, "s", "solo") : path.join(pub, "s");
    const up = solo ? "../../" : "../";
    const sub = solo ? "s/solo/" : "s/";
    const owner = solo && config.appName ? config.appName : who;
    await mkdir(folder, { recursive: true });
    const written = new Set();
    for (const item of items) {
      for (const lang of ["ar", "en"]) {
        const base = item.kind === "journey" || item.kind === "app" ? item.kind : item.kind + "-" + safeId(item.id);
        const name = base + (lang === "en" ? "-en" : "") + ".html";
        if (written.has(name)) continue;
        const words = SHARE_WORDS[lang];
        const title = item.kind === "app" ? pick(owner, lang) : item.title(lang) + " · " + pick(who, lang);
        const text = item.text(lang);
        const query = [lang === "en" ? "lang=en" : "", solo ? "solo=1" : ""].filter(Boolean).join("&");
        const target = up + "index.html" + (query ? "?" + query : "") + "#" + item.route;
        const picture = item.image || "assets/img/share.png";
        const pictureUrl = site ? site + "/" + picture : up + picture;
        const page = [
          "<!DOCTYPE html>",
          `<html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">`,
          "<head>",
          '<meta charset="utf-8">',
          '<meta name="viewport" content="width=device-width, initial-scale=1">',
          `<title>${esc(title)}</title>`,
          `<meta name="description" content="${esc(text)}">`,
          '<meta name="robots" content="noindex, follow">',
          '<meta property="og:type" content="website">',
          `<meta property="og:site_name" content="${esc(pick(owner, lang))}">`,
          `<meta property="og:title" content="${esc(title)}">`,
          `<meta property="og:description" content="${esc(text)}">`,
          `<meta property="og:image" content="${esc(pictureUrl)}">`,
          `<meta property="og:locale" content="${lang === "ar" ? "ar_JO" : "en_GB"}">`,
          site ? `<meta property="og:url" content="${esc(site + "/" + sub + name)}">` : "",
          `<meta name="twitter:card" content="${item.image ? "summary" : "summary_large_image"}">`,
          `<meta http-equiv="refresh" content="0; url=${esc(target)}">`,
          '<style>body{margin:0;padding:24px;font-family:system-ui,sans-serif;background:#FFFDF9;color:#16264F;line-height:1.7}a{color:#0B67B2;font-weight:700}</style>',
          "</head>",
          "<body>",
          `<h1>${esc(item.title(lang))}</h1>`,
          `<p>${esc(text)}</p>`,
          `<p>${esc(words.going)}</p>`,
          `<p><a href="${esc(target)}">${esc(words.open)}</a></p>`,
          "</body>",
          "</html>",
          "",
        ].filter((line) => line !== "").join("\n");
        written.add(name);
        const file = path.join(folder, name);
        if ((await readFile(file, "utf8").catch(() => "")) !== page) {
          await writeFile(file, page);
          changed += 1;
        }
      }
    }
    for (const entry of await readdir(folder).catch(() => [])) {
      if (entry.endsWith(".html") && !written.has(entry)) {
        await unlink(path.join(folder, entry));
        removed += 1;
      }
    }
    total += written.size;
  }
  notes.push(`Share pages in public/s/ and public/s/solo/: ${total} (${changed} written, ${removed} removed). Links ${site ? "use " + site : "use the page's own address, as siteUrl in config.js is empty"}.`);
}

async function writeOfflineFile() {
  const files = (await walk(pub)).filter((file) => file.rel !== "sw.js");
  const hash = createHash("sha256");
  for (const file of files) {
    hash.update(`${file.rel}\n${file.size}\n`);
    hash.update(createHash("sha256").update(await readFile(file.full)).digest());
  }
  const version = "drsalma-" + hash.digest("hex").slice(0, 12);
  const { chosen, left } = await shellFiles(files);
  const first = chosen.filter((file) => inList(FIRST_SCREEN, file.rel)).map((file) => file.rel);
  const later = chosen.filter((file) => !inList(FIRST_SCREEN, file.rel)).map((file) => file.rel)
    .sort((a, b) => laterRank(a) - laterRank(b) || (a < b ? -1 : a > b ? 1 : 0));
  const text = offlineFile(version, first, later);
  const target = path.join(pub, "sw.js");
  const before = await readFile(target, "utf8").catch(() => "");
  if (before !== text) await writeFile(target, text);
  const bytes = chosen.reduce((sum, file) => sum + file.size, 0);
  const firstBytes = chosen.filter((file) => first.includes(file.rel)).reduce((sum, file) => sum + file.size, 0);
  notes.push(`public/sw.js ${before === text ? "is already up to date" : "was written"}: saved copy ${version}, ${chosen.length} files (${kilobytes(bytes)}) saved in advance; the ${first.length} files of the first screen (${kilobytes(firstBytes)}) are saved first.`);
  for (const entry of FIRST_SCREEN) if (!chosen.some((file) => (entry.endsWith("/") ? file.rel.startsWith(entry) : file.rel === entry))) notes.push(`A file of the first screen is missing from public/: ${entry}`);
  if (!chosen.some((file) => file.rel === "index.html")) notes.push("public/index.html does not exist yet: the offline file will be complete once the page is there. Run the build again then.");
  for (const item of left) notes.push("Not saved in advance: " + item);
  return new Set(chosen.map((file) => file.rel));
}

// ---------------------------------------------------------------------------------------------------------
// 4. The program files of the first screen
//
// The first screen is what assets/js/app.js brings in by itself (not what it fetches later, on demand) plus her
// figure, which the conversation screen brings in as soon as it is drawn. A file that one of these needs but that
// index.html does not announce is fetched late, one round trip after the others, and holds her figure back.

async function firstScreenPrograms() {
  const seen = new Set();
  const todo = ["assets/js/app.js", "assets/js/avatar/index.js"];
  while (todo.length) {
    const rel = todo.pop();
    if (seen.has(rel)) continue;
    const source = await readFile(path.join(pub, rel), "utf8").catch(() => null);
    if (source === null) continue;
    seen.add(rel);
    const code = withoutComments(source);
    for (const match of code.matchAll(/(?:^|[;\n])\s*(?:import|export)\s+(?:[^"'()]*?\sfrom\s*)?["']([^"']+)["']/g)) {
      if (!match[1].startsWith(".")) continue;
      todo.push(toPosix(path.posix.normalize(path.posix.join(path.posix.dirname(rel), match[1]))));
    }
  }
  return [...seen].sort();
}

// Her greeting on the first screen is a copy kept with the page's own strings (the conversation part, where her
// words live, arrives later). The copy must be the same sentence, word for word.
async function checkGreeting() {
  const link = (rel) => "file://" + toPosix(path.join(pub, rel)).replace(/^([A-Za-z]:)/, "/$1");
  let persona = null;
  let words = null;
  try {
    persona = await import(link("assets/js/core/persona.js"));
    words = await import(link("assets/js/i18n.js"));
  } catch (error) {
    notes.push("The greeting of the first screen was not compared with the conversation part: one of the two files could not be read.");
    return;
  }
  if (typeof persona.greeting !== "function" || typeof words.translate !== "function") return;
  const differ = [];
  for (const lang of ["ar", "en"]) for (const about of ["", "pregnant"]) for (const review of ["pending", "reviewed"]) {
    const key = "talk.hello" + (about === "pregnant" ? "Her" : "") + (review === "reviewed" ? "Reviewed" : "");
    if (words.translate(lang, key) !== persona.greeting(lang, about, review)) differ.push(`${key} (${lang})`);
  }
  if (differ.length) problems.push(`Her greeting on the first screen differs from the conversation part (assets/js/core/persona.js). Copy the sentence into public/assets/js/i18n.js for: ${differ.join(", ")}`);
  else notes.push("Her greeting on the first screen is word for word the greeting of the conversation part.");
}

async function checkFirstScreen() {
  const html = await readFile(path.join(pub, "index.html"), "utf8").catch(() => null);
  if (html === null) return;
  const announced = new Set([...html.matchAll(/<link\s+rel="modulepreload"\s+href="([^"]+)"/g)].map((match) => match[1]));
  const needed = await firstScreenPrograms();
  const missing = needed.filter((rel) => !announced.has(rel));
  const unsaved = needed.filter((rel) => !inList(FIRST_SCREEN, rel));
  const extra = [...announced].filter((rel) => !needed.includes(rel));
  if (missing.length) problems.push(`public/index.html does not announce these program files of the first screen (add a "modulepreload" line for each): ${missing.join(", ")}`);
  if (unsaved.length) problems.push(`These program files of the first screen are not in the list saved first (FIRST_SCREEN in tools/build-app.mjs): ${unsaved.join(", ")}`);
  if (extra.length) notes.push(`public/index.html announces program files that the first screen does not need: ${extra.join(", ")}`);
  if (!missing.length && !unsaved.length) notes.push(`The first screen needs ${needed.length} program files; public/index.html announces every one of them.`);
}

// ---------------------------------------------------------------------------------------------------------
// 5. The report

async function report(savedSet) {
  const files = await walk(pub);
  const wide = Math.max(4, ...files.filter((file) => !file.rel.startsWith("s/")).map((file) => file.rel.length));
  console.log(`${"File".padEnd(wide)}  ${"Size".padStart(10)}  Offline`);
  console.log(`${"-".repeat(wide)}  ${"-".repeat(10)}  -------`);
  let total = 0;
  let shared = 0;
  let sharedBytes = 0;
  for (const file of files) {
    total += file.size;
    if (file.rel.startsWith("s/")) { shared += 1; sharedBytes += file.size; continue; }
    console.log(`${file.rel.padEnd(wide)}  ${kilobytes(file.size).padStart(10)}  ${savedSet.has(file.rel) ? "saved" : ""}`);
  }
  if (shared) console.log(`${`s/ (${shared} share pages)`.padEnd(wide)}  ${kilobytes(sharedBytes).padStart(10)}`);
  console.log(`${"-".repeat(wide)}  ${"-".repeat(10)}  -------`);
  console.log(`${`Total: ${files.length} files`.padEnd(wide)}  ${kilobytes(total).padStart(10)}`);
}

await writeAppName();
await checkManifest();
await previewLine();
await writeSharePages();
const savedSet = await writeOfflineFile();
await checkFirstScreen();
await checkGreeting();
await report(savedSet);
console.log("");
for (const note of notes) console.log("- " + note);
if (problems.length) {
  console.log("");
  console.log(`${problems.length} thing${problems.length === 1 ? "" : "s"} to fix:`);
  for (const problem of problems) console.log("  x " + problem);
  process.exitCode = 1;
} else {
  console.log("- The build finished without problems.");
}
