#!/usr/bin/env node
/* A Dose of Awareness: writes the knowledge files for the live conversation.

   What it does
     The live, generative conversation (ElevenLabs agents "Dr Omar" and "Dr Sarah") may answer only from files that
     faculty have reviewed. This tool writes those files from the site's own content, so that the website and the
     agents always say the same thing:
       kb/knowledge-ar.md   everything in Arabic: campaign, the reviewed leaflets, rumours and facts, plain words
       kb/knowledge-en.md   the same in English
     A leaflet marked `pending: true` in data-vaccines.js is left out until faculty have reviewed it.

   Use (Node.js 18 or later, no packages to install)
       node tools/omar-kb.mjs
     Then, in ElevenLabs: Agents, Knowledge base, replace the two documents with the new files.
*/
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ["config.js", "data-vaccines.js", "data-myths.js", "data-campaign.js", "data-omar.js"]) vm.runInContext(await readFile(path.join(root, "assets", "js", f), "utf8"), ctx, { filename: f });
const DW = ctx.DW, C = DW.config;

const MONTH = { ar: ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"], en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
const day = (iso, l) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTH[l][m - 1]} ${y}`; };
const src = (id) => DW.sources[id] || (DW.csources || {})[id];
const names = (ids, l) => [...new Set((ids || []).map((id) => { const s = src(id); return s ? (s.n ? s.n[l] : s.t.split(". ")[0]) : ""; }).filter(Boolean))].join(l === "ar" ? "، " : ", ");
const W = {
  ar: { title: "جرعة وعي: ملف المعرفة المراجَع (العربية)", only: "هذا الملف هو المصدر الوحيد للإجابات. ما ليس فيه لا يُجاب عنه. تاريخ آخر مراجعة للمحتوى: ", camp: "الحملة", who: "من يحتاج المطعوم", dose: "الجرعات والمواعيد", where: "أين يوجد في الأردن وما سعره", safe: "الأمان وما بعد الجرعة", step: "الخطوة التي ينصح بها", plain: "بكلمات بسيطة", what: "ما هو المرض", nums: "أرقام", rum: "إشاعات وحقائق", r: "الإشاعة", f: "الحقيقة", s: "المصدر", ss: "المصادر", season: "الموسم", opens: "يفتح في", omar: "يجيب عنه د. عمر", sarah: "تجيب عنه د. سارة", facts: "حقائق قصيرة", words: "كلمات بشرح بسيط", pend: "نشرات قيد المراجعة العلمية، لا يُجاب عنها بعد", gen: "إشاعات عامة عن المطاعيم", dis: "المرض", vac: "المطعوم" },
  en: { title: "A Dose of Awareness: the reviewed knowledge file (English)", only: "This file is the only source for answers. What is not in it is not answered. Date of the last content review: ", camp: "The campaign", who: "Who needs the vaccine", dose: "Doses and timing", where: "Where to find it in Jordan and what it costs", safe: "Safety and what follows a dose", step: "The step to recommend", plain: "In plain words", what: "What the disease is", nums: "Numbers", rum: "Rumours and facts", r: "Rumour", f: "Fact", s: "Source", ss: "Sources", season: "Season", opens: "opens on", omar: "Dr Omar answers this", sarah: "Dr Sarah answers this", facts: "Short facts", words: "Words explained simply", pend: "Leaflets under scientific review, not to be answered yet", gen: "General rumours about vaccines", dis: "Disease", vac: "Vaccine" }
};

function build(l) {
  const t = W[l], out = [], T = (o) => (o ? o[l] : ""), list = (a) => a.map((x) => "- " + x).join("\n");
  out.push(`# ${t.title}\n\n${t.only}${C.reviewed}.`);
  out.push(`## ${t.camp}\n\n${T(C.campaign)}. ${T(C.slogan)}\n${T(C.owner)}. ${T(C.unit)}.\n\n` + C.quarters.map((q, i) => { const s = DW.seasons[q.id]; return `- ${t.season} ${i + 1}: ${T(s.name)}. ${q.vaccines.map((id) => T(DW.vaccines.find((v) => v.id === id).name)).join(l === "ar" ? " و" : " and ")}. ${day(q.from, l)} ${l === "ar" ? "إلى" : "to"} ${day(q.to, l)}.`; }).join("\n"));
  const pending = [];
  for (const v of DW.vaccines) {
    if (v.pending) { pending.push(T(v.vac)); continue; }
    const q = C.quarters.find((x) => x.vaccines.includes(v.id)), b = [];
    b.push(`## ${t.vac}: ${T(v.vac)}\n\n${t.dis}: ${T(v.name)}. ${t.season}: ${T(DW.seasons[q.id].name)}${l === "ar" ? "،" : ","} ${t.opens} ${day(q.from, l)}.`);
    b.push(`### ${t.plain}\n${T(v.plain)}`);
    b.push(`### ${t.what} (${t.omar})\n${T(v.intro)}\n${t.ss}: ${names(v.src.slice(0, 3), l)}`);
    if (v.stats && v.stats.length) b.push(`### ${t.nums} (${t.omar})\n` + list(v.stats.map((s) => `${T(s.n)} ${T(s.l)}. ${t.s}: ${names([s.s], l)}`)));
    b.push(`### ${t.who} (${t.omar})\n${list(T(v.who))}\n${t.ss}: ${names(v.whoSrc, l)}`);
    b.push(`### ${t.dose} (${t.sarah})\n${list(T(v.dose))}\n${t.ss}: ${names(v.doseSrc, l)}`);
    b.push(`### ${t.where} (${t.sarah})\n${list(T(v.jordan))}\n${t.ss}: ${names(v.jordanSrc, l)}`);
    b.push(`### ${t.safe} (${t.sarah})\n${list(T(v.safety))}\n${t.ss}: ${names(v.safetySrc, l)}`);
    b.push(`### ${t.step}\n${T(v.cta)}.`);
    const ms = DW.myths.filter((m) => m.v === v.id), ts = DW.truths.filter((x) => x.v === v.id);
    if (ms.length) b.push(`### ${t.rum}: ${T(v.vac)} (${t.omar})\n` + ms.map((m) => `- ${t.r}: ${T(m.claim)}\n  ${t.f}: ${T(m.fact)}\n  ${t.s}: ${names([m.s], l)}`).join("\n"));
    if (ts.length) b.push(`### ${t.facts}: ${T(v.vac)}\n` + list(ts.map((x) => `${T(x.q)} ${t.s}: ${names([x.s], l)}`)));
    out.push(b.join("\n\n"));
  }
  const gen = DW.myths.filter((m) => m.v === "all");
  if (gen.length) out.push(`## ${t.gen} (${t.omar})\n\n` + gen.map((m) => `- ${t.r}: ${T(m.claim)}\n  ${t.f}: ${T(m.fact)}\n  ${t.s}: ${names([m.s], l)}`).join("\n"));
  out.push(`## ${t.words}\n\n` + (DW.omar.glossary || []).filter((g) => !g.v || g.v.some((id) => !DW.vaccines.find((v) => v.id === id).pending)).map((g) => `- ${T(g.d)} ${t.s}: ${names(g.s, l)}`).join("\n"));
  const fast = DW.omar.say.fasting;
  if (fast) out.push(`## ${l === "ar" ? "الصيام" : "Fasting"} (${t.sarah})\n\n${T(fast)} ${t.s}: ${names(["iftaa-21"], l)}`);
  if (pending.length) out.push(`## ${t.pend}\n\n${list(pending)}`);
  return out.join("\n\n") + "\n";
}
await mkdir(path.join(root, "kb"), { recursive: true });
for (const l of ["ar", "en"]) { const text = build(l); await writeFile(path.join(root, "kb", `knowledge-${l}.md`), text); console.log(`kb/knowledge-${l}.md: ${text.length.toLocaleString("en-GB")} characters`); }
