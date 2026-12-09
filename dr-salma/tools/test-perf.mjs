// Measures how fast the app feels on a slowed-down phone.
// What it does: opens the app in a real browser with the network and the processor held back, in Arabic and English,
//   on two profiles ("mid phone" and "weak phone"), and times what a person waits for:
//     - the first screen: the header, the question field, her greeting in writing and her drawn figure;
//     - what was downloaded up to that moment and in all;
//     - the longest stretch in which the page could not react (a "long task");
//     - a tapped question button, a typed question, and a change of screen.
//   It prints a table and fails when a budget is broken. It also checks that the knowledge files are never asked
//   for before the first picture (her greeting in writing) and the 3D library never before the whole first screen.
//   A computer that does other work at the same time gives uneven times, so the first screen is opened three times
//   and each action is tried on five fresh pages: the middle value counts. The actions are timed once everything
//   has arrived, with the processor held back; the network no longer matters for them.
//   One figure is printed without a budget: the longest long task while her 3D form arrives on a first visit. This
//   browser draws 3D with the processor alone, held back four times, which no phone does; the figure is shown so
//   that a change for the worse is noticed, and the character has its own check (npm run test:avatar).
// What it costs: nothing. It runs on this computer only and contacts no other address.
// Use: npm run test:perf            (add -- --profile=mid or -- --profile=weak, -- --lang=ar, -- --json)
// The file server sends files as they are on disk, without compression: a host that compresses is faster than this.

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
const arg = (name) => (process.argv.find((item) => item.startsWith(`--${name}=`)) || "").slice(name.length + 3);

// down and up in bits a second, the round trip in milliseconds, and how many times slower the processor runs
const PROFILES = {
  mid: { label: "mid phone", down: 4_000_000, up: 1_500_000, rtt: 60, cpu: 4 },
  weak: { label: "weak phone", down: 1_600_000, up: 750_000, rtt: 150, cpu: 4 }
};
// The budgets, in milliseconds. "first" is the whole first screen (shell, greeting and figure).
const BUDGETS = {
  mid: { first: 1500 },
  weak: { first: 3000 },
  chip: 100,
  typed: 150,
  route: 100,
  longTask: 200
};
const QUESTIONS = { ar: "هل مطعوم الإنفلونزا آمن للحامل؟", en: "Is the flu vaccine safe in pregnancy?" };

const wantProfiles = arg("profile") ? [arg("profile")] : ["mid", "weak"];
const wantLangs = arg("lang") ? [arg("lang")] : ["ar", "en"];

const server = await startServer({ port: 0 });
const base = server.url.endsWith("/") ? server.url : server.url + "/";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });

// Runs in the page before anything else: notes the moment each part of the first screen is there, and every long task.
function watchPage() {
  const perf = { shell: 0, greeting: 0, figure: 0, first: 0, ready: 0, data: 0, tasks: [], marks: {} };
  window.__perf = perf;
  try {
    new PerformanceObserver((list) => { for (const entry of list.getEntries()) perf.tasks.push({ at: Math.round(entry.startTime), ms: Math.round(entry.duration) }); }).observe({ type: "longtask", buffered: true });
  } catch (error) { /* long tasks are then not counted */ }
  const seen = (node) => !!node && !node.hidden && node.getClientRects().length > 0;
  const look = () => {
    const now = performance.now();
    if (!perf.shell && document.querySelector("#top .brand") && seen(document.getElementById("talk-q"))) perf.shell = now;
    if (!perf.greeting) {
      const words = document.querySelector(".answer__text");
      if (seen(words) && words.textContent.trim().length > 20) perf.greeting = now;
    }
    if (!perf.figure) {
      const layer = document.querySelector(".stage__avatar .s-layer--2d");
      const drawn = layer && layer.querySelector("svg");
      if (drawn && layer.style.visibility === "visible" && Number(layer.style.opacity) > 0.99 && drawn.getBoundingClientRect().height > 40) perf.figure = now;
    }
    if (!perf.first && perf.shell && perf.greeting && perf.figure) perf.first = now;
    if (!perf.data && document.documentElement.dataset.data === "1") perf.data = now;
    if (!perf.ready && document.documentElement.dataset.ready === "1") perf.ready = now;
    if (!(perf.first && perf.ready)) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  // one action at a time: from the tap or the key to the first picture that shows its result
  window.__time = (done) => new Promise((resolve) => {
    let from = 0;
    const start = (event) => { if (!from && event.isTrusted) from = performance.now(); };
    window.addEventListener("click", start, true);
    window.addEventListener("keydown", start, true);
    const step = () => {
      if (from && done()) {
        window.removeEventListener("click", start, true);
        window.removeEventListener("keydown", start, true);
        // the result is in the page: the clock stops once this picture has been laid out and painted
        const port = new MessageChannel();
        port.port1.onmessage = () => resolve(Math.round(performance.now() - from));
        port.port2.postMessage(0);
      } else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

const middle = (values) => { const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b); return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : NaN; };

async function openPage(profile, lang, { firstVisit, slowNetwork = true, slowProcessor = true }) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: "block", locale: lang === "ar" ? "ar-JO" : "en-GB" });
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (error) => problems.push("page error: " + error.message));
  page.on("console", (message) => { if (message.type() === "error") problems.push(message.text().slice(0, 160)); });
  if (!firstVisit) await page.addInitScript(() => { try { localStorage.setItem("drsalma.met", "true"); } catch (error) { /* storage refused */ } });
  await page.addInitScript(watchPage);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (slowNetwork) await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: profile.rtt, downloadThroughput: profile.down / 8, uploadThroughput: profile.up / 8 });
  if (slowProcessor) await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
  const net = { start: 0, requests: new Map(), chunks: 0, total: 0, files: 0 };
  cdp.on("Network.requestWillBeSent", (event) => {
    if (!net.start) net.start = event.timestamp;
    net.requests.set(event.requestId, { url: event.request.url.replace(base, ""), at: (event.timestamp - net.start) * 1000 });
  });
  cdp.on("Network.dataReceived", () => { net.chunks++; });
  cdp.on("Network.loadingFinished", (event) => {
    net.total += event.encodedDataLength || 0;
    net.files++;
    const request = net.requests.get(event.requestId);
    if (request) { request.done = (event.timestamp - net.start) * 1000; request.bytes = event.encodedDataLength || 0; }
  });
  await page.goto(`${base}index.html?lang=${lang}#talk`, { waitUntil: "commit" });
  return { page, context, cdp, net, problems };
}

// Waits until nothing has been asked for or received for a while.
async function quiet(net, page, ms = 1500, limit = 60000) {
  const until = Date.now() + limit;
  let last = -1, since = Date.now();
  while (Date.now() < until) {
    const count = net.chunks + net.requests.size;
    if (count !== last) { last = count; since = Date.now(); }
    else if (Date.now() - since >= ms) return;
    await page.waitForTimeout(250);
  }
}

async function measure(profileName, lang) {
  const profile = PROFILES[profileName];
  const row = { profile: profileName, lang, fails: [] };

  // A. A first visit, nothing kept: the first screen, the downloads, the long tasks while everything arrives.
  const firsts = [];
  {
    const { page, context, net, problems } = await openPage(profile, lang, { firstVisit: true });
    await page.waitForFunction(() => window.__perf && window.__perf.first > 0, null, { timeout: 90000 });
    await page.waitForSelector("html[data-ready='1']", { timeout: 120000 });
    await quiet(net, page, 2500);
    await page.waitForTimeout(1500);
    const perf = await page.evaluate(() => window.__perf);
    firsts.push(perf);
    row.ready = Math.round(perf.ready);
    // the files that had arrived in full when the first screen stood
    row.bytesFirst = [...net.requests.values()].filter((request) => request.done != null && request.done <= perf.first).reduce((sum, request) => sum + request.bytes, 0);
    row.bytesTotal = net.total;
    row.files = net.files;
    row.longFirst = perf.tasks.filter((task) => task.at <= perf.first).reduce((max, task) => Math.max(max, task.ms), 0);
    row.longLoad = perf.tasks.filter((task) => task.at <= perf.ready).reduce((max, task) => Math.max(max, task.ms), 0);
    row.long3d = perf.tasks.filter((task) => task.at > perf.ready).reduce((max, task) => Math.max(max, task.ms), 0);
    row.form = await page.evaluate(() => { const talk = document.querySelector(".talk"); return talk ? talk.dataset.form || "" : ""; });
    // the knowledge waits for the first picture (her greeting in writing); her 3D form waits for the whole first screen
    const early = [...net.requests.values()].filter((request) => (request.at < perf.greeting - 30 && /data\/(kb|health)\.js/.test(request.url)) || (request.at < perf.first && /vendor\/three\/|avatar\/three\//.test(request.url)));
    if (early.length) row.fails.push("asked for too early: " + early.map((request) => request.url).join(", "));
    if (problems.length) row.fails.push("errors on the page: " + problems.slice(0, 3).join(" | "));
    await context.close();
  }
  // the first screen twice more: the middle of the three counts
  for (let again = 0; again < 2; again++) {
    const { page, context } = await openPage(profile, lang, { firstVisit: true });
    await page.waitForFunction(() => window.__perf && window.__perf.first > 0, null, { timeout: 90000 });
    firsts.push(await page.evaluate(() => window.__perf));
    await context.close();
  }
  row.shell = Math.round(middle(firsts.map((perf) => perf.shell)));
  row.greeting = Math.round(middle(firsts.map((perf) => perf.greeting)));
  row.figure = Math.round(middle(firsts.map((perf) => perf.figure)));
  row.first = Math.round(middle(firsts.map((perf) => perf.first)));
  row.firstAll = firsts.map((perf) => Math.round(perf.first));

  // B. A returning visitor, everything in: a tapped question button, a typed question, a change of screen. Five
  // fresh pages; the middle value of each counts.
  const tries = { chip: [], typed: [], route: {}, long: [] };
  for (let turn = 0; turn < 5; turn++) {
    const { page, context, cdp, net, problems } = await openPage(profile, lang, { firstVisit: false, slowNetwork: false, slowProcessor: false });
    await page.waitForSelector("html[data-ready='1']", { timeout: 120000 });
    await page.waitForSelector(".chips [data-from='suggest']", { timeout: 30000 });
    await quiet(net, page, 1200);
    await page.waitForTimeout(1500);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: profile.cpu });
    await page.waitForTimeout(400);
    const from = await page.evaluate(() => performance.now());
    const answerShown = () => page.evaluate(() => {
      const before = (document.querySelector(".answer") || { dataset: {} }).dataset.turn || "";
      return window.__time(() => {
        const card = document.querySelector(".answer");
        const words = document.querySelector(".answer__text");
        return !!card && !card.hidden && card.dataset.turn !== before && !!words && words.textContent.trim().length > 20;
      });
    });

    let timer = answerShown();
    await page.locator(".chips [data-from='suggest']").first().tap();
    tries.chip.push(await timer);
    await page.waitForTimeout(900);

    await page.fill("#talk-q", QUESTIONS[lang]);
    timer = answerShown();
    await page.press("#talk-q", "Enter");
    tries.typed.push(await timer);
    await page.waitForTimeout(900);

    // the screens were fetched in the background while the page was idle: each change is timed; for each screen
    // the middle of its tries is taken, and the slowest screen counts
    for (const name of ["learn", "videos", "myths", "journey", "talk"]) {
      timer = page.evaluate((view) => window.__time(() => {
        if (view === "talk") return !document.getElementById("view-talk").hidden;
        const box = document.getElementById("view-other");
        return !box.hidden && box.dataset.view === view && box.childElementCount > 0;
      }), name);
      await page.locator(`#tabbar a[data-tab='${name}']`).tap();
      (tries.route[name] = tries.route[name] || []).push(await timer);
      await page.waitForTimeout(500);
    }
    const tasks = await page.evaluate((since) => window.__perf.tasks.filter((task) => task.at >= since), from);
    tries.long.push(tasks.reduce((max, task) => Math.max(max, task.ms), 0));
    if (problems.length) row.fails.push("errors on the page: " + problems.slice(0, 3).join(" | "));
    await context.close();
  }
  row.chip = middle(tries.chip);
  row.typed = middle(tries.typed);
  row.route = Math.max(...Object.values(tries.route).map(middle));
  row.slowScreen = Object.keys(tries.route).find((name) => middle(tries.route[name]) === row.route) || "";
  row.longTalk = middle(tries.long);
  row.tries = tries;

  const over = (label, value, limit) => { if (!(value <= limit)) row.fails.push(`${label} ${value} ms, budget ${limit} ms`); };
  over("first screen", row.first, BUDGETS[profileName].first);
  over("question button", row.chip, BUDGETS.chip);
  over("typed question", row.typed, BUDGETS.typed);
  over("change of screen", row.route, BUDGETS.route);
  over("long task before the first screen", row.longFirst, BUDGETS.longTask);
  over("long task while the rest arrives", row.longLoad, BUDGETS.longTask);
  over("long task in the conversation", row.longTalk, BUDGETS.longTask);
  return row;
}

const rows = [];
let failed = false;
try {
  for (const profileName of wantProfiles) {
    if (!PROFILES[profileName]) { console.error("Unknown profile: " + profileName); failed = true; continue; }
    for (const lang of wantLangs) {
      let row;
      try { row = await measure(profileName, lang); }
      catch (error) { row = { profile: profileName, lang, fails: ["could not be measured: " + String((error && error.message) || error).split("\n")[0]] }; }
      rows.push(row);
      console.log(`measured ${PROFILES[profileName].label}, ${lang}${row.fails.length ? "  (over budget)" : ""}`);
    }
  }
} finally {
  await browser.close();
  await server.close();
}

const kb = (bytes) => (bytes == null ? "-" : (bytes / 1024).toFixed(0) + " KB");
const ms = (value) => (value == null ? "-" : String(value));
const columns = [
  ["profile", (row) => PROFILES[row.profile] ? PROFILES[row.profile].label : row.profile],
  ["lang", (row) => row.lang],
  ["shell", (row) => ms(row.shell)],
  ["greeting", (row) => ms(row.greeting)],
  ["figure", (row) => ms(row.figure)],
  ["first screen", (row) => ms(row.first)],
  ["all in", (row) => ms(row.ready)],
  ["bytes first", (row) => kb(row.bytesFirst)],
  ["bytes total", (row) => kb(row.bytesTotal)],
  ["long task (first / load / talk)", (row) => `${ms(row.longFirst)} / ${ms(row.longLoad)} / ${ms(row.longTalk)}`],
  ["3D arrives", (row) => ms(row.long3d)],
  ["button", (row) => ms(row.chip)],
  ["typed", (row) => ms(row.typed)],
  ["screen", (row) => ms(row.route) + (row.slowScreen ? ` (${row.slowScreen})` : "")]
];
if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 2));
for (const row of rows) if (row.tries) console.log(`every try, ${PROFILES[row.profile].label}, ${row.lang}: first screen ${row.firstAll.join(" ")} | button ${row.tries.chip.join(" ")} | typed ${row.tries.typed.join(" ")} | screens ${Object.entries(row.tries.route).map(([name, values]) => `${name} ${values.join(" ")}`).join(", ")} | long task in the conversation ${row.tries.long.join(" ")}`);
const cells = [columns.map(([title]) => title)].concat(rows.map((row) => columns.map(([, read]) => read(row))));
const widths = columns.map((_, at) => Math.max(...cells.map((line) => line[at].length)));
console.log("");
console.log("Times in milliseconds. Network and processor held back as each profile says. Where a value was taken several times, the middle one is shown.");
for (const [at, line] of cells.entries()) {
  console.log(line.map((cell, i) => cell.padEnd(widths[i])).join("  "));
  if (at === 0) console.log(widths.map((width) => "-".repeat(width)).join("  "));
}
console.log("");
console.log('"long task": the longest stretch in which the page could not react, before the first screen, while the rest arrives, and during the conversation and the changes of screen.');
console.log('"3D arrives": the longest such stretch while her 3D form comes in on a first visit. No budget: this browser draws 3D with the processor alone.');
console.log(`Budgets: first screen ${BUDGETS.mid.first} ms (mid phone) and ${BUDGETS.weak.first} ms (weak phone); question button ${BUDGETS.chip} ms; typed question ${BUDGETS.typed} ms; change of screen ${BUDGETS.route} ms; no long task over ${BUDGETS.longTask} ms.`);
for (const row of rows) for (const line of row.fails) { failed = true; console.log(`FAIL  ${PROFILES[row.profile] ? PROFILES[row.profile].label : row.profile}, ${row.lang}: ${line}`); }
if (!rows.length) failed = true;
console.log(failed ? "\nThe speed check failed." : `\nThe speed check passed: ${rows.length} of ${rows.length} runs inside every budget.`);
process.exit(failed ? 1 : 0);
