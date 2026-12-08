// Text helpers shared by the safety check and the search over the reviewed answers.
// No page access and no network: the same file runs in the browser and in the checks.

const AR_RANGE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/g;
const LATIN_RANGE = /[A-Za-z]/g;
const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g;
const TATWEEL = /ـ/g;
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

// Which language is this sentence mostly written in? Returns "ar" or "en".
export function detectLang(text, fallback = "ar") {
  const s = String(text || "");
  const ar = (s.match(AR_RANGE) || []).length;
  const en = (s.match(LATIN_RANGE) || []).length;
  if (!ar && !en) return fallback;
  return ar >= en ? "ar" : "en";
}

// Arabic-Indic and Persian digits become 0-9; the Arabic decimal comma becomes a dot.
export function westernDigits(text) {
  return String(text || "")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/(\d)[٫,](\d)/g, "$1.$2");
}

// Folds the spelling differences that do not change meaning, so that
// «أنفلونزا», «انفلونزا» and «الإنفلونزا» can be matched to each other.
export function normalizeAr(text) {
  return westernDigits(text)
    .normalize("NFKC")
    .replace(TASHKEEL, "")
    .replace(TATWEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/گ/g, "ك")
    .replace(/[^ء-ي0-9a-zA-Z.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function normalizeEn(text) {
  return westernDigits(text)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9.'\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalize(text, lang) {
  return (lang || detectLang(text)) === "ar" ? normalizeAr(text) : normalizeEn(text);
}

const STOP_EN = new Set(
  ("a an the and or but if then so of to in on at for from by with about as is are was were be been being am do does did " +
    "i me my we our you your he she it they them this that these those there here what which who whom when where why how " +
    "can could should would will shall may might must have has had not no yes very just also too than into over under " +
    "please tell know want need get got").split(" ")
);

const STOP_AR = new Set(
  ("في من على الى عن مع هل ما ماذا متى اين كيف لماذا ليش شو هو هي هم انا انت انتي نحن هذا هذه ذلك تلك التي الذي " +
    "ان او و ثم لكن بس اذا لو قد كان كانت يكون تكون عند عندي عنده عندها لي له لها لنا كل اي يا لا نعم مش ليس " +
    "بدي اريد ممكن لازم يعني كمان ايضا جدا فقط حتى بعد قبل").split(" ")
);

// Removes the Arabic article and the single-letter prefixes glued to a word (و، ب، ل، ف، ك).
export function stemAr(word) {
  let w = word;
  if (w.length > 4 && /^(وال|بال|كال|فال|لل)/.test(w)) w = w.replace(/^(وال|بال|كال|فال|لل)/, "");
  else if (w.length > 3 && w.startsWith("ال")) w = w.slice(2);
  else if (w.length > 4 && /^[وبلفك]/.test(w) && !/^(بعد|بين|لقاح|لكن|كان|كيف|كل|فقط|فيروس|فحص|ولاده|ولد|وزن|وقت|وجع|ورم|بطن|بنت|لسان|لبن|كبد|كحه|فم)/.test(w)) w = w.slice(1);
  if (w.length > 4 && /(ات|ين|ون|ها|هم|كم|نا)$/.test(w)) w = w.slice(0, -2);
  return w;
}

// Light English stemming: plurals and the commonest endings only.
export function stemEn(word) {
  let w = word.replace(/^'+|'+$/g, "").replace(/'s$/, "");
  if (w.length > 5 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("es") && /(s|x|z|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is")) return w.slice(0, -1);
  return w;
}

// Words worth matching on, already normalised and stemmed.
export function tokens(text, lang) {
  const language = lang || detectLang(text);
  if (language === "ar") {
    return normalizeAr(text)
      .split(" ")
      .filter((w) => w && !STOP_AR.has(w))
      .map(stemAr)
      .filter((w) => w.length > 1 && !STOP_AR.has(w));
  }
  return normalizeEn(text)
    .split(/[\s-]+/)
    .filter((w) => w && !STOP_EN.has(w))
    .map(stemEn)
    .filter((w) => w.length > 1);
}

// Every number written in the sentence, in order (for ages and temperatures).
export function numbers(text) {
  return (westernDigits(text).match(/\d+(?:\.\d+)?/g) || []).map(Number);
}
