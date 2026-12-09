// Checks the rumour-or-fact sets in kb/authored/rumours/*.json: shape, both languages, a source behind every item.
// Run: node tools/test-rumours.mjs [file ...]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "kb", "authored", "rumours");
const GROUPS = new Set(["vaccines", "children", "pregnancy", "medicines", "gyn", "diseases"]);
const VERDICTS = new Set(["rumour", "fact", "partly"]);
const KINDS = new Set(["national-policy", "who-guidance", "other-country-guidance", "clinical-evidence", "regulator", "professional-body", "service"]);
const words = (text) => String(text || "").trim().split(/\s+/).filter(Boolean).length;
const arabic = (text) => /[؀-ۿ]/.test(String(text || ""));

export function checkSet(set, name = "set") {
  const problems = [];
  const bad = (message) => problems.push(`${name}: ${message}`);
  if (!set || typeof set !== "object") return [`${name}: not an object`];
  if (!GROUPS.has(set.group)) bad(`group "${set.group}" is not one of ${[...GROUPS].join(", ")}`);
  const sources = Array.isArray(set.sources) ? set.sources : [];
  const ids = new Set();
  for (const source of sources) {
    if (!/^H-[A-Z0-9-]+$/.test(source.id || "")) bad(`source id "${source.id}" must be upper case and start with H-`);
    if (ids.has(source.id)) bad(`source ${source.id} is listed twice`);
    ids.add(source.id);
    if (!source.title || !source.publisher) bad(`source ${source.id} needs a title and a publisher`);
    if (!/^https:\/\//.test(source.url || "")) bad(`source ${source.id} needs an https address`);
    if (!KINDS.has(source.kind)) bad(`source ${source.id} has an unknown kind "${source.kind}"`);
  }
  const items = Array.isArray(set.items) ? set.items : [];
  if (items.length < 6) bad(`only ${items.length} items; at least 6 are expected`);
  const seen = new Set();
  const used = new Set();
  for (const item of items) {
    const tag = item.id || "(no id)";
    if (!/^rm-[a-z]+-\d{2}$/.test(item.id || "")) bad(`item id "${item.id}" must look like rm-${set.group}-01`);
    if (seen.has(item.id)) bad(`item ${tag} appears twice`);
    seen.add(item.id);
    if (!VERDICTS.has(item.verdict)) bad(`item ${tag}: verdict must be rumour, fact or partly`);
    for (const key of ["statement", "fact", "why", "step"]) {
      const pair = item[key] || {};
      if (!pair.en || !pair.ar) bad(`item ${tag}: "${key}" needs English and Arabic`);
      if (pair.ar && !arabic(pair.ar)) bad(`item ${tag}: the Arabic of "${key}" has no Arabic letters`);
    }
    if (words(item.statement && item.statement.en) > 22) bad(`item ${tag}: the statement is longer than 22 words`);
    for (const key of ["fact", "why", "step"]) if (words(item[key] && item[key].en) > 55) bad(`item ${tag}: "${key}" is longer than 55 words`);
    const src = Array.isArray(item.src) ? item.src : [];
    if (!src.length) bad(`item ${tag} names no source`);
    for (const id of src) { if (!ids.has(id)) bad(`item ${tag} names source ${id}, which is not listed`); used.add(id); }
  }
  for (const id of ids) if (!used.has(id)) bad(`source ${id} is listed but not used`);
  if (!set.review || set.review.status !== "pending" && set.review.status !== "reviewed") bad(`review.status must be "pending" or "reviewed"`);
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const given = process.argv.slice(2);
  const files = given.length ? given : fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json") && !f.includes(".draft.")).map((f) => path.join(dir, f)) : [];
  let failed = 0;
  let total = 0;
  for (const file of files) {
    let set;
    try { set = JSON.parse(fs.readFileSync(file, "utf8")); } catch (error) { console.log(`FAIL ${path.basename(file)}  not valid JSON: ${error.message}`); failed++; continue; }
    const problems = checkSet(set, path.basename(file));
    if (problems.length) { failed++; console.log(`FAIL ${path.basename(file)}`); for (const line of problems) console.log("  - " + line); }
    else { total += set.items.length; console.log(`ok   ${path.basename(file)}  ${set.items.length} items, ${set.sources.length} sources`); }
  }
  console.log(`${files.length - failed} of ${files.length} sets pass, ${total} items.`);
  process.exit(failed ? 1 : 0);
}
