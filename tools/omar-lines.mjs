#!/usr/bin/env node
/* A Dose of Awareness: writes the list of every line Dr Omar can say.

   What it does
     Loads the site's own files, exactly as a browser would, and asks Dr Omar for his lines in each language.
     It saves them as assets/omar/lines-ar.json and assets/omar/lines-en.json. Each line has a name (for example flu.who.2),
     a group (a vaccine, a season, or "say" for the characters' own phrases), whose voice it needs (omar, sarah or both)
     and the text as it is read aloud.
     tools/omar-voice.mjs records these lines. Reviewers can read the same list on the Dr Omar page.

   Use (Node.js 18 or later, no packages to install)
       node tools/omar-lines.mjs            writes both files and prints the totals
       node tools/omar-lines.mjs --check    writes nothing: exits with an error when the saved files are out of date
*/
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPTS = ["config.js", "data-vaccines.js", "data-myths.js", "data-campaign.js", "data-omar.js", "site.js", "app-omar.js"];

/* The few things of a browser page that the site's files touch while loading. Nothing is drawn. */
function page(lang) {
  const el = () => ({ setAttribute() {}, getAttribute() { return null; }, appendChild() {}, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} }, style: {}, querySelector() { return null; }, querySelectorAll() { return []; } });
  const w = { console, setTimeout, clearTimeout, setInterval, clearInterval, Intl, Date, Math, JSON };
  w.window = w; w.self = w; w.top = w;
  w.location = { search: "?lang=" + lang, hash: "", href: "https://example.org/index.html?lang=" + lang, pathname: "/index.html", protocol: "https:" };
  w.navigator = { userAgent: "node", language: lang };
  w.localStorage = w.sessionStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
  w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
  w.document = Object.assign(el(), { body: Object.assign(el(), { getAttribute: () => "home" }), documentElement: el(), createElement: el, title: "", referrer: "" });
  w.addEventListener = () => {};
  return vm.createContext(w);
}
export async function linesFor(lang) {
  const ctx = page(lang);
  for (const f of SCRIPTS) vm.runInContext(await readFile(path.join(root, "assets", "js", f), "utf8"), ctx, { filename: f });
  const out = vm.runInContext("JSON.stringify({ lines: DW.omarLines(), bad: DW.omarUnsourced(), seasons: DW.config.quarters.map(function (q) { return { id: q.id, vaccines: q.vaccines }; }) })", ctx);
  return JSON.parse(out);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check"), dir = path.join(root, "assets", "omar");
  let stale = 0;
  await mkdir(dir, { recursive: true });
  for (const lang of ["ar", "en"]) {
    const d = await linesFor(lang), file = path.join(dir, `lines-${lang}.json`), text = JSON.stringify({ lang, lines: d.lines }, null, 1) + "\n";
    const chars = d.lines.reduce((n, l) => n + l.text.length, 0), groups = {}, voice = { omar: 0, sarah: 0 };
    d.lines.forEach((l) => { groups[l.g] = (groups[l.g] || 0) + l.text.length; if (l.by !== "sarah") voice.omar += l.text.length; if (l.by !== "omar") voice.sarah += l.text.length; });
    if (d.bad.length) { console.error(`${lang}: answers with no source: ${d.bad.join(", ")}`); process.exitCode = 1; }
    if (check) { if (!existsSync(file) || (await readFile(file, "utf8")) !== text) { stale++; console.error(`assets/omar/lines-${lang}.json is out of date. Run: node tools/omar-lines.mjs`); } }
    else await writeFile(file, text);
    console.log(`${lang}: ${d.lines.length} lines, ${chars.toLocaleString("en-GB")} characters. To record: Dr Omar ${voice.omar.toLocaleString("en-GB")}, Dr Sarah ${voice.sarah.toLocaleString("en-GB")}. By group: ${Object.keys(groups).map((g) => g + " " + groups[g].toLocaleString("en-GB")).join(", ")}`);
  }
  if (stale) process.exitCode = 1;
}
