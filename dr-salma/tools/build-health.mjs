// Builds the health library the app reads.
//
// What it does: reads every topic in kb/authored/health/ (one file per topic), checks each
// one with the same rules as `npm run test:health`, removes working notes, gathers the
// sources into one register and writes public/assets/data/health.js.
// It also reads the rumour-or-fact sets in kb/authored/rumours/ (one file per group), checks
// each with the rules of `npm run test:rumours` and adds every item to `health.rumours`,
// with its sources in the same register.
// With no topic files it writes an empty library; the app then hides those groups.
// With no rumour sets `health.rumours` is an empty list and nothing else changes.
//
// What it costs: nothing. It runs on this computer and calls no service.
//
// Use: node tools/build-health.mjs        (part of `npm run kb`)

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkTopic } from "./test-health.mjs";
import { checkSet } from "./test-rumours.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TOPICS_DIR = join(ROOT, "kb", "authored", "health");
const RUMOURS_DIR = join(ROOT, "kb", "authored", "rumours");
const KB_FILE = join(ROOT, "kb", "kb.json");
const OUT = join(ROOT, "public", "assets", "data", "health.js");

// The shelves of the library, in the order the app shows them.
export const GROUPS = [
  {
    id: "children",
    title: { en: "Caring for your child", ar: "رعاية الطفل" },
    blurb: { en: "Everyday care from the first days: feeding, sleep, growth, common illnesses and keeping children safe.", ar: "العناية اليومية منذ الأيام الأولى: التغذية والنوم والنمو والأمراض الشائعة وسلامة الأطفال." },
  },
  {
    id: "pregnancy",
    title: { en: "Pregnancy care", ar: "رعاية الحمل" },
    blurb: { en: "Visits, warning signs and everyday care, from the first weeks to after the birth.", ar: "الزيارات وعلامات الخطر والعناية اليومية، من الأسابيع الأولى إلى ما بعد الولادة." },
  },
  {
    id: "medicines",
    title: { en: "Medicines in pregnancy and breastfeeding", ar: "الأدوية في الحمل والرضاعة" },
    blurb: { en: "What to ask the pharmacist or doctor before taking a medicine.", ar: "ما الذي يُسأل عنه الصيدلي أو الطبيب قبل أخذ أي دواء." },
  },
  {
    id: "gyn",
    title: { en: "Women's health", ar: "صحة المرأة" },
    blurb: { en: "Common conditions, screening and when to see a doctor.", ar: "حالات شائعة، والفحص المبكر، ومتى تُراجَع الطبيبة." },
  },
  {
    id: "diseases",
    title: { en: "Infections and diseases", ar: "العدوى والأمراض" },
    blurb: { en: "The illnesses behind the vaccines: how they spread, their signs and how to prevent them.", ar: "الأمراض التي تحمي منها المطاعيم: كيف تنتقل، وما علاماتها، وكيف نتّقيها." },
  },
];

const NOTE_KEYS = new Set(["notes", "note", "draft", "draftNotes", "todo", "comment", "comments", "reviewNotes"]);

// Working notes never reach the app: any key in the list above, or one that starts with "_".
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

// One entry of the register of sources, as the app reads it.
function sourceEntry(s) {
  return { id: s.id, title: s.title, publisher: s.publisher, url: s.url, year: s.year ?? null, jurisdiction: s.jurisdiction, kind: s.kind };
}

// Adds a source to the register. The same id must lead to the same address. A title worded a little
// differently for the same address is only noted: the first wording is kept, so that one reference
// always shows one name.
function addSource(sources, s, where, problems, notes) {
  const entry = sourceEntry(s);
  const before = sources[s.id];
  if (before && before.url !== entry.url) {
    problems.push(`${where}: source ${s.id} leads to ${entry.url} here and to ${before.url} elsewhere in the library; one id must keep one address`);
  } else if (before && before.title !== entry.title) {
    notes.push(`${where}: source ${s.id} is titled "${entry.title}" here and "${before.title}" elsewhere; the first title is used`);
  }
  sources[s.id] = before || entry;
}

// The order in which the groups of rumours are kept (the Rumours screen shows vaccines first).
const RUMOUR_GROUPS = ["vaccines", "children", "pregnancy", "medicines", "gyn", "diseases"];

const both = (pair) => ({ en: String(pair?.en || "").trim(), ar: String(pair?.ar || "").trim() });

// The rumour-or-fact items of the given sets, in the shape the app reads:
//   { id, group, verdict, statement, fact, why, step, topicId, cardId, src, pending }
// sets: [{ name, set }] (the parsed files). sources: the register to add to (changed in place).
// topicIds, cardIds: the topics and reviewed answers that exist; a link to anything else is left empty and noted.
export function buildRumours(sets, { sources = {}, topicIds = null, cardIds = null } = {}) {
  const problems = [];
  const notes = [];
  const rumours = [];
  const seen = new Map();
  const groups = new Map();
  for (const { name, set } of sets || []) {
    const found = checkSet(set, name);
    if (set && groups.has(set.group)) found.push(`${name}: the group "${set.group}" is already given by ${groups.get(set.group)}`);
    for (const item of (set && Array.isArray(set.items) ? set.items : [])) {
      if (item && seen.has(item.id)) found.push(`${name}: item ${item.id} also appears in ${seen.get(item.id)}`);
    }
    if (found.length) {
      problems.push(...found);
      continue;
    }
    groups.set(set.group, name);
    for (const s of set.sources) addSource(sources, s, name, problems, notes);
    const pending = set.review.status !== "reviewed";
    for (const item of set.items) {
      seen.set(item.id, name);
      let topicId = String(item.topicId || "");
      let cardId = String(item.cardId || "");
      if (topicId && topicIds && !topicIds.has(topicId)) {
        notes.push(`${name}: item ${item.id} points at the topic "${topicId}", which is not in the library; the link is left out`);
        topicId = "";
      }
      if (cardId && cardIds && !cardIds.has(cardId)) {
        notes.push(`${name}: item ${item.id} points at the answer "${cardId}", which does not exist; the link is left out`);
        cardId = "";
      }
      const out = { id: item.id, group: set.group, verdict: item.verdict, statement: both(item.statement), fact: both(item.fact), why: both(item.why), step: both(item.step), topicId, cardId, src: [...new Set(item.src)], pending };
      const words = item.keywords;
      if (words && (Array.isArray(words.en) || Array.isArray(words.ar))) out.keywords = { en: (words.en || []).map(String), ar: (words.ar || []).map(String) };
      rumours.push(out);
    }
  }
  rumours.sort((a, b) => RUMOUR_GROUPS.indexOf(a.group) - RUMOUR_GROUPS.indexOf(b.group) || a.id.localeCompare(b.id));
  return { rumours, problems, notes };
}

function readSets(dir, problems) {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && !f.includes(".draft.")).sort() : [];
  const sets = [];
  for (const file of files) {
    try {
      sets.push({ name: file, set: JSON.parse(readFileSync(join(dir, file), "utf8")) });
    } catch (error) {
      problems.push(`${file}: not valid JSON (${error.message})`);
    }
  }
  return { files, sets };
}

// The ids of the reviewed vaccine answers, read from the built knowledge base when it is there.
function knownCardIds(file = KB_FILE) {
  try {
    const kb = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(kb.cards) ? new Set(kb.cards.map((c) => c.id)) : null;
  } catch {
    return null;
  }
}

export function buildHealth(dir = TOPICS_DIR, rumoursDir = dir === TOPICS_DIR ? RUMOURS_DIR : null) {
  const problems = [];
  const notes = [];
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json") && !f.includes(".draft.")).sort() : [];
  const topics = [];
  const sources = {};
  const seen = new Set();
  for (const file of files) {
    let topic;
    try {
      topic = JSON.parse(readFileSync(join(dir, file), "utf8"));
    } catch (error) {
      problems.push(`${file}: not valid JSON (${error.message})`);
      continue;
    }
    const found = checkTopic(topic, file);
    if (file !== `${topic.id}.json`) found.push("file name must be <id>.json");
    if (seen.has(topic.id)) found.push("the same id appears in two files");
    seen.add(topic.id);
    if (found.length) {
      for (const p of found) problems.push(`${file}: ${p}`);
      continue;
    }
    for (const s of topic.sources) addSource(sources, s, file, problems, notes);
    topics.push(withoutNotes(topic));
  }
  const order = GROUPS.map((g) => g.id);
  topics.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || (a.order ?? 999) - (b.order ?? 999) || a.id.localeCompare(b.id));

  // The rumour-or-fact sets: zero, some or all six groups.
  const read = rumoursDir ? readSets(rumoursDir, problems) : { files: [], sets: [] };
  const built = buildRumours(read.sets, { sources, topicIds: new Set(topics.map((t) => t.id)), cardIds: knownCardIds() });
  problems.push(...built.problems);
  notes.push(...built.notes);

  const sortedSources = Object.fromEntries(Object.keys(sources).sort().map((id) => [id, sources[id]]));
  return { health: { groups: GROUPS, topics, sources: sortedSources, rumours: built.rumours }, problems, notes, files, rumourFiles: read.files };
}

export function healthModule(health) {
  return (
    "// Generated by `npm run kb` from the topics in kb/authored/health/ and the sets in kb/authored/rumours/. Do not edit by hand.\n" +
    `export const health = ${JSON.stringify(health, null, 1)};\n\nexport default health;\n`
  );
}

function main() {
  const { health, problems, notes, files, rumourFiles } = buildHealth();
  if (problems.length) {
    console.error(`The health library was not written: ${problems.length} problem(s).`);
    for (const p of problems) console.error(` - ${p}`);
    process.exit(1);
  }
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, healthModule(health));
  const points = health.topics.reduce((n, t) => n + t.sections.reduce((m, s) => m + s.points.length, 0), 0);
  console.log(`Health library written: ${health.topics.length} topic(s) from ${files.length} file(s), ${points} points, ${Object.keys(health.sources).length} sources.`);
  if (!health.topics.length) console.log(" No topics yet: the app hides the health groups until topics are added.");
  const waiting = health.rumours.filter((r) => r.pending).length;
  if (health.rumours.length) console.log(` Rumour corrections: ${health.rumours.length} item(s) from ${rumourFiles.length} set(s), ${waiting} awaiting review.`);
  else console.log(" Rumour corrections: no sets yet in kb/authored/rumours/ (the older vaccine statements stay as they are).");
  console.log(" file: public/assets/data/health.js");
  for (const n of notes) console.log(` note: ${n}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
