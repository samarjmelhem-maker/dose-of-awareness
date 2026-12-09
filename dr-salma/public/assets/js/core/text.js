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

/* ------------------------------------------------ ages and stages ------------------------------------------------ */

// Reads an age or a stage of pregnancy from everyday words, in both languages, including spoken Arabic forms
// («شهرين», «سنة ونص»). Used to keep the thread of a conversation; nothing read here is stored.

const NUM_EN = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90
};
const NUM_AR = {
  واحد: 1, واحده: 1, وحده: 1, اثنين: 2, اتنين: 2, ثنتين: 2, تنتين: 2, اثنان: 2, ثلاث: 3, ثلاثه: 3, تلات: 3, تلاته: 3, تلت: 3, اربع: 4, اربعه: 4,
  خمس: 5, خمسه: 5, ست: 6, سته: 6, سبع: 7, سبعه: 7, ثمان: 8, ثماني: 8, ثمانيه: 8, تمان: 8, تماني: 8, تمانيه: 8, تمن: 8, تسع: 9, تسعه: 9,
  عشر: 10, عشره: 10, احدعشر: 11, حدعش: 11, حداشر: 11, اثناعشر: 12, اثنعش: 12, اطنعش: 12, تنعش: 12, طنعش: 12, خمسطعش: 15, خمستعش: 15,
  ثمنطعش: 18, تمنطعش: 18, تمنتعش: 18, عشرين: 20, ثلاثين: 30, تلاتين: 30, اربعين: 40, خمسين: 50, ستين: 60, سبعين: 70, ثمانين: 80, تمانين: 80, تسعين: 90
};
const ORDINAL_AR = { اول: 1, اولي: 1, ثاني: 2, تاني: 2, ثانيه: 2, ثالث: 3, تالت: 3, رابع: 4, خامس: 5, سادس: 6, سابع: 7, ثامن: 8, تامن: 8, تاسع: 9 };
const ORDINAL_EN = { first: 1, "1st": 1, second: 2, "2nd": 2, third: 3, "3rd": 3, fourth: 4, "4th": 4, fifth: 5, "5th": 5, sixth: 6, "6th": 6, seventh: 7, "7th": 7, eighth: 8, "8th": 8, ninth: 9, "9th": 9 };

// unit word -> [months in one unit, count already carried by the word (the Arabic dual), kind]
const UNITS = {
  day: [1 / 30.4375, 0, "days"], days: [1 / 30.4375, 0, "days"],
  week: [12 / 52.1786, 0, "weeks"], weeks: [12 / 52.1786, 0, "weeks"], wk: [12 / 52.1786, 0, "weeks"], wks: [12 / 52.1786, 0, "weeks"],
  month: [1, 0, "months"], months: [1, 0, "months"], mo: [1, 0, "months"], mos: [1, 0, "months"], mth: [1, 0, "months"], mths: [1, 0, "months"],
  year: [12, 0, "years"], years: [12, 0, "years"], yr: [12, 0, "years"], yrs: [12, 0, "years"], yo: [12, 0, "years"],
  يوم: [1 / 30.4375, 0, "days"], ايام: [1 / 30.4375, 0, "days"], يومين: [1 / 30.4375, 2, "days"],
  اسبوع: [12 / 52.1786, 0, "weeks"], اسابيع: [12 / 52.1786, 0, "weeks"], اسبوعين: [12 / 52.1786, 2, "weeks"],
  شهر: [1, 0, "months"], شهور: [1, 0, "months"], اشهر: [1, 0, "months"], شهرين: [1, 2, "months"], شهرا: [1, 0, "months"],
  سنه: [12, 0, "years"], سنين: [12, 0, "years"], سنوات: [12, 0, "years"], سنتين: [12, 2, "years"],
  عام: [12, 0, "years"], اعوام: [12, 0, "years"], عامين: [12, 2, "years"]
};
const HALF_AR = new Set(["نص", "نصف", "ونص", "ونصف"]);
const SOFT = new Set(["about", "around", "almost", "nearly", "just", "only", "now", "تقريبا", "حوالي", "شي", "هو", "هي", "صار", "الان", "هلا", "هلق"]);
// Words that show a length of time or a point in time, not an age.
const NOT_AGE_BEFORE = new Set([
  "for", "every", "each", "in", "within", "last", "next", "past", "after", "before", "since", "per", "this", "over", "during", "than",
  "قبل", "من", "منذ", "بعد", "كل", "لمده", "مده", "خلال", "اخر", "صارله", "صارلو", "صارلها", "صارلي", "هاي", "هذه", "هاد", "هذا", "بكل", "وكل", "لكل"
]);
const NOT_AGE_AFTER = new Set(["ago", "pregnant", "later", "apart", "حامل", "ماضي", "ماضيه", "فايت", "فايته", "جاي", "جايه", "قادم", "قادمه", "حمل"]);
const AGE_CUE_BEFORE = /^(aged?|is|hes|shes|he's|she's|turned|turning|at|whos|who's|was|of|عمر\S*|وعمر\S*|ابن|بنت|بعمر|كمل\S*|مكمل\S*|طبق\S*|مطبق\S*|بلغ\S*|صار\S*)$/;
const PERSON = /^(baby|babies|infant|newborn|son|daughter|child|children|kid|kids|toddler|boy|girl|twins?|he|she|mother|father|mum|mom|dad|grandmother|grandfather|grandma|grandpa|wife|husband|sister|brother|i|im|i'm|ابني|بنتي|ابنتي|ولدي|طفلي|طفلتي|طفل|طفله|رضيع\S*|بيبي|البيبي|مولود\S*|ولادي|اولادي|بناتي|امي|ابوي|ابي|والدي|والدتي|جدتي|جدي|ستي|سيدي|زوجي|زوجتي|اختي|اخوي|اخي|انا)$/;
const SCHEDULE_HINT = /vaccin|shot|jab|immuni[sz]|schedule|visit|dose|due|given|مطعوم|مطاعيم|طعم|لقاح|تطعيم|ابره|جرع|زياره|موعد|جدول|يعطي|بياخد|بتاخد|ياخذ/;
const VISIT_WORD = /^(visit|appointment|check|checkup|vaccin\w*|shots?|jabs?|doses?|immuni[sz]ations?)$/;

function words(text, lang) {
  const flat = lang === "ar" ? normalizeAr(text) : normalizeEn(text).replace(/[']/g, "");
  return flat
    .replace(/(\d)\.(?!\d)/g, "$1 ")
    .replace(/(^|[^\d])\.+/g, "$1 ")
    .replace(/(\d)([a-z؀-ۿ])/g, "$1 $2")
    .replace(/-/g, " ")
    .split(" ")
    .filter(Boolean);
}
const numberOf = (w) => (/^\d+(\.\d+)?$/.test(w) ? Number(w) : w in NUM_EN ? NUM_EN[w] : w in NUM_AR ? NUM_AR[w] : null);
const unitOf = (w) => UNITS[w] || (w.length > 3 && /^(ال|لل|بال)/.test(w) ? UNITS[w.replace(/^(ال|لل|بال)/, "")] : null) || (/^[وبل]/.test(w) && w.length > 3 ? UNITS[w.slice(1)] : null);

// The stage of a pregnancy the person names: { week?, month?, trimester? } or null.
export function readPregnancy(text, lang) {
  const l = lang || detectLang(text);
  const s = " " + words(text, l).join(" ") + " ";
  const out = {};
  let m;
  if (l === "ar") {
    if (!/ (حامل|حمل\S*|الحمل|بالحمل|حبلي) /.test(s)) return null;
    if ((m = s.match(/ (?:ال|بال|لل)?اسبوع (?:ال)?(\d{1,2}) /)) || (m = s.match(/ (\d{1,2}) (?:اسبوع|اسابيع) /))) out.week = Number(m[1]);
    else if ((m = s.match(/ (?:ال|بال|لل|ب)?شهر\S* (?:ال)?(\d|[ء-ي]+) /)) && (/^\d$/.test(m[1]) || ORDINAL_AR[m[1]])) out.month = /^\d$/.test(m[1]) ? Number(m[1]) : ORDINAL_AR[m[1]];
    else if ((m = s.match(/ (\d|[ء-ي]+) (?:شهور|اشهر|شهر) /)) && (/^\d$/.test(m[1]) || NUM_AR[m[1]] <= 9)) out.month = /^\d$/.test(m[1]) ? Number(m[1]) : NUM_AR[m[1]];
    else if (/ شهرين /.test(s)) out.month = 2;
    if ((m = s.match(/ (?:ال)?ثلث (?:ال)?(اول|ثاني|تاني|ثالث|تالت|اخير) /))) out.trimester = m[1] === "اخير" ? 3 : ORDINAL_AR[m[1]];
    else if (/ (اول|بدايه|ببدايه|باول) (ال)?حمل\S* /.test(s)) out.trimester = 1;
    else if (/ (اخر|نهايه|باخر|بنهايه) (ال)?حمل\S* /.test(s)) out.trimester = 3;
  } else {
    if (!/ (pregnan\w*|expecting|gestation|trimester) /.test(s)) return null;
    if ((m = s.match(/ (\d{1,2}) (?:weeks?|wks?) /)) || (m = s.match(/ week (\d{1,2}) /))) out.week = Number(m[1]);
    else if ((m = s.match(/ (\d|[a-z]+) months? /)) && (/^\d$/.test(m[1]) || (NUM_EN[m[1]] <= 9 && m[1] !== "a" && m[1] !== "an"))) out.month = /^\d$/.test(m[1]) ? Number(m[1]) : NUM_EN[m[1]];
    else if ((m = s.match(/ (\w+) month of /)) && ORDINAL_EN[m[1]]) out.month = ORDINAL_EN[m[1]];
    if ((m = s.match(/ (first|second|third|1st|2nd|3rd|last) trimester /))) out.trimester = m[1] === "last" ? 3 : ORDINAL_EN[m[1]];
    else if (/ early (in )?(my |the |her )?pregnan/.test(s)) out.trimester = 1;
    else if (/ late (in )?(my |the |her )?pregnan/.test(s)) out.trimester = 3;
  }
  if (out.week != null && (out.week < 1 || out.week > 43)) delete out.week;
  if (out.month != null && (out.month < 1 || out.month > 9)) delete out.month;
  if (!out.trimester && out.week) out.trimester = out.week <= 13 ? 1 : out.week <= 27 ? 2 : 3;
  if (!out.trimester && out.month) out.trimester = out.month <= 3 ? 1 : out.month <= 6 ? 2 : 3;
  return Object.keys(out).length ? out : null;
}

// The age a sentence names: { months, kind: "newborn" | "days" | "weeks" | "months" | "years" | "school" } or null.
// Lengths of time ("for two days", «قبل شهرين», "every year") and stages of pregnancy are not ages.
export function readAge(text, lang) {
  const l = lang || detectLang(text);
  const w = words(text, l);
  if (!w.length) return null;
  const flat = " " + w.join(" ") + " ";
  const pregnancy = readPregnancy(text, l);
  const hinted = SCHEDULE_HINT.test(flat);
  const found = [];
  for (let i = 0; i < w.length; i++) {
    const unit = unitOf(w[i]);
    if (!unit) continue;
    let [factor, carried, kind] = unit;
    let at = i - 1; // the word that carries the number
    let n = null;
    let half = 0;
    if (carried) {
      n = carried;
      // «3 شهرين» is not said; a number before a dual is ignored
      at = i - 1;
      if (at >= 0 && numberOf(w[at]) != null) at--;
    } else {
      // "one and a half years", "a year", "3 months"
      if (at >= 3 && w[at] === "half" && w[at - 1] === "a" && w[at - 2] === "and" && numberOf(w[at - 3]) != null) {
        n = numberOf(w[at - 3]);
        half = 0.5;
        at -= 4;
      } else if (at >= 0 && numberOf(w[at]) != null) {
        n = numberOf(w[at]);
        at--;
      }
    }
    // "… and a half", «… ونص»
    let end = i + 1;
    if (w[end] === "and" && w[end + 1] === "a" && w[end + 2] === "half") {
      half = 0.5;
      end += 3;
    } else if (HALF_AR.has(w[end])) {
      half = 0.5;
      end += 1;
    } else if (w[end] === "و" && HALF_AR.has(w[end + 1])) {
      half = 0.5;
      end += 2;
    }
    while (at >= 0 && SOFT.has(w[at])) at--;
    const before = at >= 0 ? w[at] : "";
    const after = w[end] || "";
    const long = kind === "months" || kind === "years";
    // "vaccines for 18 months" names an age; "coughing for 18 months" names a length of time
    const forAge = before === "for" && long && at > 0 && SCHEDULE_HINT.test(w[at - 1]);
    if ((NOT_AGE_BEFORE.has(before) && !forAge) || NOT_AGE_AFTER.has(after)) continue;
    if (pregnancy && (kind === "weeks" || (kind === "months" && pregnancy.month != null && (n == null || n === pregnancy.month)))) continue;
    const old = after === "old" || after === "olds";
    const personAfter = PERSON.test(after) || (old && PERSON.test(w[end + 1] || ""));
    const cue = AGE_CUE_BEFORE.test(before) || PERSON.test(before);
    const glued = /^(ال|لل|بال|ب|ل)/.test(w[i]) && !UNITS[w[i]]; // «مطعوم الشهرين», «مطاعيم ال 9 شهور»
    if (n == null) {
      // a bare unit counts as one only where an age is clearly meant: «عمره شهر», "at one year" is covered above
      if (!(cue && before !== "is" && before !== "was" && before !== "of") && !(glued && hinted) && !old) continue;
      n = 1;
    }
    const sure =
      old ||
      personAfter ||
      forAge ||
      (long && (before === "at" || VISIT_WORD.test(after))) ||
      (cue && !(/^(is|was|of|at)$/.test(before) && !hinted && !w.some((x) => PERSON.test(x)))) ||
      (long && hinted && (glued || before === "ال" || /^(عمر|على|في|ع|ل|ب)$/.test(before)));
    if (!sure) continue;
    let months = (n + half) * factor;
    // "a year and 3 months", «سنة وشهرين», «سنة و 3 شهور»
    if (kind === "years") {
      let j = end;
      if (w[j] === "and" || w[j] === "و") j++;
      const extraUnit = unitOf(w[j + 1] || "");
      const dualUnit = unitOf(w[j] || "");
      if (numberOf(w[j] || "") != null && extraUnit && extraUnit[2] === "months") months += numberOf(w[j]);
      else if (dualUnit && dualUnit[2] === "months" && j > end - 1 && (dualUnit[1] || /^و/.test(w[j]))) months += dualUnit[1] || 1;
    }
    found.push({ months: Math.round(months * 100) / 100, kind });
  }
  // an age said as a bare number of years: "my mother is 70", «عمرها 70»
  let m;
  if (l === "en" && (m = flat.match(/ (?:is|am|im|aged|turned|turning) (\d{2,3}) (?!(?:weeks?|wks?|months?|days?|kg|mg|ml|percent|degrees?|c|f|minutes?|hours?) )/))) {
    const years = Number(m[1]);
    if (years >= 12 && years <= 110 && !/ (temperature|fever|weighs?|weight) /.test(flat)) found.push({ months: years * 12, kind: "years" });
  }
  if (l === "ar" && (m = flat.match(/ و?عمر\S* (\d{1,3}) (?!(?:شهر|شهور|اشهر|اسبوع|اسابيع|يوم|ايام|سنه|سنين|سنوات) )/))) {
    const years = Number(m[1]);
    if (years >= 1 && years <= 110) found.push({ months: years * 12, kind: "years" });
  }
  if (found.length) return found.reduce((a, b) => (b.months < a.months ? b : a));
  if (l === "ar") {
    if (/ (حديث\S* (ال)?ولاده|مولود\S* جديد\S*|عند (ال)?ولاده|بعد (ال)?ولاده مباشره|اول زياره) /.test(flat)) return { months: 0, kind: "newborn" };
    if (/ ((دخول|سن|عمر|بدايه) (ال)?مدرسه|(ال)?صف (ال)?(اول|عاشر)|مطاعيم (ال)?مدرس\S*|مطعوم (ال)?مدرس\S*) /.test(flat)) return { months: 72, kind: "school" };
  } else {
    if (/ (newborns?|new born|just born|at birth|birth dose|first visit) /.test(flat)) return { months: 0, kind: "newborn" };
    if (/ (school (entry|age|years?|vaccines?|shots?)|start(s|ing|ed)? school|(first|1st|tenth|10th) grade|grade (1|one|10|ten)) /.test(flat)) return { months: 72, kind: "school" };
  }
  return null;
}

// Cuts a reviewed text into its sentences, each kept exactly as written.
export function sentences(text) {
  const out = [];
  let rest = String(text || "").trim();
  const cut = /([.!?؟…]+["”»)]?)(\s+)(?=[A-Z"“«(؀-ۿ\d])/;
  for (;;) {
    const m = cut.exec(rest);
    if (!m) break;
    const end = m.index + m[1].length;
    // "38.5", "e.g. x" and single initials do not end a sentence
    const head = rest.slice(0, end);
    if (/\b(?:e\.g|i\.e|vs|Dr|approx)\.$/.test(head)) {
      const next = cut.exec(rest.slice(end + m[2].length));
      if (!next) break;
      const stop = end + m[2].length + next.index + next[1].length;
      out.push(rest.slice(0, stop));
      rest = rest.slice(stop).trim();
      continue;
    }
    out.push(head);
    rest = rest.slice(end).trim();
  }
  if (rest) out.push(rest);
  return out;
}
