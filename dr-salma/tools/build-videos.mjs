// Builds the list of videos the app shows.
//
// What it does: reads kb/authored/videos.json, checks every item (texts in both languages,
// a file that exists in public/ or an https link on an allowed site, known topics and cards),
// removes working notes and writes public/assets/data/videos.js.
// With no items it writes an empty list; the Videos screen then says so kindly.
//
// What it costs: nothing. It runs on this computer and calls no service.
//
// Use: node tools/build-videos.mjs            (part of `npm run kb`)
//      node tools/build-videos.mjs --check    (checks only, writes nothing)

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(ROOT, "kb", "authored", "videos.json");
const PUBLIC = join(ROOT, "public");
const OUT = join(PUBLIC, "assets", "data", "videos.js");
const TOPICS_DIR = join(ROOT, "kb", "authored", "health");
const CARDS = join(ROOT, "kb", "authored", "cards-index.json");

// Sites a video link may point to. A link anywhere else is refused, so that a typing
// mistake or a look-alike address never reaches visitors.
export const HOSTS = [
  "youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com",
  "instagram.com", "www.instagram.com",
  "facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch",
  "tiktok.com", "www.tiktok.com", "vm.tiktok.com",
  "x.com", "twitter.com",
  "vimeo.com", "player.vimeo.com",
];

// Sites whose player may be shown inside the page, after a tap and only when the app's
// setting allows it. Everything else opens on its own site.
export const EMBEDDABLE = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com", "vimeo.com", "player.vimeo.com"];

export const BY = ["campaign", "supervisor", "doctor"];
export const SHELVES = ["children", "pregnancy", "medicines", "gyn", "diseases", "vaccines", ""];
const LANGS = ["ar", "en", "both"];
const MAX_FILE_MB = 25;
const NOTE_KEYS = new Set(["notes", "note", "draft", "todo", "comment", "comments"]);

function withoutNotes(value) {
  if (Array.isArray(value)) return value.map(withoutNotes);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      if (NOTE_KEYS.has(key) || key.startsWith("_")) continue;
      out[key] = withoutNotes(v);
    }
    return out;
  }
  return value;
}

function words(text) {
  return String(text || "").trim().split(/\s+/).filter(Boolean).length;
}

function both(value, name, problems, { max = 0, optional = false } = {}) {
  const ar = value && typeof value.ar === "string" ? value.ar.trim() : "";
  const en = value && typeof value.en === "string" ? value.en.trim() : "";
  if (!ar && !en && optional) return;
  if (!ar) problems.push(`${name}: the Arabic text is missing`);
  if (!en) problems.push(`${name}: the English text is missing`);
  if (ar && !/[؀-ۿ]/.test(ar)) problems.push(`${name}: the Arabic text has no Arabic letters`);
  if (max && words(ar) > max) problems.push(`${name}: the Arabic text is longer than ${max} words`);
  if (max && words(en) > max) problems.push(`${name}: the English text is longer than ${max} words`);
  if (/[—]/.test(en)) problems.push(`${name}: the English text uses a long dash; use a comma or a colon`);
}

function insidePublic(file) {
  if (typeof file !== "string" || !file) return "";
  if (file.startsWith("/") || file.includes("..") || file.includes("\\") || /^[a-z]+:/i.test(file)) return "";
  return join(PUBLIC, file);
}

export function linkProblem(url, hosts = HOSTS) {
  let parsed;
  try { parsed = new URL(url); } catch { return "the link is not a full address"; }
  if (parsed.protocol !== "https:") return "the link must start with https://";
  if (parsed.username || parsed.password) return "the link must not carry a user name";
  if (!hosts.includes(parsed.hostname.toLowerCase())) return `links to ${parsed.hostname} are not on the list of allowed sites`;
  return "";
}

function known() {
  const topics = new Set();
  if (existsSync(TOPICS_DIR)) {
    for (const name of readdirSync(TOPICS_DIR)) {
      if (name.endsWith(".json") && !name.includes(".draft.")) topics.add(name.replace(/\.json$/, ""));
    }
  }
  const cards = new Set();
  if (existsSync(CARDS)) {
    try {
      const index = JSON.parse(readFileSync(CARDS, "utf8"));
      const held = index.cards || index;
      const list = Array.isArray(held) ? held : Object.keys(held);
      for (const entry of list) cards.add(typeof entry === "string" ? entry : entry.id);
    } catch { /* the card check is skipped when the index cannot be read */ }
  }
  return { topics, cards };
}

// Returns the problems of one item as plain sentences (an empty list means it passes).
export function checkVideo(item, { topics, cards } = known()) {
  const problems = [];
  const id = item && item.id;
  if (typeof id !== "string" || !/^v-[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) problems.push(`id: "${id}" must look like v-short-name (small letters, digits and hyphens)`);
  both(item.title, "title", problems, { max: 16 });
  both(item.summary, "summary", problems, { max: 45 });
  if (!BY.includes(item.by)) problems.push(`by: must be one of ${BY.join(", ")}`);
  if (!LANGS.includes(item.lang)) problems.push(`lang: must be one of ${LANGS.join(", ")}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(item.date || ""))) problems.push("date: write it as YYYY-MM-DD");
  if (!(typeof item.minutes === "number" && item.minutes > 0 && item.minutes < 240)) problems.push("minutes: the length in minutes, as a number");
  if (typeof item.reviewed !== "boolean") problems.push("reviewed: must be true or false");
  if (item.shelf !== undefined && !SHELVES.includes(item.shelf)) problems.push(`shelf: must be one of ${SHELVES.filter(Boolean).join(", ")}`);

  const speaker = item.speaker || {};
  if (item.by === "campaign") {
    both(speaker.name, "speaker.name", problems, { optional: true });
  } else {
    both(speaker.name, "speaker.name", problems, { max: 8 });
    both(speaker.role, "speaker.role", problems, { max: 14 });
  }

  const source = item.source || {};
  if (source.kind === "file") {
    const file = insidePublic(source.file);
    if (!file) problems.push("source.file: a path inside the app, for example assets/video/name.mp4");
    else if (!existsSync(file)) problems.push(`source.file: ${source.file} is not in public/`);
    else {
      if (!/\.(mp4|webm)$/i.test(source.file)) problems.push("source.file: use an .mp4 or .webm file");
      const mb = statSync(file).size / (1024 * 1024);
      if (mb > MAX_FILE_MB) problems.push(`source.file: ${mb.toFixed(1)} MB is over the ${MAX_FILE_MB} MB limit; publish it on a video channel and add its link instead`);
    }
    if (source.poster) {
      const poster = insidePublic(source.poster);
      if (!poster || !existsSync(poster)) problems.push(`source.poster: ${source.poster} is not in public/`);
    }
    if (source.captions) {
      const captions = insidePublic(source.captions);
      if (!captions || !existsSync(captions)) problems.push(`source.captions: ${source.captions} is not in public/`);
      else if (!/\.vtt$/i.test(source.captions)) problems.push("source.captions: use a .vtt file");
    }
  } else if (source.kind === "link") {
    const problem = linkProblem(source.url);
    if (problem) problems.push(`source.url: ${problem}`);
    if (source.poster) {
      const poster = insidePublic(source.poster);
      if (!poster || !existsSync(poster)) problems.push(`source.poster: ${source.poster} is not in public/ (pictures are kept with the app, never loaded from another site)`);
    }
  } else {
    problems.push('source.kind: must be "file" or "link"');
  }

  for (const topic of item.topics || []) {
    if (topics.size && !topics.has(topic)) problems.push(`topics: "${topic}" is not a topic of the library`);
  }
  for (const card of item.cards || []) {
    if (cards.size && !cards.has(card)) problems.push(`cards: "${card}" is not a reviewed answer`);
  }
  return problems;
}

export function buildVideos({ write = true, log = console.log } = {}) {
  const context = known();
  let data = { items: [] };
  if (existsSync(SOURCE)) data = JSON.parse(readFileSync(SOURCE, "utf8"));
  const items = Array.isArray(data.items) ? data.items : [];

  const failures = [];
  const seen = new Set();
  for (const item of items) {
    const problems = checkVideo(item, context);
    if (seen.has(item.id)) problems.push(`id: "${item.id}" is used twice`);
    seen.add(item.id);
    if (problems.length) failures.push({ id: item.id || "(no id)", problems });
  }
  if (failures.length) {
    for (const failure of failures) {
      log(`\n${failure.id}`);
      for (const problem of failure.problems) log(`  - ${problem}`);
    }
    log(`\n${failures.length} of ${items.length} videos need attention. Nothing was written.`);
    return { ok: false, failures, count: items.length };
  }

  const clean = items.map((item) => {
    const out = withoutNotes(item);
    out.shelf = out.shelf || "";
    out.topics = out.topics || [];
    out.cards = out.cards || [];
    return out;
  });
  const shown = clean.filter((item) => item.reviewed).length;
  const body = "// Generated by `npm run kb` from kb/authored/videos.json. Do not edit by hand.\n" +
    "export const videos = " + JSON.stringify({ items: clean, hosts: HOSTS, embeddable: EMBEDDABLE }, null, 1) + ";\n\nexport default videos;\n";
  if (write) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, body);
  }
  log(`${items.length} videos pass (${shown} reviewed and shown, ${items.length - shown} awaiting review).${write ? " Written: public/assets/data/videos.js" : ""}`);
  return { ok: true, failures: [], count: items.length, shown };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = buildVideos({ write: !process.argv.includes("--check") });
  if (!result.ok) process.exit(1);
}
