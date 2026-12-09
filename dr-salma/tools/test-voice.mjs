// Checks the recording tool (tools/record-voice.mjs) without any real speech service.
// What it does: starts a small stand-in speech service on this computer, points the tool at it through the two
//   settings VOICE_PROFILE and VOICE_API_KEY, and works in a temporary voice folder, so the project's own
//   recordings are never touched. It checks the dry run, the need for --yes, recording, the character limit,
//   stopping and running again, a busy service, a refused key, --only, --lang, --adopt and --prune, and that the
//   fingerprints in the list are the ones the app computes.
// What it costs: nothing. No other address is contacted.
// Use: npm run test:voice

import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, writeFile, readdir, rm, stat } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const tool = path.join(here, "record-voice.mjs");
const { fingerprint } = await import(pathToFileURL(path.join(root, "public/assets/js/core/engine-device.js")).href);
const { kb } = await import(pathToFileURL(path.join(root, "public/assets/data/kb.js")).href);

let passed = 0;
let failed = 0;
const check = (name, ok, detail = "") => {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? "  -> " + detail : ""}`);
  }
};

/* ------------------------------------------ the stand-in speech service ------------------------------------------ */

const KEY = "test-key-not-a-secret";
const mock = { calls: [], chars: 0, busyNext: 0, failAll: false };
// A sound file in miniature: a tag header and filler, long enough to count as audio.
const sound = (text) => Buffer.concat([Buffer.from("ID3\u0004\u0000\u0000\u0000\u0000\u0000\u0000"), Buffer.alloc(96, 0x55), Buffer.from(String(text.length))]);

const service = createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const voice = decodeURIComponent(req.url.split("/").pop());
    let body = {};
    try {
      body = JSON.parse(raw);
    } catch {
      /* answered below */
    }
    if (req.headers["x-test-key"] !== KEY) {
      res.writeHead(401).end("no key");
      return;
    }
    if (mock.failAll) {
      res.writeHead(500).end("down");
      return;
    }
    if (mock.busyNext > 0) {
      mock.busyNext--;
      res.writeHead(429).end("busy");
      return;
    }
    if (typeof body.text !== "string" || !body.text) {
      res.writeHead(400).end("no text");
      return;
    }
    mock.calls.push({ voice, lang: body.language, text: body.text });
    mock.chars += body.text.length;
    res.writeHead(200, { "Content-Type": "audio/mpeg" }).end(sound(body.text));
  });
});
await new Promise((done) => service.listen(0, "127.0.0.1", done));
const address = `http://127.0.0.1:${service.address().port}`;
const profile = JSON.stringify({
  url: address + "/speak/{voice}",
  method: "POST",
  headers: { "x-test-key": "{key}", "Content-Type": "application/json" },
  body: { text: "{text}", language: "{lang}" },
  voices: { ar: "voice-ar", en: "voice-en" },
  accept: "audio/mpeg"
});

/* --------------------------------------------------- helpers --------------------------------------------------- */

const work = await mkdtemp(path.join(os.tmpdir(), "voice-check-"));
const out = path.join(work, "voice");
const listFile = path.join(out, "clips.json");

function run(args, env = {}) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [tool, "--out", out, "--pace", "0", "--retry-wait", "5", ...args], {
      cwd: root,
      env: { ...process.env, VOICE_PROFILE: profile, VOICE_API_KEY: KEY, GITHUB_OUTPUT: "", ...env }
    });
    let text = "";
    child.stdout.on("data", (c) => (text += c));
    child.stderr.on("data", (c) => (text += c));
    child.on("close", (code) => done({ code, text }));
  });
}
const list = async () => JSON.parse(await readFile(listFile, "utf8").catch(() => "{}"));
const count = (table) => ["ar", "en"].reduce((n, l) => n + Object.keys(table[l] || {}).length, 0);
const row = (text, lang) => {
  const m = new RegExp(`^${lang}\\s+(\\d+)\\s+(\\d+)\\s+([\\d,]+)`, "m").exec(text);
  return m ? { todo: +m[1], present: +m[2], chars: +m[3].replace(/,/g, "") } : null;
};
const reset = () => {
  mock.calls.length = 0;
  mock.chars = 0;
  mock.busyNext = 0;
  mock.failAll = false;
};
const cardChars = (lang) => kb.cards.reduce((n, c) => n + c[lang].length, 0);

try {
  /* ---- 1. the dry run ---- */
  let r = await run(["--dry"]);
  const dryAr = row(r.text, "ar");
  const dryEn = row(r.text, "en");
  check("dry run ends well", r.code === 0, r.text);
  check("dry run prints a row for each language", Boolean(dryAr && dryEn), r.text);
  check("dry run covers the 60 cards and the fixed lines in Arabic", dryAr && dryAr.todo >= 62 && dryAr.present === 0);
  check("dry run covers the 60 cards and the fixed lines in English", dryEn && dryEn.todo >= 62 && dryEn.present === 0);
  check("dry run counts at least the cards' characters (ar)", dryAr && dryAr.chars >= cardChars("ar"));
  check("dry run counts at least the cards' characters (en)", dryEn && dryEn.chars >= cardChars("en"));
  check("dry run calls no service", mock.calls.length === 0);
  check("dry run writes no list", count(await list()) === 0);
  check("dry run says so", /nothing was recorded/i.test(r.text));
  check("health topics are left out unless asked for", !/preg-|gyn-|med-|dis-|child-/.test((await run(["--dry", "--only", "R01"])).text));

  r = await run(["--dry"], { VOICE_PROFILE: "", VOICE_API_KEY: "" });
  check("dry run needs no settings", r.code === 0 && Boolean(row(r.text, "ar")), r.text);

  r = await run(["--dry", "--include-health"]);
  const healthReviewed = row(r.text, "ar");
  r = await run(["--dry", "--include-health", "--include-pending"]);
  const healthAll = row(r.text, "ar");
  check("--include-health adds only reviewed topics", healthReviewed && healthAll && healthReviewed.todo <= healthAll.todo && healthReviewed.todo >= dryAr.todo);
  r = await run(["--dry", "--lang", "en"]);
  check("--lang en shows English only", Boolean(row(r.text, "en")) && !row(r.text, "ar"), r.text);

  /* ---- 2. nothing is recorded without --yes ---- */
  r = await run([]);
  check("without --yes nothing is recorded", r.code === 0 && mock.calls.length === 0 && /--yes/.test(r.text), r.text);

  /* ---- 3. wrong options are refused in plain words ---- */
  r = await run(["--only", "ZZ99", "--dry"]);
  check("an unknown id is refused", r.code === 1 && /ZZ99/.test(r.text), r.text);
  r = await run(["--lang", "fr", "--dry"]);
  check("an unknown language is refused", r.code === 1, r.text);
  r = await run(["--nonsense"]);
  check("an unknown option is refused", r.code === 1, r.text);
  r = await run(["--yes", "--only", "R01"], { VOICE_PROFILE: "" });
  check("recording without the profile stops with advice", r.code === 1 && /VOICE_PROFILE/.test(r.text) && mock.calls.length === 0, r.text);

  /* ---- 4. --only and --lang ---- */
  reset();
  r = await run(["--yes", "--only", "R01,A03", "--lang", "ar"]);
  let table = await list();
  check("--only with --lang records exactly those", r.code === 0 && mock.calls.length === 2 && count(table) === 2, r.text);
  check("the Arabic voice was asked for", mock.calls.every((c) => c.voice === "voice-ar" && c.lang === "ar"));
  const r01 = kb.cards.find((c) => c.id === "R01");
  check("the exact text was sent", mock.calls.some((c) => c.text === r01.ar));
  check("the list holds the app's fingerprint", table.ar?.R01?.h === fingerprint(r01.ar), JSON.stringify(table.ar?.R01));
  check("the list names the file from the app's folder", table.ar?.R01?.src === "assets/voice/ar/R01.mp3");
  check("the sound file exists", (await stat(path.join(out, "ar", "R01.mp3"))).size > 64);
  check("the characters used are printed", new RegExp(`Characters used in this run: ${r01.ar.length + kb.cards.find((c) => c.id === "A03").ar.length}\\b`).test(r.text.replace(/,/g, "")), r.text);

  /* ---- 5. the character limit, then running again ---- */
  reset();
  r = await run(["--yes", "--lang", "ar", "--limit-chars", "2000"]);
  const afterLimit = count(await list());
  check("the limit stops the run before it is exceeded", r.code === 0 && mock.chars <= 2000 && mock.chars > 0 && /limit/i.test(r.text), `sent ${mock.chars}`);
  check("what was recorded before the limit is saved", afterLimit === 2 + mock.calls.length);
  const firstPart = mock.calls.length;
  reset();
  r = await run(["--yes", "--lang", "ar"]);
  table = await list();
  check("the second run records only the rest", r.code === 0 && mock.calls.length === dryAr.todo - 2 - firstPart, `${mock.calls.length} calls`);
  check("Arabic is complete after the second run", Object.keys(table.ar || {}).length === dryAr.todo);
  check("no line was paid for twice", mock.calls.every((c) => c.text !== r01.ar));
  reset();
  r = await run(["--yes", "--lang", "ar"]);
  check("a third run calls nothing and uses 0 characters", r.code === 0 && mock.calls.length === 0 && /Characters used: 0/.test(r.text), r.text);
  r = await run(["--dry"]);
  check("the dry run now shows Arabic as present", row(r.text, "ar")?.present === dryAr.todo && row(r.text, "ar")?.todo === 0, r.text);

  /* ---- 6. a busy service is asked again; a service that is down stops the run ---- */
  reset();
  mock.busyNext = 2;
  r = await run(["--yes", "--lang", "en", "--only", "R02"]);
  check("a busy service is asked again", r.code === 0 && mock.calls.length === 1 && Boolean((await list()).en?.R02), r.text);
  reset();
  mock.failAll = true;
  const before = count(await list());
  r = await run(["--yes", "--lang", "en"]);
  check("five failures in a row stop the run with an error", r.code === 1 && /Five requests in a row/.test(r.text), r.text.slice(-400));
  check("a failed run leaves the list as it was", count(await list()) === before);
  reset();
  r = await run(["--yes", "--lang", "en", "--only", "R03"], { VOICE_API_KEY: "wrong" });
  check("a refused key fails without asking again and again", r.code === 1 && mock.calls.length === 0 && /401/.test(r.text), r.text);

  /* ---- 7. a changed text is recorded again; --force ---- */
  table = await list();
  table.ar.R05.h = "00000000";
  await writeFile(listFile, JSON.stringify(table));
  reset();
  r = await run(["--yes", "--lang", "ar"]);
  check("a recording whose text changed is made again, alone", mock.calls.length === 1 && mock.calls[0].text === kb.cards.find((c) => c.id === "R05").ar, `${mock.calls.length} calls`);
  check("its fingerprint is current again", (await list()).ar.R05.h === fingerprint(kb.cards.find((c) => c.id === "R05").ar));
  reset();
  r = await run(["--yes", "--lang", "ar", "--only", "R01", "--force"]);
  check("--force records again", mock.calls.length === 1);

  /* ---- 8. --adopt ---- */
  const a01 = kb.cards.find((c) => c.id === "A01");
  const a02 = kb.cards.find((c) => c.id === "A02");
  const a04 = kb.cards.find((c) => c.id === "A04");
  const a05 = kb.cards.find((c) => c.id === "A05");
  const inbox = path.join(work, "inbox");
  await mkdir(path.join(inbox, "en"), { recursive: true });
  await writeFile(path.join(inbox, "A01.en.mp3"), sound("one"));
  await writeFile(path.join(inbox, "A02-en.mp3"), sound("two"));
  await writeFile(path.join(inbox, "en", "A04.mp3"), sound("four"));
  await writeFile(path.join(inbox, fingerprint(a05.en) + ".mp3"), sound("five"));
  await writeFile(path.join(inbox, "holiday.mp3"), sound("other"));
  await writeFile(path.join(inbox, "notes.txt"), "not a sound");
  reset();
  r = await run(["--adopt", inbox, "--dry"]);
  check("--adopt --dry changes nothing", r.code === 0 && !(await list()).en?.A01, r.text);
  r = await run(["--adopt", inbox]);
  table = await list();
  check("--adopt calls no service", r.code === 0 && mock.calls.length === 0, r.text);
  check("--adopt takes a file named id.language", table.en?.A01?.h === fingerprint(a01.en) && table.en.A01.src === "assets/voice/en/A01.mp3");
  check("--adopt takes a file named id-language", table.en?.A02?.h === fingerprint(a02.en));
  check("--adopt takes a file in a language folder", table.en?.A04?.h === fingerprint(a04.en));
  check("--adopt takes a file named by fingerprint", table.en?.A05?.h === fingerprint(a05.en));
  check("--adopt copies the sound", (await readFile(path.join(out, "en", "A01.mp3"))).equals(sound("one")));
  check("--adopt reports a file it cannot place", /not matched\s+holiday\.mp3/.test(r.text) && /Not matched: 1/.test(r.text), r.text);
  reset();
  r = await run(["--yes", "--lang", "en", "--only", "A01,A02,A04,A05"]);
  check("adopted recordings are not recorded again", mock.calls.length === 0, r.text);

  /* ---- 9. --prune ---- */
  table = await list();
  const good = count(table);
  table.ar.ZZ99 = { src: "assets/voice/ar/ZZ99.mp3", h: "12345678" };
  table.en.A02.h = "0badf00d";
  await writeFile(path.join(out, "ar", "ZZ99.mp3"), sound("gone"));
  await writeFile(path.join(out, "ar", "stray.mp3"), sound("stray"));
  await writeFile(listFile, JSON.stringify(table, null, 2));
  r = await run(["--prune", "--dry"]);
  check("--prune --dry removes nothing", r.code === 0 && Boolean((await list()).ar.ZZ99) && (await readdir(path.join(out, "ar"))).includes("stray.mp3"), r.text);
  r = await run(["--prune"]);
  table = await list();
  const arFiles = await readdir(path.join(out, "ar"));
  const enFiles = await readdir(path.join(out, "en"));
  check("--prune drops a line that no longer exists", r.code === 0 && !table.ar.ZZ99 && !arFiles.includes("ZZ99.mp3"), r.text);
  check("--prune drops a recording whose text changed", !table.en.A02 && !enFiles.includes("A02.mp3"));
  check("--prune drops a sound file the list does not name", !arFiles.includes("stray.mp3"));
  check("--prune keeps every current recording", count(table) === good - 1 && arFiles.length === Object.keys(table.ar).length && enFiles.length === Object.keys(table.en).length, `${count(table)} of ${good}`);
  check("--prune calls no service", mock.calls.length === 0);

  /* ---- 10. the list stays well formed and no temporary file is left ---- */
  const raw = await readFile(listFile, "utf8");
  check("the list is valid JSON with sorted ids", JSON.stringify(Object.keys(JSON.parse(raw).ar)) === JSON.stringify(Object.keys(JSON.parse(raw).ar).sort()));
  check("every entry has a file and an 8-digit fingerprint", Object.entries(table).every(([l, e]) => Object.entries(e).every(([id, v]) => /^[0-9a-f]{8}$/.test(v.h) && v.src === `assets/voice/${l}/${id}.mp3`)));
  check("no temporary file is left behind", ![...arFiles, ...enFiles, ...(await readdir(out))].some((n) => n.endsWith(".tmp")));

  /* ---- 11. the project's own list is readable and was not touched ---- */
  const own = JSON.parse(await readFile(path.join(root, "public/assets/voice/clips.json"), "utf8"));
  check("the project's clips.json is a JSON object", own && typeof own === "object" && !Array.isArray(own));
  let stale = 0;
  let missing = 0;
  for (const lang of ["ar", "en"]) {
    for (const [id, entry] of Object.entries(own[lang] || {})) {
      const card = kb.cards.find((c) => c.id === id);
      if (card && entry.h !== fingerprint(card[lang])) stale++;
      const file = path.join(root, "public", String(entry.src));
      if (!(await stat(file).then((s) => s.isFile(), () => false))) missing++;
    }
  }
  check("every listed recording of the project has its file", missing === 0, `${missing} missing`);
  if (stale) console.log(`note  ${stale} recordings of the project are out of date with the text; the app shows captions for them until they are recorded again.`);
} finally {
  await new Promise((done) => service.close(done));
  await rm(work, { recursive: true, force: true });
}

console.log(`Voice tool: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
