// A small stand-in for public/assets/js/core/safety.js, used by tools/test-api.mjs ONLY while the real
// safety check is not on disk. It follows the same interface and knows a handful of phrases. Never shipped.
const NOW = [
  /can'?t breathe|cannot breathe|trouble breathing|tongue is swelling|throat is swelling/i,
  /مش قادر(ه|ة)? (ا|أ)تنفس|لساني عم ينتفخ|نفسي مقطوع/
];
const NOT_NOW = [/\b(no|not|never|without) (any )?(trouble|problem)/i, /last (year|month|week)/i, /what if/i, /ما صار|السنة الماضية|شو بصير (اذا|إذا)/];

export function assess(text, { lang = "ar" } = {}) {
  const s = String(text || "");
  const hit = NOW.some((re) => re.test(s)) && !NOT_NOW.some((re) => re.test(s));
  return { level: hit ? "emergency" : "routine", rule: hit ? "airway" : null, tense: hit ? "present" : "unclear", lang, cardIds: hit ? ["R18"] : [], matched: [] };
}

export function emergencyReply(assessment, { lang = "ar", country = "" } = {}) {
  const number = country === "JO" ? "911" : null;
  const text = lang === "en"
    ? `This needs emergency help now. Call ${number || "your local emergency number"} now.`
    : `هذه حالة تحتاج مساعدة طارئة الآن. الاتصال ${number ? "بالرقم " + number : "برقم الطوارئ في بلدك"} الآن.`;
  return { text, number, sources: ["C06"] };
}
