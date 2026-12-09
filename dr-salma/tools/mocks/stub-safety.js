// TEST ONLY. Never shipped: this file lives outside public/.
// What it does: a very small stand-in for core/safety.js, used by tools/test-core.mjs ONLY while the real file is
//   not on disk. It knows a handful of phrases and nothing else; it is not a safety check and must never be published.
const NOW = /(can ?not|can't|cannot) breathe|tongue is swelling|مش قادر(ه|ة)? (ا|أ)تنفس|لساني عم ينتفخ/i;
const NOT_NOW = /\b(no|not|never|last year|what if|had no)\b|ما صار|السنة الماضية|شو بصير (إذا|اذا)/i;

export function assess(text, { lang = "ar" } = {}) {
  const s = String(text || "");
  const hit = NOW.test(s) && !NOT_NOW.test(s);
  return { level: hit ? "emergency" : "routine", rule: hit ? "airway" : null, tense: hit ? "present" : "unclear", lang, cardIds: [], matched: [] };
}

export function emergencyReply(assessment, { lang = "ar", country = "" } = {}) {
  const number = country === "JO" ? "911" : null;
  const text = lang === "en"
    ? `This may be an emergency. Call ${number || "your local emergency number"} now.`
    : `قد تكون هذه حالة طارئة. الاتصال الآن بـ${number || "رقم الطوارئ في بلدك"}.`;
  return { text, number, sources: [] };
}
