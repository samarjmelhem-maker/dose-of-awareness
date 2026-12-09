// Records Dr Salma's spoken lines once, so that her natural voice costs nothing afterwards.
//
// What it does: sends each line to the speech service the owner has chosen, saves the sound as an MP3 file in
//   public/assets/voice/<language>/ and lists it in public/assets/voice/clips.json with the fingerprint of the
//   exact text. The app plays a recording only while that fingerprint still matches the text on the screen.
// What it costs: the speech service charges by the character, once. A line that already has a current recording
//   is skipped, so a second run pays only for what changed. --dry prints the character count and records nothing.
// What it needs: two settings from the environment and nothing else.
//   VOICE_PROFILE   one line of JSON that describes the request (the same text the optional server uses; the
//                   settings list .env.example explains every field)
//   VOICE_API_KEY   the secret key of the account at the speech service
//
// Use, from the project folder:
//   npm run voice -- --dry                     what would be recorded, per language, and how many characters
//   npm run voice -- --yes                     record everything in the usual scope that has no current recording
//   npm run voice -- --yes --lang ar           one language only (ar or en)
//   npm run voice -- --yes --only R01,A03      only these ids
//   npm run voice -- --yes --limit-chars 5000  stop before more than 5000 characters are used in this run
//   npm run voice -- --adopt some/folder       take in sound files recorded elsewhere (no service is called)
//   npm run voice -- --prune                   remove recordings whose text no longer exists
//
// The usual scope: her greeting and her fixed lines, and the 60 answer cards, in both languages.
//   --include-health    also the "in simple words" summary of each health topic whose review status is "reviewed"
//                       (review.health is "reviewed" in the settings file, or the topic's own file says so)
//   --include-pending   also the health topics that still await review (only together with --include-health)
// Other options: --force (record again even when a current recording exists), --pace <ms> (pause between
//   requests, 400 as shipped), --retry-wait <ms> (first pause after a failed request, 2000 as shipped),
//   --out <folder> (another voice folder, used by the checks).
//
// Names taken in by --adopt, where R01 is the id and ar the language:
//   R01.ar.mp3   R01-ar.mp3   R01_ar.mp3   ar-R01.mp3   ar/R01.mp3   or the fingerprint itself: 5b1c0f3a.mp3
//
// Safe to stop and run again: every file is written under a temporary name and then renamed, and the list is
// saved after each recording.

import { mkdir, readFile, writeFile, rename, readdir, stat, unlink, copyFile } from "node:fs/promises";
import { appendFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const LANGS = ["ar", "en"];
const SRC_PREFIX = "assets/voice/";
const SOUND = /\.(mp3|m4a|ogg|wav)$/i;

/* ------------------------------------------------- options ------------------------------------------------- */

const FLAGS = new Set(["dry", "yes", "prune", "force", "help", "include-health", "include-pending"]);
const VALUES = new Set(["lang", "only", "limit-chars", "adopt", "out", "pace", "retry-wait"]);

function readOptions(words) {
  const o = {};
  for (let i = 0; i < words.length; i++) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(words[i]);
    if (!m) throw new Error(`"${words[i]}" is not an option. Options start with two dashes, for example --dry`);
    const name = m[1];
    if (FLAGS.has(name)) o[name] = m[2] === undefined ? true : !/^(false|no|0|off)$/i.test(m[2]);
    else if (VALUES.has(name)) {
      const value = m[2] !== undefined ? m[2] : words[++i];
      if (value === undefined || /^--/.test(value)) throw new Error(`--${name} needs a value after it.`);
      o[name] = value;
    } else throw new Error(`--${name} is not an option of this tool. Run it with --help to see the list.`);
  }
  return o;
}

const number = (value, name, fallback) => {
  if (value === undefined) return fallback;
  const n = Number(String(value).replace(/[,_\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) throw new Error(`--${name} needs a number, for example --${name} 5000`);
  return Math.floor(n);
};

const group3 = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const load = (file) => import(pathToFileURL(path.join(root, file)).href);

/* --------------------------------------------- what can be recorded --------------------------------------------- */

// Every line that may have a recording: { id, lang, text, kind: "line" | "card" | "topic", pending }.
// The ids of the fixed lines start with "line-"; a card keeps its own id; a health topic keeps its own id and
// stands for its "in simple words" summary.
async function catalogue() {
  const [{ kb }, { health }, persona, { config }] = await Promise.all([
    load("public/assets/data/kb.js"),
    load("public/assets/data/health.js").catch(() => ({ health: { topics: [] } })),
    load("public/assets/js/core/persona.js"),
    load("public/assets/js/config.js").catch(() => ({ config: {} }))
  ]);
  const items = [];
  const seen = new Set();
  const add = (id, lang, text, kind, pending = false) => {
    const value = typeof text === "string" ? text : "";
    if (!value.trim() || seen.has(lang + "/" + id)) return;
    seen.add(lang + "/" + id);
    items.push({ id, lang, text: value, kind, pending });
  };
  const review = config?.review?.vaccines === "reviewed" ? "reviewed" : "pending";
  // A health topic counts as reviewed when the settings file says the whole library is, or the topic itself does.
  const healthReviewed = config?.review?.health === "reviewed";
  for (const lang of LANGS) {
    add("line-greeting", lang, persona.greeting(lang, "", review), "line");
    const toMother = persona.greeting(lang, "pregnant", review);
    if (toMother !== persona.greeting(lang, "", review)) add("line-greeting-pregnant", lang, toMother, "line");
    for (const [close, closeName] of [[true, "close"], [false, "bare"]]) {
      for (const [country, countryName] of [["JO", "jo"], ["", "unknown"], ["OTHER", "other"]]) {
        add(`line-bridge-${closeName}-${countryName}`, lang, persona.bridge(lang, country, close).text, "line");
      }
    }
    add("line-closing", lang, persona.closing(lang), "line");
    for (const card of kb.cards || []) add(card.id, lang, card[lang], "card");
    for (const topic of health.topics || []) {
      add(topic.id, lang, topic.summary?.[lang], "topic", !healthReviewed && !["reviewed", "approved"].includes(topic.review?.status));
    }
  }
  return items;
}

function inScope(item, o) {
  if (item.kind === "topic") {
    if (!o["include-health"]) return false;
    if (item.pending && !o["include-pending"]) return false;
  }
  return true;
}

/* ------------------------------------------------- the list ------------------------------------------------- */

async function readList(file) {
  let table = {};
  try {
    table = JSON.parse(await readFile(file, "utf8"));
  } catch (err) {
    if (err.code !== "ENOENT") throw new Error("clips.json could not be read as JSON. Repair or empty it ({}), then run again.");
  }
  if (!table || typeof table !== "object" || Array.isArray(table)) table = {};
  return table;
}

async function writeAtomic(file, data) {
  const tmp = file + "." + process.pid + ".tmp";
  try {
    await writeFile(tmp, data);
    await rename(tmp, file);
  } catch (err) {
    await unlink(tmp).catch(() => {});
    throw err;
  }
}

async function saveList(file, table) {
  const out = {};
  for (const lang of LANGS) {
    const entries = table[lang] && typeof table[lang] === "object" ? table[lang] : {};
    const ids = Object.keys(entries).sort();
    if (!ids.length) continue;
    out[lang] = {};
    for (const id of ids) out[lang][id] = entries[id];
  }
  await writeAtomic(file, JSON.stringify(out, null, 2) + "\n");
}

// Where a listed recording is on disk: "assets/voice/…" is inside the voice folder, a bare name too.
function fileOf(out, src) {
  const rel = String(src || "").startsWith(SRC_PREFIX) ? String(src).slice(SRC_PREFIX.length) : String(src || "");
  const file = path.resolve(out, rel);
  return file.startsWith(path.resolve(out) + path.sep) ? file : null;
}

const isFile = (file) => (file ? stat(file).then((s) => s.isFile() && s.size > 0, () => false) : Promise.resolve(false));

async function isCurrent(out, table, item, fp) {
  const entry = table[item.lang]?.[item.id];
  if (!entry || typeof entry !== "object" || String(entry.h).toLowerCase() !== fp) return false;
  return isFile(fileOf(out, entry.src));
}

/* --------------------------------------------------- main --------------------------------------------------- */

async function main() {
  const o = readOptions(process.argv.slice(2));
  if (o.help) {
    const head = (await readFile(fileURLToPath(import.meta.url), "utf8")).split("\n");
    const end = head.findIndex((line) => !line.startsWith("//"));
    console.log(head.slice(0, end).map((line) => line.replace(/^\/\/ ?/, "")).join("\n"));
    return 0;
  }
  const { fingerprint } = await load("public/assets/js/core/engine-device.js");
  const out = o.out ? path.resolve(o.out) : path.join(root, "public", "assets", "voice");
  const listFile = path.join(out, "clips.json");
  const langs = o.lang ? String(o.lang).split(",").map((l) => l.trim().toLowerCase()).filter(Boolean) : LANGS;
  for (const l of langs) if (!LANGS.includes(l)) throw new Error(`--lang takes ar or en, not "${l}".`);
  const only = o.only ? new Set(String(o.only).split(",").map((s) => s.trim()).filter(Boolean)) : null;
  const limit = number(o["limit-chars"], "limit-chars", Infinity);
  const pace = number(o.pace, "pace", 400);
  const retryWait = number(o["retry-wait"], "retry-wait", 2000);

  const all = await catalogue();
  if (only) {
    const known = new Set(all.map((i) => i.id));
    const unknown = [...only].filter((id) => !known.has(id));
    if (unknown.length) throw new Error(`No line has the id ${unknown.join(", ")}. Card ids look like R01 or A30; fixed lines start with "line-".`);
  }
  // Ids named with --only are taken as asked, except that a topic awaiting review still needs --include-pending.
  const chosen = all.filter(
    (i) => langs.includes(i.lang) && (only ? only.has(i.id) && (i.kind !== "topic" || !i.pending || o["include-pending"]) : inScope(i, o))
  );
  if (only) {
    const held = all.filter((i) => langs.includes(i.lang) && only.has(i.id) && !chosen.includes(i));
    const ids = [...new Set(held.map((i) => i.id))];
    if (ids.length) console.log(`Left out because the topic still awaits review: ${ids.join(", ")}. Add --include-pending to record it all the same.`);
  }
  await mkdir(out, { recursive: true });
  const table = await readList(listFile);

  /* ---- remove recordings whose text no longer exists ---- */
  if (o.prune) {
    const current = new Map(all.map((i) => [i.lang + "/" + i.id, fingerprint(i.text)]));
    let gone = 0;
    const kept = new Set();
    for (const lang of LANGS) {
      for (const [id, entry] of Object.entries(table[lang] && typeof table[lang] === "object" ? table[lang] : {})) {
        const file = fileOf(out, entry?.src);
        if (current.get(lang + "/" + id) === String(entry?.h).toLowerCase() && (await isFile(file))) {
          kept.add(file);
          continue;
        }
        delete table[lang][id];
        gone++;
        console.log(`removed  ${lang}/${id}  (${current.has(lang + "/" + id) ? "the text has changed" : "no such line any more"})`);
      }
    }
    // sound files that the list no longer names
    let files = 0;
    for (const lang of LANGS) {
      const dir = path.join(out, lang);
      for (const name of await readdir(dir).catch(() => [])) {
        const file = path.join(dir, name);
        if ((SOUND.test(name) || name.endsWith(".tmp")) && !kept.has(file)) {
          if (!o.dry) await unlink(file).catch(() => {});
          files++;
        }
      }
    }
    if (o.dry) console.log(`Dry run: ${gone} entries and ${files} sound files would be removed. Nothing was changed.`);
    else {
      await saveList(listFile, table);
      console.log(`Removed ${gone} entries and ${files} sound files. ${kept.size} current recordings stay.`);
    }
    report({ added: 0, chars: 0, removed: gone });
    return 0;
  }

  /* ---- take in recordings made elsewhere ---- */
  if (o.adopt) {
    const from = path.resolve(o.adopt);
    const found = [];
    const walk = async (dir, depth) => {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory() && depth < 1) await walk(file, depth + 1);
        else if (entry.isFile() && SOUND.test(entry.name)) found.push(file);
      }
    };
    await walk(from, 0).catch(() => {
      throw new Error(`The folder given to --adopt could not be read: ${o.adopt}`);
    });
    const byKey = new Map(chosen.map((i) => [i.lang + "/" + i.id.toLowerCase(), i]));
    const byPrint = new Map();
    for (const i of chosen) {
      const fp = fingerprint(i.text);
      byPrint.set(fp, [...(byPrint.get(fp) || []), i]);
    }
    let taken = 0;
    const unmatched = [];
    for (const file of found.sort()) {
      const ext = path.extname(file).toLowerCase();
      const stem = path.basename(file, path.extname(file));
      const parent = path.basename(path.dirname(file)).toLowerCase();
      let targets = [];
      let m;
      if (/^[0-9a-f]{8}$/i.test(stem) && byPrint.has(stem.toLowerCase())) targets = byPrint.get(stem.toLowerCase());
      else if ((m = /^(.+)[._-](ar|en)$/i.exec(stem)) && byKey.has(m[2].toLowerCase() + "/" + m[1].toLowerCase())) targets = [byKey.get(m[2].toLowerCase() + "/" + m[1].toLowerCase())];
      else if ((m = /^(ar|en)[._-](.+)$/i.exec(stem)) && byKey.has(m[1].toLowerCase() + "/" + m[2].toLowerCase())) targets = [byKey.get(m[1].toLowerCase() + "/" + m[2].toLowerCase())];
      else if (LANGS.includes(parent) && byKey.has(parent + "/" + stem.toLowerCase())) targets = [byKey.get(parent + "/" + stem.toLowerCase())];
      if (!targets.length) {
        unmatched.push(path.relative(from, file));
        continue;
      }
      for (const item of targets) {
        const rel = `${item.lang}/${item.id}${ext}`;
        const dest = path.join(out, rel);
        if (o.dry) {
          console.log(`would take in  ${path.relative(from, file)}  as  ${rel}`);
        } else {
          await mkdir(path.dirname(dest), { recursive: true });
          const tmp = dest + "." + process.pid + ".tmp";
          await copyFile(file, tmp);
          await rename(tmp, dest);
          // an older recording of the same line under another file type is no longer needed
          const old = fileOf(out, table[item.lang]?.[item.id]?.src);
          if (old && old !== dest) await unlink(old).catch(() => {});
          table[item.lang] = table[item.lang] && typeof table[item.lang] === "object" ? table[item.lang] : {};
          table[item.lang][item.id] = { src: SRC_PREFIX + rel, h: fingerprint(item.text) };
          await saveList(listFile, table);
          console.log(`taken in  ${path.relative(from, file)}  as  ${rel}`);
        }
        taken++;
      }
    }
    for (const name of unmatched) console.log(`not matched  ${name}  (the name gives no known id and language, and is no current fingerprint)`);
    console.log(`${o.dry ? "Dry run: would take in" : "Taken in:"} ${taken} recordings. Not matched: ${unmatched.length}. No service was called.`);
    report({ added: o.dry ? 0 : taken, chars: 0, removed: 0 });
    return 0;
  }

  /* ---- the plan: what is missing, what is present ---- */
  const plan = [];
  const per = Object.fromEntries(langs.map((l) => [l, { todo: 0, present: 0, chars: 0 }]));
  for (const item of chosen) {
    const fp = fingerprint(item.text);
    if (!o.force && (await isCurrent(out, table, item, fp))) {
      per[item.lang].present++;
      continue;
    }
    per[item.lang].todo++;
    per[item.lang].chars += item.text.length;
    plan.push({ ...item, fp });
  }
  const totalChars = plan.reduce((n, i) => n + i.text.length, 0);
  console.log("Language   To record   Already present   Characters to be used");
  for (const l of langs) {
    console.log(`${l.padEnd(11)}${String(per[l].todo).padEnd(12)}${String(per[l].present).padEnd(18)}${group3(per[l].chars)}`);
  }
  console.log(`Total: ${plan.length} recordings to make, ${group3(totalChars)} characters.`);
  if (limit !== Infinity) console.log(`Limit for this run: ${group3(limit)} characters.`);

  if (o.dry || !o.yes) {
    console.log(o.dry ? "Dry run: nothing was recorded and no service was called." : "Nothing was recorded. Add --yes to record, or --dry to see this count only.");
    report({ added: 0, chars: 0, removed: 0 });
    return 0;
  }
  if (!plan.length) {
    console.log("Every line in this scope already has a current recording. Characters used: 0.");
    report({ added: 0, chars: 0, removed: 0 });
    return 0;
  }

  /* ---- record ---- */
  const { createVoice } = await load("server/lib/voice.js");
  const voice = createVoice({ env: process.env, dir: null });
  if (!voice.configured) {
    throw new Error("The setting VOICE_PROFILE is missing or is not valid JSON. Add it (and VOICE_API_KEY) as described in docs/guide-voice.md, then run again.");
  }
  let profile = {};
  try {
    profile = JSON.parse(process.env.VOICE_PROFILE);
  } catch {
    /* createVoice has already accepted it */
  }
  for (const l of langs) {
    if (per[l].todo && !String(profile.voices?.[l] || "").trim() && JSON.stringify(profile).includes("{voice}")) {
      throw new Error(`VOICE_PROFILE names no voice for "${l}". Add it under "voices", or record the other language with --lang.`);
    }
  }

  let used = 0;
  let made = 0;
  let failed = 0;
  let inARow = 0;
  let stoppedAtLimit = false;
  for (const item of plan) {
    if (used + item.text.length > limit) {
      stoppedAtLimit = true;
      break;
    }
    let bytes = null;
    let lastError = null;
    for (let attempt = 0; attempt < 4 && !bytes; attempt++) {
      if (attempt) await wait(retryWait * 2 ** (attempt - 1));
      try {
        bytes = (await voice.speak(item.text, item.lang)).bytes;
      } catch (err) {
        lastError = err;
        // a refused key or a malformed request will not get better by asking again
        if (!["busy", "timeout", "network", "empty"].includes(err.code) && !/^http_5/.test(err.code || "")) break;
      }
    }
    if (!bytes) {
      failed++;
      inARow++;
      console.log(`failed   ${item.lang}/${item.id}  (${lastError?.message || "no sound came back"})`);
      if (inARow >= 5) {
        console.log("Five requests in a row have failed, so the run stops here. What was recorded so far is saved.");
        break;
      }
      continue;
    }
    inARow = 0;
    const rel = `${item.lang}/${item.id}.mp3`;
    const dest = path.join(out, rel);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeAtomic(dest, bytes);
    const old = fileOf(out, table[item.lang]?.[item.id]?.src);
    if (old && old !== dest) await unlink(old).catch(() => {});
    table[item.lang] = table[item.lang] && typeof table[item.lang] === "object" ? table[item.lang] : {};
    table[item.lang][item.id] = { src: SRC_PREFIX + rel, h: item.fp };
    await saveList(listFile, table);
    used += item.text.length;
    made++;
    console.log(`recorded ${item.lang}/${item.id}  ${item.text.length} characters`);
    if (pace) await wait(pace);
  }
  const left = plan.length - made - failed;
  if (stoppedAtLimit) console.log(`Stopped before the limit of ${group3(limit)} characters. Run again to continue: finished recordings are skipped.`);
  console.log(`Recorded: ${made}. Failed: ${failed}. Still to record: ${left + failed}.`);
  console.log(`Characters used in this run: ${group3(used)}.`);
  report({ added: made, chars: used, removed: 0 });
  return failed && !made ? 1 : inARow >= 5 ? 1 : 0;
}

// For the repository workflow: the figures of the run as step outputs.
function report({ added, chars, removed }) {
  if (!process.env.GITHUB_OUTPUT) return;
  try {
    appendFileSync(process.env.GITHUB_OUTPUT, `added=${added}\nchars=${chars}\nremoved=${removed}\n`);
  } catch {
    /* the printed lines carry the same figures */
  }
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error("Stopped: " + (err && err.message ? err.message : err));
    process.exit(1);
  }
);
