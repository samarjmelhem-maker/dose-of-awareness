// TEST ONLY. Sample rumour-or-fact sets for the automatic checks of the conversation and the search.
// What it does: gives the checks three small sets with the same shape as kb/authored/rumours/<group>.json, so that
// the corrections can be tried before the real sets arrive from the research round and are reviewed.
// The claims are worded the way people say them, so that a typed question can find them. Nothing else here is
// health information: every fact, reason and step is a stand-in that says so. This file is never copied into
// public/ and is never shown to the public.
// Use: import { sets, withRumours } from "./fixtures/rumours-fixture.js";
//   withRumours(health, buildRumours) gives a copy of the health library with these items in health.rumours.

const GATHERED = "2026-12-09";

const SOURCES = {
  children: { id: "H-TEST-RUMOUR-CHILD", title: "Sample child-care leaflet used by the automatic checks", publisher: "Sample Health Organization", url: "https://example.org/sample-child-care", year: 2026, jurisdiction: "GLOBAL", kind: "who-guidance" },
  pregnancy: { id: "H-TEST-RUMOUR-PREG", title: "Sample pregnancy leaflet used by the automatic checks", publisher: "Sample Ministry of Health", url: "https://example.org/sample-pregnancy", year: 2025, jurisdiction: "JO", kind: "national-policy" },
  medicines: { id: "H-TEST-RUMOUR-MED", title: "Sample medicines leaflet used by the automatic checks", publisher: "Sample Medicines Agency", url: "https://example.org/sample-medicines", year: 2024, jurisdiction: "OTHER", kind: "regulator" }
};

// One item. subject: a few words naming the claim's subject, used in the stand-in texts.
function item(group, n, verdict, statementEn, statementAr, subjectEn, subjectAr, topicId = "") {
  const id = `rm-${group}-${String(n).padStart(2, "0")}`;
  return {
    id,
    verdict,
    statement: { en: statementEn, ar: statementAr },
    fact: { en: `Stand-in fact for the checks about ${subjectEn}. A second stand-in sentence.`, ar: `حقيقة تجريبية للفحص الآلي عن ${subjectAr}. وجملة تجريبية ثانية.` },
    why: { en: `Stand-in reason for the checks about ${subjectEn}.`, ar: `سبب تجريبي للفحص الآلي عن ${subjectAr}.` },
    step: { en: `Stand-in step for the checks about ${subjectEn}.`, ar: `خطوة تجريبية للفحص الآلي عن ${subjectAr}.` },
    topicId,
    cardId: "",
    src: [SOURCES[group].id]
  };
}

const set = (group, items) => ({ group, items, sources: [SOURCES[group]], review: { status: "pending", gathered: GATHERED, checks: [] } });

export const sets = [
  set("children", [
    item("children", 1, "rumour", "Teething causes a high fever in babies.", "التسنين يسبّب حرارة عالية عند الرضّع.", "teething", "التسنين", "dis-fever-child"),
    item("children", 2, "rumour", "A baby should sleep on the tummy so that it does not choke.", "الأفضل أن ينام الرضيع على بطنه حتى لا يختنق.", "sleeping on the tummy", "النوم على البطن", "child-safe-sleep"),
    item("children", 3, "rumour", "A newborn needs to drink water in hot weather.", "المولود يحتاج إلى شرب الماء في الطقس الحار.", "water for a newborn", "الماء للمولود", "child-newborn-care"),
    item("children", 4, "rumour", "Kohl in a newborn's eyes makes them bigger and stronger.", "الكحل في عيني المولود يكبّرهما ويقوّيهما.", "kohl in the eyes", "الكحل في العينين", "child-newborn-care"),
    item("children", 5, "fact", "Babies can start solid food at around six months.", "يبدأ الطفل الطعام الصلب في عمر ستة أشهر تقريبًا.", "starting solid food", "بدء الطعام الصلب", "child-starting-solids"),
    item("children", 6, "partly", "Honey is good for a baby's cough.", "العسل مفيد لسعال الرضيع.", "honey and cough", "العسل والسعال")
  ]),
  set("pregnancy", [
    item("pregnancy", 1, "rumour", "A pregnant woman must eat for two.", "يجب على الحامل أن تأكل عن شخصين.", "eating for two", "الأكل عن شخصين", "preg-nutrition-supplements"),
    item("pregnancy", 2, "rumour", "Heartburn in pregnancy means the baby will be born with a lot of hair.", "حرقة المعدة في الحمل تعني أن المولود سيكون كثيف الشعر.", "heartburn and hair", "حرقة المعدة والشعر", "preg-common-discomforts"),
    item("pregnancy", 3, "rumour", "The shape of the belly shows whether the baby is a boy or a girl.", "شكل البطن يكشف إن كان الجنين ولدًا أم بنتًا.", "the shape of the belly", "شكل البطن"),
    item("pregnancy", 4, "rumour", "Iron tablets harm the baby, so a pregnant woman should not take them.", "حبوب الحديد تضرّ الجنين ولا يجوز أن تأخذها الحامل.", "iron tablets", "حبوب الحديد", "preg-nutrition-supplements"),
    item("pregnancy", 5, "fact", "Folic acid before pregnancy helps protect the baby's spine.", "حمض الفوليك قبل الحمل يساعد على حماية العمود الفقري للجنين.", "folic acid", "حمض الفوليك", "preg-nutrition-supplements"),
    item("pregnancy", 6, "partly", "Coffee is completely forbidden in pregnancy.", "القهوة ممنوعة تمامًا في الحمل.", "coffee", "القهوة")
  ]),
  set("medicines", [
    item("medicines", 1, "rumour", "Antibiotics cure the common cold.", "المضاد الحيوي يشفي من الرشح.", "antibiotics and colds", "المضاد الحيوي والرشح"),
    item("medicines", 2, "rumour", "A breastfeeding mother must stop breastfeeding whenever she takes any medicine.", "يجب على المرضع أن توقف الرضاعة كلما أخذت أي دواء.", "medicines while breastfeeding", "الأدوية أثناء الرضاعة", "med-breastfeeding"),
    item("medicines", 3, "rumour", "Herbal remedies are always safe in pregnancy because they are natural.", "الأعشاب آمنة دائمًا في الحمل لأنها طبيعية.", "herbal remedies", "الأعشاب", "med-avoid"),
    item("medicines", 4, "rumour", "Medicine left over from an old illness can be used again for a new one.", "يمكن استعمال الدواء المتبقّي من مرض قديم لمرض جديد.", "left-over medicine", "الدواء المتبقّي", "med-principles"),
    item("medicines", 5, "fact", "Some medicines pass into breast milk.", "بعض الأدوية تنتقل إلى حليب الأم.", "medicines in breast milk", "الأدوية في حليب الأم", "med-breastfeeding"),
    item("medicines", 6, "partly", "Painkillers are harmful for period pain.", "المسكّنات مضرّة لألم الدورة الشهرية.", "painkillers for period pain", "المسكّنات لألم الدورة", "gyn-period-pain")
  ])
];

// A copy of the health library with the sample items in health.rumours, built exactly as the build tool builds them.
// buildRumours: the function of tools/build-health.mjs (passed in, so that this file imports nothing).
export function withRumours(health, buildRumours) {
  const sources = { ...((health && health.sources) || {}) };
  const topicIds = new Set(((health && health.topics) || []).map((t) => t.id));
  const built = buildRumours(sets.map((s) => ({ name: `fixture-${s.group}.json`, set: s })), { sources, topicIds });
  if (built.problems.length) throw new Error("the rumour fixture does not pass its own checks: " + built.problems.join("; "));
  return { ...(health || {}), sources, rumours: built.rumours };
}

export default sets;
