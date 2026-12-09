// Checks the knowledge base the app reads (kb/kb.json and its copies under public/).
//
// What it does: confirms the structure and the counts, that every answer has both languages,
// its button, its search words and its sources, that every source id resolves to a title and
// a link, that the childhood schedule has its Arabic draft, and that the copies are identical.
//
// What it costs: nothing.
//
// Use: node tools/test-kb.mjs

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(ROOT, rel), "utf8");

let passed = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) passed++;
  else failures.push(detail ? `${name}: ${detail}` : name);
}

const AR = /[؀-ۿ]/;
const MODULES = ["winter", "pregnancy", "children", "cancer", "after", "access"];
const URGENCY = ["routine", "urgent", "emergency"];
const KINDS = ["national-policy", "who-guidance", "other-country-guidance", "clinical-evidence", "observed-discourse", "service", "regulator", "professional-body"];
const PLACES = ["JO", "US", "GLOBAL", "UK", "OTHER"];

const kb = JSON.parse(read("kb/kb.json"));

// ---- Copies -----------------------------------------------------------------------------------
check("public copy of kb.json is identical", read("public/assets/data/kb.json") === read("kb/kb.json"));
const moduleCopy = (await import(pathToFileURL(join(ROOT, "public/assets/data/kb.js")).href)).kb;
check("kb.js holds the same knowledge base", JSON.stringify(moduleCopy) === JSON.stringify(kb));

// ---- Shape and counts -------------------------------------------------------------------------
for (const key of ["meta", "sources", "cards", "chapters", "schedule", "records", "scenarios", "conversations", "opening", "mythfact", "concepts", "labels"]) {
  check(`kb.${key} exists`, kb[key] !== undefined && kb[key] !== null);
}
check("edition and evidence date", /^\d{4}-\d{2}-\d{2}$/.test(kb.meta.edition) && /^\d{4}-\d{2}-\d{2}$/.test(kb.meta.evidenceChecked));
check("three Word files listed", Array.isArray(kb.meta.generatedFrom) && kb.meta.generatedFrom.length === 3, JSON.stringify(kb.meta.generatedFrom));
check("60 cards", kb.cards.length === 60, String(kb.cards.length));
check("108 sources", Object.keys(kb.sources).length === 108, String(Object.keys(kb.sources).length));
check("26 chapters", kb.chapters.length === 26, String(kb.chapters.length));
check("8 schedule visits", kb.schedule.visits.length === 8, String(kb.schedule.visits.length));
check("11 schedule vaccines", kb.schedule.vaccines.length === 11, String(kb.schedule.vaccines.length));
check("24 scenarios", kb.scenarios.length === 24, String(kb.scenarios.length));
check("12 to 16 rumour-or-fact statements", kb.mythfact.length >= 12 && kb.mythfact.length <= 16, String(kb.mythfact.length));
check("counts in meta match", kb.meta.counts.cards === kb.cards.length && kb.meta.counts.sources === Object.keys(kb.sources).length);

// ---- Sources ----------------------------------------------------------------------------------
for (const [id, s] of Object.entries(kb.sources)) {
  check(`source ${id} id`, s.id === id && /^[A-Z]\d{2}$/.test(id), id);
  check(`source ${id} title`, typeof s.title === "string" && s.title.trim().length > 3);
  check(`source ${id} link`, /^https?:\/\/[^\s]+\.[^\s]+/.test(s.url || ""), s.url);
  check(`source ${id} group`, s.group === id[0]);
  check(`source ${id} authority in both languages`, s.authority && s.authority.en && AR.test(s.authority.ar || ""));
  check(`source ${id} jurisdiction`, PLACES.includes(s.jurisdiction), s.jurisdiction);
  check(`source ${id} kind`, KINDS.includes(s.kind), s.kind);
  check(`source ${id} language`, ["en", "ar"].includes(s.lang), s.lang);
  check(`source ${id} documents`, Array.isArray(s.docs) && s.docs.length > 0 && s.docs.every((d) => ["01", "02", "03"].includes(d)));
}
const unresolved = new Set();
const resolves = (ids, where) => {
  check(`${where} has sources`, Array.isArray(ids) && ids.length > 0);
  for (const id of ids || []) if (!kb.sources[id]) unresolved.add(`${where}:${id}`);
};

// ---- Cards ------------------------------------------------------------------------------------
const expected = [];
for (const letter of ["R", "A"]) for (let n = 1; n <= 30; n++) expected.push(`${letter}${String(n).padStart(2, "0")}`);
check("card ids are R01-R30 and A01-A30", JSON.stringify(kb.cards.map((c) => c.id).sort()) === JSON.stringify(expected.slice().sort()));
const chipSeen = { en: new Map(), ar: new Map() };
const perModule = Object.fromEntries(MODULES.map((m) => [m, 0]));
for (const c of kb.cards) {
  const at = `card ${c.id}`;
  check(`${at} title`, typeof c.title === "string" && c.title.trim().length > 3 && !/\[[A-Z]\d{2}/.test(c.title), c.title);
  check(`${at} English text`, typeof c.en === "string" && c.en.length > 60 && !AR.test(c.en.replace(/«[^»]*»/g, "")));
  check(`${at} Arabic text`, typeof c.ar === "string" && c.ar.length > 60 && AR.test(c.ar));
  check(`${at} texts carry no source brackets`, !/\[[A-Z]\d{2}[^\]]*\]/.test(c.en + c.ar));
  resolves(c.sources, at);
  check(`${at} module`, MODULES.includes(c.module), c.module);
  if (perModule[c.module] !== undefined) perModule[c.module]++;
  check(`${at} urgency`, URGENCY.includes(c.urgency), c.urgency);
  check(`${at} topics`, Array.isArray(c.topics) && c.topics.length > 0 && c.topics.every((t) => kb.labels.topics[t]), JSON.stringify(c.topics));
  check(`${at} rumour flag`, typeof c.rumour === "boolean");
  check(`${at} button in English`, c.chip && c.chip.en && c.chip.en.length <= 64 && !AR.test(c.chip.en), c.chip && c.chip.en);
  check(`${at} button in Arabic`, c.chip && AR.test(c.chip.ar || "") && c.chip.ar.length <= 64, c.chip && c.chip.ar);
  check(`${at} Arabic button uses the house word for vaccine`, !/لقاح/.test(c.chip.ar), c.chip.ar);
  for (const lang of ["en", "ar"]) {
    const list = (c.keywords && c.keywords[lang]) || [];
    check(`${at} search words (${lang})`, list.length >= 6 && list.every((k) => typeof k === "string" && k.trim()), String(list.length));
    check(`${at} search words in the right script (${lang})`, list.filter((k) => (lang === "ar" ? AR.test(k) : !AR.test(k))).length >= 6);
    const key = c.chip[lang].trim().toLowerCase();
    check(`${at} button text is unique (${lang})`, !chipSeen[lang].has(key), `same as ${chipSeen[lang].get(key)}`);
    chipSeen[lang].set(key, c.id);
  }
}
for (const m of MODULES) {
  check(`module ${m} has answers`, perModule[m] >= 4, String(perModule[m]));
  check(`module ${m} has a label in both languages`, kb.labels.modules[m] && kb.labels.modules[m].en && AR.test(kb.labels.modules[m].ar || ""));
}
for (const id of ["R18", "R22", "A18"]) check(`${id} is marked as an emergency`, kb.cards.find((c) => c.id === id).urgency === "emergency");
for (const id of ["A11", "A12", "A19", "A26"]) check(`${id} is marked urgent`, kb.cards.find((c) => c.id === id).urgency === "urgent");
check("rumour answers are flagged", kb.cards.filter((c) => c.rumour).length >= 10);
check("Arabic digits survive in the answer texts", kb.cards.some((c) => /[٠-٩]/.test(c.ar)));

// ---- Chapters ---------------------------------------------------------------------------------
let tables = 0;
const blockIds = new Set();
for (const ch of kb.chapters) {
  check(`chapter ${ch.id} title and blocks`, ch.title && Array.isArray(ch.blocks) && ["01", "02", "03"].includes(ch.doc));
  for (const b of ch.blocks) {
    check(`block ${b.id} is unique`, !blockIds.has(b.id));
    blockIds.add(b.id);
    check(`block ${b.id} type`, ["h2", "p", "table"].includes(b.type), b.type);
    check(`block ${b.id} language`, ["en", "ar"].includes(b.lang), b.lang);
    for (const id of b.sources || []) if (!kb.sources[id]) unresolved.add(`block ${b.id}:${id}`);
    if (b.type === "table") {
      tables++;
      check(`table ${b.id} head and rows`, Array.isArray(b.head) && b.head.length >= 2 && b.rows.length > 0 && b.rows.every((r) => r.length === b.head.length && r.every((cell) => cell.trim())));
    } else check(`block ${b.id} text`, typeof b.text === "string" && b.text.trim().length > 0);
  }
}
check("tables were read", tables >= 9, String(tables));

// ---- Schedule ---------------------------------------------------------------------------------
check("schedule Arabic is labelled as a draft", kb.schedule.arDraft === true);
check("schedule caution in both languages", kb.schedule.caution && kb.schedule.caution.en && AR.test(kb.schedule.caution.ar || ""));
const ids = new Set();
for (const v of kb.schedule.visits) {
  check(`visit ${v.id} is unique`, !ids.has(v.id));
  ids.add(v.id);
  check(`visit ${v.id} age in both languages`, v.age.en && AR.test(v.age.ar || ""));
  check(`visit ${v.id} text in both languages`, v.text.en && AR.test(v.text.ar || ""));
  check(`visit ${v.id} draft flag`, v.arDraft === true);
  check(`visit ${v.id} Arabic uses the house word for vaccine`, !/لقاح/.test(v.text.ar + v.age.ar));
  resolves(v.sources, `visit ${v.id}`);
  for (const id of v.cardIds || []) check(`visit ${v.id} card ${id} exists`, kb.cards.some((c) => c.id === id));
}
check("visit ids the app relies on", ["birth", "m2", "m3", "m4", "m9", "m12", "m18", "school"].every((id) => ids.has(id)));
for (const v of kb.schedule.vaccines) {
  check(`vaccine ${v.id} is unique`, !ids.has(v.id));
  ids.add(v.id);
  check(`vaccine ${v.id} name in both languages`, v.name.en && AR.test(v.name.ar || ""));
  check(`vaccine ${v.id} text in both languages`, v.text.en && AR.test(v.text.ar || ""));
  check(`vaccine ${v.id} Arabic uses the house word for vaccine`, !/لقاح/.test(v.text.ar + v.name.ar));
  resolves(v.sources, `vaccine ${v.id}`);
  // Every number of the English row must appear in the Arabic draft, and no other number.
  const nums = (s) => (s.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/\d+/g) || []).sort().join(",");
  check(`vaccine ${v.id} numbers match between languages`, nums(v.text.en) === nums(v.text.ar), `${nums(v.text.en)} / ${nums(v.text.ar)}`);
}
check("vaccine ids the app relies on", ["rota", "hib", "travel", "mmr", "pcv"].every((id) => ids.has(id)));
check("life stages", (kb.schedule.lifeStages || []).length >= 5 && kb.schedule.lifeStages.every((s) => s.title.en && AR.test(s.title.ar) && s.cardIds.length && s.sources.length));
check("visit checklist", kb.visit && kb.visit.groups.length >= 3 && kb.visit.groups.every((g) => g.items.length && g.items.every((i) => i.en && AR.test(i.ar) && i.sources.length)));

// ---- Scenarios, records, rumour or fact, concepts ---------------------------------------------
for (let n = 1; n <= 24; n++) {
  const id = `T${String(n).padStart(2, "0")}`;
  const s = kb.scenarios.find((x) => x.id === id);
  check(`scenario ${id}`, Boolean(s && s.input && s.expected));
  if (s) for (const src of s.sources || []) if (!kb.sources[src]) unresolved.add(`scenario ${id}:${src}`);
}
check("worked records", kb.records.length >= 5 && kb.records.every((r) => r.id && r.text));
check("worked conversations", kb.conversations.length >= 3);
const mythIds = new Set();
for (const m of kb.mythfact) {
  const card = kb.cards.find((c) => c.id === m.cardId);
  check(`statement ${m.id} is unique`, !mythIds.has(m.id));
  mythIds.add(m.id);
  check(`statement ${m.id} is tied to an answer`, Boolean(card), m.cardId);
  check(`statement ${m.id} verdict`, ["fact", "rumour", "depends"].includes(m.verdict), m.verdict);
  check(`statement ${m.id} in both languages`, m.statement.en && !AR.test(m.statement.en) && AR.test(m.statement.ar || ""));
  check(`statement ${m.id} is short`, m.statement.en.split(/\s+/).length <= 16);
  check(`statement ${m.id} Arabic uses the house word for vaccine`, !/لقاح/.test(m.statement.ar));
  resolves(m.sources, `statement ${m.id}`);
}
check("the game mixes facts and rumours", kb.mythfact.filter((m) => m.verdict === "fact").length >= 3 && kb.mythfact.filter((m) => m.verdict === "rumour").length >= 6);
check("search ideas", kb.concepts.length >= 40 && kb.concepts.every((c) => /^[a-z]+$/.test(c.id) && c.en.length && c.ar.length && ["generic", "topic", "person", "weak"].includes(c.role)));
check("search ideas have unique ids", new Set(kb.concepts.map((c) => c.id)).size === kb.concepts.length);

check("every source id resolves", unresolved.size === 0, [...unresolved].slice(0, 12).join(" "));

// ---- Reading files and the report -------------------------------------------------------------
const en = read("kb/knowledge-en.md");
const ar = read("kb/knowledge-ar.md");
const report = read("kb/import-report.md");
for (const c of kb.cards) {
  check(`knowledge-en.md holds ${c.id}`, en.includes(c.en));
  check(`knowledge-ar.md holds ${c.id}`, ar.includes(c.ar));
  check(`import report lists ${c.id}`, report.includes(c.id));
}
for (const v of kb.schedule.visits) check(`knowledge-ar.md holds the Arabic draft of visit ${v.id}`, ar.includes(v.text.ar));
check("import report lists no unresolved ids", !/unresolved ids?:\s*(?!none)[A-Z]\d{2}/i.test(report) && /none/i.test(report));
const READING = [en, ar, report, read("kb/kb.json")];
check("no first-person or missing-answer wording is shown", !kb.cards.some((c) => /not in my (file|documents|knowledge)/i.test(c.en)));
check("health library file exists", existsSync(join(ROOT, "public/assets/data/health.js")));
const health = (await import(pathToFileURL(join(ROOT, "public/assets/data/health.js")).href)).health;
check("health library shape", Array.isArray(health.groups) && health.groups.length === 5 && health.groups[0].id === "children" && Array.isArray(health.topics) && typeof health.sources === "object");
check("health groups in both languages", health.groups.every((g) => g.title.en && AR.test(g.title.ar) && g.blurb.en && AR.test(g.blurb.ar)));
for (const t of health.topics) for (const s of t.sections) for (const p of s.points) for (const id of p.src) check(`health source ${id} resolves`, Boolean(health.sources[id]));
check("reading files are not empty", READING.every((s) => s.length > 1000));

console.log(`Knowledge base: ${passed} checks passed, ${failures.length} failed.`);
if (failures.length) {
  for (const f of failures.slice(0, 60)) console.log(` FAIL ${f}`);
  process.exit(1);
}
