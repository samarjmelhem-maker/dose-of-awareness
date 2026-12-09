// A Dose of Awareness: the check of Dr Omar's figure in his room (omar.html).
// What it does: opens the site from this folder in a hidden browser (a small local server, nothing leaves this computer)
//   and checks his room in Arabic and English, on a phone (390 px) and a wide screen (1280 px), in the app view (?app=1)
//   and inside another page (?embed=1): his still picture shows at once and his figure from the shared avatar module takes
//   its place, his badge reads «د. عمر», he comes in 3D on a browser that can draw it, on the same sky-blue disc as his 2D
//   form, and then settles into 2D (at once when the question box is tapped), typing is not held up by him (every key
//   timed to the next picture), a typed question still gets its answer and moves his mouth, a danger sign still gets the
//   emergency answer first and a serious face with his hands down (not the raised hand of his greeting), a question in
//   Dr Salma's field still ends with the line and button to her, no script errors, no missing files, no sideways scrolling.
//   Then: a tap anywhere on the page ends the 3D entrance; on a device four times slower (the processor slowed down) he
//   stays in 2D and the 3D files are never fetched; straight to 2D without WebGL, with reduced motion and with both
//   settings at "2d"; his still picture stays when the module is blocked or too slow, a real photograph set in config.js
//   wins, the home page never asks for the module, and the still pictures load on the home page, the chooser and his
//   About page.
// What it costs: nothing. It needs Node and Playwright with Chromium on the computer that runs it.
// Use:  node tools/test-omar-figure.mjs                 all checks
//       node tools/test-omar-figure.mjs --shots folder  also saves pictures of every state into that folder
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { serve } from "./serve-static.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shotsAt = process.argv.indexOf("--shots");
const shots = shotsAt > 0 && process.argv[shotsAt + 1] ? path.resolve(process.argv[shotsAt + 1]) : "";
if (shots) fs.mkdirSync(shots, { recursive: true });
const shot = async (loc, name) => { if (shots) await loc.screenshot({ path: path.join(shots, name + ".png") }).catch(() => {}); };

let passed = 0; const failures = [];
function ok(cond, what, detail) { if (cond) passed++; else { failures.push(what + (detail ? "  [" + detail + "]" : "")); console.log("  FAIL  " + what + (detail ? "  [" + detail + "]" : "")); } return !!cond; }

/* files the site looks for on purpose and does without (see test-doctors.mjs) */
const OPTIONAL = [/\/assets\/img\/logo-[a-z]+\.png$/, /\/assets\/omar\/dr-omar\.jpg$/, /\/api\/health$/];
const THREE = /\/assets\/vendor\/three\/|\/assets\/js\/avatar\/three\//;
const MODULE = /\/dr-salma\/public\/assets\/js\/avatar\//;
const GL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"];

const { chromium } = require("playwright");
const server = await serve(root);
const base = server.url;
const gl = await chromium.launch({ args: GL });
const nogl = await chromium.launch({ args: ["--disable-webgl", "--disable-3d-apis"] });

async function open(browser, address, label, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: 860 }, reducedMotion: o.reduced ? "reduce" : "no-preference", serviceWorkers: "block" });
  if (o.route) await o.route(ctx);
  /* when his still picture and his figure first appear on the page, in ms */
  await ctx.addInitScript(() => { const mo = new MutationObserver(() => { const n = performance.now(); if (!window.__drawAt && document.querySelector("#ofig-p > .ostill img")) window.__drawAt = n; if (!window.__figAt && document.querySelector("#ofig-p.has-fig")) window.__figAt = n; }); mo.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); });
  const page = await ctx.newPage(), errors = [], missing = [], asked = [];
  /* a slower device: the processor slowed down this many times */
  if (o.cpu > 1) await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: o.cpu });
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text()) && !(o.blocked && /module script/i.test(m.text()))) errors.push(m.text()); });
  const own = u => u.startsWith(base) && !OPTIONAL.some(re => re.test(new URL(u).pathname)) && !(o.blocked && o.blocked.test(u));
  page.on("request", r => asked.push(r.url()));
  page.on("response", r => { if (r.status() >= 400 && own(r.url())) missing.push(r.status() + " " + r.url().slice(base.length)); });
  page.on("requestfailed", r => { if (own(r.url()) && !/\.(mp4|mp3)$/.test(r.url())) missing.push("failed " + r.url().slice(base.length)); });
  const t0 = Date.now();
  await page.goto(base + address);
  await page.waitForSelector("#app > *");
  page.t0 = t0; page.ctx = ctx; page.asked = asked;
  page.report = () => { ok(!errors.length, label + ": no script errors", errors.slice(0, 3).join(" | ")); ok(!missing.length, label + ": no missing files", missing.slice(0, 3).join(" | ")); };
  page.done = async () => { await page.close(); await ctx.close(); };
  return page;
}
const fig = page => page.evaluate(() => {
  const at = document.querySelector("#ofig-p"), svg = at && at.querySelector(":scope > .ostill");
  return { has: !!(at && at.classList.contains("has-fig")), mode: at ? at.getAttribute("data-fig") || "" : "", av: !!(at && at.querySelector(".s-avatar")),
    drawing: !!(svg && getComputedStyle(svg).visibility !== "hidden" && +getComputedStyle(svg).opacity > 0.5),
    still: !!(svg && svg.querySelector("img") && svg.querySelector("img").naturalWidth > 0 && /dr-omar/.test(svg.querySelector("img").currentSrc)),
    badge: at && at.querySelector(".s-badge-name") ? at.querySelector(".s-badge-name").textContent.trim() : "",
    face: at && at.querySelector(".s-fig") ? { expr: at.querySelector(".s-fig").getAttribute("data-expr") || "", g: at.querySelector(".s-fig").getAttribute("data-g") || "" } : null };
});
const until = async (page, fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms, polling: 100 }).then(() => true, () => false);
const modeIs = (page, m, ms) => until(page, want => { const at = document.querySelector("#ofig-p"); return at && at.getAttribute("data-fig") === want; }, m, ms);
/* A typed question, answered on the device (the notice before the live service is answered "from this device"). */
async function ask(page, q) {
  const before = await page.locator("#o-log > *").count();
  await page.fill("#o-q", q); await page.press("#o-q", "Enter");
  await page.waitForTimeout(60);
  const notice = page.locator("#o-consent:not([hidden]) [data-act='o-decline']");
  if (await notice.count()) await notice.click();
  await page.waitForFunction(n => document.querySelectorAll("#o-log > *").length >= n + 2 && !document.querySelector("#o-log .obub.busy"), before, { timeout: 8000 });
  await page.waitForTimeout(120);
  return page.evaluate(() => { const kids = Array.from(document.querySelectorAll("#o-log > *")); let i = kids.length - 1; while (i >= 0 && !kids[i].classList.contains("me")) i--; const after = kids.slice(i + 1);
    return { first: after[0] ? after[0].className : "", text: after[0] ? after[0].textContent : "", hand: after.some(k => k.classList.contains("ohand")) }; });
}
/* the mouth shapes and gestures his drawn figure shows over a second and a half, once his stage is in view again */
async function mouths(page) {
  await page.evaluate(() => document.querySelector("#o-stage").scrollIntoView({ block: "start" }));
  const seen = new Set();
  for (let i = 0; i < 15; i++) { (await page.evaluate(() => { const f = document.querySelector("#ofig-p .s-fig"); return f ? [f.getAttribute("data-m") || "rest", "g:" + (f.getAttribute("data-g") || "")] : ["none"]; })).forEach(x => seen.add(x)); await page.waitForTimeout(100); }
  return [...seen];
}
const wide = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

const Q = { ar: "شو هو مطعوم الإنفلونزا؟", en: "What is the flu vaccine?" };
const DANGER = { ar: "طفلي عنده صعوبة في التنفس بعد المطعوم", en: "My baby cannot breathe" };
const HERS = { ar: "كيف أزيد حليب الرضاعة؟", en: "How can I increase my breast milk?" };
const timings = [];

try {
  /* ---------- 1. his room: both languages, phone and wide screen, app view and embedded view ---------- */
  console.log("His room");
  for (const lang of ["ar", "en"]) for (const w of [390, 1280]) for (const mode of ["app", "embed"]) {
    const tag = lang + " " + w + "px " + mode, name = "room-" + lang + "-" + w + "-" + mode;
    const page = await open(gl, "omar.html?lang=" + lang + "&" + mode + "=1", "his room " + tag, { w });
    const mounted = await until(page, () => !!document.querySelector("#ofig-p.has-fig .s-avatar"), null, 6000);
    const at = await page.evaluate(() => ({ draw: Math.round(window.__drawAt || -1), fig: Math.round(window.__figAt || -1) }));
    ok(at.draw > 0 && (at.fig < 0 || at.draw < at.fig), "his room " + tag + ": his still picture shows at once (" + at.draw + " ms), before the figure (" + at.fig + " ms)");
    ok(mounted, "his room " + tag + ": his new figure takes the still picture's place");
    const st = await fig(page);
    ok(st.badge === "د. عمر", "his room " + tag + ": his badge reads «د. عمر»", st.badge);
    await page.waitForTimeout(600);
    await shot(page.locator("#o-stage"), name + "-1-2d");
    const in3d = await modeIs(page, "3d", 12000);
    ok(in3d, "his room " + tag + ": he first appears in 3D on a browser that can draw it");
    if (in3d) {
      await page.waitForTimeout(900); await shot(page.locator("#o-stage"), name + "-2-3d");
      const disc = await page.evaluate(() => { const av = document.querySelector("#ofig-p .ofig-av"), l = av && av.querySelector(".s-layer--3d"), cs = l && getComputedStyle(l);
        return !!(av && /radial-gradient/.test(getComputedStyle(av, "::before").backgroundImage) && cs && /radial-gradient/.test(cs.maskImage || cs.webkitMaskImage || "")); });
      ok(disc, "his room " + tag + ": in 3D he stands on the same sky-blue disc as in 2D");
    }
    if (mode === "app") ok(await modeIs(page, "2d", 16000), "his room " + tag + ": then he settles into 2D by himself");
    /* the visitor about to type: he takes his 2D form at once, and the keys are not held up (each key timed to the next picture) */
    await page.click("#o-q");
    if (mode === "embed") ok(await modeIs(page, "2d", 2500), "his room " + tag + ": a tap in the question box brings him to 2D at once");
    await page.evaluate(() => { window.__k = []; document.addEventListener("keydown", e => { const t = e.timeStamp; requestAnimationFrame(() => window.__k.push(performance.now() - t)); }, true); });
    for (const ch of "hello there") { await page.keyboard.type(ch); await page.waitForTimeout(90); }
    const slow = Math.round(Math.max(...(await page.evaluate(() => window.__k))));
    await page.fill("#o-q", "");
    timings.push(slow);
    ok(slow < 250, "his room " + tag + ": typing is not held up by the figure (slowest key " + slow + " ms)");
    await page.waitForTimeout(700);
    await shot(page.locator("#o-stage"), name + "-3-settled");
    const r = await ask(page, Q[lang]);
    ok(/obub him/.test(r.first) && r.text.trim().length > 40, "his room " + tag + ": a typed question still gets its answer", r.first);
    const m = await mouths(page);
    /* with his stage in view he mouths the written answer; on a phone the answer has pushed his stage out of view, and he nods when it comes back */
    ok(m.some(x => x !== "rest" && x !== "none" && !/^g:/.test(x)) || (w === 390 && m.includes("g:nod")), "his room " + tag + ": his mouth moves with the written answer, or he nods when his stage comes back into view", m.join(","));
    await shot(page.locator("#o-stage"), name + "-4-answer");
    const d = await ask(page, DANGER[lang]);
    ok(/urgent/.test(d.first) && /911/.test(d.text) && !d.hand, "his room " + tag + ": a danger sign still gets the emergency answer first", d.first);
    const grave = (await fig(page)).face;
    ok(grave && grave.expr === "serious" && !/wave|stop|point|explain|count|celebrate/.test(grave.g), "his room " + tag + ": for a danger sign his face is serious and his hands stay down", JSON.stringify(grave));
    const h = await ask(page, HERS[lang]);
    ok(h.hand && /obub him/.test(h.first), "his room " + tag + ": a question in Dr Salma's field still ends with the line to her");
    ok(await wide(page), "his room " + tag + ": no sideways scrolling");
    if (w === 390 && mode === "app") await shot(page, name + "-5-page");
    page.report();
    await page.done();
  }

  /* ---------- 2a. the entrance gives way: a tap anywhere ends it; a slow device never starts it ---------- */
  console.log("The entrance gives way");
  {
    const page = await open(gl, "omar.html?lang=ar", "his room, a tap during the entrance");
    const in3d = await modeIs(page, "3d", 12000);
    ok(in3d, "his room, a tap during the entrance: he first appears in 3D");
    if (in3d) {
      const p = await page.locator(".ometa p").first().boundingBox();
      await page.mouse.click(p.x + 4, p.y + 4);
      ok(await modeIs(page, "2d", 2500), "his room, a tap during the entrance: a tap on the page (not on him) brings him to 2D at once");
    }
    page.report();
    await page.done();
  }
  for (const w of [390, 1280]) {
    const page = await open(gl, "omar.html?lang=en", "his room on a slow device " + w + "px", { w, cpu: 4 });
    const mounted = await until(page, () => !!document.querySelector("#ofig-p.has-fig .s-avatar"), null, 12000);
    ok(mounted, "his room on a slow device " + w + "px: his figure still comes");
    const never3d = !(await modeIs(page, "3d", 9000));
    const judged = await page.evaluate(() => window.DW && DW.omarFig ? DW.omarFig.judged : null);
    ok(never3d, "his room on a slow device " + w + "px: he stays in 2D (timed task " + JSON.stringify(judged) + " ms)");
    ok(!page.asked.some(u => THREE.test(u)), "his room on a slow device " + w + "px: the 3D files are never fetched", page.asked.filter(u => THREE.test(u)).slice(0, 2).join(" "));
    page.report();
    await page.done();
  }

  /* ---------- 2. straight to 2D: no WebGL, reduced motion, both settings "2d" ---------- */
  console.log("Straight to 2D");
  const cases = [
    ["without WebGL", nogl, {}],
    ["with reduced motion", gl, { reduced: true }],
    ["with first and then both \"2d\"", gl, { route: ctx => ctx.route(u => u.pathname.endsWith("/assets/js/config.js"), async rt => { const res = await rt.fetch(); rt.fulfill({ response: res, body: (await res.text()) + "\nDW.config.omar.avatar = { first: \"2d\", then: \"2d\", backTo2dMs: 20000 };\n" }); }) }]
  ];
  for (const [what, browser, o] of cases) {
    const page = await open(browser, "omar.html?lang=ar", "his room " + what, o);
    const mounted = await until(page, () => !!document.querySelector("#ofig-p.has-fig .s-avatar"), null, 6000);
    ok(mounted, "his room " + what + ": his new figure takes the still picture's place");
    const never3d = !(await modeIs(page, "3d", 8000));
    ok(never3d && (await fig(page)).mode === "2d", "his room " + what + ": he stays in 2D");
    ok(!page.asked.some(u => THREE.test(u)), "his room " + what + ": the 3D files are never fetched", page.asked.filter(u => THREE.test(u)).slice(0, 2).join(" "));
    const r = await ask(page, Q.ar);
    ok(/obub him/.test(r.first), "his room " + what + ": a typed question still gets its answer");
    await shot(page.locator("#o-stage"), "straight-2d-" + what.replace(/\W+/g, "-").replace(/-+$/, ""));
    page.report();
    await page.done();
  }

  /* ---------- 3. the still picture stays: the module blocked, or too slow ---------- */
  console.log("When the figure cannot come");
  {
    const page = await open(gl, "omar.html?lang=ar", "his room, module blocked", { blocked: MODULE, route: ctx => ctx.route(u => MODULE.test(u.href), rt => rt.abort()) });
    await page.waitForTimeout(7000);
    const st = await fig(page);
    ok(!st.has && !st.av && st.drawing && st.still, "his room, module blocked: his still picture stays (the new look, with his badge)", JSON.stringify(st));
    const r = await ask(page, Q.ar);
    ok(/obub him/.test(r.first), "his room, module blocked: a typed question still gets its answer");
    const d = await ask(page, DANGER.ar);
    ok(/urgent/.test(d.first) && /911/.test(d.text), "his room, module blocked: a danger sign still gets the emergency answer first");
    await shot(page.locator("#o-stage"), "fallback-blocked");
    page.report();
    await page.done();
  }
  {
    const page = await open(gl, "omar.html?lang=en", "his room, module too slow", { route: ctx => ctx.route(u => /\/avatar\/index\.js$/.test(u.pathname), async rt => { await new Promise(r => setTimeout(r, 7000)); rt.continue().catch(() => {}); }) });
    await page.waitForTimeout(10000);
    const st = await fig(page);
    ok(!st.has && !st.av && st.drawing && st.still, "his room, module too slow: his still picture stays", JSON.stringify(st));
    const r = await ask(page, Q.en);
    ok(/obub him/.test(r.first), "his room, module too slow: a typed question still gets its answer");
    await shot(page.locator("#o-stage"), "fallback-slow");
    page.report();
    await page.done();
  }
  {
    /* a real photograph, once its file exists, wins over the figure */
    const photo = fs.readFileSync(path.join(root, "assets/img/dr-omar.png"));
    const page = await open(gl, "omar.html?lang=ar", "his room with a photograph", { route: ctx => ctx.route(u => u.pathname.endsWith("/assets/omar/dr-omar.jpg"), rt => rt.fulfill({ contentType: "image/png", body: photo })) });
    await page.waitForTimeout(4000);
    const st = await fig(page);
    ok(!st.has && await page.evaluate(() => { const i = document.querySelector("#ofig-p img.ophoto"); return !!(i && i.naturalWidth); }), "his room with a photograph: the photograph shows and the figure does not come");
    ok(!page.asked.some(u => MODULE.test(u)), "his room with a photograph: the avatar module is not fetched");
    page.report();
    await page.done();
  }

  /* ---------- 4. the other places: still pictures, and the home page never waits for the module ---------- */
  console.log("Other places");
  for (const lang of ["ar", "en"]) for (const w of [390, 1280]) {
    const tag = lang + " " + w + "px";
    let page = await open(gl, "index.html?lang=" + lang, "home " + tag, { w });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(1500);
    ok(await page.evaluate(() => { const i = document.querySelector(".ocard .ostill img"); return !!(i && i.complete && i.naturalWidth > 0); }), "home " + tag + ": his card shows the still picture of his figure");
    ok(!page.asked.some(u => /\/dr-salma\//.test(u)), "home " + tag + ": nothing of the avatar module is fetched", page.asked.filter(u => /\/dr-salma\//.test(u)).slice(0, 2).join(" "));
    ok(await wide(page), "home " + tag + ": no sideways scrolling");
    await shot(page, "home-" + lang + "-" + w);
    page.report(); await page.done();
    for (const p of ["doctors", "about-omar"]) {
      page = await open(gl, p + ".html?lang=" + lang, p + " " + tag, { w });
      await page.waitForLoadState("networkidle").catch(() => {});
      ok(await page.evaluate(() => { const i = document.querySelector(".doc-omar .doc-face img, .doc-face img[src*='dr-omar']"); return !!(i && i.complete && i.naturalWidth > 0 && /dr-omar/.test(i.currentSrc)); }), p + " " + tag + ": his still picture shows");
      ok(await wide(page), p + " " + tag + ": no sideways scrolling");
      await shot(page, p + "-" + lang + "-" + w);
      page.report(); await page.done();
    }
  }
  {
    /* beside the subtitles of a live conversation: the small still picture */
    const page = await open(gl, "omar.html?lang=ar", "subtitles face");
    const s = await page.evaluate(() => { const c = document.querySelector("#o-cap"); c.hidden = false; document.querySelector("#o-cap-t").textContent = document.documentElement.lang === "ar" ? "أهلاً، أنا د. عمر." : "Hello, I am Dr Omar."; c.querySelector(".ofig").classList.add("speaking"); c.scrollIntoView({ block: "center" }); const i = c.querySelector(".ostill img"); return new Promise(r => setTimeout(() => r(!!(i && i.complete && i.naturalWidth)), 800)); });
    ok(s, "his room: the face beside the subtitles is the still picture of his figure");
    await shot(page.locator("#o-cap"), "subtitles-face");
    await page.done();
  }
} catch (e) {
  ok(false, "the check ran to its end", e && e.message ? e.message.split("\n")[0] : String(e));
} finally {
  await gl.close(); await nogl.close(); await server.close();
}
if (timings.length) console.log("Slowest key in his room, from key to picture: " + Math.max(...timings) + " ms (of " + timings.length + " rooms)");
console.log("\n" + passed + " checks passed, " + failures.length + " failed.");
if (failures.length) { console.log(failures.map(f => "  - " + f).join("\n")); process.exit(1); }
