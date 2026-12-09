// Draws every picture of Dr Salma's mark for the web app.
// Run with: npm run icons
//
// The drawings are in public/assets/img/icons/:
//   icon.svg        the mark itself. This is the file to edit when the mark changes.
//   icon-mono.svg   the one-colour version (edited by hand as well).
// From them this tool writes, in the same folder:
//   icon-maskable.svg, maskable-192.png, maskable-512.png   the mark with safe padding, for phones that cut icons to a shape
//   icon-192.png, icon-512.png, apple-touch-icon.png (180), favicon-32.png, favicon-16.png, monochrome-512.png
// and public/assets/img/share.png (1200 x 630), the picture shown when the link is shared.
// It needs the browser used by the checks: npm install --no-save playwright, then npx playwright install chromium.

import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { startServer } from "./serve.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, "..");
export const iconsDir = path.join(root, "public", "assets", "img", "icons");

export const COLOURS = {
  blue: "#0B67B2",
  ink: "#16264F",
  sky: "#6CC3F2",
  mist: "#EAF4FC",
  teal: "#0E7C86",
  yellow: "#FFC533",
  white: "#FFFFFF",
  sand: "#F4E8D6",
};

// The browser is loaded from this project when it is installed here, otherwise from the computer's shared packages.
export async function openBrowser() {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    try {
      ({ chromium } = createRequire(import.meta.url)("playwright"));
    } catch {
      throw new Error("The browser is not installed. Run: npm install --no-save playwright   then: npx playwright install chromium");
    }
  }
  return chromium.launch();
}

function between(text, start, end) {
  const from = text.indexOf(start);
  const to = text.lastIndexOf(end);
  if (from < 0 || to < 0 || to <= from) throw new Error(`The drawing is missing the part that starts with ${start}`);
  return text.slice(from, to);
}

// icon.svg holds two groups: the ground (blue with the campaign's dots) and the figure (Dr Salma).
export async function readMark() {
  const svg = await readFile(path.join(iconsDir, "icon.svg"), "utf8");
  const ground = between(svg, '<g id="ground">', '<g id="figure">').trim();
  const figure = between(svg, '<g id="figure">', "</svg>").trim();
  return { svg, ground, figure };
}

// icon-mono.svg holds one mask named "cut": white where the single colour shows.
export async function readMono() {
  const svg = await readFile(path.join(iconsDir, "icon-mono.svg"), "utf8");
  const mask = between(svg, '<mask id="cut"', "</defs>").trim();
  return { svg, mask };
}

// The figure made smaller around the middle of the square, so that a round or squared cut never touches the face.
export function placed(figure, scale, shiftY = 0) {
  return `<g transform="translate(256 ${256 + shiftY}) scale(${scale}) translate(-256 -256)">${figure}</g>`;
}

export function maskableSvg({ ground, figure }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Dr Salma">
<!-- Written by tools/make-icons.mjs from icon.svg: the same mark with safe padding. Edit icon.svg, then run npm run icons. -->
${ground}
${placed(figure, 0.8, 12)}
</svg>
`;
}

// Turns a drawing into a PNG of exactly width x height pixels.
//   round: corner radius as a share of the width (0.5 gives a circle); clear: keep the background see-through;
//   plain: leave out the fine details (dots, eyes, seams) for very small sizes; view: the part of the drawing to show.
export async function renderPng(page, svg, width, height, { round = 0, clear = false, plain = false, view = "" } = {}) {
  let drawing = svg.replace(/<\?xml[^>]*\?>/, "").replace(/<svg\b/, '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice"');
  if (view) drawing = drawing.replace(/viewBox="[^"]*"/, `viewBox="${view}"`);
  const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:transparent}
#box{width:${width}px;height:${height}px;overflow:hidden;border-radius:${Math.round(round * width)}px}
#box svg{display:block}
${plain ? "#box .fine{display:none}" : ""}
</style><div id="box">${drawing}</div>`;
  await page.setViewportSize({ width, height });
  await page.setContent(html);
  return page.screenshot({ omitBackground: clear || round > 0, clip: { x: 0, y: 0, width, height } });
}

export function pngSize(buffer) {
  if (buffer.length < 24 || buffer.toString("latin1", 1, 4) !== "PNG") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function shareHtml({ ground, figure }) {
  // The ground's dots, repeated across the wide picture.
  const dots = [];
  for (let y = 45; y < 630; y += 60) for (let x = 30; x < 1200; x += 60) dots.push(`<circle cx="${x}" cy="${y}" r="6"/>`);
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:"Alexandria";src:url("assets/fonts/alexandria-arabic.woff2") format("woff2");font-weight:100 900;unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC}
@font-face{font-family:"Alexandria";src:url("assets/fonts/alexandria-latin.woff2") format("woff2");font-weight:100 900;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Aref Ruqaa";src:url("assets/fonts/aref-ruqaa-arabic-700.woff2") format("woff2");font-weight:700}
*{box-sizing:border-box}
html,body{margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;background:${COLOURS.blue};color:#fff;font-family:"Alexandria",sans-serif}
.dots{position:absolute;inset:0}
.window{position:absolute;left:78px;bottom:0;width:392px;height:548px;border-radius:196px 196px 0 0;overflow:hidden;background:linear-gradient(180deg,#FFFFFF 0%,#FBF4E8 45%,#EBD9BC 100%);box-shadow:0 0 0 10px rgba(255,255,255,.18),0 24px 60px rgba(8,40,90,.35)}
.window svg{position:absolute;left:-74px;top:10px;width:540px;height:540px;overflow:visible;filter:drop-shadow(0 10px 18px rgba(22,38,79,.22))}
.text{position:absolute;right:64px;top:0;bottom:0;width:610px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:0}
h1{margin:0;display:flex;align-items:baseline;gap:20px;white-space:nowrap;line-height:1.1}
h1 .ar{font-family:"Aref Ruqaa","Alexandria",serif;font-weight:700;font-size:118px}
h1 .dot{font-size:64px;font-weight:700;color:${COLOURS.sky}}
h1 .en{font-weight:800;font-size:62px;letter-spacing:-0.02em}
.rule{width:132px;height:10px;border-radius:5px;background:${COLOURS.yellow};margin:26px 0 30px}
.line-ar{font-size:38px;font-weight:600;line-height:1.5;margin:0;white-space:nowrap}
.line-en{font-size:32px;font-weight:500;line-height:1.4;margin:6px 0 0;color:#DCEEFB;direction:ltr;white-space:nowrap}
.campaign{margin-top:44px;display:flex;align-items:center;gap:14px;background:#fff;color:${COLOURS.ink};border-radius:999px;padding:10px 26px 10px 22px;font-size:25px;font-weight:700;white-space:nowrap}
.campaign svg{width:30px;height:30px;flex:none}
.campaign .sep{color:${COLOURS.blue}}
</style></head><body>
<svg class="dots" viewBox="0 0 1200 630" aria-hidden="true"><g fill="${COLOURS.sky}" opacity="0.32">${dots.join("")}</g></svg>
<div class="window"><svg viewBox="0 0 512 512" aria-hidden="true">${figure}</svg></div>
<div class="text">
<h1><span class="ar">د. سلمى</span><span class="dot">·</span><span class="en" dir="ltr">Dr Salma</span></h1>
<div class="rule"></div>
<p class="line-ar">مثقِّفة صحية · صحة المرأة والطفل</p>
<p class="line-en">Health educator · women and children</p>
<div class="campaign"><svg viewBox="150 96 212 264" aria-hidden="true"><path d="M256 112c52 67 82 104 82 149a82 82 0 0 1-164 0c0-45 30-82 82-149z" fill="${COLOURS.blue}"/><path d="M219 262a37 37 0 0 0 37 37" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/></svg><span>جرعة وعي</span><span class="sep">·</span><span dir="ltr">A Dose of Awareness</span></div>
</div>
</body></html>`;
}

async function main() {
  const mark = await readMark();
  const mono = await readMono();
  const written = [];
  const save = async (file, data) => {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data);
    const size = Buffer.isBuffer(data) ? pngSize(data) : null;
    written.push({ file: path.relative(root, file).split(path.sep).join("/"), bytes: data.length, size });
  };

  const maskable = maskableSvg(mark);
  await save(path.join(iconsDir, "icon-maskable.svg"), Buffer.from(maskable, "utf8"));

  const browser = await openBrowser();
  const server = await startServer({ port: 0 });
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    // A closer view of the face for the two smallest sizes, where the shoulders would only be a blur.
    const close = "92 56 328 328";
    const jobs = [
      ["icon-512.png", mark.svg, 512, {}],
      ["icon-192.png", mark.svg, 192, {}],
      ["maskable-512.png", maskable, 512, {}],
      ["maskable-192.png", maskable, 192, {}],
      ["apple-touch-icon.png", mark.svg, 180, {}],
      ["favicon-32.png", mark.svg, 32, { round: 0.22, plain: true, view: close }],
      ["favicon-16.png", mark.svg, 16, { round: 0.22, plain: true, view: close }],
      ["monochrome-512.png", mono.svg, 512, { clear: true }],
    ];
    for (const [name, svg, size, options] of jobs) {
      await save(path.join(iconsDir, name), await renderPng(page, svg, size, size, options));
    }

    // The share picture uses the app's own fonts, so it is drawn as a page of the local server.
    const address = server.url + "share-picture.html";
    await page.route(address, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: shareHtml(mark) }));
    await page.setViewportSize({ width: 1200, height: 630 });
    await page.goto(address);
    await page.evaluate(() => document.fonts.ready);
    const missing = await page.evaluate(() => ["700 40px 'Aref Ruqaa'", "600 40px Alexandria"].filter((font) => !document.fonts.check(font, "د. سلمى Dr")));
    if (missing.length) throw new Error("A font did not load for the share picture: " + missing.join(", "));
    await save(path.join(root, "public", "assets", "img", "share.png"), await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } }));
  } finally {
    await browser.close();
    await server.close();
  }

  const wide = Math.max(...written.map((item) => item.file.length));
  for (const item of written) {
    const pixels = item.size ? `${item.size.width} x ${item.size.height}` : "drawing";
    console.log(`${item.file.padEnd(wide)}  ${pixels.padStart(11)}  ${(item.bytes / 1024).toFixed(1).padStart(7)} KB`);
  }
  console.log(`${written.length} pictures written.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
