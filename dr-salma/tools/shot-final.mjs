// Takes phone-size pictures (390 x 844) of the finished app, in Arabic and English, for looking at every screen,
// pictures of the conversation screen on a wide window (1200 x 800), and the films, rumours, sharing and journey
// screens at 390 and 1280 px.
// What it does: opens the app from a plain file server, as a visitor who has been here before (so Dr Salma is in her
//   everyday drawn form), visits every screen, asks a question, raises a danger notice, opens a topic, the "more"
//   menu and the notice shown before a live conversation, and saves each as a picture in shots/final/. The
//   conversation screen is also taken at rest, while she listens, with an answer and with her window made small.
// What it costs: nothing. It runs on this computer only and contacts no other address.
// Use: node tools/shot-final.mjs
// The notice before a live conversation is shown with the test stand-in for the voice library (tools/mocks/) and a
// test copy of the settings in which the live conversation is on: in the shipped settings it is off and never shows.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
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
const pub = path.resolve(here, "..", "public");
const out = path.resolve(here, "..", "shots", "final");
fs.mkdirSync(out, { recursive: true });
for (const file of fs.readdirSync(out)) if (file.endsWith(".png")) fs.rmSync(path.join(out, file));

let topic = "";
let film = "", rumour = "";
try { const films = await import("../public/assets/data/videos.js"); film = films.videos.items.length ? films.videos.items[0].id : ""; } catch (error) { film = ""; }
try { const lib = await import("../public/assets/data/health.js"); rumour = (lib.health.rumours || []).length ? lib.health.rumours[0].id : "mf01"; } catch (error) { rumour = "mf01"; }
try { const lib = await import("../public/assets/data/health.js"); topic = lib.health.topics.length ? lib.health.topics[0].id : ""; } catch (error) { topic = ""; }

const server = await startServer({ port: 0 });
const base = server.url.endsWith("/") ? server.url : server.url + "/";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
const problems = [];
let taken = 0;

async function open(lang, { firstVisit = false, before = null, width = 390, height = 844 } = {}) {
  const phone = width < 800;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, serviceWorkers: "block", locale: lang === "ar" ? "ar-JO" : "en-GB" });
  const page = await context.newPage();
  page.on("console", (message) => { if (message.type() === "error") problems.push(`[${lang}] ${message.text().slice(0, 200)}`); });
  page.on("pageerror", (error) => problems.push(`[${lang}] page error: ${error.message}`));
  if (!firstVisit) await page.addInitScript(() => { try { localStorage.setItem("drsalma.met", "true"); } catch (error) { /* storage refused */ } });
  if (before) await before(page);
  await page.goto(`${base}index.html?lang=${lang}#talk`);
  await page.waitForSelector("html[data-ready='1']", { timeout: 20000 });
  await page.waitForSelector(".stage.has-avatar", { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  return { page, close: () => context.close() };
}
async function shot(page, name, wait = 500) {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: path.join(out, name + ".png") });
  taken++;
}
async function ask(page, text) {
  const before = await page.evaluate(() => (document.querySelector(".answer") || { dataset: {} }).dataset.turn || "");
  await page.fill("#talk-q", text);
  await page.press("#talk-q", "Enter");
  return before;
}
const answered = (page, before) => page.waitForFunction((prev) => { const card = document.querySelector(".answer"); return !!card && !card.hidden && card.dataset.done === "true" && card.dataset.turn !== prev; }, before, { timeout: 20000 });
async function go(page, hash) {
  await page.evaluate((h) => { location.hash = "#" + h; }, hash);
  await page.waitForFunction((h) => (h === "talk" ? !document.getElementById("view-talk").hidden : !document.getElementById("view-other").hidden && document.getElementById("view-other").textContent.trim().length > 5), hash, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
}

for (const lang of ["ar", "en"]) {
  // every screen
  {
    const { page, close } = await open(lang);
    await shot(page, `01-talk-${lang}`);
    let n = 2;
    for (const route of ["learn", topic ? "topic-" + topic : "", "journey", "myths", "visit", "sources", "about", "videos"].filter(Boolean)) {
      await go(page, route);
      const name = route.startsWith("topic-") ? "topic" : route;
      await shot(page, `${String(n).padStart(2, "0")}-${name}-${lang}`);
      if (["learn", "topic", "about", "journey"].includes(name)) { await page.screenshot({ path: path.join(out, `${String(n).padStart(2, "0")}-${name}-${lang}-whole.png`), fullPage: true }); taken++; }
      n++;
    }
    // the rumour game after a guess
    await go(page, "myths");
    await page.click("#view-other .mcard [data-say='rumour']");
    await shot(page, `10-myths-answered-${lang}`, 900);
    await close();
  }
  // films, rumours, sharing and the journey's two parts, on a phone and on a wide window
  for (const width of [390, 1280]) {
    const { page, close } = await open(lang, { width, height: width < 800 ? 844 : 800 });
    const tag = `${width}-${lang}`;
    await go(page, "videos");
    await page.waitForSelector(".vgrid .vcard, .vempty", { timeout: 15000 });
    await shot(page, `40-videos-${tag}`, 900);
    if (film) {
      await go(page, "video-" + film);
      await page.waitForSelector(".vone, .vempty-page", { timeout: 15000 });
      await shot(page, `41-video-${tag}`, 900);
    }
    await go(page, "myths");
    await page.click('#view-other .rmode [data-mode="browse"]').catch(() => {});
    await shot(page, `42-rumours-browse-${tag}`, 700);
    await page.click('#view-other .rmode [data-mode="play"]').catch(() => {});
    await go(page, "rumour-" + rumour);
    await shot(page, `43-rumour-one-${tag}`, 700);
    await page.click('#view-other .rone [data-act="explain"]').catch(() => {});
    await page.waitForFunction(() => !document.getElementById("view-talk").hidden && !!document.querySelector(".answer.answer--rumour[data-done='true']"), null, { timeout: 20000 }).catch(() => problems.push(`[${lang}] no correction in the conversation`));
    await page.evaluate(() => { const card = document.querySelector(".answer"); if (card) card.scrollIntoView({ block: "start" }); });
    await shot(page, `44-talk-correction-${tag}`, 1200);
    const share = await page.$('.answer [data-act="share-answer"]');
    if (share) {
      await share.click();
      await page.waitForSelector(".sheet .share__grid", { timeout: 8000 }).catch(() => {});
      await shot(page, `45-share-${tag}`, 900);
      await page.keyboard.press("Escape");
    }
    await go(page, "journey");
    await shot(page, `46-journey-${tag}`, 700);
    await go(page, "visit");
    await shot(page, `47-visit-${tag}`, 700);
    await close();
  }
  // a typed question with its answer, its sources, the more-menu
  {
    const { page, close } = await open(lang);
    const before = await ask(page, lang === "ar" ? "هل مطعوم الإنفلونزا آمن للحامل؟" : "Is the flu vaccine safe in pregnancy?");
    await answered(page, before);
    await shot(page, `11-answer-${lang}`, 1200);
    await page.screenshot({ path: path.join(out, `11-answer-${lang}-whole.png`), fullPage: true }); taken++;
    await page.click(".answer__tab");
    await page.waitForSelector(".sheet .srccard");
    await shot(page, `12-answer-sources-${lang}`, 700);
    await page.keyboard.press("Escape");
    await page.click('.top [data-act="more"]');
    await page.waitForSelector(".sheet .menu-item");
    await shot(page, `13-more-menu-${lang}`, 700);
    await page.keyboard.press("Escape");
    // a question from the health library
    const again = await ask(page, lang === "ar" ? "متى أراجع الطبيب إذا ارتفعت حرارة طفلي؟" : "When should I see a doctor for my child's fever?");
    await answered(page, again).catch(() => {});
    await shot(page, `14-answer-health-${lang}`, 1200);
    // a question beyond what she can state
    const far = await ask(page, lang === "ar" ? "كيف أجدد جواز السفر؟" : "How do I renew my passport?");
    await answered(page, far).catch(() => {});
    await shot(page, `15-answer-beyond-${lang}`, 1000);
    await close();
  }
  // a danger notice: place of care not said, then in Jordan; a warning sign in pregnancy
  {
    const { page, close } = await open(lang);
    await ask(page, lang === "ar" ? "ما عم بقدر اتنفس" : "I can not breathe");
    await page.waitForSelector(".emergency:not([hidden])", { timeout: 20000 });
    await shot(page, `16-emergency-${lang}`, 900);
    await page.click(".emergency__close");
    await page.click('[data-act="care"]');
    await page.waitForSelector('.sheet [data-country="JO"]');
    await shot(page, `17-place-of-care-${lang}`, 600);
    await page.click('.sheet [data-country="JO"]');
    await ask(page, lang === "ar" ? "ما عم بقدر اتنفس" : "I can not breathe");
    await page.waitForSelector('.emergency:not([hidden]) a[href="tel:911"]', { timeout: 20000 });
    await shot(page, `18-emergency-jordan-${lang}`, 900);
    await page.click(".emergency__close");
    await ask(page, lang === "ar" ? "أنا حامل وعندي صداع شديد ما بروح" : "I'm pregnant and I have a severe headache that won't go away");
    await page.waitForSelector(".emergency:not([hidden])", { timeout: 20000 });
    await shot(page, `19-urgent-pregnancy-${lang}`, 900);
    await page.click(".emergency__close");
    await page.click('.top [data-act="danger"]');
    await page.waitForSelector(".sheet");
    await shot(page, `20-danger-sheet-${lang}`, 700);
    await close();
  }
  // the notice before a live conversation (test settings: live on, test voice library)
  {
    const config = fs.readFileSync(path.join(pub, "assets/js/config.js"), "utf8").replace(/live:\s*\{\s*on:\s*false/, "live: { on: true").replace('voice: ""', 'voice: "test-voice"').replace('chat: ""', 'chat: "test-chat"');
    const { page, close } = await open(lang, { before: async (page) => {
      await page.addInitScript({ path: path.join(here, "mocks", "live-mock.js") });
      await page.route("**/assets/js/config.js", (route) => route.fulfill({ contentType: "text/javascript; charset=utf-8", body: config }));
    } });
    const mic = await page.$(".composer__mic:not([hidden])");
    if (mic) {
      await mic.click();
      const sheet = await page.waitForSelector('.sheet [data-act="consent-yes"]', { timeout: 8000 }).catch(() => null);
      if (sheet) await shot(page, `21-consent-${lang}`, 700);
      else problems.push(`[${lang}] the notice before a live conversation did not open`);
    } else problems.push(`[${lang}] no microphone button with the live conversation switched on in the test settings`);
    await close();
  }
  // the conversation screen, her window in each of its states: at rest, listening (the drawn figure is put in its
  // listening pose for the picture), with an answer, and small once a conversation is under way
  {
    const { page, close } = await open(lang);
    await shot(page, `23-talk-rest-${lang}`);
    await page.evaluate(() => { const fig = document.querySelector(".stage__avatar .s-fig"); if (fig) fig.setAttribute("data-state", "listening"); });
    await shot(page, `24-talk-listening-${lang}`, 1100);
    await page.evaluate(() => { const fig = document.querySelector(".stage__avatar .s-fig"); if (fig) fig.setAttribute("data-state", "idle"); });
    const before = await ask(page, lang === "ar" ? "هل مطعوم الإنفلونزا يسبب الإنفلونزا؟" : "Can the flu shot give me the flu?");
    await shot(page, `25-talk-asked-${lang}`, 250);
    await answered(page, before);
    await shot(page, `26-talk-answer-docked-${lang}`, 1500);
    await page.evaluate(() => { const fig = document.querySelector(".stage__avatar .s-fig"); if (fig) fig.setAttribute("data-state", "listening"); });
    await shot(page, `27-talk-docked-listening-${lang}`, 1100);
    const size = await page.evaluate(() => document.querySelector(".talk").dataset.dock + " " + document.querySelector(".talk").dataset.form);
    console.log(`conversation under way (${lang}): size and form ${size}`);
    await close();
  }
  // the same screen on a wide window: at rest, her wave after a press (her hand must stay clear of her name plate),
  // and with an answer; then a lower window, where the room for her is tightest
  for (const [height, tag] of [[800, "1200"], [640, "1200-low"]]) {
    const { page, close } = await open(lang, { width: 1200, height });
    await shot(page, `28-talk-${tag}-rest-${lang}`);
    await page.click(".s-avatar-tap").catch(() => {});
    await shot(page, `29-talk-${tag}-wave-${lang}`, 900);
    const before = await ask(page, lang === "ar" ? "هل مطعوم الإنفلونزا آمن للحامل؟" : "Is the flu vaccine safe in pregnancy?");
    await answered(page, before);
    await shot(page, `30-talk-${tag}-answer-${lang}`, 1500);
    await close();
  }
  // a first visit: her entrance (3D when this browser can draw it)
  {
    const { page, close } = await open(lang, { firstVisit: true });
    await shot(page, `22-first-visit-${lang}`, 2600);
    const form = await page.evaluate(() => document.querySelector(".talk").dataset.form + " " + document.querySelector(".talk").dataset.dock);
    console.log(`first visit (${lang}): form and size ${form}`);
    await close();
  }
}

await browser.close();
await server.close();
console.log(`${taken} pictures in shots/final/`);
if (problems.length) { console.log("Problems seen while taking them:"); for (const line of Array.from(new Set(problems))) console.log(" - " + line); }
process.exit(problems.length ? 1 : 0);
