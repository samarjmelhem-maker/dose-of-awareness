// Redraws every icon and opening picture of the Android and iOS projects from Dr Salma's mark.
// Run with: node tools/make-native-icons.mjs   (after npm run icons, whenever the mark changes)
//
// It looks at each PNG picture already inside android/ and ios/, keeps its name and its exact size in pixels,
// and draws the mark in its place:
//   Android  mipmap-*/ic_launcher.png             the icon for old phones (rounded square)
//            mipmap-*/ic_launcher_round.png       the same as a circle
//            mipmap-*/ic_launcher_foreground.png  Dr Salma alone; the phone cuts it to its own icon shape
//            mipmap-*/ic_launcher_background.png  the blue ground with the campaign's dots, behind her
//            mipmap-*/ic_launcher_monochrome.png  the one-colour version, for phones that tint their icons
//            drawable*/splash.png                 the opening picture: the mark on white turning to sand
//   iOS      AppIcon.appiconset/*.png             the app icon (no see-through parts, as the App Store asks)
//            Splash.imageset/*.png                the opening picture
// A project folder that does not exist is skipped with a note. Other pictures are listed and left alone.
// It needs the same browser as npm run icons.

import { readFile, writeFile, readdir, stat } from "node:fs/promises";
import zlib from "node:zlib";
import path from "node:path";
import { root, iconsDir, COLOURS, openBrowser, readMark, readMono, placed, pngSize } from "./make-icons.mjs";

const SAND_TOP = "#FFFFFF";
const SAND_BOTTOM = COLOURS.sand;

async function pngFiles(folder) {
  const found = [];
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => []);
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "build" && entry.name !== "public") found.push(...(await pngFiles(full)));
    } else if (/\.png$/i.test(entry.name)) found.push(full);
  }
  return found;
}

// ---------------------------------------------------------------------------------------------------------
// PNG without a see-through layer. The browser always saves one; app stores refuse it on an app icon.

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "latin1");
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(zlib.crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
  return Buffer.concat([head, data, tail]);
}

function solidPng(buffer) {
  let at = 8;
  let header = null;
  const parts = [];
  while (at < buffer.length) {
    const length = buffer.readUInt32BE(at);
    const type = buffer.toString("latin1", at + 4, at + 8);
    const data = buffer.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") header = data;
    else if (type === "IDAT") parts.push(data);
    at += 12 + length;
  }
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  if (header[8] !== 8 || header[12] !== 0) throw new Error("Unexpected kind of PNG from the browser.");
  if (header[9] === 2) return buffer;
  if (header[9] !== 6) throw new Error("Unexpected colours in the PNG from the browser.");
  const packed = zlib.inflateSync(Buffer.concat(parts));
  const stride = width * 4;
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y += 1) {
    const filter = packed[y * (stride + 1)];
    const line = y * (stride + 1) + 1;
    const row = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const left = x >= 4 ? pixels[row + x - 4] : 0;
      const up = y > 0 ? pixels[row - stride + x] : 0;
      const corner = x >= 4 && y > 0 ? pixels[row - stride + x - 4] : 0;
      let value = packed[line + x];
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += (left + up) >> 1;
      else if (filter === 4) {
        const guess = left + up - corner;
        const toLeft = Math.abs(guess - left);
        const toUp = Math.abs(guess - up);
        const toCorner = Math.abs(guess - corner);
        value += toLeft <= toUp && toLeft <= toCorner ? left : toUp <= toCorner ? up : corner;
      }
      pixels[row + x] = value & 255;
    }
  }
  // Three bytes for each dot, every row stored as the difference from the row above (small for soft gradients).
  const wide = width * 3;
  const out = Buffer.alloc(height * (wide + 1));
  for (let y = 0; y < height; y += 1) {
    const target = y * (wide + 1);
    out[target] = y === 0 ? 0 : 2;
    for (let x = 0; x < width; x += 1) {
      const from = y * stride + x * 4;
      if (pixels[from + 3] !== 255) throw new Error("A picture that must be solid has see-through dots.");
      for (let c = 0; c < 3; c += 1) {
        const above = y === 0 ? 0 : pixels[from - stride + c];
        out[target + 1 + x * 3 + c] = (pixels[from + c] - above) & 255;
      }
    }
  }
  const head = Buffer.from(header);
  head[9] = 2;
  return Buffer.concat([buffer.subarray(0, 8), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(out, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------------------------------------
// The drawings

const svgOpen = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">';

function drawings(mark, mono) {
  // Android shows only the middle two thirds of these layers, so Dr Salma is drawn smaller, around the middle.
  const small = (inside) => placed(inside, 0.6, 14);
  const cut = `<defs>${mono.mask}</defs>`;
  return {
    full: `${svgOpen}${mark.ground}${mark.figure}</svg>`,
    padded: `${svgOpen}${mark.ground}${placed(mark.figure, 0.8, 12)}</svg>`,
    foreground: `${svgOpen}${small(mark.figure)}</svg>`,
    background: `${svgOpen}${mark.ground}</svg>`,
    monochrome: `${svgOpen}${cut}${small(`<rect x="-200" y="-200" width="912" height="1200" fill="#000" mask="url(#cut)"/>`)}</svg>`,
  };
}

function iconPage(svg, size, { round = 0, inset = 0 } = {}) {
  const inner = Math.round(size * (1 - 2 * inset));
  return `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;background:transparent}
body{width:${size}px;height:${size}px;display:grid;place-items:center}
#box{width:${inner}px;height:${inner}px;overflow:hidden;border-radius:${round * 100}%}
#box svg{display:block}
</style><div id="box">${svg}</div>`;
}

// The opening picture: white turning to sand, with the mark as a rounded tile in the middle.
function splashPage(svg, width, height, share) {
  const tile = Math.round(Math.min(width, height) * share);
  return `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0}
body{width:${width}px;height:${height}px;display:grid;place-items:center;background:linear-gradient(180deg,${SAND_TOP} 0%,${SAND_BOTTOM} 100%)}
#box{width:${tile}px;height:${tile}px;overflow:hidden;border-radius:22%;box-shadow:0 ${Math.round(tile * 0.05)}px ${Math.round(tile * 0.16)}px rgba(22,38,79,.2)}
#box svg{display:block}
</style><div id="box">${svg}</div>`;
}

function plan(file, size, art) {
  const name = path.basename(file);
  const folder = path.basename(path.dirname(file));
  if (file.includes(`${path.sep}android${path.sep}`)) {
    if (name === "splash.png") return { kind: "opening picture", html: splashPage(art.full, size.width, size.height, 0.3), solid: true };
    if (size.width !== size.height) return null;
    if (name === "ic_launcher.png") return { kind: "icon, rounded square", html: iconPage(art.full, size.width, { round: 0.2, inset: 0.04 }) };
    if (name === "ic_launcher_round.png") return { kind: "icon, circle", html: iconPage(art.padded, size.width, { round: 0.5, inset: 0.02 }) };
    if (name === "ic_launcher_foreground.png") return { kind: "icon layer: Dr Salma", html: iconPage(art.foreground, size.width) };
    if (name === "ic_launcher_background.png") return { kind: "icon layer: ground", html: iconPage(art.background, size.width), solid: true };
    if (name === "ic_launcher_monochrome.png") return { kind: "icon layer: one colour", html: iconPage(art.monochrome, size.width) };
    return null;
  }
  if (folder === "AppIcon.appiconset" && size.width === size.height) return { kind: "app icon", html: iconPage(art.full, size.width), solid: true };
  // The iPhone shows the middle strip of this square picture, so the tile is kept small.
  if (folder === "Splash.imageset") return { kind: "opening picture", html: splashPage(art.full, size.width, size.height, 0.17), solid: true };
  return null;
}

async function main() {
  const mark = await readMark();
  const mono = await readMono();
  const art = drawings(mark, mono);
  const places = [
    { label: "Android", folder: path.join(root, "android", "app", "src", "main", "res") },
    { label: "iOS", folder: path.join(root, "ios", "App", "App", "Assets.xcassets") },
  ];
  const jobs = [];
  for (const place of places) {
    const there = await stat(place.folder).then((info) => info.isDirectory(), () => false);
    if (!there) {
      console.log(`${place.label}: the project folder does not exist yet, skipped. (npx cap add ${place.label.toLowerCase()} creates it.)`);
      continue;
    }
    const files = await pngFiles(place.folder);
    // The two extra layers of the Android icon sit beside each foreground layer, at the same size.
    for (const file of [...files]) {
      if (path.basename(file) !== "ic_launcher_foreground.png") continue;
      for (const extra of ["ic_launcher_background.png", "ic_launcher_monochrome.png"]) {
        const beside = path.join(path.dirname(file), extra);
        if (!files.includes(beside)) {
          files.push(beside);
          jobs.push({ file: beside, size: pngSize(await readFile(file)) });
        }
      }
    }
    for (const file of files) {
      if (jobs.some((job) => job.file === file)) continue;
      jobs.push({ file, size: pngSize(await readFile(file)) });
    }
  }
  if (!jobs.length) return;

  const rows = [];
  const browser = await openBrowser();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    for (const job of jobs.sort((a, b) => (a.file < b.file ? -1 : 1))) {
      const shown = path.relative(root, job.file).split(path.sep).join("/");
      const todo = job.size ? plan(job.file, job.size, art) : null;
      if (!todo) {
        rows.push([shown, job.size ? `${job.size.width} x ${job.size.height}` : "?", "left alone: not a picture this tool knows"]);
        continue;
      }
      const { width, height } = job.size;
      await page.setViewportSize({ width, height });
      await page.setContent(todo.html);
      let picture = await page.screenshot({ omitBackground: !todo.solid, clip: { x: 0, y: 0, width, height } });
      if (todo.solid) picture = solidPng(picture);
      const made = pngSize(picture);
      if (made.width !== width || made.height !== height) throw new Error(`${shown} came out at the wrong size.`);
      await writeFile(job.file, picture);
      rows.push([shown, `${width} x ${height}`, todo.kind]);
    }
  } finally {
    await browser.close();
  }
  const wide = Math.max(...rows.map((row) => row[0].length));
  for (const row of rows) console.log(`${row[0].padEnd(wide)}  ${row[1].padStart(11)}  ${row[2]}`);
  console.log(`${rows.filter((row) => !row[2].startsWith("left alone")).length} pictures drawn from ${path.relative(root, iconsDir).split(path.sep).join("/")}/icon.svg and icon-mono.svg.`);
}

await main();
