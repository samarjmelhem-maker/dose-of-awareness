// Takes pictures of Dr Salma from her bench page (public/avatar-lab.html), in both forms, for
// looking at her face, coat, mouth shapes, gestures and the change between the forms.
//
//   node tools/shot-avatar.mjs                 the main set
//   node tools/shot-avatar.mjs --all           also every state, gesture and expression in both forms
//   node tools/shot-avatar.mjs --only 3d,fade  only some groups: 3d, entrance, fade, 2d, pair, phone, fallback, poses
//
// Pictures are saved in shots/avatar/ as final-*.png.

import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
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

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "..", "shots", "avatar");
const args = process.argv.slice(2);
const onlyAt = args.indexOf("--only");
const only = onlyAt >= 0 && args[onlyAt + 1] ? new Set(args[onlyAt + 1].split(",")) : null;
const everything = args.includes("--all");
const want = (group) => (only ? only.has(group) : group !== "poses" || everything);

const MOUTHS = ["rest", "mbp", "fv", "aa", "e", "ee", "oo", "uw", "l", "s"];
// the moment of each gesture that is pictured, in seconds
const GESTURES = { wave: 1.2, nod: 0.42, shake: 0.4, explain: 1.2, point: 1.1, heart: 1.3, count: 2.3, stop: 1.1, tilt: 0.9, celebrate: 1.1 };
const EXPRESSIONS = ["neutral", "smile", "warm", "serious", "surprised"];
const STATES = ["listening", "thinking", "speaking", "concerned"];
const WEBGL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"];

await mkdir(out, { recursive: true });
const server = await startServer({ port: 0 });
const problems = [];
const saved = [];
const notes = [];

async function open(browser, viewport, query = "", scale = 2) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(m.type() + ": " + m.text());
  });
  page.on("pageerror", (e) => problems.push("page error: " + e.message));
  page.on("requestfailed", (r) => problems.push("request failed: " + r.url()));
  await page.goto(server.url + "avatar-lab.html" + query);
  await page.waitForFunction(() => window.__lab && (window.__lab.ready || window.__lab.error), null, { timeout: 90000 });
  const error = await page.evaluate(() => window.__lab.error);
  if (error) throw new Error("the bench did not start: " + error);
  // The 3D form is pictured with its clock driven by hand, so that the pictures are repeatable;
  // the drawn form runs in real time.
  await page.evaluate(() => {
    const lab = window.__lab;
    lab.three = () => lab.avatars.map((a) => a.form("3d")).filter(Boolean);
    lab.flat = () => lab.avatars.map((a) => a.form("2d")).filter(Boolean);
    lab.step = (seconds) => lab.three().forEach((f) => f.advance(seconds));
    lab.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    lab.three().forEach((f) => {
      f.pause();
      f.still(true);
      f.advance(2.5);
    });
  });
  // the drawn form blinks by itself; in the pictures her eyes stay open
  await page.addStyleTag({ content: ".s-fig .s-lid { display: none !important; } .s-fig .s-lash { display: block !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  return { context, page };
}

async function shoot(page, name, { face = false } = {}) {
  const file = path.join(out, `final-${name}.png`);
  const target = page.locator("#stages");
  if (face) {
    const stage = await page.locator(".lab-stage").first().boundingBox();
    const hb = await page.evaluate(() => window.__lab.avatars[0].headBox());
    const mx = hb.w * 0.3;
    const my = hb.h * 0.22;
    await page.screenshot({
      path: file,
      clip: {
        x: Math.max(0, stage.x + (hb.x - mx) * stage.width),
        y: Math.max(0, stage.y + (hb.y - my) * stage.height),
        width: (hb.w + 2 * mx) * stage.width,
        height: (hb.h + 2 * my) * stage.height,
      },
    });
  } else await target.screenshot({ path: file });
  saved.push(path.relative(path.resolve(here, ".."), file));
}

// Holds one mouth shape in every form on the page.
async function mouth(page, name) {
  await page.evaluate(async (n) => {
    const lab = window.__lab;
    const w = {};
    if (n !== "rest") w[n] = 1;
    lab.all((a) => (n === "rest" ? a.speak.stop() : a.speak.hold(n)));
    for (let i = 0; i < 40; i++) {
      lab.three().forEach((f) => {
        f.setMouth(w);
        f.advance(1 / 60);
      });
      if (i % 4 === 0) await lab.sleep(40);
    }
  }, name);
}

async function calm(page) {
  await page.evaluate(async () => {
    const lab = window.__lab;
    lab.all((a) => {
      a.speak.stop();
      a.setState("idle");
      a.setExpression("neutral");
      a.lookAt(0, 0);
    });
    lab.three().forEach((f) => f.setEnergy(0));
    lab.step(3.4);
    await lab.sleep(3300);
  });
}

async function poses(page, tag) {
  for (const e of EXPRESSIONS) {
    await page.evaluate(async (n) => {
      const lab = window.__lab;
      lab.all((a) => a.setExpression(n));
      lab.step(1.6);
      await lab.sleep(450);
    }, e);
    await shoot(page, `${tag}-expr-${e}`);
  }
  await calm(page);
  for (const s of STATES) {
    await page.evaluate(async (n) => {
      const lab = window.__lab;
      lab.all((a) => a.setState(n));
      if (n === "speaking") {
        lab.all((a) => a.speak.hold({ aa: 0.7, ee: 0.3 }));
        for (let i = 0; i < 80; i++) {
          lab.three().forEach((f) => {
            f.setMouth({ aa: 0.5 + 0.5 * Math.sin(i * 0.4), ee: 0.3 });
            f.setEnergy(0.5 + 0.4 * Math.sin(i * 0.5));
            f.advance(1 / 60);
          });
        }
      } else lab.step(1.6);
      await lab.sleep(1300);
    }, s);
    await shoot(page, `${tag}-state-${s}`);
    await calm(page);
  }
  for (const g of Object.keys(GESTURES)) {
    await page.evaluate(
      async ([n, at]) => {
        const lab = window.__lab;
        lab.all((a) => a.gesture(n));
        lab.step(at);
        await lab.sleep(Math.min(1200, at * 1000));
      },
      [g, GESTURES[g]]
    );
    await shoot(page, `${tag}-gesture-${g}`);
    await page.evaluate(async () => {
      window.__lab.step(3.4);
      await window.__lab.sleep(3300);
    });
  }
}

let browser = await chromium.launch({ args: WEBGL });
try {
  // ---- the 3D form on a roomy stage, her entrance, and the change to the drawn form
  if (want("3d") || want("entrance") || want("fade")) {
    const { context, page } = await open(browser, { width: 664, height: 900 }, "?mode=3d");
    notes.push("3d page: " + JSON.stringify(await page.evaluate(() => ({ mode: window.__lab.avatars[0].mode, isWebGL: window.__lab.avatars[0].isWebGL }))));
    if (want("3d")) {
      await shoot(page, "3d-front");
      await shoot(page, "3d-face", { face: true });
      const snap = await page.evaluate(() => {
        const url = window.__lab.avatars[0].snapshot();
        return url ? url.slice(0, 22) + "… (" + url.length + " characters)" : "none";
      });
      notes.push("3d snapshot: " + snap);
    }
    if (want("entrance")) {
      // her first appearance at two moments; the fade of the stage (normally set by the running
      // loop) is set here from the same hand-driven clock
      await page.evaluate(() => {
        const f = window.__lab.three()[0];
        window.__lab.avatars[0].entrance();
        f.pause();
      });
      let at = 0;
      for (const t of [0.4, 1.9]) {
        await page.evaluate(
          ([step, now]) => {
            const f = window.__lab.three()[0];
            f.advance(step);
            f.el.style.opacity = String(Math.min(1, now / 0.55));
          },
          [t - at, t]
        );
        at = t;
        await shoot(page, t < 1 ? "3d-entrance-early" : "3d-entrance");
      }
      await page.evaluate(() => {
        const f = window.__lab.three()[0];
        f.advance(4);
        f.pause();
        f.el.style.opacity = "1";
      });
    }
    if (want("fade")) {
      // a slow change to the drawn form, pictured at three moments
      await page.evaluate(() => {
        window.__lab.switching = window.__lab.avatars[0].setMode("2d", { duration: 8000 });
      });
      await page.waitForTimeout(2000);
      await shoot(page, "crossfade-early");
      await page.waitForTimeout(4000 - 2000 - 350);
      await shoot(page, "crossfade");
      await page.evaluate(() => window.__lab.switching);
      await page.waitForTimeout(300);
      await shoot(page, "crossfade-end");
      const back = await page.evaluate(async () => {
        const a = window.__lab.avatars[0];
        const paused = a.form("3d").isPaused;
        await a.setMode("3d", { animate: false });
        // back to the hand-driven clock for the pictures that follow
        a.form("3d").pause();
        a.form("3d").still(true);
        a.form("3d").advance(0.5);
        return { pausedWhileHidden: paused, mode: a.mode };
      });
      notes.push("after the change and back: " + JSON.stringify(back));
      await page.waitForTimeout(300);
      await shoot(page, "3d-return");
    }
    if (want("poses")) {
      await calm(page);
      await poses(page, "3d");
    }
    await context.close();
  }

  // ---- the drawn form on the same stage
  if (want("2d")) {
    const { context, page } = await open(browser, { width: 664, height: 900 }, "?mode=2d");
    notes.push("2d page: " + JSON.stringify(await page.evaluate(() => ({ mode: window.__lab.avatars[0].mode, three: !!window.__lab.avatars[0].form("3d"), library: performance.getEntriesByType("resource").some((r) => /vendor\/three/.test(r.name)) }))));
    await shoot(page, "2d-rest");
    await shoot(page, "2d-face", { face: true });
    const snap = await page.evaluate(() => {
      const url = window.__lab.avatars[0].snapshot();
      return url ? url.slice(0, 24) + "… (" + url.length + " characters)" : "none";
    });
    notes.push("2d snapshot: " + snap);
    if (want("poses")) await poses(page, "2d");
    await context.close();
  }

  // ---- both forms side by side: rest, every mouth shape, a smile, a look aside, and gestures
  if (want("pair")) {
    const { context, page } = await open(browser, { width: 884, height: 620 }, "?pair=1");
    await shoot(page, "pair-rest");
    for (const m of MOUTHS.slice(1)) {
      await mouth(page, m);
      await shoot(page, "pair-mouth-" + m);
    }
    await calm(page);
    await page.evaluate(async () => {
      const lab = window.__lab;
      lab.all((a) => a.setExpression("smile"));
      lab.step(1.6);
      await lab.sleep(500);
    });
    await shoot(page, "pair-smile");
    await calm(page);
    // both forms asked to look up and to the viewer's right, and to think
    await page.evaluate(async () => {
      const lab = window.__lab;
      lab.all((a) => a.lookAt(1, 0.6));
      lab.step(1.6);
      await lab.sleep(700);
    });
    await shoot(page, "pair-look");
    await page.evaluate(async () => {
      const lab = window.__lab;
      lab.all((a) => {
        a.lookAt(0, 0);
        a.setState("thinking");
      });
      lab.step(1.8);
      await lab.sleep(900);
    });
    await shoot(page, "pair-thinking");
    await calm(page);
    for (const g of ["wave", "explain", "heart", "stop"]) {
      await page.evaluate(
        async ([n, at]) => {
          const lab = window.__lab;
          lab.all((a) => a.gesture(n));
          lab.step(at);
          await lab.sleep(at * 1000);
        },
        [g, GESTURES[g]]
      );
      await shoot(page, "pair-" + g);
      await page.evaluate(async () => {
        window.__lab.step(3.4);
        await window.__lab.sleep(3300);
      });
    }
    await context.close();
  }

  // ---- a phone stage, 390 px wide, in both forms
  if (want("phone")) {
    for (const mode of ["3d", "2d"]) {
      const { context, page } = await open(browser, { width: 414, height: 780 }, `?size=phone&mode=${mode}`);
      await shoot(page, "phone-" + mode);
      await context.close();
    }
    const { context, page } = await open(browser, { width: 414, height: 780 }, "?size=dock&mode=2d");
    await shoot(page, "dock-2d");
    await context.close();
  }
  await browser.close();
  browser = null;

  // ---- a browser that cannot draw 3D: she must appear in her drawn form by herself
  if (want("fallback")) {
    let how = "started without the 3D switches";
    browser = await chromium.launch({ args: [] });
    let { context, page } = await open(browser, { width: 664, height: 900 }, "?mode=auto");
    let state = await page.evaluate(() => ({ mode: window.__lab.avatars[0].mode, isWebGL: window.__lab.avatars[0].isWebGL }));
    if (state.isWebGL) {
      // this browser draws 3D in software even without the switches: turn 3D off outright
      await browser.close();
      how = "started with 3D drawing turned off";
      browser = await chromium.launch({ args: ["--disable-3d-apis"] });
      ({ context, page } = await open(browser, { width: 664, height: 900 }, "?mode=auto"));
      state = await page.evaluate(() => ({ mode: window.__lab.avatars[0].mode, isWebGL: window.__lab.avatars[0].isWebGL }));
    }
    const asked = await page.evaluate(async () => {
      const a = window.__lab.avatars[0];
      const got = await a.setMode("3d");
      return { got, library: performance.getEntriesByType("resource").some((r) => /vendor\/three/.test(r.name)) };
    });
    notes.push(`fallback (${how}): ` + JSON.stringify(state) + ", asking for 3D gives " + JSON.stringify(asked));
    await mouth(page, "aa");
    await shoot(page, "fallback");
    await context.close();
    await browser.close();
    browser = null;
  }
} finally {
  if (browser) await browser.close();
  await server.close();
}

console.log("saved " + saved.length + " pictures in shots/avatar/");
for (const f of saved) console.log("  " + f);
for (const n of notes) console.log(n);
if (problems.length) {
  console.log("messages from the page:");
  for (const p of [...new Set(problems)].slice(0, 20)) console.log("  " + p);
} else console.log("no errors or warnings from the page");
