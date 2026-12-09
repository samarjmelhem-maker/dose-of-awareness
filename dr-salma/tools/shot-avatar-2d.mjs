// Takes pictures of Dr Salma's 2D form from the bench page avatar-lab-2d.html,
// for looking at her and checking every pose. The pictures go to
// shots/avatar/2d-*.png (the shots folder is never committed).
// Run with: node tools/shot-avatar-2d.mjs [name-filter]

import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { startServer } from "./serve.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "..", "shots", "avatar");
const only = process.argv[2] || "";

const VISEMES = ["rest", "mbp", "fv", "aa", "e", "ee", "oo", "uw", "l", "s"];
const GESTURES = ["wave", "explain", "point", "count", "heart", "stop", "nod", "shake", "tilt", "celebrate"];
// the moment of each gesture that shows it best, in milliseconds after it starts
const GESTURE_AT = { wave: 950, explain: 1100, point: 1100, count: 2900, heart: 1100, stop: 1100, nod: 300, shake: 230, tilt: 600, celebrate: 900 };

// The browser used by the checks: npm install --no-save playwright, then npx playwright install chromium.
let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  ({ chromium } = createRequire(import.meta.url)("playwright"));
}

await mkdir(out, { recursive: true });
const server = await startServer({ port: 0 });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
const problems = [];
let count = 0;

async function open(query = "", scale = 2) {
  const context = await browser.newContext({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") problems.push("console: " + m.text());
  });
  page.on("pageerror", (e) => problems.push("page error: " + e.message));
  page.on("requestfailed", (r) => problems.push("request failed: " + r.url()));
  await page.goto(server.url + "avatar-lab-2d.html" + query, { waitUntil: "load" });
  await page.waitForFunction(() => window.salmaLab && window.salmaLab.form);
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

async function snap(page, name) {
  if (only && !name.includes(only)) return;
  await page.locator("#stage").screenshot({ path: path.join(out, "2d-" + name + ".png") });
  count++;
}

// Back to the resting pose, held still with open eyes so that a blink never lands in a picture.
const reset = (page) =>
  page.evaluate(() => {
    const lab = window.salmaLab;
    lab.stopMouth();
    lab.form.resume();
    lab.form.setState("idle");
    lab.form.setExpression("neutral");
    lab.form.lookAt(0, 0);
    lab.form.el.removeAttribute("data-g");
    lab.form.el.setAttribute("data-lid", "0");
    lab.form.pause();
  });

try {
  const { context, page } = await open();

  // at rest, large
  await page.evaluate(() => window.salmaLab.setSize(640));
  await reset(page);
  await page.waitForTimeout(150);
  await snap(page, "rest-640");
  await page.evaluate(() => window.salmaLab.setSize(390));
  await page.waitForTimeout(80);
  await snap(page, "rest-390");
  await page.evaluate(() => window.salmaLab.setSize(200));
  await page.waitForTimeout(80);
  await snap(page, "rest-200");
  await page.evaluate(() => window.salmaLab.setSize(120));
  await page.waitForTimeout(80);
  await snap(page, "rest-120");
  await page.evaluate(() => window.salmaLab.setSize(390));

  // each mouth shape, driven through the lip-sync weights
  for (const v of VISEMES) {
    await page.evaluate((name) => {
      const lab = window.salmaLab;
      lab.form.resume();
      lab.holdViseme(name);
    }, v);
    await page.waitForTimeout(260);
    await page.evaluate(() => {
      window.salmaLab.form.el.setAttribute("data-lid", "0");
      window.salmaLab.form.pause();
    });
    const shown = await page.evaluate(() => window.salmaLab.form.el.getAttribute("data-m"));
    console.log("mouth", v, "->", shown);
    await snap(page, "mouth-" + v);
  }
  await reset(page);

  // every drawn mouth shape in one close row (set directly, for looking at the lips)
  const shapes = await page.evaluate(() => window.salmaLab.shapes);
  for (const s of shapes) {
    await page.evaluate((name) => window.salmaLab.form.el.setAttribute("data-m", name), s);
    if (!only || ("lips-" + s).includes(only)) {
      await page.screenshot({ path: path.join(out, "2d-lips-" + s + ".png"), clip: await faceClip(page) });
      count++;
    }
  }
  await reset(page);

  // each gesture
  for (const g of GESTURES) {
    await page.evaluate((name) => {
      const lab = window.salmaLab;
      lab.form.resume();
      lab.form.gesture(name);
    }, g);
    await page.waitForTimeout(GESTURE_AT[g]);
    await page.evaluate(() => {
      window.salmaLab.form.el.setAttribute("data-lid", "0");
      window.salmaLab.form.pause();
    });
    await snap(page, "gesture-" + g);
    await reset(page);
    await page.waitForTimeout(650);
  }

  // states
  for (const s of ["listening", "thinking", "speaking", "concerned"]) {
    await page.evaluate((name) => {
      const lab = window.salmaLab;
      lab.form.resume();
      lab.form.setState(name);
      if (name === "speaking") lab.holdViseme("e");
    }, s);
    await page.waitForTimeout(s === "concerned" ? 1100 : 700);
    await page.evaluate(() => {
      window.salmaLab.form.el.setAttribute("data-lid", "0");
      window.salmaLab.form.pause();
    });
    await snap(page, "state-" + s);
    await reset(page);
    await page.waitForTimeout(600);
  }

  // expressions
  for (const e of ["smile", "warm", "serious", "surprised"]) {
    await page.evaluate((name) => {
      const lab = window.salmaLab;
      lab.form.resume();
      lab.form.setExpression(name);
    }, e);
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      window.salmaLab.form.el.setAttribute("data-lid", "0");
      window.salmaLab.form.pause();
    });
    await snap(page, "expr-" + e);
    await reset(page);
  }

  // blink (half and closed), gaze
  for (const [name, lid] of [["blink-half", "1"], ["blink-shut", "2"]]) {
    await page.evaluate((v) => window.salmaLab.form.el.setAttribute("data-lid", v), lid);
    await snap(page, name);
  }
  await reset(page);
  for (const [name, x, y] of [["gaze-left", -1, 0.2], ["gaze-right", 1, -0.3]]) {
    await page.evaluate(([gx, gy]) => {
      window.salmaLab.form.resume();
      window.salmaLab.form.lookAt(gx, gy);
    }, [x, y]);
    await page.waitForTimeout(650);
    await page.evaluate(() => {
      window.salmaLab.form.el.setAttribute("data-lid", "0");
      window.salmaLab.form.pause();
    });
    await snap(page, name);
  }
  await reset(page);

  // her first appearance: coming in, then the wave
  for (const [name, at] of [["entrance-1", 220], ["entrance-2", 1500]]) {
    await page.evaluate(() => {
      window.salmaLab.form.resume();
      void window.salmaLab.form.entrance();
    });
    await page.waitForTimeout(at);
    await page.evaluate(() => {
      window.salmaLab.form.el.setAttribute("data-lid", "0");
      window.salmaLab.form.pause();
    });
    await snap(page, name);
    await page.evaluate(() => window.salmaLab.form.resume());
    await page.waitForTimeout(3300 - at);
    await reset(page);
  }

  // a close look at the face
  if (!only || "face".includes(only)) {
    await page.evaluate(() => window.salmaLab.setSize(640));
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(out, "2d-face.png"), clip: await faceClip(page) });
    count++;
    await page.evaluate(() => window.salmaLab.setSize(390));
  }

  // the picture she can give of herself
  const picture = await page.evaluate(() => {
    const url = window.salmaLab.form.snapshot();
    return url ? url.slice(0, 40) + " (" + url.length + " characters)" : "none";
  });
  console.log("snapshot:", picture);
  console.log("head box:", JSON.stringify(await page.evaluate(() => window.salmaLab.form.headBox())));
  await context.close();

  // the phone stage (390 px wide screen) and the small docked size
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p2 = await phone.newPage();
  p2.on("pageerror", (e) => problems.push("page error: " + e.message));
  await p2.goto(server.url + "avatar-lab-2d.html", { waitUntil: "load" });
  await p2.waitForFunction(() => window.salmaLab && window.salmaLab.form);
  await p2.evaluate(() => document.fonts.ready);
  await p2.evaluate(() => {
    window.salmaLab.form.gesture("explain");
  });
  await p2.waitForTimeout(1000);
  await p2.evaluate(() => {
    window.salmaLab.form.el.setAttribute("data-lid", "0");
    window.salmaLab.form.pause();
  });
  if (!only || "phone-390".includes(only)) {
    await p2.screenshot({ path: path.join(out, "2d-phone-390.png") });
    count++;
  }
  await phone.close();

  // reduced motion: nothing but blink, mouth and breathing
  const calm = await open("?reduced=1");
  await calm.page.evaluate(() => {
    const lab = window.salmaLab;
    lab.form.gesture("wave");
    lab.form.setState("listening");
    lab.holdViseme("aa");
  });
  await calm.page.waitForTimeout(700);
  const moving = await calm.page.evaluate(() => {
    const fig = window.salmaLab.form.el;
    const names = [];
    for (const n of fig.querySelectorAll("*")) {
      const cs = getComputedStyle(n);
      if (cs.animationName && cs.animationName !== "none") names.push(cs.animationName);
    }
    return { animations: [...new Set(names)], gesture: fig.getAttribute("data-g"), mouth: fig.getAttribute("data-m") };
  });
  console.log("reduced motion:", JSON.stringify(moving));
  await snap(calm.page, "reduced");
  await calm.context.close();
} finally {
  await browser.close();
  await server.close();
}

async function faceClip(page) {
  const r = await page.evaluate(() => {
    const b = document.getElementById("stage").getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  });
  // the face on the 400 x 440 drawing: x 120..280, y 80..270
  return { x: r.x + (r.w * 120) / 400, y: r.y + (r.h * 80) / 440, width: (r.w * 160) / 400, height: (r.h * 190) / 440 };
}

console.log(count + " pictures saved in shots/avatar/");
if (problems.length) {
  console.log("PROBLEMS:\n" + problems.join("\n"));
  process.exitCode = 1;
}
