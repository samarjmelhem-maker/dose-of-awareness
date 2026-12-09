// Checks the app's screens in a real browser.
// What it does: opens the app in Arabic and English on a phone and on a wide screen, visits every screen, asks
//   questions by typing and by button, tries the danger phrases, clears the conversation, measures colour contrast,
//   looks for sideways scrolling, and saves pictures of what it saw in shots/app/.
// What it costs: nothing. It runs on this computer only and contacts no other address.
// Use: npm run test:ui          (add -- --keep to leave the pictures of an earlier run in place,
//                                or -- --only=frame to run just the checks whose name holds that word)
// Parts of the app that are not on disk yet are reported as "pending", not as failures.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startServer } from "./serve.mjs";

// The browser used by the checks: npm install --no-save playwright, then npx playwright install chromium.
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
const shots = path.join(root, "shots", "app");
const onDisk = (rel) => fs.existsSync(path.join(pub, rel));

const VIEWS = ["learn", "topic", "myths", "journey", "visit", "sources", "about"];
// One topic page is opened too: the first topic of the health library, or a made-up id (the page then says so calmly).
let firstTopic = "demo";
try { const lib = await import("../public/assets/data/health.js"); if (lib.health.topics.length) firstTopic = lib.health.topics[0].id; } catch (error) { /* no library yet */ }
const TOPIC_ROUTE = "topic-" + firstTopic;
const ROUTES = ["talk", "learn", "topics", "journey", "myths", "visit", "sources", "about", TOPIC_ROUTE];
const WIDTHS = [320, 360, 390, 412];
const OPTIONAL = ["assets/js/core/conversation.js", "assets/js/avatar/index.js", "assets/css/views.css", "assets/js/i18n-views.js", "assets/data/health.js"]
  .concat(VIEWS.map((name) => `assets/js/views/${name}.js`));

const parts = {
  conversation: onDisk("assets/js/core/conversation.js"),
  avatar: onDisk("assets/js/avatar/index.js"),
  viewsCss: onDisk("assets/css/views.css"),
  viewStrings: onDisk("assets/js/i18n-views.js"),
  health: onDisk("assets/data/health.js"),
  views: Object.fromEntries(VIEWS.map((name) => [name, onDisk(`assets/js/views/${name}.js`)])),
  mocks: fs.existsSync(path.join(here, "mocks")) ? fs.readdirSync(path.join(here, "mocks")).filter((name) => /\.m?js$/.test(name)) : []
};
const standinSource = fs.readFileSync(path.join(here, "standin", "conversation-standin.js"), "utf8");

const CORE_NEEDS = ["conversation", "safety", "retrieval", "text", "store", "persona", "engine-device", "engine-live", "engine-artifact", "engine-server"].map((name) => `assets/js/core/${name}.js`);
const coreMissing = CORE_NEEDS.filter((rel) => !onDisk(rel));
parts.conversation = parts.conversation && !coreMissing.length;

// Two reviewed answers for the sign-off check: the one a plain flu question lands on, and any other with a button.
const { kb: kbData } = await import("../public/assets/data/kb.js");
const signedCard = kbData.cards.find((card) => card.chip && /flu/i.test(card.chip.en || "") && /give|cause/i.test(card.chip.en || "")) || kbData.cards[0];
const otherCard = kbData.cards.find((card) => card.id !== signedCard.id && card.urgency === "routine" && card.chip && card.chip.en && !/flu/i.test(card.chip.en));
const signed = { [signedCard.id]: { status: "approved" } };

const results = [];
const note = (status, name, detail) => { results.push({ status, name, detail: detail || "" }); console.log(`${status === "pass" ? "ok     " : status === "pending" ? "pending" : "FAIL   "} ${name}${detail ? "  — " + detail : ""}`); };
const only = (process.argv.find((arg) => arg.startsWith("--only=")) || "").slice(7).toLowerCase();
async function check(name, fn) {
  if (only && !name.toLowerCase().includes(only)) return;
  try {
    const out = await fn();
    if (out && out.pending) note("pending", name, out.pending);
    else note("pass", name, out && out.detail);
  } catch (error) {
    note("fail", name, String((error && error.message) || error).split("\n")[0]);
  }
}
const need = (ok, message) => { if (!ok) throw new Error(message); };

const server = await startServer({ port: 0 });
const base = server.url.endsWith("/") ? server.url : server.url + "/";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
fs.mkdirSync(shots, { recursive: true });
if (!process.argv.includes("--keep") && !only) for (const file of fs.readdirSync(shots)) if (file.endsWith(".png")) fs.rmSync(path.join(shots, file));

const allErrors = [];
const missingSeen = new Set();
// The test server is a plain file server, like any static host. The app must not ask it for the campaign server at
// all: every request to "api/" that a check did not set up itself is collected here and fails the run at the end.
const apiCalls = [];

// Opens the app. standin: true puts the small test conversation in place of the real one.
async function open({ width = 390, height = 844, lang = "ar", hash = "talk", query = "", standin = !parts.conversation, reducedMotion = "no-preference", editConfig = null, workers = "block", before = null, withServer = false, firstVisit = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 800 ? 2 : 1, hasTouch: width < 800, serviceWorkers: workers, reducedMotion, locale: lang === "ar" ? "ar-JO" : "en-GB" });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const url = (message.location() && message.location().url) || "";
    const rel = url.startsWith(base) ? url.slice(base.length).split("?")[0] : "";
    if (rel && OPTIONAL.includes(rel) && !onDisk(rel)) { missingSeen.add(rel); return; }
    errors.push(`${message.text()} ${url}`.trim());
  });
  page.on("request", (request) => { if (!withServer && request.url().startsWith(base + "api/")) apiCalls.push(request.url().slice(base.length)); });
  page.on("response", (response) => { if (response.status() >= 400 && response.url().startsWith(base) && !(OPTIONAL.includes(response.url().slice(base.length).split("?")[0]) && !onDisk(response.url().slice(base.length).split("?")[0]))) errors.push(`failed request (${response.status()}): ${response.url().slice(base.length)}`); });
  page.on("pageerror", (error) => errors.push("page error: " + error.message));
  if (standin) await page.route("**/assets/js/core/conversation.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: standinSource }));
  // Most checks open the app as a returning visitor: her 3D entrance belongs to a first visit and has its own checks.
  if (!firstVisit) await page.addInitScript(() => { try { localStorage.setItem("drsalma.met", "true"); } catch (error) { /* storage refused */ } });
  if (before) await before(page);
  if (editConfig) {
    await page.route("**/assets/js/config.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: editConfig(fs.readFileSync(path.join(pub, "assets/js/config.js"), "utf8")) }));
  }
  await page.goto(`${base}index.html?lang=${lang}${query}#${hash}`);
  await page.waitForSelector("html[data-ready='1']", { timeout: 20000 });
  const close = async () => { allErrors.push(...errors.map((text) => `[${lang} ${width}] ${text}`)); await context.close(); };
  return { page, context, errors, close };
}
// A picture, taken once any sheet has finished rising.
const shot = async (page, name) => {
  if (await page.evaluate(() => !!document.querySelector(".sheet"))) await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(shots, name + ".png") });
};
const turnId = (page) => page.evaluate(() => { const card = document.querySelector(".answer"); return card ? card.dataset.turn || "" : ""; });
async function ask(page, text) {
  const before = await turnId(page);
  await page.fill("#talk-q", text);
  await page.press("#talk-q", "Enter");
  return before;
}
const answered = (page, before) => page.waitForFunction((prev) => {
  const card = document.querySelector(".answer");
  return !!card && !card.hidden && card.dataset.done === "true" && card.dataset.turn !== prev;
}, before, { timeout: 25000 });
const bannerShown = (page) => page.waitForSelector(".emergency:not([hidden])", { timeout: 25000 });

// Nothing may reach past the sides of the screen.
const sideways = () => {
  const width = document.documentElement.clientWidth;
  const bad = [];
  for (const node of document.querySelectorAll("body *")) {
    if (node.closest(".sr-only, [hidden], .stage, .skip, svg")) continue;
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    if (box.right > width + 1 || box.left < -1) bad.push(`${node.tagName.toLowerCase()}.${String(node.className).split(" ")[0]} ${Math.round(box.left)}..${Math.round(box.right)}`);
  }
  return { width, scroll: document.documentElement.scrollWidth, bad: bad.slice(0, 4) };
};

// Contrast of every visible piece of text against what is behind it. Returns the lowest ratio and any failure.
const contrast = () => {
  const parse = (value) => {
    const found = /rgba?\(([^)]+)\)/.exec(value || "");
    if (!found) return null;
    const n = found[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: n[0], g: n[1], b: n[2], a: n[3] === undefined ? 1 : n[3] };
  };
  const all = (value) => (value.match(/rgba?\([^)]+\)/g) || []).map(parse).filter(Boolean);
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // every colour that may lie behind an element (several when a gradient is involved)
  const behind = (start) => {
    let stacks = [[]];
    for (let node = start; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      const stops = style.backgroundImage && style.backgroundImage !== "none" ? all(style.backgroundImage) : [];
      const solid = parse(style.backgroundColor);
      const layers = stops.length ? stops : (solid && solid.a > 0 ? [solid] : []);
      if (!layers.length) continue;
      stacks = stacks.flatMap((stack) => layers.map((layer) => stack.concat([layer]))).slice(0, 12);
      if (layers.every((layer) => layer.a >= 1)) break;
    }
    return stacks.map((stack) => stack.reduceRight((under, layer) => over(layer, under), { r: 255, g: 255, b: 255, a: 1 }));
  };
  let lowest = { ratio: 99, text: "", where: "" };
  const fails = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let count = 0;
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const value = text.nodeValue.trim();
    const parent = text.parentElement;
    if (!value || !parent || parent.closest(".sr-only, [hidden], script, style, noscript, .skip")) continue;
    if (parent.checkVisibility && !parent.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const box = parent.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    const style = getComputedStyle(parent);
    const ink = parse(style.color);
    if (!ink) continue;
    const size = parseFloat(style.fontSize);
    const bold = (parseInt(style.fontWeight, 10) || 400) >= 700;
    const want = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    const worst = Math.min(...behind(parent).map((bg) => ratio(over(ink, bg), bg)));
    count++;
    const where = `${parent.tagName.toLowerCase()}.${String(parent.className).split(" ")[0]}`;
    if (worst < lowest.ratio) lowest = { ratio: worst, text: value.slice(0, 40), where };
    if (worst < want) fails.push(`${worst.toFixed(2)} < ${want} ${where} "${value.slice(0, 30)}"`);
  }
  return { count, lowest, fails: fails.slice(0, 6) };
};
let lowestSeen = { ratio: 99, text: "", where: "" };
async function scanContrast(page, label) {
  const found = await page.evaluate(contrast);
  if (found.lowest.ratio < lowestSeen.ratio) lowestSeen = Object.assign({ label }, found.lowest);
  need(!found.fails.length, `${label}: ${found.fails.join("; ")}`);
  // an empty value must never be written on the screen as a word
  const stray = await page.evaluate(() => { const hit = /(^|[\s:(])(null|undefined|NaN|\[object [A-Za-z]+\])(?=$|[\s.,;:)])/.exec(document.body.innerText || ""); return hit ? hit[2] : ""; });
  need(!stray, `${label}: the word "${stray}" is written on the screen`);
  return found;
}

// The test figure that stands in for the character where a check looks at the screen's own wiring.
const figure = fs.readFileSync(path.join(here, "standin", "avatar-standin.js"), "utf8");
const withFigure = (page) => page.route("**/assets/js/avatar/index.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: figure }));
const stageNow = (page) => page.evaluate(() => ({ dock: document.querySelector(".talk").dataset.dock, seg: !document.querySelector(".seg").hidden, mode: document.querySelector(".avatar-standin").dataset.mode, asked: window.__avatarStandin.options.mode, entrance: window.__avatarStandin.entrance, modes: window.__avatarStandin.modes.join(","), kept: localStorage.getItem("drsalma.avatarMode") }));

/* ───────────── 1. both languages, phone and wide screen ───────────── */

for (const lang of ["ar", "en"]) {
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    await check(`opens in ${lang} at ${width}x${height}`, async () => {
      const { page, errors, close } = await open({ width, height, lang });
      const info = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, greeting: (document.querySelector(".answer__text") || {}).textContent || "", name: (document.querySelector(".who__name") || {}).textContent || "", tabs: document.querySelectorAll("#tabbar a").length, danger: !!document.querySelector(".top__danger") }));
      need(info.lang === lang && info.dir === (lang === "ar" ? "rtl" : "ltr"), `language or direction is wrong: ${info.lang} ${info.dir}`);
      need(info.greeting.length > 20, "the greeting is not shown");
      need(/[؀-ۿ]/.test(info.greeting) === (lang === "ar"), "the greeting is in the wrong language");
      need(info.name.length > 2 && info.tabs === 5 && info.danger, "name, five tabs or the danger button is missing");
      await page.waitForTimeout(parts.avatar ? 2500 : 300);
      await shot(page, `talk-${lang}-${width}`);
      await scanContrast(page, `talk ${lang} ${width}`);
      await close();
      need(!errors.length, "console: " + errors.join(" | "));
    });
  }
}

/* ───────────── 2. every screen opens ───────────── */

for (const lang of ["ar", "en"]) {
  await check(`every screen opens (${lang})`, async () => {
    const { page, errors, close } = await open({ lang });
    const waiting = [];
    for (const route of ROUTES) {
      await page.evaluate((hash) => { location.hash = "#" + hash; }, route);
      await page.waitForFunction((hash) => {
        const talk = document.getElementById("view-talk"), other = document.getElementById("view-other");
        return hash === "talk" ? !talk.hidden : (!other.hidden && other.textContent.trim().length > 5);
      }, route, { timeout: 15000 });
      const soon = await page.evaluate(() => !!document.querySelector("#view-other:not([hidden]) .soon"));
      if (soon) waiting.push(route);
      const current = await page.evaluate(() => (document.querySelector("#tabbar a[aria-current='page']") || { dataset: {} }).dataset.tab || "");
      const want = { talk: "talk", learn: "learn", topics: "learn", [TOPIC_ROUTE]: "learn", journey: "journey", myths: "myths", visit: "visit" }[route] || "";
      need(current === want, `the tab for #${route} is "${current}", expected "${want}"`);
      if (lang === "ar" || route === "talk") await shot(page, `route-${route}-${lang}`);
      if (!soon) await scanContrast(page, `#${route} ${lang}`);
    }
    await close();
    need(!errors.length, "console: " + errors.join(" | "));
    return waiting.length ? { pending: `gentle placeholder shown for: ${waiting.join(", ")} (their files are not on disk yet)` } : null;
  });
}

/* ───────────── 3. no sideways scroll ───────────── */

for (const lang of ["ar", "en"]) {
  await check(`no sideways scroll at ${WIDTHS.join("/")} (${lang})`, async () => {
    const problems = [];
    for (const width of WIDTHS) {
      const { page, close } = await open({ width, height: 700, lang });
      for (const route of ROUTES) {
        await page.evaluate((hash) => { location.hash = "#" + hash; }, route);
        await page.waitForTimeout(150);
        if (route === "talk") {
          const before = await ask(page, lang === "ar" ? "هل مطعوم الإنفلونزا يسبب الإنفلونزا؟" : "Can the flu shot give me the flu?");
          await answered(page, before);
          await page.waitForTimeout(700);
        }
        if (route === "myths") {
          // the stamp that lands after a guess must not widen the page either
          const guess = await page.$("#view-other .mcard [data-say='rumour']");
          if (guess) { await guess.click(); await page.waitForTimeout(500); }
        }
        const seen = await page.evaluate(sideways);
        if (seen.scroll > seen.width + 1 || seen.bad.length) problems.push(`${width}px #${route}: page ${seen.scroll} wide; ${seen.bad.join(", ")}`);
        if (route === "talk" && width === 320) await shot(page, `talk-${lang}-320-answer`);
      }
      for (const act of ["more", "danger"]) {
        await page.evaluate(() => { location.hash = "#talk"; });
        await page.click(`[data-act="${act}"]`);
        await page.waitForSelector(".sheet");
        const seen = await page.evaluate(sideways);
        if (seen.bad.length) problems.push(`${width}px ${act} sheet: ${seen.bad.join(", ")}`);
        await page.keyboard.press("Escape");
        await page.waitForSelector(".sheet", { state: "detached" });
      }
      await close();
    }
    need(!problems.length, problems.slice(0, 4).join(" || "));
  });
}

/* ───────────── 4. the screen's own parts, with the small test conversation ───────────── */

await check("typed question gives an answer with its sources, and the Source tab opens them", async () => {
  const { page, errors, close } = await open({ lang: "en" });
  const before = await ask(page, "Can the flu shot give me the flu?");
  await answered(page, before);
  const seen = await page.evaluate(() => ({ text: document.querySelector(".answer__text").textContent, chips: document.querySelectorAll(".answer .src").length, tab: !document.querySelector(".answer__tab").hidden, asked: document.querySelector(".asked").textContent, dock: document.querySelector(".talk").dataset.dock }));
  need(seen.text.length > 30, "no answer text");
  need(seen.chips >= 1 && seen.tab, "the answer has no source chips or no Source tab");
  need(/flu/i.test(seen.asked), "the question is not shown above the answer");
  need(seen.dock !== "full", "her window did not make room for the conversation");
  await page.waitForTimeout(700);
  await shot(page, "answer-en-390");
  await scanContrast(page, "answer en");
  await page.click(".answer__tab");
  await page.waitForSelector(".sheet .srccard");
  const card = await page.evaluate(() => { const link = document.querySelector(".sheet .srccard a"); return { href: link ? link.href : "", target: link ? link.target : "", rel: link ? link.rel : "", stamp: (document.querySelector(".sheet .srccard .stamp") || {}).textContent || "", inert: document.getElementById("main").inert }; });
  need(/^https?:\/\//.test(card.href) && card.target === "_blank" && /noopener/.test(card.rel), "the source link is not an outside link");
  need(card.stamp.length > 1, "the source card has no country label");
  need(card.inert, "the page behind the sheet is still reachable by keyboard");
  await shot(page, "sources-sheet-en-390");
  await scanContrast(page, "sources sheet en");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".sheet", { state: "detached" });
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("a question button asks and is answered", async () => {
  const { page, errors, close } = await open({ lang: "ar" });
  const before = await turnId(page);
  const label = await page.evaluate(() => (document.querySelector('.chip[data-from="suggest"]') || {}).textContent || "");
  need(label.length > 3, "no question buttons are shown");
  await page.click('.chip[data-from="suggest"]');
  await answered(page, before);
  const seen = await page.evaluate(() => ({ asked: document.querySelector(".asked").textContent, text: document.querySelector(".answer__text").textContent }));
  need(seen.asked.includes(label.slice(0, 12)) && seen.text.length > 10, "the button's question or its answer is missing");
  await page.waitForTimeout(700);
  await shot(page, "chip-answer-ar-390");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

for (const lang of ["ar", "en"]) {
  await check(`a danger phrase shows the banner and no engine is called; its negated twin does not (${lang})`, async () => {
    const { page, errors, close } = await open({ lang });
    await ask(page, lang === "ar" ? "مش قادر أتنفس" : "I can't breathe");
    await bannerShown(page);
    let seen = await page.evaluate(() => ({ text: document.querySelector(".emergency__text").textContent, tel: !!document.querySelector('.emergency a[href^="tel:"]'), local: (document.querySelector(".emergency__num") || {}).textContent || "", role: document.querySelector(".emergency").getAttribute("role"), card: document.querySelector(".answer").hidden, engines: Array.from(document.querySelectorAll(".answer")).map((node) => node.dataset.engine) }));
    need(seen.text.length > 10 && seen.role === "alert", "the banner has no text");
    need(!seen.tel, "with the country not said, no 911 link may be offered");
    need(/local|المحلي|بلدك/.test(seen.text + " " + seen.local), "with the country not said, the banner should point to the local emergency number");
    need(!seen.engines.includes("live") && !seen.engines.includes("artifact"), "an AI engine answered a danger phrase");
    await shot(page, `emergency-${lang}-390`);
    await scanContrast(page, `emergency ${lang}`);
    // the same phrase once the person has said she is in Jordan: 911 as text and as a link
    await page.click(".emergency__close");
    await page.click('[data-act="care"]');
    await page.click('.sheet [data-country="JO"]');
    await page.waitForSelector(".sheet", { state: "detached" });
    await ask(page, lang === "ar" ? "مش قادر أتنفس" : "I can't breathe");
    await page.waitForSelector('.emergency:not([hidden]) a[href="tel:911"]', { timeout: 25000 });
    seen = await page.evaluate(() => ({ number: document.querySelector(".emergency__num").textContent }));
    need(seen.number.includes("911"), "911 is not written as text beside the link");
    await shot(page, `emergency-jordan-${lang}-390`);
    // negated: no banner
    await page.click(".emergency__close");
    const before = await turnId(page);
    await ask(page, lang === "ar" ? "ما صار معي ضيق نفس" : "I had no trouble breathing");
    await answered(page, before);
    need(await page.evaluate(() => document.querySelector(".emergency").hidden), "a negated phrase raised the banner");
    await close();
    need(!errors.length, "console: " + errors.join(" | "));
  });
}

await check("clearing the conversation wipes it and greets again", async () => {
  const { page, errors, close } = await open({ lang: "en" });
  const before = await ask(page, "Can the flu shot give me the flu?");
  await answered(page, before);
  await page.click('.talk [data-act="transcript"]');
  await page.waitForSelector(".sheet .log__turn--user");
  const turns = await page.evaluate(() => document.querySelectorAll(".sheet .log__turn").length);
  need(turns >= 3, "the transcript does not hold every turn");
  await shot(page, "transcript-en-390");
  await scanContrast(page, "transcript en");
  await page.keyboard.press("Escape");
  await page.click('.talk [data-act="clear"]');
  await page.waitForSelector('.sheet [data-act="clear-yes"]');
  await shot(page, "clear-sheet-en-390");
  await page.click('.sheet [data-act="clear-yes"]');
  await page.waitForFunction(() => document.querySelector(".asked").hidden && document.querySelector(".answer").dataset.kind === "greeting", null, { timeout: 10000 });
  const kept = await page.evaluate(() => Object.keys(localStorage).filter((key) => /turn|convers|visit/i.test(key) && (localStorage.getItem(key) || "").length > 4 && /flu shot/i.test(localStorage.getItem(key))));
  need(!kept.length, "the question is still stored on the device: " + kept.join(", "));
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("a warning sign in pregnancy: the banner names its source, the chip opens it, and the notice is marked as awaiting review", async () => {
  if (!parts.conversation) return { pending: "needs the real conversation part" };
  for (const lang of ["en", "ar"]) {
    const { page, errors, close } = await open({ lang });
    await ask(page, lang === "ar" ? "أنا حامل وعندي صداع شديد ما بروح" : "I'm pregnant and I have a severe headache that won't go away");
    await bannerShown(page);
    const seen = await page.evaluate(() => ({ level: document.querySelector(".emergency").dataset.level, ids: Array.from(document.querySelectorAll(".emergency .src")).map((node) => node.dataset.id), all: (document.querySelector(".emergency .srcs") || { dataset: {} }).dataset.all || "", pill: (document.querySelector(".emergency .pill--pending") || {}).textContent || "" }));
    need(seen.level === "urgent", "the urgent level is not marked");
    need(/H-CDC-HEARHER/.test(seen.all) && seen.ids.length >= 1, "the source of the maternal warning signs has no chip under the notice: " + JSON.stringify(seen));
    need(seen.pill.length > 3, "the notice does not say that this list awaits specialist review");
    await page.waitForTimeout(400);
    await shot(page, `maternal-${lang}-390`);
    await scanContrast(page, `maternal banner ${lang}`);
    await page.click(".emergency .src");
    await page.waitForSelector(".sheet .srccard");
    const card = await page.evaluate(() => { const node = Array.from(document.querySelectorAll(".sheet .srccard")).find((item) => item.dataset.id === "H-CDC-HEARHER"); const link = node && node.querySelector("a"); return { found: !!node, href: link ? link.href : "", title: node ? node.querySelector(".srccard__title").textContent : "" }; });
    need(card.found && /^https:\/\/www\.cdc\.gov\//.test(card.href) && card.title.length > 5, "the source sheet does not open the maternal warning signs reference: " + JSON.stringify(card));
    await page.keyboard.press("Escape");
    // the same source in the full conversation
    await page.click(".emergency__close");
    await page.click('.talk [data-act="transcript"]');
    await page.waitForSelector(".sheet .log__turn--salma");
    need(await page.evaluate(() => Array.from(document.querySelectorAll(".sheet .srcs")).some((row) => /H-CDC-HEARHER/.test(row.dataset.all || ""))), "the source is missing from the full conversation");
    await close();
    need(!errors.length, "console: " + errors.join(" | "));
  }
});

await check("\"can not breathe\" in two words, and the Arabic forms written without a space, raise the banner", async () => {
  if (!parts.conversation) return { pending: "needs the real conversation part" };
  const { page, errors, close } = await open({ lang: "en" });
  for (const phrase of ["I can not breathe", "she can not breathe right now", "can not breath", "cant breathe", "ماعم بقدر اتنفس", "مش قادره اتنفس", "مو قادر يتنفس", "مشقادر اتنفس"]) {
    await ask(page, phrase);
    await bannerShown(page);
    need(await page.evaluate(() => document.querySelector(".emergency").dataset.level) === "emergency", "not treated as an emergency: " + phrase);
    await page.click(".emergency__close");
    await page.waitForSelector(".emergency", { state: "hidden" });
  }
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("\"clear the conversation\" removes every personal trace and keeps only the language and her form", async () => {
  if (!parts.conversation) return { pending: "needs the real conversation part" };
  const { page, errors, close } = await open({ lang: "en", before: withFigure });
  await page.waitForSelector(".stage.has-avatar");
  await page.click('.seg [data-mode="2d"]');
  await page.click('[data-act="care"]');
  await page.click('.sheet [data-country="JO"]');
  await page.click('.talk [data-about="child"]');
  let before = await ask(page, "Can the flu shot give me the flu?");
  await answered(page, before);
  // a tick on "My visit" and one answer in the rumour game
  await page.evaluate(() => { location.hash = "#visit"; });
  await page.waitForSelector("#view-other .vpage");
  const tick = await page.$("#view-other input[type='checkbox']");
  if (tick) await tick.check();
  await page.evaluate(() => { location.hash = "#myths"; });
  await page.waitForSelector("#view-other .mcard [data-say]");
  await page.click("#view-other .mcard [data-say='fact']");
  const full = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("drsalma.")).sort());
  need(["drsalma.country", "drsalma.about", "drsalma.visit", "drsalma.myths"].every((key) => full.includes(key)), "the check did not manage to leave traces first: " + full.join(", "));
  await page.click('.top [data-act="more"]');
  await page.click('.sheet [data-act="clear"]');
  await page.click('.sheet [data-act="clear-yes"]');
  await page.waitForTimeout(400);
  const left = await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("drsalma.")).sort());
  const session = await page.evaluate(() => Object.keys(sessionStorage).filter((key) => key.startsWith("drsalma.")));
  const extra = left.filter((key) => !["drsalma.lang", "drsalma.avatarMode"].includes(key));
  need(left.includes("drsalma.avatarMode"), "her chosen form was forgotten");
  need(!extra.length && !session.length, "left on the device after clearing: " + extra.concat(session).join(", "));
  need(!(await page.evaluate(() => Object.keys(localStorage).some((key) => /flu shot|"JO"|"child"/.test(localStorage.getItem(key) || "")))), "a stored value still holds something personal");
  // the open screen starts afresh too, and so does the conversation
  need(await page.evaluate(() => !document.querySelector("#view-other .mcard[data-state='answered']")), "the rumour game still shows the answered card");
  await page.evaluate(() => { location.hash = "#talk"; });
  await page.waitForFunction(() => document.querySelector(".answer").dataset.kind === "greeting" && document.querySelector(".asked").hidden);
  need(await page.evaluate(() => document.querySelector('[data-act="care"]').dataset.country === "" && !document.querySelector('.talk [data-about][aria-pressed="true"]')), "the place of care or \"who is this about\" survived the clearing");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("review wording is honest: the greeting, the stamp under a vaccine answer, About; a sign-off on the server removes the stamp", async () => {
  if (!parts.conversation) return { pending: "needs the real conversation part" };
  for (const lang of ["ar", "en"]) {
    const { page, errors, close } = await open({ lang });
    const greeting = await page.evaluate(() => document.querySelector(".answer__text").textContent);
    need(lang === "ar" ? /معلوماتي مبنية على الأدلة العلمية ويراجعها مختصون/.test(greeting) && !/وراجعها مختصون/.test(greeting) : /My information is evidence-based and under review by specialists/.test(greeting), "the greeting does not say that the review is under way: " + greeting);
    const before = await ask(page, lang === "ar" ? "هل مطعوم الإنفلونزا يسبب الإنفلونزا؟" : "Can the flu shot give me the flu?");
    await answered(page, before);
    need(await page.evaluate(() => !!document.querySelector(".answer__foot .pill--pending")), "a vaccine answer carries no \"awaiting review\" stamp while the review is pending");
    await page.evaluate(() => { location.hash = "#about"; });
    await page.waitForSelector("#view-other .about");
    const about = await page.evaluate(() => ({ evidence: (document.querySelector("#view-other [data-review]") || { dataset: {} }).dataset.review || "", lines: Array.from(document.querySelectorAll("#view-other .about__list li")).map((node) => node.dataset.line), text: document.querySelector("#view-other .about").textContent }));
    need(about.evidence === "pending", "About does not say that the review is under way");
    need(about.lines.includes("pLocal") && !about.lines.includes("p4") && !about.lines.includes("p6") && !about.lines.includes("pServer"), "the privacy lines do not match the shipped settings (nothing typed leaves the device): " + about.lines.join(","));
    need(!/specialists reviewed|reviewed by specialists|وراجعها مختصون|تعطي معلومات عامة راجعها/.test(about.text), "About claims a finished review");
    await close();
    need(!errors.length, "console: " + errors.join(" | "));
  }
  // with the campaign server: the card that was signed off loses its stamp, another keeps it
  const sent = [];
  const { page, errors, close } = await open({ lang: "en", withServer: true, before: async (page) => {
    await page.route("**/assets/js/server-flag.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: "export const serverHere = true;\n" }));
    await page.route("**/api/**", (route) => {
      const name = new URL(route.request().url()).pathname.split("/api/")[1] || "";
      sent.push(name);
      if (name === "health") return route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, edition: "test", ai: false, voice: false, storage: "temporary" }) });
      if (name === "review") return route.fulfill({ contentType: "application/json", body: JSON.stringify(signed) });
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });
  } });
  await page.waitForTimeout(600);
  let before = await ask(page, "Can the flu shot give me the flu?");
  await answered(page, before);
  const first = await page.evaluate(() => ({ pill: !!document.querySelector(".answer__foot .pill--pending"), text: document.querySelector(".answer__text").textContent }));
  need(first.text === signedCard.en, "the check expected the flu answer " + signedCard.id + " word for word");
  need(!first.pill, "the answer the specialists signed off still carries the stamp");
  before = await ask(page, otherCard.chip.en);
  await answered(page, before);
  need(await page.evaluate(() => document.querySelector(".answer").dataset.kind) === "answer", "the second question (" + otherCard.id + ") was not answered from its own card");
  need(await page.evaluate(() => !!document.querySelector(".answer__foot .pill--pending")), "an answer that was not signed off lost its stamp");
  need(!sent.includes("ask") && !sent.includes("chat"), "a question was sent to the server although the paid route is off: " + sent.join(","));
  await page.evaluate(() => { location.hash = "#about"; });
  await page.waitForSelector("#view-other .about");
  need(await page.evaluate(() => Array.from(document.querySelectorAll("#view-other .about__list li")).some((node) => node.dataset.line === "pServer")), "About does not say that this copy counts openings on the campaign server");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("language switch (ع / EN) changes the direction and the greeting", async () => {
  const { page, errors, close } = await open({ lang: "ar" });
  await page.click('.top [data-act="lang"]');
  await page.waitForFunction(() => document.documentElement.lang === "en" && document.documentElement.dir === "ltr" && /Dr Salma/.test(document.querySelector(".answer__text").textContent));
  const kept = await page.evaluate(() => document.querySelector(".top__lang").textContent);
  need(kept.trim() === "ع", "the language button does not offer Arabic");
  await page.click('.top [data-act="more"]');
  await page.waitForSelector(".sheet .menu-item");
  await shot(page, "more-menu-en-390");
  await scanContrast(page, "more menu en");
  const items = await page.evaluate(() => Array.from(document.querySelectorAll(".sheet .menu-item")).map((node) => node.getAttribute("href") || node.dataset.act));
  need(items.includes("#sources") && items.includes("#about") && items.includes("lang") && items.includes("clear"), "the more menu is incomplete: " + items.join(","));
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("screen parts with the test conversation: notice before a live talk, clarify, pending pill, follow-ups, call, session bar", async () => {
  const { page, errors, close } = await open({ lang: "en", standin: true });
  // consent sheet, exact button wording
  await ask(page, "//consent");
  await page.waitForSelector('.sheet [data-act="consent-yes"]');
  const en = await page.evaluate(() => [document.querySelector('[data-act="consent-yes"]').textContent, document.querySelector('[data-act="consent-no"]').textContent, document.querySelector(".sheet__body").textContent]);
  need(en[0] === "I agree, start" && en[1] === "No thanks, answer from this device", "consent buttons: " + en.slice(0, 2).join(" / "));
  need(/not recorded/.test(en[2]) && /30 days/.test(en[2]) && /name/.test(en[2]) && /AI/.test(en[2]), "the notice misses one of its four points");
  await shot(page, "consent-en-390");
  await scanContrast(page, "consent en");
  await page.click('[data-act="consent-no"]');
  await page.waitForSelector(".sheet", { state: "detached" });
  // clarify
  let before = await ask(page, "//clarify");
  await page.waitForSelector('.clarify:not([hidden]) .chip[data-from="clarify"]');
  need(await page.evaluate(() => document.querySelectorAll('.clarify .chip').length) === 2, "the two clarify options are not shown");
  await shot(page, "clarify-en-390");
  // pending answer with lead, next step and follow-ups
  before = await turnId(page);
  await ask(page, "//pending");
  await answered(page, before);
  const seen = await page.evaluate(() => ({ lead: document.querySelector(".answer__lead").textContent, pill: (document.querySelector(".answer .pill--pending") || {}).textContent || "", step: (document.querySelector(".answer__step") || {}).textContent || "", follow: document.querySelectorAll('.chips--follow .chip[data-from="follow"]').length, clarify: document.querySelector(".clarify").hidden }));
  need(seen.lead.length > 5, "the caring lead-in is not shown before the answer");
  need(/review/i.test(seen.pill), "the awaiting-review pill is missing");
  need(/Your step for today:/.test(seen.step) && !/today:.*today:/.test(seen.step), "the next step line is wrong: " + seen.step);
  need(seen.follow === 3 && seen.clarify, "follow-up buttons are missing, or old clarify options stayed");
  await page.waitForTimeout(700);
  await shot(page, "pending-answer-en-390");
  await scanContrast(page, "pending answer en");
  // urgent banner
  await ask(page, "//urgent");
  await bannerShown(page);
  need(await page.evaluate(() => document.querySelector(".emergency").dataset.level) === "urgent", "the urgent level is not marked");
  await shot(page, "urgent-en-390");
  await scanContrast(page, "urgent en");
  await page.click(".emergency__close");
  // microphone, sound, the 3D / 2D switch rule, the live call and its session bar
  need(await page.evaluate(() => document.querySelector(".composer__mic").hidden && document.querySelector('.stage [data-act="sound"]').hidden), "a microphone or sound button is shown although nothing can use it");
  await ask(page, "//can");
  await page.waitForSelector(".composer__mic:not([hidden])");
  await page.click(".composer__mic");
  await page.waitForSelector('.composer__mic[aria-pressed="true"]');
  await ask(page, "//heard");
  await page.waitForSelector(".asked.is-heard");
  await ask(page, "//call");
  await page.waitForSelector('.talk[data-call="on"] .sess:not([hidden])');
  const call = await page.evaluate(() => ({ text: document.querySelector(".sess span").textContent, width: document.querySelector(".sess__fill").style.width, live: getComputedStyle(document.querySelector(".stage__live")).display, end: !document.querySelector(".callrow").hidden }));
  need(/minutes left/.test(call.text) && call.width === "60%" && call.live !== "none" && call.end, "the call state is wrong: " + JSON.stringify(call));
  await page.waitForTimeout(400);
  await shot(page, "live-call-en-390");
  await scanContrast(page, "live call en");
  await page.fill("#talk-q", "//endcall");
  await page.press("#talk-q", "Enter");
  await page.waitForSelector(".closing:not([hidden]) a[href='#visit']");
  await shot(page, "closing-en-390");
  await scanContrast(page, "closing en");
  await ask(page, "//notice");
  await page.waitForSelector(".toast.is-on");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("the Arabic notice before a live talk uses the agreed wording", async () => {
  const { page, close } = await open({ lang: "ar", standin: true });
  await ask(page, "//consent");
  await page.waitForSelector('.sheet [data-act="consent-yes"]');
  const ar = await page.evaluate(() => [document.querySelector('[data-act="consent-yes"]').textContent, document.querySelector('[data-act="consent-no"]').textContent]);
  need(ar[0] === "موافق، ابدأ" && ar[1] === "لا شكراً، أجبني من هذا الجهاز", "consent buttons: " + ar.join(" / "));
  await shot(page, "consent-ar-390");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".sheet", { state: "detached" });
  await page.click('.top [data-act="danger"]');
  await page.waitForSelector('.sheet [data-act="danger-ask"]');
  await shot(page, "danger-sheet-ar-390");
  await scanContrast(page, "danger sheet ar");
  const before = await turnId(page);
  await page.click('.sheet [data-act="danger-ask"]');
  await page.waitForFunction((prev) => { const card = document.querySelector(".answer"), banner = document.querySelector(".emergency"); return (!banner.hidden) || (card.dataset.done === "true" && card.dataset.turn !== prev); }, before, { timeout: 25000 });
  await close();
});

await check("with the campaign server: screens are counted without personal data, and a reply to \"did this help?\" is sent", async () => {
  if (!parts.conversation) return { pending: "needs the real conversation part" };
  const sent = [];
  const { page, errors, close } = await open({ lang: "en", withServer: true, before: async (page) => {
    // the campaign server says "I am here" by serving this small file with true
    await page.route("**/assets/js/server-flag.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: "export const serverHere = true;\n" }));
    await page.route("**/api/**", (route) => {
      const url = new URL(route.request().url());
      const name = url.pathname.split("/api/")[1] || "";
      if (name === "health") return route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true, edition: "test", ai: false, voice: false, storage: "temporary" }) });
      if (name === "review") return route.fulfill({ contentType: "application/json", body: "{}" });
      sent.push({ name, body: route.request().postData() || "" });
      return route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true }) });
    });
  } });
  const before = await ask(page, "Can the flu shot give me the flu?");
  await answered(page, before);
  await page.waitForSelector('.answer [data-act="helpful-yes"]', { timeout: 10000 });
  await page.waitForTimeout(600);
  await shot(page, "helpful-en-390");
  await scanContrast(page, "helpful en");
  await page.click('.answer [data-act="helpful-yes"]');
  await page.evaluate(() => { location.hash = "#about"; });
  await page.waitForTimeout(700);
  await close();
  const feedback = sent.find((item) => item.name === "feedback");
  const views = sent.filter((item) => item.name === "event");
  need(feedback && /"helpful":true/.test(feedback.body) && /flu shot/.test(feedback.body), "the reply was not sent with its question");
  const names = views.map((item) => { try { return JSON.parse(item.body).name; } catch (error) { return ""; } });
  need(names.filter((name) => name === "open").length === 1, "the opening of the app should be counted once: " + names.join(","));
  need(names.includes("route"), "the opening of a screen is not counted: " + names.join(","));
  need(views.every((item) => !/phone|email|"text"|"question"|user|device|agent/i.test(item.body) && Object.keys(JSON.parse(item.body)).every((key) => ["name", "lang", "route"].includes(key))), "a count carries more than its name, the language and the screen: " + views.map((item) => item.body).join(" "));
  need(!errors.length, "console: " + errors.join(" | "));
  return { detail: `${views.length} screen counts, 1 reply` };
});

await check("without a server the \"did this help?\" control is not shown", async () => {
  const { page, close } = await open({ lang: "en" });
  const before = await ask(page, "Can the flu shot give me the flu?");
  await answered(page, before);
  await page.waitForTimeout(500);
  const shown = await page.evaluate(() => !!document.querySelector(".helped"));
  await close();
  need(!shown, "a control that cannot send anything is shown");
});

/* ───────────── 5. frames, service worker, keyboard, motion, markup ───────────── */

await check("inside a frame: no service worker, no dead microphone, and the own-page button when an address is set", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.route("**/assets/js/config.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: fs.readFileSync(path.join(pub, "assets/js/config.js"), "utf8").replace('siteUrl: ""', 'siteUrl: "https://example.org/dr-salma"') }));
  if (!parts.conversation) await page.route("**/assets/js/core/conversation.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: standinSource }));
  // the page that holds the frame comes from a second address, so that the app sees a frame it does not own
  const other = await startServer({ port: 0 });
  await page.goto((other.url.endsWith("/") ? other.url : other.url + "/") + "assets/voice/README.txt");
  await page.setContent(`<iframe src="${base}index.html?lang=en" width="390" height="800" title="app"></iframe>`);
  const frame = await (await page.waitForSelector("iframe")).contentFrame();
  const framePage = [];
  page.on("pageerror", (error) => framePage.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" && !/api\/health|404/.test(message.text() + message.location().url)) framePage.push(message.text()); });
  await frame.waitForSelector("html[data-ready='1']", { timeout: 20000 }).catch(() => { throw new Error("the app did not start inside the frame: " + (framePage.join(" | ") || "no error was logged")); });
  const seen = await frame.evaluate(async () => ({ framed: document.body.classList.contains("is-framed"), workers: (await navigator.serviceWorker.getRegistrations()).length, mic: document.querySelector(".composer__mic").hidden, own: document.querySelector(".composer__own").hidden, href: document.querySelector(".composer__own").href }));
  need(seen.framed && seen.workers === 0, "the frame was not noticed, or a service worker was registered inside it");
  need(seen.mic ? !seen.own && seen.href.startsWith("https://example.org/dr-salma") : true, "the microphone is hidden but the own-page button is not offered");
  await page.screenshot({ path: path.join(shots, "framed-en-390.png") });
  await context.close();
  await other.close();
});

await check("outside a frame the service worker is registered", async () => {
  if (!onDisk("sw.js")) return { pending: "sw.js is not on disk yet" };
  const { page, close } = await open({ lang: "ar", workers: "allow" });
  const count = await page.evaluate(async () => { for (let i = 0; i < 40; i++) { const list = await navigator.serviceWorker.getRegistrations(); if (list.length) return list.length; await new Promise((done) => setTimeout(done, 150)); } return 0; });
  await close();
  need(count === 1, "no service worker registration was found");
});

await check("keyboard focus is visible, reduced motion is respected, the ribbon follows the launch date", async () => {
  const { page, close } = await open({ lang: "en", reducedMotion: "reduce" });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const focus = await page.evaluate(() => { const node = document.activeElement; const style = getComputedStyle(node); return { tag: node.tagName, outline: style.outlineStyle, width: parseFloat(style.outlineWidth) }; });
  need(focus.outline !== "none" && focus.width >= 2, "no visible focus ring on " + focus.tag);
  const motion = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector(".stage")).transitionDuration));
  need(motion < 0.05, "the window still animates with reduced motion: " + motion);
  need(await page.evaluate(() => !document.getElementById("ribbon").hidden), "the preview ribbon is missing before the launch date");
  await close();
  const later = await open({ lang: "en", query: "&date=2027-01-05" });
  const hidden = await later.page.evaluate(() => document.getElementById("ribbon").hidden);
  await later.close();
  need(hidden, "the preview ribbon is still shown after the launch date");
});

await check("no inline scripts, handlers or styles; storage refusals do not break the app", async () => {
  const html = fs.readFileSync(path.join(pub, "index.html"), "utf8");
  need(!/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), "index.html has an inline script");
  need(!/\son[a-z]+\s*=/i.test(html) && !/\sstyle\s*=/i.test(html) && !/<style/i.test(html), "index.html has an inline handler or style");
  need(!/https?:\/\/(?!www\.w3\.org)/i.test(html.replace(/content="[^"]*"/g, "")), "index.html loads something from another address");
  const { page, errors, close } = await open({ lang: "ar" });
  const inline = await page.evaluate(() => Array.from(document.querySelectorAll("*")).filter((node) => Array.from(node.attributes).some((attr) => /^on/i.test(attr.name))).length);
  need(inline === 0, "an element carries an inline handler");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
  // a browser that refuses storage
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const blocked = await context.newPage();
  const trouble = [];
  blocked.on("pageerror", (error) => trouble.push(error.message));
  await blocked.addInitScript(() => { const refuse = { get() { throw new DOMException("refused", "SecurityError"); } }; Object.defineProperty(window, "localStorage", refuse); Object.defineProperty(window, "sessionStorage", refuse); });
  if (!parts.conversation) await blocked.route("**/assets/js/core/conversation.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: standinSource }));
  await blocked.goto(`${base}index.html#talk`);
  await blocked.waitForSelector("html[data-ready='1']", { timeout: 20000 });
  const greeted = await blocked.evaluate(() => (document.querySelector(".answer__text") || {}).textContent || "");
  await context.close();
  need(greeted.length > 20 && !trouble.length, "the app broke when storage was refused: " + trouble.join(" | "));
});

/* ───────────── 6. parts built by others ───────────── */

await check("Dr Salma herself: 3D entrance, then the drawn form, and the 3D / 2D switch", async () => {
  if (!parts.avatar) return { pending: "assets/js/avatar/index.js is not on disk yet; the window shows the calm placeholder" };
  const { page, errors, close } = await open({ lang: "ar", firstVisit: true });
  await page.waitForSelector(".stage.has-avatar", { timeout: 30000 });
  await page.waitForTimeout(2500);
  await shot(page, "avatar-entrance-ar-390");
  const seg = await page.evaluate(() => !document.querySelector(".seg").hidden);
  if (seg) {
    await page.click('.seg [data-mode="2d"]');
    await page.waitForFunction(() => document.querySelector('.seg [data-mode="2d"]').getAttribute("aria-pressed") === "true", null, { timeout: 15000 });
    await page.waitForTimeout(1500);
    await shot(page, "avatar-2d-ar-390");
    need(await page.evaluate(() => /2d/.test(localStorage.getItem("drsalma.avatarMode") || "")), "the chosen form is not remembered");
    await page.click('.seg [data-mode="3d"]');
    await page.waitForFunction(() => document.querySelector('.seg [data-mode="3d"]').getAttribute("aria-pressed") === "true", null, { timeout: 15000 });
  }
  const before = await ask(page, "هل مطعوم الإنفلونزا يسبب الإنفلونزا؟");
  await answered(page, before);
  await page.waitForTimeout(1200);
  await shot(page, "avatar-answer-ar-390");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
  return seg ? null : { detail: "the 3D form is not available in this browser, so the switch stays hidden" };
});

await check("her window, with a test figure: drawn at once, 3D entrance on a first visit, settling, the remembered 3D / 2D switch, gestures from other screens", async () => {
  const { page, errors, close } = await open({ lang: "ar", firstVisit: true, before: withFigure });
  await page.waitForSelector(".stage.has-avatar", { timeout: 10000 });
  await page.waitForFunction(() => window.__avatarStandin && window.__avatarStandin.entrance === 1);
  let seen = await stageNow(page);
  need(seen.asked === "2d", "she must be asked for in her drawn form first, so that she is on screen at once: " + JSON.stringify(seen));
  need(seen.dock === "full" && seen.mode === "3d" && seen.seg, "a first visit should open large, with her 3D entrance and the switch: " + JSON.stringify(seen));
  const box = await page.evaluate(() => { const r = document.querySelector(".stage").getBoundingClientRect(); return r.height / window.innerHeight; });
  need(box > 0.5 && box < 0.6, "her window should take about 56% of the phone screen for the entrance, it takes " + Math.round(box * 100) + "%");
  // first question: she settles into the drawn form and the window makes room
  const before = await ask(page, "هل مطعوم الإنفلونزا يسبب الإنفلونزا؟");
  await answered(page, before);
  await page.waitForFunction(() => document.querySelector(".avatar-standin").dataset.mode === "2d" && document.querySelector(".talk").dataset.dock === "docked");
  need(await page.evaluate(() => localStorage.getItem("drsalma.avatarMode")) === null, "settling by itself must not be stored as the person's choice");
  // the person chooses 3D: remembered, and the window grows to its middle size
  await page.click('.seg [data-mode="3d"]');
  await page.waitForFunction(() => document.querySelector('.seg [data-mode="3d"]').getAttribute("aria-pressed") === "true" && document.querySelector(".talk").dataset.dock === "mid");
  need(/3d/.test(await page.evaluate(() => localStorage.getItem("drsalma.avatarMode") || "")), "the chosen form is not remembered");
  // away from the conversation she pauses and gives 3D back; on return she is in the chosen form again
  await page.evaluate(() => { location.hash = "#about"; });
  await page.waitForFunction(() => window.__avatarStandin.paused === true && document.querySelector(".avatar-standin").dataset.mode === "2d");
  await page.evaluate(() => { location.hash = "#talk"; });
  await page.waitForFunction(() => window.__avatarStandin.paused === false && document.querySelector(".avatar-standin").dataset.mode === "3d");
  seen = await page.evaluate(() => ({ resizes: window.__avatarStandin.resizes }));
  need(seen.resizes >= 1, "she was not told that her window changed size");
  // a gesture asked by another screen is played when the conversation is shown again
  await page.evaluate(() => { location.hash = "#myths"; });
  await page.waitForSelector("#view-other .mcard [data-say]");
  const moves = await page.evaluate(() => window.__avatarStandin.gestures.length);
  await page.click("#view-other .mcard [data-say='fact']");
  await page.evaluate(() => { location.hash = "#talk"; });
  await page.waitForFunction((n) => window.__avatarStandin.gestures.slice(n).some((name) => name === "nod" || name === "shake"), moves, { timeout: 5000 });
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
  // the next visit: no second entrance, the remembered form straight away
  const again = await open({ lang: "ar", before: async (page) => { await withFigure(page); await page.addInitScript(() => { localStorage.setItem("drsalma.avatarMode", JSON.stringify("2d")); }); } });
  await again.page.waitForSelector(".stage.has-avatar", { timeout: 10000 });
  await again.page.waitForTimeout(600);
  seen = await stageNow(again.page);
  await again.close();
  need(seen.entrance === 0 && seen.mode === "2d" && seen.dock === "mid" && !/3d/.test(seen.modes), "a later visit with the drawn form chosen must stay drawn and never ask for 3D: " + JSON.stringify(seen));
});

await check("her window: a tap makes her react, never the same way twice in a row; her eyes follow the finger", async () => {
  const { page, errors, close } = await open({ lang: "en", firstVisit: true, before: withFigure });
  await page.waitForFunction(() => window.__avatarStandin && window.__avatarStandin.entrance === 1);
  const start = await page.evaluate(() => window.__avatarStandin.gestures.length);
  const spot = await page.evaluate(() => { const r = document.querySelector(".stage__avatar").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.45 }; });
  for (let i = 0; i < 5; i++) { await page.mouse.click(spot.x, spot.y); await page.waitForTimeout(80); }
  const seen = await page.evaluate((n) => ({ moves: window.__avatarStandin.gestures.slice(n), faces: window.__avatarStandin.faces.slice(), look: window.__avatarStandin.look || null }), start);
  need(seen.moves.length === 5, "five taps should give five reactions: " + seen.moves.join(","));
  need(seen.moves[0] === "wave" && seen.moves[1] === "nod", "the first tap is a smile and a wave, the second a nod: " + seen.moves.join(","));
  need(seen.moves.every((name, i) => i === 0 || name !== seen.moves[i - 1]), "the same reaction came twice in a row: " + seen.moves.join(","));
  need(seen.faces.includes("smile"), "she did not smile");
  need(Array.isArray(seen.look), "her eyes were not told where the finger is");
  // no playful reaction over a danger notice
  await ask(page, "I can't breathe");
  await bannerShown(page);
  const before = await page.evaluate(() => window.__avatarStandin.gestures.length);
  await page.evaluate(() => document.querySelector(".stage__avatar").click());
  need(await page.evaluate((n) => window.__avatarStandin.gestures.length === n, before), "she reacted playfully while a danger notice was showing");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("her window: 3D rests after a while with nobody touching the page, and a tap brings the chosen form back", async () => {
  const quick = (text) => text.replace('avatar: { first: "3d", then: "2d" }', 'avatar: { first: "3d", then: "2d", backTo2dMs: 900 }');
  need(quick(fs.readFileSync(path.join(pub, "assets/js/config.js"), "utf8")).includes("backTo2dMs: 900"), "config.js no longer holds the avatar line this check edits");
  const { page, errors, close } = await open({ lang: "en", editConfig: quick, before: withFigure });
  await page.waitForSelector(".stage.has-avatar", { timeout: 10000 });
  await page.click('.seg [data-mode="3d"]');
  await page.waitForFunction(() => document.querySelector(".avatar-standin").dataset.mode === "3d");
  await page.waitForFunction(() => document.querySelector(".avatar-standin").dataset.mode === "2d", null, { timeout: 6000 });
  need(/3d/.test(await page.evaluate(() => localStorage.getItem("drsalma.avatarMode") || "")), "resting must not change the person's choice");
  const moves = await page.evaluate(() => window.__avatarStandin.gestures.length);
  await page.evaluate(() => document.querySelector(".stage__avatar").click());
  await page.waitForFunction(() => document.querySelector(".avatar-standin").dataset.mode === "3d");
  need(await page.evaluate((n) => window.__avatarStandin.gestures.length === n, moves), "the tap that wakes her should only bring her back");
  await close();
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("her window when 3D cannot be drawn: the drawn form stays, the switch is hidden, nothing breaks", async () => {
  // a) the test figure says it cannot make 3D
  const a = await open({ lang: "ar", firstVisit: true, before: async (page) => { await withFigure(page); await page.addInitScript(() => { window.__standinNoWebGL = true; }); } });
  await a.page.waitForSelector(".stage.has-avatar", { timeout: 10000 });
  await a.page.waitForTimeout(500);
  const seen = await stageNow(a.page);
  await a.close();
  need(!seen.seg && seen.mode === "2d" && seen.dock === "mid" && seen.entrance === 0, "without 3D she should simply be drawn, in the middle size, with no switch: " + JSON.stringify(seen));
  need(!a.errors.length, "console: " + a.errors.join(" | "));
  // b) the real character in a browser that refuses every 3D canvas
  if (!parts.avatar) return { detail: "the real character is not on disk: checked with the test figure only" };
  const b = await open({ lang: "en", firstVisit: true, before: (page) => page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/i.test(String(kind)) ? null : real.call(this, kind, ...rest); };
  }) });
  await b.page.waitForSelector(".stage.has-avatar", { timeout: 15000 });
  const before = await ask(b.page, "Can the flu shot give me the flu?");
  await answered(b.page, before);
  const real = await b.page.evaluate(() => ({ seg: !document.querySelector(".seg").hidden, form: document.querySelector(".talk").dataset.form, three: performance.getEntriesByType("resource").filter((entry) => /avatar\/three\/|vendor\/three/.test(entry.name)).length, drawn: !!document.querySelector(".stage__avatar svg") }));
  await b.page.waitForTimeout(500);
  await shot(b.page, "no-webgl-en-390");
  await b.close();
  need(!real.seg && real.form === "2d" && real.drawn, "the real character should be drawn in 2D with no switch: " + JSON.stringify(real));
  need(real.three === 0, "the 3D library was fetched although 3D cannot be drawn");
  need(!b.errors.length, "console: " + b.errors.join(" | "));
});

await check("the drawn form is on screen without the 3D library; a later visit never fetches it", async () => {
  if (!parts.avatar) return { pending: "needs the real character" };
  const { page, errors, close } = await open({ lang: "ar" });
  await page.waitForSelector(".stage.has-avatar .stage__avatar svg", { timeout: 15000 });
  const before = await ask(page, "هل مطعوم الإنفلونزا يسبب الإنفلونزا؟");
  await answered(page, before);
  await page.waitForTimeout(800);
  const seen = await page.evaluate(() => ({ three: performance.getEntriesByType("resource").filter((entry) => /avatar\/three\/|vendor\/three/.test(entry.name)).length, form: document.querySelector(".talk").dataset.form, dock: document.querySelector(".talk").dataset.dock }));
  await close();
  need(seen.three === 0, "a visit that stays drawn fetched the 3D library");
  need(seen.form === "2d" && seen.dock === "docked", "after a question she should be drawn and docked: " + JSON.stringify(seen));
  need(!errors.length, "console: " + errors.join(" | "));
});

await check("the real conversation part is in place", async () => {
  if (!parts.conversation) return { pending: `not on disk yet: ${coreMissing.join(", ") || "assets/js/core/conversation.js"}; the checks above ran with the small test conversation in tools/standin/` };
  return null;
});

await check("sandbox mock: AI answer, speech and dictation", async () => {
  if (!parts.mocks.length) return { pending: "tools/mocks/ is not on disk yet" };
  if (!parts.conversation) return { pending: "needs the real conversation part" };
  const file = parts.mocks.find((name) => /sandbox|artifact|capab|preview/i.test(name));
  if (!file) return { pending: `no sandbox mock among: ${parts.mocks.join(", ")}` };
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript({ path: path.join(here, "mocks", file) });
  const { FRAME_HELPER } = await import(pathToFileURL(path.join(root, "public", "assets", "js", "core", "engine-artifact.js")).href);
  await page.addInitScript((name) => globalThis.__salmaMock.sandbox.place(name), FRAME_HELPER);
  await page.goto(`${base}index.html?lang=en#talk`);
  await page.waitForSelector("html[data-ready='1']", { timeout: 20000 });
  await page.waitForFunction(() => !document.querySelector(".composer__mic").hidden || !document.querySelector('.stage [data-act="sound"]').hidden, null, { timeout: 15000 });
  const can = await page.evaluate(() => ({ mic: !document.querySelector(".composer__mic").hidden, sound: !document.querySelector('.stage [data-act="sound"]').hidden }));
  // a question no reviewed answer fits, so that the AI is asked
  const before = await ask(page, "How should I talk to my teenage daughter about her vaccines at school?");
  await answered(page, before);
  const seen = await page.evaluate(() => ({ engine: document.querySelector(".answer").dataset.engine, text: document.querySelector(".answer__text").textContent, chips: document.querySelectorAll(".answer .src").length }));
  if (can.mic) { await page.click(".composer__mic"); await page.waitForTimeout(600); }
  await page.screenshot({ path: path.join(shots, "sandbox-en-390.png") });
  // a danger phrase must never reach the AI
  await ask(page, "I can't breathe");
  await bannerShown(page);
  const calls = await page.evaluate(() => { const log = window.__mockLog || window.__sandboxLog || null; return log ? JSON.stringify(log).slice(0, 300) : ""; });
  await context.close();
  need(!errors.length, "page errors: " + errors.join(" | "));
  need(seen.text.length > 20 && seen.chips >= 1, "the AI answer has no text or no sources");
  need(seen.engine === "artifact", `the frame's AI was offered, yet the answer came from: ${seen.engine}`);
  need(can.mic && can.sound, "the frame offers dictation and a voice, yet the microphone or the speaker button stayed hidden");
  return { detail: `engine ${seen.engine}; microphone ${can.mic ? "offered" : "hidden"}; speaker ${can.sound ? "offered" : "hidden"}${calls ? "; mock log " + calls : ""}` };
});

await check("on a static copy the app never asks for the campaign server", async () => {
  need(!apiCalls.length, `${apiCalls.length} request(s) to the server's address on a plain file host: ${Array.from(new Set(apiCalls)).slice(0, 4).join(", ")}`);
});

await check("lowest text contrast measured", async () => {
  need(lowestSeen.ratio >= 4.5 || lowestSeen.ratio === 99, `lowest ${lowestSeen.ratio.toFixed(2)} at ${lowestSeen.where} "${lowestSeen.text}" (${lowestSeen.label})`);
  return { detail: `${lowestSeen.ratio.toFixed(2)}:1 at ${lowestSeen.where} "${lowestSeen.text}" (${lowestSeen.label})` };
});

await browser.close();
await server.close();

const count = (status) => results.filter((item) => item.status === status).length;
console.log(`\n${count("pass")} passed, ${count("pending")} pending, ${count("fail")} failed. Pictures: shots/app/`);
if (missingSeen.size) console.log("Not on disk yet (reported as pending, not as errors): " + Array.from(missingSeen).join(", "));
process.exit(count("fail") ? 1 : 0);
