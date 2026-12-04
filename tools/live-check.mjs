#!/usr/bin/env node
/* A Dose of Awareness: checks the live conversation with Dr Omar from end to end.

   What it does
     Opens the Dr Omar page in a real browser (Chrome, without a window), agrees to the notice, and then, in each language:
       1. types a question and waits for Dr Omar's written reply,
       2. starts a spoken conversation, waits for his greeting, types a question into the call and waits for his spoken reply,
       3. hangs up.
     It reports what he answered, how long each step took, which route the call used, and anything the browser refused.
     The microphone is a silent recording, so nothing is said to him by voice.

   What it costs
     Each run holds a few short conversations with the voice service: under two minutes of voice and a few written replies.

   Use (Node.js 20 or later, and the "playwright" package with its Chrome)
       npm install --no-save playwright && npx playwright install chromium
       node tools/live-check.mjs                     this copy of the site, served from the folder
       node tools/live-check.mjs --csp               the same, sent with the security header from deploy/nginx.conf
       node tools/live-check.mjs --url https://...   a published address
       node tools/live-check.mjs --lang en           one language only (default: en,ar)
   On GitHub the workflow "Check the live conversation" runs it and shows the report.
*/
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), opt = {};
for (let i = 0; i < args.length; i++) { const k = args[i].replace(/^--/, ""); if (k === "csp") opt.csp = true; else opt[k] = args[++i]; }
const langs = (opt.lang || "en,ar").split(",").map((x) => x.trim()).filter(Boolean);
const outDir = path.join(os.tmpdir(), "live-check"); fs.mkdirSync(outDir, { recursive: true });

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".md": "text/markdown; charset=utf-8" };
function header() { const m = /Content-Security-Policy "([^"]+)"/.exec(fs.readFileSync(path.join(root, "deploy", "nginx.conf"), "utf8")); if (!m) throw new Error("No Content-Security-Policy found in deploy/nginx.conf"); return m[1]; }
function serve(csp) {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
      const file = path.join(root, p);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end("Not found"); return; }
      const h = { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" };
      if (csp) h["Content-Security-Policy"] = csp;
      res.writeHead(200, h); fs.createReadStream(file).pipe(res);
    });
    s.listen(0, "127.0.0.1", () => ok({ url: `http://localhost:${s.address().port}/`, close: () => s.close() }));
  });
}
/* One second of silence, played in a loop as the microphone. */
function silence() {
  const rate = 16000, n = rate, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  const f = path.join(outDir, "silence.wav"); fs.writeFileSync(f, b); return f;
}

const ASK = {
  en: { written: "How many doses of the flu vaccine does an adult need?", spoken: "Who should get the pneumococcal vaccine?" },
  ar: { written: "كم جرعة من مطعوم الإنفلونزا يحتاج البالغ؟", spoken: "مين لازم ياخذ مطعوم المكورات الرئوية؟" }
};
const state = () => {
  const s = window.DW.omarState(), t = s.talk, last = t[t.length - 1] || {};
  return { n: t.length, call: s.call.on, starting: s.call.starting, ended: s.sess.ended, status: document.querySelector("#o-status").textContent,
    last: last.q ? { k: "q", text: last.q } : last.ai ? { k: last.ai.voice ? "voice" : "written", text: last.ai.text, busy: !!last.ai.busy, v: last.ai.v, refs: (last.ai.refs || []).length } : last.a ? { k: "device", id: last.a.id } : {},
    voiced: t.filter((m) => m.ai && m.ai.voice).length, route: window.DW.live.route(), cap: document.querySelector("#o-cap").hidden ? "" : document.querySelector("#o-cap-t").textContent };
};

async function one(browser, base, lang, mode) {
  const r = { lang, mode, steps: [], refused: [], errors: [] }, t0 = Date.now(), step = (name, ok, ms, note) => { r.steps.push({ name, ok, ms, note: note || "" }); console.log(`${ok ? "ok  " : "FAIL"} ${lang} ${mode} ${name} ${ms} ms ${note ? ": " + note : ""}`); };
  const context = await browser.newContext({ viewport: { width: 412, height: 900 }, permissions: ["microphone"], serviceWorkers: "block", locale: lang === "ar" ? "ar-JO" : "en-US" });
  const page = await context.newPage();
  page.on("pageerror", (e) => r.errors.push(String(e).slice(0, 300)));
  page.on("console", (m) => { const t = m.text(); if (/Content Security Policy|Refused to/i.test(t)) r.refused.push(t.slice(0, 400)); else if (m.type() === "error" && !/404|Failed to load resource/.test(t)) r.errors.push(t.slice(0, 300)); });
  page.on("requestfailed", (q) => { if (/elevenlabs/.test(q.url())) r.refused.push("request failed: " + q.url().slice(0, 120) + " " + (q.failure() ? q.failure().errorText : "")); });
  try {
    await page.goto(base + "omar.html?lang=" + lang, { waitUntil: "load" });
    await page.waitForFunction(() => window.DW && window.DW.live && window.DW.omarState, null, { timeout: 20000 });
    const can = await page.evaluate(() => ({ allowed: window.DW.live.allowed(), voice: window.DW.live.canVoice(), chat: window.DW.live.canChat() }));
    step("the page offers the live conversation", can.allowed && can.voice && can.chat, Date.now() - t0, JSON.stringify(can));
    if (!can.allowed) throw new Error("The live conversation is switched off in assets/js/config.js (live.on).");
    await page.evaluate(() => window.DW.live.setConsent(true));

    /* 1. a typed question, answered in writing */
    let t = Date.now();
    await page.fill("#o-q", ASK[lang].written); await page.click("#o-form button[type=submit]");
    await page.waitForFunction(() => { const s = window.DW.omarState().talk, m = s[s.length - 1] || {}; return (m.ai && !m.ai.busy) || !!m.a && s.length > 2; }, null, { timeout: 60000 }).catch(() => {});
    let s = await page.evaluate(state);
    step("written reply", s.last.k === "written" && !s.last.busy && s.last.text.length > 20, Date.now() - t, s.last.k === "written" ? s.last.text : "no live reply: " + JSON.stringify(s.last) + ". " + s.status);
    r.written = s.last;

    /* 2. a spoken conversation */
    t = Date.now();
    await page.click("#o-talk");
    await page.waitForFunction(() => { const c = window.DW.omarState().call; return c.on || (!c.starting && !c.on && document.querySelector("#o-status").textContent.length > 0 && !/Connecting|الاتصال بالدكتور/.test(document.querySelector("#o-status").textContent)); }, null, { timeout: 60000 }).catch(() => {});
    s = await page.evaluate(state);
    step("the call connects", s.call, Date.now() - t, s.call ? "route: " + s.route : s.status);
    if (s.call) {
      const before = s.voiced; t = Date.now();
      await page.waitForFunction((n) => window.DW.omarState().talk.filter((m) => m.ai && m.ai.voice).length > n, before, { timeout: 45000 }).catch(() => {});
      s = await page.evaluate(state);
      step("his greeting, with subtitles", s.voiced > before && s.cap.length > 5, Date.now() - t, s.cap);
      r.greeting = s.cap;
      /* the mouth of the drawn face while he speaks */
      const mouths = new Set();
      for (let i = 0; i < 25; i++) { mouths.add(await page.evaluate(() => document.querySelector("#ofig-p").getAttribute("data-m"))); await page.waitForTimeout(100); }
      step("the face moves with his voice", [...mouths].filter((m) => m !== null).length >= 2, 2500, "mouth shapes seen: " + [...mouths].join(","));
      await page.waitForTimeout(4000);
      const had = (await page.evaluate(state)).voiced; t = Date.now();
      await page.fill("#o-q", ASK[lang].spoken); await page.click("#o-form button[type=submit]");
      await page.waitForFunction((n) => window.DW.omarState().talk.filter((m) => m.ai && m.ai.voice).length > n, had, { timeout: 60000 }).catch(() => {});
      s = await page.evaluate(state);
      step("spoken reply to a question", s.voiced > had, Date.now() - t, s.voiced > had ? s.last.text : s.status);
      r.spoken = s.last;
      await page.screenshot({ path: path.join(outDir, `call-${mode}-${lang}.png`) });
      await page.waitForTimeout(1500);
      if ((await page.evaluate(state)).call) { await page.click("#o-talk"); await page.waitForTimeout(800); }
      s = await page.evaluate(state);
      step("hanging up leaves the conversation open", !s.call && !s.ended, 0, s.status);
    }
  } catch (e) { r.errors.push(String(e && e.message || e).slice(0, 300)); step("the check itself", false, Date.now() - t0, String(e && e.message || e).slice(0, 200)); }
  if (r.refused.length) step("nothing refused by the browser", false, 0, r.refused.slice(0, 3).join(" ; "));
  await context.close();
  r.ok = r.steps.every((x) => x.ok);
  return r;
}

const mic = silence();
const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + mic, "--autoplay-policy=no-user-gesture-required"] });
const runs = [];
if (opt.url) { const base = opt.url.replace(/\/?$/, "/"); for (const l of langs) runs.push(await one(browser, base, l, "published")); }
else {
  const srv = await serve(opt.csp ? header() : "");
  for (const l of langs) runs.push(await one(browser, srv.url, l, opt.csp ? "with the security header" : "plain"));
  srv.close();
}
await browser.close();

const esc = (t) => String(t == null ? "" : t).replace(/\s+/g, " ").slice(0, 400);
let md = `### The live conversation with Dr Omar\n\n${opt.url ? "Address: " + opt.url : "This copy of the site" + (opt.csp ? ", sent with the security header from deploy/nginx.conf" : "")}\n`;
for (const r of runs) { md += `\n**${r.lang === "ar" ? "Arabic" : "English"}: ${r.ok ? "every step passed" : "a step failed"}**\n\n`; for (const s of r.steps) md += `- ${s.ok ? "Passed" : "FAILED"}: ${s.name} (${(s.ms / 1000).toFixed(1)} s). ${esc(s.note)}\n`; }
const errors = runs.flatMap((r) => r.errors.map((e) => r.lang + ": " + e));
if (errors.length) md += `\nErrors on the page:\n\n${errors.map((e) => "- " + esc(e)).join("\n")}\n`;
fs.writeFileSync(path.join(outDir, "report.md"), md); fs.writeFileSync(path.join(outDir, "report.json"), JSON.stringify(runs, null, 1));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
/* one line per step for GitHub's list of notes, which can be read without opening the log */
if (process.env.GITHUB_ACTIONS) for (const r of runs) for (const s of r.steps) console.log(`::${s.ok ? "notice" : "error"} title=${r.mode} ${r.lang} ${s.name}::${esc(s.note).replace(/%/g, "%25").replace(/\r|\n/g, " ")} (${(s.ms / 1000).toFixed(1)} s)`);
console.log("\n" + md + "\nReport saved in " + outDir);
process.exit(runs.every((r) => r.ok) ? 0 : 1);
