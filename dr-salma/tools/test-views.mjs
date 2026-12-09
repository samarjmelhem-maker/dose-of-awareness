// Checks the library, topic, rumours, journey, visit, sources and about screens in a real browser.
// What it does: mounts each screen on a bare page with a small toolbox built here (the same seam the app's frame
//   offers) and with the test-only sample topics of tools/fixtures/health-fixture.js. It tries both languages,
//   looks for errors and for sideways scrolling at 320, 360, 390 and 412 px, plays the rumour game, opens the folds
//   of a topic, filters the sources, measures colour contrast, and saves pictures in shots/views/.
//   A last pass opens the same screens inside the real app.
// What it costs: nothing. It runs on this computer only and contacts no other address.
// Use: node tools/test-views.mjs      (add --only=myths to run the checks of one screen)

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startServer } from "./serve.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch (error) {
  try {
    ({ chromium } = createRequire(import.meta.url)("playwright"));
  } catch (again) {
    console.error("The browser is not installed. Run: npm install --no-save playwright   then: npx playwright install chromium");
    process.exit(2);
  }
}

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const pub = path.join(root, "public");
const shots = path.join(root, "shots", "views");
const fixtureFile = path.join(here, "fixtures", "health-fixture.js");
const only = (process.argv.find((arg) => arg.startsWith("--only=")) || "").slice(7);

const VIEWS = ["learn", "topic", "myths", "journey", "visit", "sources", "about", "videos"];
// files of the screens that are not screens themselves, but whose words are checked too
const VIEW_PARTS = ["parts"];
const WIDTHS = [320, 360, 390, 412];
const LANGS = ["ar", "en"];
const TOPIC = "sample-first-visit";

let passed = 0;
const failures = [];
function check(name, ok, detail) {
  if (ok) { passed++; return; }
  failures.push(name + (detail ? "  [" + detail + "]" : ""));
  console.log("  FAIL " + name + (detail ? "  [" + detail + "]" : ""));
}
const want = (view) => !only || only === view;
// One screen's checks. A step that cannot run is reported as a failure and the other screens are still checked.
const open = new Set();
async function part(view, run) {
  if (view && !want(view)) return;
  try {
    await run();
  } catch (error) {
    check((view || "in the app") + ": the checks ran to the end", false, String(error && error.message).split("\n")[0]);
  }
  for (const context of Array.from(open)) { open.delete(context); await context.close().catch(() => {}); }
}

/* ───────────── the bare page and its toolbox (test only; served from memory, never written under public/) ───────────── */

const HARNESS_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Screens under test</title>
<link rel="stylesheet" href="assets/css/app.css">
<link rel="stylesheet" href="assets/css/views.css">
</head>
<body>
<main id="main"><div id="view-other" class="view view--page"></div></main>
<script type="module" src="__views-harness.js"></script>
</body>
</html>`;

const HARNESS_JS = `
import { kb } from "./assets/data/kb.js";
import { health as fixture } from "./__health-fixture.js";
import { config as shipped } from "./assets/js/config.js";
import { store } from "./assets/js/core/store.js";
import { translate, loadViewStrings, formatDate } from "./assets/js/i18n.js";

const params = new URLSearchParams(location.search);
// health=real: the published library with its rumour sets; health=empty: no topics; otherwise the sample library,
// which has no rumour sets (the rumours screen then works from the older statements only).
const health = params.get("health") === "real" ? (await import("./assets/data/health.js")).health : params.get("health") === "empty" ? { groups: fixture.groups, topics: [], sources: {} } : fixture;
const config = JSON.parse(JSON.stringify(shipped));
if (params.get("health-review")) config.review = { health: params.get("health-review") };
// settings a check may turn on: a paid route, the live conversation, a finished review of the vaccine answers
if (params.get("ai")) config.ai = Object.assign({}, config.ai, { mode: params.get("ai") });
if (params.get("live") === "on") config.live = Object.assign({}, config.live, { on: true });
if (params.get("vaccines-review")) config.review = Object.assign({}, config.review, { vaccines: params.get("vaccines-review") });
const signed = {};
let films = null;
let lang = "ar";
const calls = [];
const listeners = new Set();
const convo = {
  state: { lang, country: "", turns: [], visit: { questions: [], steps: [] } },
  on(event, fn) { if (event !== "state") return () => {}; listeners.add(fn); return () => listeners.delete(fn); }
};
const L = (pair) => (pair && typeof pair === "object" ? (pair[lang] || pair.ar || pair.en || "") : (pair || ""));

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const key of Object.keys(attrs || {})) {
    const value = attrs[key];
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value === true) node.setAttribute(key, "");
    else node.setAttribute(key, String(value));
  }
  const add = (list) => { for (const child of list) { if (child == null || child === false) continue; if (Array.isArray(child)) add(child); else node.appendChild(child instanceof Node ? child : document.createTextNode(String(child))); } };
  add(children);
  return node;
}
function findSource(id) {
  const raw = (kb.sources && kb.sources[id]) || (health.sources && health.sources[id]);
  if (!raw) return null;
  return { id, title: raw.title || id, url: raw.url || "", who: L(raw.authority) || raw.publisher || raw.site || "", jurisdiction: raw.jurisdiction || "OTHER", kind: raw.kind || "" };
}
function sourceChips(ids) {
  const row = el("div", { class: "srcs" });
  const seen = new Set();
  for (const id of ids || []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const item = findSource(id);
    if (!item) continue;
    const code = ["JO", "GLOBAL", "US", "UK"].includes(item.jurisdiction) ? item.jurisdiction : "OTHER";
    row.appendChild(el("button", { class: "src", type: "button", dataset: { j: item.jurisdiction, id }, onClick: () => calls.push(["openSources", [id]]) },
      el("span", { class: "src__where", text: translate(lang, "src.j." + code) }),
      el("span", { class: "src__who", text: item.who || item.title })));
  }
  if (!row.children.length) row.hidden = true;
  return row;
}

// The seam, and nothing more. "full=1" adds the extras the app's frame also offers.
const ctx = {
  kb, health, config, convo, store,
  lang: () => lang,
  t: (key, vars) => translate(lang, key, vars),
  L,
  go: (hash) => { calls.push(["go", hash]); },
  el,
  ask: (x, opts) => { calls.push(["ask", x, opts || null]); return Promise.resolve(null); },
  explain: (passage) => { calls.push(["explain", passage]); return Promise.resolve(null); },
  sourceChips,
  openSources: (ids) => { calls.push(["openSources", ids]); },
  avatarGesture: (name) => { calls.push(["gesture", name]); },
  announce: (text) => { calls.push(["announce", text]); },
  // a plain drawn mark, as the app's frame gives one for every name
  icon: (name) => { const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "icon"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("viewBox", "0 0 24 24"); svg.dataset.icon = name; const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("cx", "12"); c.setAttribute("cy", "12"); c.setAttribute("r", "8"); svg.appendChild(c); return svg; },
  // sharing: the frame opens the system sheet or its own; here every request is only written down
  share: (payload) => { calls.push(["share", JSON.parse(JSON.stringify(payload))]); return Promise.resolve("sheet"); },
  shareApp: () => { calls.push(["share", { kind: "app" }]); return Promise.resolve("sheet"); },
  // the merged app's links: only with links=1 (her room inside the merged app)
  appLinks: () => (params.get("links") === "1" ? { home: "../../index.html", doctors: "../../doctors.html", omar: "../../omar.html" } : null),
  openVideo: (id) => { calls.push(["go", "video-" + id]); },
  get videos() { return films; },
  loadVideos: () => {
    if (params.get("videos") === "fail") return Promise.reject(new Error("offline"));
    if (params.get("videos") === "none") { films = { items: [], hosts: [], embeddable: [] }; return Promise.resolve(films); }
    return import("./assets/data/videos.js").then((mod) => {
      const items = mod.videos.items.map((item) => Object.assign({}, item));
      if (params.get("videos") === "link") items.push({ id: "v-test-link", title: { ar: "فيلم تجريبي على موقع خارجي", en: "Sample film on an outside site" }, summary: { ar: "فيلم تجريبي للفحص فقط.", en: "A sample film for the checks only." }, by: "doctor", speaker: { name: { ar: "", en: "" }, role: { ar: "", en: "" } }, lang: "both", minutes: 1.5, source: { kind: "link", url: "https://www.youtube.com/watch?v=abcdefghijk", poster: "" }, shelf: "pregnancy", topics: [], cards: [], reviewed: true });
      films = { items, hosts: mod.videos.hosts || [], embeddable: mod.videos.embeddable || [] };
      return films;
    });
  }
};
if (params.get("videos-embed") === "1") config.videos = Object.assign({}, config.videos, { embed: true });
if (params.get("submit")) config.videos = Object.assign({}, config.videos, { submitUrl: params.get("submit") });
if (params.get("social") === "1") config.doctors = { salma: { social: { instagram: "https://www.instagram.com/example", facebook: "", youtube: "https://www.youtube.com/@example", tiktok: "", x: "", whatsapp: "" } } };
// Her own app (Mamadose) unless the check opens her inside the merged app with merged=1.
ctx.env = { alone: params.get("merged") !== "1" };
if (params.get("full") === "1") {
  Object.assign(ctx.env, { canShare: true, canPrint: true });
  ctx.toast = (text) => { calls.push(["toast", text]); };
  ctx.confirmClear = () => { calls.push(["confirmClear"]); };
  ctx.formatDate = (iso) => formatDate(iso, lang);
  ctx.findSource = (id) => findSource(id) || (id === "H-CDC-HEARHER" ? { id, title: "Urgent Maternal Warning Signs", url: "https://www.cdc.gov/hearher/maternal-warning-signs/index.html", who: "CDC Hear Her campaign", jurisdiction: "US", kind: "other-country-guidance" } : null);
  ctx.hasServer = () => params.get("server") === "1";
  ctx.env.inFrame = params.get("framed") === "1";
  // the specialists' sign-off, as the app's frame offers it
  ctx.isSignedOff = (id) => !!(signed[id] && signed[id].status === "approved");
  ctx.awaitingReview = (kind, id) => !(config.review && config.review[kind === "health" ? "health" : "vaccines"] === "reviewed") && !ctx.isSignedOff(id);
  ctx.clearedCount = () => window.__cleared || 0;
}
window.__signed = signed;

const rootEl = document.getElementById("view-other");
let current = null;
function applyLang(next) {
  lang = next;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}
window.__calls = calls;
window.__kb = kb;
window.__health = health;
window.__config = config;
window.__setState = (patch) => { convo.state = Object.assign({}, convo.state, patch); for (const fn of Array.from(listeners)) fn(convo.state); };
window.__mount = async (name, nextLang, hash) => {
  applyLang(nextLang || "ar");
  if (hash) location.hash = hash;
  await loadViewStrings();
  if (current && current.unmount) current.unmount();
  rootEl.replaceChildren();
  rootEl.dataset.view = name;
  const mod = await import("./assets/js/views/" + name + ".js");
  current = mod.mount(rootEl, ctx) || {};
  await document.fonts.ready;
  return Object.keys(current);
};
window.__lang = (next) => { applyLang(next); if (current && current.onLang) current.onLang(next); };
window.__unmount = () => { if (current && current.unmount) current.unmount(); current = null; rootEl.replaceChildren(); return listeners.size; };
window.__ready = true;
`;

/* ───────────── measurements run inside the page ───────────── */

const overflow = () => {
  const w = document.documentElement.clientWidth;
  const bad = [];
  if (document.documentElement.scrollWidth > w + 1) bad.push("page is " + document.documentElement.scrollWidth + " wide");
  const host = document.getElementById("view-other") || document.body;
  for (const node of host.querySelectorAll("*")) {
    if (node.closest(".sr-only") || node.closest("[hidden]")) continue;
    // inside a row that slides sideways on its own (the filter chips), the row itself is what must fit
    let inner = false;
    for (let up = node.parentElement; up && up !== host; up = up.parentElement) { const ox = getComputedStyle(up).overflowX; if (ox === "auto" || ox === "scroll") { inner = true; break; } }
    if (inner) continue;
    const r = node.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.right > w + 1.5 || r.left < -1.5) bad.push((node.className && node.className.baseVal !== undefined ? node.className.baseVal : node.className || node.tagName) + " " + Math.round(r.left) + ".." + Math.round(r.right));
  }
  return bad.slice(0, 4);
};

const smallTargets = () => {
  const bad = [];
  const host = document.getElementById("view-other");
  for (const node of host.querySelectorAll(".btn, .chip, .ftab, .hit, .fold__btn, .qa__q, .stop__btn, .jruler__age, .mbtn, .sgroup__btn, .vseg button, .vcheck__item, .topiclink, .vsearch__input")) {
    if (node.closest("[hidden]")) continue;
    const r = node.getBoundingClientRect();
    if (!r.width) continue;
    if (r.height < 43.5) bad.push(node.className + " " + Math.round(r.height));
  }
  return bad.slice(0, 4);
};

const rawKeys = () => {
  const host = document.getElementById("view-other");
  const text = host.innerText + " " + Array.from(host.querySelectorAll("[aria-label],[placeholder],[data-tab]")).map((n) => [n.getAttribute("aria-label"), n.getAttribute("placeholder"), n.dataset.tab].join(" ")).join(" ");
  return (text.match(/\b(?:learn|topic|myths|journey|visit|sources|about|videos|share|src|nav|emergency)\.[a-zA-Z0-9]+(?:\.[a-zA-Z0-9-]+)*/g) || []).filter((hit) => !/\.(org|com|gov|int|jo|net|html|uk)\b/.test(hit)).slice(0, 4);
};

// Lowest contrast between a text and the colour behind it. Returns { ratio, where }.
const contrast = () => {
  const parse = (value) => { const m = /rgba?\(([^)]+)\)/.exec(value); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const behind = (node) => {
    const layers = [];
    for (let n = node; n && n.nodeType === 1; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    let colour = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) colour = over(layers[i], colour);
    return colour;
  };
  let worst = { ratio: 99, where: "" };
  const host = document.getElementById("view-other");
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const textNode = walker.currentNode;
    if (!textNode.nodeValue.trim()) continue;
    const node = textNode.parentElement;
    if (!node || node.closest("[hidden]") || node.closest(".sr-only")) continue;
    const style = getComputedStyle(node);
    if (style.visibility === "hidden" || style.display === "none" || +style.opacity < 0.6) continue;
    if (node.closest("[disabled]")) continue;
    const r = node.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const fg = parse(style.color);
    if (!fg) continue;
    const bg = behind(node);
    const seen = over(fg, bg);
    const a = lum(seen), b = lum(bg);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && +style.fontWeight >= 700);
    const scaled = large ? ratio * 1.5 : ratio;   // large text needs 3:1, so it is put on the same scale as 4.5:1
    if (scaled < worst.ratio) worst = { ratio: Math.round(scaled * 100) / 100, where: (node.className || node.tagName) + ": " + textNode.nodeValue.trim().slice(0, 30) };
  }
  return worst;
};

/* ───────────── run ───────────── */

fs.mkdirSync(shots, { recursive: true });
for (const file of fs.readdirSync(shots)) if (file.endsWith(".png")) fs.unlinkSync(path.join(shots, file));

const fixture = (await import(pathToFileURL(fixtureFile).href)).health;
const { stringsViews } = await import(pathToFileURL(path.join(pub, "assets", "js", "i18n-views.js")).href);
const { strings } = await import(pathToFileURL(path.join(pub, "assets", "js", "i18n.js")).href);
const { kb } = await import(pathToFileURL(path.join(pub, "assets", "data", "kb.js")).href);
const { checkTopic } = await import(pathToFileURL(path.join(here, "test-health.mjs")).href);

// 1. Words: every label used by the screens exists in both languages.
{
  const used = new Set();
  const families = new Set();
  for (const view of VIEWS.concat(VIEW_PARTS)) {
    const source = fs.readFileSync(path.join(pub, "assets", "js", "views", view + ".js"), "utf8");
    for (const m of source.matchAll(/\bt\(\s*"([a-zA-Z0-9.-]+)"\s*[,)]/g)) used.add(m[1]);
    for (const m of source.matchAll(/"((?:learn|topic|myths|journey|visit|sources|about|videos)\.[a-zA-Z0-9.]+)"/g)) { if (m[1].endsWith(".")) families.add(m[1]); else used.add(m[1]); }
  }
  const has = (lang, key) => (stringsViews[lang] && key in stringsViews[lang]) || (strings[lang] && key in strings[lang]);
  const missing = [];
  for (const key of used) for (const lang of LANGS) if (!has(lang, key)) missing.push(lang + ":" + key);
  check("every label used by the screens exists in Arabic and English", missing.length === 0, missing.slice(0, 8).join(" "));
  const arKeys = Object.keys(stringsViews.ar), enKeys = Object.keys(stringsViews.en);
  check("the two languages hold the same labels", arKeys.length === enKeys.length && arKeys.every((key) => key in stringsViews.en), arKeys.filter((k) => !(k in stringsViews.en)).concat(enKeys.filter((k) => !(k in stringsViews.ar))).slice(0, 6).join(" "));
  check("Arabic labels are written in Arabic", arKeys.every((key) => /[؀-ۿ]/.test(stringsViews.ar[key]) || /^\{[a-z]+\}$/.test(stringsViews.ar[key])), arKeys.filter((key) => !/[؀-ۿ]/.test(stringsViews.ar[key])).join(" "));
  check("English labels hold no Arabic letters", enKeys.every((key) => !/[؀-ۿ]/.test(stringsViews.en[key])));
  check("Arabic labels use Western digits and «مطعوم»", arKeys.every((key) => !/[٠-٩]/.test(stringsViews.ar[key]) && !/لقاح/.test(stringsViews.ar[key])));
  for (const family of families) {
    const some = arKeys.some((key) => key.startsWith(family));
    check("label family " + family + "* is defined", some);
  }
  for (const id of ["winter", "pregnancy", "children", "cancer", "after", "access"]) check("module tab label " + id, has("ar", "learn.m." + id) && has("en", "learn.m." + id));
  for (const visit of kb.schedule.visits) check("short age label " + visit.id, has("ar", "journey.age." + visit.id) && has("en", "journey.age." + visit.id));
}

// 2. The sample topics follow the rules of real topics.
for (const topic of fixture.topics) {
  const problems = checkTopic(topic, topic.id);
  check("sample topic " + topic.id + " follows the topic rules", problems.length === 0, problems.slice(0, 3).join("; "));
  check("sample topic " + topic.id + " is marked as a sample", /^sample-/.test(topic.id) && /Sample/.test(topic.title.en) && /تجريبي/.test(topic.title.ar));
}
check("the sample library is not under public/", !fixtureFile.startsWith(pub + path.sep) && !fs.existsSync(path.join(pub, "assets", "data", "health-fixture.js")));

const server = await startServer({ port: 0 });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
const base = server.url;
const lowest = { ratio: 99, where: "" };

async function newPage(width, height, query) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, permissions: ["clipboard-read", "clipboard-write"] });
  open.add(context);
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const errors = [];
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  page.on("pageerror", (error) => errors.push("uncaught: " + error.message));
  await page.route("**/__views-harness.html*", (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: HARNESS_HTML }));
  await page.route("**/__views-harness.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: HARNESS_JS }));
  await page.route("**/__health-fixture.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(fixtureFile, "utf8") }));
  await page.goto(base + "__views-harness.html" + (query || ""));
  await page.waitForFunction(() => window.__ready === true);
  return { page, context, errors };
}
async function mount(page, view, lang) {
  return page.evaluate(([name, l, hash]) => window.__mount(name, l, hash), [view, lang, view === "topic" ? "#topic-" + TOPIC : "#" + view]);
}
async function shot(page, name) {
  await page.screenshot({ path: path.join(shots, name + ".png"), fullPage: true });
}
async function widths(page, label) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 780 });
    await page.waitForTimeout(40);
    const bad = await page.evaluate(overflow);
    check(label + ": no sideways scroll at " + width + " px", bad.length === 0, bad.join(" | "));
  }
  await page.setViewportSize({ width: 390, height: 844 });
}
async function quality(page, label) {
  const keys = await page.evaluate(rawKeys);
  check(label + ": no label is missing its words", keys.length === 0, keys.join(" "));
  const small = await page.evaluate(smallTargets);
  check(label + ": touch targets are at least 44 px high", small.length === 0, small.join(" | "));
  const worst = await page.evaluate(contrast);
  check(label + ": text contrast is at least 4.5:1", worst.ratio >= 4.5, worst.ratio + " at " + worst.where);
  if (worst.ratio < lowest.ratio) { lowest.ratio = worst.ratio; lowest.where = label + " " + worst.where; }
  const twice = await page.evaluate(() => Array.from(document.querySelectorAll(".srcs[data-all]")).filter((row) => {
    const names = Array.from(row.querySelectorAll(".src")).map((n) => n.textContent);
    return new Set(names).size !== names.length;
  }).length);
  check(label + ": no row of source chips repeats an authority", twice === 0, String(twice));
}
const calls = (page, kind) => page.evaluate((k) => window.__calls.filter((c) => c[0] === k).map((c) => c.slice(1)), kind);
const clearCalls = (page) => page.evaluate(() => { window.__calls.length = 0; });

/* ───── library ───── */
await part("learn", async () => {
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "?date=2026-12-09");
    const label = "library (" + lang + ")";
    await mount(page, "learn", lang);
    check(label + ": mounts with a title", (await page.locator("#view-other h1").count()) === 1);
    check(label + ": five index tabs with the sample topics", (await page.locator(".ftab").count()) === 5);
    check(label + ": six vaccine modules", (await page.locator(".module").count()) === 6);
    const chips = await page.locator(".module .qchip").count();
    check(label + ": each module starts with a few questions", chips > 6 && chips <= 24, String(chips));
    const tip = await page.evaluate((l) => { const node = document.querySelector(".tip"); const card = window.__kb.cards.find((c) => c.id === node.dataset.card); return { ok: !!card && node.querySelector(".tip__q").textContent === card.chip[l] && node.querySelector(".tip__a").textContent === card[l], routine: card && card.urgency === "routine", srcs: node.querySelectorAll(".src").length, id: card && card.id }; }, lang);
    check(label + ": the tip of the day is a reviewed answer, word for word, with sources", tip.ok && tip.routine && tip.srcs > 0, JSON.stringify(tip));
    await quality(page, label);
    await shot(page, "learn-" + lang + "-390");
    await widths(page, label);

    // every question of a module
    const before = await page.locator('.module[data-module="winter"] .qchip').count();
    await page.locator('.module[data-module="winter"] .module__more').click();
    const after = await page.locator('.module[data-module="winter"] .qchip').count();
    const winter = kb.cards.filter((card) => card.module === "winter").length;
    check(label + ": 'all questions' shows the whole module", before === 4 && after === winter, before + " then " + after);
    const total = await page.evaluate(() => { for (const b of document.querySelectorAll('.module__more[aria-expanded="false"]')) b.click(); return document.querySelectorAll(".module .qchip").length; });
    check(label + ": all 60 questions can be reached", total === kb.cards.length, String(total));
    await widths(page, label + ", all questions open");

    await clearCalls(page);
    await page.locator('.module[data-module="winter"] .qchip').first().click();
    const asked = await calls(page, "ask");
    check(label + ": a question button asks Dr Salma with its answer id", asked.length === 1 && asked[0][0] && /^[RA]\d\d$/.test(asked[0][0].cardId || ""), JSON.stringify(asked));

    // tabs
    for (const group of ["pregnancy", "medicines", "gyn", "diseases"]) {
      await page.locator('.ftab[data-group="' + group + '"]').click();
      const n = await page.locator(".fpanel .topiclink").count();
      const expected = fixture.topics.filter((topic) => topic.group === group).length;
      check(label + ": tab " + group + " lists its topics", n === expected && (await page.locator('.ftab[data-group="' + group + '"]').getAttribute("aria-selected")) === "true", n + " of " + expected);
    }
    check(label + ": a topic shows the awaiting-review label", (await page.locator(".fpanel .topiclink .pill--pending").count()) > 0);
    check(label + ": a topic links to its page", (await page.locator(".fpanel .topiclink").first().getAttribute("href")).startsWith("#topic-sample-"));
    await shot(page, "learn-" + lang + "-390-topics");
    await page.locator('.ftab[data-group="diseases"]').focus();
    await page.keyboard.press("Home");
    check(label + ": the tabs work from the keyboard", (await page.locator('.ftab[data-group="vaccines"]').getAttribute("aria-selected")) === "true");

    // search
    const word = lang === "ar" ? "الإنفلونزا والحمل" : "flu shot in pregnancy";
    await page.locator("#learn-q").fill(word);
    await page.waitForFunction(() => document.querySelectorAll(".hits .hit").length > 0);
    await page.waitForTimeout(250);
    const hits = await page.evaluate(() => Array.from(document.querySelectorAll(".hits .hit")).map((n) => n.dataset.card || n.dataset.topic));
    check(label + ": search finds vaccine answers", hits.length >= 2 && hits.some((id) => /^[RA]\d\d$/.test(id)), hits.join(","));
    check(label + ": search finds the pregnancy flu answer", hits.includes("R07"), hits.join(","));
    check(label + ": the browsing part hides while results show", await page.locator(".learn__browse").isHidden());
    await shot(page, "learn-" + lang + "-390-search");
    await widths(page, label + ", search results");
    await clearCalls(page);
    await page.locator(".hits .hit[data-card]").first().click();
    check(label + ": a result asks Dr Salma", (await calls(page, "ask")).length === 1);
    await page.locator("#learn-q").fill(fixture.topics[0].keywords[lang][0]);
    await page.waitForTimeout(250);
    const topicHits = await page.evaluate(() => Array.from(document.querySelectorAll(".hits .hit[data-topic]")).map((n) => n.getAttribute("href")));
    check(label + ": search finds a health topic", topicHits.includes("#topic-" + fixture.topics[0].id), topicHits.join(","));
    await page.locator("#learn-q").fill("qqqqzzzz");
    await page.waitForTimeout(150);
    check(label + ": an empty search says so and offers to ask", (await page.locator(".hits .hit").count()) === 0 && (await page.locator('[data-act="ask-typed"]').count()) === 1);
    await clearCalls(page);
    await page.locator('[data-act="ask-typed"]').click();
    const typed = await calls(page, "ask");
    check(label + ": the typed question goes to Dr Salma as text", typed.length === 1 && typed[0][0] === "qqqqzzzz", JSON.stringify(typed));
    await page.locator(".vsearch__clear").click();
    check(label + ": clearing the search brings the library back", await page.locator(".learn__browse").isVisible());

    // language change in place
    await page.evaluate((l) => window.__lang(l), lang === "ar" ? "en" : "ar");
    const other = await page.locator("#view-other h1").textContent();
    check(label + ": changes language in place", other === (lang === "ar" ? stringsViews.en["learn.title"] : stringsViews.ar["learn.title"]), other);
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  // other days, and a library with no health topics
  {
    const a = await newPage(390, 844, "?date=2026-12-09&health=empty");
    await mount(a.page, "learn", "ar");
    const first = await a.page.locator(".tip").getAttribute("data-card");
    check("library with no health topics: only the vaccines tab", (await a.page.locator(".ftab").count()) === 1);
    check("library with no health topics: no errors", a.errors.length === 0, a.errors.join(" | "));
    await a.context.close();
    const b = await newPage(390, 844, "?date=2026-12-10");
    await mount(b.page, "learn", "ar");
    const second = await b.page.locator(".tip").getAttribute("data-card");
    check("the tip changes with the date", !!first && !!second && first !== second, first + " " + second);
    await shot(b.page, "learn-ar-390-nextday");
    await b.page.setViewportSize({ width: 1280, height: 800 });
    await shot(b.page, "learn-ar-1280");
    await b.page.setViewportSize({ width: 320, height: 780 });
    await shot(b.page, "learn-ar-320");
    await b.context.close();
  }
});

/* ───── a topic ───── */
await part("topic", async () => {
  const topic = fixture.topics.find((item) => item.id === TOPIC);
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "");
    const label = "topic (" + lang + ")";
    await mount(page, "topic", lang);
    check(label + ": shows the title and the summary word for word", (await page.locator(".topic__title").textContent()) === topic.title[lang] && (await page.locator(".topic__summary").textContent()) === topic.summary[lang]);
    check(label + ": carries the awaiting-review stamp", (await page.locator('.stamp--pending[data-stamp="pending"]').textContent()) === stringsViews[lang]["topic.pending"]);
    const cautionKeys = await page.evaluate(() => Array.from(document.querySelectorAll(".caution")).map((n) => n.dataset.key + ":" + n.querySelectorAll(".point").length + ":" + (n.getBoundingClientRect().height > 0)));
    check(label + ": the caution sections are always open, urgent first", cautionKeys.join(",") === "urgent:2:true,doctor:3:true", cautionKeys.join(","));
    const folds = await page.locator(".fold").count();
    check(label + ": the other sections are folds", folds === topic.sections.filter((s) => !["urgent", "doctor"].includes(s.key)).length, String(folds));
    check(label + ": the first fold starts open", (await page.locator(".fold__btn").first().getAttribute("aria-expanded")) === "true" && await page.locator(".fold__panel").first().isVisible());
    await quality(page, label);
    await shot(page, "topic-" + lang + "-390");
    // open every fold
    const count = await page.locator(".fold__btn").count();
    for (let i = 0; i < count; i++) {
      const button = page.locator(".fold__btn").nth(i);
      if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
      check(label + ": fold " + (i + 1) + " opens", (await page.locator(".fold__btn").nth(i).getAttribute("aria-expanded")) === "true" && await page.locator(".fold__panel").nth(i).isVisible());
    }
    const points = await page.evaluate(() => Array.from(document.querySelectorAll(".point")).map((n) => ({ text: n.querySelector(".point__text").textContent, srcs: n.querySelectorAll(".src").length })));
    const all = topic.sections.flatMap((s) => s.points);
    check(label + ": every point is shown word for word", points.length === all.length && all.every((p) => points.some((q) => q.text === p[lang])), points.length + " of " + all.length);
    check(label + ": every point carries a source chip", points.every((p) => p.srcs >= 1));
    await page.locator(".fold__btn").first().click();
    check(label + ": a fold closes again", (await page.locator(".fold__btn").first().getAttribute("aria-expanded")) === "false" && await page.locator(".fold__panel").first().isHidden());
    await page.locator(".fold__btn").first().click();
    await quality(page, label + ", folds open");
    await shot(page, "topic-" + lang + "-390-open");
    await widths(page, label + ", folds open");

    await clearCalls(page);
    await page.locator('[data-act="ask-topic"]').click();
    await page.locator('[data-act="ask-section"]').first().click();
    const asked = await calls(page, "ask");
    check(label + ": 'Ask Dr Salma about this' passes the topic", asked.length === 2 && asked[0][0].topicId === TOPIC && !asked[0][0].sectionKey, JSON.stringify(asked[0]));
    check(label + ": a section passes its key", asked[1] && asked[1][0].topicId === TOPIC && asked[1][0].sectionKey === "what", JSON.stringify(asked[1]));

    // teach-back: built from the topic's own points only
    const lines = await page.evaluate(() => Array.from(document.querySelectorAll(".check__quote")).map((n) => n.textContent));
    check(label + ": the check uses two or three of the topic's own points", lines.length >= 2 && lines.length <= 3 && lines.every((line) => all.some((p) => p[lang] === line)), JSON.stringify(lines));
    const cautionTexts = topic.sections.filter((s) => ["urgent", "doctor"].includes(s.key)).flatMap((s) => s.points.map((p) => p[lang]));
    for (let i = 0; i < lines.length; i++) {
      const truth = cautionTexts.includes(lines[i]);
      const say = i === 1 ? !truth : truth;      // the second line is answered wrongly on purpose
      await page.locator('.check__item[data-n="' + i + '"] [data-say="' + (say ? "yes" : "no") + '"]').click();
      const right = await page.locator('.check__item[data-n="' + i + '"] .check__result').getAttribute("data-right");
      check(label + ": check line " + (i + 1) + " is marked " + (say === truth ? "right" : "wrong"), right === String(say === truth), right);
    }
    check(label + ": the check shows the source of each line", (await page.locator(".check__item .src").count()) >= lines.length);
    await shot(page, "topic-" + lang + "-390-check");
    await widths(page, label + ", check answered");
    const listed = await page.evaluate(() => { const row = document.querySelector(".topic__sources .srcs"); return { all: row.dataset.all.split(" "), chips: row.querySelectorAll(".src").length }; });
    check(label + ": lists the topic's sources", listed.all.slice().sort().join() === topic.sources.map((x) => x.id || x).sort().join() && listed.chips >= 1 && listed.chips <= topic.sources.length, JSON.stringify(listed));
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  {
    const a = await newPage(390, 844, "?health-review=reviewed");
    await mount(a.page, "topic", "ar");
    check("topic, library reviewed: no stamp", (await a.page.locator(".stamp--pending").count()) === 0 && (await a.page.locator(".topic__title").count()) === 1);
    await a.page.evaluate(() => window.__mount("topic", "ar", "#topic-not-there"));
    check("topic that does not exist: says so and links back", (await a.page.locator(".vempty a[href='#learn']").count()) === 1);
    await a.page.evaluate(() => window.__mount("topic", "en", "#topic-sample-winter-cough"));
    await shot(a.page, "topic-en-390-other");
    await a.page.setViewportSize({ width: 320, height: 780 });
    await a.page.evaluate(() => window.__mount("topic", "ar", "#topic-sample-asking-the-pharmacist"));
    await shot(a.page, "topic-ar-320");
    const bad = await a.page.evaluate(overflow);
    check("topic with a long group name at 320 px: no sideways scroll", bad.length === 0, bad.join(" | "));
    check("topic variants: no errors", a.errors.length === 0, a.errors.join(" | "));
    await a.context.close();
  }
});

/* ───── rumour or fact ───── */
await part("myths", async () => {
  // A. With no rumour sets in the library (the sample library): the game works from the 16 older statements.
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "");
    const label = "rumours (" + lang + ")";
    await mount(page, "myths", lang);
    check(label + ": mounts with a statement and two buttons", (await page.locator(".mcard__statement").count()) === 1 && (await page.locator(".mbtn").count()) === 2);
    check(label + ": play and browse are offered", (await page.locator('.rmode [data-mode="play"][aria-pressed="true"]').count()) === 1 && (await page.locator('.rmode [data-mode="browse"]').count()) === 1);
    check(label + ": with no rumour sets there is no group filter", (await page.locator(".rfilter").count()) === 0);
    await quality(page, label);
    await shot(page, "myths-" + lang + "-390");
    await widths(page, label);
    const rounds = await page.evaluate(() => document.querySelectorAll(".mbar__dots i").length);
    check(label + ": a round has 8 statements", rounds === 8, String(rounds));
    let right = 0;
    for (let step = 0; step < rounds; step++) {
      const id = await page.locator(".mcard").getAttribute("data-id");
      const item = kb.mythfact.find((entry) => entry.id === id);
      const card = item && kb.cards.find((entry) => entry.id === item.cardId);
      check(label + ": statement " + id + " is one of the older statements", !!item && !!card, id);
      if (!item || !card) break;
      check(label + ": statement " + id + " is shown word for word", (await page.locator(".mcard__statement").textContent()) === item.statement[lang]);
      const wrongOnPurpose = step === 2;
      const say = wrongOnPurpose ? (item.verdict === "fact" ? "rumour" : "fact") : item.verdict;
      if (!wrongOnPurpose) right++;
      await clearCalls(page);
      await page.locator('.mbtn[data-say="' + say + '"]').click();
      const seen = await page.evaluate(() => {
        const box = document.querySelector(".mresult");
        const rc = box && box.querySelector(".rcard");
        const kids = rc ? Array.from(rc.children).map((n) => n.className.split(" ")[0]) : [];
        return {
          stamp: document.querySelector(".mcard__stamp") && document.querySelector(".mcard__stamp").dataset.stamp,
          stampClass: document.querySelector(".mcard__stamp") && document.querySelector(".mcard__stamp").className,
          right: box && box.dataset.right,
          fact: rc && rc.querySelector(".rcard__fact") ? rc.querySelector(".rcard__fact").textContent : "",
          said: rc && rc.querySelector(".rcard__statement") ? rc.querySelector(".rcard__statement").textContent : "",
          order: kids,
          srcs: Array.from(document.querySelectorAll(".mresult .src")).map((n) => n.dataset.id),
          buttons: document.querySelectorAll(".mbtn").length,
          mood: document.querySelector(".mface") && document.querySelector(".mface").dataset.mood
        };
      });
      check(label + ": " + id + " gets the " + item.verdict + " stamp", seen.stamp === item.verdict && String(seen.stampClass).includes("stamp--" + item.verdict), JSON.stringify(seen.stamp));
      check(label + ": " + id + " is marked " + (wrongOnPurpose ? "wrong" : "right"), seen.right === String(!wrongOnPurpose));
      check(label + ": " + id + " shows the fact first, from the reviewed answer, word for word", seen.fact === card[lang] && seen.order.indexOf("rcard__fact") >= 0 && seen.order.indexOf("rcard__fact") < seen.order.indexOf("rcard__said"), seen.order.join(","));
      check(label + ": " + id + " shows what is said after the fact", seen.said === item.statement[lang]);
      check(label + ": " + id + " shows the answer's sources", seen.srcs.length > 0 && seen.srcs.every((sid) => card.sources.includes(sid)), seen.srcs.join(","));
      check(label + ": " + id + " cannot be answered twice", seen.buttons === 0);
      const gesture = await calls(page, "gesture");
      // her face on the result always shows it; her small window does too, unless it would cover the correction (phones)
      const look = item.verdict === "fact" ? "nod" : "shake";
      check(label + ": Dr Salma " + (item.verdict === "fact" ? "nods" : "shakes her head") + " at " + id, seen.mood === look && (gesture.length === 0 || (gesture.length === 1 && gesture[0][0] === look)), JSON.stringify(gesture) + " " + seen.mood);
      if (step === 0) {
        await page.waitForTimeout(400);
        await quality(page, label + ", answered");
        await shot(page, "myths-" + lang + "-390-answered");
        await widths(page, label + ", answered");
        await clearCalls(page);
        await page.locator('.mresult [data-act="explain"]').click();
        const told = await calls(page, "ask");
        check(label + ": 'let Dr Salma explain' asks her for the reviewed answer", told.length === 1 && told[0][0] && told[0][0].cardId === card.id, JSON.stringify(told));
        await clearCalls(page);
        await page.locator('.mresult [data-act="share-rumour"]').click();
        const shared = await calls(page, "share");
        check(label + ": sharing a correction sends the fact with the rumour", shared.length === 1 && shared[0][0].kind === "rumour" && shared[0][0].id === id && shared[0][0].rumour.fact === card[lang] && shared[0][0].rumour.statement === item.statement[lang], JSON.stringify(shared).slice(0, 160));
        // the round survives leaving the screen and coming back
        await page.evaluate(() => window.__unmount());
        await mount(page, "myths", lang);
        check(label + ": the round is still there after leaving and coming back", (await page.locator(".mresult").getAttribute("data-id")) === id && (await page.locator(".mresult").count()) === 1);
      }
      if (step === 2) { await page.waitForTimeout(400); await shot(page, "myths-" + lang + "-390-wrong"); }
      await page.locator('[data-act="next"]').click();
    }
    const end = await page.evaluate(() => ({ num: document.querySelector(".mend__num") && document.querySelector(".mend__num").textContent, stored: JSON.parse(localStorage.getItem("drsalma.myths") || "null") }));
    check(label + ": the round ends with the score", end.num === String(right), JSON.stringify(end));
    check(label + ": the score is kept on the device", !!end.stored && end.stored.best === right && end.stored.total === rounds && end.stored.rounds === 1, JSON.stringify(end.stored));
    await quality(page, label + ", score");
    await shot(page, "myths-" + lang + "-390-score");
    await widths(page, label + ", score");
    const firstRound = await page.evaluate(() => JSON.parse(localStorage.getItem("drsalma.mythsSeen") || "[]"));
    await page.locator('[data-act="again"]').click();
    const again = await page.locator(".mcard").getAttribute("data-id");
    check(label + ": another round starts with a statement not yet seen", !!again && !firstRound.includes(again), again);

    // browse, with the older statements only
    await page.locator('.rmode [data-mode="browse"]').click();
    const listed = await page.locator(".rlist__item").count();
    check(label + ", browse: every older statement is listed", listed === kb.mythfact.length, String(listed));
    check(label + ", browse: each card shows the fact before the rumour", await page.evaluate(() => Array.from(document.querySelectorAll(".rlist__item .rcard")).every((rc) => { const k = Array.from(rc.children).map((n) => n.className.split(" ")[0]); return k.indexOf("rcard__fact") >= 0 && k.indexOf("rcard__fact") < k.indexOf("rcard__said"); })));
    await quality(page, label + ", browse");
    await widths(page, label + ", browse");
    await shot(page, "myths-" + lang + "-390-browse");
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  {
    const a = await newPage(320, 780, "");
    await mount(a.page, "myths", "ar");
    await a.page.locator(".mbtn").first().click();
    await a.page.waitForTimeout(400);
    await shot(a.page, "myths-ar-320-answered");
    await a.context.close();
  }

  // B. With the published rumour sets: groups, browse, search and one correction on its own page.
  const real = (await import(pathToFileURL(path.join(pub, "assets", "data", "health.js")).href)).health;
  const sets = (real.rumours || []).filter((item) => item && item.id && item.fact);
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "?health=real&full=1");
    const label = "rumours with the sets (" + lang + ")";
    await mount(page, "myths", lang);
    if (!sets.length) { check(label + ": the library has rumour sets", true, "none yet"); await context.close(); continue; }
    const groups = new Set(sets.map((item) => item.group));
    check(label + ": a group filter lists every group", (await page.locator(".rfilter [data-group]").count()) === groups.size + 1, String(await page.locator(".rfilter [data-group]").count()));
    const g = [...groups][0];
    await page.locator('.rfilter [data-group="' + g + '"]').click();
    const id = await page.locator(".mcard").getAttribute("data-id");
    const item = sets.find((entry) => entry.id === id) || kb.mythfact.find((entry) => entry.id === id);
    check(label + ": the game keeps to the chosen group", !!item && (item.group || "vaccines") === g, id + " " + g);
    check(label + ": the game leaves out the partly true sentences", !sets.some((entry) => entry.id === id && entry.verdict === "partly"));
    await page.locator('.mbtn[data-say="rumour"]').click();
    const shown = await page.evaluate(() => ({ fact: (document.querySelector(".mresult .rcard__fact") || {}).textContent || "", pill: !!document.querySelector(".mresult .pill--pending") }));
    if (item && item.fact && item.fact[lang]) check(label + ": the fact is shown word for word", shown.fact === item.fact[lang]);
    if (item && item.pending) check(label + ": a correction awaiting review says so", shown.pill);
    const btns = await page.evaluate(() => Array.from(document.querySelectorAll(".mresult__btns .btn")).map((b) => { const r = b.getBoundingClientRect(); return { top: Math.round(r.top), lines: Math.round(r.height / parseFloat(getComputedStyle(b).lineHeight || "24")) }; }));
    check(label + ": the result's buttons stack at 390 px, none wraps inside its pill", btns.length < 2 || (new Set(btns.map((b) => b.top)).size === btns.length && btns.every((b) => b.lines <= 2)), JSON.stringify(btns));
    await page.waitForTimeout(700); // the page glides to the result
    check(label + ": the result comes up near the top of the screen", await page.evaluate(() => { const r = document.querySelector(".mresult"); return !!r && r.getBoundingClientRect().top < 160; }), String(await page.evaluate(() => Math.round(document.querySelector(".mresult").getBoundingClientRect().top))));
    await quality(page, label + ", answered");
    await widths(page, label + ", answered");
    await shot(page, "rumours-" + lang + "-390-set-answered");

    await page.locator('.rmode [data-mode="browse"]').click();
    await page.locator('.rfilter [data-group="all"]').click();
    check(label + ", browse: one section per group, each with a few corrections", (await page.locator(".rgroup").count()) === groups.size && (await page.locator(".rgroup__all").count()) >= 1);
    check(label + ", browse: the rumour sentence is not struck through", await page.evaluate(() => Array.from(document.querySelectorAll(".rcard__statement")).every((n) => !getComputedStyle(n).textDecorationLine.includes("line-through"))));
    await page.setViewportSize({ width: 320, height: 780 });
    await page.waitForTimeout(40);
    const narrow = await page.evaluate(() => { const row = document.querySelector(".rfilter"); const field = document.querySelector("#rumours-q"); const c = document.createElement("canvas").getContext("2d"); c.font = getComputedStyle(field).font; return { rows: new Set(Array.from(row.querySelectorAll(".chip")).map((b) => Math.round(b.getBoundingClientRect().top))).size, ph: c.measureText(field.placeholder).width, room: field.clientWidth - parseFloat(getComputedStyle(field).paddingLeft) - parseFloat(getComputedStyle(field).paddingRight) }; });
    check(label + ", browse at 320 px: the group chips keep to one line and the search hint fits", narrow.rows === 1 && narrow.ph <= narrow.room + 1, JSON.stringify(narrow));
    await page.setViewportSize({ width: 390, height: 844 });
    // a fact that opens with a bare verdict ("True.") shows its next sentence in the short form
    const bare = sets.find((entry) => /^(true|this is true|partly)\.\s/i.test((entry.fact && entry.fact.en) || ""));
    if (bare) {
      await page.fill("#rumours-q", "");
      await page.evaluate(([l, h]) => window.__mount("myths", l, h), [lang, "#myths"]);
      await page.locator('.rmode [data-mode="browse"]').click().catch(() => null);
      await page.locator('.rfilter [data-group="' + bare.group + '"]').click();
      const short = await page.evaluate((id) => { const n = document.querySelector('.rlist__item .rcard[data-id="' + id + '"] .rcard__fact'); return n ? n.textContent : ""; }, bare.id);
      check(label + ", browse: a fact opening with a bare verdict (" + bare.id + ") shows a real sentence", short.length > 25, short);
      await page.locator('.rfilter [data-group="all"]').click();
    }
    await quality(page, label + ", browse");
    await widths(page, label + ", browse");
    await shot(page, "rumours-" + lang + "-390-browse");
    const target = sets.find((entry) => entry.verdict === "rumour" && entry.statement && entry.statement[lang]);
    const word = target.statement[lang].split(/\s+/).filter((w) => w.length > 4).slice(0, 2).join(" ");
    await page.fill("#rumours-q", word);
    await page.waitForTimeout(100);
    const found = await page.evaluate(() => Array.from(document.querySelectorAll(".rlist__item .rcard")).map((n) => n.dataset.id));
    check(label + ", search: finds a correction by its words", found.includes(target.id), word + " -> " + found.slice(0, 3).join(","));
    await page.fill("#rumours-q", "zzzzqqq");
    await page.waitForTimeout(100);
    check(label + ", search: nothing found gives a calm message and a way back", (await page.locator('.rbrowse [data-act="reset"]').count()) === 1);
    await page.locator('.rbrowse [data-act="reset"]').click();

    // one correction on its own page
    await page.evaluate(([l, h]) => window.__mount("myths", l, h), [lang, "#rumour-" + target.id]);
    const one = await page.evaluate(() => {
      const rc = document.querySelector(".rone .rcard");
      return rc ? { id: rc.dataset.id, order: Array.from(rc.children).map((n) => n.className.split(" ")[0]), fact: rc.querySelector(".rcard__fact").textContent, why: !!rc.querySelector(".rcard__why"), pill: !!rc.querySelector(".pill--pending") } : null;
    });
    const o = one ? one.order : [];
    check(label + ", #rumour-" + target.id + ": opens that correction", !!one && one.id === target.id && one.fact === target.fact[lang]);
    check(label + ", #rumour-" + target.id + ": fact, then the rumour, then why, then the fact again", o.indexOf("rcard__fact") < o.indexOf("rcard__said") && (!target.why || (o.indexOf("rcard__said") < o.indexOf("rcard__why") && (o.indexOf("rcard__again") < 0 || o.indexOf("rcard__why") < o.indexOf("rcard__again")))), o.join(","));
    if (target.pending) check(label + ", #rumour-" + target.id + ": the awaiting-review pill is shown", one && one.pill);
    await quality(page, label + ", one correction");
    await widths(page, label + ", one correction");
    await shot(page, "rumour-" + lang + "-390-one");
    await clearCalls(page);
    await page.locator('.rone [data-act="explain"]').first().click();
    const asked = await calls(page, "ask");
    check(label + ", #rumour-" + target.id + ": 'let Dr Salma explain' asks for this correction", asked.length === 1 && asked[0][0].rumourId === target.id, JSON.stringify(asked).slice(0, 120));
    await page.evaluate(([l, h]) => window.__mount("myths", l, h), [lang, "#rumour-no-such-id"]);
    check(label + ": an unknown correction gives a calm page with a way back", (await page.locator(".vempty-page, .vempty").count()) >= 1 && (await page.locator('a[href="#myths"]').count()) >= 1);
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
});

/* ───── the words that are shared ───── */
await part("share text", async () => {
  const share = await import(pathToFileURL(path.join(pub, "assets", "js", "share.js")).href);
  check("share text: a common publisher is named in Arabic in an Arabic message", share.sourceLabel("World Health Organization", "ar") === "منظمة الصحة العالمية" && share.sourceLabel("American Academy of Pediatrics (HealthyChildren.org)", "ar") === "الأكاديمية الأمريكية لطب الأطفال");
  check("share text: other publishers keep their name, without journal details, set apart from the Arabic", share.sourceLabel("BMJ Global Health (peer-reviewed; authors)", "ar") === "\u2068BMJ Global Health\u2069" && share.sourceLabel("World Health Organization", "en") === "World Health Organization");
  check("share text: a publisher named inside another one's record is not mistaken for it", !/منظمة/.test(share.sourceLabel("BMJ Global Health (authors from the World Health Organization)", "ar")));
  const words = { "share.factLead": "The fact:", "share.rumourLine": "Said: {s}", "share.rumourLinePartly": "Partly: {s}", "share.factTrue": "True: {s}" };
  const kit = { t: (key, vars) => String(words[key] || key).replace(/\{(\w+)\}/g, (_, k) => (vars || {})[k] || "") };
  const text = share.rumourText({ verdict: "rumour", statement: "A claim.", fact: "The real fact." }, kit);
  check("share text: a correction leads with its fact", text.indexOf("The real fact.") >= 0 && text.indexOf("The real fact.") < text.indexOf("A claim."), text);
});

/* ───── journey ───── */
await part("journey", async () => {
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "");
    const label = "journey (" + lang + ")";
    await mount(page, "journey", lang);
    const visits = kb.schedule.visits;
    check(label + ": eight childhood visits on the chart", (await page.locator(".stops .stop").count()) === visits.length && (await page.locator(".jruler__age").count()) === visits.length && (await page.locator(".jchart__dot").count()) === visits.length);
    const caution = await page.evaluate(() => { const n = document.querySelector('[data-note="dated"]'); return { text: Array.from(n.querySelectorAll("p")).map((p) => p.textContent), srcs: n.querySelectorAll(".src").length, draft: !!n.querySelector(".draft") }; });
    check(label + ": the dated-schedule caution is shown word for word with its sources", caution.text.includes(kb.schedule.caution[lang]) && caution.srcs > 0);
    check(label + ": the first-translation label " + (lang === "ar" ? "is shown" : "is not shown in English"), caution.draft === (lang === "ar"));
    check(label + ": says that no age is kept", (await page.locator(".jchart .label").textContent()) === stringsViews[lang]["journey.notKept"]);
    await quality(page, label);
    await shot(page, "journey-" + lang + "-390");
    await widths(page, label);

    await clearCalls(page);
    await page.locator('.jruler__age[data-age="m4"]').click();
    await page.waitForTimeout(500);
    const m4 = visits.find((v) => v.id === "m4");
    const seen = await page.evaluate(() => ({
      on: Array.from(document.querySelectorAll('.stop[data-on="true"]')).map((n) => n.dataset.id),
      pressed: Array.from(document.querySelectorAll('.jruler__age[aria-pressed="true"]')).map((n) => n.dataset.age),
      dot: Array.from(document.querySelectorAll('.jchart__dot[data-on="true"]')).map((n) => n.dataset.id),
      text: document.querySelector('.stop[data-on="true"] .stop__text') && document.querySelector('.stop[data-on="true"] .stop__text').textContent,
      srcs: (() => { const row = document.querySelector('.stop[data-on="true"] .stop__panel > .srcs'); return row && row.querySelector(".src") ? row.dataset.all.split(" ") : null; })(),
      draft: !!document.querySelector('.stop[data-on="true"] .draft'),
      inView: (() => { const r = document.querySelector('.stop[data-on="true"]').getBoundingClientRect(); return r.top >= 0 && r.top < window.innerHeight; })()
    }));
    check(label + ": tapping an age marks its visit and only that one", seen.on.join() === "m4" && seen.pressed.join() === "m4" && seen.dot.join() === "m4", JSON.stringify(seen.on));
    check(label + ": the visit text is word for word", seen.text === m4.text[lang]);
    check(label + ": the visit shows its sources", Array.isArray(seen.srcs) && seen.srcs.join() === m4.sources.join(), JSON.stringify(seen.srcs));
    check(label + ": the visit is brought into view", seen.inView);
    check(label + ": the Arabic visit text carries the first-translation label", seen.draft === (lang === "ar"));
    check(label + ": the change is announced", (await calls(page, "announce")).length === 1);
    await quality(page, label + ", visit open");
    await shot(page, "journey-" + lang + "-390-visit");
    await widths(page, label + ", visit open");
    await clearCalls(page);
    await page.locator('.stop[data-on="true"] [data-act="explain"]').click();
    const told = await calls(page, "explain");
    check(label + ": 'Dr Salma explains this visit' hands over the reviewed text and sources", told.length === 1 && told[0][0].text === m4.text[lang] && told[0][0].sources.join() === m4.sources.join() && told[0][0].title === m4.age[lang]);
    await page.locator('.stop[data-on="true"] .stop__chips .chip').first().click();
    const asked = await calls(page, "ask");
    check(label + ": a question at the stop asks Dr Salma", asked.length === 1 && asked[0][0].cardId === m4.cardIds[0], JSON.stringify(asked));
    await page.locator('.stop[data-id="m9"] .stop__btn').click();
    check(label + ": opening another visit closes the first", (await page.evaluate(() => Array.from(document.querySelectorAll('.stop[data-on="true"]')).map((n) => n.dataset.id).join())) === "m9");
    await page.locator('.stop[data-id="m9"] .stop__btn').click();
    check(label + ": a visit closes on a second tap", (await page.locator('.stop[data-on="true"]').count()) === 0);

    // what each vaccine protects against
    check(label + ": lists the eleven vaccines", (await page.locator(".vaccines .qa").count()) === kb.schedule.vaccines.length);
    await page.locator('.vaccines .qa[data-vaccine="rota"] .qa__q').click();
    const rota = kb.schedule.vaccines.find((v) => v.id === "rota");
    check(label + ": a vaccine opens with its text word for word", (await page.locator('.vaccines .qa[data-vaccine="rota"] .qa__a p').textContent()) === rota.text[lang]);

    // another country
    await page.evaluate(() => window.__setState({ country: "OTHER" }));
    check(label + ": says the schedule is Jordan's when care is elsewhere", (await page.locator('[data-note="other-country"]').count()) === 1);

    // a woman's life stages
    await page.locator('.vseg [data-track="life"]').click();
    const stages = kb.schedule.lifeStages;
    check(label + ": five life stages", (await page.locator(".stops--life .stop").count()) === stages.length);
    await shot(page, "journey-" + lang + "-390-life");
    await page.locator('.stop[data-id="pregnancy"] .stop__btn').click();
    const stage = stages.find((s) => s.id === "pregnancy");
    check(label + ": a stage lists its questions", (await page.locator('.stop[data-id="pregnancy"] .qa').count()) === stage.cardIds.length);
    await page.locator('.stop[data-id="pregnancy"] .qa').first().locator(".qa__q").click();
    const firstCard = kb.cards.find((card) => card.id === stage.cardIds[0]);
    const qa = await page.evaluate(() => { const n = document.querySelector('.stop[data-id="pregnancy"] .qa[data-open="true"]'); return { q: n.querySelector(".qa__q").textContent, a: n.querySelector(".qa__a p").textContent, srcs: n.querySelectorAll(".src").length }; });
    check(label + ": a question opens the reviewed answer word for word with sources", qa.q === firstCard.chip[lang] && qa.a === firstCard[lang] && qa.srcs > 0);
    await quality(page, label + ", life stage open");
    await shot(page, "journey-" + lang + "-390-stage");
    await widths(page, label + ", life stage open");
    check(label + ": remembers the chosen journey, not an age", (await page.evaluate(() => [localStorage.getItem("drsalma.journeyTrack"), Object.keys(localStorage).filter((k) => /age|birth|chosen/i.test(k)).length].join())) === '"life",0');
    check(label + ": stops listening when it leaves", (await page.evaluate(() => window.__unmount())) === 0);
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  {
    const a = await newPage(320, 780, "");
    await mount(a.page, "journey", "ar");
    await a.page.locator('.jruler__age[data-age="m18"]').click();
    await a.page.waitForTimeout(500);
    await a.page.evaluate(() => window.scrollTo(0, 0));
    await shot(a.page, "journey-ar-320-visit");
    await a.page.setViewportSize({ width: 1280, height: 800 });
    await shot(a.page, "journey-ar-1280");
    await a.context.close();
  }
});

/* ───── the next-visit page ───── */
await part("visit", async () => {
  const items = kb.visit.groups.flatMap((group) => group.items);
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "");
    const label = "visit (" + lang + ")";
    await mount(page, "visit", lang);
    check(label + ": starts with an invitation to talk", (await page.locator(".visit__start a[href='#talk']").count()) === 1 && (await page.locator(".vnotes").count()) === 0);
    const shown = await page.evaluate(() => Array.from(document.querySelectorAll(".vcheck__item span")).map((n) => n.textContent));
    check(label + ": the checklist is word for word", shown.length === items.length && items.every((item, i) => shown[i] === item[lang]), shown.length + " of " + items.length);
    check(label + ": each checklist group shows its sources", (await page.evaluate(() => Array.from(document.querySelectorAll(".vcheck__group")).every((n) => n.querySelectorAll(".src").length > 0))));
    const folded = await page.evaluate(() => { const more = document.querySelector(".vcheck .srcs__more"); if (!more) return null; window.__calls.length = 0; const row = more.closest(".srcs"); row.querySelector(".src").click(); more.click(); return { all: row.dataset.all.split(" "), text: more.textContent, calls: window.__calls.filter((c) => c[0] === "openSources").map((c) => c[1].join(" ")) }; });
    check(label + ": where references share an authority, any chip opens the full list", !folded || (folded.calls.length === 2 && folded.calls.every((c) => c === folded.all.join(" ")) && folded.text.includes(String(folded.all.length))), JSON.stringify(folded));
    check(label + ": the Arabic checklist carries the first-translation label", ((await page.locator(".vcheck > .pill--pending").count()) === 1) === (lang === "ar"));
    check(label + ": no share or print button where the browser offers none", (await page.locator('[data-act="share"]').count()) === 0);
    await quality(page, label + ", empty");
    await shot(page, "visit-" + lang + "-390-empty");

    const q1 = lang === "ar" ? "هل مطعوم الإنفلونزا آمن في الحمل؟" : "Is the flu vaccine safe in pregnancy?";
    const q2 = lang === "ar" ? "متى موعد الجرعة القادمة لطفلي وما الذي أحضره معي إلى المركز الصحي؟" : "When is my child's next dose and what should I bring to the health centre?";
    const s1 = lang === "ar" ? "اسألي في عيادة الحوامل عن موعد المطعوم." : "Ask at the antenatal clinic when the vaccine is offered.";
    await page.evaluate((v) => window.__setState({ visit: v }), { questions: [q1, q2], steps: [s1] });
    const lists = await page.evaluate(() => ({ q: Array.from(document.querySelectorAll('[data-list="questions"] li')).map((n) => n.textContent), s: Array.from(document.querySelectorAll('[data-list="steps"] li')).map((n) => n.textContent) }));
    check(label + ": the questions and steps of the conversation appear", lists.q.join("|") === [q1, q2].join("|") && lists.s.join("|") === s1, JSON.stringify(lists));
    await page.locator("#vc-" + items[0].id).check();
    await page.locator("#vc-" + items[3].id).check();
    check(label + ": ticks are kept on the device", (await page.evaluate(() => localStorage.getItem("drsalma.visitChecks"))) === JSON.stringify([items[0].id, items[3].id]));
    await quality(page, label);
    await shot(page, "visit-" + lang + "-390");
    await widths(page, label);

    await clearCalls(page);
    await page.locator('[data-act="copy"]').click();
    await page.waitForTimeout(200);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const appName = await page.evaluate((l) => window.__config.appName[l], lang);
    check(label + ": 'copy this page' puts the questions, steps and checklist on the clipboard", copied.includes(q1) && copied.includes(s1) && copied.includes("✓ " + items[0][lang]) && copied.includes("- " + items[1][lang]) && copied.startsWith(stringsViews[lang]["visit.copyTitle"].replace("{app}", appName)), copied.slice(0, 80));
    {
      // Inside the merged app her shared text does not name her own app.
      const m = await newPage(390, 844, "?merged=1");
      await mount(m.page, "visit", lang);
      await m.page.evaluate((v) => window.__setState({ visit: v }), { questions: [q1], steps: [] });
      await m.page.locator('[data-act="copy"]').click();
      await m.page.waitForTimeout(200);
      const inMerged = await m.page.evaluate(() => navigator.clipboard.readText());
      check(label + ": inside the merged app the copied text does not name her own app", inMerged.startsWith(stringsViews[lang]["visit.copyTitleShort"]) && !inMerged.includes(appName), inMerged.slice(0, 80));
      await m.context.close();
    }
    check(label + ": the copy is confirmed", (await calls(page, "announce")).some((c) => c[0] === stringsViews[lang]["visit.copied"]));
    // where copying is refused, the text is offered for copying by hand
    await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("refused")) } }); });
    await page.locator('[data-act="copy"]').click();
    await page.waitForTimeout(150);
    const area = await page.evaluate(() => { const n = document.querySelector(".visit__copyarea"); return n ? { value: n.value, visible: n.getBoundingClientRect().height > 0, selected: n.selectionEnd - n.selectionStart } : null; });
    check(label + ": when copying is refused the text is shown, selected", !!area && area.visible && area.value.includes(q1) && area.selected === area.value.length, JSON.stringify(area && area.selected));
    await shot(page, "visit-" + lang + "-390-copyhelp");
    await widths(page, label + ", copy by hand");

    await page.locator('[data-act="reset-ticks"]').click();
    check(label + ": the ticks can be removed", (await page.evaluate(() => localStorage.getItem("drsalma.visitChecks"))) === null && (await page.locator(".vcheck__item input:checked").count()) === 0);
    await page.locator("#vc-" + items[1].id).check();
    await page.evaluate(() => window.__setState({ visit: { questions: [], steps: [] } }));
    check(label + ": clearing the conversation also clears the page and its ticks", (await page.locator(".visit__start").count()) === 1 && (await page.evaluate(() => localStorage.getItem("drsalma.visitChecks"))) === null);
    check(label + ": stops listening when it leaves", (await page.evaluate(() => window.__unmount())) === 0);
    check(label + ": no errors", errors.filter((e) => !/refused/.test(e)).length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  {
    const a = await newPage(390, 844, "?full=1");
    await mount(a.page, "visit", "en");
    await a.page.evaluate(() => window.__setState({ visit: { questions: ["A question"], steps: [] } }));
    check("visit where sharing and printing exist: both buttons are offered", (await a.page.locator('[data-act="share"]').count()) === 1 && (await a.page.locator('[data-act="print"]').count()) === 1);
    await a.page.locator('[data-act="clear"]').click();
    check("visit: 'clear' asks the frame to confirm", (await calls(a.page, "confirmClear")).length === 1);
    await a.page.setViewportSize({ width: 320, height: 780 });
    await shot(a.page, "visit-en-320-full");
    const bad = await a.page.evaluate(overflow);
    check("visit with three action buttons at 320 px: no sideways scroll", bad.length === 0, bad.join(" | "));
    await a.context.close();
  }
});

/* ───── sources ───── */
await part("sources", async () => {
  const total = Object.keys(kb.sources).length + Object.keys(fixture.sources).length;
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "");
    const label = "sources (" + lang + ")";
    await mount(page, "sources", lang);
    const count = await page.locator(".sources__count").textContent();
    check(label + ": counts every source of the knowledge and the library", count.includes(String(total)), count);
    const checked = await page.locator(".sources__checked").innerText();
    check(label + ": shows the date the references were checked", checked.includes(lang === "ar" ? "8 كانون الأول 2026" : "8 December 2026"), checked);
    const groups = await page.evaluate(() => Array.from(document.querySelectorAll(".sgroup")).map((n) => n.dataset.j));
    const rank = { JO: 0, GLOBAL: 1, US: 2, UK: 3, OTHER: 4 };
    check(label + ": grouped by authority, Jordan first", groups.length > 10 && groups[0] === "JO" && groups.every((j, i) => i === 0 || rank[groups[i - 1]] <= rank[j]), groups.slice(0, 6).join(","));
    check(label + ": each group carries a country label", await page.evaluate(() => Array.from(document.querySelectorAll(".sgroup")).every((n) => (n.dataset.tab || "").length > 1)));
    await quality(page, label);
    await shot(page, "sources-" + lang + "-390");
    await widths(page, label);

    // open every group and check every entry
    await page.evaluate(() => { for (let guard = 0; guard < 80; guard++) { const b = document.querySelector('.sgroup__btn[aria-expanded="false"]'); if (!b) break; b.click(); } });
    const entries = await page.evaluate(() => Array.from(document.querySelectorAll(".reg__item")).map((n) => { const a = n.querySelector("a.reg__title"); return { id: n.dataset.id, href: a && a.getAttribute("href"), target: a && a.target, rel: a && a.rel, title: n.querySelector(".reg__title").textContent, kind: n.querySelector(".reg__kind").textContent }; }));
    check(label + ": every source is listed once", entries.length === total && new Set(entries.map((e) => e.id)).size === total, entries.length + " of " + total);
    check(label + ": every link is complete and opens outside the app", entries.every((e) => /^https?:\/\//.test(e.href || "") && e.target === "_blank" && /noopener/.test(e.rel)));
    check(label + ": every source shows its title and kind", entries.every((e) => e.kind.length > 2 && (kb.sources[e.id] ? e.title === kb.sources[e.id].title : e.title === fixture.sources[e.id].title)));
    await widths(page, label + ", every group open");
    await shot(page, "sources-" + lang + "-390-open");

    await page.locator("#sources-q").fill("cochrane");
    await page.waitForTimeout(100);
    const found = await page.evaluate(() => Array.from(document.querySelectorAll(".reg__item")).map((n) => n.dataset.id));
    const expected = Object.values(kb.sources).filter((s) => /cochrane/i.test([s.title, s.authority.en, s.site, s.id].join(" "))).map((s) => s.id).sort();
    check(label + ": the search narrows the list", found.length > 0 && found.length < 10 && found.slice().sort().join() === expected.join(), found.join(","));
    check(label + ": the count follows the search", (await page.locator(".sources__count").textContent()).includes(String(found.length)));
    await shot(page, "sources-" + lang + "-390-search");
    await page.locator("#sources-q").fill("J06");
    await page.waitForTimeout(100);
    check(label + ": a source code finds its source", (await page.evaluate(() => Array.from(document.querySelectorAll(".reg__item")).map((n) => n.dataset.id).join())) === "J06");
    await page.locator("#sources-q").fill("zzzzqqq");
    await page.waitForTimeout(100);
    check(label + ": no match says so", (await page.locator(".sources__none").count()) === 1);
    await page.locator('[data-act="reset"]').click();
    check(label + ": 'show all sources' brings the list back", (await page.locator(".sgroup").count()) === groups.length);
    await page.locator('.sfilter [data-place="JO"]').click();
    const places = await page.evaluate(() => Array.from(document.querySelectorAll(".sgroup")).map((n) => n.dataset.j));
    const jo = Object.values(kb.sources).filter((s) => s.jurisdiction === "JO").length + Object.values(fixture.sources).filter((s) => s.jurisdiction === "JO").length;
    check(label + ": the country button keeps only that country", places.length > 0 && places.every((j) => j === "JO") && (await page.locator(".reg__item").count()) === jo, places.join(","));
    check(label + ": sample library sources are labelled as awaiting review", (await page.locator('.reg__item[data-id="H-TEST-JORDAN"] .pill--pending').count()) === 1);
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  {
    const a = await newPage(390, 844, "?full=1");
    await mount(a.page, "sources", "en");
    await a.page.locator("#sources-q").fill("maternal warning");
    await a.page.waitForTimeout(100);
    check("sources: the maternal warning-signs source is in the register when the frame knows it", (await a.page.locator('.reg__item[data-id="H-CDC-HEARHER"]').count()) === 1);
    await a.context.close();
  }
});

/* ───── about ───── */
await part("about", async () => {
  const { config } = await import(pathToFileURL(path.join(pub, "assets", "js", "config.js")).href);
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "");
    const label = "about (" + lang + ")";
    await mount(page, "about", lang);
    const text = await page.locator("#view-other").innerText();
    check(label + ": says who she is in the owner's words (a virtual educator who works with AI, who does not diagnose), with no AI stamp and no not-a-doctor label", text.includes(stringsViews[lang]["about.what1"]) && text.includes(stringsViews[lang]["about.what3"]) && (lang === "en" ? /works with artificial intelligence/ : /تعمل بالذكاء الاصطناعي/).test(stringsViews[lang]["about.what1"]) && (await page.locator(".idcard__stamp").count()) === 0 && !("about.aiStamp" in stringsViews[lang]) && !/ليست طبيبة|not a doctor|\(AI\)|\(ذكاء اصطناعي\)/.test(text));
    check(label + ": explains how an answer is made, in four steps", (await page.locator(".about__steps li").count()) === 4);
    const rows = await page.evaluate(() => Array.from(document.querySelectorAll(".rtable__row")).map((n) => n.dataset.state));
    check(label + ": states the review status of each part, with nothing marked reviewed that is not", rows.length === 6 && rows[0] === (/draft|review/i.test(kb.meta.status) ? "waiting" : "reviewed") && rows[1] === "draft" && rows[3] === "waiting" && rows[4] === "waiting" && rows[5] === (config.ai.mode === "off" ? "off" : "live"), rows.join(","));
    check(label + ": the people of the campaign are named", config.people.every((person) => text.includes(person.name[lang]) && text.includes(person.role[lang])));
    check(label + ": the rights line is the campaign's", (await page.locator(".about__rights").textContent()) === config.copyright[lang]);
    check(label + ": shows the version", text.includes(config.version));
    check(label + ": names her own app and the campaign it comes from", text.includes(config.appName[lang]) && text.includes(config.campaign[lang]));
    {
      // Inside the merged app the About page does not name her own app.
      const m = await newPage(390, 844, "?merged=1");
      await mount(m.page, "about", lang);
      const inMerged = await m.page.locator("#view-other").innerText();
      check(label + ": inside the merged app it does not name her own app", !inMerged.includes(config.appName[lang]) && (await m.page.locator(".about__app").count()) === 0);
      await m.context.close();
    }
    check(label + ": no emergency number while the country is not known", (await page.locator('a[href="tel:911"]').count()) === 0 && !/911/.test(await page.locator(".about__emergency").innerText()));
    await page.evaluate(() => window.__setState({ country: "JO" }));
    const emergency = await page.locator(".about__emergency").innerText();
    check(label + ": in Jordan, 911 is shown as a link and as text", (await page.locator('a[href="tel:911"]').count()) === 1 && /911/.test(emergency));
    const lines = await page.evaluate(() => Array.from(document.querySelectorAll(".about__list li")).map((n) => n.dataset.line));
    const paidOff = config.ai.mode === "off" && config.live.on === false;
    check(label + ": the privacy lines match the shipped settings", lines.join(",") === (paidOff ? "p1,p2,p3,pLocal,pMic,p5" : lines.join(",")) && (!paidOff || (text.includes(stringsViews[lang]["about.pLocal"]) && !text.includes(stringsViews[lang]["about.p4"]) && !text.includes(stringsViews[lang]["about.p6"]))), lines.join(","));
    check(label + ": says the specialists' review is still under way, in the agreed words", config.review.vaccines === "reviewed" || (text.includes(stringsViews[lang]["about.evidence.pending"]) && !text.includes(stringsViews[lang]["about.evidence.reviewed"])));
    await quality(page, label);
    await shot(page, "about-" + lang + "-390");
    await widths(page, label);
    check(label + ": stops listening when it leaves", (await page.evaluate(() => window.__unmount())) === 0);
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  {
    const a = await newPage(390, 844, "?health=empty&full=1");
    await mount(a.page, "about", "ar");
    check("about with no health topics: says they are not added yet", (await a.page.evaluate(() => document.querySelectorAll(".rtable__row")[3].dataset.state)) === "none");
    await a.page.locator('[data-act="clear"]').click();
    check("about: 'clear the conversation' asks the frame to confirm", (await calls(a.page, "confirmClear")).length === 1);
    await a.page.setViewportSize({ width: 320, height: 780 });
    await shot(a.page, "about-ar-320");
    await a.context.close();
  }
  {
    // the owner switched the paid routes on, the campaign server is there, and the vaccine answers are signed
    const b = await newPage(390, 844, "?full=1&ai=smart&live=on&server=1&vaccines-review=reviewed");
    for (const lang of LANGS) {
      await mount(b.page, "about", lang);
      const seen = await b.page.evaluate(() => ({ lines: Array.from(document.querySelectorAll(".about__list li")).map((n) => n.dataset.line).join(","), ai: document.querySelectorAll(".rtable__row")[5].dataset.state, cards: document.querySelectorAll(".rtable__row")[0].dataset.state, review: document.querySelector("[data-review]").dataset.review, text: document.getElementById("view-other").innerText }));
      check("about (" + lang + ") with the paid routes on: says what is sent, and where", seen.lines === "p1,p2,p3,pSome,pMic,p4,p6,pServer,p5" && seen.ai === "live", seen.lines + " " + seen.ai);
      check("about (" + lang + ") once the vaccine answers are signed: says reviewed, in the agreed words", seen.review === "reviewed" && seen.cards === "reviewed" && seen.text.includes(stringsViews[lang]["about.evidence.reviewed"]));
      await quality(b.page, "about, paid routes on (" + lang + ")");
    }
    await b.context.close();
    const c = await newPage(390, 844, "?full=1&framed=1");
    await mount(c.page, "about", "en");
    check("about inside a preview window: says that the window's own assistant may word an answer", (await c.page.evaluate(() => Array.from(document.querySelectorAll(".about__list li")).map((n) => n.dataset.line).join(","))) === "p1,p2,p3,pLocal,pFrame,pMic,p5");
    await c.context.close();
  }
  {
    // the stamp on a vaccine answer shown outside the conversation, and its removal by a sign-off
    const d = await newPage(390, 844, "?full=1&date=2026-12-09");
    await mount(d.page, "learn", "en");
    const id = await d.page.locator(".tip").getAttribute("data-card");
    check("learn: the tip of the day carries the stamp while the vaccine answers await review", (await d.page.locator('.tip [data-review="pending"]').count()) === 1 && (await d.page.locator('.tip [data-review="pending"]').textContent()) === stringsViews.en["topic.pending"]);
    await d.page.evaluate((card) => { window.__signed[card] = { status: "approved" }; }, id);
    await mount(d.page, "learn", "en");
    check("learn: a sign-off for that answer removes its stamp", (await d.page.locator('.tip [data-review="pending"]').count()) === 0);
    await mount(d.page, "myths", "ar");
    await d.page.locator(".mcard [data-say='fact']").click();
    check("rumours: the answer shown after a guess carries the stamp", (await d.page.locator('.mresult [data-review="pending"]').count()) === 1);
    await quality(d.page, "rumours with the stamp (ar)");
    await d.page.evaluate(() => { window.__cleared = 1; });
    await mount(d.page, "myths", "ar");
    check("rumours: after \"clear the conversation\" the round starts afresh", (await d.page.locator(".mcard[data-state='open']").count()) === 1 && (await d.page.locator(".mresult").count()) === 0);
    await d.context.close();
    const e = await newPage(390, 844, "?full=1&vaccines-review=reviewed");
    await mount(e.page, "learn", "en");
    check("learn: no stamp once the vaccine answers are reviewed", (await e.page.locator('.tip [data-review="pending"]').count()) === 0);
    await e.context.close();
  }
});

/* ───── the same screens inside the real app ───── */
/* ───── videos ───── */
await part("videos", async () => {
  const { videos: shipped } = await import(pathToFileURL(path.join(pub, "assets", "data", "videos.js")).href);
  const films = shipped.items.filter((item) => item.reviewed !== false);
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "?health=real&full=1&videos=link");
    const label = "videos (" + lang + ")";
    await mount(page, "videos", lang);
    await page.waitForSelector(".vgrid .vcard", { timeout: 8000 });
    const cards = await page.locator(".vgrid .vcard").count();
    check(label + ": every film is listed, with the sample link", cards === films.length + 1, String(cards));
    const posters = await page.evaluate(() => Array.from(document.querySelectorAll(".vcard__poster")).map((img) => img.getAttribute("src")));
    check(label + ": posters are files of the app, never pictures from other sites", posters.length > 0 && posters.every((src) => !/^[a-z]+:|^\/\//i.test(src)), posters.slice(0, 2).join(" "));
    check(label + ": a film with no poster gets a drawn card", (await page.locator(".vcard__drawn").count()) >= 1);
    const ratio = await page.evaluate(() => { const r = document.querySelector(".vcard__media").getBoundingClientRect(); return r.height / r.width; });
    check(label + ": the cards stand upright, 9 by 16", Math.abs(ratio - 16 / 9) < 0.05, ratio.toFixed(2));
    const filterIds = await page.evaluate(() => Array.from(document.querySelectorAll(".vfilter")).map((b) => b.dataset.filter));
    // a filter shows only when it has films and narrows the list, with its count
    const byOf = (f) => f.by || "campaign";
    const listed = films.concat([{ by: "doctor" }]); // with the sample film on an outside site (videos=link)
    const wanted = ["supervisor", "doctor", "campaign"].filter((id) => { const n = listed.filter((f) => byOf(f) === id).length; return n > 0 && n < listed.length; });
    const filterCounts = await page.evaluate(() => Array.from(document.querySelectorAll(".vfilter")).map((b) => (b.querySelector(".vfilter__n") || {}).textContent || ""));
    check(label + ": filters for all, each kind of film there is and each shelf, never an empty one, each with its count", filterIds[0] === "all" && wanted.every((id) => filterIds.includes(id)) && !["supervisor", "doctor", "campaign"].some((id) => filterIds.includes(id) && !wanted.includes(id)) && filterIds.some((id) => id.startsWith("shelf:")) && filterCounts.every((n) => /^\d+$/.test(n) && Number(n) > 0), filterIds.join(",") + " / " + filterCounts.join(","));
    check(label + ": the filters keep to one line that slides sideways at 390 px", await page.evaluate(() => { const row = document.querySelector(".vfilters"); const tops = new Set(Array.from(row.querySelectorAll(".vfilter")).map((b) => Math.round(b.getBoundingClientRect().top))); return tops.size === 1 && ["auto", "scroll"].includes(getComputedStyle(row).overflowX); }));
    check(label + ": no 'send a film' button while its address is empty", (await page.locator('[data-act="send-video"]').count()) === 0);
    await quality(page, label);
    await widths(page, label);
    await shot(page, "videos-" + lang + "-390");
    await page.locator('.vfilter[data-filter="campaign"]').click();
    check(label + ": the campaign filter keeps the campaign films", (await page.locator(".vgrid .vcard").count()) === films.filter((f) => (f.by || "campaign") === "campaign").length);

    // one film from a file
    const film = films.find((item) => item.source && item.source.kind === "file");
    await page.evaluate(([l, h]) => window.__mount("videos", l, h), [lang, "#video-" + film.id]);
    await page.waitForSelector(".vone", { timeout: 8000 });
    const player = await page.evaluate(() => { const v = document.querySelector(".vplayer__video"); return v ? { inline: v.hasAttribute("playsinline"), preload: v.getAttribute("preload"), controls: v.hasAttribute("controls"), src: (v.querySelector("source") || {}).getAttribute ? v.querySelector("source").getAttribute("src") : "" } : null; });
    check(label + ": a film plays in the page's own player, inline, fetching only its details first", !!player && player.inline && player.preload === "metadata" && player.controls && player.src === film.source.file, JSON.stringify(player));
    check(label + ": the film page has its summary, 'ask Dr Salma' and share", (await page.locator(".vone__summary").count()) === 1 && (await page.locator('[data-act="ask-video"]').count()) === 1 && (await page.locator('[data-act="share-video"]').count()) === 1);
    const acts = await page.evaluate(() => Array.from(document.querySelectorAll(".vone__acts .btn")).map((b) => Math.round(b.getBoundingClientRect().top)));
    check(label + ": at 390 px the film's two actions stack, the main one first", acts.length < 2 || acts[0] < acts[1], acts.join(","));
    await quality(page, label + ", one film");
    await widths(page, label + ", one film");
    await shot(page, "video-" + lang + "-390");
    await clearCalls(page);
    await page.locator('[data-act="ask-video"]').click();
    const asked = await calls(page, "ask");
    check(label + ": 'ask Dr Salma about this' asks about the film's subject", asked.length === 1 && (film.cards && film.cards.length ? asked[0][0].cardId === film.cards[0] : true), JSON.stringify(asked).slice(0, 100));
    await page.locator('[data-act="share-video"]').click();
    const shared = await calls(page, "share");
    check(label + ": sharing a film names the film", shared.length === 1 && shared[0][0].kind === "video" && shared[0][0].id === film.id);

    // a film on another site: a link out; no player from that site unless the settings allow it
    await page.evaluate(([l, h]) => window.__mount("videos", l, h), [lang, "#video-v-test-link"]);
    await page.waitForSelector(".vone", { timeout: 8000 });
    check(label + ": a film on another site opens outside the app, with no player from that site", (await page.locator(".vplayer__out[target=_blank]").count()) === 1 && (await page.locator("iframe").count()) === 0 && (await page.locator('[data-act="play-here"]').count()) === 0);
    await quality(page, label + ", film elsewhere");
    await page.evaluate(([l, h]) => window.__mount("videos", l, h), [lang, "#video-no-such-film"]);
    await page.waitForSelector(".vempty-page", { timeout: 8000 });
    check(label + ": an unknown film gives a calm page with a way back", (await page.locator('.vempty-page a[href="#videos"]').count()) === 1);
    check(label + ": no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
  }
  // the embedded player only after a tap, only when the settings allow it, never inside a frame
  {
    const { page, context, errors } = await newPage(390, 844, "?health=real&full=1&videos=link&videos-embed=1");
    await mount(page, "videos", "en");
    await page.evaluate(() => window.__mount("videos", "en", "#video-v-test-link"));
    await page.waitForSelector(".vone");
    check("videos, embed allowed: nothing from the other site loads before a tap", (await page.locator("iframe").count()) === 0 && (await page.locator('[data-act="play-here"]').count()) === 1);
    await page.locator('[data-act="play-here"]').click();
    const src = await page.locator("iframe.vplayer__frame").getAttribute("src");
    check("videos, embed allowed: a tap opens the privacy-minded player", /^https:\/\/www\.youtube-nocookie\.com\/embed\/abcdefghijk/.test(src || ""), src);
    check("videos, embed allowed: no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
    const framed = await newPage(390, 844, "?health=real&full=1&videos=link&videos-embed=1&framed=1");
    await mount(framed.page, "videos", "en");
    await framed.page.evaluate(() => window.__mount("videos", "en", "#video-v-test-link"));
    await framed.page.waitForSelector(".vone");
    check("videos, inside a frame: no embedded player is offered", (await framed.page.locator('[data-act="play-here"]').count()) === 0 && (await framed.page.locator(".vplayer__out").count()) === 1);
    await framed.context.close();
  }
  // no films, a failed load, and the 'send a film' button
  for (const lang of LANGS) {
    const none = await newPage(390, 844, "?full=1&videos=none&submit=" + encodeURIComponent("https://example.org/send"));
    await mount(none.page, "videos", lang);
    await none.page.waitForSelector(".vempty", { timeout: 8000 });
    check("videos with none yet (" + lang + "): a kind empty state with a way to talk", (await none.page.locator('.vempty a[href="#talk"]').count()) === 1);
    check("videos with none yet (" + lang + "): the 'send a film' button shows once its address is filled", (await none.page.locator('[data-act="send-video"][href="https://example.org/send"]').count()) === 1);
    await quality(none.page, "videos with none yet (" + lang + ")");
    await widths(none.page, "videos with none yet (" + lang + ")");
    await shot(none.page, "videos-" + lang + "-390-none");
    await none.context.close();
    const fail = await newPage(390, 844, "?full=1&videos=fail");
    await mount(fail.page, "videos", lang);
    await fail.page.waitForSelector('[data-act="retry"]', { timeout: 8000 });
    check("videos that cannot load (" + lang + "): a calm message and a retry button", true);
    await quality(fail.page, "videos that cannot load (" + lang + ")");
    await shot(fail.page, "videos-" + lang + "-390-error");
    await fail.context.close();
  }
});

/* ───── what the new parts add to the other screens ───── */
await part("links", async () => {
  const real = (await import(pathToFileURL(path.join(pub, "assets", "data", "health.js")).href)).health;
  const { videos: shipped } = await import(pathToFileURL(path.join(pub, "assets", "data", "videos.js")).href);
  for (const lang of LANGS) {
    const { page, context, errors } = await newPage(390, 844, "?health=real&full=1");
    // the library: the children's shelf comes first
    await mount(page, "learn", lang);
    const firstTab = await page.evaluate(() => { const tab = document.querySelector(".ftabs .ftab"); return tab ? (tab.dataset.group || tab.getAttribute("aria-controls") || tab.id || "") : ""; });
    const hasChildren = (real.groups || []).some((g) => g.id === "children");
    if (hasChildren) check("library (" + lang + "): the children's shelf comes first", /children/.test(firstTab), firstTab);
    await shot(page, "learn-" + lang + "-390-children");
    // a topic with rumours: its corrections, fact first
    const withRumours = (real.topics || []).find((topic) => (real.rumours || []).some((r) => r.topicId === topic.id));
    if (withRumours) {
      await page.evaluate(([l, h]) => window.__mount("topic", l, h), [lang, "#topic-" + withRumours.id]);
      await page.waitForTimeout(150);
      check("topic " + withRumours.id + " (" + lang + "): shows its rumours, fact first", (await page.locator(".trumours .rcard").count()) >= 1 && await page.evaluate(() => { const rc = document.querySelector(".trumours .rcard"); const k = Array.from(rc.children).map((n) => n.className.split(" ")[0]); return k.indexOf("rcard__fact") < k.indexOf("rcard__said"); }));
      check("topic " + withRumours.id + " (" + lang + "): can be shared", (await page.locator('[data-act="share-topic"]').count()) === 1);
      await quality(page, "topic with rumours (" + lang + ")");
      await widths(page, "topic with rumours (" + lang + ")");
      await shot(page, "topic-" + lang + "-390-rumours");
    }
    // a topic with a film
    const filmed = shipped.items.find((item) => (item.topics || []).length);
    if (filmed) {
      await page.evaluate(([l, h]) => window.__mount("topic", l, h), [lang, "#topic-" + filmed.topics[0]]);
      await page.waitForSelector(".vrelated .vcard", { timeout: 8000 }).catch(() => null);
      check("topic " + filmed.topics[0] + " (" + lang + "): shows its films", (await page.locator(".vrelated .vcard").count()) >= 1);
    }
    // the journey: its two parts, and child-care topics beside the visits, only when they exist
    await page.evaluate(([l, h]) => window.__mount("journey", l, h), [lang, "#journey"]);
    check("journey (" + lang + "): the two parts, the journey lit", (await page.locator('.jtabs a[href="#journey"][aria-current="page"]').count()) === 1 && (await page.locator('.jtabs a[href="#visit"]').count()) === 1);
    const careLinks = await page.evaluate(() => Array.from(document.querySelectorAll(".topiclink--care")).map((a) => a.dataset.topic));
    const topicIds = new Set((real.topics || []).map((t) => t.id));
    check("journey (" + lang + "): every child-care link leads to a topic that exists", careLinks.every((id) => topicIds.has(id)), careLinks.filter((id) => !topicIds.has(id)).join(","));
    await clearCalls(page);
    await page.locator('[data-act="share-journey"]').click().catch(() => null);
    check("journey (" + lang + "): the journey can be shared", (await calls(page, "share")).some((c) => c[0].kind === "journey"));
    await page.evaluate(([l, h]) => window.__mount("visit", l, h), [lang, "#visit"]);
    check("my visit (" + lang + "): sits in the journey, its part lit", (await page.locator('.jtabs a[href="#visit"][aria-current="page"]').count()) === 1);
    // about: share the app; no switch while she is on her own
    await page.evaluate(([l, h]) => window.__mount("about", l, h), [lang, "#about"]);
    check("about (" + lang + "): the app can be shared", (await page.locator('[data-act="share-app"]').count()) >= 1);
    check("about (" + lang + "): no 'choose your doctor' in her own app", (await page.locator('[data-act="switch-doctor"]').count()) === 0);
    check("about (" + lang + "): no social links while none is filled", (await page.locator(".social").count()) === 0);
    check("links (" + lang + "): no errors", errors.length === 0, errors.slice(0, 2).join(" | "));
    await context.close();
    // the sample library has no child-care topics: the journey then shows none
    const bare = await newPage(390, 844, "?full=1");
    await bare.page.evaluate((l) => window.__mount("journey", l, "#journey"), lang);
    check("journey with no child-care topics (" + lang + "): no links to them", (await bare.page.locator(".topiclink--care").count()) === 0);
    await bare.context.close();
    // inside the merged app, with her pages filled in
    const merged = await newPage(390, 844, "?health=real&full=1&merged=1&links=1&social=1");
    await merged.page.evaluate((l) => window.__mount("about", l, "#about"), lang);
    check("about inside the merged app (" + lang + "): 'choose your doctor' is offered", (await merged.page.locator('[data-act="switch-doctor"]').count()) === 1);
    const social = await merged.page.evaluate(() => Array.from(document.querySelectorAll(".social__link")).map((a) => a.dataset.social));
    check("about (" + lang + "): only the social pages that are filled in", social.join() === "instagram,youtube", social.join());
    await quality(merged.page, "about with links (" + lang + ")");
    await widths(merged.page, "about with links (" + lang + ")");
    await shot(merged.page, "about-" + lang + "-390-merged");
    await merged.context.close();
  }
});

if (!only && fs.existsSync(path.join(pub, "index.html")) && fs.existsSync(path.join(pub, "assets", "js", "app.js"))) await part("", async () => {
  for (const lang of LANGS) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on("console", (msg) => { if (msg.type() === "error" && !/Failed to load resource/.test(msg.text())) errors.push(msg.text()); });
    page.on("pageerror", (error) => errors.push("uncaught: " + error.message));
    await page.route("**/assets/data/health.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(fixtureFile, "utf8") }));
    await page.route("**/api/**", (route) => route.fulfill({ status: 404, contentType: "application/json", body: "{}" }));
    const label = "in the app (" + lang + ")";
    await page.goto(base + "index.html?lang=" + lang + "#learn");
    let ready = true;
    try { await page.waitForFunction(() => document.documentElement.dataset.ready === "1", null, { timeout: 15000 }); } catch (e) { ready = false; }
    check(label + ": the app starts", ready);
    if (ready) {
      for (const route of ["learn", "topic-" + TOPIC, "myths", "journey", "visit", "sources", "about", "topics"]) {
        await page.evaluate((hash) => { location.hash = hash; }, "#" + route);
        let shown = true;
        try { await page.waitForFunction(() => { const h = document.querySelector("#view-other .vhead__title, #view-other .topic__title"); return !!h && !document.querySelector("#view-other .soon"); }, null, { timeout: 8000 }); } catch (e) { shown = false; }
        check(label + ": #" + route + " opens", shown);
        if (!shown) continue;
        await page.waitForTimeout(120);
        const bad = await page.evaluate(overflow);
        check(label + ": #" + route + " has no sideways scroll at 390 px", bad.length === 0, bad.join(" | "));
        const keys = await page.evaluate(rawKeys);
        check(label + ": #" + route + " has all its words", keys.length === 0, keys.join(" "));
        if (lang === "ar" || route === "learn") await page.screenshot({ path: path.join(shots, "app-" + lang + "-" + route.replace(/-.*/, "") + ".png"), fullPage: true });
      }
      await page.setViewportSize({ width: 320, height: 700 });
      for (const route of ["learn", "journey", "myths"]) {
        await page.evaluate((hash) => { location.hash = hash; }, "#" + route);
        await page.waitForTimeout(250);
        const bad = await page.evaluate(overflow);
        check(label + ": #" + route + " has no sideways scroll at 320 px", bad.length === 0, bad.join(" | "));
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => { location.hash = "#sources"; });
      await page.waitForSelector("#sources-q");
      await page.locator("#sources-q").fill("maternal warning");
      await page.waitForTimeout(150);
      check(label + ": the register holds the maternal warning-signs source", (await page.locator('.reg__item[data-id="H-CDC-HEARHER"]').count()) === 1);
      await page.evaluate(() => { location.hash = "#learn"; });
      await page.waitForSelector(".module .qchip");
      await page.locator(".tip .src").first().click();
      check(label + ": a source chip opens the stamped source cards", (await page.locator(".sheet .srccard").count()) > 0);
      await page.keyboard.press("Escape");
      await page.locator('.module[data-module="winter"] .qchip').first().click();
      await page.waitForTimeout(600);
      check(label + ": a question button goes to the conversation", (await page.evaluate(() => location.hash)) === "#talk");
      check(label + ": no errors from the screens", errors.length === 0, errors.slice(0, 3).join(" | "));
    }
    await context.close();
  }
});

await browser.close();
await server.close();

const pictures = fs.readdirSync(shots).filter((file) => file.endsWith(".png")).length;
console.log(`Screens: ${passed + failures.length} checks: ${passed} passed, ${failures.length} failed. Lowest text contrast ${lowest.ratio}:1 (${lowest.where}). ${pictures} pictures in shots/views/.`);
if (failures.length) {
  console.log("Failed:");
  for (const line of failures) console.log(" - " + line);
  process.exit(1);
}
