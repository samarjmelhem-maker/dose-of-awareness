// Checks of Dr Salma, the character, in a real browser (and, at the end, of her colleague Dr
// Omar, who is shown by the same module): that her drawn form is there at once,
// that she balances her 3D and 2D forms by herself, that she answers the person in front of her,
// that she lowers her own quality on a slow device, and that she leaves nothing behind.
//
//   node tools/test-avatar.mjs                 every check
//   node tools/test-avatar.mjs --only=tap,gaze only the checks whose name contains one of the words
//
// The checks drive the bench page (public/avatar-lab.html?bare=1) from a local server.

import { createRequire } from "node:module";
import path from "node:path";
import { startServer } from "./serve.mjs";

// The browser driver may be installed in the project or beside the Node program itself.
async function loadChromium() {
  try {
    return (await import("playwright")).chromium;
  } catch (e) {
    const roots = [path.resolve(path.dirname(process.execPath), "..", "lib", "node_modules")];
    for (const p of (process.env.NODE_PATH || "").split(path.delimiter)) if (p) roots.push(p);
    for (const root of roots) {
      try {
        return createRequire(path.join(root, "x.js"))("playwright").chromium;
      } catch (err) {
        /* try the next place */
      }
    }
    throw e;
  }
}
const chromium = await loadChromium();

const WEBGL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"];
const onlyArg = process.argv.slice(2).find((a) => a.startsWith("--only="));
const only = onlyArg ? onlyArg.slice(7).split(",").filter(Boolean) : null;

const server = await startServer({ port: 0 });
const results = [];
const notes = [];
const outside = new Set(); // requests that left the page's own server
const pageProblems = [];

function expect(cond, message) {
  if (!cond) throw new Error(message);
}

// Opens the bare bench in a fresh page. The page counts its own listeners, timers and frames
// from the start, so that a check can ask what is still alive.
async function open(browser, { query = "", viewport = { width: 420, height: 760 }, scale = 1 } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on("request", (r) => {
    const url = r.url();
    if (!url.startsWith(server.url) && !url.startsWith("data:") && !url.startsWith("blob:")) outside.add(url);
  });
  page.on("pageerror", (e) => pageProblems.push("page error: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") pageProblems.push("console error: " + m.text());
  });
  await page.addInitScript(() => {
    const live = { listeners: [], timers: new Map(), frames: new Map(), idles: new Map(), long: [], slowest: 0 };
    window.__live = live;
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
      const once = !!(opts && typeof opts === "object" && opts.once);
      const entry = { target: this, type, fn, once };
      live.listeners.push(entry);
      if (once && typeof fn === "function") {
        const self = this;
        const wrapped = function (...a) {
          const i = live.listeners.indexOf(entry);
          if (i >= 0) live.listeners.splice(i, 1);
          return fn.apply(self, a);
        };
        entry.wrapped = wrapped;
        return add.call(this, type, wrapped, opts);
      }
      return add.call(this, type, fn, opts);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, opts) {
      const i = live.listeners.findIndex((e) => e.target === this && e.type === type && e.fn === fn);
      let real = fn;
      if (i >= 0) {
        real = live.listeners[i].wrapped || fn;
        live.listeners.splice(i, 1);
      }
      return remove.call(this, type, real, opts);
    };
    const wrap = (setName, clearName, map, repeats) => {
      const set = window[setName];
      const clear = window[clearName];
      if (typeof set !== "function") return;
      window[setName] = function (fn, ...rest) {
        let id = 0;
        const run = function (...a) {
          if (!repeats) map.delete(id);
          const t = performance.now();
          try {
            return typeof fn === "function" ? fn.apply(this, a) : undefined;
          } finally {
            // the longest time one timer or picture callback of the page held the main thread
            live.slowest = Math.max(live.slowest, performance.now() - t);
          }
        };
        id = set.call(window, run, ...rest);
        map.set(id, new Error().stack || "");
        return id;
      };
      window[clearName] = function (id) {
        map.delete(id);
        return clear.call(window, id);
      };
    };
    wrap("setTimeout", "clearTimeout", live.timers, false);
    wrap("setInterval", "clearInterval", live.timers, true);
    wrap("requestAnimationFrame", "cancelAnimationFrame", live.frames, false);
    wrap("requestIdleCallback", "cancelIdleCallback", live.idles, false);
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) live.long.push({ at: Math.round(e.startTime), ms: Math.round(e.duration) });
      }).observe({ type: "longtask", buffered: true });
    } catch (e) {
      /* long tasks are not reported by this browser */
    }
    live.count = () => ({ listeners: live.listeners.length, timers: live.timers.size, frames: live.frames.size, idles: live.idles.size });
    live.mark = () => {
      live.base = new Set(live.listeners);
      live.baseTimers = new Set(live.timers.keys());
    };
    // what was added since mark() and is still there
    live.left = () => ({
      listeners: live.listeners.filter((e) => !live.base.has(e)).map((e) => e.type + " on " + (e.target === window ? "window" : e.target === document ? "document" : (e.target.tagName || e.target.constructor.name))),
      timers: [...live.timers.keys()].filter((id) => !live.baseTimers.has(id)).length,
      timerStacks: [...live.timers.entries()].filter(([id]) => !live.baseTimers.has(id)).map(([, s]) => s.split("\n").slice(2, 5).join(" | ")),
      frames: live.frames.size,
      idles: live.idles.size,
    });
  });
  await page.goto(server.url + "avatar-lab.html?bare=1" + query);
  await page.waitForFunction(() => window.__lab && window.__lab.ready, null, { timeout: 30000 });
  await page.evaluate(() => {
    const lab = window.__lab;
    lab.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    lab.until = async (fn, ms = 8000, step = 40) => {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        if (fn()) return true;
        await lab.sleep(step);
      }
      return !!fn();
    };
    lab.fast = () => 16; // a device that keeps up, whatever this machine really does
  });
  return { context, page };
}

const checks = [];
const check = (name, needs, fn) => checks.push({ name, needs, fn });

// ---------------------------------------------------------------- 1. the drawn form is there at once
check("2D on the stage within 100 ms, before any 3D file is asked for", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const t0 = performance.now();
    let shownAt = 0;
    let threeAtShow = -1;
    const threeFiles = () => performance.getEntriesByType("resource").filter((e) => /avatar\/three\/|vendor\/three\//.test(e.name));
    const mark = () => {
      shownAt = performance.now();
      threeAtShow = threeFiles().length;
    };
    const isShown = () => {
      const layer = document.querySelector(".s-layer--2d");
      const svg = layer && layer.querySelector("svg.s-svg");
      if (!svg) return false;
      const cs = getComputedStyle(layer);
      const box = svg.getBoundingClientRect();
      // the style sheet is in force when only one mouth shape shows
      const mouths = [...svg.querySelectorAll(".s-m")].filter((m) => getComputedStyle(m).display !== "none").length;
      return cs.visibility === "visible" && cs.opacity === "1" && box.width > 50 && box.height > 50 && mouths === 1;
    };
    const watch = () => {
      if (!shownAt && isShown()) mark();
      if (!shownAt) requestAnimationFrame(watch);
    };
    const made = lab.create({ policy: { first: "3d", then: "2d" }, frameProbe: lab.fast });
    watch();
    const mo = new MutationObserver(() => {
      if (!shownAt && isShown()) mark();
    });
    mo.observe(document.body, { subtree: true, childList: true, attributes: true });
    const a = await made;
    const resolvedAt = performance.now();
    if (!shownAt && isShown()) mark();
    mo.disconnect();
    const modeAtStart = a.mode;
    const threeAtResolve = threeFiles().length;
    await a.entrance();
    const three = threeFiles();
    const firstThree = three.length ? Math.min(...three.map((e) => e.startTime)) : -1;
    const form = a.form("3d");
    const out = {
      shownMs: Math.round(shownAt - t0),
      resolvedMs: Math.round(resolvedAt - t0),
      firstThreeMs: firstThree < 0 ? -1 : Math.round(firstThree - t0),
      threeFiles: three.length,
      threeAtShow,
      threeAtResolve,
      inOrder: firstThree >= shownAt,
      modeAtStart,
      modeAfterEntrance: a.mode,
      build: form ? form.build : null,
      long: window.__live.long.filter((l) => l.at >= shownAt),
      slowest: Math.round(window.__live.slowest),
    };
    // the same machine drawing her in 3D, nothing else going on: how long one picture holds the page
    window.__live.long.length = 0;
    await lab.sleep(1200);
    const steady = window.__live.long.map((l) => l.ms).sort((x, y) => x - y);
    out.frameTask = steady.length ? steady[Math.floor(steady.length / 2)] : 0;
    a.destroy();
    return out;
  });
  expect(r.shownMs >= 0 && r.shownMs <= 100, `the drawn form took ${r.shownMs} ms to show`);
  expect(r.modeAtStart === "2d", "she did not start in the drawn form");
  expect(r.threeAtShow === 0 && r.threeAtResolve === 0, `${r.threeAtShow} 3D files had been asked for when the drawn form showed`);
  expect(r.threeFiles > 0 && r.inOrder, `a 3D file was asked for at ${r.firstThreeMs} ms, the drawn form showed at ${r.shownMs} ms`);
  expect(r.modeAfterEntrance === "3d", "the entrance did not bring the 3D form");
  expect(r.build && r.build.turns >= 6, "the 3D figure was not put together in turns");
  expect(r.build.longest <= 50, `one turn of the 3D set-up took ${r.build.longest} ms`);
  const worst = r.long.reduce((m, l) => Math.max(m, l.ms), 0);
  notes.push(`drawn form shown after ${r.shownMs} ms (promise after ${r.resolvedMs} ms); first 3D file asked for after ${r.firstThreeMs} ms`);
  notes.push(`3D set-up: ${r.build.turns} turns, longest ${r.build.longest} ms, ${r.build.work} ms of work spread over ${r.build.total} ms; long tasks seen after the first picture: ${r.long.length}`);
  expect(r.slowest <= 50, `one of her own steps held the page for ${r.slowest} ms`);
  // Where 3D is drawn by the processor (as in this check) every single picture already holds the page
  // for longer than 50 ms; her preparation must then not hold it much longer than a few pictures do.
  const allowed = Math.max(50, r.frameTask * 5);
  expect(worst <= allowed, `the page was held for ${worst} ms while she was prepared (allowed here: ${allowed} ms)`);
  if (r.frameTask > 50) notes.push(`3D is drawn without a graphics chip here: every picture holds the page for about ${r.frameTask} ms, the longest hold while she was prepared was ${worst} ms; her own longest step took ${r.slowest} ms`);
  await context.close();
});

// ---------------------------------------------------------------- 2. entrance in 3D, then 2D
check("policy 3D first then 2D: entrance in 3D, settles to 2D, renderer released", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ policy: { first: "3d", then: "2d", backTo2dMs: 60000 }, frameProbe: lab.fast, adaptive: true });
    const start = a.mode;
    const t0 = performance.now();
    const greeted = await a.entrance();
    const entranceMs = Math.round(performance.now() - t0);
    const during = { mode: a.mode, paused: a.form("3d") && a.form("3d").isPaused, layer3d: getComputedStyle(document.querySelector(".s-layer--3d")).visibility };
    const settledTo = await a.settle();
    await lab.sleep(100);
    const f = a.form("3d");
    const out = {
      start,
      greeted,
      entranceMs,
      during,
      settledTo,
      after: {
        mode: a.mode,
        paused: f.isPaused,
        released: f.released,
        layer3d: getComputedStyle(document.querySelector(".s-layer--3d")).visibility,
        layer2d: getComputedStyle(document.querySelector(".s-layer--2d")).visibility,
      },
      events: lab.events.filter((e) => e.kind === "mode").map((e) => e.mode + ":" + e.by),
      quality: lab.events.filter((e) => e.kind === "quality").length,
    };
    a.destroy();
    return out;
  });
  expect(r.start === "2d", "she did not start in the drawn form");
  expect(r.greeted === "3d" && r.during.mode === "3d" && r.during.layer3d === "visible" && !r.during.paused, "the entrance did not play in 3D: " + JSON.stringify(r.during));
  expect(r.entranceMs > 1500, `the entrance ended after only ${r.entranceMs} ms`);
  expect(r.settledTo === "2d" && r.after.mode === "2d", "she did not settle into the drawn form");
  expect(r.after.paused && r.after.released && r.after.layer3d === "hidden" && r.after.layer2d === "visible", "the 3D renderer was not rested and released: " + JSON.stringify(r.after));
  expect(r.events.join(",") === "3d:entrance,2d:settle", "changes of form reported: " + r.events.join(","));
  expect(r.quality === 0, "a device that keeps up was reported as slow");
  notes.push(`entrance in 3D took ${r.entranceMs} ms including the wait for the 3D figure`);
  await context.close();
});

// ---------------------------------------------------------------- 3. back to 2D by herself
check("back to 2D after backTo2dMs without interaction; interaction keeps 3D; hidden page releases", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  await page.evaluate(async () => {
    const lab = window.__lab;
    lab.a = await lab.create({ policy: { first: "3d", then: "2d", backTo2dMs: 1500 }, frameProbe: lab.fast });
    await lab.a.entrance();
    lab.t3 = performance.now();
  });
  expect((await page.evaluate(() => window.__lab.a.mode)) === "3d", "no 3D after the entrance");
  // the person keeps moving the pointer over her: she stays in 3D
  const box = await page.locator(".lab-stage").boundingBox();
  for (let i = 0; i < 12; i++) {
    await page.mouse.move(box.x + box.width * (0.3 + 0.03 * i), box.y + box.height * 0.5);
    await page.waitForTimeout(200);
  }
  const kept = await page.evaluate(() => ({ mode: window.__lab.a.mode, ms: Math.round(performance.now() - window.__lab.t3) }));
  expect(kept.mode === "3d" && kept.ms > 2000, `she left 3D while the pointer was on her (${kept.mode} after ${kept.ms} ms)`);
  await page.mouse.move(2, 2);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const t0 = performance.now();
    const ok = await lab.until(() => lab.a.mode === "2d", 6000);
    const ms = Math.round(performance.now() - t0);
    await lab.sleep(60);
    const f = lab.a.form("3d");
    return { ok, ms, released: f.released, paused: f.isPaused, events: lab.events.filter((e) => e.kind === "mode").map((e) => e.mode + ":" + e.by) };
  });
  expect(r.ok && r.released && r.paused, "she did not return to the drawn form by herself: " + JSON.stringify(r));
  expect(r.ms >= 800 && r.ms < 4500, `she returned after ${r.ms} ms (asked: 1500 ms after the last interaction)`);
  expect(r.events[r.events.length - 1] === "2d:idle", "the return was reported as " + r.events[r.events.length - 1]);
  // a hidden stage: a moment brings 3D back, hiding the page sends her to 2D at once
  const h = await page.evaluate(async () => {
    const lab = window.__lab;
    const m = await lab.a.moment("celebrate");
    const inThree = lab.a.mode;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
    await lab.until(() => lab.a.mode === "2d", 3000);
    const f = lab.a.form("3d");
    const hidden = { mode: lab.a.mode, released: f.released, paused: f.isPaused, flatPaused: document.querySelector(".s-fig").classList.contains("s-paused") };
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    document.dispatchEvent(new Event("visibilitychange"));
    await lab.sleep(80);
    const back = { mode: lab.a.mode, flatPaused: document.querySelector(".s-fig").classList.contains("s-paused") };
    const last = lab.events.filter((e) => e.kind === "mode").map((e) => e.mode + ":" + e.by).slice(-2);
    lab.a.destroy();
    return { m, inThree, hidden, back, last };
  });
  expect(h.inThree === "3d" && h.m.mode === "3d" && h.m.gesture === "celebrate", "the moment did not bring 3D back: " + JSON.stringify(h.m));
  expect(h.hidden.mode === "2d" && h.hidden.released && h.hidden.paused && h.hidden.flatPaused, "a hidden page did not rest her: " + JSON.stringify(h.hidden));
  expect(h.back.mode === "2d" && !h.back.flatPaused, "she did not wake in the drawn form: " + JSON.stringify(h.back));
  expect(h.last.join(",") === "3d:moment,2d:hidden", "reported: " + h.last.join(","));
  notes.push(`returned to 2D ${r.ms} ms after the pointer left her (asked: 1500 ms)`);
  await context.close();
});

// ---------------------------------------------------------------- 4. tap reactions
check("tap reactions never repeat twice running; the keyboard reaches her through a labelled control", "any", async (browser) => {
  const { context, page } = await open(browser, { query: "&lang=en" });
  await page.evaluate(async () => {
    const lab = window.__lab;
    lab.a = await lab.create({ policy: { first: "2d", then: "2d" }, label: "Dr Salma. Press to say hello" });
  });
  const control = page.locator(".s-avatar-tap");
  expect((await control.count()) === 1, "there is no control over her");
  expect((await control.getAttribute("aria-label")) === "Dr Salma. Press to say hello", "the control does not carry the given name");
  expect((await control.evaluate((b) => b.tagName + ":" + b.type)) === "BUTTON:button", "the control is not a button");
  const box = await control.boundingBox();
  for (let i = 0; i < 14; i++) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.4);
    await page.waitForTimeout(140);
  }
  // the keyboard: Tab reaches her, Enter and Space make her react
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  let focused = "";
  for (let i = 0; i < 12 && focused !== "s-avatar-tap"; i++) {
    await page.keyboard.press("Tab");
    focused = await page.evaluate(() => document.activeElement && document.activeElement.className);
  }
  expect(focused === "s-avatar-tap", "the Tab key did not reach her control (focus on: " + focused + ")");
  const ring = await control.evaluate((b) => getComputedStyle(b).outlineStyle + " " + getComputedStyle(b).outlineWidth);
  expect(/solid/.test(ring) && !/ 0px/.test(ring), "her control shows no focus ring: " + ring);
  for (const key of ["Enter", "Space", "Enter", "Space", "Enter", "Enter"]) {
    await page.keyboard.press(key);
    await page.waitForTimeout(140);
  }
  const r = await page.evaluate(() => {
    const lab = window.__lab;
    const names = lab.events.filter((e) => e.kind === "react").map((e) => e.name);
    const g = document.querySelector(".s-fig").getAttribute("data-g");
    // while she holds up her hand for a danger sign, a tap is not answered
    lab.a.setState("concerned");
    const concerned = lab.a.react();
    lab.a.setState("idle");
    const asked = lab.a.react("heart");
    const hidden = [...document.querySelectorAll(".s-layer")].every((l) => l.getAttribute("aria-hidden") === "true");
    lab.a.destroy();
    return { names, g, concerned, asked, hidden };
  });
  expect(r.names.length === 20, `20 taps and key presses gave ${r.names.length} reactions`);
  expect(r.names[0] === "wave" && r.names[1] === "nod", "the first reactions were " + r.names.slice(0, 2).join(", "));
  for (let i = 1; i < r.names.length; i++) expect(r.names[i] !== r.names[i - 1], `the same reaction twice running: ${r.names.join(" ")}`);
  expect(new Set(r.names).size >= 4, "too little variety: " + [...new Set(r.names)].join(", "));
  expect(r.concerned === "" && r.asked === "heart", "reactions on request: " + JSON.stringify([r.concerned, r.asked]));
  expect(r.hidden, "the drawings under the control are announced a second time");
  notes.push("reactions to 20 taps and key presses: " + r.names.join(" "));
  await context.close();
});

// ---------------------------------------------------------------- 5. eyes follow the pointer
check("eyes and head follow the pointer, in both forms, and return to the viewer", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  await page.evaluate(async () => {
    const lab = window.__lab;
    lab.a = await lab.create({ policy: { first: "2d", then: "2d" }, habits: false });
    lab.gaze2d = () => {
      const cs = document.querySelector(".s-fig").style;
      return { gx: parseFloat(cs.getPropertyValue("--s-gx")) || 0, gy: parseFloat(cs.getPropertyValue("--s-gy")) || 0, lx: parseFloat(cs.getPropertyValue("--s-lx")) || 0 };
    };
  });
  const box = await page.locator(".lab-stage").boundingBox();
  const cy = box.y + box.height * 0.36;
  // the drawn form holds her eyes still only between her own small eye movements: take the mean of a few readings
  const read2d = async () => {
    let lx = 0;
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(90);
      lx = (await page.evaluate(() => window.__lab.gaze2d())).lx;
    }
    return lx;
  };
  await page.mouse.move(box.x + box.width * 0.5, cy);
  await page.waitForTimeout(120);
  await page.mouse.move(box.x + box.width * 0.02, cy, { steps: 4 });
  const left = await read2d();
  await page.mouse.move(box.x + box.width * 0.98, cy, { steps: 4 });
  const right = await read2d();
  // in the turned-over drawing a look to the viewer's left is a positive number
  expect(left > 0.3 && right < -0.3, `the drawn form did not follow the pointer (left ${left}, right ${right})`);
  expect(Math.abs(left) <= 1 && Math.abs(right) <= 1, "the look went past its limits");
  await page.waitForTimeout(3100);
  const back = (await page.evaluate(() => window.__lab.gaze2d())).lx;
  expect(Math.abs(back) < 0.05, `she did not look back at the viewer (${back})`);
  // the same in 3D
  await page.evaluate(async () => {
    const lab = window.__lab;
    await lab.a.setMode("3d", { animate: false });
    lab.pose = () => lab.a.form("3d").pose;
  });
  expect((await page.evaluate(() => window.__lab.a.mode)) === "3d", "3D did not come when the person chose it");
  await page.mouse.move(box.x + box.width * 0.5, cy);
  await page.waitForTimeout(900);
  const mid = await page.evaluate(() => window.__lab.pose());
  await page.mouse.move(box.x + box.width * 0.02, cy, { steps: 3 });
  await page.waitForTimeout(1300);
  const l3 = await page.evaluate(() => window.__lab.pose());
  await page.mouse.move(box.x + box.width * 0.98, cy, { steps: 3 });
  await page.waitForTimeout(1300);
  const r3 = await page.evaluate(() => window.__lab.pose());
  expect(l3.yaw < mid.yaw - 0.05 && r3.yaw > mid.yaw + 0.05, `the 3D head did not follow (yaw left ${l3.yaw.toFixed(3)}, middle ${mid.yaw.toFixed(3)}, right ${r3.yaw.toFixed(3)})`);
  expect(Math.abs(l3.yaw) < 0.4 && Math.abs(r3.yaw) < 0.4, "the 3D head turned past a natural limit");
  await page.waitForTimeout(4200);
  const b3 = await page.evaluate(() => window.__lab.pose());
  expect(Math.abs(b3.yaw) < Math.abs(r3.yaw) * 0.6, `the 3D head did not come back (${b3.yaw.toFixed(3)})`);
  notes.push(`pointer follow: drawn form look ${left.toFixed(2)} / ${right.toFixed(2)}; 3D head turn ${l3.yaw.toFixed(2)} / ${r3.yaw.toFixed(2)} rad, back to ${b3.yaw.toFixed(2)}`);
  await page.evaluate(() => window.__lab.a.destroy());
  await context.close();
});

// ---------------------------------------------------------------- 6. a moment without 3D drawing
check("moment() plays the same gesture in 2D when the browser cannot draw 3D", "nowebgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ policy: { first: "3d", then: "2d", moments: true } });
    const device = a.device;
    const greeted = await a.entrance();
    const out = [];
    for (const name of ["celebrate", "farewell", "welcome"]) {
      const m = await a.moment(name);
      await lab.sleep(120);
      out.push({ name, mode: m.mode, gesture: m.gesture, shown: document.querySelector(".s-fig").getAttribute("data-g") });
    }
    const chosen = await a.setMode("3d");
    const res = {
      device,
      capable: a.capable,
      greeted,
      out,
      chosen,
      choice: a.choice,
      library: performance.getEntriesByType("resource").some((e) => /vendor\/three\//.test(e.name)),
      canvases: document.querySelectorAll("canvas").length,
    };
    a.destroy();
    return res;
  });
  expect(r.device.webgl === false && r.device.reason === "no-webgl" && r.capable === false, "the device report is " + JSON.stringify(r.device));
  expect(r.greeted === "2d", "the entrance did not stay in the drawn form");
  expect(r.out[0].mode === "2d" && r.out[0].gesture === "celebrate" && r.out[0].shown === "celebrate", "celebrate: " + JSON.stringify(r.out[0]));
  expect(r.out[1].gesture === "wave" && r.out[1].shown === "wave" && r.out[2].shown === "wave", "farewell and welcome: " + JSON.stringify(r.out.slice(1)));
  expect(r.chosen === "2d" && r.choice === null, "asking for 3D where it cannot be drawn gave " + r.chosen);
  expect(!r.library && r.canvases === 0, "the 3D library was fetched although it cannot be used");
  await context.close();
});

check("moment() brings 3D back briefly, then she returns to 2D; the person's own choice wins", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ policy: { first: "3d", then: "2d", backTo2dMs: 60000 }, frameProbe: lab.fast });
    await a.entrance();
    await a.settle();
    const t0 = performance.now();
    const m = await a.moment("celebrate");
    const switchMs = Math.round(performance.now() - t0);
    const gesture3d = a.form("3d").pose.gesture;
    const back = await lab.until(() => a.mode === "2d", 7000);
    const stayMs = Math.round(performance.now() - t0);
    // the person chooses the drawn form: moments stay in 2D from now on
    await a.setMode("2d");
    const m2 = await a.moment("celebrate");
    // the person chooses 3D: it stays, whatever the policy says
    await a.setMode("3d", { animate: false });
    const settled = await a.settle();
    await lab.sleep(300);
    const stays = a.mode;
    const given = await a.setMode("auto", { animate: false });
    const ev = lab.events.filter((e) => e.kind === "mode").map((e) => e.mode + ":" + e.by);
    a.destroy();
    return { m, switchMs, gesture3d, back, stayMs, m2, settled, stays, given, ev };
  });
  expect(r.m.mode === "3d" && r.gesture3d === "celebrate", "the moment did not play in 3D: " + JSON.stringify(r.m));
  expect(r.back && r.stayMs > 2500, `she did not return to 2D after the moment (${r.stayMs} ms)`);
  expect(r.m2.mode === "2d" && r.m2.gesture === "celebrate", "after the person chose 2D a moment came in " + r.m2.mode);
  expect(r.settled === "3d" && r.stays === "3d", "the person's choice of 3D was not kept");
  expect(r.given === "2d", "giving the choice back did not return to the policy's form");
  expect(r.ev.includes("2d:person") && r.ev.includes("3d:person"), "the person's choices were not reported: " + r.ev.join(","));
  notes.push(`a moment brought 3D back in ${r.switchMs} ms and she was in 2D again after ${r.stayMs} ms`);
  await context.close();
});

// ---------------------------------------------------------------- 7. a slow device
check("slow frames lower the pixel ratio, then cap at 30 a second, then fall back to 2D with the reason", "webgl", async (browser) => {
  const { context, page } = await open(browser, { scale: 2 });
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ policy: { first: "3d", then: "2d", backTo2dMs: 60000 }, adaptive: true, frameProbe: () => 80 });
    const seen = [];
    a.onQuality((q) => seen.push({ ...q, ratio: a.form("3d") ? a.form("3d").quality.ratio : 0, fps: a.form("3d") ? a.form("3d").quality.fps : 0, mode: a.mode }));
    const t0 = performance.now();
    const greeted = await a.entrance();
    const ok = await lab.until(() => a.mode === "2d" && seen.length >= 3, 20000);
    const ms = Math.round(performance.now() - t0);
    await lab.sleep(80);
    const f = a.form("3d");
    const after = { mode: a.mode, capable: a.capable, released: f.released, quality: a.quality };
    // by herself she does not go back to 3D on this device...
    const m = await a.moment("celebrate");
    // ...but the person may still ask for it, and it then stays
    const asked = await a.setMode("3d", { animate: false });
    await lab.until(() => seen.length >= 4, 8000);
    const kept = a.mode;
    const ev = lab.events.filter((e) => e.kind === "mode").map((e) => e.mode + ":" + e.by);
    a.destroy();
    return { greeted, ok, ms, seen, after, m, asked, kept, ev };
  });
  expect(r.ok, "she did not fall back to the drawn form: " + JSON.stringify(r.seen));
  const levels = r.seen.slice(0, 3).map((q) => q.level).join(",");
  expect(levels === "ratio,fps30,2d", "quality steps reported: " + levels);
  expect(r.seen.slice(0, 3).every((q) => q.reason === "slow-frames" && q.frameMs >= 70 && q.frameMs <= 90), "reasons: " + JSON.stringify(r.seen.slice(0, 3)));
  expect(r.seen[0].ratio < 2 && r.seen[0].fps === 0 && r.seen[1].fps === 30, "the steps were not applied: " + JSON.stringify(r.seen.slice(0, 2)));
  expect(r.seen[2].fellBack === true && r.after.mode === "2d" && r.after.released && r.after.capable === false, "after the fall-back: " + JSON.stringify(r.after));
  expect(r.ev.includes("2d:quality"), "the fall-back was not reported as a change of form: " + r.ev.join(","));
  expect(r.m.mode === "2d" && r.m.gesture === "celebrate", "a moment went to 3D on a device that does not keep up");
  expect(r.asked === "3d" && r.kept === "3d", "the person's own choice of 3D was not kept on the slow device");
  expect(r.seen.length >= 4 && r.seen[3].level === "2d" && r.seen[3].fellBack === false, "the report for the kept choice: " + JSON.stringify(r.seen[3]));
  notes.push(`slow device (80 ms a picture): steps ${levels} within ${r.ms} ms; pixel ratio 2 -> ${r.seen[0].ratio.toFixed(2)}`);
  await context.close();
});

// ---------------------------------------------------------------- 8. reduced motion
check("reduced motion: no gestures, no habits, no 3D by herself; she still blinks, breathes and speaks", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ policy: { first: "3d", then: "2d" }, reducedMotion: true });
    const fig = document.querySelector(".s-fig");
    const greeted = await a.entrance();
    const tried = {};
    for (const g of ["wave", "explain", "celebrate", "nod", "steth"]) {
      a.gesture(g);
      tried[g] = fig.getAttribute("data-g");
    }
    const auto = a.autoGesture("Hello and welcome");
    const afterAuto = fig.getAttribute("data-g");
    const reaction = a.react();
    const exprAfterTap = fig.getAttribute("data-expr");
    const habit = a.habit("tuck");
    const m = await a.moment("celebrate");
    a.acknowledge();
    const afterAll = fig.getAttribute("data-g");
    a.speak.hold("aa");
    await lab.sleep(120);
    const mouth = fig.getAttribute("data-m");
    a.speak.stop();
    const lid = [];
    for (let i = 0; i < 70 && lid.length < 1; i++) {
      await lab.sleep(100);
      if (fig.getAttribute("data-lid") !== "0") lid.push(fig.getAttribute("data-lid"));
    }
    const anim = (sel) => getComputedStyle(fig.querySelector(sel)).animationName;
    const out = {
      greeted,
      tried,
      auto,
      afterAuto,
      reaction,
      exprAfterTap,
      habit,
      m,
      afterAll,
      mouth,
      blinked: lid.length > 0,
      breath: anim(".s-breath") + " " + getComputedStyle(fig.querySelector(".s-breath")).animationDuration,
      sway: anim(".s-hs"),
      hands: anim(".s-hand-w"),
      capable: a.capable,
      reason: a.device.reason,
      library: performance.getEntriesByType("resource").some((e) => /vendor\/three\//.test(e.name)),
    };
    a.destroy();
    return out;
  });
  expect(r.greeted === "2d" && !r.library && r.capable === false && r.reason === "reduced-motion", "3D came by itself with reduced motion: " + JSON.stringify([r.greeted, r.library, r.reason]));
  expect(Object.values(r.tried).every((v) => v === null) && r.afterAuto === null && r.afterAll === null, "a gesture played with reduced motion: " + JSON.stringify(r.tried));
  expect(r.reaction === "smile" && r.exprAfterTap === "smile", "a tap with reduced motion gave " + r.reaction);
  expect(r.habit === "" && r.m.gesture === "" && r.m.mode === "2d", "a habit or a moment moved her: " + JSON.stringify([r.habit, r.m]));
  expect(r.mouth === "aa", "her mouth did not move (" + r.mouth + ")");
  expect(r.blinked, "she did not blink within 7 seconds");
  expect(/^s-breath 8s$/.test(r.breath) && r.sway === "none" && r.hands === "none", "movements left on: " + JSON.stringify([r.breath, r.sway, r.hands]));
  await context.close();
});

// ---------------------------------------------------------------- 9. speaking, listening, habits
check("alive: nod on a question, lean while listening, hands at phrase starts, habits never twice running", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ policy: { first: "2d", then: "2d" }, pointTo: "down" });
    const fig = document.querySelector(".s-fig");
    // gestures of the drawn form, in the order they were shown
    const shown = [];
    const mo = new MutationObserver(() => {
      const g = fig.getAttribute("data-g");
      if (g && shown[shown.length - 1] !== g) shown.push(g);
    });
    mo.observe(fig, { attributes: true, attributeFilter: ["data-g"] });
    a.setState("listening");
    await lab.sleep(900);
    const leanScale = new DOMMatrixReadOnly(getComputedStyle(fig.querySelector(".s-all")).transform).a;
    a.acknowledge();
    await lab.sleep(60);
    const ack = fig.getAttribute("data-g");
    // the answer comes a moment after the question
    await lab.sleep(900);
    a.setState("speaking");
    shown.length = 0;
    const text = "Don't worry, this is normal after a vaccine. There are three doses: the first at two months, the second at four. Go to the emergency department right now if she has trouble breathing.";
    const run = a.speak.fromText(text, "en", { rate: 1.25 });
    await lab.sleep(run.duration + 400);
    const spoken = shown.slice();
    a.setState("idle");
    // her habits: each one asked for by name shows; by herself she never repeats one
    const names = ["steth", "badge", "shift", "tuck", "smile"];
    const byName = {};
    for (const n of names) {
      byName[n] = a.habit(n);
      await lab.sleep(40);
    }
    const picks = [];
    const realRandom = Math.random;
    // a die that keeps landing on the same side: she still does not repeat herself
    let roll = 0;
    Math.random = () => [0.05, 0.05, 0.05, 0.5, 0.5, 0.9][roll++ % 6];
    for (let i = 0; i < 12; i++) picks.push(a.habit());
    Math.random = realRandom;
    // in 3D the habits move her hands and her eyes
    await a.setMode("3d", { animate: false });
    const f = a.form("3d");
    a.habit("steth");
    await lab.until(() => f.pose.gazeY < -0.2, 4000);
    const steth = { gesture: f.pose.gesture, gazeY: f.pose.gazeY };
    a.setState("listening");
    await lab.until(() => f.pose.lean > 0.8, 4000);
    const lean3d = f.pose.lean;
    a.setState("idle");
    a.gesture("point");
    await lab.sleep(60);
    const pointed = f.pose.gesture;
    mo.disconnect();
    a.destroy();
    return { leanScale, ack, spoken, byName, picks, steth, lean3d, pointed, duration: run.duration };
  });
  expect(r.leanScale > 1.02, "she did not lean in while listening (" + r.leanScale + ")");
  expect(r.ack === "nod", "no nod when a question arrived (" + r.ack + ")");
  expect(r.spoken[0] === "heart" && r.spoken.includes("count") && r.spoken[r.spoken.length - 1] === "stop", "gestures while speaking: " + r.spoken.join(", "));
  expect(Object.entries(r.byName).every(([k, v]) => k === v), "habits by name: " + JSON.stringify(r.byName));
  expect(r.picks.every((p) => p), "a habit did not play: " + r.picks.join(" "));
  for (let i = 1; i < r.picks.length; i++) expect(r.picks[i] !== r.picks[i - 1], "the same habit twice running: " + r.picks.join(" "));
  expect(r.steth.gesture === "steth" && r.steth.gazeY < -0.2, "the 3D habit: " + JSON.stringify(r.steth));
  expect(r.lean3d > 0.8, "the 3D figure did not lean in while listening");
  expect(r.pointed === "pointDown", "pointing at the answer card: " + r.pointed);
  notes.push("hands while speaking a three-phrase answer: " + r.spoken.join(", "));
  await context.close();
});

// ---------------------------------------------------------------- 10. nothing is left behind
check("destroy leaves no listeners, timers, frames or elements", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const live = window.__live;
    // the style sheet of the drawn form stays with the page; it is loaded before the count starts
    const warm = await lab.create({ policy: { first: "2d", then: "2d" } });
    warm.destroy();
    warm.stage.remove();
    await lab.sleep(50);
    live.mark();
    const before = { canvases: document.querySelectorAll("canvas").length, nodes: document.body.querySelectorAll("*").length };
    const a = await lab.create({ policy: { first: "3d", then: "2d", backTo2dMs: 30000 }, frameProbe: lab.fast, adaptive: true });
    const stage = a.stage;
    await a.entrance();
    a.react();
    a.acknowledge();
    a.setState("speaking");
    a.speak.fromText("Hello and welcome. Here are two steps to follow.", "en", {});
    await lab.sleep(500);
    a.setState("idle");
    a.habit("tuck");
    await a.settle();
    await a.moment("farewell");
    a.lookAt(0.4, 0.2);
    const busy = live.left();
    a.destroy();
    // every later call is harmless
    a.gesture("wave");
    a.react();
    a.setMode("3d");
    await a.moment("celebrate");
    a.destroy();
    const leftAtOnce = live.left();
    await lab.sleep(400);
    const left = live.left();
    const children = stage.children.length;
    stage.remove();
    const after = { canvases: document.querySelectorAll("canvas").length, nodes: document.body.querySelectorAll("*").length, avatars: document.querySelectorAll(".s-avatar, .s-fig, .s3d, .s-avatar-tap").length };
    // a figure that is removed while 3D is still being prepared
    live.mark();
    const b = await lab.create({ policy: { first: "3d", then: "2d" }, frameProbe: lab.fast });
    const stageB = b.stage;
    const going = b.entrance();
    await lab.sleep(30);
    b.destroy();
    await going;
    await lab.sleep(1500);
    const early = { left: live.left(), children: stageB.children.length, canvases: document.querySelectorAll("canvas").length };
    stageB.remove();
    return { before, busy, leftAtOnce, left, children, after, early };
  });
  expect(r.busy.listeners.length > 3, "the count of listeners does not work: " + JSON.stringify(r.busy));
  expect(r.leftAtOnce.listeners.length === 0, "listeners left: " + r.leftAtOnce.listeners.join("; "));
  expect(r.left.timers === 0 && r.left.frames === 0 && r.left.idles === 0, "timers or frames left: " + JSON.stringify(r.left));
  expect(r.children === 0 && r.after.avatars === 0 && r.after.canvases === r.before.canvases && r.after.nodes === r.before.nodes, "elements left: " + JSON.stringify(r.after));
  expect(r.early.left.listeners.length === 0 && r.early.left.timers === 0 && r.early.left.frames === 0 && r.early.children === 0 && r.early.canvases === 0, "left after an early removal: " + JSON.stringify(r.early));
  notes.push(`while alive she held ${r.busy.listeners.length} listeners and ${r.busy.timers} timers; after destroy: none`);
  await context.close();
});

// ---------------------------------------------------------------- Dr Omar, her colleague
// The same module shows Dr Omar (option character: "omar"); his own checks follow. Hers above are
// unchanged.

// 14. both of his forms are made, from the one module, by the same code path
check("Dr Omar: both forms mount; the drawn one at once, the 3D one built in turns", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const t0 = performance.now();
    const a = await lab.create({ character: "omar", policy: { first: "3d", then: "2d" }, frameProbe: lab.fast });
    const shownMs = Math.round(performance.now() - t0);
    const start = { mode: a.mode, character: a.character, attr: document.querySelector(".s-avatar").getAttribute("data-character") };
    await a.entrance();
    const f3 = a.form("3d");
    const out = { shownMs, start, mode: a.mode, three: f3 ? f3.character : "", build: f3 ? f3.build : null, two: !!a.form("2d"), habits: a.habits };
    // the same measure as hers (how long one picture holds the page on this machine), and the
    // time between two pictures while he runs freely
    window.__live.long.length = 0;
    let ticks = 0;
    let counting = true;
    const tick = () => {
      ticks++;
      if (counting) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const tA = performance.now();
    await lab.sleep(1200);
    counting = false;
    out.frameMs = Math.round((performance.now() - tA) / Math.max(1, ticks));
    const steady = window.__live.long.map((l) => l.ms).sort((x, y) => x - y);
    out.frameTask = steady.length ? steady[Math.floor(steady.length / 2)] : 0;
    a.destroy();
    return out;
  });
  expect(r.start.mode === "2d" && r.shownMs <= 100, `his drawn form was not there at once (${r.shownMs} ms, ${r.start.mode})`);
  expect(r.start.character === "omar" && r.start.attr === "omar", "the figure does not say it is Dr Omar: " + JSON.stringify(r.start));
  expect(r.mode === "3d" && r.three === "omar", "his entrance did not show his 3D form: " + JSON.stringify([r.mode, r.three]));
  expect(r.two, "his drawn form is missing");
  expect(r.build && r.build.turns >= 6 && r.build.longest <= 50, "his 3D figure was not put together in short turns: " + JSON.stringify(r.build));
  expect(r.habits.includes("tie") && !r.habits.includes("tuck"), "his habits: " + r.habits.join(", "));
  notes.push(`Dr Omar: drawn form after ${r.shownMs} ms; 3D set-up ${r.build.turns} turns, longest ${r.build.longest} ms; one 3D picture every ${r.frameMs} ms here${r.frameTask > 50 ? `, holding the page for about ${r.frameTask} ms` : " (no picture held the page over 50 ms)"}`);
  await context.close();
});

// 15. his badge carries his name in both forms; the screen reader is told his name
check("Dr Omar: his badge reads «د. عمر» with AI under it in both forms, and his name is announced", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ character: "omar", mode: "3d", frameProbe: lab.fast, lang: "ar" });
    const svg = a.form("2d").el.querySelector("svg.s-svg");
    const out = {
      name2d: svg.querySelector(".s-badge-name").textContent,
      tag2d: svg.querySelector(".s-badge-ai").textContent,
      name3d: a.form("3d").badgeText,
      label: svg.getAttribute("aria-label"),
      control: document.querySelector(".s-avatar-tap").getAttribute("aria-label"),
      salma: document.body.innerHTML.includes("سلمى"),
    };
    a.destroy();
    return out;
  });
  expect(r.name2d === "د. عمر" && r.tag2d === "AI", "drawn badge: " + JSON.stringify([r.name2d, r.tag2d]));
  expect(r.name3d === "د. عمر", "3D badge: " + r.name3d);
  expect(/عمر/.test(r.label) && /عمر/.test(r.control), "his name is not announced: " + JSON.stringify([r.label, r.control]));
  expect(!r.salma, "her name appears on his figure");
  await context.close();
});

// 15b. her badge carries her name with the small "AI" tag in both forms, like his; the screen reader hears that she works with AI
check("Dr Salma: her badge reads «د. سلمى» with the AI tag in both forms, and the screen reader hears that she works with AI", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ character: "salma", mode: "3d", frameProbe: lab.fast, lang: "ar" });
    const svg = a.form("2d").el.querySelector("svg.s-svg");
    const out = {
      name2d: svg.querySelector(".s-badge-name").textContent,
      tag2d: !!svg.querySelector(".s-badge-ai"),
      name3d: a.form("3d").badgeText,
      label: svg.getAttribute("aria-label"),
      control: document.querySelector(".s-avatar-tap").getAttribute("aria-label"),
    };
    a.destroy();
    return out;
  });
  expect(r.name2d === "د. سلمى" && r.tag2d, "drawn badge: " + JSON.stringify([r.name2d, r.tag2d]));
  expect(r.name3d === "د. سلمى", "3D badge: " + r.name3d);
  expect(/سلمى/.test(r.label) && /الذكاء الاصطناعي/.test(r.label) && /الذكاء الاصطناعي/.test(r.control) && !/طبيبة/.test(r.label + " " + r.control), "her label: " + JSON.stringify([r.label, r.control]));
  await context.close();
});

// 16. his mouth shapes change the picture in both forms
check("Dr Omar: mouth shapes change the picture in both forms", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ character: "omar", mode: "3d", frameProbe: lab.fast });
    const f3 = a.form("3d");
    f3.pause();
    f3.still(true);
    const pic3 = (w) => {
      for (let i = 0; i < 30; i++) {
        f3.setMouth(w);
        f3.advance(1 / 60);
      }
      return f3.snapshot();
    };
    const rest3 = pic3({});
    const shapes3 = ["aa", "ee", "oo", "fv", "mbp"].map((v) => pic3({ [v]: 1 }));
    await a.setMode("2d", { animate: false });
    const fig = a.form("2d").el;
    const shapes2 = [];
    for (const v of ["aa", "ee", "oo", "fv", "mbp"]) {
      a.speak.hold(v);
      await lab.sleep(260);
      shapes2.push(fig.getAttribute("data-m"));
    }
    a.speak.stop();
    await lab.sleep(260);
    const rest2 = fig.getAttribute("data-m");
    // a drawn mouth shape is visible and has its own drawing
    const shown = [...fig.querySelectorAll(".s-m")].filter((m) => getComputedStyle(m).display !== "none").map((m) => m.getAttribute("class"));
    a.destroy();
    return { same3: shapes3.filter((x) => x === rest3).length, distinct3: new Set(shapes3).size, ok3: !!rest3, shapes2, rest2, shown };
  });
  expect(r.ok3 && r.same3 === 0 && r.distinct3 === 5, `3D mouth shapes did not change the picture (same as rest: ${r.same3}, distinct: ${r.distinct3})`);
  expect(new Set(r.shapes2).size >= 4 && !r.shapes2.includes("rest"), "drawn mouth shapes: " + r.shapes2.join(", "));
  expect(r.shown.length === 1, "drawn mouths shown at once: " + r.shown.join("; "));
  await context.close();
});

// 17. a tap makes him react, in both forms
check("Dr Omar: a tap makes him react in both forms, never the same way twice running", "webgl", async (browser) => {
  const { context, page } = await open(browser, { query: "&lang=en" });
  await page.evaluate(async () => {
    const lab = window.__lab;
    lab.a = await lab.create({ character: "omar", mode: "3d", frameProbe: lab.fast });
  });
  const control = page.locator(".s-avatar-tap");
  const box = await control.boundingBox();
  const tap = async () => {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.4);
    await page.waitForTimeout(160);
  };
  await tap();
  const in3d = await page.evaluate(() => ({ gesture: window.__lab.a.form("3d").pose.gesture, mode: window.__lab.a.mode }));
  await tap();
  await page.evaluate(() => window.__lab.a.setMode("2d", { animate: false }));
  // in the drawn form: each reaction that moves him shows as that movement on the drawing
  const in2d = [];
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(1500);
    await tap();
    in2d.push(
      await page.evaluate(() => {
        const names = window.__lab.events.filter((e) => e.kind === "react").map((e) => e.name);
        return { name: names[names.length - 1], g: document.querySelector(".s-fig").getAttribute("data-g") };
      })
    );
  }
  const r = await page.evaluate(() => {
    const names = window.__lab.events.filter((e) => e.kind === "react").map((e) => e.name);
    window.__lab.a.destroy();
    return names;
  });
  expect(in3d.mode === "3d" && in3d.gesture === "wave", "his 3D form did not wave at the first tap: " + JSON.stringify(in3d));
  expect(r.length === 6 && r[0] === "wave" && r[1] === "nod", "reactions: " + r.join(" "));
  for (let i = 1; i < r.length; i++) expect(r[i] !== r[i - 1], "the same reaction twice running: " + r.join(" "));
  const moving = in2d.filter((x) => x.name !== "blink");
  expect(moving.length > 0 && moving.every((x) => x.g === x.name), "his drawn form did not show the reactions: " + JSON.stringify(in2d));
  await context.close();
});

// 18. the change from 3D to 2D keeps his head where it was
check("Dr Omar: the cross-fade from 3D to 2D keeps the framing of his head", "webgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ character: "omar", mode: "3d", frameProbe: lab.fast });
    await lab.sleep(300);
    const stage = a.stage.getBoundingClientRect();
    const h3 = a.headBox();
    const going = a.setMode("2d", { duration: 2000 });
    await lab.sleep(90);
    const rect = a.form("2d").el.querySelector(".s-head").getBoundingClientRect();
    const h2 = { x: (rect.x - stage.x) / stage.width, y: (rect.y - stage.y) / stage.height, w: rect.width / stage.width, h: rect.height / stage.height };
    await going;
    const end = a.mode;
    a.destroy();
    return { h3, h2, end };
  });
  const c3 = r.h3.x + r.h3.w / 2;
  const c2 = r.h2.x + r.h2.w / 2;
  expect(r.end === "2d", "the change did not end in the drawn form");
  expect(Math.abs(c2 - c3) < 0.03, `the head moved sideways by ${(c2 - c3).toFixed(3)} of the stage`);
  expect(Math.abs(r.h2.y - r.h3.y) < 0.03, `the top of his head moved by ${(r.h2.y - r.h3.y).toFixed(3)} of the stage`);
  const k = r.h2.h / r.h3.h;
  expect(k > 0.88 && k < 1.14, `the head changed size by a factor of ${k.toFixed(2)}`);
  notes.push(`Dr Omar's cross-fade: head centre moved ${(c2 - c3).toFixed(3)}, top ${(r.h2.y - r.h3.y).toFixed(3)}, size x${k.toFixed(2)}`);
  await context.close();
});

// 19. without 3D drawing he is drawn in 2D, with his own badge
check("Dr Omar: falls back to his drawn form when the browser cannot draw 3D", "nowebgl", async (browser) => {
  const { context, page } = await open(browser);
  const r = await page.evaluate(async () => {
    const lab = window.__lab;
    const a = await lab.create({ character: "omar", mode: "3d" });
    const asked = await a.setMode("3d");
    const out = { mode: a.mode, asked, webgl: a.isWebGL, name: document.querySelector(".s-badge-name").textContent, library: performance.getEntriesByType("resource").some((e) => /vendor\/three\//.test(e.name)) };
    a.destroy();
    return out;
  });
  expect(r.mode === "2d" && r.asked === "2d" && !r.webgl, "without 3D drawing: " + JSON.stringify(r));
  expect(r.name === "د. عمر", "his badge without 3D: " + r.name);
  await context.close();
});

// ---------------------------------------------------------------- run
let browser = null;
let failed = 0;
const wanted = (c) => !only || only.some((w) => c.name.toLowerCase().includes(w.toLowerCase()));
try {
  for (const kind of ["webgl", "nowebgl"]) {
    const list = checks.filter((c) => wanted(c) && (c.needs === kind || (c.needs === "any" && kind === "webgl")));
    if (!list.length) continue;
    browser = await chromium.launch({ args: kind === "webgl" ? WEBGL : ["--disable-3d-apis"] });
    for (const c of list) {
      const t0 = Date.now();
      try {
        await c.fn(browser);
        results.push({ name: c.name, ok: true, ms: Date.now() - t0 });
        console.log("ok   " + c.name);
      } catch (e) {
        failed++;
        results.push({ name: c.name, ok: false, ms: Date.now() - t0, why: e.message });
        console.log("FAIL " + c.name + "\n       " + String(e.message).split("\n")[0]);
      }
    }
    await browser.close();
    browser = null;
  }
  // the last check looks at everything the pages asked for
  if (!only) {
    const name = "no request left the page's own server";
    if (outside.size) {
      failed++;
      results.push({ name, ok: false, why: [...outside].join(", ") });
      console.log("FAIL " + name + "\n       " + [...outside].slice(0, 5).join(", "));
    } else {
      results.push({ name, ok: true });
      console.log("ok   " + name);
    }
    const errors = [...new Set(pageProblems)];
    const name2 = "no errors from the page";
    if (errors.length) {
      failed++;
      results.push({ name: name2, ok: false, why: errors.join(" | ") });
      console.log("FAIL " + name2 + "\n       " + errors.slice(0, 5).join("\n       "));
    } else {
      results.push({ name: name2, ok: true });
      console.log("ok   " + name2);
    }
  }
} finally {
  if (browser) await browser.close();
  await server.close();
}
for (const n of notes) console.log("note: " + n);
console.log(`${results.filter((r) => r.ok).length} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
