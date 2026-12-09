// A Dose of Awareness: the check of "one app, two doctors".
// What it does: opens the site from this folder in a hidden browser (a small local server, nothing leaves this computer)
//   and checks the page "Choose your doctor", the page of each doctor, the home page and Dr Omar's page, in Arabic and
//   English, on a phone (390 px) and on a wide screen (1280 px), in the app view (?app=1) and inside another page (?embed=1):
//   no script errors, no missing files, no sideways scrolling, every text readable against its background (4.5 to 1 or
//   more, measured), the buttons open the right doctor, the last doctor is remembered and marked, Dr Omar points the right
//   questions to Dr Salma and keeps vaccine questions, a danger sign still gets the emergency answer first, the settings
//   for social links work, and the offline copy never keeps anything of Dr Salma's page.
//   Then the same walk in Dr Omar's edition, reached once by ?edition=omar and once by a copy of the site whose config.js says
//   edition: "omar" (made in a temporary folder and removed at the end, with only the shared files of Dr Omar's figure from
//   Dr Salma's folder, as that edition is packed): nothing names Dr Salma or the choice of doctor, her
//   pages lead to his, the edition's own manifest is linked, and a danger sign still gets the emergency answer first.
//   Last, Dr Omar's danger signs in both languages: a sign told as happening now always gets the emergency answer, and
//   ordinary questions do not.
// What it costs: nothing. It needs Node and Playwright with Chromium on the computer that runs it.
// Use:  node tools/test-doctors.mjs                 all checks
//       node tools/test-doctors.mjs --shots folder  also saves pictures of the three new pages into that folder
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { serve } from "./serve-static.mjs";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const shotsAt = process.argv.indexOf("--shots");
const shots = shotsAt > 0 && process.argv[shotsAt + 1] ? path.resolve(process.argv[shotsAt + 1]) : "";
if (shots) fs.mkdirSync(shots, { recursive: true });

const box = { window: {} }; box.window.DW = {}; box.DW = box.window.DW; vm.createContext(box);
vm.runInContext(read("assets/js/config.js"), box);
const C = box.DW.config, SALMA = C.doctors.salma.room, OMAR = C.doctors.omar.room;

let passed = 0; const failures = [];
function ok(cond, what, detail) { if (cond) passed++; else { failures.push(what + (detail ? "  [" + detail + "]" : "")); console.log("  FAIL  " + what + (detail ? "  [" + detail + "]" : "")); } return !!cond; }

/* Files the site looks for on purpose and does without: the official logos and Dr Omar's photograph (shown once their files
   are in place) and the campaign server (asked once whether it is there). */
const OPTIONAL = [/\/assets\/img\/logo-[a-z]+\.png$/, /\/assets\/omar\/dr-omar\.jpg$/, /\/api\/health$/];

const PAGES = ["doctors", "about-omar", "about-salma", "index", "omar"];
const LANGS = ["ar", "en"];

/* ---------- the measure of text against its background, run inside the page ---------- */
function contrastReport() {
  const parse = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ""); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (top, under) => { const a = top[3]; return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => "#" + c.slice(0, 3).map(v => ("0" + Math.round(v).toString(16)).slice(-2)).join("");
  const stops = img => { const out = []; const re = /rgba?\([^)]+\)/g; let m; while ((m = re.exec(img))) out.push(parse(m[0])); return out; };
  /* every colour that may lie behind an element: the plain backgrounds of its ancestors, laid over one another, and each colour of a gradient */
  function behind(el) {
    const layers = []; let dim = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n), bg = parse(cs.backgroundColor), img = cs.backgroundImage || "";
      dim *= parseFloat(cs.opacity || "1");
      if (/gradient/.test(img)) { const g = stops(img).filter(Boolean); if (g.length && g.every(s => s[3] >= 0.99)) { layers.push({ any: g }); break; } }
      if (bg && bg[3] > 0) { layers.push({ one: bg }); if (bg[3] >= 0.99) break; }
    }
    let bases = [[255, 255, 255, 1]];
    for (let i = layers.length - 1; i >= 0; i--) bases = layers[i].any ? layers[i].any : bases.map(b => over(layers[i].one, b));
    return { bases, dim };
  }
  const seen = new Set(), bad = []; let pairs = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.nodeValue.trim()) continue;
    const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (el.closest("script, style, noscript, .sr, .skip, svg, [hidden], option")) continue;
    const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") continue;
    const range = document.createRange(); range.selectNodeContents(t); const r = range.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const fg0 = parse(cs.color); if (!fg0) continue;
    const { bases, dim } = behind(el);
    if (dim < 0.05) continue;   /* faded out completely (a notice that has gone): nothing to read */
    let worst = 99, at = null;
    bases.forEach(b => { let fg = over(fg0, b); if (dim < 1) fg = over([fg[0], fg[1], fg[2], dim], b); const k = ratio(fg, b); if (k < worst) { worst = k; at = [hex(fg), hex(b)]; } });
    pairs++;
    if (worst < 4.5) bad.push((el.className && typeof el.className === "string" ? el.tagName.toLowerCase() + "." + el.className.trim().split(/\s+/).join(".") : el.tagName.toLowerCase()) + " " + at[0] + " on " + at[1] + " = " + worst.toFixed(2) + ' "' + t.nodeValue.trim().slice(0, 28) + '"');
  }
  return { pairs, bad: Array.from(new Set(bad)) };
}

const { chromium } = require("playwright");
const server = await serve(root);
const browser = await chromium.launch();
const base = server.url;

async function open(ctx, address, label, at) {
  const base = at || server.url, page = await ctx.newPage(), errors = [], missing = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const own = u => u.startsWith(base) && !OPTIONAL.some(re => re.test(new URL(u).pathname));
  page.on("response", r => { if (r.status() >= 400 && own(r.url())) missing.push(r.status() + " " + r.url().slice(base.length)); });
  page.on("requestfailed", r => { if (own(r.url()) && !/\.(mp4|mp3)$/.test(r.url())) missing.push("failed " + r.url().slice(base.length)); });
  await page.goto(base + address);
  await page.waitForSelector("#app > *");
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(250);
  page.report = () => { ok(!errors.length, label + ": no script errors", errors.join(" | ")); ok(!missing.length, label + ": no missing files", missing.join(" | ")); };
  return page;
}
/* A typed question to Dr Omar, answered on the device. Returns the first reply after it and whether a hand-over line followed. */
async function ask(page, q) {
  const before = await page.locator("#o-log > *").count();
  await page.fill("#o-q", q); await page.press("#o-q", "Enter");
  /* the notice before the live service: the check answers "from this device", so nothing is sent anywhere */
  const notice = page.locator("#o-consent:not([hidden]) [data-act='o-decline']");
  await page.waitForTimeout(60);
  if (await notice.count()) await notice.click();
  await page.waitForFunction(n => document.querySelectorAll("#o-log > *").length >= n + 2 && !document.querySelector("#o-log .obub.busy"), before, { timeout: 8000 });
  await page.waitForTimeout(140);
  return page.evaluate(() => { const kids = Array.from(document.querySelectorAll("#o-log > *")); let i = kids.length - 1; while (i >= 0 && !kids[i].classList.contains("me")) i--; const after = kids.slice(i + 1);
    return { q: kids[i] ? kids[i].textContent : "", first: after[0] ? after[0].className : "", text: after[0] ? after[0].textContent : "", hand: after.some(k => k.classList.contains("ohand")), handAt: after.findIndex(k => k.classList.contains("ohand")), btn: (after.map(k => k.querySelector && k.matches(".ohand") ? k.querySelector("a.btn") : null).filter(Boolean)[0] || { getAttribute: () => "" }).getAttribute("href") }; });
}
async function basics(page, label, lang) {
  page.report();
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, lang: document.documentElement.lang, dir: document.documentElement.dir }));
  ok(m.sw <= m.iw + 1, label + ": no sideways scrolling", m.sw + " > " + m.iw);
  ok(m.lang === lang && m.dir === (lang === "ar" ? "rtl" : "ltr"), label + ": language and direction", m.lang + " " + m.dir);
  const c = await page.evaluate(contrastReport);
  ok(c.pairs > 5 && !c.bad.length, label + ": every text at least 4.5 to 1 against its background (" + c.pairs + " measured)", c.bad.slice(0, 6).join(" | "));
}

try {
  /* ---------- 1. every page, both languages, phone and wide screen, app view and embedded view ---------- */
  console.log("Pages");
  for (const lang of LANGS) {
    for (const [w, extra, tag] of [[390, "", "phone"], [1280, "", "wide"], [390, "&app=1", "app view"], [390, "&embed=1", "embedded"]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: w < 500 ? 2 : 1 });
      for (const pg of PAGES) {
        const label = pg + ".html " + lang + " " + tag, page = await open(ctx, pg + ".html?lang=" + lang + extra, label);
        await basics(page, label, lang);
        if (tag === "app view") ok(await page.evaluate(() => document.body.classList.contains("app") && !!document.querySelector('#tabs a.mid[href$="#doctors"]')), label + ": the middle tab opens the choice of doctor");
        if (tag === "embedded") ok(await page.evaluate(() => { const shown = q => Array.from(document.querySelectorAll(q)).some(e => e.getBoundingClientRect().height > 0); return document.body.classList.contains("embed") && !shown(".top") && !shown(".foot") && !shown(".tabbar"); }), label + ": header, footer and tab bar are hidden");
        if (shots && !extra && w === 390 && pg !== "index" && pg !== "omar") await page.screenshot({ path: path.join(shots, pg + "-" + lang + "-390.png"), fullPage: true });
        if (shots && !extra && w === 1280 && pg !== "index" && pg !== "omar") await page.screenshot({ path: path.join(shots, pg + "-" + lang + "-1280.png"), fullPage: true });
        await page.close();
      }
      await ctx.close();
    }
  }

  /* ---------- 2. the chooser ---------- */
  console.log("Choose your doctor");
  for (const lang of LANGS) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    let page = await open(ctx, "doctors.html?lang=" + lang, "chooser " + lang);
    const cards = await page.evaluate(() => Array.from(document.querySelectorAll(".docs-grid .doc")).map(c => ({
      id: c.id, name: (c.querySelector("h2") || {}).textContent || "", pill: !!c.querySelector(".doc-ai"), text: c.textContent, scope: (c.querySelector(".doc-scope") || {}).textContent || "",
      pic: (() => { const i = c.querySelector(".doc-face img"); return !!i && i.complete && i.naturalWidth > 0; })(), qs: Array.from(c.querySelectorAll(".doc-q")).map(a => a.getAttribute("href")),
      go: (c.querySelector(".doc-btn") || {}).getAttribute ? c.querySelector(".doc-btn").getAttribute("href") : "", more: (c.querySelector(".doc-more") || {}).getAttribute ? c.querySelector(".doc-more").getAttribute("href") : "",
      last: !!c.querySelector(".doc-last"), h: Math.round(c.getBoundingClientRect().height) })));
    ok(cards.length === 2 && cards[0].id === "doc-omar" && cards[1].id === "doc-salma", "chooser " + lang + ": two cards, Dr Omar and Dr Salma");
    for (const c of cards) {
      ok(c.pic, "chooser " + lang + " " + c.id + ": the portrait is shown");
      ok(c.name.trim().length > 2, "chooser " + lang + " " + c.id + ": her or his name is shown", c.name);
      ok(!c.pill && !/\bAI\b|ذكاء اصطناعي|ليست طبيبة|not a doctor/.test(c.text), "chooser " + lang + " " + c.id + ": no AI pill and no AI or not-a-doctor label on the card", c.text.slice(0, 120));
      ok(c.scope.trim().length > 20 && c.qs.length === 3, "chooser " + lang + " " + c.id + ": scope line and three example questions");
      ok(!c.last, "chooser " + lang + " " + c.id + ": no last-visited mark before any visit");
    }
    ok(cards[0].go.startsWith(OMAR + "?lang=" + lang) && cards[0].qs.every(h => h.startsWith(OMAR + "?lang=" + lang)), "chooser " + lang + ": Dr Omar's button and examples lead to " + OMAR, cards[0].go);
    ok(cards[1].go.startsWith(SALMA + "?lang=" + lang) && cards[1].qs.every(h => h.startsWith(SALMA + "?lang=" + lang)), "chooser " + lang + ": Dr Salma's button and examples lead to " + SALMA, cards[1].go);
    ok(cards[0].more === "#about-omar" && cards[1].more === "#about-salma", "chooser " + lang + ": each card links to the doctor's own page");
    ok((await page.locator(".docs-note").textContent()).trim().length > 60, "chooser " + lang + ": the sentence on how the two differ");
    /* the merged app's name in the header, with the small line naming the campaign (config.js, names) */
    const wm = await page.evaluate(() => ({ b: (document.querySelector(".brand .bn b") || {}).textContent || "", s: (document.querySelector(".brand .bn small") || {}).textContent || "", t: document.title, mf: document.querySelector('meta[name="apple-mobile-web-app-title"]').getAttribute("content") }));
    ok(wm.b === C.names.both[lang] && wm.s === (lang === "ar" ? "من حملة " + C.names.campaign.ar : "from the " + C.names.campaign.en + " campaign") && wm.t.endsWith(C.names.both[lang]) && wm.mf === C.names.both.ar, "chooser " + lang + ": the header reads " + C.names.both[lang] + " with the campaign's line, and the page title and home-screen name follow", JSON.stringify(wm));

    /* Dr Omar: the button opens his page, the pick is remembered and marked */
    await Promise.all([page.waitForURL(u => u.pathname.endsWith("/" + OMAR)), page.click("#doc-omar .doc-btn")]);
    await page.waitForSelector("#o-stage");
    ok(true, "chooser " + lang + ": Dr Omar's button opens " + OMAR);
    ok(await page.evaluate(() => localStorage.getItem("dw.doctor")) === "omar", "chooser " + lang + ': "dw.doctor" is written as omar');
    ok(await page.evaluate(l => document.documentElement.lang === l, lang), "chooser " + lang + ": Dr Omar's page opens in the same language");
    /* his page: the small control back to the choice */
    const sw = await page.evaluate(() => { const a = document.querySelector(".oswitch a.chip"); return a ? a.getAttribute("href") : ""; });
    ok(sw === "#doctors", "Dr Omar's page " + lang + ": the switch-doctor control leads to the choice", sw);
    await page.click(".oswitch a.chip");
    await page.waitForSelector(".docs-grid");
    let marks = await page.evaluate(() => Array.from(document.querySelectorAll(".doc")).map(c => (c.querySelector(".doc-last") ? c.id : "")).join(","));
    ok(marks === "doc-omar,", "chooser " + lang + ": Dr Omar's card carries the last-visited mark", marks);
    await page.close();

    /* an example question of Dr Omar starts the conversation on that vaccine */
    page = await open(ctx, "doctors.html?lang=" + lang, "chooser " + lang + " example");
    await Promise.all([page.waitForURL(u => u.pathname.endsWith("/" + OMAR)), page.click("#doc-omar .doc-q")]);
    await page.waitForSelector("#o-log .obub.me", { timeout: 8000 }).catch(() => {});
    ok(await page.locator("#o-log .obub.me").count() === 1 && await page.locator("#o-log .obub.him").count() >= 2, "chooser " + lang + ": Dr Omar's first example opens the conversation on that vaccine");
    await page.close();

    /* Dr Salma: the button opens her page from the same server, the pick is remembered and marked */
    page = await open(ctx, "doctors.html?lang=" + lang, "chooser " + lang + " again");
    const [resp] = await Promise.all([page.waitForResponse(r => r.url().includes("/" + SALMA) && r.request().isNavigationRequest()), page.click("#doc-salma .doc-btn")]);
    ok(resp.status() === 200 && resp.url().startsWith(base + SALMA), "chooser " + lang + ": Dr Salma's button opens " + SALMA + " from the same server", resp.status() + " " + resp.url());
    const drawn = await page.waitForFunction(() => { const v = document.querySelector("#view-talk"); return !!v && v.children.length > 0; }, null, { timeout: 15000 }).then(() => true, () => false);
    ok(drawn, "chooser " + lang + ": Dr Salma's page draws its first screen");
    /* inside the merged app her page does not name her own app (ADDENDUM 12); opened with ?solo=1 it does, for the whole visit */
    {
      const t1 = await page.evaluate(() => document.title);
      ok(!t1.includes(C.names.salma.ar) && !t1.includes(C.names.salma.en) && /د\. سلمى/.test(t1) && /Dr Salma/.test(t1), "chooser " + lang + ": inside the merged app her page title is her name, without her own app's name", t1);
      const solo = await browser.newContext({ viewport: { width: 390, height: 844 } }), sp = await solo.newPage();
      await sp.goto(base + SALMA + "?solo=1&lang=" + lang); await sp.waitForFunction(() => { const v = document.querySelector("#view-talk"); return !!v && v.children.length > 0; }, null, { timeout: 15000 });
      const t2 = await sp.evaluate(() => document.title);
      await sp.goto(base + SALMA + "?lang=" + lang); await sp.waitForFunction(() => { const v = document.querySelector("#view-talk"); return !!v && v.children.length > 0; }, null, { timeout: 15000 });
      const t3 = await sp.evaluate(() => document.title);
      ok(t2.startsWith(C.names.salma[lang] + " · ") && t3 === t2, "chooser " + lang + ": opened with ?solo=1 her page is " + C.names.salma[lang] + ", and stays so for the visit", t2 + " | " + t3);
      await sp.goto(base + "doctors.html?lang=" + lang); await sp.waitForSelector("#doc-salma .doc-btn", { timeout: 15000 });
      await Promise.all([sp.waitForURL(u => u.pathname.endsWith("/" + SALMA)), sp.click("#doc-salma .doc-btn")]);
      await sp.waitForFunction(() => { const v = document.querySelector("#view-talk"); return !!v && v.children.length > 0; }, null, { timeout: 15000 });
      const t4 = await sp.evaluate(() => document.title);
      ok(!t4.includes(C.names.salma.ar) && !t4.includes(C.names.salma.en), "chooser " + lang + ": in the same tab, picked from the chooser she is inside the merged app again", t4);
      await solo.close();
    }
    ok(await page.evaluate(() => localStorage.getItem("dw.doctor")) === "salma", "chooser " + lang + ': "dw.doctor" is written as salma');
    await page.close();
    page = await open(ctx, "doctors.html?lang=" + lang, "chooser " + lang + " return");
    marks = await page.evaluate(() => Array.from(document.querySelectorAll(".doc")).map(c => (c.querySelector(".doc-last") ? c.id : "")).join(","));
    ok(marks === ",doc-salma", "chooser " + lang + ": Dr Salma's card carries the last-visited mark, and the choice is still offered", marks);
    ok(new URL(page.url()).pathname.endsWith("/doctors.html"), "chooser " + lang + ": nothing is skipped automatically");
    const c2 = await page.evaluate(contrastReport);
    ok(!c2.bad.length, "chooser " + lang + ": the last-visited mark is readable", c2.bad.join(" | "));
    if (shots) await page.screenshot({ path: path.join(shots, "doctors-" + lang + "-390-last-visited.png"), fullPage: true });
    await page.close();
    await ctx.close();

    /* inside another page a doctor opens in a tab of their own */
    const ectx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await open(ectx, "doctors.html?lang=" + lang + "&embed=1", "chooser " + lang + " embedded");
    ok(await page.evaluate(() => Array.from(document.querySelectorAll(".doc-btn, .doc-q")).every(a => a.target === "_blank" && /noopener/.test(a.rel))), "chooser " + lang + " embedded: the doctors open in a new tab");
    await page.close(); await ectx.close();
    /* the app view goes with the visitor into the room */
    const actx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await open(actx, "doctors.html?lang=" + lang + "&app=1", "chooser " + lang + " app view");
    ok(await page.evaluate(() => Array.from(document.querySelectorAll(".doc-btn")).every(a => /[?&]app=1/.test(a.getAttribute("href")))), "chooser " + lang + " app view: the app view is kept when a doctor opens");
    await page.close(); await actx.close();
  }

  /* ---------- 3. the page of each doctor ---------- */
  console.log("The page of each doctor");
  for (const lang of LANGS) {
    for (const id of ["omar", "salma"]) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const label = "about-" + id + " " + lang;
      let page = await open(ctx, "about-" + id + ".html?lang=" + lang, label);
      const a = await page.evaluate(() => ({
        secs: ["who", "ask", "not", "how", "limits", "languages", "behind"].filter(s => { const e = document.querySelector(".dgrid #" + s); return e && e.textContent.trim().length > 30; }).length,
        t: document.querySelector("#app").textContent, pill: !!document.querySelector(".dhero .doc-ai"), labels: /\((AI|ذكاء اصطناعي)\)|Virtual, AI|افتراضية?، ذكاء اصطناعي|ليست طبيبة|not a doctor/.test(document.body.textContent), pic: (() => { const i = document.querySelector(".dhero .doc-face img"); return !!i && i.complete && i.naturalWidth > 0; })(),
        go: Array.from(document.querySelectorAll(".dhero .doc-btn, .dend .doc-btn")).map(x => x.getAttribute("href")), back: Array.from(document.querySelectorAll('.dabout a[href="#doctors"]')).length,
        people: document.querySelectorAll(".dabout .person").length, follow: !!document.querySelector("#follow"), cls: document.querySelector(".dabout").className,
        accent: getComputedStyle(document.querySelector(".dhero .doc-btn")).backgroundColor, soft: getComputedStyle(document.querySelector(".dhero")).backgroundColor }));
      ok(a.secs === 7, label + ": who, what to ask, what not to ask, how answers are made, limits, languages, who stands behind", String(a.secs));
      ok(a.pic, label + ": the portrait is shown");
      ok(!a.pill && !a.labels, label + ": no AI pill and no (AI) or not-a-doctor label on the page or in the footer");
      ok(/911/.test(a.t), label + ": the emergency number 911 is given");
      ok(a.go.length === 2 && a.go.every(h => h.startsWith((id === "omar" ? OMAR : SALMA) + "?lang=" + lang)), label + ": the buttons open the doctor's page", a.go.join(" "));
      ok(a.back >= 2, label + ": links back to the choice of doctor");
      ok(a.people === (C.people || []).length, label + ": the people behind the campaign come from the settings");
      ok(!a.follow, label + ": no social links while the settings are empty");
      if (id === "salma") ok(a.accent === "rgb(14, 124, 134)" && a.soft === "rgb(246, 239, 230)", label + ": her own teal and warm sand", a.accent + " " + a.soft);
      else ok(a.accent === "rgb(11, 103, 178)", label + ": the campaign blue", a.accent);
      await page.close();

      /* a filled setting shows a labelled link that opens outside; a value that is not a full https link stays hidden */
      /* (a browser without the offline helper, so that the changed settings are the ones the page reads) */
      const sctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
      page = await sctx.newPage();
      await page.route("**/assets/js/config.js", async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()) + '\nDW.config.doctors.' + id + '.social.instagram = "https://www.instagram.com/example";DW.config.doctors.' + id + '.social.youtube = "soon";DW.config.doctors.' + id + '.social.whatsapp = "https://whatsapp.com/channel/example";' }); });
      await page.goto(base + "about-" + id + ".html?lang=" + lang); await page.waitForSelector(".dgrid");
      const f = await page.evaluate(() => Array.from(document.querySelectorAll("#follow a")).map(x => x.getAttribute("data-net") + "|" + x.getAttribute("href") + "|" + x.target + "|" + x.rel + "|" + x.textContent.trim()));
      ok(f.length === 2 && f[0].startsWith("instagram|https://www.instagram.com/example|_blank|noopener|") && f[0].split("|")[4].length > 1 && f[1].startsWith("whatsapp|"), label + ": a filled social setting shows a labelled link that opens outside", f.join(" ; "));
      const fc = await page.evaluate(contrastReport);
      ok(!fc.bad.length, label + ": the social links are readable", fc.bad.join(" | "));
      await page.close(); await sctx.close(); await ctx.close();
    }
  }

  /* ---------- 4. the way to the doctors from the rest of the site ---------- */
  console.log("Navigation");
  for (const lang of LANGS) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    let page = await open(ctx, "index.html?lang=" + lang, "home " + lang);
    const n = await page.evaluate(() => ({
      hero: !!document.querySelector('.hero .row a.btn[href="#doctors"]'), head: !!document.querySelector('.nav a[href="#doctors"]'),
      sheet: Array.from(document.querySelectorAll(".sheet a")).slice(0, 4).map(a => a.getAttribute("href")), omar: !!document.querySelector('.hero a.ocard[href="#omar"]'),
      also: (document.querySelector(".hero a.oalso") || { getAttribute: () => "" }).getAttribute("href"), go: !!document.querySelector('.go8 a[href="#doctors"]'),
      foot: Array.from(document.querySelectorAll(".fdocs a")).map(a => a.getAttribute("href")) }));
    ok(n.hero && n.head && n.go, "home " + lang + ": the hero, the header and the shortcuts offer the choice of doctor");
    ok(n.sheet[1] === "#doctors" && n.sheet[2] === "#omar" && String(n.sheet[3]).startsWith(SALMA), "home " + lang + ": the menu lists the choice and each doctor", n.sheet.join(" "));
    ok(n.omar && String(n.also).startsWith(SALMA), "home " + lang + ": Dr Omar's badge stays, with Dr Salma beside it");
    ok(n.foot.length === 3 && n.foot[0] === "#omar" && n.foot[1].startsWith(SALMA) && n.foot[2] === "#doctors", "home " + lang + ": the footer links to both doctors and to the choice", n.foot.join(" "));
    await page.click('.hero .row a.btn[href="#doctors"]'); await page.waitForSelector(".docs-grid");
    ok(await page.evaluate(() => document.querySelector('.nav a[href="#doctors"]').getAttribute("aria-current") === "page"), "home " + lang + ": the hero button opens the choice, and the header marks it");
    await page.close(); await ctx.close();
    const actx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await open(actx, "index.html?lang=" + lang + "&app=1", "app first screen " + lang);
    ok(await page.evaluate(() => !!document.querySelector('.quick a[href="#doctors"]')), "app first screen " + lang + ": the first shortcut opens the choice of doctor");
    await page.click("#tabs a.mid"); await page.waitForSelector(".docs-grid");
    ok(true, "app view " + lang + ": the middle tab opens the choice of doctor");
    await page.close(); await actx.close();
  }
  for (const old of ["omar.html", "record.html", "about.html", "flu.html", "checker.html", "index.html#omar"]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await open(ctx, old, old);
    page.report();
    ok(await page.evaluate(() => document.querySelector("#app").textContent.trim().length > 100), old + ": the existing address still works");
    await page.close(); await ctx.close();
  }

  /* ---------- 5. Dr Omar points the right questions to Dr Salma ---------- */
  console.log("From Dr Omar to Dr Salma");
  const HERS = {
    ar: ["كيف أزيد حليب الرضاعة؟", "ماذا آكل في الحمل؟", "عندي غثيان الحمل في الصباح", "كيف أخفف ألم الدورة الشهرية؟", "متى يبدأ طفلي الطعام الصلب؟", "طفلي لا ينام في الليل", "هل الباراسيتامول آمن للمرضع؟", "ما أعراض تكيّس المبايض؟"],
    en: ["How can I increase my breast milk?", "What should I eat during pregnancy?", "I have morning sickness", "How do I ease period pain?", "When can my baby start solid food?", "My baby is not sleeping at night", "Is paracetamol safe while breastfeeding?", "What are the signs of PCOS?"]
  };
  const HIS = {
    ar: ["من يحتاج مطعوم الإنفلونزا؟", "هل مطعوم الإنفلونزا آمن للحامل؟", "متى يأخذ طفلي مطعوم الحصبة؟", "كم سعر مطعوم المكورات الرئوية؟", "ما مطعوم الحج والعمرة؟", "هل المطاعيم تسبب التوحد؟", "ما هي الحملة؟"],
    en: ["Who needs the flu vaccine?", "Is the flu vaccine safe in pregnancy?", "When does my child get the measles vaccine?", "How much is the pneumococcal vaccine?", "Which vaccine do I need for Hajj?", "Do vaccines cause autism?", "What is the campaign?"]
  };
  /* both name a child, a word of Dr Salma's field: the emergency answer must still come alone */
  const DANGER = { ar: "طفلي عنده صعوبة في التنفس بعد المطعوم", en: "My baby cannot breathe" };
  for (const lang of LANGS) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await open(ctx, "omar.html?lang=" + lang, "Dr Omar's page " + lang);
    const askHim = q => ask(page, q);
    let n = 0;
    for (const q of HERS[lang]) { const r = await askHim(q); const good = r.hand && r.handAt === 1 && /obub him/.test(r.first) && String(r.btn).startsWith(SALMA + "?lang=" + lang); if (good) n++; else console.log("    no hand-over: " + q + "  " + JSON.stringify(r).slice(0, 160)); }
    ok(n === HERS[lang].length && n >= 6, "Dr Omar's page " + lang + ": his answer is followed by the line and the button to Dr Salma for " + n + " of " + HERS[lang].length + " questions in her field");
    let m = 0;
    for (const q of HIS[lang]) { const r = await askHim(q); if (!r.hand && /obub him/.test(r.first)) m++; else console.log("    unexpected hand-over: " + q); }
    ok(m === HIS[lang].length && m >= 6, "Dr Omar's page " + lang + ": no hand-over for " + m + " of " + HIS[lang].length + " vaccine questions");
    const d = await askHim(DANGER[lang]);
    ok(/urgent/.test(d.first) && /911/.test(d.text) && !d.hand, "Dr Omar's page " + lang + ": a danger sign gets the emergency answer first, with nothing added", d.first);
    /* a short notice (a new badge) fades in and out over the page: the measure waits until it has gone */
    await page.waitForFunction(() => !document.querySelector(".toast.on"), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(400);
    const hc = await page.evaluate(contrastReport);
    ok(!hc.bad.length, "Dr Omar's page " + lang + ": the conversation with the hand-over lines is readable", hc.bad.slice(0, 5).join(" | "));
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), "Dr Omar's page " + lang + ": no sideways scrolling with the hand-over lines");
    /* the button under his answer opens her page and is remembered */
    const [resp] = await Promise.all([page.waitForResponse(r => r.url().includes("/" + SALMA) && r.request().isNavigationRequest()), page.locator("#o-log .ohand a.btn").first().click()]);
    ok(resp.status() === 200, "Dr Omar's page " + lang + ": the hand-over button opens Dr Salma's page");
    await page.waitForLoadState("domcontentloaded");
    ok(await page.evaluate(() => localStorage.getItem("dw.doctor")) === "salma", "Dr Omar's page " + lang + ': the hand-over writes "dw.doctor"');
    page.report();
    await page.close(); await ctx.close();
  }

  /* ---------- 6. one name: the manifest and the offline copy ---------- */
  console.log("One name");
  const mf = JSON.parse(read("manifest.webmanifest")), sw = read("sw.js");
  ok(mf.name === C.names.both.ar && mf.short_name === C.names.both.ar && mf.translations && mf.translations.en.name === C.names.both.en, "manifest: the merged app's name, " + C.names.both.ar + " / " + C.names.both.en, mf.name);
  ok(/د\. عمر/.test(mf.description) && /د\. سلمى/.test(mf.description), "manifest: the description mentions both doctors");
  ok(mf.shortcuts.some(s => /#omar$/.test(s.url)) && mf.shortcuts.some(s => s.url.includes(SALMA)), "manifest: a shortcut for each doctor", mf.shortcuts.map(s => s.url).join(" "));
  ok(mf.shortcuts.every(s => fs.existsSync(path.join(root, s.url.replace(/^\.\//, "").split(/[?#]/)[0]))), "manifest: every shortcut leads to a file that exists");
  ok(mf.start_url === "./index.html?app=1&edition=both" && mf.shortcuts.filter(s => s.url.startsWith("./index.html")).every(s => /edition=both/.test(s.url)), "manifest: the merged app starts in its own edition, so that it stays apart from Dr Omar's app on one phone", mf.start_url);
  const core = JSON.parse(/const CORE = (\[.*?\]);/.exec(sw)[1]);
  ok(["doctors.html", "about-omar.html", "about-salma.html", "assets/js/app-doctors.js", "assets/img/dr-omar.webp", "assets/img/dr-salma.webp", "assets/js/edition.js", "manifest-omar.webmanifest"].every(f => core.includes(f)), "offline list: the new pages, their script and the portraits are included");
  ok(core.every(f => fs.existsSync(path.join(root, f))), "offline list: every file exists");
  ok(!core.some(f => f.includes("dr-salma/")) && /pathname\.includes\("\/dr-salma\/"\) && !SHARED\.test/.test(sw), "offline list: nothing under dr-salma/ is listed, and requests under it are left alone except the figure Dr Omar's room shares");
  /* Dr Omar's figure: only the drawn files of the shared avatar module (and his loader), each kept on its own so that a copy without Dr Salma's folder still installs */
  const figure = JSON.parse(/const FIGURE = (\[.*?\]);/.exec(sw)[1]), SHARED = new RegExp(/const SHARED = \/(.*)\/;/.exec(sw)[1]);
  ok(figure.length > 5 && figure.every(f => f === "assets/js/omar-figure.js" || SHARED.test("/" + f)) && !figure.some(f => /\/three\//.test(f)) && figure.every(f => fs.existsSync(path.join(root, f))), "offline list: Dr Omar's figure keeps only the drawn files of the shared module, never the 3D ones", figure.filter(f => /\/three\//.test(f)).join(" "));
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await open(ctx, "doctors.html", "offline copy");
    const ready = await page.evaluate(() => navigator.serviceWorker ? Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 12000))]) : false);
    if (ok(ready, "offline copy: the site's offline helper starts")) {
      await page.reload(); await page.waitForSelector(".docs-grid");
      await page.goto(base + SALMA); await page.waitForTimeout(2500);
      const kept = await page.evaluate(async () => { const out = []; for (const k of await caches.keys()) { if (!/^dose-/.test(k)) continue; for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname); } return out; });
      ok(kept.length > 20 && !kept.some(p => p.includes("/dr-salma/") && !SHARED.test(p)), "offline copy: the site keeps " + kept.length + " files and none of Dr Salma's page (only the figure Dr Omar's room shares)", kept.filter(p => p.includes("/dr-salma/") && !SHARED.test(p)).slice(0, 3).join(" "));
      await page.goto(base + "doctors.html"); await page.waitForSelector(".docs-grid");
      await ctx.setOffline(true);
      await page.reload().catch(() => {});
      ok(await page.locator(".docs-grid .doc").count() === 2, "offline copy: the choice of doctor opens without a connection");
      await ctx.setOffline(false);
    }
    await page.close(); await ctx.close();
  }

  /* ---------- 7. Dr Omar's edition: by the address (?edition=omar) and by a copy whose settings say "omar" ---------- */
  console.log("Dr Omar's edition");
  /* everything that would name Dr Salma, the choice of doctor or her folder: text, labels, links, pictures and the head */
  const leaks = () => {
    const bad = /د\.\s?سلمى|Dr\.?\s?Salma|اختر طبيبك|Choose your doctor|الطبيبان|طبيبان|two doctors|two virtual doctors|بدّل الطبيب|Switch doctor|One app, two doctors|تطبيق واحد، طبيبان/i;
    const way = /dr-salma|doctors\.html|about-salma|#doctors(?![a-z-])/;
    const out = [], m = bad.exec(document.body.textContent); if (m) out.push("text: " + m[0]);
    /* the files of his figure live under dr-salma/public/assets/ in every edition: a style sheet or script of them names nobody */
    const figure = /\/dr-salma\/public\/assets\/(?:js\/avatar\/|vendor\/three\/|css\/avatar\.css$)/;
    document.querySelectorAll("[href], [src], [srcset]").forEach(e => { if ((e.matches("link[rel~='stylesheet'], script") && figure.test(e.href || e.src))) return; const h = [e.getAttribute("href"), e.getAttribute("src"), e.getAttribute("srcset")].filter(Boolean).join(" "); if (way.test(h)) out.push("link: " + h.slice(0, 60)); });
    document.querySelectorAll("[aria-label], [alt], [title]").forEach(e => { const t = [e.getAttribute("aria-label"), e.getAttribute("alt"), e.getAttribute("title")].filter(Boolean).join(" "); if (bad.test(t)) out.push("label: " + t.slice(0, 60)); });
    const head = [document.title].concat(Array.from(document.querySelectorAll("meta[content]")).map(x => x.getAttribute("content"))).join(" | ");
    if (bad.test(head)) out.push("head: " + bad.exec(head)[0]);
    return out;
  };
  const copyDir = fs.mkdtempSync(path.join(os.tmpdir(), "dose-omar-"));
  const SKIP = new Set([".git", "dr-salma", "docs", "apps", "node_modules", "dist"]);
  /* as the Dr Omar edition is packed: without Dr Salma's folder, except the shared files of his figure (ADDENDUM 9.4) */
  const SHARED_FIG = ["dr-salma/public/assets/js/avatar", "dr-salma/public/assets/css/avatar.css", "dr-salma/public/assets/vendor/three", "dr-salma/public/assets/fonts/alexandria-arabic.woff2"];
  const keepFig = rel => SHARED_FIG.some(f => rel === f || rel.startsWith(f + "/") || f.startsWith(rel + "/") || rel === "dr-salma");
  fs.cpSync(root, copyDir, { recursive: true, filter: src => { const rel = path.relative(root, src).split(path.sep).join("/"); return !SKIP.has(rel.split("/")[0]) || keepFig(rel); } });
  const cfgCopy = path.join(copyDir, "assets/js/config.js"), cfgText = fs.readFileSync(cfgCopy, "utf8");
  ok(/^\s*edition: "both",/m.test(cfgText), 'copy: config.js holds the line edition: "both",');
  fs.writeFileSync(cfgCopy, cfgText.replace(/^(\s*)edition: "both",/m, '$1edition: "omar",'));
  const copyServer = await serve(copyDir);
  const WAYS = [["by address", server.url, "&edition=omar"], ["by settings", copyServer.url, ""]];
  try {
    for (const [how, at, ed] of WAYS) {
      const tag0 = "omar edition " + how;
      for (const lang of LANGS) {
        for (const [w, extra, tag] of [[390, "", "phone"], [1280, "", "wide"], [390, "&app=1", "app view"], [390, "&embed=1", "embedded"]]) {
          const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: w < 500 ? 2 : 1 });
          for (const pg of ["index", "omar", "about-omar", "doctors", "about-salma", "flu"]) {
            const label = tag0 + ": " + pg + ".html " + lang + " " + tag;
            const page = await open(ctx, pg + ".html?lang=" + lang + extra + ed, label, at);
            if (pg === "doctors" || pg === "about-salma") {
              const want = pg === "doctors" ? "/omar.html" : "/about-omar.html";
              ok(new URL(page.url()).pathname.endsWith(want) && /[?&]lang=/.test(page.url()) && (!extra || page.url().includes(extra.slice(1))), label + ": leads at once to " + want.slice(1) + ", keeping the language and the view", page.url());
            }
            await basics(page, label, lang);
            const l = await page.evaluate(leaks);
            ok(!l.length, label + ": nothing names Dr Salma or the choice of doctor", l.slice(0, 4).join(" | "));
            const h = await page.evaluate(() => ({ mf: (document.querySelector('link[rel="manifest"]') || {}).getAttribute("href"), title: document.querySelector('meta[name="apple-mobile-web-app-title"]').getAttribute("content"), ed: window.DW.edition(), bn: (document.querySelector(".brand .bn b") || {}).textContent || null,
              tabs: Array.from(document.querySelectorAll("#tabs a")).map(a => a.getAttribute("href")), mid: (document.querySelector("#tabs a.mid") || { getAttribute: () => "" }).getAttribute("href"),
              pages: Array.from(document.querySelectorAll("a[href]")).map(a => a.getAttribute("href")).filter(x => /\.html/.test(x) && !/^https?:/.test(x)) }));
            ok(h.ed === "omar" && h.mf === "manifest-omar.webmanifest" && h.title === C.names.omar.ar && (h.bn === null || h.bn === C.names.omar[lang]), label + ": the edition's manifest and name are linked, and the header reads " + C.names.omar[lang], h.ed + " " + h.mf + " " + h.title + " " + h.bn);
            if (tag === "app view") ok(h.mid.endsWith("#omar") && h.tabs.length === 5, label + ": the middle tab is Dr Omar", h.mid);
            if (ed) ok(h.pages.every(x => /[?&]edition=omar/.test(x)), label + ": every link to another page carries the edition", h.pages.filter(x => !/edition=omar/.test(x)).slice(0, 3).join(" "));
            if (tag === "embedded") ok(await page.evaluate(() => Array.from(document.querySelectorAll('a[target="_blank"]')).filter(a => /index\.html|omar\.html/.test(a.getAttribute("href"))).length > 0), label + ": inside another page, the site opens in a tab of its own");
            if (pg === "index" && !extra) {
              const n = await page.evaluate(() => ({ hero: (document.querySelector(".hero .row a.btn") || { getAttribute: () => "" }).getAttribute("href"), nav: Array.from(document.querySelectorAll(".nav a")).map(a => a.getAttribute("href")), go: (document.querySelector(".go8 a") || { getAttribute: () => "" }).getAttribute("href"), card: !!document.querySelector('.hero a.ocard[href="#omar"]'), desc: document.querySelector('meta[name="description"]').getAttribute("content"), title: document.title }));
              ok(n.hero === "#omar" && n.nav[1] === "#omar" && n.nav.length === 6 && n.go === "#omar" && n.card, label + ": Ask Dr Omar is the main call to action, as before the merge", JSON.stringify(n).slice(0, 160));
              ok(/د\. عمر/.test(n.desc) && !/طبيبان|سلمى/.test(n.desc + n.title), label + ": the title and description of the home page name Dr Omar alone", n.desc.slice(-40));
              if (shots && w === 390 && lang === "ar") await page.screenshot({ path: path.join(shots, "omar-edition-" + how.replace(/ /g, "-") + "-home-ar-390.png"), fullPage: false });
              if (shots && w === 1280) await page.screenshot({ path: path.join(shots, "omar-edition-" + how.replace(/ /g, "-") + "-home-" + lang + "-1280.png"), fullPage: false });
            }
            if (pg === "index" && extra === "&app=1") ok(await page.evaluate(() => (document.querySelector(".quick a") || { getAttribute: () => "" }).getAttribute("href") === "#omar"), label + ": the first shortcut of the app opens Dr Omar");
            if (pg === "omar" && !extra) {
              ok(await page.evaluate(() => !document.querySelector(".oswitch .chip, .oalso, .ohand")), label + ": no switch-doctor control in his room");
              if (shots && (w === 390 || lang === "en")) await page.screenshot({ path: path.join(shots, "omar-edition-" + how.replace(/ /g, "-") + "-room-" + lang + "-" + w + ".png"), fullPage: false });
            }
            await page.close();
          }
          await ctx.close();
        }
        /* his room: a question in Dr Salma's field gets his usual answer, a danger sign the emergency answer first */
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await open(ctx, "omar.html?lang=" + lang + ed, tag0 + ": Dr Omar's room " + lang, at);
        const hers = lang === "ar" ? ["كيف أزيد حليب الرضاعة؟", "كيف أخفف ألم الدورة الشهرية؟", "طفلي لا ينام في الليل"] : ["How can I increase my breast milk?", "How do I ease period pain?", "My baby is not sleeping at night"];
        let kept = 0;
        for (const q of hers) { const r = await ask(page, q); if (!r.hand && /obub him/.test(r.first) && r.text.trim().length > 20) kept++; }
        ok(kept === hers.length, tag0 + ": Dr Omar's room " + lang + ": a question in Dr Salma's field gets his own answer, with no hand-over", kept + " of " + hers.length);
        const d = await ask(page, lang === "ar" ? "طفلي عنده صعوبة في التنفس بعد المطعوم" : "My baby has difficulty breathing after the vaccine");
        ok(/urgent/.test(d.first) && /911/.test(d.text) && !d.hand, tag0 + ": Dr Omar's room " + lang + ": a danger sign gets the emergency answer first", d.first);
        const l = await page.evaluate(leaks);
        ok(!l.length, tag0 + ": Dr Omar's room " + lang + ": nothing said or shown names Dr Salma", l.join(" | "));
        page.report();
        await page.close(); await ctx.close();
      }
      /* the manifest of the edition */
      const mo = await (await fetch(at + "manifest-omar.webmanifest")).json();
      ok(mo.name === C.names.omar.ar && mo.translations && mo.translations.en.name === C.names.omar.en && mo.start_url === "./index.html?app=1&edition=omar", tag0 + ": manifest-omar.webmanifest names the Dr Omar edition and starts in it", mo.name + " " + mo.start_url);
      ok(mo.shortcuts.some(x => x.name === "اسأل د. عمر") && !/سلمى|Salma|dr-salma|doctors/.test(JSON.stringify(mo)) && mo.shortcuts.every(x => /edition=omar/.test(x.url)), tag0 + ": its shortcuts stay in the edition and none names Dr Salma");
      ok(JSON.stringify(mo.icons) === JSON.stringify(JSON.parse(read("manifest.webmanifest")).icons), tag0 + ": the same icons as the merged app");
    }

    /* remembered on the device: a page opened later without the address part stays in the edition, until ?edition=both */
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      let page = await open(ctx, "index.html?edition=omar", "remembered edition");
      ok(await page.evaluate(() => localStorage.getItem("dw.edition")) === "omar", 'remembered edition: "dw.edition" is written as omar');
      await page.close();
      page = await open(ctx, "about.html", "remembered edition, next visit");
      ok(await page.evaluate(() => window.DW.edition() === "omar" && !document.querySelector('a[href="#doctors"]')), "remembered edition: the next visit without ?edition stays in Dr Omar's edition");
      await page.evaluate(() => document.querySelector('.sheet a[href="#omar"]').click()); await page.waitForSelector("#o-stage");
      ok(await page.evaluate(() => !document.querySelector(".oswitch .chip")), "remembered edition: a link clicked inside it never lands in the merged app");
      await page.close();
      page = await open(ctx, "index.html?edition=both", "back to the merged app");
      ok(await page.evaluate(() => window.DW.edition() === "both" && !!document.querySelector('.hero a.btn[href="#doctors"]')), "?edition=both returns the device to the merged app");
      await page.close(); await ctx.close();
      /* a device that keeps nothing: the address alone carries the edition from page to page */
      const pctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await pctx.addInitScript(() => { for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(window, k, { get() { throw new Error("blocked"); } }); });
      page = await open(pctx, "doctors.html?lang=en&embed=1&edition=omar", "no storage");
      ok(new URL(page.url()).pathname.endsWith("/omar.html") && /edition=omar/.test(page.url()), "no storage: the chooser leads to Dr Omar's room and the address keeps the edition", page.url());
      const hrefs = await page.evaluate(() => Array.from(document.querySelectorAll('a[target="_blank"]')).map(a => a.getAttribute("href")).filter(h => /\.html/.test(h) && !/^https?:/.test(h)));
      ok(hrefs.length > 0 && hrefs.every(h => /edition=omar/.test(h)), "no storage: the links that open a new tab carry the edition", hrefs.slice(0, 3).join(" "));
      page.report();
      await page.close(); await pctx.close();
    }
    /* the settings win over the address */
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await open(ctx, "index.html?edition=both", "settings win", copyServer.url);
      ok(await page.evaluate(() => window.DW.edition() === "omar" && !document.querySelector('a[href="#doctors"]')), 'settings win: with edition: "omar" in config.js, ?edition=both changes nothing');
      await page.close(); await ctx.close();
    }
  } finally {
    await copyServer.close();
    fs.rmSync(copyDir, { recursive: true, force: true });
  }

  /* ---------- 8. Dr Omar's danger signs: told as happening now, they always come first ---------- */
  console.log("Danger signs");
  const NOW_SIGNS = {
    en: ["My baby has difficulty breathing after the vaccine", "he has trouble breathing after the vaccine", "My son can't breathe properly since the flu vaccine", "She is having a seizure after the vaccine",
      "My daughter fainted after the HPV vaccine", "His face is swelling after the measles vaccine", "My baby has swollen lips after the vaccine", "My father passed out right after the pneumococcal vaccine",
      "My child is struggling to breathe after the shot", "I have difficulty breathing after the vaccine, what should I do?", "What should I do if my baby has trouble breathing after the vaccine?",
      "My son is unconscious after the jab", "She is short of breath since the vaccine this morning", "My baby is not breathing well after the vaccine", "My baby cannot breathe"],
    ar: ["طفلي عنده صعوبة في التنفس بعد المطعوم", "ابني صار عنده تشنج بعد المطعوم", "طفلي مش قادر يتنفس", "بنتي أغمي عليها بعد مطعوم الورم الحليمي", "وجه ابني تورم بعد المطعوم وعنده ضيق نفس",
      "عندي ضيق تنفس بعد الإبرة", "أمي فقدت الوعي بعد مطعوم الإنفلونزا", "الرضيع عم يتشنج هلق", "تورم الشفايف عند بنتي بعد المطعوم", "ابني عنده صعوبه بالتنفس بعد مطعوم الحصبة",
      "زوجي مش قادر يتنفس من بعد المطعوم", "طفلتي بتتشنج بعد الحرارة", "شو أعمل إذا طفلي صار عنده ضيق نفس بعد المطعوم؟", "ابني ما بيقدر يتنفس منيح"]
  };
  const ORDINARY = {
    en: ["Can the vaccine cause breathing problems?", "Is the flu vaccine safe for people with asthma?", "What are the side effects of the measles vaccine?", "Is it normal to feel tired after the vaccine?",
      "My arm is sore after the vaccine", "Who needs the pneumococcal vaccine?", "My baby has a mild fever after the vaccine", "Can a vaccine make you faint?", "Is fainting after a vaccine normal?"],
    ar: ["هل المطعوم بيسبب مشاكل بالتنفس؟", "هل مطعوم الإنفلونزا آمن لمرضى الربو؟", "شو الأعراض الجانبية لمطعوم الحصبة؟", "هل التعب بعد المطعوم طبيعي؟",
      "إيدي بتوجعني بعد المطعوم", "مين لازم ياخذ مطعوم المكورات الرئوية؟", "طفلي عنده حرارة خفيفة بعد المطعوم", "هل الإغماء بعد المطعوم طبيعي؟"]
  };
  for (const lang of LANGS) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await open(ctx, "omar.html?lang=" + lang, "danger signs " + lang);
    const run = list => page.evaluate(l => l.map(q => { const a = window.DW.omarAsk(q, {}); return { q, urgent: !!(a && a.urgent), intent: a ? a.intent : "" }; }), list);
    const now = await run(NOW_SIGNS[lang]), plain = await run(ORDINARY[lang]);
    ok(now.length >= 12 && now.every(r => r.urgent), "danger signs " + lang + ": all " + now.length + " signs told as happening now get the emergency answer", now.filter(r => !r.urgent).map(r => r.q + " > " + r.intent).join(" | "));
    ok(plain.length >= 8 && plain.every(r => !r.urgent), "danger signs " + lang + ": none of " + plain.length + " ordinary questions gets it", plain.filter(r => r.urgent).map(r => r.q).join(" | "));
    /* the same through the page, as a visitor types it */
    const r = await ask(page, NOW_SIGNS[lang][1]);
    ok(/urgent/.test(r.first) && /911/.test(r.text) && !r.hand, "danger signs " + lang + ": typed on the page, the emergency answer comes first and alone", r.first);
    page.report();
    await page.close(); await ctx.close();
  }
} catch (e) {
  failures.push("the check stopped: " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : e));
  console.log("  STOPPED  " + (e && e.message ? e.message.split("\n")[0] : e));
} finally {
  await browser.close();
  await server.close();
}
console.log("\n" + passed + " checks passed, " + failures.length + " failed." + (shots ? " Pictures: " + shots : ""));
if (failures.length) { failures.forEach(f => console.log(" - " + f)); process.exit(1); }
