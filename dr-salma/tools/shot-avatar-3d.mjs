// Takes pictures of the 3D form of Dr Salma from its bench page, for looking at her face,
// coat, mouth shapes and gestures. Run with: node tools/shot-avatar-3d.mjs [--only front,face]
// Pictures are saved in shots/avatar/ as 3d-*.png.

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
const onlyArg = process.argv.indexOf("--only");
const only = onlyArg > 0 ? new Set(process.argv[onlyArg + 1].split(",")) : null;
const want = (name) => !only || only.has(name) || only.has(name.split("-")[0]);

const MOUTHS = ["rest", "mbp", "fv", "aa", "e", "ee", "oo", "uw", "l", "s"];
const GESTURES = { wave: 1.2, nod: 0.42, shake: 0.4, explain: 1.2, point: 1.1, heart: 1.3, count: 2.3, stop: 1.1, tilt: 0.9, celebrate: 1.1 };
const EXPRESSIONS = ["neutral", "smile", "warm", "serious", "surprised"];
const STATES = ["listening", "thinking", "speaking", "concerned"];

await mkdir(out, { recursive: true });
const server = await startServer({ port: 0 });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"],
});
const problems = [];
const saved = [];

async function open(viewport, query = "", scale = 1) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(m.type() + ": " + m.text());
  });
  page.on("pageerror", (e) => problems.push("page error: " + e.message));
  await page.goto(server.url + "avatar-lab-3d.html" + query);
  await page.waitForFunction(() => window.__lab && (window.__lab.ready || window.__lab.error), null, { timeout: 60000 });
  const error = await page.evaluate(() => window.__lab.error);
  if (error) throw new Error("the bench did not start: " + error);
  // the pictures are taken with the clock driven by hand, so that they are repeatable
  await page.evaluate(() => {
    window.__lab.form.pause();
    window.__lab.form.still(true);
    window.__lab.form.advance(2.5);
  });
  return { context, page };
}

async function reset(page) {
  await page.evaluate(() => {
    const f = window.__lab.form;
    window.__lab.hold = null;
    f.setState("idle");
    f.setExpression("neutral");
    f.turn(0);
    f.lookAt(0, 0);
    f.setEnergy(0);
    f.advance(2.6);
  });
}

async function shoot(page, name, clip) {
  const file = path.join(out, `3d-${name}.png`);
  const stage = page.locator("#stage");
  if (clip) {
    const box = await stage.boundingBox();
    const hb = await page.evaluate(() => window.__lab.form.headBox());
    const mx = hb.w * 0.28;
    const my = hb.h * 0.2;
    await page.screenshot({
      path: file,
      clip: {
        x: Math.max(0, box.x + (hb.x - mx) * box.width),
        y: Math.max(0, box.y + (hb.y - my) * box.height),
        width: (hb.w + 2 * mx) * box.width,
        height: (hb.h + 2 * my) * box.height,
      },
    });
  } else await stage.screenshot({ path: file });
  saved.push(path.relative(path.resolve(here, ".."), file));
}

try {
  // ---- roomy stage
  {
    const { context, page } = await open({ width: 640, height: 820 }, "", 2);
    if (want("front")) await shoot(page, "front");
    if (want("face")) await shoot(page, "face", true);
    if (want("threequarter")) {
      await page.evaluate(() => {
        const f = window.__lab.form;
        f.turn(0.55);
        f.advance(2.5);
      });
      await shoot(page, "threequarter");
      await shoot(page, "threequarter-face", true);
      await page.evaluate(() => {
        const f = window.__lab.form;
        f.turn(-0.55);
        f.advance(2.5);
      });
      await shoot(page, "threequarter-other");
      await reset(page);
    }
    for (const e of EXPRESSIONS) {
      if (!want("expr-" + e) && !want("expr")) continue;
      await page.evaluate((n) => {
        const f = window.__lab.form;
        f.setExpression(n);
        f.advance(1.6);
      }, e);
      await shoot(page, "expr-" + e, true);
    }
    await reset(page);
    for (const m of MOUTHS) {
      if (!want("mouth-" + m) && !want("mouth")) continue;
      await page.evaluate((n) => {
        const f = window.__lab.form;
        const w = {};
        w[n] = 1;
        for (let i = 0; i < 40; i++) {
          f.setMouth(n === "rest" ? {} : w);
          f.advance(1 / 60);
        }
      }, m);
      await shoot(page, "mouth-" + m, true);
    }
    await reset(page);
    for (const s of STATES) {
      if (!want("state-" + s) && !want("state")) continue;
      await page.evaluate((n) => {
        const f = window.__lab.form;
        f.setState(n);
        if (n === "speaking") {
          for (let i = 0; i < 80; i++) {
            f.setMouth({ aa: 0.5 + 0.5 * Math.sin(i * 0.4), ee: 0.3 });
            f.setEnergy(0.5 + 0.4 * Math.sin(i * 0.5));
            f.advance(1 / 60);
          }
        } else f.advance(1.6);
      }, s);
      await shoot(page, "state-" + s);
      await reset(page);
    }
    for (const g of Object.keys(GESTURES)) {
      if (!want("gesture-" + g) && !want("gesture")) continue;
      await page.evaluate(
        ([n, at]) => {
          const f = window.__lab.form;
          f.gesture(n);
          f.advance(at);
        },
        [g, GESTURES[g]]
      );
      await shoot(page, "gesture-" + g);
      await page.evaluate(() => window.__lab.form.advance(3.2));
    }
    if (want("entrance")) {
      // her first appearance, at three moments; the clock is driven by hand, so the fade of
      // the stage (normally set by the running loop) is set here from the same clock
      await page.evaluate(() => {
        const f = window.__lab.form;
        f.entrance();
        f.pause();
      });
      let at = 0;
      for (const t of [0.35, 0.8, 1.9]) {
        await page.evaluate(
          ([step, now]) => {
            const f = window.__lab.form;
            f.advance(step);
            f.el.style.opacity = String(Math.min(1, now / 0.55));
          },
          [t - at, t]
        );
        at = t;
        await shoot(page, "entrance-" + String(t).replace(".", "_"));
      }
      await page.evaluate(() => window.__lab.form.advance(4));
    }
    if (want("snapshot")) {
      const info = await page.evaluate(() => {
        const f = window.__lab.form;
        const url = f.snapshot();
        return { ok: typeof url === "string" && url.startsWith("data:image/png"), size: url ? url.length : 0, head: f.headBox() };
      });
      console.log("snapshot:", JSON.stringify(info));
    }
    await context.close();
  }
  // ---- a phone stage, 390 px wide
  if (want("phone")) {
    const { context, page } = await open({ width: 390, height: 780 }, "?phone=1", 2);
    await shoot(page, "phone");
    await page.evaluate(() => {
      const f = window.__lab.form;
      f.gesture("wave");
      f.advance(1.2);
    });
    await shoot(page, "phone-wave");
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}

console.log("saved " + saved.length + " pictures in shots/avatar/");
for (const f of saved) console.log("  " + f);
if (problems.length) {
  console.log("messages from the page:");
  for (const p of [...new Set(problems)].slice(0, 20)) console.log("  " + p);
}
