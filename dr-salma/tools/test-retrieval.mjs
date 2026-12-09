// Checks the search over the reviewed answers (public/assets/js/core/retrieval.js).
//
// What it does: every question button, in both languages, must find its own answer;
// everyday paraphrases (including Levantine wording and misspellings) must find the right
// answer; the known text pitfalls must hold; questions outside the knowledge must not be
// answered with confidence; a health topic is found by its own words but never placed
// ahead of a vaccine answer that fits equally well; a rumour typed with or without an everyday
// opening ("is it true that", «سمعت أن», «بقولوا إنو») finds its correction, again never ahead of
// a vaccine answer that fits equally well; a vaccine subject of Dr Omar's is told apart.
//
// What it costs: nothing.
//
// Use: node tools/test-retrieval.mjs

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { best, clarify, closest, concepts, createIndex, createIndexAsync, createIndexSteps, indexReady, inferSources, passages, search, subjectTerms, terms, visitsForAge } from "../public/assets/js/core/retrieval.js";
import { readAge, readPregnancy, sentences } from "../public/assets/js/core/text.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const kb = JSON.parse(readFileSync(join(ROOT, "kb", "kb.json"), "utf8"));

let passed = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) passed++;
  else failures.push(detail ? `${name}: ${detail}` : name);
}
const idOf = (r) => (r ? (r.card ? r.card.id : r.topic ? `topic:${r.topic.id}` : null) : null);

// ---- Test-only health topics (never shipped) ----------------------------------------------------
const point = (en, ar) => ({ en, ar, src: ["H-TEST-ONE"] });
const fixtureTopic = {
  id: "test-iron-in-pregnancy",
  group: "pregnancy",
  title: { en: "Test topic: iron and anaemia in pregnancy", ar: "موضوع تجريبي: الحديد وفقر الدم في الحمل" },
  summary: { en: "Test text about anaemia and iron during pregnancy.", ar: "نص تجريبي عن فقر الدم والحديد أثناء الحمل." },
  keywords: { en: ["anaemia", "anemia", "iron tablets", "low haemoglobin", "iron deficiency"], ar: ["فقر الدم", "أنيميا", "حبوب الحديد", "نقص الحديد", "الهيموغلوبين"] },
  sections: [
    { key: "what", title: { en: "What it is", ar: "ما هو" }, points: [point("Test point about tiredness and pale skin.", "نقطة تجريبية عن التعب والشحوب."), point("Test point about blood tests.", "نقطة تجريبية عن فحص الدم.")] },
    { key: "care", title: { en: "Food rich in iron", ar: "أطعمة غنية بالحديد" }, points: [point("Test point about lentils and spinach.", "نقطة تجريبية عن العدس والسبانخ."), point("Test point about tea with meals.", "نقطة تجريبية عن الشاي مع الوجبات.")] },
    { key: "doctor", title: { en: "When to see a doctor", ar: "متى تُراجَع الطبيبة" }, points: [point("Test point about dizziness.", "نقطة تجريبية عن الدوخة."), point("Test point about a racing heart.", "نقطة تجريبية عن خفقان القلب.")] },
  ],
  sources: [{ id: "H-TEST-ONE", title: "Test source", publisher: "Test", url: "https://example.org/test", year: 2026, jurisdiction: "GLOBAL", kind: "who-guidance" }],
  review: { status: "pending", gathered: "2026-12-09" },
};
// A topic built from the words of a vaccine answer: it fits exactly as well as that answer.
const r03 = kb.cards.find((c) => c.id === "R03");
const twinTopic = {
  ...fixtureTopic,
  id: "test-twin-of-r03",
  group: "diseases",
  title: { en: r03.chip.en, ar: r03.chip.ar },
  summary: { en: r03.en, ar: r03.ar },
  keywords: { en: r03.keywords.en.slice(), ar: r03.keywords.ar.slice() },
};
const health = { groups: [], topics: [fixtureTopic, twinTopic], sources: { "H-TEST-ONE": fixtureTopic.sources[0] } };

const index = createIndex(kb, health);
const plain = createIndex(kb);

// ---- 1. Every button finds its own answer -------------------------------------------------------
for (const card of kb.cards) {
  for (const lang of ["ar", "en"]) {
    for (const [name, ix] of [["with health topics", index], ["vaccines only", plain]]) {
      const b = best(ix, card.chip[lang], { lang });
      check(`button ${card.id} (${lang}, ${name})`, idOf(b) === card.id && b.confident === true, `got ${idOf(b)} confident=${b && b.confident}`);
    }
    const auto = best(plain, card.chip[lang]);
    check(`button ${card.id} (${lang}) with the language detected`, idOf(auto) === card.id, `got ${idOf(auto)}`);
    check(`button ${card.id} (${lang}) needs no clarifying question`, clarify(card.chip[lang], lang) === null, JSON.stringify(clarify(card.chip[lang], lang)));
    // The same question without its punctuation and with the other word for vaccine still lands on it.
    const loose = card.chip[lang].replace(/[؟?:،,.]/g, " ").replace(/مطعوم/g, "لقاح").replace(/\bvaccine\b/g, "jab");
    const top3 = search(plain, loose, { lang, limit: 3 }).map(idOf);
    check(`button ${card.id} (${lang}) reworded`, top3.includes(card.id), `got ${top3.join(",")}`);
  }
}

// ---- 2. Paraphrases, dialect and misspellings ---------------------------------------------------
const PARAPHRASES = [
  ["كل ما باخذ إبرة الإنفلونزا بمرض بعدها", "R01"],
  ["أخذت لقاح الانفلونزا السنة الماضية، ليش لازم أعيده؟", "R03"],
  ["انا صحتي منيحة وما بمرض، ليش آخذ مطعوم؟", "R04"],
  ["بستنى لما أمرض وباخذ مضاد حيوي", "R05"],
  ["عندي حساسية من البيض، بقدر آخذ مطعوم الانفلونزا؟", "R06"],
  ["أنا حامل بالشهر الثاني وخايفة من الإجهاض إذا أخذت مطعوم الإنفلونزا", "R07"],
  ["برضّع ابني، بنفع آخذ إبرة الانفلونزا؟", "R08"],
  ["المطعوم فيه جلاتين خنزير؟", "R09"],
  ["شفت منشور بقول المطعوم فيه زئبق وألمنيوم", "R10"],
  ["أبوي أخذ مطعوم الرئة ومع هيك صار معه التهاب رئوي", "R11"],
  ["ابني مواليد 2025، ايمتى جرعات مطعوم المكورات؟", "R13"],
  ["بخاف من الإبر كثير", "R17"],
  ["قديش سعر المطعوم؟", "R17"],
  ["وين أبلغ عن أعراض صارت بعد المطعوم؟", "R20"],
  ["ضيعت كرت المطاعيم تبع ابني", "R21"],
  ["عندي رشح خفيف، بأجل المطعوم؟", "R23"],
  ["هل الإبرة بتفطّر برمضان؟", "R24"],
  ["ما حسيت بشي بعد المطعوم، معناها ما اشتغل؟", "R25"],
  ["الشتا بلّش، بعده بيفيد مطعوم الانفلونزا؟", "R27"],
  ["أمي معها سكري، بتاخذ مطعوم الرئة؟", "R28"],
  ["بوخذ مميع دم، أوقفه قبل الإبرة؟", "R29"],
  ["العسل والزنجبيل أحسن من المطعوم", "R30"],
  ["قالوا مطعوم الورم الحليمي بيعقّم البنات", "A02"],
  ["بدي أحمل، لازم أفحص مناعة الحصبة الألمانية؟", "A05"],
  ["أخذت ابرة الكزاز بحملي الأول، هل البيبي الجديد محمي؟", "A07"],
  ["مطعوم كورونا وأنا حامل، آمن؟", "A10"],
  ["هل مطعوم الحصبة بيسبب توحد؟", "A13"],
  ["سمعت إنه مطعوم الحصبة اللي بالحملة هندي وتجريبي", "A14"],
  ["حليبي بكفي ابني، ما بده مطاعيم", "A17"],
  ["ابني عمره شهرين وسخن بعد المطعوم، حرارته ٣٨", "A19"],
  ["رجل ابني بتوجعه مكان الإبرة وحرارته خفيفة، شو أعمل؟", "A20"],
  ["ستي عمرها سبعين، سمعنا عن مطعوم الحزام الناري", "A22"],
  ["زوجي رافض مطعوم الورم الحليمي لبنتنا", "A23"],
  ["قالوا المطعوم بيولّد بكير", "A25"],
  ["ابني عمره ٨ سنين وما أخذ نقط الروتا وهو صغير", "A28"],
  ["اجتني ورقة من المدرسة عن مطعوم ومش فاهمتها", "A29"],
  ["هل مطعوم الانفلونزاا يسبب الانفلوانزا", "R01"],
  ["هل مطعوم الورم الحليمى يسبب العقم", "A02"],
  ["I always get sick right after my flu jab", "R01"],
  ["Why do I have to repeat the flu vaccine each winter?", "R03"],
  ["I'm 8 weeks pregnant, could the flu shot cause a miscarriage?", "R07"],
  ["Is there pork gelatine in the vaccine?", "R09"],
  ["my dad had the pneumonia shot but still got pneumonia", "R11"],
  ["I'm terrified of needles", "R17"],
  ["I lost my child's vaccination card", "R21"],
  ["I'm on warfarin, should I stop it before the injection?", "R29"],
  ["does gardasil make girls infertile", "A02"],
  ["do I still need a pap smear after the hpv vaccine", "A03"],
  ["do vaccines cause autism", "A13"],
  ["is it better to let my kid catch measles naturally", "A15"],
  ["my baby is exclusively breastfed, does he still need vaccines?", "A17"],
  ["My 2 month old has a temperature of 38 after his vaccines", "A19"],
  ["does the pneumoccocal vacine cause the disease", "R12"],
  ["can I report a bad reaction to the vacine somewhere", "R20"],
  ["شو أعراض المطعوم؟", "A20"],
  ["what are the side effects of the vaccine", "A20"],
  ["وين أقرب مركز صحي آخذ فيه المطعوم؟", "R17"],
];
let sure = 0;
for (const [question, want] of PARAPHRASES) {
  const b = best(index, question);
  const got = idOf(b);
  check(`paraphrase → ${want}: ${question}`, got === want, `got ${got} (${search(index, question, { limit: 3 }).map((r) => `${idOf(r)} ${r.score.toFixed(1)}`).join(", ")})`);
  if (got === want && b.confident) sure++;
}
check("at least 40 paraphrases are checked", PARAPHRASES.length >= 40, String(PARAPHRASES.length));
console.log(` paraphrases answered with confidence: ${sure} of ${PARAPHRASES.length}`);
check("most paraphrases are answered with confidence", sure >= Math.floor(PARAPHRASES.length * 0.7), `${sure} of ${PARAPHRASES.length}`);

// ---- 3. Text pitfalls ---------------------------------------------------------------------------
const has = (text, lang, term) => terms(index, text, lang).includes(term);
check("«مطعوم العمرة» is read as a journey", has("شو مطعوم العمرة؟", "ar", "zztravel"));
check("«العمره» with the article is read as a journey", has("مطاعيم العمره", "ar", "zztravel"));
check("«رايحين عمره» is read as a journey", has("رايحين عمره الشهر الجاي شو المطاعيم", "ar", "zztravel"));
check("«عمره شهرين» is read as an age", !has("ابني عمره شهرين", "ar", "zztravel") && has("ابني عمره شهرين", "ar", "zzage"));
check("«كم عمره» is read as an age", !has("كم عمره لازم يكون لياخذ المطعوم", "ar", "zztravel"));
check("«عمرها» is read as an age", !has("بنتي عمرها ١٢ سنة", "ar", "zztravel"));
const umrah = passages(index, "شو المطاعيم المطلوبة للعمرة؟", { lang: "ar", limit: 3 }).map((p) => p.id);
check("a question about Umrah is grounded in the travel row", umrah[0] === "schedule-vaccine-travel" || umrah[0] === "02-03-04-r11", umrah.join(","));
const ageHits = search(index, "طفلي عمره سنة شو مطاعيمه", { lang: "ar", limit: 5 });
check("an age question does not match on travel", ageHits.every((r) => !r.hits.includes("zztravel")));
const umrahBest = best(index, "بدي أروح عمرة، شو المطاعيم اللازمة؟", { lang: "ar" });
check("Umrah is not answered from an age-based answer with confidence", !umrahBest || !umrahBest.confident, `${idOf(umrahBest)}`);
check("«الم» counts only as a whole word (المطعوم)", !has("المطعوم", "ar", "zzpain"));
check("«الم» counts only as a whole word (الأم)", !has("الأم المرضع", "ar", "zzpain"));
check("«ألم» alone is pain", has("عندي ألم في الذراع", "ar", "zzpain"));
check("Arabic-Indic digits are read", has("حرارته ٣٨", "ar", "38"));
check("a near-misspelling is repaired (Arabic)", has("الانفلوانزا", "ar", "zzflu") && has("انفلونزاا", "ar", "zzflu"));
check("a near-misspelling is repaired (English)", has("pneumoccocal", "en", "zzpneumo") && has("vacine", "en", "zzvaccine"));
check("لقاح، طعم and إبرة all mean vaccine", ["لقاح", "طعم", "إبرة", "مطعوم"].every((w) => has(w, "ar", "zzvaccine")));
check("Latin names inside Arabic are read", has("شو هو مطعوم HPV؟", "ar", "zzhpv"));

// ---- 4. Outside the knowledge: never answered with confidence -----------------------------------
for (const q of ["what is the capital of France", "how do I bake a chocolate cake", "كيف أعمل كيكة الشوكولاتة", "شو أحسن موبايل بالسوق", "مرحبا", "hello there", "what vaccine", "مطعوم"]) {
  const b = best(index, q);
  check(`not confident: ${q}`, !b || !b.confident, `${idOf(b)} coverage ${b && b.coverage.toFixed(2)}`);
}
check("an empty question gives nothing", best(index, "   ") === null && search(index, "").length === 0 && passages(index, "").length === 0);

// ---- 5. Clarifying questions --------------------------------------------------------------------
const kindOf = (q, lang) => (clarify(q, lang) || {}).kind || null;
check("«مطعوم السنة» asks which one", kindOf("بدي أسأل عن مطعوم السنة", "ar") === "year");
check("the reviewed wording of that question is used", clarify("مطعوم السنة", "ar").question === "تقصد مطعوم الطفل على عمر سنة، أم مطعوم الإنفلونزا الموسمي؟");
check("«مطعوم الإنفلونزا كل سنة» is clear", kindOf("ليش مطعوم الإنفلونزا كل سنة", "ar") === null);
check("«عنده حساسية» asks what happened", kindOf("ابني عنده حساسية، بياخذ المطعوم؟", "ar") === "allergy");
check("egg allergy is clear", kindOf("عندي حساسية بيض", "ar") === null && kindOf("I have an egg allergy", "en") === null);
check("an allergy with no detail asks (English)", kindOf("she has allergies, can she be vaccinated?", "en") === "allergy");
check("stomach flu asks which illness", kindOf("is there a vaccine for stomach flu", "en") === "flu" && kindOf("مطعوم انفلونزا المعدة", "ar") === "flu");
check("Hib next to flu asks which one", kindOf("is hib the flu vaccine", "en") === "flu");
check("the pneumonia vaccine alone asks for whom", kindOf("the pneumonia vaccine", "en") === "pneumonia" && kindOf("بدي أسأل عن مطعوم الرئة", "ar") === "pneumonia" && kindOf("tell me about the pneumococcal vaccine please", "en") === "pneumonia");
check("the pneumonia vaccine with a person is clear", kindOf("مطعوم الرئة لأمي", "ar") === null && kindOf("pneumonia vaccine for my baby", "en") === null);
for (const kind of ["year", "allergy", "flu", "pneumonia"]) {
  for (const [q, lang] of [["مطعوم السنة", "ar"], ["عنده حساسية", "ar"], ["انفلونزا المعدة", "ar"], ["مطعوم الرئة", "ar"], ["the year vaccine", "en"], ["he is allergic", "en"], ["stomach flu", "en"], ["pcv", "en"]]) {
    const c = clarify(q, lang);
    if (!c || c.kind !== kind) continue;
    check(`clarify ${kind} (${lang}) has a question and options`, c.question.length > 10 && c.options.length >= 2 && c.options.every((o) => o.label && o.value));
    for (const o of c.options) {
      if (o.cardId) check(`clarify option ${o.cardId} exists`, kb.cards.some((x) => x.id === o.cardId));
      if (o.visitId) check(`clarify option visit ${o.visitId} exists`, kb.schedule.visits.some((x) => x.id === o.visitId));
      if (o.vaccineId) check(`clarify option vaccine ${o.vaccineId} exists`, kb.schedule.vaccines.some((x) => x.id === o.vaccineId));
      if (o.cardId && !o.vaccineId) check(`clarify option "${o.label}" leads to ${o.cardId}`, search(plain, o.value, { lang, limit: 3 }).map(idOf).includes(o.cardId));
    }
  }
}
check("clarify covers all eight samples", ["مطعوم السنة", "عنده حساسية", "انفلونزا المعدة", "مطعوم الرئة"].every((q) => clarify(q, "ar")) && ["the year vaccine", "he is allergic", "stomach flu", "pcv"].every((q) => clarify(q, "en")));

// ---- 6. Health topics ---------------------------------------------------------------------------
for (const [q, lang] of [["anaemia in pregnancy and iron tablets", "en"], ["عندي فقر دم وأنا حامل، حبوب الحديد", "ar"], ["low haemoglobin", "en"], ["انيميا", "ar"]]) {
  const b = best(index, q, { lang });
  check(`topic found by its own words: ${q}`, b && b.type === "topic" && b.topic.id === fixtureTopic.id, `got ${idOf(b)}`);
}
const sectioned = best(index, "which food is rich in iron for anaemia", { lang: "en" });
check("the best section of a topic is chosen", sectioned && sectioned.section && sectioned.section.key === "care", sectioned && sectioned.section && sectioned.section.key);
check("a topic result carries no card", sectioned && sectioned.card === undefined);
for (const lang of ["en", "ar"]) {
  for (const q of [r03.chip[lang], ...r03.keywords[lang]]) {
    const list = search(index, q, { lang, limit: 200 });
    const card = list.findIndex((r) => r.type === "card" && r.card.id === "R03");
    const twin = list.findIndex((r) => r.type === "topic" && r.topic.id === twinTopic.id);
    check(`the twin topic is found: ${q}`, twin >= 0);
    check(`the vaccine answer comes before a topic that fits equally well: ${q}`, card >= 0 && (twin < 0 || card < twin), `card ${card}, topic ${twin}`);
  }
}
check("vaccine questions still find vaccine answers beside health topics", idOf(best(index, "هل مطعوم الورم الحليمي يسبّب العقم؟", { lang: "ar" })) === "A02");
check("module filter", search(index, "مطعوم الإنفلونزا", { lang: "ar", module: "pregnancy", limit: 10 }).every((r) => (r.card ? r.card.module === "pregnancy" : r.topic.group === "pregnancy")));
check("limit is respected", search(index, "flu vaccine", { lang: "en", limit: 2 }).length === 2);
const shipped = join(ROOT, "tools", "fixtures", "health-fixture.js");
if (existsSync(shipped)) {
  const mod = await import(pathToFileURL(shipped).href);
  const fx = mod.health || mod.healthFixture || mod.default;
  if (fx && Array.isArray(fx.topics)) {
    const ix = createIndex(kb, fx);
    for (const t of fx.topics) {
      for (const lang of ["en", "ar"]) {
        const q = t.keywords && t.keywords[lang] && t.keywords[lang][0];
        if (q) check(`shared fixture topic ${t.id} is found by "${q}"`, search(ix, q, { lang, limit: 5 }).some((r) => r.type === "topic" && r.topic.id === t.id));
      }
    }
    for (const card of kb.cards) check(`button ${card.id} still wins beside the shared fixture`, idOf(best(ix, card.chip.ar, { lang: "ar" })) === card.id);
  }
}

// ---- 7. Grounding passages and sources ----------------------------------------------------------
const ps = passages(index, "When are the PCV doses for babies in Jordan?", { lang: "en" });
check("passages are returned with sources", ps.length > 0 && ps.length <= 6 && ps.every((p) => p.id && p.text && p.sources.length && p.sources.every((id) => kb.sources[id])));
check("the PCV introduction paragraph grounds a PCV question", ps.slice(0, 3).some((p) => /PCV/.test(p.text) && p.sources.includes("J01")), ps.map((p) => p.id).join(","));
const psAr = passages(index, "شو بياخذ الطفل على عمر شهرين؟", { lang: "ar", limit: 4 });
check("an Arabic schedule question finds the two-month visit", psAr.some((p) => p.id === "schedule-visit-m2" || p.id === "02-03-02-r02"), psAr.map((p) => p.id).join(","));
check("passages never come from the builder's chapters", passages(index, "acceptance scenarios retrieval analytics consent", { lang: "en", limit: 10 }).every((p) => !p.id.startsWith("03-")));
check("no passage carries the earlier persona's name", passages(index, "vaccine educator pneumonia vaccine child adult", { lang: "en", limit: 10 }).every((p) => !/Omar|عمر\b/.test(p.text)));
const a02 = kb.cards.find((c) => c.id === "A02");
check("sources are inferred from the question", JSON.stringify(inferSources(index, a02.chip.en, "")) === JSON.stringify(a02.sources));
const inferred = inferSources(index, "tell me something", a02.ar);
check("sources are inferred from the answer", a02.sources.some((id) => inferred.includes(id)), inferred.join(","));
check("inferred sources always resolve", inferSources(index, "قديش سعر المطعوم", "اتصل بالمركز الصحي قبل الذهاب").every((id) => kb.sources[id]));
check("nothing is inferred from nothing", inferSources(index, "", "").length === 0);
const topicSources = inferSources(index, "anaemia iron tablets in pregnancy", "");
check("topic sources are inferred for a health question", topicSources.includes("H-TEST-ONE"), topicSources.join(","));

// ---- 8. The index in slices, and what the conversation reads from a sentence ---------------------
const fingerprintOf = (ix, q, lang) => JSON.stringify(search(ix, q, { lang, limit: 6 }).map((r) => [idOf(r), Math.round(r.score * 1e6), Math.round(r.coverage * 1e6)]));
const probes = [["Is the flu vaccine safe in early pregnancy?", "en"], ["my baby is two months old and missed the rotavirus drops", "en"], ["هل مطعوم الإنفلونزا آمن للحامل؟", "ar"], ["ابني عمره شهرين وعنده حرارة بعد المطعوم", "ar"], ["anaemia iron tablets in pregnancy", "en"]];
const sliced = createIndexSteps(kb, index.health);
check("a sliced index is not ready before its last slice", !indexReady(sliced.index) && !sliced.done());
let slices = 0;
while (!sliced.step(3)) slices++;
check("the index is built in many short slices", slices >= 5 && sliced.done() && indexReady(sliced.index), String(slices));
const lazy = createIndexSteps(kb, index.health);
const background = await createIndexAsync(kb, index.health, { slice: 3, pause: (fn) => setTimeout(fn, 0) });
for (const [q, lang] of probes) {
  const want = fingerprintOf(index, q, lang);
  check("sliced index, same results: " + q, fingerprintOf(sliced.index, q, lang) === want);
  check("background index, same results: " + q, fingerprintOf(background, q, lang) === want);
  // a search on an index that is still being built finishes the build first
  check("unfinished index, same results: " + q, fingerprintOf(lazy.index, q, lang) === want);
}
check("the first search finished the unfinished index", lazy.done() && indexReady(lazy.index));
check("passages are the same on a sliced index", JSON.stringify(passages(sliced.index, "PCV doses for babies in Jordan", { lang: "en" }).map((p) => p.id)) === JSON.stringify(passages(index, "PCV doses for babies in Jordan", { lang: "en" }).map((p) => p.id)));

const around = (months) => {
  const v = visitsForAge(kb, months);
  return [v.at && v.at.id, v.last && v.last.id, v.next && v.next.id].join("/");
};
for (const [months, want] of [[0, "birth//m2"], [2, "m2//m3"], [1.84, "m2//m3"], [3, "m3//m4"], [4, "m4//m9"], [9, "m9//m12"], [12, "m12//m18"], [18, "m18//school"], [1.38, "/birth/m2"], [2.5, "/m2/m3"], [5, "/m4/m9"], [10, "/m9/m12"], [15, "/m12/m18"], [24, "/m18/school"], [72, "school//"], [144, "school//"]]) {
  check(`the visits around ${months} months`, around(months) === want, around(months));
}
check("no visit for an age that makes no sense", around(-1) === "//" && around(NaN) === "//");

const ages = [
  ["ابني عمره شهرين، ما المطاعيم المطلوبة؟", "ar", 2], ["which vaccines at 4 months?", "en", 4], ["عمره سنة ونص", "ar", 18], ["a year and a half old", "en", 18], ["my baby is 6 weeks old", "en", 6 / 4.345],
  ["بنتي عمرها سنتين", "ar", 24], ["my newborn baby", "en", 0], ["مولود جديد", "ar", 0], ["vaccines at school entry", "en", 72], ["my mother is 70", "en", 840], ["طفلي عمره 9 شهور", "ar", 9], ["he is 18 months old", "en", 18]
];
for (const [q, lang, want] of ages) {
  const got = readAge(q, lang);
  check("the age in: " + q, !!got && Math.abs(got.months - want) < 0.06, JSON.stringify(got));
}
for (const [q, lang] of [["he had a fever for 2 days", "en"], ["I'm 20 weeks pregnant", "en"], ["أنا حامل في الشهر الخامس", "ar"], ["the flu vaccine every year", "en"], ["صار له يومين مريض", "ar"]]) {
  check("no age in: " + q, readAge(q, lang) === null, JSON.stringify(readAge(q, lang)));
}
check("the week of a pregnancy", readPregnancy("I'm 20 weeks pregnant", "en").week === 20 && readPregnancy("I'm 20 weeks pregnant", "en").trimester === 2);
check("the month of a pregnancy, in Arabic", (readPregnancy("أنا حامل في الشهر الخامس", "ar") || {}).month === 5, JSON.stringify(readPregnancy("أنا حامل في الشهر الخامس", "ar")));
check("no pregnancy stage in a plain question", readPregnancy("is the flu vaccine safe?", "en") === null);
check("sentences are kept word for word", sentences("One at 38.5 degrees. Two, e.g. this one. Three?").join("|") === "One at 38.5 degrees.|Two, e.g. this one.|Three?" && sentences("جملة أولى. جملة ثانية؟ ثالثة").length === 3);

check("the ideas named in a sentence", concepts(index, "is the flu vaccine safe in pregnancy?", "en").some((c) => c.id === "flu" && c.role === "topic") && concepts(index, "هل مطعوم الروتا آمن؟", "ar").some((c) => c.id === "rota"));
check("the subject leaves out generic and weak words", JSON.stringify(subjectTerms(index, "which vaccines does my baby need?", "en")) === "[]" && subjectTerms(index, "ابني عمره شهرين، هل مطعوم الروتا آمن؟", "ar").join() === "zzrota");
const near = closest(index, "flu vaccine", { lang: "en" });
check("two close answers are told apart from one clear answer", !!near && idOf(near.first) !== idOf(near.second) && closest(index, "Can the flu shot give me the flu?", { lang: "en" }) === null && closest(index, "how do I renew my passport?", { lang: "en" }) === null);

// ---- 9. Rumour-or-fact items, the hearsay openings and the subjects of Dr Omar ----------------------
{
  const { rumours, hearsay, outsideScope } = await import("../public/assets/js/core/retrieval.js");
  const { buildRumours } = await import("./build-health.mjs");
  const { withRumours, sets } = await import("./fixtures/rumours-fixture.js");
  const healthFile = join(ROOT, "public", "assets", "data", "health.js");
  const shippedHealth = existsSync(healthFile) ? (await import(pathToFileURL(healthFile).href)).health : { groups: [], topics: [], sources: {}, rumours: [] };
  const fx = withRumours(shippedHealth, buildRumours);
  const rx = createIndex(kb, fx);
  const older = (kb.mythfact || []).length;
  const all = rumours(kb, fx);
  check("every rumour-or-fact item in one list, the newer sets first", all.length === fx.rumours.length + older && all[0].id === fx.rumours[0].id && all.slice(fx.rumours.length).every((r) => r.fromCard && r.group === "vaccines"), `${all.length}`);
  check("zero sets: the older statements alone", rumours(kb, { ...fx, rumours: [] }).length === older && rumours(kb, null).length === older && rumours(null, null).length === 0);
  check("an older statement's fact is its reviewed answer, word for word", all.filter((r) => r.fromCard).every((r) => { const c = kb.cards.find((x) => x.id === r.cardId); return r.fact.en === c.en && r.fact.ar === c.ar && r.src.length > 0; }));
  const rumourOf = (r) => (r && r.type === "rumour" ? r.rumour.id : null);
  const OPEN = { en: ["", "is it true that ", "I heard that ", "they say ", "my neighbour said "], ar: ["", "هل صحيح أن ", "سمعت أن ", "بقولوا إنو ", "قالولي إنو "] };
  const plainClaim = (text) => String(text).replace(/[.؟?]+$/, "");
  for (const item of fx.rumours) {
    for (const lang of ["en", "ar"]) {
      for (const opener of OPEN[lang]) {
        const q = opener + (opener && lang === "en" ? plainClaim(item.statement.en).replace(/^./, (c) => c.toLowerCase()) : plainClaim(item.statement[lang]));
        const b = best(rx, q, { lang, rumours: true });
        check(`the claim finds its correction: ${q}`, rumourOf(b) === item.id && b.confident, `got ${rumourOf(b) || idOf(b)}${b ? (b.confident ? "" : " (not sure)") : ""}`);
      }
    }
  }
  for (const r of all.filter((x) => x.fromCard)) {
    for (const lang of ["en", "ar"]) {
      const q = (lang === "en" ? "is it true that " : "هل صحيح أن ") + plainClaim(r.statement[lang]);
      const b = best(rx, q, { lang, rumours: true });
      check(`an older statement is found, or its reviewed answer: ${q}`, rumourOf(b) === r.id || idOf(b) === r.cardId, rumourOf(b) || idOf(b));
    }
  }
  for (const [q, lang] of [["is it true that the flu shot is safe", "en"], ["I heard that babies cry", "en"], ["people say iron is good", "en"], ["هل صحيح أن الحامل تتعب", "ar"], ["سمعت أن المطعوم مفيد", "ar"], ["بقولوا إنو الرضاعة منيحة", "ar"], ["قالولي إنو لازم نروح عالمركز", "ar"]]) check(`hearsay is heard: ${q}`, hearsay(q, lang));
  for (const [q, lang] of [["is the flu vaccine safe in pregnancy?", "en"], ["which vaccines at 2 months?", "en"], ["هل مطعوم الإنفلونزا آمن للحامل؟", "ar"], ["ابني عمره شهرين", "ar"]]) check(`a plain question is not hearsay: ${q}`, !hearsay(q, lang));
  for (const lang of ["en", "ar"]) {
    for (const card of kb.cards) {
      const b = best(rx, card.chip[lang], { lang, rumours: true });
      check(`button ${card.id} (${lang}) still finds its reviewed answer beside the rumours`, idOf(b) === card.id, `got ${rumourOf(b) || idOf(b)}`);
    }
  }
  // a reviewed vaccine answer keeps its place against a rumour that fits it just as well
  const twin = { id: "rm-vaccines-99", group: "vaccines", verdict: "rumour", statement: { en: kb.cards[0].chip.en, ar: kb.cards[0].chip.ar }, fact: { en: "Stand-in fact.", ar: "حقيقة تجريبية." }, why: { en: "Stand-in reason.", ar: "سبب تجريبي." }, step: { en: "Stand-in step.", ar: "خطوة تجريبية." }, topicId: "", cardId: "", src: ["H-TEST-RUMOUR-CHILD"], pending: true };
  const tx = createIndex(kb, { ...fx, rumours: [twin, ...fx.rumours] });
  for (const lang of ["en", "ar"]) {
    const q = plainClaim(kb.cards[0].chip[lang]) + (lang === "en" ? " please" : " لو سمحتِ");
    const list = search(tx, q, { lang, rumours: true, limit: 6 });
    const c = list.findIndex((r) => r.card && r.card.id === kb.cards[0].id);
    const r = list.findIndex((x) => rumourOf(x) === twin.id);
    check(`at equal fit the reviewed vaccine answer comes first (${lang})`, c >= 0 && (r < 0 || c < r), `card ${c}, rumour ${r}`);
  }
  // callers that did not ask for rumours never get them (the server's answer path is one of them)
  check("rumours stay out unless asked for", ["is it true that teething causes a high fever", "سمعت أن المضاد الحيوي يشفي من الرشح", "vaccination causes autism"].every((q) => search(rx, q, { limit: 10 }).every((r) => r.type !== "rumour") && (best(rx, q) || {}).type !== "rumour"));
  const box = search(rx, "teething", { lang: "en", type: "rumour", limit: 5 });
  check("a search box finds rumours by one word", box.length >= 1 && box.every((r) => r.type === "rumour") && rumourOf(box[0]) === "rm-children-01", box.map(rumourOf).join(","));
  check("a search box in Arabic", rumourOf(search(rx, "الكحل", { lang: "ar", type: "rumour" })[0]) === "rm-children-04");
  check("the fixture sets pass the rumour check", sets.length === 3 && sets.every((s) => s.items.length >= 6));
  // an index with no health library at all still holds the older statements
  const bare = createIndex(kb);
  check("with no health library the older statements are searchable", rumourOf(best(bare, "is it true that vaccination causes autism?", { lang: "en", rumours: true })) === "mf12" || idOf(best(bare, "is it true that vaccination causes autism?", { lang: "en", rumours: true })) === "A13");

  const yes = [["which vaccines do I need before Umrah?", "en", "hajj"], ["do I need a vaccine before travelling abroad?", "en", "travel"], ["which vaccines do adults need?", "en", "adults"], ["what vaccines do university students need?", "en", "adults"], ["what is the campaign vaccine of the season?", "en", "campaign"], ["can I talk to Dr Omar?", "en", "omar"], ["what about the yellow fever vaccine?", "en", "travel"],
    ["شو المطاعيم المطلوبة للعمرة؟", "ar", "hajj"], ["بدي أسافر برا البلد، شو المطاعيم اللي بحتاجها للسفر؟", "ar", "travel"], ["هل يحتاج زوجي مطعوم الإنفلونزا؟", "ar", "adults"], ["ما المطاعيم المطلوبة لطلاب الجامعة؟", "ar", "adults"], ["بدي أحكي مع الدكتور عمر", "ar", "omar"], ["مطعوم الحمى الصفراء", "ar", "travel"], ["مطعوم الحج للحامل", "ar", "hajj"]];
  const no = [["is the flu vaccine safe in pregnancy?", "en"], ["which vaccines does my baby need at 2 months?", "en"], ["can I take paracetamol while breastfeeding?", "en"], ["my baby has a fever after his vaccine", "en"], ["can I go to Hajj while pregnant?", "en"], ["is it safe to fly while pregnant?", "en"], ["Can I travel with my newborn?", "en"],
    ["شو عمره ابني لما ياخذ مطعوم الحصبة؟", "ar"], ["هل مطعوم الإنفلونزا آمن للحامل؟", "ar"], ["عمره سنتين وما أخذ مطعوم الحصبة", "ar"], ["ألم الدورة الشهرية", "ar"], ["هل يمكن السفر أثناء الحمل؟", "ar"], ["كم عمره ابني لما ياخذ أول مطعوم؟", "ar"], ["", "en"]];
  for (const [q, lang, want] of yes) check(`Dr Omar's subject: ${q}`, outsideScope(q, lang) === want, String(outsideScope(q, lang)));
  for (const [q, lang] of no) check(`Dr Salma's own subject: ${q}`, outsideScope(q, lang) === null, String(outsideScope(q, lang)));
}

console.log(`Search: ${passed} checks passed, ${failures.length} failed.`);
if (failures.length) {
  for (const f of failures.slice(0, 80)) console.log(` FAIL ${f}`);
  process.exit(1);
}
