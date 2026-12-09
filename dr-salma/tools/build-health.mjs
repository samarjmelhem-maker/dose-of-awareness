// Builds the health library the app reads.
//
// What it does: reads every topic in kb/authored/health/ (one file per topic), checks each
// one with the same rules as `npm run test:health`, removes working notes, gathers the
// sources into one register and writes public/assets/data/health.js.
// With no topic files it writes an empty library; the app then hides those groups.
//
// What it costs: nothing. It runs on this computer and calls no service.
//
// Use: node tools/build-health.mjs        (part of `npm run kb`)

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkTopic } from "./test-health.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const TOPICS_DIR = join(ROOT, "kb", "authored", "health");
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

export function buildHealth(dir = TOPICS_DIR) {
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
    for (const s of topic.sources) {
      const entry = { id: s.id, title: s.title, publisher: s.publisher, url: s.url, year: s.year ?? null, jurisdiction: s.jurisdiction, kind: s.kind };
      const before = sources[s.id];
      // The same id must lead to the same address. A title worded a little differently for the same address is
      // only noted: the first wording is kept, so that one reference always shows one name.
      if (before && before.url !== entry.url) {
        problems.push(`${file}: source ${s.id} has a different address in another topic`);
      } else if (before && before.title !== entry.title) {
        notes.push(`${file}: source ${s.id} is titled "${entry.title}" here and "${before.title}" in another topic; the first title is used`);
      }
      sources[s.id] = before || entry;
    }
    topics.push(withoutNotes(topic));
  }
  const order = GROUPS.map((g) => g.id);
  topics.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || (a.order ?? 999) - (b.order ?? 999) || a.id.localeCompare(b.id));
  const sortedSources = Object.fromEntries(Object.keys(sources).sort().map((id) => [id, sources[id]]));
  return { health: { groups: GROUPS, topics, sources: sortedSources }, problems, notes, files };
}

export function healthModule(health) {
  return (
    "// Generated by `npm run kb` from the topics in kb/authored/health/. Do not edit by hand.\n" +
    `export const health = ${JSON.stringify(health, null, 1)};\n\nexport default health;\n`
  );
}

function main() {
  const { health, problems, notes, files } = buildHealth();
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
  console.log(" file: public/assets/data/health.js");
  for (const n of notes) console.log(` note: ${n}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
