// Takes pictures of Dr Salma from her bench page (public/avatar-lab.html), in both forms, for
// looking at her face, coat, hands, mouth shapes, gestures, habits, the way she answers the
// person in front of her, and the way she balances her 3D and 2D forms.
//
//   node tools/shot-avatar.mjs                 the main set
//   node tools/shot-avatar.mjs --all           also every state, gesture, habit and expression in both forms
//   node tools/shot-avatar.mjs --only 3d,fade  only some groups: 3d, entrance, fade, 2d, pair, alive, small, policy,
//                                              phone, fallback, poses
//   node tools/shot-avatar.mjs --character omar   the same pictures of Dr Omar
//
// Pictures are saved in shots/avatar/ as final-*.png (Dr Salma) or omar-*.png (Dr Omar).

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
const whoAt = args.indexOf("--character");
const who = whoAt >= 0 && args[whoAt + 1] === "omar" ? "omar" : "salma";
const prefix = who === "omar" ? "omar" : "final";
const want = (group) => (only ? only.has(group) : group !== "poses" || everything);

const MOUTHS = ["rest", "mbp", "fv", "aa", "e", "ee", "oo", "uw", "l", "s"];
// the moment of each gesture that is pictured, in seconds
const GESTURES = { wave: 1.2, nod: 0.42, shake: 0.4, explain: 1.2, point: 1.1, heart: 1.3, count: 2.3, stop: 1.1, tilt: 0.9, celebrate: 1.1 };
// her small habits while she waits, and the moment of each that is pictured
const HABITS = who === "omar" ? { steth: 1.2, badge: 1.1, shift: 1.6, tie: 1.3, smile: 1.3 } : { steth: 1.2, badge: 1.1, shift: 1.6, tuck: 1.2, smile: 1.3 };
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
    // two remarks of the drawing engine about this machine (3D is drawn here without a graphics chip) are not faults
    if (/KHR_parallel_shader_compile|GPU stall due to ReadPixels/.test(m.text())) return;
    if (m.type() === "error" || m.type() === "warning") problems.push(m.type() + ": " + m.text());
  });
  page.on("pageerror", (e) => problems.push("page error: " + e.message));
  page.on("requestfailed", (r) => problems.push("request failed: " + r.url()));
  // the character on the bench (Dr Salma when none is named)
  if (who !== "salma") query = (query ? query + "&" : "?") + "character=" + who;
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

async function shoot(page, name, { face = false, part = null } = {}) {
  const file = path.join(out, `${prefix}-${name}.png`);
  const target = page.locator("#stages");
  if (part) {
    // a part of the first stage, as fractions of it: [left, top, width, height]
    const stage = await page.locator(".lab-stage").first().boundingBox();
    await page.screenshot({ path: file, clip: { x: stage.x + part[0] * stage.width, y: stage.y + part[1] * stage.height, width: part[2] * stage.width, height: part[3] * stage.height } });
  } else if (face) {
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
  for (const h of Object.keys(HABITS)) {
    await habit(page, h);
    await shoot(page, `${tag}-habit-${h}`);
    await after(page);
  }
}

// One of her habits in every form on the page, at the moment that is pictured.
async function habit(page, name) {
  await page.evaluate(
    async ([n, at]) => {
      const lab = window.__lab;
      lab.all((a) => a.habit(n));
      lab.step(at);
      await lab.sleep(Math.min(1300, at * 1000));
    },
    [name, HABITS[name]]
  );
}
// Lets a gesture or a habit end.
async function after(page, seconds = 3.4) {
  await page.evaluate(async (s) => {
    window.__lab.step(s);
    await window.__lab.sleep(s * 1000 - 100);
  }, seconds);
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
      // close-ups: her resting hands and cuffs, and a smile that reaches her eyes
      await shoot(page, "3d-hands", { part: [0.2, 0.7, 0.62, 0.3] });
      await page.evaluate(() => {
        window.__lab.all((a) => a.setExpression("smile"));
        window.__lab.step(1.6);
      });
      await shoot(page, "3d-face-smile", { face: true });
      await page.evaluate(() => {
        window.__lab.all((a) => a.setExpression("neutral"));
        window.__lab.step(1.6);
      });
      const build = await page.evaluate(() => window.__lab.three()[0].build);
      notes.push("3d set-up in turns: " + JSON.stringify(build));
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
    await page.evaluate(async () => {
      window.__lab.all((a) => a.setExpression("smile"));
      await window.__lab.sleep(600);
    });
    await shoot(page, "2d-face-smile", { face: true });
    await page.evaluate(async () => {
      window.__lab.all((a) => a.setExpression("neutral"));
      await window.__lab.sleep(400);
    });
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

  // ---- alive: both forms side by side while she listens, is tapped, follows the pointer,
  // points at the answer card below her, and goes through her small habits
  if (want("alive")) {
    const { context, page } = await open(browser, { width: 884, height: 620 }, "?pair=1");
    await page.evaluate(async () => {
      const lab = window.__lab;
      lab.all((a) => a.setState("listening"));
      lab.step(1.6);
      await lab.sleep(1200);
    });
    await shoot(page, "alive-listening");
    await page.evaluate(async () => {
      const lab = window.__lab;
      lab.all((a) => a.acknowledge());
      lab.step(0.42);
      await lab.sleep(420);
    });
    await shoot(page, "alive-acknowledge");
    await calm(page);
    // the pointer, low and to the viewer's left of both stages: her eyes and head go there
    const stage = await page.locator(".lab-stage").first().boundingBox();
    await page.mouse.move(stage.x + stage.width * 0.5, stage.y + stage.height * 0.4);
    await page.mouse.move(stage.x + 6, stage.y + stage.height * 0.78, { steps: 6 });
    await page.evaluate(async () => {
      window.__lab.step(1.4);
      await window.__lab.sleep(500);
    });
    const followed = await page.evaluate(() => {
      const p = window.__lab.three()[0].pose;
      return { gazeX: +p.gazeX.toFixed(2), gazeY: +p.gazeY.toFixed(2), headTurn: +p.yaw.toFixed(2) };
    });
    notes.push("pointer follow (3D): " + JSON.stringify(followed));
    await shoot(page, "alive-follow");
    await page.mouse.move(2, 2);
    await calm(page);
    // two taps: never the same reaction twice running
    const taps = [];
    for (const n of [1, 2]) {
      taps.push(
        await page.evaluate(async () => {
          const lab = window.__lab;
          const names = lab.all((a) => a.react());
          lab.step(0.9);
          await lab.sleep(900);
          return names.join("/");
        })
      );
      await shoot(page, "alive-tap-" + n);
      await after(page);
    }
    notes.push("reactions to two taps (3D/2D): " + taps.join(", then "));
    await page.evaluate(async () => {
      const lab = window.__lab;
      lab.all((a) => {
        a.setPointTo("down");
        a.gesture("point");
      });
      lab.step(1.1);
      await lab.sleep(1100);
    });
    await shoot(page, "alive-point-down");
    await after(page);
    await page.evaluate(() => window.__lab.all((a) => a.setPointTo("up")));
    for (const h of Object.keys(HABITS)) {
      await habit(page, h);
      await shoot(page, "alive-habit-" + h);
      await after(page);
    }
    await context.close();
  }

  // ---- the drawn form on small stages (200, 160 and 120 px): her hands must still read
  if (want("small")) {
    for (const size of [200, 160, 120]) {
      const { context, page } = await open(browser, { width: 420, height: 420 }, `?mode=2d&size=s${size}`);
      await shoot(page, `small-2d-${size}-rest`, { part: [0, 0, 1, 1] });
      for (const g of ["wave", "count", "point", "heart", "stop"]) {
        await page.evaluate(
          async ([n, at]) => {
            window.__lab.all((a) => a.gesture(n));
            await window.__lab.sleep(at * 1000);
          },
          [g, GESTURES[g]]
        );
        await shoot(page, `small-2d-${size}-${g}`, { part: [0, 0, 1, 1] });
        await page.evaluate(() => window.__lab.sleep(3300));
      }
      await context.close();
    }
    const { context, page } = await open(browser, { width: 420, height: 420 }, "?mode=3d&size=s200");
    await shoot(page, "small-3d-200-rest", { part: [0, 0, 1, 1] });
    await context.close();
  }

  // ---- her own balance: the drawn form at once, her entrance in 3D, back to the drawn form,
  // and a short return to 3D for a moment of celebration (in real time)
  if (want("policy")) {
    const context = await browser.newContext({ viewport: { width: 664, height: 900 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.on("pageerror", (e) => problems.push("page error: " + e.message));
    await page.goto(server.url + "avatar-lab.html?policy=3d-2d&back=20000");
    await page.waitForFunction(() => window.__lab && (window.__lab.ready || window.__lab.error), null, { timeout: 90000 });
    await page.addStyleTag({ content: ".s-fig .s-lid { display: none !important; } .s-fig .s-lash { display: block !important; }" });
    const first = await page.evaluate(() => ({ mode: window.__lab.avatars[0].mode, capable: window.__lab.avatars[0].capable }));
    // A picture of the running 3D form: her drawing rests for the length of the picture, so that the
    // picture is taken at once (on a machine that draws 3D slowly it would otherwise come seconds late).
    const shoot3d = async (name) => {
      await page.evaluate(() => window.__lab.avatars[0].form("3d").pause());
      await shoot(page, name);
      await page.evaluate(() => {
        const a = window.__lab.avatars[0];
        if (a.mode === "3d") a.form("3d").resume();
      });
    };
    await shoot(page, "policy-1-start-2d");
    await page.evaluate(() => {
      window.__lab.entering = window.__lab.avatars[0].entrance();
    });
    await page.waitForFunction(() => window.__lab.avatars[0].mode === "3d", null, { timeout: 60000 });
    await page.waitForTimeout(900);
    await shoot3d("policy-2-entrance-3d");
    await page.evaluate(() => window.__lab.entering);
    await page.waitForTimeout(400);
    await shoot3d("policy-3-greeted-3d");
    const settled = await page.evaluate(async () => {
      const a = window.__lab.avatars[0];
      const got = await a.settle();
      await new Promise((r) => setTimeout(r, 300));
      return { mode: got, rendererReleased: a.form("3d").released, rendererPaused: a.form("3d").isPaused };
    });
    await shoot(page, "policy-4-settled-2d");
    const moment = await page.evaluate(async () => {
      const got = await window.__lab.avatars[0].moment("celebrate");
      await new Promise((r) => setTimeout(r, 1100));
      return got;
    });
    await shoot3d("policy-5-moment-3d");
    await page.waitForFunction(() => window.__lab.avatars[0].mode === "2d", null, { timeout: 20000 });
    await page.waitForTimeout(300);
    await shoot(page, "policy-6-back-2d");
    const events = await page.evaluate(() => window.__lab.events.filter((e) => e.kind === "mode").map((e) => e.mode + " (" + e.by + ")"));
    notes.push("policy 3D first, then 2D: start " + JSON.stringify(first) + ", after settle " + JSON.stringify(settled) + ", moment " + JSON.stringify(moment) + ", changes of form: " + events.join(", "));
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
