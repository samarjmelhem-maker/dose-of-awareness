// TEST ONLY. Sample health topics for the automatic checks of the library screens.
// What it does: gives the checks a small health library with the same shape as public/assets/data/health.js,
// so the screens can be tried before the real topics are written and reviewed.
// Nothing here is health information: every sentence is a stand-in that says so. This file is never copied
// into public/ and is never shown to the public.

const GATHERED = "2026-12-09";

const SOURCES = {
  "H-TEST-GUIDE": { id: "H-TEST-GUIDE", title: "Sample guideline used by the automatic checks", publisher: "Sample Health Organization", url: "https://example.org/sample-guideline", year: 2026, jurisdiction: "GLOBAL", kind: "who-guidance" },
  "H-TEST-JORDAN": { id: "H-TEST-JORDAN", title: "Sample national leaflet used by the automatic checks", publisher: "Sample Ministry of Health", url: "https://example.org/sample-leaflet", year: 2025, jurisdiction: "JO", kind: "national-policy" },
  "H-TEST-STUDY": { id: "H-TEST-STUDY", title: "Sample study used by the automatic checks", publisher: "Sample Journal of Testing", url: "https://example.org/sample-study", year: 2024, jurisdiction: "OTHER", kind: "clinical-evidence" }
};

const SECTION_TITLES = {
  what: { en: "What it is", ar: "ما هو" },
  signs: { en: "Signs to notice", ar: "علامات تُلاحَظ" },
  care: { en: "Everyday care", ar: "العناية اليومية" },
  prevent: { en: "Prevention", ar: "الوقاية" },
  medicines: { en: "About medicines", ar: "عن الأدوية" },
  ask: { en: "What to ask at the visit", ar: "ما يُسأل عنه في الزيارة" },
  myths: { en: "Things people say", ar: "ما يقوله الناس" },
  doctor: { en: "When to see a doctor", ar: "متى تُراجَع الطبيبة" },
  urgent: { en: "Go for care now", ar: "علامات تستدعي رعاية فورية" }
};

const ORDINAL_AR = ["الأولى", "الثانية", "الثالثة", "الرابعة"];

function point(key, n, src) {
  const title = SECTION_TITLES[key];
  return {
    en: `Sample point ${n} under "${title.en}". It stands in for one reviewed sentence of about this length, so the page can be checked.`,
    ar: `النقطة التجريبية ${ORDINAL_AR[n - 1]} تحت «${title.ar}». تقوم مقام جملة مراجَعة بهذا الطول تقريبًا، ليُفحَص شكل الصفحة.`,
    src
  };
}

function section(key, count, sources) {
  const points = [];
  for (let n = 1; n <= count; n++) points.push(point(key, n, [sources[(n - 1) % sources.length]]));
  return { key, title: SECTION_TITLES[key], points };
}

function topic({ id, group, en, ar, keys, keywords, sources }) {
  return {
    id,
    group,
    title: { en: `Sample topic: ${en}`, ar: `موضوع تجريبي: ${ar}` },
    summary: {
      en: `This is a sample summary for the checks of the library screens. It is about ${en} in name only and says nothing true or false about health. A real summary gives the main idea in a few plain sentences.`,
      ar: `هذه خلاصة تجريبية لفحص شاشات المكتبة. عنوانها «${ar}» بالاسم فقط، ولا تقول شيئًا صحيحًا أو خاطئًا عن الصحة. الخلاصة الحقيقية تعطي الفكرة الأساسية بجمل قليلة وبسيطة.`
    },
    keywords,
    sections: keys.map(([key, count]) => section(key, count, sources)),
    sources: sources.map((sid) => SOURCES[sid]),
    review: { status: "pending", gathered: GATHERED }
  };
}

const topics = [
  topic({
    id: "sample-first-visit", group: "pregnancy", en: "the first pregnancy visit", ar: "أول زيارة في الحمل",
    keys: [["what", 3], ["signs", 2], ["care", 3], ["ask", 2], ["doctor", 3], ["urgent", 2]],
    keywords: {
      en: ["sample booking appointment", "sample first antenatal visit", "sample pregnancy check", "sample midwife visit", "sample early pregnancy"],
      ar: ["موضوع تجريبي زيارة الحمل الأولى", "تجريبي متابعة الحمل", "تجريبي فحص الحمل", "تجريبي عيادة الحوامل", "تجريبي بداية الحمل"]
    },
    sources: ["H-TEST-GUIDE", "H-TEST-JORDAN", "H-TEST-STUDY"]
  }),
  topic({
    id: "sample-rest-and-food", group: "pregnancy", en: "rest and food in pregnancy", ar: "الراحة والغذاء في الحمل",
    keys: [["what", 3], ["care", 4], ["prevent", 3], ["doctor", 2]],
    keywords: {
      en: ["sample pregnancy meals", "sample rest in pregnancy", "sample healthy plate", "sample pregnancy sleep", "sample pregnancy walking"],
      ar: ["موضوع تجريبي غذاء الحامل", "تجريبي راحة الحامل", "تجريبي وجبات الحامل", "تجريبي نوم الحامل", "تجريبي مشي الحامل"]
    },
    sources: ["H-TEST-GUIDE", "H-TEST-JORDAN"]
  }),
  topic({
    id: "sample-asking-the-pharmacist", group: "medicines", en: "asking the pharmacist while breastfeeding", ar: "سؤال الصيدلاني أثناء الرضاعة",
    keys: [["what", 3], ["medicines", 3], ["ask", 3], ["myths", 2], ["doctor", 2]],
    keywords: {
      en: ["sample pharmacist question", "sample breastfeeding medicine", "sample medicine leaflet", "sample pharmacy counter", "sample nursing mother medicine"],
      ar: ["موضوع تجريبي سؤال الصيدلاني", "تجريبي دواء المرضع", "تجريبي نشرة الدواء", "تجريبي الصيدلية", "تجريبي دواء أثناء الرضاعة"]
    },
    sources: ["H-TEST-GUIDE", "H-TEST-STUDY"]
  }),
  topic({
    id: "sample-period-diary", group: "gyn", en: "keeping a period diary", ar: "تدوين مواعيد الدورة الشهرية",
    keys: [["what", 3], ["signs", 3], ["care", 2], ["ask", 2], ["doctor", 3]],
    keywords: {
      en: ["sample period diary", "sample cycle calendar", "sample menstrual notes", "sample monthly cycle", "sample cycle tracking"],
      ar: ["موضوع تجريبي دفتر الدورة", "تجريبي تقويم الدورة", "تجريبي مواعيد الدورة", "تجريبي الدورة الشهرية", "تجريبي متابعة الدورة"]
    },
    sources: ["H-TEST-JORDAN", "H-TEST-STUDY"]
  }),
  topic({
    id: "sample-winter-cough", group: "diseases", en: "a winter cough in the family", ar: "سعال الشتاء في البيت",
    keys: [["what", 3], ["signs", 2], ["prevent", 3], ["care", 2], ["urgent", 3]],
    keywords: {
      en: ["sample household cough", "sample winter cough", "sample family cold", "sample coughing child", "sample seasonal cough"],
      ar: ["موضوع تجريبي سعال البيت", "تجريبي سعال الشتاء", "تجريبي رشح العائلة", "تجريبي طفل يسعل", "تجريبي سعال موسمي"]
    },
    sources: ["H-TEST-GUIDE", "H-TEST-JORDAN", "H-TEST-STUDY"]
  })
];

const used = new Set();
for (const item of topics) for (const s of item.sources) used.add(s.id);

export const health = {
  fixture: true,
  groups: [
    { id: "pregnancy", title: { en: "Pregnancy care", ar: "رعاية الحمل" }, blurb: { en: "Visits, warning signs and everyday care, from the first weeks to after the birth.", ar: "الزيارات وعلامات الخطر والعناية اليومية، من الأسابيع الأولى إلى ما بعد الولادة." } },
    { id: "medicines", title: { en: "Medicines in pregnancy and breastfeeding", ar: "الأدوية في الحمل والرضاعة" }, blurb: { en: "What to ask the pharmacist or doctor before taking a medicine.", ar: "ما الذي يُسأل عنه الصيدلي أو الطبيب قبل أخذ أي دواء." } },
    { id: "gyn", title: { en: "Women's health", ar: "صحة المرأة" }, blurb: { en: "Common conditions, screening and when to see a doctor.", ar: "حالات شائعة، والفحص المبكر، ومتى تُراجَع الطبيبة." } },
    { id: "diseases", title: { en: "Infections and diseases", ar: "العدوى والأمراض" }, blurb: { en: "The illnesses behind the vaccines: how they spread, their signs and how to prevent them.", ar: "الأمراض التي تحمي منها المطاعيم: كيف تنتقل، وما علاماتها، وكيف نتّقيها." } }
  ],
  topics,
  sources: Object.fromEntries(Object.keys(SOURCES).filter((id) => used.has(id)).sort().map((id) => [id, SOURCES[id]]))
};

export const healthFixture = health;
export default health;
