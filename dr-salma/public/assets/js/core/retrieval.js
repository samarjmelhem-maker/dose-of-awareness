// Finds the reviewed answer that fits a question.
//
// What it does: turns a typed or spoken question into search words, folds everyday names,
// Levantine wording and common misspellings into one idea (kb.concepts), and scores every
// reviewed answer (kb.cards) and every health topic (health.topics) against it.
// The rumour-or-fact items (health.rumours and the older statements in kb.mythfact) are
// searchable too, when asked for: a typed claim ("is it true that…", «سمعت أن…», or the
// claim itself) finds its correction.
// It also spots the few questions that need one clarifying question first, picks the
// paragraphs that ground a longer answer, works out which sources stand behind a reply,
// and notices a vaccine subject that belongs to the campaign's other doctor.
//
// What it costs: nothing. Everything runs on the device; no page access and no network.
//
// Use:
//   const index = createIndex(kb, health);                 // all at once (about a quarter of a second on a laptop)
//   const index = await createIndexAsync(kb, health);      // the same index, built in short slices in the background
//   const build = createIndexSteps(kb, health);            // build.index exists at once; build.step(ms) does a slice
//   A search over an index that is still being built finishes it first, so results never differ.
//   best(index, "هل مطعوم الإنفلونزا يسبّب الإنفلونزا؟", { lang: "ar" })
//     -> { type: "card", card, score, coverage, confident } or null
//   search(index, "is it true that …", { rumours: true })   // also { type: "rumour", rumour, score, hits }
//   search(index, "…", { type: "rumour" })                  // the rumour-or-fact items only (for a search box)
//   Rumours are left out unless asked for, so that a caller written for answers and topics gets only those.

import { detectLang, normalizeAr, normalizeEn, tokens } from "./text.js";

// How much a search word counts, by the role of its idea in kb.concepts.
const ROLE_WEIGHT = { generic: 0.1, person: 0.45, weak: 0.5, topic: 1 };
// How much a match counts, by where the word sits in an answer.
const FIELD = { keyword: 3, chip: 3, title: 2, summary: 1.5, text: 1 };
const PHRASE_BONUS = 1.5;
const UNKNOWN_WEIGHT = 0.75;
const EXACT_BUTTON = 1000;
// An answer is given without asking the AI only when the question is well covered
// and clearly ahead of the next candidate.
const CONFIDENT_COVERAGE = 0.42;
const CONFIDENT_LEAD = 1.08;
const TIE = 0.05;
// A rumour-or-fact item competes with the answers and topics only when the question states most of its claim.
const CLAIM_SHARE = 0.6;
// Each everyday phrasing of an item (its keywords) speaks for it too. A question states an item when it is near one
// of its phrasings, counting the words they share and the pieces of words they share (so that «بيكبّرهن» meets «يكبر»
// and "vacine" meets "vaccine"): near enough, and nearer than to any phrasing of another answer or topic; put as
// hearsay ("my mother says…", «بقولوا…»), a lower closeness is enough and the answers and topics are not compared.
const NEAR = 0.4;
const NEAR_HEARD = 0.2;
// Put as hearsay and less near than NEAR, a phrasing must also hold this share of the question's own words (by
// weight), so that a claim about something else that only shares "fever" or "baby" is not taken for it. Arabic
// words take more forms, so a smaller share is asked of them.
const NEAR_HELD = { en: 0.2, ar: 0.1 };
const NEAR_SLICE = 60; // phrasings made ready between two pauses of the build, so that the page keeps breathing
const NEAR_WORDS = 0.3; // the part of the closeness that comes from whole words; the rest comes from pieces of words
const NEAR_TOP = 3; // items are ranked by their three nearest phrasings
const GRAM = 3; // a piece of a word is three letters long
const GRAM_IDEA = 2; // a named idea (flu, measles) counts as much as two pieces of a word
// Such an item comes before a health topic that fits about as well; more so when the question is put as hearsay,
// and before the topic it belongs to. A reviewed vaccine answer still comes first when the two fit equally well.
// A question near an item's phrasings must also speak of the item's subject: of the question's words that some item
// holds, the rarest among the items (herbs, vitamins, «سنان») must be the item's own, or the item must hold this share
// of them (weighed by how rare each is among the items). So a claim about herbs in pregnancy is never answered with
// the correction about vaccines in pregnancy because the two share "pregnant". Put as hearsay and less near than
// NEAR, an item must hold this share whatever it holds of the rarest word.
const SUBJECT_SHARE = 0.5;
// Among the items near enough, the one that leads is ranked by its closeness plus this much of its share of the subject.
const SUBJECT_RANK = 0.4;
// ... and this much of the share of its own claim the question names, so that of two items on one subject the one
// whose claim is put leads ("any medicine harms the baby" before "medicines in breastfeeding").
const NAMED_RANK = 0.2;
// An item that is about as near to the question as a reviewed answer or a topic is (no more than SUBJECT_WINDOW less
// near) still comes first when it holds this much more of the question's subject than the answer's question button
// and keywords, or the topic's title and keywords, do.
const SUBJECT_EDGE = 0.15;
const SUBJECT_WINDOW = 0.15;
// How much nearer an item that misses one of its core ideas must be to lead over one that names them all.
const FULL_WINDOW = 0.3;
// The other way round, the question must name this much of the subject of the item's statement or of one of its
// phrasings (weighed by rarity among the items), so that "is a pacifier all right?" is not read as "honey on the
// pacifier calms the baby". Put plainly it must also name every idea that nearly all the item's phrasings name (at
// least CORE_SHARE of them: the vaccine, for "a baby with a cold cannot have his vaccine").
const CLAIM_NAMED = { plain: 0.5, heard: 0.3 };
const CORE_SHARE = 0.75;
// Ideas that never name a subject ("take", an age).
// how many items a subject word held by none counts as, when its rarity is weighed
const UNHELD = 0.5;
const SUBJECT_SKIP = new Set(["take", "age"]);
const RUMOUR_LIFT = 1.15;
const HEARSAY_LIFT = 1.2;
const OWN_TOPIC_LIFT = 1.5;

const CONCEPT_PREFIX = "zz";
const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
const EDGE = "(^|[\\s،؛.!؟\"«(])";
const END = "(?=$|[\\s،؛.!؟\"»)])";

// «عمرة» (Umrah, a journey) and «عمره» (his age) become the same letters once the spelling
// is folded, so the journey is recognised here, before folding: the word written with «ة»,
// the word with the article, or the word after a verb of travelling.
const UMRAH_PATTERNS = [
  new RegExp(`${EDGE}(?:و|ف)?(?:ال|لل|بال)عمر[ةه]${END}`, "g"),
  new RegExp(`${EDGE}(?:و|ل|ب)?عمرة${END}`, "g"),
  new RegExp(`${EDGE}((?:رايح|رايحه|رايحة|رايحين|طالع|طالعه|طالعة|طالعين|نطلع|اطلع|أطلع|نروح|اروح|أروح|مسافر|مسافره|مسافرة|مسافرين|رحلة|رحله|اداء|أداء|موسم|مناسك|نعتمر|اعتمر|أعتمر)\\s+(?:على\\s+|ع\\s+)?)عمره${END}`, "g"),
];

function markUmrah(text) {
  let s = String(text || "").replace(TASHKEEL, "");
  s = s.replace(UMRAH_PATTERNS[0], `$1 ${CONCEPT_PREFIX}travel `);
  s = s.replace(UMRAH_PATTERNS[1], `$1 ${CONCEPT_PREFIX}travel `);
  s = s.replace(UMRAH_PATTERNS[2], `$1$2 ${CONCEPT_PREFIX}travel `);
  return s;
}

// A woman who gives her own age as between 40 and 55 ("I'm 47", "pregnant at 46", «عمري 46», «بعمر خمسة وأربعين») is
// near the menopause: the idea is added beside the words, so that her question meets the claims about that time of
// life rather than those about girls. Read on the folded spelling; a number followed by a unit (weeks, degrees) is not
// an age.
const MIDLIFE = {
  en: /\b((?:i'?m|i am|aged?|turned|turning|she'?s|she is|woman of|(?:pregnant|pregnancy|conceived?|conceive|baby|babies|period|periods|child|children) at)\s+(?:4\d|5[0-5]))(?:\s+years?(?:\s+old)?)?\b(?!\.\d|\s*(?:weeks?|wks?|days?|months?|kg|kilos?|degrees?|c\b|cm|mm|ml|mg|minutes?|hours?|%))/g,
  ar: /(^|\s)((?:و|ب)?(?:عمري|عمرها|بعمر|سني|سنها)\s+(?:4\d|5[0-5]|(?:\S+\s+)?و?(?:اربعين|خمسين)))(?=\s|$)(?!\s*(?:اسبوع|اسابيع|يوم|ايام|شهر|اشهر|درجه))/g,
};

// A woman who says how far along she is ("I'm 30 weeks", «وأنا بالشهر السابع») is pregnant, though she may not say so.
const CARRYING = {
  en: /\b((?:i'?m|i am|she'?s|she is)\s+(?:\d{1,2}|(?:twenty|thirty)(?:[\s-]+[a-z]+)?|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|forty)\s+(?:weeks?|wks?))\b(?!\s+old)/g,
  ar: /(^|\s)((?:و)?(?:انا|هي)\s+(?:بال(?:شهر\s+ال)?(?:ثاني|تاني|ثالث|تالت|رابع|خامس|سادس|سابع|ثامن|تامن|تاسع)|بالشهر\s+\d|بالاسبوع\s+\d+))(?=\s|$)/g,
};

function markMidlife(text, lang) {
  if (lang === "ar") return text.replace(MIDLIFE.ar, `$1$2 ${CONCEPT_PREFIX}menopause `).replace(CARRYING.ar, `$1$2 ${CONCEPT_PREFIX}pregnant `);
  return text.replace(MIDLIFE.en, `$1 ${CONCEPT_PREFIX}menopause `).replace(CARRYING.en, `$1 ${CONCEPT_PREFIX}pregnant `);
}

// The ways people bring up something they were told ("is it true that", "I heard that", «هل صحيح أن», «سمعت أن»,
// «بقولوا إنو», «قالولي»). They say nothing about the subject, so the search reads the sentence without them.
const SITES_EN = "facebook|whatsapp|tiktok|tik tok|instagram|youtube|telegram|twitter|social media|the internet|the news|the web|a group|google";
const TELLERS_EN = "they|she|he|people|some people|many people|someone|somebody|everyone|everybody|a friend|a neighbou?r|a relative|a doctor|my (?:neighbou?r|friends?|sister|brother|mother|mum|mom|father|dad|mother[- ]in[- ]law|sister[- ]in[- ]law|husband|wife|family|aunt|uncle|cousin|colleague|grandmother|grandma|in[- ]laws)";
const HEARSAY_EN = [
  new RegExp(`\\b(?:is|was|isn['’]?t) (?:it|that|this) (?:really |actually |even )?(?:true|correct|right|a fact|a myth|a rumou?r|just a rumou?r)(?: or (?:not|false|a rumou?r|a myth))?(?: that)?\\b[,:]?`, "gi"),
  new RegExp(`\\b(?:i|we)(?:['’]ve| have)? (?:just |once |also )?(?:heard|read|saw|seen|was told|were told|been told|came across)(?: somewhere| online| it| this)?(?: (?:on|in|from) (?:${SITES_EN}|${TELLERS_EN}))?(?: that)?\\b[,:.]?`, "gi"),
  new RegExp(`\\b(?:${TELLERS_EN})(?: all| always| keeps?| keep| is always| are always)? (?:say|says|said|saying|think|thinks|told me|tells? me|telling (?:me|us)|claims?|claimed|believes?|insists?)(?: that)?\\b[,:]?`, "gi"),
  new RegExp(`\\b(?:on|in) (?:${SITES_EN})\\b[,:.]?`, "gi"),
  // anyone named at the start of a sentence who says or heard it: "my husband's mother says", "mothers in my
  // daughter's school are saying", "someone at the mosque said", "my cousin heard on TV that"
  new RegExp(`(?:^|(?<=[,;:.!?]\\s*))(?:my|our|a|an|the|some|her|his|their|someone|somebody|people|women|mothers|men|everyone|everybody)\\b(?:\\s+[\\w'’-]+){0,4}?\\s+(?:says|said|say|is saying|are saying|keeps? saying|kept saying|keeps? telling (?:me|us)|told (?:me|us|her|him|my [\\w'’-]+)|tells? (?:me|us)|swears?|insists?|claims?|believes?|heard(?: (?:on|from|in) (?:the )?[\\w'’-]+)?)(?: that)?\\b[,:]?`, "gi"),
  /[,;.]?\s*\b(?:is (?:it|that|this) (?:really )?(?:true|right|correct)|true or false|right|true)\s*\?+\s*$/gi,
];
const THAT_AR = "(?:\\s+(?:ان|انه|انو|انها|انهم|انك|بانه|بان))?";
const TELLERS_AR = "جارتي|جارتنا|جيراننا|جاري|سلفتي|ام جوزي|ام زوجي|الدايه|الداية|صاحبتي|صاحبي|صديقتي|صديقي|حماتي|امي|ابوي|اختي|اخوي|جوزي|زوجي|مرتي|زوجتي|ستي|جدتي|خالتي|عمتي|الناس|ناس|كثيرون|كتير ناس|الكل|اهلي|اهل جوزي|قرايبي|الجيران";
const SITES_AR = "(?:ال)?(?:فيسبوك|فيس بوك|فيس|واتساب|واتس اب|واتس|تيك توك|تيكتوك|انستغرام|انستا|يوتيوب|تلغرام|تويتر|انترنت|نت|جروب|قروب|مجموعه العائله|مواقع التواصل)";
const HEARSAY_AR = [
  new RegExp(`${EDGE}(?:هل\\s+)?(?:صحيح|صح|حقيقي|فعلا|معقول|مزبوط|مظبوط)(?:\\s+(?:الكلام|اللي بنسمعه|ما يقال))?${THAT_AR}${END}`, "g"),
  new RegExp(`${EDGE}(?:هل\\s+)?(?:هي|هذه|هاي|هذا|هاد)\\s+(?:اشاعه|اشاعة|شائعة|شائعه|خرافه|خرافة|حقيقه|حقيقة)${THAT_AR}${END}`, "g"),
  new RegExp(`${EDGE}(?:و|ف)?(?:انا\\s+)?(?:سمعت|سامعه|سامعة|سامع|قريت|قرات|شفت|وصلني|وصلتني رساله|وصلتني رسالة)(?:\\s+(?:على|ع|عن|من|في|ب)\\s*(?:${SITES_AR}|${TELLERS_AR}))?${THAT_AR}${END}`, "g"),
  new RegExp(`${EDGE}(?:و|ف)?(?:بقولوا|بيقولوا|بقولو|بيقولو|يقولون|يقولوا|بحكوا|بيحكوا|بحكو|قالوا|قالو|يقال|بنسمع|منسمع|قالولي|قالوا لي|قالتلي|قالت لي|قاللي|قال لي|حكولي|حكوا لي|حكتلي|حكت لي|حكالي|خبروني|خبرتني|بقولولي|بيقولولي|بقولولنا|بيقولولنا|بحكولي|بيحكولي|بيحكوا لي)${THAT_AR}${END}`, "g"),
  new RegExp(`${EDGE}(?:${TELLERS_AR})\\s+(?:دايما\\s+|دايماً\\s+|كل الوقت\\s+)?(?:بتقول|تقول|بقول|يقول|بقولوا|بيقولوا|يقولون|قالت|قال|قالوا|حكت|حكى|حكوا|بتحكي|بحكي|بحكوا|بتقلي|بتقللي|بتقولي|بتقولي|بيقلي|بيقللي|بقلي|بتحكيلي|بيحكيلي|بحكيلي|بتقلنا|قالتلي|قالي|قاللي|حكتلي|حكالي|بقولولي|بيقولولي)(?:\\s+لي)?${THAT_AR}${END}`, "g"),
  // «بنت» is a girl, not «ب» + «نت» (on the net); «بالنت» is the net
  new RegExp(`${EDGE}(?:(?:على|ع|في)\\s*|ب\\s*(?!نت${END}))${SITES_AR}${END}`, "g"),
  // anyone named at the start of a sentence who says it: «سلفتي بتقول», «جارتي السورية بتقول», «الصيدلي قال»
  new RegExp(`(^|[،,؛.!؟]\\s*)(?:[ء-ي]+(?:ي|نا)|ال[ء-ي]+)(?:\\s+[ء-ي]+){0,2}?\\s+(?:بتقول|بيقول|بتحكي|بيحكي|بقول|بيقولوا|بقولوا|قالت|قال|قالوا|حكت|حكى|حكوا|بتقلي|بتقللي|بتقولي|بيقلي|بقلي|بتحكيلي|بيحكيلي|قالتلي|قالي|قاللي|حكتلي|حكالي|بقولولي|بيقولولي)(?:\\s+(?:لي|لنا))?${THAT_AR}${END}`, "g"),
  new RegExp(`[،,؛.]?\\s*(?:هل\\s+)?(?:هذا|هاد|هاي|هذه|الكلام)?\\s*(?:صحيح|صح|مزبوط|مظبوط|حقيقي)\\s*[؟?]+\\s*$`, "g"),
];

// A question that opens with what, how, when, which, how much («شو», «كيف», «إمتى», «قديش») asks for information; it
// states no claim, so it is never read as a rumour by its nearness to the phrasings alone ("why" may carry a claim).
// It may follow a first clause: «ابني عمره شهرين، ما المطاعيم المطلوبة؟», "my son is 2 months, what does he need?"
// "What do you think of…", «شو رأيك بـ…» asks for a verdict on a claim, and «أي» at the start is as often "any" («أي دوا
// بيضر الجنين؟») as "which", so neither marks an open question.
// A few words ask for a time or an amount wherever they stand ("after a caesarean how long until…",
// «بعد القيصرية بقديش…»), and so does "what can I do" after a description («بيعيط كل ليلة، شو أعمل؟»).
const OPEN_QUESTION = {
  en: /(?:^|[,.;:!?]\s)\W*(?:what(?!\s+do\s+you\s+(?:think|say))|how|when|which|where|who|whom|whose|at what|in what|from what)\b|\s(?:how (?:long|soon|many|much|often)|when (?:can|should|do|does|will)|at what age|what age|what (?:can|should|could|do) (?:i|we) (?:do|give|try))\b/i,
  ar: /(?:^|[،,؛.!؟:])[\s"«(]*(?:و)?(?:ما\s+ال[ء-ي]+|شو(?!\s+(?:رأيك|رايك|رأيكم|رايكم|بتقولي|بتقول))|ايش(?!\s+(?:رأيك|رايك))|إيش|اش|كيف|إمتى|امتى|ايمتى|إيمتى|متى|قديش|قديش|كم|ماذا|ما هي|ما هو|ما هى|وين|أين|اين|مين|من شو|من ماذا|عن ماذا|من وين|شلون|بأي|بأيّ|في أي|لأي)(?=$|[\s،؛.!؟"»)])|\s(?:ب|ل)?(?:قديش|إمتى|امتى|ايمتى|إيمتى|متى|اديش)(?=$|[\s،؛.!؟"»)])|\s(?:شو|ايش|إيش)\s+(?:لازم\s+|بقدر\s+)?(?:أعمل|اعمل|بعمل|نعمل|بنعمل|أساوي|اساوي|بساوي|أعطيه|اعطيه|بعطيه|أعطيها|اعطيها|بعطيها)(?=$|[\s،؛.!؟"»)])/,
};

// A temperature given as a number (36 to 42 degrees), as an item's statement or a question writes it once spelling is
// folded; and a very young baby, by a word or by an age in days, weeks or the first months. A statement that gives such
// a limit ("a baby under three months with 38C needs a doctor") answers a question that names a temperature or a very
// young baby, and no other: a slight fever after a vaccine at an age not given is another claim.
const THRESHOLD = /(?:^|[^\d.])(?:3[6-9]|4[0-2])(?:\.\d)?(?![\d.]*\d)/;
const LIMIT_NAMED = {
  en: /(?:^|[^\d.])(?:3[6-9]|4[0-2])(?:\.\d)?(?:\s*(?:c|degrees?)\b|(?![\d.]*\d))|\bdegrees?\b|\b(?:new[\s-]?borns?|infants?|neonat\w*)\b|\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[\s-](?:days?|weeks?|wks?)\b|\b(?:[1-3]|one|two|three)[\s-]months?(?:[\s-]old)?\b|\b(?:under|younger than|less than) (?:3|three) months\b/,
  ar: /(?:^|[^\d.])(?:3[6-9]|4[0-2])(?:\.\d)?(?![\d.]*\d)|درجه|(?:^|\s)(?:ال)?(?:رضيع|مولود|حديث الولاده)|(?:^|\s)(?:\d+\s+)?(?:يوم|ايام|اسبوع|اسبوعين|اسابيع)(?=\s|$)|(?:^|\s)(?:عمر|عمره|عمرها)\s+(?:شهر|شهرين|[1-3]\s+(?:شهور|اشهر))|(?:اقل من|تحت)\s+(?:ال)?(?:3|ثلاث|تلات|ثلاثه|تلت)\s+(?:شهور|اشهر)/,
};

// Ideas said two ways, each of which names the other as a core idea: one form of claim ("X is enough, no need for Y"
// and "X instead of Y"), and the jab a child is given, which people call his needles («ثلاث إبر بيوم واحد»).
const CLAIM_FORM = new Set([CONCEPT_PREFIX + "enough", CONCEPT_PREFIX + "better"]);
const SAME_IDEA = [["enough", "better"], ["vaccine", "needle"]].map((pair) => new Set(pair.map((id) => CONCEPT_PREFIX + id)));
const VACCINE_IDEA = CONCEPT_PREFIX + "vaccine";
// Does the question name a vaccine, though another idea took the word ("the pneumonia vaccine", «مطعوم الروتا»)?
// Any word of the vaccine or its needles, the name of a vaccine itself, or the drops given by mouth; not a dose, which
// is as often a medicine's («بدي ازيد جرعة الفيتامينات»).
const JAB_CONCEPTS = new Set(["vaccine", "needle"]);
const JAB_LOOSE = new Set(["dose", "doses", "جرعة", "جرعه", "جرعات"]);
const JAB_NAMES = {
  en: /(?:^|[^a-z0-9])(?:mmr|pcv\d*|bcg|opv|ipv|rotarix|gardasil|prevnar|pneumovax|(?:rota|rotavirus|polio|oral) drops)(?![a-z0-9])/,
  ar: /(?:^|\s)(?:ام ام ار|(?:ال)?مطعوم (?:ال)?ثلاثي|(?:ال)?ثلاثي (?:ال)?فيروسي|نقط (?:ال)?(?:روتا|شلل))(?=\s|$)/,
};
function jabNamed(index, text, plain, lang) {
  if (JAB_NAMES[lang].test(plain)) return true;
  return rawTokens(text, lang).some((w) => index.jabWords[lang].has(w));
}
const coreHeld = (k, keys) => keys.has(k) || SAME_IDEA.some((same) => same.has(k) && [...same].some((o) => keys.has(o)));

// A full stop that ends a sentence is not part of the word before it (the point inside 38.5 stays).
const endStops = (text) => String(text || "").replace(/\.+(?=\s|$)/g, " ");

// The sentence without the hearsay opening, and whether one was found. A sentence that is nothing but the
// opening is returned as it came.
function withoutHearsay(text, lang) {
  const raw = endStops(text);
  let s = raw;
  if (lang === "ar") {
    s = s.replace(TASHKEEL, "").replace(/[أإآٱ]/g, "ا");
    for (const re of HEARSAY_AR) s = s.replace(re, (m, edge) => (typeof edge === "string" ? edge : "") + " ");
  } else {
    for (const re of HEARSAY_EN) s = s.replace(re, " ");
  }
  s = s.replace(/\s+/g, " ").trim();
  const found = s.length < raw.replace(/\s+/g, " ").trim().length - 2;
  if (!found || !/[A-Za-z؀-ۿ]{2}/.test(s)) return { text: raw, found: false };
  return { text: s, found: true };
}

// The sentence with the accusative ending of «ولدًا» or «شهرًا» taken off, the way most people type the word.
function withoutTanween(text) {
  return String(text || "").replace(/([ء-ي])(?:ًا|اً)(?=$|[\s،؛.!؟"»)])/g, "$1");
}

// True when a sentence is put as something the person was told or read.
export function hearsay(text, lang) {
  return withoutHearsay(text, lang || detectLang(text)).found;
}

// Every rumour-or-fact item in one shape, the newer sets first:
//   { id, group, verdict, statement, fact, why, step, topicId, cardId, src, pending, keywords? }
// keywords ({ en: [...], ar: [...] }, optional) are everyday phrasings of the statement; each counts as the claim too.
// An older vaccine statement (kb.mythfact) has no text of its own beside the statement: its fact is the reviewed
// answer it is tied to, word for word, and it is marked fromCard.
export function rumours(kb, health) {
  const out = [];
  const seen = new Set();
  for (const item of (health && Array.isArray(health.rumours) ? health.rumours : [])) {
    if (!item || !item.id || seen.has(item.id) || !item.statement) continue;
    seen.add(item.id);
    out.push(item);
  }
  const cards = new Map(((kb && kb.cards) || []).map((c) => [c.id, c]));
  for (const item of (kb && Array.isArray(kb.mythfact) ? kb.mythfact : [])) {
    const card = item && cards.get(item.cardId);
    if (!card || !item.id || seen.has(item.id) || !item.statement) continue;
    seen.add(item.id);
    out.push({
      id: item.id,
      group: "vaccines",
      verdict: item.verdict === "fact" || item.verdict === "partly" ? item.verdict : "rumour",
      statement: item.statement,
      fact: { en: card.en || "", ar: card.ar || "" },
      why: { en: "", ar: "" },
      step: { en: "", ar: "" },
      topicId: "",
      cardId: card.id,
      src: (item.sources && item.sources.length ? item.sources : card.sources || []).slice(),
      pending: false,
      fromCard: true,
      ...(item.keywords ? { keywords: { en: [...(item.keywords.en || [])], ar: [...(item.keywords.ar || [])] } } : {}),
      ...(Array.isArray(item.needs) ? { needs: item.needs.slice() } : {}),
      ...(item.brief ? { brief: { en: item.brief.en || "", ar: item.brief.ar || "" } } : {}),
      ...(item.trim ? { trim: { en: [...(item.trim.en || [])], ar: [...(item.trim.ar || [])] } } : {}),
    });
  }
  return out;
}

// Everyday question words that carry no topic (in their folded spelling).
const EXTRA_STOP_AR = new Set("متي ايمتي امتي الي علي اللي هاد هاي هيك طيب لما انه انو عشان مشان لانه حتي ايش ليه هلا هلق هلا يلي".split(" "));

// A name of an idea that is mostly small words ("for 2", «عن ثنين», «فيروس ب», «ما بحتاج», "no need") would lose them
// as search words and leave one word that means something else alone ("2", «فيروس»). Such a name is found as a whole,
// in the spelling-folded sentence, before the words are taken apart (see build: index.phrases).
function markPhrases(text, phrases) {
  let s = text;
  for (const p of phrases || []) s = s.replace(p.re, `$1 ${CONCEPT_PREFIX}${p.id} `);
  return s;
}

function phraseOf(variant, lang, id) {
  const plain = lang === "ar" ? normalizeAr(variant) : normalizeEn(variant);
  const words = plain.split(/[\s-]+/).filter(Boolean);
  if (!words.length) return null;
  const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (lang === "ar") {
    // the first word may carry «و», «ف», a preposition or the article: «وما بحتاج», «الفيروس ب», «بالكبد ب»
    const first = words[0].length > 3 && words[0].startsWith("ال") ? `(?:و|ف|ب|ل|ك)?(?:ال|لل)${esc(words[0].slice(2))}` : `(?:و|ف)?${esc(words[0])}`;
    return { id, size: words.length, re: new RegExp(`(^|\\s)${[first, ...words.slice(1).map(esc)].join("\\s+")}(?=\\s|$)`, "g") };
  }
  return { id, size: words.length, re: new RegExp(`(^|[^a-z0-9'])${words.map(esc).join("[\\s-]+")}(?=$|[^a-z0-9'])`, "g") };
}

// Search words before ideas are folded: normalised, stop words removed, lightly stemmed.
// A sentence may mix Arabic with Latin names such as HPV or PCV; each word is handled in its own script.
// phrases: the names of ideas found as a whole (index.phrases[lang]), when the index has them.
function rawTokens(text, lang, phrases = null) {
  const language = lang || detectLang(text);
  const out = [];
  if (language === "ar") {
    for (const word of markMidlife(markPhrases(normalizeAr(markUmrah(text)), phrases), "ar").split(" ")) {
      if (!word) continue;
      if (word.startsWith(CONCEPT_PREFIX) && /^[a-z]+$/.test(word)) out.push(word);
      else if (/[a-z]/.test(word)) out.push(...tokens(word, "en"));
      // «عالدكتور», «عالصدر»: the spoken «على» joined to the article; «هالسخونة»: «هذا» said as «ها» before it
      else if (!EXTRA_STOP_AR.has(word)) out.push(...tokens(word.length >= 6 && (/^عال[^ميج]/.test(word) || /^هال/.test(word)) ? word.slice(1) : word, "ar"));
    }
    return out;
  }
  for (const word of markMidlife(markPhrases(normalizeEn(text), phrases), "en").split(" ")) {
    if (word.startsWith(CONCEPT_PREFIX) && /^[a-z]+$/.test(word)) out.push(word);
    else if (word) out.push(...tokens(word, "en"));
  }
  return out;
}

function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev[j - 1]);
      row.push(v);
      if (v < low) low = v;
    }
    if (low > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

// A near-misspelling of a known word is read as that word («انفلونزاا», "pneumoccocal").
function nearest(index, word) {
  if (word.length < 5 || /^\d/.test(word) || word.startsWith(CONCEPT_PREFIX)) return null;
  const cached = index.fuzzy.get(word);
  if (cached !== undefined) return cached;
  const max = word.length >= 8 ? 2 : 1;
  let found = null;
  let foundAt = max + 1;
  const bucket = index.byFirst.get(word[0]) || [];
  for (const known of bucket) {
    const d = editDistance(word, known, max);
    if (d < foundAt) {
      found = known;
      foundAt = d;
      if (d === 1) break;
    }
  }
  index.fuzzy.set(word, found);
  return found;
}

// Folds runs of up to four words into the idea they name, longest run first.
function fold(index, words) {
  const out = [];
  for (let i = 0; i < words.length; ) {
    let matched = false;
    for (let n = Math.min(4, words.length - i); n >= 1; n--) {
      const id = index.conceptOf.get(words.slice(i, i + n).join(" "));
      if (id) {
        out.push(CONCEPT_PREFIX + id);
        i += n;
        matched = true;
        break;
      }
    }
    if (!matched) out.push(words[i++]);
  }
  return out;
}

// The search words of a sentence, with ideas folded. `known` is false for words the
// knowledge base has never seen (after trying the nearest spelling).
function analyse(index, text, lang, { repair = false } = {}) {
  let words = rawTokens(text, lang, index.phrases[lang]);
  if (repair) {
    words = words.map((w) => (index.vocabulary.has(w) || w.startsWith(CONCEPT_PREFIX) ? w : nearest(index, w) || w));
  }
  return fold(index, words);
}

export function terms(index, text, lang) {
  ready(index);
  return analyse(index, text, lang, { repair: true });
}

// The ideas named in a sentence: [{ id, role }] with role "topic" | "person" | "weak" | "generic".
export function concepts(index, text, lang) {
  const out = [];
  for (const t of new Set(terms(index, text, lang || detectLang(text)))) {
    if (!t.startsWith(CONCEPT_PREFIX)) continue;
    const id = t.slice(CONCEPT_PREFIX.length);
    out.push({ id, role: index.roleOf.get(id) || "topic" });
  }
  return out;
}

// The words of a sentence that carry its subject: named ideas of the role "topic" and ordinary words the knowledge
// base knows. Generic words (vaccine, take), people (baby, child) and weak words (safe, age) are left out.
export function subjectTerms(index, text, lang) {
  const language = lang || detectLang(text);
  const out = [];
  for (const t of new Set(terms(index, text, language))) {
    if (weightOf(index, t) < 1) continue;
    if (!t.startsWith(CONCEPT_PREFIX) && !index.idf[language].has(t)) continue;
    out.push(t);
  }
  return out;
}

function weightOf(index, term) {
  if (term.startsWith(CONCEPT_PREFIX)) {
    const role = index.roleOf.get(term.slice(CONCEPT_PREFIX.length));
    return ROLE_WEIGHT[role] ?? 1;
  }
  return /^\d+(\.\d+)?$/.test(term) ? 0.6 : 1;
}

// Everyday words that say nothing of a claim ("give", "much", «بقدر», «كتير»): left out when a question is compared
// with the phrasings of an item, so that two sentences are never near through them alone.
const NEAR_FILLER = {
  en: "much many more most less one two day days each every all some any only just very really always never ever also still even give gives gave given giving make makes made making get gets got getting need needs needed want wants wanted thing things way ok okay put take lot lots little bit fine while whilst during because since though although whether as right true i'm im i've ive i'd i'll it's he's she's that's there's don't dont doesn't doesnt didn't can't cant won't isn't aren't up",
  ar: "بقدر بتقدر بيقدر يقدر اقدر نقدر اعطي اعطيه اعطيها بعطي بيعطي يعطي عطي كتير كثير كثيرا يوم ايام عادي عاديه شي اشي شيء منيح مليح زي مثل متل دايما دائما ابدا نفس هيك هاد هاي واحد واحده يعني فعلا اكيد طيب بصير يصير صار بيصير خلي بخلي يخلي تخلي حط احط حطي حطيه حطه شويه شوي بدو بده بدها بدهم وانا وانتي انتي احنا كلنا بعمل بيعمل يعمل تعمل بتعمل بيعملوا عملت ولا كله كلها معي معه معها معهم عندي عنده عندها عندهم",
};

// What a sentence brings to the comparison with the phrasings: its words (ideas folded, the generic and everyday ones
// left out, each with its weight) and the three-letter pieces of those words. repair: also the words read with the
// nearest known spelling, as a question is read.
function nearFeatures(index, text, lang, repair = false) {
  const filler = index.nearFiller[lang];
  const idf = index.idfAll[lang];
  const words = new Map();
  const grams = new Map();
  // the words read once, then with ideas folded, as analyse() reads them (and with the nearest known spelling)
  const raw = rawTokens(text, lang, index.phrases[lang]);
  const fixed = repair ? raw.map((w) => (index.vocabulary.has(w) || w.startsWith(CONCEPT_PREFIX) ? w : nearest(index, w) || w)) : raw;
  const lists = [fold(index, raw)];
  if (repair) lists.push(fold(index, fixed));
  for (const list of lists) {
    for (const t of list) {
      const w = weightOf(index, t);
      if (w < 0.4) continue;
      const k = claimKey(t, lang);
      if (filler.has(k)) continue;
      words.set(k, Math.max(words.get(k) || 0, w * (idf.get(t) || index.maxIdf[lang])));
      if (t.startsWith(CONCEPT_PREFIX) || /^\d/.test(t)) {
        grams.set(t, Math.max(grams.get(t) || 0, w * GRAM_IDEA));
        continue;
      }
      const s = "#" + t + "#";
      for (let i = 0; i + GRAM <= s.length; i++) grams.set(s.slice(i, i + GRAM), Math.max(grams.get(s.slice(i, i + GRAM)) || 0, w));
    }
  }
  return { words, grams, keys: subjectKeys(index, text, lang, repair, lists[lists.length - 1], fixed) };
}

// The words of a sentence that can name a subject, as they are compared with the phrasings: the named ideas of the
// role "topic" and the ordinary words, and also each word of such an idea as it was written, since one idea holds
// several subjects (honey, herbs and vitamins are all "natural"). People, ages, generic and everyday words are left out.
function subjectKeys(index, text, lang, repair = false, analysed = null, words = null) {
  const out = new Set();
  out.known = new Set();
  const add = (t) => {
    const k = subjectKey(index, t, lang);
    if (k) {
      out.add(k);
      if (index.idf[lang].has(t)) out.known.add(k);
    }
  };
  for (const t of analysed || analyse(index, text, lang, { repair })) add(t);
  for (let w of words || rawTokens(text, lang, index.phrases[lang])) {
    if (!words && repair && !index.vocabulary.has(w) && !w.startsWith(CONCEPT_PREFIX)) w = nearest(index, w) || w;
    if (w.startsWith(CONCEPT_PREFIX) || /^\d/.test(w)) continue;
    const id = index.conceptOf.get(w);
    if (id && (SUBJECT_SKIP.has(id) || index.roleOf.get(id) !== "topic")) continue;
    add(w);
  }
  return out;
}

// One search word as a subject word, or "" when it names no subject.
function subjectKey(index, t, lang) {
  if (/^\d/.test(t) || (t.startsWith(CONCEPT_PREFIX) && SUBJECT_SKIP.has(t.slice(CONCEPT_PREFIX.length)))) return "";
  const k = claimKey(t, lang);
  return k.length > 1 && !index.nearFiller[lang].has(k) ? k : "";
}

// Does an item speak of the subject of a question? keys: the question's subjectKeys. { ok, share }: share is how
// much of the question's subject (by rarity) the item holds.
function ofSubject(index, doc, keys, lang) {
  const df = index.subjectDf[lang];
  const n = index.rumourDocs[lang].length || 1;
  const titled = index.near[lang] && index.near[lang].titled;
  let top = 0;
  let all = 0;
  let held = 0;
  const known = [];
  for (const k of keys) {
    // a word that names what an answer or a topic is about, held by no item, is the rarest subject of all
    const count = df.get(k) || (titled && titled.has(k) ? UNHELD : 0);
    if (!count) continue;
    const w = Math.log(1 + n / count);
    known.push([k, w]);
    if (w > top) top = w;
    all += w;
    if (doc.subject.has(k)) held += w;
  }
  if (!known.length) return { ok: true, share: 0 };
  const share = held / all;
  const rarest = known.some(([k, w]) => w >= top - 1e-9 && doc.subject.has(k));
  return { ok: share >= SUBJECT_SHARE || rarest, share };
}

// The pieces of words weighed by how rare they are among all the phrasings, ready to be compared.
function weighGrams(near, grams, unseen = 0.5) {
  const m = new Map();
  let norm = 0;
  for (const [g, v] of grams) {
    const x = v * Math.log(1 + near.n / (near.df.get(g) || unseen));
    m.set(g, x);
    norm += x * x;
  }
  return { m, norm: Math.sqrt(norm) };
}

// How near two sentences are, from 0 to 1: the words they share (by weight), and the pieces of words they share.
function nearness(a, b) {
  let shared = 0;
  let wa = 0;
  let wb = 0;
  for (const [k, v] of a.words) {
    wa += v;
    if (b.words.has(k)) shared += v;
  }
  for (const v of b.words.values()) wb += v;
  const byWords = wa && wb ? shared / Math.sqrt(wa * wb) : 0;
  let dot = 0;
  if (a.grams.norm && b.grams.norm) for (const [g, v] of a.grams.m) dot += v * (b.grams.m.get(g) || 0);
  const byPieces = a.grams.norm && b.grams.norm ? dot / (a.grams.norm * b.grams.norm) : 0;
  return NEAR_WORDS * byWords + (1 - NEAR_WORDS) * byPieces;
}

// How much of the question's own words (by weight) a phrasing holds, from 0 to 1.
function wordsHeld(q, b) {
  let shared = 0;
  let all = 0;
  for (const [k, v] of q.words) {
    all += v;
    if (b.words.has(k)) shared += v;
  }
  return all ? shared / all : 0;
}

// A word as it is compared with the phrasings: Arabic without the spoken verb prefix and the attached pronoun
// («بيكبّرهن», «يكبر» and «تكبر» are one word here), English without a final e ("cause", "caused"). Ideas and numbers
// as they are. Used only to find a rumour-or-fact item, never to score an answer or a topic.
function claimKey(t, lang) {
  if (t.startsWith(CONCEPT_PREFIX) || /^\d/.test(t)) return t;
  if (lang !== "ar") return /[a-z]/.test(t) && t.length >= 4 ? t.replace(/e$/, "") : t;
  let w = t;
  for (let pass = 0; pass < 2; pass++) {
    const end = w.match(/(هما|هن|هم|كم|كن|نا|ها|وا|ين|ون|ان)$/);
    if (end && w.length - end[1].length >= 3) w = w.slice(0, -end[1].length);
    else if (w.length >= 4 && /[هيك]$/.test(w)) w = w.slice(0, -1);
    else break;
  }
  if (w.length >= 5 && /^ب[يتنا]/.test(w)) w = w.slice(2);
  else if (w.length >= 4 && /^[بيتنا]/.test(w)) w = w.slice(1);
  return w;
}

function addField(doc, list, weight) {
  for (const t of list) if ((doc.fields.get(t) || 0) < weight) doc.fields.set(t, weight);
}

function makeDoc(index, base) {
  return { ...base, fields: new Map(), phrases: [], wordings: new Set() };
}

function addPhrases(index, doc, phrases, lang) {
  const seen = new Map();
  for (const phrase of phrases || []) {
    const list = [...new Set(analyse(index, phrase, lang || detectLang(phrase)))];
    for (const t of list) seen.set(t, (seen.get(t) || 0) + 1);
    const strong = list.filter((t) => weightOf(index, t) >= 0.4);
    if (strong.length >= 2) doc.phrases.push(strong);
    doc.wordings.add(list.slice().sort().join(" "));
  }
  // A word that returns in several of an answer's phrasings is central to it and counts a little more.
  for (const [t, count] of seen) addField(doc, [t], FIELD.keyword + Math.min(1, 0.25 * (count - 1)));
}

function exactKey(text) {
  const lang = detectLang(text);
  return (lang === "ar" ? normalizeAr(text) : normalizeEn(text)).replace(/[.']/g, "").replace(/\s+/g, " ").trim();
}

function collectVocabulary(index, text, lang) {
  for (const w of rawTokens(text, lang, index.phrases[lang])) index.vocabulary.add(w);
}

function emptyIndex(kb, health) {
  return {
    kb,
    health: health && Array.isArray(health.topics) ? health : { groups: [], topics: [], sources: {} },
    conceptOf: new Map(),
    roleOf: new Map(),
    phrases: { ar: [], en: [] },
    jabWords: { ar: new Set(), en: new Set() },
    vocabulary: new Set(),
    byFirst: new Map(),
    fuzzy: new Map(),
    docs: { ar: [], en: [] },
    idf: { ar: new Map(), en: new Map() },
    maxIdf: { ar: 1, en: 1 },
    buttons: new Map(),
    cardById: new Map(),
    topicById: new Map(),
    rumours: rumours(kb, health),
    rumourDocs: { ar: [], en: [] },
    rumourById: new Map(),
    subjectDf: { ar: new Map(), en: new Map() },
    nearFiller: { ar: new Set(), en: new Set() },
    near: { ar: null, en: null },
    idfAll: { ar: new Map(), en: new Map() },
    passages: [],
    passageIdf: new Map(),
    passageMaxIdf: 1,
  };
}

// The build, as steps: every `yield` is a place where the work may pause and the page may breathe.
function* build(index) {
  const kb = index.kb;

  // Ideas: every way of saying a thing points at one id. Longer names win over shorter ones.
  for (const concept of kb.concepts || []) {
    index.roleOf.set(concept.id, concept.role || "topic");
    for (const lang of ["en", "ar"]) {
      for (const variant of concept[lang] || []) {
        const words = rawTokens(variant, lang);
        const written = (lang === "ar" ? normalizeAr(variant) : normalizeEn(variant)).split(/[\s-]+/).filter(Boolean).length;
        // a name that loses its small words and is left with one word or none is found as a whole (see markPhrases)
        if (words.length < written && words.length <= 1) {
          const phrase = phraseOf(variant, lang, concept.id);
          if (phrase) index.phrases[lang].push(phrase);
          continue;
        }
        if (!words.length) continue;
        if (JAB_CONCEPTS.has(concept.id) && words.length === 1 && !JAB_LOOSE.has(variant)) index.jabWords[lang].add(words[0]);
        const key = words.join(" ");
        if (!index.conceptOf.has(key)) index.conceptOf.set(key, concept.id);
        for (const w of words) index.vocabulary.add(w);
      }
    }
  }
  for (const lang of ["en", "ar"]) index.phrases[lang].sort((a, b) => b.size - a.size);
  index.roleOf.set("travel", index.roleOf.get("travel") || "topic");
  for (const lang of ["en", "ar"]) {
    for (const w of rawTokens(NEAR_FILLER[lang], lang)) if (!w.startsWith(CONCEPT_PREFIX)) index.nearFiller[lang].add(claimKey(w, lang));
  }
  yield;

  // The words the knowledge base itself uses (for repairing near-misspellings).
  for (const card of kb.cards || []) {
    for (const lang of ["en", "ar"]) {
      collectVocabulary(index, card[lang], lang);
      collectVocabulary(index, card.chip && card.chip[lang], lang);
      for (const k of (card.keywords && card.keywords[lang]) || []) collectVocabulary(index, k, lang);
    }
    collectVocabulary(index, card.title, detectLang(card.title, "en"));
    yield;
  }
  for (const topic of index.health.topics) {
    for (const lang of ["en", "ar"]) {
      collectVocabulary(index, topic.title && topic.title[lang], lang);
      collectVocabulary(index, topic.summary && topic.summary[lang], lang);
      for (const k of (topic.keywords && topic.keywords[lang]) || []) collectVocabulary(index, k, lang);
      for (const s of topic.sections || []) {
        collectVocabulary(index, s.title && s.title[lang], lang);
        for (const p of s.points || []) collectVocabulary(index, p[lang], lang);
        yield;
      }
    }
  }
  for (const item of index.rumours) {
    for (const lang of ["en", "ar"]) {
      collectVocabulary(index, endStops(item.statement && item.statement[lang]), lang);
      if (!item.fromCard) collectVocabulary(index, endStops(item.fact && item.fact[lang]), lang);
      collectVocabulary(index, endStops(item.why && item.why[lang]), lang);
      for (const k of (item.keywords && item.keywords[lang]) || []) collectVocabulary(index, endStops(k), lang);
    }
    yield;
  }
  for (const w of index.vocabulary) {
    if (w.length < 5 || w.startsWith(CONCEPT_PREFIX)) continue;
    if (!index.byFirst.has(w[0])) index.byFirst.set(w[0], []);
    index.byFirst.get(w[0]).push(w);
  }
  yield;

  // One entry per reviewed answer and language.
  for (const card of kb.cards || []) {
    index.cardById.set(card.id, card);
    for (const lang of ["en", "ar"]) {
      const doc = makeDoc(index, { type: "card", id: card.id, card, lang, module: card.module });
      addPhrases(index, doc, card.keywords && card.keywords[lang], lang);
      addField(doc, analyse(index, card.chip && card.chip[lang], lang), FIELD.chip);
      if (detectLang(card.title, "en") === lang) addField(doc, analyse(index, card.title, lang), FIELD.title);
      addField(doc, analyse(index, card[lang], lang), FIELD.text);
      index.docs[lang].push(doc);
      if (card.chip && card.chip[lang]) index.buttons.set(exactKey(card.chip[lang]), card.id);
      yield;
    }
  }

  // One entry per health topic and language, with its sections kept apart.
  for (const topic of index.health.topics) {
    index.topicById.set(topic.id, topic);
    for (const lang of ["en", "ar"]) {
      const doc = makeDoc(index, { type: "topic", id: topic.id, topic, lang, module: topic.group, sections: [] });
      addPhrases(index, doc, topic.keywords && topic.keywords[lang], lang);
      addField(doc, analyse(index, topic.title && topic.title[lang], lang), FIELD.keyword);
      addField(doc, analyse(index, topic.summary && topic.summary[lang], lang), FIELD.summary);
      for (const section of topic.sections || []) {
        const head = analyse(index, section.title && section.title[lang], lang);
        const body = (section.points || []).flatMap((p) => analyse(index, p[lang], lang));
        addField(doc, head, FIELD.summary);
        addField(doc, body, FIELD.text);
        doc.sections.push({ section, head: new Set(head), body: new Set(body) });
        yield;
      }
      index.docs[lang].push(doc);
    }
  }

  for (const lang of ["en", "ar"]) {
    const df = new Map();
    for (const doc of index.docs[lang]) for (const t of doc.fields.keys()) df.set(t, (df.get(t) || 0) + 1);
    const n = index.docs[lang].length || 1;
    for (const [t, count] of df) index.idf[lang].set(t, Math.log(1 + n / count));
    index.maxIdf[lang] = Math.log(1 + n);
  }

  // One entry per rumour-or-fact item and language. They are kept apart from the answers and topics, so that
  // adding a set of rumours never changes how an answer or a topic is scored.
  for (const item of index.rumours) {
    index.rumourById.set(item.id, item);
    for (const lang of ["en", "ar"]) {
      const statement = endStops(item.statement && item.statement[lang]).trim();
      if (!statement) continue;
      const doc = makeDoc(index, { type: "rumour", id: item.id, rumour: item, lang, module: item.group });
      // a claim written with the accusative ending («ولدًا») is also read as people type it («ولد»)
      const spoken = lang === "ar" ? withoutTanween(statement) : statement;
      // the everyday phrasings, read the way a question is read: without the hearsay opening ("they say", «بقولوا»)
      doc.phrasings = [statement];
      const phrasings = [];
      for (const k of (item.keywords && item.keywords[lang]) || []) {
        const plain = endStops(k).trim();
        if (!plain) continue;
        const bare = withoutHearsay(lang === "ar" ? withoutTanween(plain) : plain, lang).text.trim();
        phrasings.push(plain, ...(bare !== plain ? [bare] : []));
        doc.phrasings.push(bare);
      }
      addPhrases(index, doc, [statement, ...(spoken !== statement ? [spoken] : []), ...phrasings], lang);
      addField(doc, analyse(index, endStops(item.fact && item.fact[lang]), lang), item.fromCard ? FIELD.text : FIELD.summary);
      addField(doc, analyse(index, endStops(item.why && item.why[lang]), lang), FIELD.text);
      // the words that make the claim: the question must state most of them
      doc.claim = [...new Set(analyse(index, statement, lang))].filter((t) => weightOf(index, t) >= 0.4);
      doc.claims = spoken !== statement ? [doc.claim, [...new Set(analyse(index, spoken, lang))].filter((t) => weightOf(index, t) >= 0.4)] : [doc.claim];
      // the words of its subject, from everything the item says (with the words of its phrasings, below)
      doc.needs = (Array.isArray(item.needs) ? item.needs : []).map((id) => CONCEPT_PREFIX + id);
      doc.subject = new Set();
      for (const t of doc.fields.keys()) {
        const k = subjectKey(index, t, lang);
        if (k) doc.subject.add(k);
      }
      index.rumourDocs[lang].push(doc);
    }
    yield;
  }
  for (const lang of ["en", "ar"]) {
    const all = new Map(index.idf[lang]);
    const df = new Map();
    for (const doc of index.rumourDocs[lang]) for (const t of doc.fields.keys()) if (!all.has(t)) df.set(t, (df.get(t) || 0) + 1);
    const n = (index.docs[lang].length + index.rumourDocs[lang].length) || 1;
    for (const [t, count] of df) all.set(t, Math.min(index.maxIdf[lang], Math.log(1 + n / count)));
    index.idfAll[lang] = all;
  }

  // The phrasings a typed rumour is compared with: those of every rumour-or-fact item, and, as the other side, the
  // question buttons, titles and keywords of the answers and topics. Kept apart from the scoring of answers and topics.
  for (const lang of ["en", "ar"]) {
    if (!index.rumourDocs[lang].length) continue;
    const near = { n: 0, df: new Map(), others: [], subjects: new Map(), titled: new Set() };
    const made = [];
    for (const doc of index.docs[lang]) {
      const texts = doc.type === "card" ? [doc.card.chip && doc.card.chip[lang], ...((doc.card.keywords && doc.card.keywords[lang]) || [])] : [doc.topic.title && doc.topic.title[lang], ...((doc.topic.keywords && doc.topic.keywords[lang]) || [])];
      // the subject of an answer or a topic, from its question button or title and its keywords (see SUBJECT_EDGE)
      const subject = new Set();
      // the ideas its question button or title names (see rumourFirst)
      const ideas = new Set();
      for (const text of texts) if (text) {
        const f = nearFeatures(index, endStops(text), lang);
        made.push([doc, f]);
        for (const k of f.keys) subject.add(k);
        // the words of question buttons and titles: what the answers and topics are about (see UNHELD)
        if (text === texts[0]) for (const k of f.keys) {
          near.titled.add(k);
          if (isIdea(index, k)) ideas.add(k);
        }
      }
      near.subjects.set(doc.id, { subject, ideas });
      if (made.length % NEAR_SLICE < texts.length) yield;
    }
    for (const doc of index.rumourDocs[lang]) {
      doc.near = doc.phrasings.map((text) => nearFeatures(index, text, lang));
      doc.claimKeys = doc.near.map((f) => f.keys);
      for (const words of doc.claimKeys) for (const k of words) doc.subject.add(k);
      for (const k of doc.subject) index.subjectDf[lang].set(k, (index.subjectDf[lang].get(k) || 0) + 1);
      // the ideas nearly every phrasing names (the flu and the vaccine, for "the flu shot gives you flu")
      const seen = new Map();
      for (const words of doc.claimKeys) for (const k of words) if (k.startsWith(CONCEPT_PREFIX) && index.roleOf.get(k.slice(CONCEPT_PREFIX.length)) !== "person") seen.set(k, (seen.get(k) || 0) + 1);
      doc.core = [...seen].filter(([, c]) => c >= CORE_SHARE * doc.claimKeys.length).map(([k]) => k);
      // every idea its statement or one of its phrasings names
      doc.ideas = new Set();
      for (const words of doc.claimKeys) for (const k of words) if (k.startsWith(CONCEPT_PREFIX)) doc.ideas.add(k);
      // a statement that gives a temperature as a limit ("a baby under three months with 38C") speaks of that limit
      doc.threshold = THRESHOLD.test(lang === "ar" ? normalizeAr(doc.phrasings[0]) : normalizeEn(doc.phrasings[0]));
      for (const f of doc.near) made.push([null, f]);
      if (made.length % NEAR_SLICE < doc.near.length) yield;
    }
    for (const [, f] of made) for (const g of f.grams.keys()) near.df.set(g, (near.df.get(g) || 0) + 1);
    near.n = made.length;
    yield;
    for (const [doc, f] of made) {
      f.grams = weighGrams(near, f.grams);
      if (doc) near.others.push({ id: doc.id, type: doc.type, f });
    }
    index.near[lang] = near;
    yield;
  }

  // Paragraphs and table rows of the clinical chapters, for grounding a longer answer.
  const pdf = new Map();
  for (const chapter of kb.chapters || []) {
    if (chapter.audience && chapter.audience !== "clinical") continue;
    for (const block of chapter.blocks || []) {
      if (block.show === false || block.persona) continue;
      const items = [];
      if (block.type === "p" && block.text) {
        items.push({ id: block.id, text: block.text, sources: block.sources || [], lang: block.lang || detectLang(block.text, "en") });
      } else if (block.type === "table") {
        (block.rows || []).forEach((row, n) => {
          const [first, ...rest] = row;
          items.push({
            id: `${block.id}-r${String(n + 1).padStart(2, "0")}`,
            text: `${first}: ${rest.join(" | ")}`,
            sources: (block.rowSources && block.rowSources[n]) || block.sources || [],
            lang: block.lang || "en",
          });
        });
      }
      for (const item of items) {
        if (!item.sources.length) continue;
        item.terms = new Set(analyse(index, item.text, item.lang));
        for (const t of item.terms) pdf.set(t, (pdf.get(t) || 0) + 1);
        index.passages.push(item);
      }
      yield;
    }
  }
  // The draft Arabic of the childhood tables is searchable too, so an Arabic question finds it.
  const schedule = kb.schedule || {};
  for (const [kind, list] of [["visit", schedule.visits], ["vaccine", schedule.vaccines]]) {
    for (const entry of list || []) {
      const label = kind === "visit" ? entry.age : entry.name;
      if (!label || !label.ar || !entry.text || !entry.text.ar) continue;
      const item = { id: `schedule-${kind}-${entry.id}`, text: `${label.ar}: ${entry.text.ar}`, sources: entry.sources || [], lang: "ar", arDraft: true };
      item.terms = new Set(analyse(index, item.text, "ar"));
      for (const t of item.terms) pdf.set(t, (pdf.get(t) || 0) + 1);
      index.passages.push(item);
    }
  }
  const total = index.passages.length || 1;
  for (const [t, count] of pdf) index.passageIdf.set(t, Math.log(1 + total / count));
  index.passageMaxIdf = Math.log(1 + total);
}

const PENDING = Symbol("build");
const now = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

// Finishes an index that is still being built. Every search calls this first.
function ready(index) {
  const run = index && index[PENDING];
  if (!run) return index;
  while (!run.next().done);
  index[PENDING] = null;
  return index;
}

// True once every part of the index is in place (always true for an index built in one go).
export function indexReady(index) {
  return !!index && !index[PENDING];
}

// The index, built in one go.
export function createIndex(kb, health) {
  const index = emptyIndex(kb, health);
  for (const _ of build(index)); // eslint-disable-line no-unused-vars
  return index;
}

// The same index, built a slice at a time: { index, step(ms) -> true when finished, finish(), done() }.
// The index object exists from the start, so it can be handed to whoever will search it later.
export function createIndexSteps(kb, health) {
  const index = emptyIndex(kb, health);
  index[PENDING] = build(index);
  return {
    index,
    done: () => !index[PENDING],
    // works for about `ms` milliseconds, then returns
    step(ms = 6) {
      const run = index[PENDING];
      if (!run) return true;
      const until = now() + ms;
      do {
        if (run.next().done) {
          index[PENDING] = null;
          return true;
        }
      } while (now() < until);
      return false;
    },
    finish: () => ready(index)
  };
}

// The same index, built in the background in slices of about `slice` milliseconds, with a pause between them
// (idle time where the browser offers it). Resolves with the finished index.
export function createIndexAsync(kb, health, { slice = 6, pause } = {}) {
  const steps = createIndexSteps(kb, health);
  const rest =
    typeof pause === "function"
      ? pause
      : (fn) => {
          if (typeof requestIdleCallback === "function") requestIdleCallback(() => fn(), { timeout: 120 });
          else setTimeout(fn, 0);
        };
  return new Promise((done) => {
    const go = () => {
      let finished = false;
      try {
        finished = steps.step(slice);
      } catch {
        finished = true;
      }
      if (finished) done(steps.index);
      else rest(go);
    };
    rest(go);
  });
}


function scoreDoc(index, doc, query, lang, idf = index.idf[lang]) {
  let score = 0;
  let strong = 0;
  const hits = [];
  for (const t of query.set) {
    const field = doc.fields.get(t);
    if (!field) continue;
    const w = weightOf(index, t);
    score += w * (idf.get(t) || 1) * field;
    hits.push(t);
    // A named idea (flu, pregnancy, the card) counts fully; an ordinary word counts half,
    // so one everyday word alone is never enough to answer with confidence.
    if (w >= 1 && field >= FIELD.summary) strong += t.startsWith(CONCEPT_PREFIX) ? 1 : 0.5;
  }
  if (!hits.length) return null;
  let bonus = 0;
  for (const phrase of doc.phrases) {
    if (!phrase.every((t) => query.set.has(t))) continue;
    const value = phrase.reduce((sum, t) => sum + weightOf(index, t) * (idf.get(t) || 1), 0) * PHRASE_BONUS;
    if (value > bonus) bonus = value;
  }
  // The question is, word for word, one of the phrasings listed for this answer.
  if (doc.wordings.has(query.signature)) bonus += Math.max(2, score * 0.5);
  return { score: score + bonus, base: score, strong, hits };
}

function bestSection(index, doc, query, lang) {
  const idf = index.idf[lang];
  let top = null;
  let topScore = 0;
  for (const entry of doc.sections) {
    let s = 0;
    for (const t of query.set) {
      const w = weightOf(index, t) * (idf.get(t) || 1);
      if (entry.head.has(t)) s += w * 2;
      else if (entry.body.has(t)) s += w;
    }
    if (s > topScore) {
      topScore = s;
      top = entry.section;
    }
  }
  return top || (doc.sections[0] && doc.sections[0].section) || null;
}

function readQuery(index, text, lang) {
  const list = analyse(index, text, lang, { repair: true });
  const set = new Set(list);
  const idf = index.idf[lang];
  let total = 0;
  for (const t of set) {
    const known = idf.has(t);
    total += (known ? weightOf(index, t) * idf.get(t) : UNKNOWN_WEIGHT * index.maxIdf[lang]) * FIELD.keyword;
  }
  return { list, set, total, signature: [...set].sort().join(" ") };
}

// How near a question is to the phrasings: { items: Map(rumour doc -> { fit, best }), others: Map(answer or topic id
// -> nearest) }. fit is the mean of an item's three nearest phrasings, best its nearest one.
function nearPhrasings(index, text, lang) {
  const near = index.near[lang];
  if (!near) return null;
  const q = nearFeatures(index, text, lang, true);
  // a piece of a word that no phrasing holds still counts in the question, as a common one: a question about something
  // else is not made nearer by its own words being left out
  q.grams = weighGrams(near, q.grams, near.n);
  const others = new Map();
  let nearestOther = 0;
  for (const o of near.others) {
    const v = nearness(q, o.f);
    if (v > (others.get(o.id) || 0)) others.set(o.id, v);
    if (v > nearestOther) nearestOther = v;
  }
  const items = new Map();
  for (const doc of index.rumourDocs[lang]) {
    const each = doc.near.map((f) => nearness(q, f));
    const all = [...each].sort((a, b) => b - a);
    const top = all.slice(0, NEAR_TOP);
    const held = wordsHeld(q, doc.near[each.indexOf(all[0])] || { words: new Map() }); // by the nearest phrasing
    items.set(doc, { fit: top.reduce((a, b) => a + b, 0) / (top.length || 1), best: all[0] || 0, held });
  }
  return { items, others, nearestOther, keys: q.keys };
}

// The rumour-or-fact items that fit a question. every: all that share a word with it (a search box);
// otherwise only those the question states: most of the words of the statement, or near its phrasings (see NEAR).
function rumourResults(index, query, lang, { every = false, module, heard = false, text = "", open = false } = {}) {
  const idf = index.idfAll[lang];
  let total = 0;
  for (const t of query.set) total += (idf.has(t) ? weightOf(index, t) * idf.get(t) : UNKNOWN_WEIGHT * index.maxIdf[lang]) * FIELD.keyword;
  const near = open ? null : nearPhrasings(index, text, lang);
  const keys = near ? near.keys : null;
  // put plainly, a question that names something no item speaks of, though the answers and topics do ("cow's milk"),
  // asks about that, and is never read as a rumour: any idea of kb.concepts no item names, or an ordinary word of a
  // question button or a topic title (an ordinary word no item holds is too often only the asker's own detail)
  const titled = index.near[lang] ? index.near[lang].titled : null;
  const elsewhere = !!keys && !heard && [...keys.known].some((k) => !index.subjectDf[lang].has(k) && (k.startsWith(CONCEPT_PREFIX) || (titled && titled.has(k))));
  const out = [];
  const candidates = [];
  const cores = new Map(); // entry -> { core, coreNamed }
  const plain = lang === "ar" ? normalizeAr(text) : normalizeEn(text);
  const jab = !!keys && jabNamed(index, text, plain, lang);
  for (const doc of index.rumourDocs[lang]) {
    if (module && doc.module !== module) continue;
    const found = scoreDoc(index, doc, query, lang, idf);
    let claim = 0;
    for (const words of doc.claims || [doc.claim]) {
      let all = 0;
      let said = 0;
      for (const t of words) {
        const w = weightOf(index, t) * (idf.get(t) || 1);
        all += w;
        if (query.set.has(t)) said += w;
      }
      claim = Math.max(claim, all ? said / all : 0);
    }
    // near its phrasings and of its subject. enough: near enough to be the one meant (as hearsay, a lower closeness
    // will do when the item holds most of the subject); close: near enough on its own, that is, put as hearsay, or
    // put plainly and at least as near as to any phrasing of an answer or a topic
    const fit = near ? near.items.get(doc) : null;
    const subject = fit ? ofSubject(index, doc, keys, lang) : null;
    // and the question names enough of the item's own claim; put plainly, every idea nearly all its phrasings name;
    // put as hearsay without them, no idea of the role "topic" that none of its phrasings names (see strayIdea)
    const named = fit ? claimNamed(index, doc, keys, lang) : 0;
    const coreNamed = fit ? doc.core.filter((k) => coreHeld(k, keys)).length : 0;
    // an idea of the question that none of the item's phrasings names makes it another question: put plainly, always
    // ("can I breastfeed after a caesarean?" is not "after one caesarean every birth is a caesarean"); put as hearsay,
    // when the question also lacks one of the item's core ideas
    const stray = !!fit && (!heard || coreNamed < doc.core.length) && strayIdea(index, doc, keys, heard);
    // the ideas an item says it needs ("needs" in its data: both vaccines of "the HPV and hepatitis B vaccines protect
    // against the same infection"), and the limit of a claim about a limit, must be named
    // and a claim about a vaccine is never one about the illness alone, nor the other way round: whether the question
    // names a vaccine (or the child's jabs) must agree with the item's core («بقولوا الإنفلونزا ما بتفرق على الحامل» is
    // not "the flu jab is safe in pregnancy")
    const jabbed = !!fit && doc.core.includes(VACCINE_IDEA) !== jab && (doc.core.includes(VACCINE_IDEA) || !doc.ideas.has(VACCINE_IDEA));
    const barred = stray || jabbed || (!!fit && doc.needs.some((k) => !keys.has(k))) || (doc.threshold && !LIMIT_NAMED[lang].test(plain));
    // put plainly as a question, the claim's form goes unsaid: "does a breastfed baby need his vaccines?" asks whether
    // milk is enough
    const plainNamed = fit ? doc.core.filter((k) => coreHeld(k, keys) || CLAIM_FORM.has(k)).length : 0;
    const whole = !!fit && !barred && (heard || plainNamed === doc.core.length);
    const enough = whole && subject.ok && named >= CLAIM_NAMED[heard ? "heard" : "plain"] && (fit.best >= NEAR || (heard && coreNamed === doc.core.length && fit.best >= NEAR_HEARD && fit.held >= NEAR_HELD[lang] && subject.share >= SUBJECT_SHARE));
    const close = enough && (heard || fit.best >= near.nearestOther || nearerInSubject(index, near, fit.best, subject.share, keys, lang));
    const worded = doc.wordings.has(query.signature);
    const entry = {
      type: "rumour",
      rumour: doc.rumour,
      score: found ? found.score : 0,
      coverage: found && total ? Math.min(1, found.base / total) : 0,
      strong: found ? found.strong : 0,
      hits: found ? found.hits : [],
      claim,
      near: fit ? fit.fit : 0,
      nearest: fit ? fit.best : 0,
      close,
      lift: RUMOUR_LIFT * (heard ? HEARSAY_LIFT : 1),
      share: subject ? subject.share : 0,
      rank: fit ? fit.fit + SUBJECT_RANK * subject.share + NAMED_RANK * named : 0,
    };
    if (enough) candidates.push(entry);
    cores.set(entry, { core: doc.core, coreNamed, ideas: doc.ideas });
    // put plainly, a question states the claim only when it also names every idea nearly all its phrasings name (the
    // vaccine, which weighs almost nothing among the words of "a child with a cold cannot have his vaccine"); an open
    // question ("how much water should a pregnant woman drink?") states none, whatever words it shares
    entry.stated = worded || (claim >= CLAIM_SHARE && !open && !barred && (heard || !fit || plainNamed === doc.core.length));
    if (!every && !entry.stated && !close) continue;
    if (!found && !close) continue;
    out.push(entry);
  }
  // A search box lists by score alone. Otherwise, once one item is near the question on its own, the item that leads
  // is the one near enough that is nearest overall and holds most of the question's subject; the others follow by score.
  if (every) return out.sort((a, b) => b.score - a.score);
  let lead = null;
  // an item whose core ideas the question names in full goes before one it names only in part, unless that one is
  // much nearer (then the question names its missing idea in words no idea holds: «العلاقة» for intimacy)
  const full = (r) => cores.get(r).coreNamed === cores.get(r).core.length;
  const partNearest = Math.max(0, ...candidates.filter((r) => !full(r)).map((r) => r.nearest));
  const whole = candidates.filter((r) => full(r) && r.nearest >= partNearest * (1 - FULL_WINDOW));
  const pool = whole.length ? whole : candidates;
  if (!elsewhere && out.some((r) => r.close)) for (const r of pool) if (!lead || r.rank > lead.rank) lead = r;
  if (lead) lead.close = true;
  const rest = out.filter((r) => r !== lead && r.stated).sort((a, b) => b.score - a.score);
  for (const r of rest) r.close = false;
  if (lead && near) {
    lead.others = near.others;
    // how much of the question's subject a reviewed answer holds, beside the item's own share
    const subjects = index.near[lang].subjects;
    lead.cardShare = (id) => (subjects.has(id) ? ofSubject(index, subjects.get(id), keys, lang).share : 0);
    // the ideas of the question; whether the item names them all; whether an answer's question button and keywords
    // miss one of them, or its question button names one the question does not (see rumourFirst)
    const ideas = [...keys].filter((k) => isIdea(index, k));
    const held = cores.get(lead).ideas;
    lead.ideasHeld = ideas.length > 0 && ideas.every((k) => held.has(k));
    lead.cardOff = (id) => {
      const s = subjects.get(id);
      return !s || [...s.ideas].some((k) => !keys.has(k)) || ideas.some((k) => !s.subject.has(k));
    };
  }
  return lead ? [lead, ...rest] : rest;
}

// Does the question name an idea (of the role "topic") that no phrasing of the item names? Such a question is about
// something else: "any medicine harms the baby" is not "any vaccine harms the baby", though the two share every other
// word, and "is the flu jab free in pregnancy?" is not "the flu jab is recommended in pregnancy".
// Put plainly, a feeling or a complaint the person adds ("I'm scared", "it hurts") is how she asks, not what about.
function strayIdea(index, doc, keys, heard = true) {
  for (const k of keys) {
    if (!k.startsWith(CONCEPT_PREFIX) || doc.ideas.has(k)) continue;
    const id = k.slice(CONCEPT_PREFIX.length);
    if (index.roleOf.get(id) === "topic" && (heard || !STRAY_CONTEXT.has(id))) return true;
  }
  return false;
}
const STRAY_CONTEXT = new Set(["fear", "pain", "sick", "cry"]);

// An idea that can say what a question is about: one of the role "topic", or the vaccine itself.
function isIdea(index, k) {
  if (!k.startsWith(CONCEPT_PREFIX)) return false;
  const id = k.slice(CONCEPT_PREFIX.length);
  return id === "vaccine" || index.roleOf.get(id) === "topic";
}

// How much of the subject of the item's own claim the question names: the most, over its statement and phrasings,
// of the subject words of one of them (weighed by rarity among the items) that the question holds.
function claimNamed(index, doc, keys, lang) {
  const df = index.subjectDf[lang];
  const n = index.rumourDocs[lang].length || 1;
  let most = 0;
  for (const words of doc.claimKeys || []) {
    let all = 0;
    let held = 0;
    for (const k of words) {
      const count = df.get(k);
      if (!count) continue;
      const w = Math.log(1 + n / count);
      all += w;
      if (keys.has(k)) held += w;
    }
    if (all && held / all > most) most = held / all;
  }
  return most;
}

// Put plainly, is a question at least as near to an item as to every answer and topic, once those that hold less of
// its subject are allowed to be a little nearer (see SUBJECT_EDGE)?
function nearerInSubject(index, near, best, share, keys, lang) {
  const subjects = index.near[lang].subjects;
  for (const [id, v] of near.others) {
    if (v <= best) continue;
    if (v * (1 - SUBJECT_WINDOW) > best) return false;
    if (share < (subjects.has(id) ? ofSubject(index, subjects.get(id), keys, lang).share : 0) + SUBJECT_EDGE) return false;
  }
  return true;
}

// Does a rumour-or-fact result come before this answer or topic?
function rumourFirst(r, other) {
  if (other.score >= EXACT_BUTTON) return false;
  // the item the question is near comes before the topics, and before a reviewed vaccine answer unless the question
  // is as near to that answer's own question button or keywords, or holds the question's subject as well as the item
  if (r.close) {
    if (other.type !== "card") return true;
    const there = (r.others && r.others.get(other.card.id)) || 0;
    if (r.nearest > there * (1 + TIE)) return true;
    // an older vaccine statement as near as its own reviewed answer: that answer is given, as its correction; but a
    // question in the answer's own words (its question button or a keyword) gets the answer as it stands
    if (r.rumour.fromCard && r.rumour.cardId === other.card.id) return there < 1 - TIE && r.nearest >= there * (1 - TIE);
    if (r.nearest < there * (1 - SUBJECT_WINDOW)) return false;
    // an item that names every idea of the question, before an answer that misses one of them or whose question button
    // names one the question does not ("I have the flu, can I breastfeed?" is not "the flu vaccine while breastfeeding")
    if (r.ideasHeld && r.cardOff && r.cardOff(other.card.id)) return true;
    return !!r.cardShare && r.share >= r.cardShare(other.card.id) + SUBJECT_EDGE;
  }
  // a reviewed vaccine answer that fits equally well keeps its place
  if (other.type === "card") return r.score > other.score * (1 + TIE);
  const own = !!r.rumour.topicId && !!other.topic && other.topic.id === r.rumour.topicId;
  return r.score * r.lift * (own ? OWN_TOPIC_LIFT : 1) >= other.score * (1 - TIE);
}

// The answers that fit a question, best first.
// Each result: { type: "card" | "topic", card?, topic?, section?, score, coverage, hits }, and, when rumours are
// asked for (rumours: true, or type: "rumour" for those alone), { type: "rumour", rumour, score, coverage, hits }.
export function search(index, text, { lang, limit = 5, module, type, rumours: withRumours = false } = {}) {
  ready(index);
  const language = lang || detectLang(text);
  const heard = withoutHearsay(text, language);
  let query = readQuery(index, heard.text, language);
  if (heard.found && !query.set.size) query = readQuery(index, text, language);
  if (type === "rumour") return query.set.size ? rumourResults(index, query, language, { every: true, module, heard: heard.found, text: heard.text }).slice(0, limit) : [];
  const button = index.buttons.get(exactKey(text));
  if (!query.set.size && !button) return [];
  const results = [];
  for (const doc of index.docs[language]) {
    if (module && doc.module !== module) continue;
    if (type && doc.type !== type) continue;
    const found = scoreDoc(index, doc, query, language);
    const exact = doc.type === "card" && button === doc.id;
    if (!found && !exact) continue;
    const base = found ? found.base : 0;
    const result = {
      type: doc.type,
      score: (found ? found.score : 0) + (exact ? EXACT_BUTTON : 0),
      coverage: exact ? 1 : query.total ? Math.min(1, base / query.total) : 0,
      strong: exact ? 1 : found.strong,
      hits: found ? found.hits : [],
    };
    if (doc.type === "card") result.card = doc.card;
    else {
      result.topic = doc.topic;
      result.section = bestSection(index, doc, query, language);
    }
    results.push(result);
  }
  // Best score first. When a reviewed vaccine answer and a health topic fit equally well,
  // the vaccine answer comes first.
  results.sort((a, b) => {
    const close = Math.abs(a.score - b.score) <= TIE * Math.max(a.score, b.score);
    if (close && a.type !== b.type) return a.type === "card" ? -1 : 1;
    return b.score - a.score || (a.type === "card" ? -1 : 1);
  });
  if (!withRumours || type || !index.rumourDocs[language].length) return results.slice(0, limit);
  // The rumour-or-fact items whose claim the question states take their place among the answers and topics,
  // whose own order stays as it is.
  const found = rumourResults(index, query, language, { module, heard: heard.found, text: heard.text, open: !heard.found && OPEN_QUESTION[language].test(String(text || "")) });
  if (!found.length) return results.slice(0, limit);
  const slots = results.map(() => []);
  const last = [];
  // when the item that leads yields to its own reviewed answer (asked in that answer's own words), no other item
  // goes before that answer either
  let floor = -1;
  for (const r of found) {
    const at = results.findIndex((other, i) => i > floor && rumourFirst(r, other));
    if (r === found[0] && r.close && r.rumour.fromCard) {
      const own = results.findIndex((other) => other.type === "card" && other.card.id === r.rumour.cardId);
      if (own >= 0 && (at < 0 || at > own)) floor = own;
    }
    (at < 0 ? last : slots[at]).push(r);
  }
  const merged = [];
  results.forEach((other, i) => merged.push(...slots[i], other));
  merged.push(...last);
  return merged.slice(0, limit);
}

// A rumour-or-fact item and the answer or topic it is tied to are one subject: neither makes the other unsure.
function sameSubject(a, b) {
  const [r, other] = a.type === "rumour" ? [a, b] : b.type === "rumour" ? [b, a] : [null, null];
  if (!r || other.type === "rumour") return false;
  return (!!other.card && other.card.id === r.rumour.cardId) || (!!other.topic && other.topic.id === r.rumour.topicId);
}

// The single best answer, and whether it is sure enough to be given without asking the AI.
// rumours: true lets a rumour-or-fact item be the best answer when the question states its claim.
export function best(index, text, { lang, module, rumours: withRumours = false } = {}) {
  const results = search(index, text, { lang, limit: withRumours ? 6 : 3, module, rumours: withRumours });
  const top = results[0];
  // an item the question is near (see NEAR) is sure enough, whatever its score
  const near = top && top.type === "rumour" && top.close;
  if (!top || (top.score <= 0 && !near)) return null;
  const next = withRumours ? results.slice(1).find((r) => !sameSubject(top, r)) : results[1];
  const lift = top.type === "rumour" && next && next.type === "topic" ? top.lift : 1;
  const clear = !next || top.score * lift >= next.score * CONFIDENT_LEAD || top.score >= EXACT_BUTTON;
  const confident = near || (top.strong >= 1 && top.coverage >= CONFIDENT_COVERAGE && clear);
  const out = { type: top.type, score: top.score, coverage: top.coverage, confident, hits: top.hits };
  if (top.type === "rumour") {
    out.rumour = top.rumour;
    out.claim = top.claim;
    out.near = top.near;
    out.close = !!near;
  } else if (top.type === "card") out.card = top.card;
  else {
    out.topic = top.topic;
    out.section = top.section;
  }
  return out;
}

// Two answers that fit a question almost equally well: { first, second } (search results), or null when one
// answer is clearly ahead or neither fits. The conversation then asks which of the two is meant.
export function closest(index, text, { lang } = {}) {
  const results = search(index, text, { lang, limit: 3 });
  const [first, second] = results;
  if (!first || !second || first.score >= EXACT_BUTTON) return null;
  const fits = (r) => r.strong >= 1 && r.coverage >= CONFIDENT_COVERAGE;
  if (!fits(first) || !fits(second)) return null;
  if (first.score >= second.score * CONFIDENT_LEAD) return null;
  const same = (a, b) => (a.card && b.card && a.card.id === b.card.id) || (a.topic && b.topic && a.topic.id === b.topic.id);
  return same(first, second) ? null : { first, second };
}

// The childhood visits around an age in months, read from the visit ids of the schedule (birth, m2 … m18, school):
// { at, last, next }. `at` is the visit given at that age; otherwise `last` is the latest visit already due and
// `next` the one that follows. School years start at six years.
const SCHOOL_MONTHS = 72;
export function visitsForAge(kb, months) {
  const list = [];
  for (const v of (kb && kb.schedule && kb.schedule.visits) || []) {
    const m = /^m(\d+)$/.exec(v.id);
    const age = v.id === "birth" ? 0 : v.id === "school" ? SCHOOL_MONTHS : m ? Number(m[1]) : null;
    if (age != null) list.push({ visit: v, age });
  }
  list.sort((a, b) => a.age - b.age);
  if (!list.length || !(months >= 0)) return { at: null, last: null, next: null };
  const school = list.find((x) => x.visit.id === "school");
  if (school && months >= SCHOOL_MONTHS - 6) return { at: school.visit, last: null, next: null };
  const exact = list.find((x) => x.visit.id !== "school" && Math.abs(x.age - months) <= (x.age === 0 ? 0.3 : 0.26));
  const next = list.find((x) => x.age > months + 0.26) || null;
  if (exact) return { at: exact.visit, last: null, next: next ? next.visit : null };
  const before = list.filter((x) => x.age < months);
  return { at: null, last: before.length ? before[before.length - 1].visit : null, next: next ? next.visit : null };
}

// ---------------------------------------------------------------------------------------------
// Questions that need one short clarifying question first
// ---------------------------------------------------------------------------------------------

const FILLER_AR = new Set(
  ("عن احكيلي احكي خبريني خبرني معلومات معلومه بدي اعرف شو هو هي ما هل اريد اسال سوال ممكن لو سمحتي سمحت عندي دكتوره دكتور يا " +
    "مرحبا سلام السلام عليكم اشرحيلي اشرحي لي قوليلي بخصوص حول موضوع").split(" ")
);
const FILLER_EN = new Set(
  ("about tell me the what is info information i want to know ask a question please can you explain need do hello hi dr doctor " +
    "salma on regarding more some s it for give get should").split(" ")
);

function leftover(text, phrase, filler) {
  return text
    .replace(phrase, " ")
    .split(" ")
    .filter((w) => w && !filler.has(w));
}

const CLARIFY = {
  year: {
    ar: {
      // The wording of this question is given in the reviewed material.
      question: "تقصد مطعوم الطفل على عمر سنة، أم مطعوم الإنفلونزا الموسمي؟",
      options: [
        { label: "مطعوم الطفل على عمر سنة", value: "مطاعيم الطفل على عمر سنة", visitId: "m12" },
        { label: "مطعوم الإنفلونزا الموسمي", value: "ليش مطعوم الإنفلونزا كل سنة؟", cardId: "R03" },
      ],
    },
    en: {
      question: "Do you mean the child's vaccines at one year of age, or the seasonal flu vaccine?",
      options: [
        { label: "The child's vaccines at one year", value: "The child's vaccines at one year of age", visitId: "m12" },
        { label: "The seasonal flu vaccine", value: "Why a flu vaccine every year?", cardId: "R03" },
      ],
    },
  },
  allergy: {
    ar: {
      question: "شو اللي صار بالضبط؟ حساسية من أكل مثل البيض، تحسّس بعد مطعوم سابق، أم ربو وضيق نفس؟",
      options: [
        { label: "حساسية من البيض أو من أكل", value: "هل تمنع حساسية البيض مطعوم الإنفلونزا؟", cardId: "R06" },
        { label: "تحسّس بعد مطعوم سابق", value: "تحسّس بعد مطعوم سابق", cardId: "R06" },
        { label: "ربو أو حساسية صدر", value: "عنده ربو، هل يأخذ مطعوم الإنفلونزا؟" },
      ],
    },
    en: {
      question: "What actually happened? A food allergy such as egg, a reaction after an earlier vaccine, or asthma and wheezing?",
      options: [
        { label: "Egg or food allergy", value: "Egg allergy: can I have the flu vaccine?", cardId: "R06" },
        { label: "A reaction after an earlier vaccine", value: "Allergic reaction to an earlier vaccine", cardId: "R06" },
        { label: "Asthma or a chest allergy", value: "He has asthma. Can he have the flu vaccine?" },
      ],
    },
  },
  flu: {
    ar: {
      question: "تقصد الإنفلونزا الموسمية، أم نقط الروتا للإسهال، أم اسمًا مكتوبًا على البطاقة؟",
      options: [
        { label: "الإنفلونزا الموسمية", value: "ليش مطعوم الإنفلونزا كل سنة؟", cardId: "R03" },
        { label: "نقط الروتا", value: "مطعوم الروتا", vaccineId: "rota" },
        { label: "اسم مكتوب على البطاقة (Hib)", value: "هل مطعوم السحايا هو نفسه مطعوم الرئة؟", cardId: "A27", vaccineId: "hib" },
      ],
    },
    en: {
      question: "Do you mean seasonal flu, the rotavirus drops, or a name written on the card?",
      options: [
        { label: "Seasonal flu", value: "Why a flu vaccine every year?", cardId: "R03" },
        { label: "Rotavirus drops", value: "Rotavirus vaccine", vaccineId: "rota" },
        { label: "A name on the card (Hib)", value: "Is the meningitis vaccine the same as the pneumococcal one?", cardId: "A27", vaccineId: "hib" },
      ],
    },
  },
  pneumonia: {
    ar: {
      question: "لمين المطعوم: لطفل رضيع، أم لشخص بالغ أو كبير في السن؟",
      options: [
        { label: "لطفل رضيع", value: "متى جرعات مطعوم المكورات الرئوية للرضّع في الأردن؟", cardId: "R13" },
        { label: "لشخص بالغ أو كبير في السن", value: "هل مطعوم الرئة كل سنة؟", cardId: "R14" },
        { label: "لشخص عنده مرض مزمن", value: "السكري ومطعوم الرئة", cardId: "R28" },
      ],
    },
    en: {
      question: "Who is the vaccine for: a baby, or an adult or older person?",
      options: [
        { label: "A baby", value: "When are the PCV doses for babies in Jordan?", cardId: "R13" },
        { label: "An adult or older person", value: "Is the pneumonia vaccine needed every year?", cardId: "R14" },
        { label: "Someone with a long-term condition", value: "Diabetes and the pneumococcal vaccine", cardId: "R28" },
      ],
    },
  },
};

function clarifyKind(text, lang) {
  if (lang === "ar") {
    const s = normalizeAr(markUmrah(text));
    if (/(^| )(مطعوم|مطاعيم|لقاح|طعم|ابره|تطعيم) (ال)?سنه( |$)/.test(s) && !/انفلونزا|فلونزا|كريب|موسم|عمر|طفل|ابن|بنت|رضيع|توحد|حصب|كل سنه|ريه|ولد/.test(s)) return "year";
    if (/(انفلونزا|فلونزا|نزله|برد) (ال)?(معده|معويه|امعاء)/.test(s) || (/(^| )(hib|هيب|المستدميه)( |$)/.test(s) && /انفلونزا/.test(s) && !/سحايا|ريه/.test(s))) return "flu";
    if (/حساسيه|تحسس/.test(s) && !/بيض|سابق|قبل|ربو|لسان|نفس|تنفس|تورم|انتفخ|انتفاخ|جيلاتين|حليب|بنسلين|شديد|صدمه|دوا|دواء|طوارئ|بلغ|تبليغ|مطعوم ال/.test(s)) return "allergy";
    const phrase = /(مطعوم|مطاعيم|لقاح|طعم|ابره|تطعيم) (ال)?(ريه|التهاب الريوي|التهاب ريوي|التهاب الريه|صدر|مكورات الريويه|مكورات ريويه|مكورات|ذات الريه)/;
    if (phrase.test(s) && !leftover(s, phrase, FILLER_AR).length) return "pneumonia";
    return null;
  }
  const s = normalizeEn(text).replace(/[.']/g, " ").replace(/\s+/g, " ").trim();
  if (/\b(the )?(one |1 )?year(ly)? (vaccine|shot|jab|injection)s?\b/.test(s) && !/flu|influenza|child|baby|kid|son|daughter|old|month|pneumo|every year|autism|measles|mmr/.test(s)) return "year";
  if (/\b(stomach|gastric|tummy) (flu|bug)\b/.test(s) || (/\bhib\b/.test(s) && /\b(flu|influenza)\b/.test(s) && !/mening|pneumo/.test(s))) return "flu";
  if (/\ballerg(y|ic|ies)\b/.test(s) && !/egg|previous|earlier|last time|asthma|breath|tongue|throat|swell|severe|anaphyl|gelatin|latex|penicillin|allergic to|(food|drug|medicine|nut|peanut|dust|pollen|vaccine) allerg|report|emergency/.test(s)) return "allergy";
  const phrase = /\b((pneumonia|pneumococcal|chest infection|lung) (vaccine|shot|jab|injection)s?|pcv ?\d*( vaccine)?)\b/;
  if (phrase.test(s) && !leftover(s, phrase, FILLER_EN).length) return "pneumonia";
  return null;
}

// Returns the one short question to ask before answering, or null when the question is clear.
// Each option carries the text to ask next and, where one exists, the reviewed answer
// (`cardId`), the childhood visit (`visitId`) or the vaccine explanation (`vaccineId`) it leads to.
export function clarify(text, lang) {
  const language = lang || detectLang(text);
  const kind = clarifyKind(String(text || ""), language);
  if (!kind) return null;
  const entry = CLARIFY[kind][language];
  return { kind, question: entry.question, options: entry.options.map((o) => ({ ...o })) };
}

// ---------------------------------------------------------------------------------------------
// Vaccine subjects that belong to the campaign's other doctor
// ---------------------------------------------------------------------------------------------

// Dr Salma's field is the health of women and children. A vaccine question outside mother and child goes, with
// a short line, to her colleague Dr Omar: travel, Hajj and Umrah, vaccines for adults and students, and the
// campaign's own seasons, games and films. A small list of words in both languages; nothing leaves the device.
const SCOPE = {
  en: {
    vaccine: /\b(vaccin\w*|shots?|jabs?|immuni[sz]\w*|boosters?|doses?)\b/,
    own: /\b(pregnan\w*|breast ?feed\w*|nursing|bab(y|ies)|infants?|newborns?|toddlers?|child(ren)?|kids?|my (son|daughter|little (one|boy|girl)))\b/,
    omar: /\b(dr|doctor) omar\b/,
    hajj: /\b(hajj|haj|hadj|umrah|umra|omra|pilgrim\w*|mecca|makkah)\b/,
    travel: /\b(travel\w*|trips?|abroad|overseas|flights?|flying)\b/,
    travelOnly: /\b(yellow fever|travel (vaccin\w*|clinic|health))\b/,
    adults: /\b(adults?|grown ?ups?|men|husbands?|students?|university|college|employees?|workers?|staff)\b/,
    campaign: /\b(seasons?|games?|quiz(zes)?|competitions?|films?|movies?)\b.*\b(campaign|dose of awareness)\b|\b(campaign|dose of awareness)\b.*\b(seasons?|games?|quiz(zes)?|competitions?|films?|movies?)\b|\b(four|4) seasons\b|\b(eight|8) vaccines\b|\bvaccine of the (season|month)\b/,
  },
  ar: {
    vaccine: /(مطعوم|مطاعيم|لقاح|لقاحات|تطعيم|تطعيمات|طعم|طعوم|جرعه|جرعات|ابره)/,
    own: /(حامل|حملي|الحمل|رضاعه|مرضع|برضع|ارضع|طفل|طفلي|طفلتي|اطفال|ابني|بنتي|ابنتي|ولدي|اولادي|رضيع|مولود|البيبي)/,
    omar: /(^| )(د|دكتور|الدكتور|للدكتور|طبيب|الطبيب) عمر( |$)/,
    hajj: /(^| )(zztravel|(و|لل|بال|ال)?حج|(ال|لل)?حجاج|(ال|لل)?حاج|مكه|(ال|لل)?مناسك)( |$)/,
    travel: /(^| )((ال|لل|بال|و)?سفر|(ال)?مسافر(ه|ين)?|اسافر|بسافر|نسافر|بنسافر|مسافرين|للخارج|خارج البلد)( |$)/,
    travelOnly: /(الحمي الصفراء|مطاعيم السفر|مطعوم السفر|عياده السفر)/,
    adults: /(^| )((لل|ال)?بالغين|(لل|ال)كبار(?! (في )?(ال)?(سن|عمر))|(لل|ال)?رجال|زوجي|جوزي|(لل|ال)?طلاب|(لل|ال)?طلبه|(ال|لل)?جامعه|جامعي|جامعيه|(ال|لل)?موظفين|(ال|لل)?عاملين)( |$)/,
    campaign: /(مواسم|موسم|فصول|لعبه|العاب|مسابقه|مسابقات|فيلم|افلام).*(الحمله|حمله|جرعه وعي)|(الحمله|حمله|جرعه وعي).*(مواسم|موسم|فصول|لعبه|العاب|مسابقه|مسابقات|فيلم|افلام)|الفصول الاربعه|المطاعيم الثمانيه|مطعوم (الموسم|الشهر)/,
  },
};

// Which of Dr Omar's subjects a question is about: "omar" (he is asked for by name), "hajj", "travel", "adults"
// or "campaign"; null when the question stays with Dr Salma.
export function outsideScope(text, lang) {
  const language = lang || detectLang(text);
  const rules = SCOPE[language === "ar" ? "ar" : "en"];
  const s = language === "ar" ? normalizeAr(markUmrah(endStops(text))) : normalizeEn(endStops(text)).replace(/'/g, "");
  if (!s) return null;
  if (rules.omar.test(s)) return "omar";
  // Hajj and Umrah are his, unless the question is about a pregnancy or a child and asks nothing about a vaccine
  if (rules.hajj.test(s) && (rules.vaccine.test(s) || !rules.own.test(s))) return "hajj";
  if (rules.travelOnly.test(s) || (rules.travel.test(s) && rules.vaccine.test(s))) return "travel";
  if (rules.campaign.test(s)) return "campaign";
  // a vaccine for an adult or a student, when the question is not about a pregnancy or a child
  if (rules.adults.test(s) && rules.vaccine.test(s) && !rules.own.test(s)) return "adults";
  return null;
}

// ---------------------------------------------------------------------------------------------
// Grounding passages and sources
// ---------------------------------------------------------------------------------------------

// The paragraphs and table rows that best support an answer to this question.
export function passages(index, text, { lang, limit = 6 } = {}) {
  ready(index);
  const language = lang || detectLang(text);
  const query = new Set(analyse(index, text, language, { repair: true }));
  if (!query.size) return [];
  const scored = [];
  for (const item of index.passages) {
    let s = 0;
    for (const t of query) if (item.terms.has(t)) s += weightOf(index, t) * (index.passageIdf.get(t) || 1);
    if (s <= 0) continue;
    if (item.lang === language) s *= 1.15;
    scored.push({ item, s: s / Math.sqrt(8 + item.terms.size) });
  }
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map(({ item, s }) => {
    const out = { id: item.id, text: item.text, sources: item.sources.slice(), lang: item.lang, score: s };
    if (item.arDraft) out.arDraft = true;
    return out;
  });
}

function sourcesOf(result) {
  if (!result) return [];
  if (result.type === "rumour" || result.rumour) return (result.rumour && result.rumour.src) || [];
  if (result.type === "card" || result.card) return result.card.sources || [];
  const points = (result.section && result.section.points) || [];
  return points.slice(0, 4).flatMap((p) => p.src || []);
}

// The sources that stand behind a reply the AI gave without naming them:
// those of the reviewed answer closest to the question, then of the answers and
// paragraphs closest to the reply itself. Only ids that resolve are returned.
export function inferSources(index, question, answer, { limit = 5 } = {}) {
  const ids = [];
  const add = (list) => {
    for (const id of list || []) {
      const known = (index.kb.sources && index.kb.sources[id]) || (index.health.sources && index.health.sources[id]);
      if (known && !ids.includes(id)) ids.push(id);
    }
  };
  const q = String(question || "");
  const a = String(answer || "");
  if (q.trim()) {
    const top = best(index, q, { lang: detectLang(q) });
    if (top && (top.confident || top.coverage >= 0.3)) add(sourcesOf(top));
  }
  if (a.trim()) {
    for (const r of search(index, a, { lang: detectLang(a), limit: 2 })) if (r.coverage >= 0.3 && r.strong >= 1) add(sourcesOf(r));
  }
  if (ids.length < 2) {
    const both = `${q} ${a}`.trim();
    if (both) for (const p of passages(index, both, { lang: detectLang(both), limit: 2 })) add(p.sources);
  }
  return ids.slice(0, limit);
}
