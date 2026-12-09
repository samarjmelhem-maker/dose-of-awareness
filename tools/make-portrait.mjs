// A Dose of Awareness: the still pictures of the two doctors, used on the "Choose your doctor" page, on their About
// pages, on the home page and beside Dr Omar's subtitles.
// What it does: opens the shared drawn figure (dr-salma/public/assets/js/avatar/) in a hidden browser and saves each
//               doctor as assets/img/dr-<id>.png (512 px) and assets/img/dr-<id>@2x.png (1024 px), on a clear
//               background, with a lighter copy of each (.webp) that phones download instead where they can. Both are
//               drawn in the same box, so their two cards match.
//               Nothing is redrawn by hand: when a figure changes, run this again and the pictures follow.
// What it costs: nothing. It needs Node and Playwright with Chromium on the computer that runs it.
// Use:  node tools/make-portrait.mjs              both doctors
//       node tools/make-portrait.mjs omar         Dr Omar only (or: salma)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { serve } from "./serve-static.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const room = "dr-salma/public/";
if (!fs.existsSync(path.join(root, room, "assets/js/avatar/flat/index.js"))) { console.error("Dr Salma's drawn figure was not found under " + room); process.exit(1); }

const PAGE = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link rel="stylesheet" href="assets/css/app.css"><link rel="stylesheet" href="assets/css/avatar.css">
<style>html,body{margin:0;background:transparent!important}#box{position:relative;width:512px;height:512px;overflow:hidden;background:transparent}</style></head>
<body><div id="box"></div>
<script type="module">
import { createFlat } from "./assets/js/avatar/flat/index.js";
const who = new URLSearchParams(location.search).get("character") || "salma";
const form = createFlat(document.getElementById("box"), { character: who, reducedMotion: true, lang: "ar" });
form.setExpression("smile");
await (document.fonts && document.fonts.ready);
window.portraitReady = true;
</script></body></html>`;

const asked = process.argv.slice(2).filter(a => a === "salma" || a === "omar");
const WHO = asked.length ? asked : ["salma", "omar"];

const { chromium } = require("playwright");
const server = await serve(root);
const browser = await chromium.launch();
try {
  for (const who of WHO) for (const [scale, file] of [[1, "dr-" + who + ".png"], [2, "dr-" + who + "@2x.png"]]) {
    const page = await browser.newPage({ viewport: { width: 600, height: 600 }, deviceScaleFactor: scale, reducedMotion: "reduce" });
    await page.route(u => u.pathname.endsWith("/" + room + "portrait-still.html"), r => r.fulfill({ contentType: "text/html; charset=utf-8", body: PAGE }));
    await page.goto(server.url + room + "portrait-still.html?character=" + who);
    await page.waitForFunction("window.portraitReady === true");
    await page.waitForTimeout(700);
    const png = await page.locator("#box").screenshot({ omitBackground: true });
    fs.writeFileSync(path.join(root, "assets/img", file), png);
    // the lighter copy: the same picture, packed by the browser itself
    const webp = await page.evaluate(async b64 => {
      const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
      const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL("image/webp", 0.9).split(",")[1];
    }, png.toString("base64"));
    fs.writeFileSync(path.join(root, "assets/img", file.replace(/\.png$/, ".webp")), Buffer.from(webp, "base64"));
    await page.close();
    console.log("assets/img/" + file + " and " + file.replace(/\.png$/, ".webp"));
  }
} finally {
  await browser.close();
  await server.close();
}
