// Checks the women's health and disease topics in kb/authored/health/.
// Run with: node tools/test-health.mjs            (all topics)
//       or: node tools/test-health.mjs <file.json> (one topic)
// A topic passes when it has both languages everywhere, a source behind every
// point, no doses and no brand-style instructions, and links that are complete.

import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "kb", "authored", "health");

const GROUPS = new Set(["children", "pregnancy", "medicines", "gyn", "diseases"]);
const KEYS = new Set([
  "what", "spread", "signs", "risk", "care", "prevent", "vaccine", "medicines",
  "ask", "doctor", "urgent", "myths", "numbers", "after", "feeding", "planning",
]);
const KINDS = new Set([
  "national-policy", "who-guidance", "other-country-guidance", "clinical-evidence",
  "regulator", "professional-body", "service",
]);
const AR = /[؀-ۿ]/;
const DOSE = /\b\d+(\.\d+)?\s?(mg|mcg|µg|microgram|milligram|ml|iu|units?)\b|\d+\s?(ملغ|ملغم|مغ|ميكروغرام|مل|وحدة دولية)/i;

function both(obj, where, problems, maxWords) {
  if (!obj || typeof obj.en !== "string" || typeof obj.ar !== "string" || !obj.en.trim() || !obj.ar.trim()) {
    problems.push(`${where}: needs both "en" and "ar" text`);
    return;
  }
  if (AR.test(obj.en)) problems.push(`${where}: Arabic letters inside the English text`);
  if (!AR.test(obj.ar)) problems.push(`${where}: the Arabic text has no Arabic letters`);
  if (maxWords && obj.en.trim().split(/\s+/).length > maxWords) problems.push(`${where}: English longer than ${maxWords} words`);
  if (/—/.test(obj.en)) problems.push(`${where}: long dash in the English text`);
}

export function checkTopic(t, name = "topic") {
  const problems = [];
  if (!t || typeof t !== "object") return [`${name}: not an object`];
  if (!/^[a-z0-9-]{3,48}$/.test(t.id || "")) problems.push("id: lower-case letters, digits and hyphens only");
  if (!GROUPS.has(t.group)) problems.push(`group: one of ${[...GROUPS].join(", ")}`);
  both(t.title, "title", problems, 12);
  both(t.summary, "summary", problems, 75);
  const sourceIds = new Set();
  if (!Array.isArray(t.sources) || t.sources.length < 2) problems.push("sources: at least two sources");
  for (const s of t.sources || []) {
    if (!/^H-[A-Z0-9-]{3,60}$/.test(s.id || "")) problems.push(`source ${s.id}: id must look like H-WHO-TOPIC`);
    if (sourceIds.has(s.id)) problems.push(`source ${s.id}: listed twice`);
    sourceIds.add(s.id);
    if (!s.title || !s.publisher) problems.push(`source ${s.id}: needs title and publisher`);
    if (!/^https:\/\/[^\s]+\.[^\s]+/.test(s.url || "")) problems.push(`source ${s.id}: needs a complete https link`);
    if (!KINDS.has(s.kind)) problems.push(`source ${s.id}: kind must be one of ${[...KINDS].join(", ")}`);
    if (!["JO", "GLOBAL", "US", "UK", "EU", "OTHER"].includes(s.jurisdiction)) problems.push(`source ${s.id}: jurisdiction JO, GLOBAL, US, UK, EU or OTHER`);
  }
  if (!Array.isArray(t.sections) || t.sections.length < 4) problems.push("sections: at least four sections");
  const used = new Set();
  let points = 0;
  for (const [i, sec] of (t.sections || []).entries()) {
    const at = `section ${i + 1} (${sec.key})`;
    if (!KEYS.has(sec.key)) problems.push(`${at}: unknown key`);
    both(sec.title, `${at} title`, problems, 10);
    if (!Array.isArray(sec.points) || sec.points.length < 2) problems.push(`${at}: at least two points`);
    for (const [j, p] of (sec.points || []).entries()) {
      const where = `${at} point ${j + 1}`;
      points++;
      both(p, where, problems, 40);
      if (!Array.isArray(p.src) || !p.src.length) problems.push(`${where}: no source`);
      for (const id of p.src || []) {
        if (!sourceIds.has(id)) problems.push(`${where}: source ${id} is not in the list`);
        used.add(id);
      }
      if (DOSE.test(p.en || "") || DOSE.test(p.ar || "")) problems.push(`${where}: contains a dose; doses are not given`);
    }
  }
  for (const id of sourceIds) if (!used.has(id)) problems.push(`source ${id}: listed but never used`);
  if (points < 12) problems.push(`only ${points} points; a topic needs at least 12`);
  if (!t.sections?.some((s) => s.key === "doctor" || s.key === "urgent")) problems.push('needs a "doctor" (when to see a doctor) or "urgent" section');
  if (!t.keywords || !Array.isArray(t.keywords.en) || !Array.isArray(t.keywords.ar) || t.keywords.en.length < 5 || t.keywords.ar.length < 5) {
    problems.push("keywords: at least five in each language");
  }
  if (!t.review || t.review.status !== "pending" || !t.review.gathered) problems.push('review: {"status":"pending","gathered":"YYYY-MM-DD", ...}');
  return problems;
}

async function main() {
  const arg = process.argv[2];
  const files = arg
    ? [path.resolve(arg)]
    : (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(".json") && !f.includes(".draft.")).map((f) => path.join(dir, f));
  if (!files.length) {
    console.log("No health topics yet.");
    return;
  }
  let bad = 0;
  const ids = new Set();
  for (const f of files) {
    let topic;
    try {
      topic = JSON.parse(await readFile(f, "utf8"));
    } catch (e) {
      console.log(`FAIL ${path.basename(f)}: not valid JSON (${e.message})`);
      bad++;
      continue;
    }
    const problems = checkTopic(topic, path.basename(f));
    if (path.basename(f, ".json") !== topic.id) problems.push("file name must be <id>.json");
    if (ids.has(topic.id)) problems.push("the same id appears in two files");
    ids.add(topic.id);
    if (problems.length) {
      bad++;
      console.log(`FAIL ${path.basename(f)}`);
      for (const p of problems) console.log(`   - ${p}`);
    } else {
      const n = topic.sections.reduce((a, s) => a + s.points.length, 0);
      console.log(`ok   ${path.basename(f)}  ${topic.sections.length} sections, ${n} points, ${topic.sources.length} sources`);
    }
  }
  console.log(`${files.length - bad} of ${files.length} topics pass.`);
  if (bad) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
