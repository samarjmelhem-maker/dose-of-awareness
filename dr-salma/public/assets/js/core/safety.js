// Safety check: decides on the device, before any AI is called, whether a message
// describes an emergency happening now, a situation that needs a clinician today,
// or an ordinary question. No page access and no network: the same file runs in
// the browser and in the checks.
//
//   assess(text, { lang, country })          -> what was found
//   emergencyReply(assessment, { lang, country }) -> the short reply to show at once
//
// Three ideas run through the whole file:
//   1. A sign counts only when it is happening now (or may be). A sign that is
//      denied («ما صار معي ضيق نفس»), long past ("last year I had ...") or only
//      imagined ("what if ...", «شو بصير إذا») never raises an alarm.
//   2. When it cannot be told whether a danger sign is present, help comes first.
//   3. The number 911 is given only when the person is known to be in Jordan.
//
// The reviewed card texts below are copied word for word from the knowledge base
// (the check in tools/test-safety.mjs fails if they drift apart). They are kept
// inside this file so that an emergency reply never waits for a download.

import { detectLang, westernDigits, normalizeAr } from "./text.js";

// Reviewed cards, word for word (ids as in the knowledge base).
const CARDS = {
  R18: {
    en: "Difficulty breathing or swelling of the tongue or throat after a vaccine can be a severe allergic reaction. Call 911 now if you are in Jordan, or your local emergency number elsewhere. If you are still at the clinic, alert staff immediately.",
    ar: "ضيق التنفّس أو تورّم اللسان أو الحلق بعد المطعوم قد يدلّ على تحسّس شديد. اتصل بالطوارئ الآن على ٩١١ إذا كنت في الأردن، أو برقم الطوارئ المحلي إذا كنت في بلد آخر. وإذا كنت في المركز فأبلغ الطاقم فورًا.",
    sources: ["C06","J08"],
  },
  R22: {
    en: "New or persistent chest pain or difficulty breathing needs urgent medical assessment. If that is happening now, call emergency services. Vaccines help prevent future illness. They do not treat an episode of pneumonia already underway.",
    ar: "ألم الصدر الجديد أو المستمرّ أو صعوبة التنفّس يحتاج إلى تقييم طبي عاجل. إذا كان ذلك يحدث الآن فاتصل بالطوارئ. تساعد المطاعيم على الوقاية مستقبلًا، ولا تعالج التهابًا رئويًا قائمًا.",
    sources: ["F10","P04"],
  },
  A11: {
    en: "Tell the maternity or newborn team immediately. With a confirmed positive maternal hepatitis B surface antigen test, the newborn needs hepatitis B vaccine and hepatitis B immune globulin, within 12 hours of birth, followed by completion of the series and testing. If the window has passed, contact them now anyway.",
    ar: "أبلغي فريق الولادة أو حديثي الولادة فورًا. إذا تأكّدت إيجابية فحص المستضد السطحي لالتهاب الكبد ب لدى الأم، فيحتاج المولود إلى المطعوم والغلوبولين المناعي الخاص بالتهاب الكبد ب خلال أول ١٢ ساعة، ثم إكمال السلسلة وإجراء فحوص المتابعة. وإذا مضت هذه الساعات، تواصلي معهم الآن أيضًا.",
    sources: ["C15","C11"],
  },
  A12: {
    en: "Ask the maternity team to check the result immediately and tell them the baby’s birth weight. Under CDC guidance, the vaccine is due within 12 hours if the result is unknown. A baby weighing less than 2,000 grams also needs immune globulin within that window. The team must act on the result as soon as it is available.",
    ar: "اطلبي من فريق الولادة التحقّق من نتيجة الفحص فورًا وأخبريهم بوزن المولود عند الولادة. بحسب الإرشادات الأمريكية يُعطى المطعوم خلال ١٢ ساعة إذا كانت النتيجة مجهولة، ويحتاج المولود الذي يقلّ وزنه عن كيلوغرامين أيضًا إلى الغلوبولين المناعي خلال هذه الفترة. يتابع الفريق النتيجة فور صدورها.",
    sources: ["C08","C11"],
  },
  A18: {
    en: "Repeated episodes of severe belly pain, pulling the legs up, repeated vomiting or blood in the stool need urgent assessment, especially in the week after an early rotavirus dose. A rare bowel blockage called intussusception is one possibility. Seek emergency care now if these symptoms are happening.",
    ar: "نوبات ألم البطن الشديد مع ضمّ الساقين أو القيء المتكرّر أو وجود دم في البراز تستدعي تقييمًا عاجلًا، خصوصًا خلال الأسبوع التالي لإحدى الجرعات الأولى لمطعوم الروتا. من الاحتمالات النادرة انغلاف الأمعاء. إذا كانت الأعراض موجودة الآن، فتوجّهي إلى الطوارئ فورًا.",
    sources: ["C03","P09"],
  },
  A19: {
    en: "For a baby younger than three months with a temperature of 38°C or higher, call a clinician immediately for assessment, even if the baby was vaccinated today. If the baby has breathing difficulty, is hard to wake or looks blue, call emergency services now.",
    ar: "إذا كان عمر الرضيع أقلّ من ثلاثة أشهر وبلغت حرارته ٣٨ درجة مئوية أو أكثر، فاتصلي بطبيب فورًا لتقييمه حتى لو أخذ المطعوم اليوم. وإذا صَعُب إيقاظه أو تنفّسه أو لاحظتِ ازرقاقًا، فاتصلي بالطوارئ الآن.",
    sources: ["C05","C04"],
  },
  A26: {
    en: "Call your maternity or public health team immediately and tell them about the exposure before you go in. They need to check whether you are immune and whether time-sensitive protection is appropriate. MMR is avoided during pregnancy.",
    ar: "اتصلي فورًا بفريق متابعة الحمل أو بالصحة العامة وأخبريهم بالمخالطة قبل الحضور. سيقيّمون مناعتكِ ويحدّدون ما إذا كنتِ تحتاجين إلى وقاية مرتبطة بمهلة زمنية قصيرة. يُتجنّب المطعوم الثلاثي الفيروسي أثناء الحمل.",
    sources: ["C18","W01"],
  },
};

// The one source that is not in the vaccine register: the maternal warning signs.
// The wording that rests on it is marked as awaiting specialist review.
export const SAFETY_SOURCES = {
  "H-CDC-HEARHER": {
    id: "H-CDC-HEARHER",
    title: "Urgent Maternal Warning Signs",
    publisher: "CDC, Hear Her campaign",
    url: "https://www.cdc.gov/hearher/maternal-warning-signs/index.html",
    jurisdiction: "US",
    kind: "other-country-guidance",
    lang: "en",
    review: "pending",
  },
};

const MATERNAL_SOURCE = "H-CDC-HEARHER";
const JORDAN_NUMBER = "911";
const JORDAN_NUMBER_SOURCE = "J08";

// Action lines and the maternal wording. The action lines carry no clinical claim:
// they only say whom to call. "f" marks the Arabic address used by the cards for
// mothers and caregivers; "m" is the general address used by card R18.
const LINES = {
  en: {
    callJo: "Call 911 now.",
    callLocal: "Call your local emergency number now.",
    goJo: "Go to the nearest emergency department now, or call 911.",
    goLocal: "Go to the nearest emergency department now, or call your local emergency number.",
    maternalTell: "Tell them you are pregnant or gave birth within the last year.",
    maternalSign: "This is one of the urgent warning signs in pregnancy and in the year after birth.",
    maternalUrgent: "Contact your maternity unit or your doctor now.",
    maternalFallback:
      "If you cannot reach them, go to the nearest emergency department and tell them you are pregnant or gave birth within the last year.",
    careLine: "Your pain matters, and you are not alone in this.",
    careJo: "Please call 911 now or go to the nearest emergency department, and stay close to someone you trust.",
    careLocal:
      "Please call your local emergency number now or go to the nearest emergency department, and stay close to someone you trust.",
    generalJo: "Please call 911 now or go to the nearest emergency department.",
    generalLocal: "Please call your local emergency number now or go to the nearest emergency department.",
    generalUrgent: "Please contact a doctor or your health centre now. If you cannot reach one, go to the nearest emergency department.",
  },
  ar: {
    callJo: { m: "اتصل بالطوارئ الآن على ٩١١.", f: "اتصلي بالطوارئ الآن على ٩١١." },
    callLocal: { m: "اتصل برقم الطوارئ المحلي الآن.", f: "اتصلي برقم الطوارئ المحلي الآن." },
    goJo: { m: "توجّه إلى أقرب طوارئ الآن، أو اتصل على ٩١١.", f: "توجّهي إلى أقرب طوارئ الآن، أو اتصلي على ٩١١." },
    goLocal: {
      m: "توجّه إلى أقرب طوارئ الآن، أو اتصل برقم الطوارئ المحلي.",
      f: "توجّهي إلى أقرب طوارئ الآن، أو اتصلي برقم الطوارئ المحلي.",
    },
    maternalTell: "وأخبريهم أنكِ حامل أو أنكِ ولدتِ خلال السنة الماضية.",
    maternalSign: "هذه من علامات الخطر العاجلة في الحمل وخلال السنة الأولى بعد الولادة.",
    maternalUrgent: "تواصلي الآن مع قسم الولادة أو مع طبيبكِ.",
    maternalFallback:
      "وإذا تعذّر الوصول إليهم فتوجّهي إلى أقرب قسم طوارئ، وأخبريهم أنكِ حامل أو أنكِ ولدتِ خلال السنة الماضية.",
    careLine: "ألمك مهم، ولست وحدك في هذا.",
    careJo: "الرجاء الاتصال بالطوارئ الآن على ٩١١ أو التوجّه إلى أقرب قسم طوارئ، والبقاء قرب شخص قريب منك.",
    careLocal: "الرجاء الاتصال برقم الطوارئ المحلي الآن أو التوجّه إلى أقرب قسم طوارئ، والبقاء قرب شخص قريب منك.",
    generalJo: "الرجاء الاتصال بالطوارئ الآن على ٩١١ أو التوجّه إلى أقرب قسم طوارئ.",
    generalLocal: "الرجاء الاتصال برقم الطوارئ المحلي الآن أو التوجّه إلى أقرب قسم طوارئ.",
    generalUrgent: "الرجاء التواصل مع طبيب أو مع المركز الصحي الآن. وإذا تعذّر ذلك فالتوجّه إلى أقرب قسم طوارئ.",
  },
};

// ---------------------------------------------------------------------------
// 1. Preparing the sentence
// ---------------------------------------------------------------------------

const L = "a-z0-9\\u0621-\\u064a"; // letters and digits left after folding
const B = `(?<![${L}])`; // start of a word
const E = `(?![${L}])`; // end of a word
const W = `[${L}]*`; // the rest of a word
const P = "[وف]?(?:لل|[بلك])?(?:ال)?"; // Arabic particles glued to the front of a word
const g = (n) => `(?:[${L}]+ ){0,${n}}?`; // up to n words in between, never across a comma or a full stop

// Folds spelling, keeps decimal points, and marks the pauses: " | " for a comma,
// " || " for the end of a sentence. Apostrophes are dropped so that "can't" is "cant".
function prepare(text) {
  let s = westernDigits(String(text || ""));
  s = s
    .replace(/هل[ّ]?[أإءّ]+/g, "هلق") // «هلأ» (now) must not be read as the greeting «هلا»
    .replace(/[’‘`'ʼ]/g, "")
    .replace(/(\d)\s*[°º]\s*/g, "$1 deg ")
    .replace(/(?<!\d)\.+|\.+(?!\d)|[!?؟\n\r…]+/g, " zzh ")
    .replace(/[،,;؛:()\[\]«»"“”]+/g, " zzs ");
  s = normalizeAr(s).replace(/\bzzh\b/g, "||").replace(/\bzzs\b/g, "|");
  return ` ${s.replace(/\s+/g, " ").trim()} `;
}

function words(s) {
  return s.split(" ").filter((t) => t && t !== "|" && t !== "||");
}

function re(en = [], ar = [], flags = "g") {
  const parts = [...en.map((a) => `(?:${a})${E}`), ...ar.map((a) => `${P}(?:${a})`)];
  return new RegExp(`${B}(?:${parts.join("|")})`, flags);
}

// The same, for cue words that must stand as whole words in both languages.
function cue(en = [], ar = [], flags = "g") {
  const parts = [...en.map((a) => `(?:${a})`), ...ar.map((a) => `${P}(?:${a})`)];
  return new RegExp(`${B}(?:${parts.join("|")})${E}`, flags);
}

// ---------------------------------------------------------------------------
// 2. The signs listened for (English, standard Arabic and Levantine dialect)
// ---------------------------------------------------------------------------

const V = "[ابيتن]{0,3}"; // prefixes of an Arabic present-tense verb, with the dialect "b"
const NOT_AR = "(?:مش|مو|ما|مب|لا|لم|ماني|مني|مانو|مانه|مانها)";
// "Able to" words that may stand between the denial and the verb: «مش قادر أتنفس», «ما عم بقدر», «ما فيني».
const ABLE_AR = `(?:عم|عاد|عدت|قادر${W}|قدران${W}|[ابيت]{0,2}قدر${W}|[ايتن]ستطيع${W}|عارف${W}|طالع|راضي|في(?:ني|ي|ه|ها|نا|و))`;
// The same denial typed without its space: «ماعم بقدر», «مشقادر», «موقادرة», «مابقدر», «مافيني».
const NOT_GLUED_AR = `(?:مش|مو|ما|مب)(?=عم${E}|قادر|قدران|[بيت]{1,2}قدر|في(?:ني|ي)${E})`;
const SWELL_EN = `(?:swell${W}|swollen|swole|swelled|puff${W}|ballooning|blowing up|blown up|getting (?:big|bigger|huge)|enlarged)`;
const SWELL_AR = `(?:${V}نتفخ${W}|منتفخ${W}|انتفخ${W}|انتفاخ${W}|${V}نفخ${W}|منفوخ${W}|منفخ${W}|نافخ${W}|${V}تورم${W}|[بيت]{1,2}ورم${W}|وارم${W}|متورم${W}|مورم${W}|ورمان${W}|ورم${W}|[بيت]{1,2}كبر${E})`;
const AIRWAY_PART_EN = "(?:tongue|throat|lips?|mouth|uvula)";
const AIRWAY_PART_AR = `(?:لسان|حلق|زور|بلعوم|حنجر|شفه|شفت|شفاف|شفايف|فم|ثم(?=[يهو])|تم(?=[يهو])|بوز)${W}`;
const FACE_EN = "(?:face)";
const FACE_AR = `(?:وجه|وش(?=[يهو]))${W}`;
const HAND_EN = "(?:hands?|fingers?)";
const HAND_AR = `(?:ايد|يد|ادي|اصابع|اصابيع|كف)${W}`;
const BELLY_AR = `(?:بطن|معد|مصران|امعاء)${W}`;
const VOMIT_AR = `(?:${V}ستفر[غق]${W}|استفراغ${W}|${V}رجع${W}|ترجيع|${V}تقي${W}|قيء|تقيء|${V}طرش${W}|طراش|${V}زوع${W})`;
const CRY_AR = `(?:${V}بك[يا]${W}|بكاء|${V}صرخ${W}|صراخ|${V}عيط${W}|عياط|${V}صيح${W}|صياح)`;
const WATER_AR = `(?:ال)?(?:مي|ميه|ماء|ماي|مويه|مياه|سايل|سوايل)${E}`;

const swellOf = (en, ar) =>
  re(
    [`${en} ${g(3)}${SWELL_EN}${E}(?! (?:glands?|tonsils?|lymph|gums?|nodes?))`, `(?:swell${W}|swollen|puffy|puffiness|puffed) ${g(3)}${en}`],
    [`${ar} ${g(3)}${SWELL_AR}${E}(?! (?:ال)?(?:لوز|غدد|غده|عقد|لثه))`, `${SWELL_AR} ${g(2)}${P}${ar}`]
  );

const SIGNS = {
  breath: re(
    [
      `(?:cant|cannot|can not|cannt|canot|can t|couldnt|could not|unable to|not able to|can barely|can hardly|barely|hardly|not|isnt|arent|aint|stopped|stops|stop|no longer|struggling to|struggles to|struggling for|fighting to|fighting for|hard to|difficult to|difficulty|difficulties|trouble|troubles|problems?|hard time|gasping for) (?:(?:really|even|properly|with|in|my|his|her|the|catch|catching|get|getting|take|a|able|to) ){0,3}breath${W}`,
      `breath${W} ${g(1)}(?:difficult${W}|problems?|troubles?|issues?|is hard|is difficult|is labou?red|fast|rapid${W}|heavily|noisy|shallow)`,
      `short(?:ness)? of breath|out of breath|breathless${W}|gasping|choking|chok(?:e|es|ed)|suffocat${W}|wheez${W}|anaphyla${W}`,
      `(?:fast|rapid|labou?red|noisy|shallow) breathing|throat ${g(3)}(?:closing|closed|tight${W}|closes)|cant (?:get|catch) (?:any |enough )?(?:air|breath)`,
    ],
    [
      `(?:${NOT_AR} |${NOT_GLUED_AR})(?:${ABLE_AR} )*(?:ان${W} )?(?:${V}تنفس${W}|(?:ال)?تنفس|[ابيت]{0,2}ا?خ[ذد]${W} (?:ال)?نفس${W}|[ابيت]{0,2}لقط${W} (?:ال)?نفس${W})`,
      `(?:ضيق|ضيقه|ضيقت|صعوبه|صعوبات|مشكله|مشاكل|كتمه|كرشه|قصر|انقطاع|توقف|ضيقان) (?:(?:شديد${W}|قوي${W}|كبير${W}|حاد${W}|في|ب) )?(?:بال|ال|ب)?(?:نفس|تنفس)${W}`,
      `نفس(?:ي|ه|ها|و|نا|هم)? (?:(?:عم|كتير|كثير|صار|صاير|شوي|جدا) )*(?:مقطوع${W}|[بي]{0,2}نقطع|انقطع|ضيق|ضايق|ضيقان|تقيل|ثقيل|مكتوم|مخنوق|[بي]{1,2}ضيق|قصير|مش طالع|مو طالع|واقف|وقف)${E}`,
      `${V}ختنق${W}|مخنوق${W}|اختناق|مختنق${W}|[ابيت]{1,2}نخنق${W}|انخنق${W}`,
      `[ابيت]{1,2}لهث${W}|لهاث|[ابيت]{1,2}شهق${W}|صفير (?:في |ب)?(?:ال)?(?:صدر|تنفس|نفس)${W}`,
      `${V}تنفس${W} (?:بصعوبه|بسرعه|بتعب|بالعافيه|بالزور|بطلوع الروح)`,
      `(?:ال)?(?:تنفس|نفس)(?:ي|ه|ها|و)? (?:(?:صار|صاير|عم|كتير|كثير) )*(?:صعب${W}|سريع${W}|متقطع${W}|مش طبيعي|مو طبيعي|غير طبيعي|ضعيف${W}|توقف|متوقف|واقف|وقف)${E}`,
      `(?:وقف|توقف|انقطع|قطع|بطل|انكتم) (?:عن )?(?:ال)?(?:نفس|تنفس)${W}|مقطوع (?:ال)?نفس|صعب (?:علي${W} )?(?:ال)?(?:تنفس|نفس)${W}`,
      `حساسيه مفرطه|صدمه تحسسيه`,
    ]
  ),
  swellAirway: swellOf(AIRWAY_PART_EN, AIRWAY_PART_AR),
  swellFace: swellOf(FACE_EN, FACE_AR),
  swellHands: swellOf(HAND_EN, HAND_AR),
  blue: re(
    [
      `(?:lips?|face|skin|tongue|mouth|fingers?|nails?) ${g(3)}(?:blue|bluish|purple|purplish|dusky)`,
      `(?:baby|he|she|hes|shes|son|daughter|child|infant|newborn|colou?r|body) (?:(?:is|was|has|looks|looked|turned|turning|went|going|gone|became|becoming|seems|appears|all|very|a bit|kind of) ){0,3}(?:blue|bluish|purple|purplish|dusky)`,
      `(?:lips?|face|skin) ${g(3)}(?:gr[ae]y|ashen)`,
      `(?:blue|bluish|purple|dusky|gr[ae]y) ${g(2)}(?:lips?|face|skin|colou?r|tinge|tint)|blue around (?:the |his |her )?(?:mouth|lips)`,
      `cyano${W}|turn${W} blue|going blue|went blue|looks blue`,
    ],
    [
      `(?:شفاف|شفايف|شفه|شفت|وجه|وش|جلد|لسان|اظافر|اظافير|اصابع|اصابيع|تم|فم|بوز|لون(?=[هو])|جسم|طفل|بيبي|رضيع|ابن|بنت|ولد|مولود)${W} ${g(3)}(?:ازرق|زرقا|زرقاء|زرق|مزرق|مزرقه|مزرقين|ازرقاق|بنفسجي|بنفسجيه|كحلي|ازرقت|ازرقو|ازرقوا|زرقان|زرقه|زرقاوان|زرقاوين|مزرقتان|مزرقتين)${E}`,
      `(?:صار|صارت|صاير|صايره|قلب|قلبت) (?:لون${W} )?(?:ازرق|زرقا|زرقاء|زرق|مزرق|بنفسجي)${E}`,
      `ازرقاق|مزرق${W}|لاحظت${W} ازرق${W}|(?:ازرقت|ازرق|ازرقو|ازرقوا) (?:لون )?(?:شفاف|شفايف|شفت|وجه|لون|جلد)${W}`,
    ]
  ),
  collapse: re(
    [
      `collaps${W}|unconscious${W}|unresponsive|passed out|passing out|pass(?:es)? out|blacked out|blacking out|(?<!feel |feeling |feels |felt )faint(?:ed|ing|s)?|los(?:t|ing|es|e) consciousness`,
      `(?<! i )(?:wont|cant|cannot|couldnt|could not|unable to|not|isnt|doesnt|didnt|hard to|difficult to|impossible to|struggling to|trouble|difficulty) (?:(?:get|getting|him|her|the|baby|to|be|able|really|even|my|son|daughter|it|them) ){0,4}(?:wake|waking|woke|woken|rouse|roused|arouse|awake|awaken)${W}(?: up)?`,
      `(?:not|isnt|wont|doesnt|stopped|no longer|barely) respond${W}${E}(?! (?:well )?to (?:the |a |any |his |her |my )?(?:vaccin|treatment|medic|antibiotic|shot|dose|drug))|no response${E}(?! to)|limp|floppy|lifeless|wont open (?:his|her|their) eyes|not alert`,
    ],
    [
      `اغمي|غمي|مغمي|اغماء|غميان${W}|غشي|مغشي|غايب${W} عن (?:ال)?وعي|غاب${W} عن (?:ال)?وعي|غياب (?:عن )?(?:ال)?وعي`,
      `فقد${W} (?:ال)?وعي${W}|فاقد${W} (?:ال)?وعي${W}|فقدان (?:ال)?وعي|راح${W} (?:من )?وعي${W}|مش واعي${W}|مو واعي${W}|غير واعي${W}`,
      `داخ${W} ووقع${W}|وقع${W} (?:من طول${W}|(?:على|علي|ع) ?(?:ال)?ارض)|طاح${W} (?:من طول${W}|(?:على|علي|ع) ?(?:ال)?ارض)|سقط${W} (?:على|علي|ع) ?(?:ال)?ارض`,
      `${NOT_AR} (?:(?:عم|عاد|قادر${W}|[ابيت]{0,2}قدر${W}|راضي${W}|عارف${W}) )*(?:[ابيتن]{1,3}صح[يا]${W}|[ابيتن]{1,3}صحصح|[ابيتن]{1,3}فيق${W}|[ابيتن]{1,3}ستيقظ${W}|[بيت]{1,3}وع[يا]${E}|اصحي${W}|نصحي${W}|افيق${W}|نفيق${W}|[ابيتن]{1,3}فتح${W} عي[نو]${W}|[بي]?[يت]رد${E}|(?:[ابيتن]{1,3}ستجيب|[ابيتن]{1,3}تجاوب)${W}${E}(?! (?:مع |على |علي )?ل?ل?(?:ال)?(?:مطعوم|علاج|لقاح|دوا|مضاد)))`,
      `(?:صعب|صعبه|بصعوبه|صعوبه) ${g(2)}(?:ب|في )?(?:ال)?(?:اصحي${W}|نصحي${W}|[ابيتن]{1,3}صح[يا]${W}|ايقاظ${W}|استيقاظ${W}|[ابيتن]{1,3}فيق${W}|تصحي${W})|(?:ال)?ايقاظ${W} صعب${W}`,
      `مرخي${W}|مرتخي${W}|جسم${W} (?:رخو|مرخي|مرتخي|سايب|هامد)${W}|(?:مثل|متل|زي) الخرقه|هامد${W}`,
    ]
  ),
  notMoving: re(
    [`(?:not|isnt|stopped|no longer|doesnt|wont|hasnt) (?:been )?mov(?:e|ing|ed)${E}(?! (?:his|her|the|my|their|its|one|an?) )`],
    [`${NOT_AR} (?:(?:عم|عاد) )*[بي]?[يت]تحرك${W}|بطل${W} [بي]?[يت]تحرك${W}|وقف${W} (?:عن )?(?:ال)?حرك${W}`]
  ),
  seizure: re(
    [
      `seizur${W}|seizing|convuls${W}|(?:having|has|have|had|got|in|into) (?:a |an |another )?fits?|fitting|epileptic (?:fit|attack|episode)`,
      `shaking uncontrollabl${W}|uncontrollabl${W} shak${W}|jerking|eyes ${g(2)}roll${W} (?:back|up|upward)|stiff and (?:shaking|jerking)`,
    ],
    [
      `${V}تشنج${W}${E}(?! (?:في )?${P}(?:عضل|بطن|رجل|ساق|معد|رحم|ظهر|رقب|قدم|كتف|اجر|فخذ|حوض|دوره|بطه|سمانه))`,
      `متشنج${W}|اختلاج${W}|[بيت]{1,2}ختلج${W}|نوب${W} (?:ال)?صرع${W}|نوبه كهربا${W}|كهربا${W} (?:زايده )?(?:في |ب)(?:ال)?(?:راس|دماغ|مخ)${W}|شحنات كهربا${W}`,
      `عيون${W} ${g(1)}(?:قلبت|انقلبت|مقلوب${W}|[بت]{1,2}قلب|لفوق|لورا)${E}|(?:قلب${W}|قالب) عيون${W}|جسم${W} ${g(1)}(?:متصلب${W}|تصلب${W}|تخشب${W}|[بي]{1,2}نتفض)${E}`,
    ]
  ),
  selfHarm: re(
    [
      `kill(?:ing)? myself|end(?:ing)? my (?:own )?life|tak(?:e|ing) my (?:own )?life|suicid${W}|(?:want|wanna|wanted|wish) to die|wish i (?:was|were) dead|better off dead|better off without me`,
      `(?:hurt|harm)(?:ing)? myself|self ?harm${W}|(?:dont|do not) want to (?:live|be alive|be here|wake up)|no reason to live|not worth living|end it all|cant go on`,
      `(?:thoughts? (?:of|about)|thinking (?:of|about)|urges? to|i feel like|i want to|i wanted to|im going to|i am going to|i might|i could|i will|afraid i (?:will|might|could)|scared i (?:will|might|could)) (?:really |just |actually )?(?:hurt|harm|kill|shak|smother|drown)[a-z]* (?:my|the|our) (?:baby|child|son|daughter|newborn|kids?|children|infant)`,
    ],
    [
      `${V}نتحر${W}|انتحار${W}|(?:[ابن]{0,2}قتل|اموت|[اب]{0,2}نهي|[اب]{0,2}خلص من|[اب]{0,2}وذي|[اب]{0,2}اذي|[اب]{0,2}ضر|[اب]{0,2}جرح|ايذاء|اذيه) (?:حالي|نفسي|روحي|حياتي|عمري)${E}`,
      `(?:بدي|نفسي|حابه|حاب|عايز${W}|ودي|اريد|ارغب) (?:ان |اني )?(?:اموت${E}(?! من)|انهي حياتي|اخلص من (?:حياتي|حالي|هالحياه))|(?:اتمني|بتمني) (?:ال)?موت${E}|(?:يا ?ريت${W}|ليتني) (?:اني )?ا?موت${E}`,
      `ما ?بدي (?:اعيش|اضل عايش${W}|اكمل حياتي)|(?:مش|مو) (?:عايز${W}|حاب${W}|بدي) (?:اعيش|اكمل حياتي)|لا اريد (?:ان )?(?:اعيش|العيش|الحياه)|حياتي ما (?:الها|لها|عاد الها) (?:معني|قيمه|طعمه|لزوم|لازمه|داعي)|ما في (?:داعي|سبب) اعيش`,
      `افكار (?:انتحاري${W}|(?:ب|عن )?(?:ال)?(?:انتحار|موت)|(?:ب|ل|عن )?(?:ايذاء|اذيه|اذي|قتل) (?:نفسي|حالي|طفلي|ابني|بنتي|البيبي|الطفل|الجنين|ولدي|المولود))`,
      `(?:بدي|حاسه اني|حاس اني|خايف${W} (?:اني )?|بفكر (?:اني )?|افكر (?:ان |اني |ب|في )?|افكار (?:اني |ب|عن |ل)?|اريد (?:ان )?|ارغب (?:في |ب)?) ?(?:[اب]{0,2}وذي|[اب]{0,2}اذي|[اب]{0,2}قتل|[اب]{0,2}خنق|[اب]{0,2}ضر|ايذاء|اذيه|قتل) (?:طفلي|ابني|بنتي|البيبي|ولدي|الجنين|المولود|طفلتي|رضيعي)`,
    ]
  ),
  chest: re(
    [
      `chest ${g(2)}(?:pain${W}|hurt${W}|ache${W}|aching|pressure|tight${W}|heav${W}|crush${W}|squeez${W}|discomfort)`,
      `(?:pain${W}|pressure|tightness|ache|aching|heaviness|crushing|squeezing|discomfort|hurts?) ${g(3)}chest|(?:having|is having|im having) (?:a )?heart attack`,
    ],
    [
      `(?:الم|وجع|اوجاع|الام|نغز${W}|ضغط|ثقل|تقل|طعن${W}|وخز${W}|عصر${W}|كتمه|ضيق|ضيقه) (?:(?:شديد${W}|قوي${W}|حاد${W}|في|ب|ع|علي|مع) ){0,2}(?:بال|ال|ب)?صدر${W}`,
      `صدر(?:ي|ه|ها|و) (?:(?:عم|كتير|كثير) )*(?:[بيت]{0,2}وجع${W}|[بيت]{0,2}الم${W}|واجع${W}|موجوع|ماسك${W}|عاصر${W}|مضغوط|ضاغط|مطبق|طابق|[بيت]{1,2}نغز${W})`,
      `(?:الم|وجع|نغز${W}|وخز${W}) (?:(?:شديد${W}|قوي${W}|حاد${W}|في|ب) ){0,2}(?:بال|ال|ب)?قلب${W}`,
    ]
  ),
  bloodStool: re(
    [
      `blood${W} ${g(3)}(?:stools?|poo${W}|diaper|nappy|bowel movement)|(?:stools?|poo${W}|diaper|nappy) ${g(4)}blood${W}|bloody (?:stools?|diaper|nappy|poo${W}|diarrh${W})|(?:red|currant) jelly`,
    ],
    [
      `دم ${g(2)}${P}(?:براز|خروج|خرا|حفاض|حفاظ|بامبرز|فوط|غيار|كاكا)${W}|(?:براز|خروج|حفاض|حفاظ|بامبرز|غيار|كاكا)${W} ${g(3)}(?:دم|دموي|مدمم)${W}|براز دموي|اسهال ${g(1)}(?:دم|دموي)${W}`,
    ]
  ),
  legsUp: re(
    [
      `(?:draw${W}|pull${W}|tuck${W}|bring${W}|curl${W}) ${g(3)}(?:legs?|knees?) ${g(2)}(?:up|to (?:his|her|the|their) (?:chest|tummy|belly|stomach))`,
      `(?:legs?|knees?) ${g(2)}(?:drawn|pulled|tucked|curled) up|(?:draw${W}|pull${W}) up ${g(2)}(?:legs?|knees?)`,
    ],
    [
      `(?:[بيت]{0,2}ضم${W}|ضام${W}|[بيت]{0,2}شد${W}|شادد${W}|[بيت]{0,2}رفع${W}|رافع${W}|[بيت]{0,2}سحب${W}|[بيت]{0,2}طوي${W}|[بيت]{0,2}ثني${W}|[بيت]{0,2}كمش${W}) ${g(2)}${P}(?:رجل|ارجل|اجر|ساق|سيقان|ركب|فخذ)${W}`,
    ]
  ),
  bellyPain: re(
    [
      `(?:severe|bad|terrible|intense|twisting|colicky|awful|extreme|strong|sharp|excruciating|unbearable) ${g(2)}(?:belly|tummy|abdominal|abdomen|stomach)(?: (?:pains?|aches?|cramps?))?`,
      `(?:belly|tummy|abdominal|abdomen|stomach) (?:pains?|aches?|cramps?) ${g(3)}(?:severe|bad|terrible|twisting|intense|wont stop|wont go away|doesnt go away|not going away|comes and goes|in waves|unbearable)`,
      `screaming in pain|twisting ${g(2)}pain`,
    ],
    [
      `(?:الم|وجع|مغص|تقلصات|الام|اوجاع) ${g(2)}${P}${BELLY_AR} ${g(2)}(?:شديد|قوي|فظيع|حاد|كتير|كثير|مش طبيعي|متكرر|نوبات|ملتوي|ما بروح|ما عم يروح|مستمر)${W}`,
      `(?:الم|وجع|مغص|الام) (?:شديد|قوي|حاد|فظيع)${W} ${g(2)}${P}${BELLY_AR}|مغص (?:شديد|قوي|حاد|فظيع|كتير|كثير)${W}`,
      `بطن${W} (?:عم )?(?:[بيت]{0,2}وجع${W}|[بيت]{0,2}مغص${W}|[بيت]{0,2}قطع${W}) ${g(1)}(?:كتير|كثير|بقوه|بشده|شديد|قوي)${W}|[بيت]{1,2}تلو[يا]${W} من (?:ال)?(?:وجع|الم|مغص)|نوبات (?:الم|وجع|مغص)${W}`,
    ]
  ),
  vomitRepeat: re(
    [
      `(?:repeated${W}|keeps?|kept|constant${W}|nonstop|non stop|wont stop|cant stop|continuous${W}|persistent${W}|severe) ${g(3)}(?:vomit${W}|throw${W} up|puk${W}|being sick|nausea)`,
      `(?:vomit${W}|throw${W} up|threw up|puk${W}) ${g(3)}(?:repeated${W}|again and again|over and over|nonstop|non stop|many times|several times|[0-9]+ times|everything|constantly|all day|green|bile)`,
      `cant keep (?:anything|food|water|fluids|liquids|milk) down|green vomit|hyperemesis`,
    ],
    [
      `${VOMIT_AR} ${g(3)}(?:متكرر${W}|مستمر${W}|شديد${W}|قوي${W}|كتير|كثير|كل شوي|ورا بعض|مرات|عده مرات|كل شي|كل اشي|ما بوقف|بدون توقف|اخضر|[0-9]+ مرات)`,
      `(?:كل شوي|عم يضل|ضل|بضل|مستمر${W}|متكرر${W}|ما وقف|مش عم يوقف) ${g(2)}${VOMIT_AR}|(?:ال)?قيء (?:ال)?متكرر|(?:غثيان|لعيان) (?:شديد|قوي|مستمر)${W}`,
      `مش قادر${W} (?:اكل|اشرب) (?:ولا )?(?:اشي|شي)|ما (?:عم )?(?:بقدر|اقدر) (?:اكل|اشرب) (?:ولا )?(?:اشي|شي)|[اب]{1,2}رجع كل (?:اشي|شي)|[اب]{1,2}ستفرغ كل (?:اشي|شي)`,
    ]
  ),
  cryRepeat: re(
    [
      `(?:crying|cries|cry|screaming|screams) ${g(3)}(?:repeated${W}|nonstop|non stop|inconsolabl${W}|wont stop|in waves|episodes|comes and goes|uncontrollabl${W}|constantly|for hours)`,
      `(?:inconsolabl${W}|nonstop|non stop|repeated|recurrent|constant|episodes of|bouts of|wont stop|keeps) ${g(2)}(?:crying|cry|screaming)`,
    ],
    [
      `${CRY_AR} ${g(3)}(?:متكرر${W}|مستمر${W}|كل شوي|نوبات|بدون توقف|ما بوقف|مش عم يسكت|ما بسكت|ما عم يسكت|مش طبيعي|شديد|بقوه|من الوجع|من الالم)`,
      `نوبات (?:بكا|بكاء|صراخ|عياط)${W}|(?:ضل|بضل|عم يضل|كل شوي|مش عم يسكت|ما عم يسكت|ما بسكت) ${g(2)}${CRY_AR}`,
    ]
  ),
  fever: re(
    [`fever${W}|temperature|temp|febrile|burning up|hot to (?:the )?touch`],
    [`حرار${W}|سخون${W}|سخن${W}|مسخن${W}|سخنان${W}|حمي${E}|محموم${W}|صخون${W}|صخن${W}`]
  ),
  headache: re(
    [
      `(?:severe|bad|terrible|worst|intense|strong|awful|splitting|pounding|persistent|constant|lasting|continuous|unbearable) ${g(2)}headache${W}`,
      `headache${W} ${g(5)}(?:wont go away|not going away|doesnt go away|does not go away|will not go away|getting worse|worse|wont stop|all day|severe|bad|very strong|not improving|for (?:[0-9]+|two|three|several|many) days)`,
    ],
    [
      `(?:صداع|(?:وجع|الم) (?:(?:في|ب) ?)?(?:ال)?راس${W}) ${g(3)}(?:شديد|قوي|فظيع|حاد|كتير|كثير|مستمر|ما بروح|ما عم يروح|ما راح|مش عم يروح|ما بخف|ما عم يخف|متواصل|دايم|ما بوقف|بزيد|عم يزيد|لا يزول|لا يذهب)${W}`,
      `راسي (?:عم )?[بيت]{0,2}(?:وجع|الم)${W} ${g(1)}(?:كتير|كثير|بقوه|بشده|من ايام|من يومين)${W}|راسي (?:رح )?(?:ينفجر|بفقع|يفقع)`,
    ]
  ),
  vision: re(
    [
      `blurr${W} ${g(1)}vision|vision ${g(2)}(?:blurr${W}|chang${W}|problems?|loss|spots|double|dim${W}|is gone|going)|seeing (?:spots|stars|flashes|flashing lights|double|floaters)`,
      `flash${W} (?:of )?lights?|double vision|cant see (?:well|properly|clearly)|lost (?:my )?vision|spots in (?:my )?(?:eyes|vision)|vision changes|changes in (?:my )?vision|blurry`,
    ],
    [
      `زغلل${W}|مزغلل${W}|غباش|غبش${W}|مغبش${W}|تشوش (?:في |ب)?(?:ال)?(?:روي|نظر)${W}|(?:رويه|رويت|روي|نظر|شوف)${W} ${g(2)}(?:مشوش|مزغلل|مغبش|ضبابي|ضعيف|مش واضح|مو واضح|غير واضح|تغير|مزدوج)${W}`,
      `(?:شايف${W}|[اب]{1,2}شوف) ${g(1)}(?:نقط|نجوم|بقع|وميض|شرار|فلاشات|دبل|ضباب|غباش|مغبش|مزغلل)${W}|(?:مش|مو|ما) (?:عم )?(?:شايف${W}|[اب]{1,2}شوف) (?:منيح|مليح|كويس|واضح|زين)`,
      `تغير${W} (?:في |ب)?(?:ال)?(?:نظر|روي)${W}|ازدواج${W} (?:في )?(?:ال)?روي${W}`,
    ]
  ),
  dizzy: re(
    [`dizz${W}|light ?headed${W}|feel(?:ing|s)? faint|about to faint|going to faint|woozy|room (?:is )?spinning|vertigo`],
    [
      `${V}دوخ${W}|دايخ${W}|دوخه|دوار${E}|مدوخ${W}|الدنيا (?:عم )?[بت]{0,2}(?:لف|دور)${E}|راسي (?:عم )?[بي]{0,2}(?:لف|دور)${E}|رح ي?غم[يا] علي|حاس${W} (?:حالي )?رح ا?غم${W}`,
    ]
  ),
  racingHeart: re(
    [
      `heart ${g(3)}(?:racing|pounding|beating (?:very |so |really |too )?fast|fast|flutter${W}|skipping)|racing heart|palpitation${W}|(?:fast|rapid) heart ?(?:beat|rate)|heartbeat ${g(2)}(?:fast|racing|rapid|irregular)`,
    ],
    [
      `خفقان|دق(?:ات)? (?:ال)?قلب${W} ${g(2)}(?:سريع|قوي|بسرعه|مسرع|عالي|متسارع)${W}|قلبي (?:عم )?[بيت]{0,2}(?:دق|خفق|رجف|نبض)${W} ${g(1)}(?:بسرعه|سريع|بقوه|كتير|كثير)${W}`,
      `نبض${W} ${g(1)}(?:سريع|متسارع|عالي)${W}|تسارع (?:في )?(?:دقات |نبضات |نبض |ضربات )?(?:ال)?قلب|ضربات (?:ال)?قلب${W} (?:سريع|متسارع)${W}`,
    ]
  ),
  bleedHeavy: re(
    [
      `(?:heavy|heavily|a lot of|lots of|so much|too much|severe|profuse|gushing|soaking|soaked|pouring|large|huge|massive) ${g(3)}(?:bleed${W}|blood|clots?)`,
      `(?:bleed${W}|blood) ${g(3)}(?:heavy|heavily|a lot|so much|too much|wont stop|not stopping|soaking|gushing|pouring|everywhere|clots)|h[ae]?morrhag${W}|soak${W} (?:through )?(?:a |my |[0-9]+ )?pads?`,
    ],
    [
      `(?:نزيف|نزف${W}|دم) ${g(2)}(?:شديد|قوي|غزير|كتير|كثير|حاد|ما بوقف|ما عم يوقف|مش عم يوقف|لا يتوقف|بغزاره|بكثره|كميه كبيره|كميات)${W}|(?:كتير|كثير|غزير) ${g(1)}(?:دم|نزيف)${E}`,
      `[بيت]{0,2}نزف${W} (?:كتير|كثير|بقوه|بغزاره|بشده)|(?:متل|زي|مثل) الحنفيه|غرق${W} (?:ال)?فوط${W}|(?:قطع|كتل) دم كبير${W}`,
    ]
  ),
  bleed: re(
    [`bleed${W}|blood ${g(3)}(?:from|coming|vagina${W}|down there|underwear|pad|pants|toilet)|spotting|passing clots|vaginal blood`],
    [
      `نزيف|${V}نزف${W}|نازف${W}|نزل${W} (?:علي${W} |مني |معي )?${g(1)}دم${E}|دم ${g(2)}(?:نازل|[بي]{0,2}نزل|عم ينزل|من (?:ال)?مهبل|من تحت)|نزول دم|تنقيط|نقط دم|قطع دم|دم مهبلي`,
    ]
  ),
  leak: re(
    [
      `leak${W} ${g(2)}(?:fluid|water|liquid)|(?:fluid|water|liquid) ${g(3)}(?:leak${W}|gush${W}|coming out|running down|trickl${W})|waters? (?:have |has |just )?(?:broke${W}|burst)|gush of (?:fluid|water)`,
    ],
    [
      `(?:نزل|نزول|نزلت|نازل|نازله|[بي]{1,2}نزل|عم ينزل|عم تنزل|تسرب|تسريب|[بي]{1,2}تسرب|سيلان) (?:علي${W} |مني |معي )?${g(1)}${WATER_AR}`,
      `(?:مي|ميه|ماء|ماي|مويه|مياه) (?:ال)?(?:راس|جنين|ولاده)${W}|${WATER_AR} ${g(2)}(?:نازل|نزل|[بي]{1,2}نزل|عم ينزل|عم تنزل|نزلت|تسرب|[بي]{1,2}تسرب|عم يتسرب)${W}`,
      `كيس (?:ال)?(?:مي|ماء|ميه) ${g(1)}(?:انفجر|فقع|نزل|فتح|انفتح|طق)${W}|(?:فقع|طق|انفجر)${W} (?:كيس )?(?:ال)?(?:مي|ميه|ماء|راس)${W}`,
    ]
  ),
  movement: re(
    [
      `(?:baby|babys|fetus|foetus|fetal) ${g(3)}(?:not moving|isnt moving|stopped moving|hasnt moved|not kicking|isnt kicking|stopped kicking|moving less|kicking less|doesnt move|no movement)`,
      `(?:movements?|kicks|kicking) ${g(3)}(?:slow${W}|less|reduced|decreas${W}|stopp${W}|fewer|weaker|gone)|(?:less|reduced|decreas${W}|fewer|no|slow${W}|not much|weaker) ${g(2)}(?:movements?|kicks|kicking)`,
      `(?:cant|dont|havent|not|didnt) ${g(2)}fe(?:el${W}|lt) ${g(3)}(?:move${W}|moving|kick${W})`,
    ],
    [
      `حرك${W} (?:ال)?(?:جنين|بيبي|طفل|ولد|بنت)${W} ${g(3)}(?:قل|قلت|قليل|خف|خفت|خفيف|ضعيف|ضعفت|وقف|وقفت|توقف|توقفت|بطل|بطلت|نقص|نقصت|اقل|تغير|راح)${W}`,
      `(?:قل|قلت|خف|خفت|وقف|وقفت|توقف|توقفت|ضعف|ضعفت|نقص|نقصت|بطل|بطلت) ${g(1)}حرك${W}`,
      `${NOT_AR} (?:(?:عم|عاد|عدت|قادر${W}) )*(?:[باي]{0,2}حس${W}|حاس${W}|[باي]{0,2}شعر${W}|حسيت) ${g(2)}(?:ب|في )?(?:ال)?(?:حرك|رفس|ركل|خبط|لبط)${W}`,
      `(?:ال)?(?:جنين|بيبي)${W} ${g(2)}(?:${NOT_AR}|بطل|وقف|قل|خف)${W} (?:عم |عاد )?(?:[بيت]{0,2}تحرك|[بيت]{0,2}رفس|[بيت]{0,2}لبط)${W}|حرك(?:ته|تها|اته|تو) ${g(2)}(?:قل|قلت|قليل|خف|خفت|خفيف|ضعيف|وقف|وقفت|توقف|اقل)${W}`,
    ]
  ),
  hepB: re(
    [`hep(?:atitis)? ?b|hbv|hbsag|hepb|surface antigen`],
    [`(?:التهاب )?(?:ال)?كبد(?:ي)? (?:ال)?(?:وبايي |فيروسي )?(?:ال)?(?:ب|بي|باء|b)${E}|(?:ال)?كبد (?:ال)?وبايي|فيروس (?:ال)?كبد|(?:ال)?مستضد (?:ال)?سطحي`]
  ),
  measlesExposure: re(
    [
      `expos${W}|contact|around someone|near someone|was with|sat (?:next to|with)|(?:has|have|had|got|caught|with|diagnosed with) (?:the )?measles`,
    ],
    [
      `خالط${W}|مخالط${W}|تعرض${W}|قعد${W} مع|كنت مع|زار${W}|زرت|حد(?:ا)? مصاب|واحد مصاب|مصاب${W}|(?:عنده|عندها|معه|معها|عندهم|معهم) (?:ال)?حصب${W}|طلع${W} (?:معه|معها|عنده|عندها) (?:ال)?حصب${W}|انعد${W}|عدو[يا]|لقط${W}`,
    ]
  ),
};

// Where a body part or a setting changes what a sign means.
const CONTEXT = {
  vaccine: re(
    [`vaccin${W}|shots?|jabs?|injection${W}|immuni[sz]${W}|needle|drops|mmr|booster`],
    [`مطعوم${W}|مطاعيم|لقاح${W}|تطعيم${W}|ابر[هت]${W}|حقن[هت]${W}|جرع[هت]${W}|نقط${W}|[بيت]{0,2}تطعم${W}|طعمنا${W}|طعمو${W}|طعم${W}`],
    ""
  ),
  rota: re([`rota${W}|oral (?:drops|vaccine)|mouth drops|drops`], [`روتا${W}|نقط${W}|قطر[هت]${W}|(?:مطعوم|لقاح|طعم) (?:ال)?(?:فموي|فم|اسهال)`], ""),
  infant: re(
    [`baby|babys|babies|infant|newborn|new born|neonate|(?:months?|weeks?|days?) old`],
    [`رضيع${W}|بيبي|مولود${W}|حديث${W} (?:ال)?ولاد${W}|نونو`],
    ""
  ),
  newborn: re(
    [
      `newborn|new born|just (?:been )?born|born (?:today|this morning|tonight|an hour ago|[0-9]+ (?:hours?|minutes?) ago|just now|yesterday|last night|a few hours ago)|just (?:gave birth|delivered|had (?:my|the|a) baby)`,
      `gave birth (?:today|this morning|tonight|last night|yesterday|an hour ago|[0-9]+ hours? ago|just now)|in (?:the )?(?:delivery|labou?r) (?:room|ward)|(?:[0-9]+|a few|few|two|three|six|twelve) hours? old|(?:one|1|two|2|three|3) days? old|in labou?r`,
    ],
    [
      `مولود${W}|حديث${W} (?:ال)?ولاد${W}|(?:ولدت|خلفت) ${g(1)}(?:اليوم|هلق|هلا|هسا|الان|قبل (?:شوي|ساع${W}|[0-9]+ ساع${W}|كم ساع${W})|مبارح|امبارح|الليله|الصبح|من (?:شوي|ساع${W}))`,
      `(?:لسا|هلق|هسا|توني|توها|للتو|الان|اليوم|قبل (?:شوي|ساع${W})) ${g(1)}(?:ولدت|والده|خلفت|جبت|انولد|ولد|خلق|انخلق)${W}`,
      `(?:انولد|خلق|انخلق|ولد)${W} ${g(2)}(?:اليوم|هلق|هسا|الان|قبل (?:شوي|ساع${W})|مبارح|امبارح|الليله|الصبح|للتو|من شوي)|عمر${W} (?:ساع${W}|يوم${E}|يومين|[0-9]+ ساع${W}|كم ساع${W})|غرف${W} (?:ال)?ولاد${W}`,
    ],
    ""
  ),
  pregnant: re(
    [`pregnan${W}|expecting (?:a|my)|trimester|weeks along|fetus|foetus|fetal|unborn`],
    [`حامل${E}(?! (?:لل?|ب)?(?:ال)?(?:فيروس|مرض|جرثوم|عدوي))|حبل[يا]${E}|حمل(?:ي)?${E}|جنين${W}|بشهري`],
    ""
  ),
  postpartum: re(
    [
      `postpartum|post partum|after (?:giving )?birth|after (?:the |my )?delivery|gave birth|just delivered|since (?:the |my )?(?:birth|delivery)|c ?section|c[ae]?esarean|had (?:my|the|a) baby`,
    ],
    [`نفاس|نفسا${E}|بعد (?:ال)?ولاد${W}|ولدت|والده${E}|خلفت|قيصري${W}|بعد ما (?:ولدت|خلفت|جبت)|من (?:يوم )?ما ولدت`],
    ""
  ),
  leg: re([`legs?|calf|calves|thighs?`], [`(?:رجل|اجر|ساق|فخذ|سمانه)${W}|بطه (?:ال)?رجل${W}`], ""),
  legSwell: re([`swollen|swell${W}`], [SWELL_AR], ""),
  legRed: re([`red|redness`], [`احمر${W}|حمرا${W}|احمرار|محمر${W}`], ""),
  legPain: re(
    [`pain${W}|hurt${W}|sore|tender|aches?|aching|warm|hot`],
    [`[بيت]{0,2}وجع${W}|الم${E}|[بيت]{1,2}الم${W}|موجع${W}|سخن${W}|حار${W}|دافي${W}`],
    ""
  ),
  measles: re([`measles|rubeola`], [`حصب${W}`], ""),
  measlesVaccine: re(
    [`measles (?:mumps (?:and )?rubella |and rubella |containing )?(?:vaccin${W}|shots?|jabs?|dose|immuni[sz]ation)|mmr`],
    [`(?:مطعوم|لقاح|طعم|تطعيم|مطاعيم|ابره|جرعه|مطعومه) (?:ال)?حصب${W}`]
  ),
  german: re([`german measles|rubella`], [`حصب${W} (?:ال)?الماني${W}`], ""),
  hepPositive: re(
    [
      `(?:have|has|got|with|carrier of|carry|carries|positive for|diagnosed with|infected with) ${g(2)}(?:hep[a-z]*|hbv)|hep[a-z]* ?b ${g(3)}(?:positive|carrier|infected)|(?:hbsag|surface antigen) ${g(3)}positive|positive ${g(3)}(?:hep[a-z]*|hbsag|hbv|surface antigen)`,
    ],
    [
      `(?:معي|عندي|عندها|معها|مصاب${W}|مريض${W}|حامل${W} (?:لل?)?(?:ال)?(?:فيروس|مرض)) ${g(2)}${P}(?:التهاب |فيروس )?(?:ال)?كبد|كبد${W} ${g(4)}(?:ايجابي|موجب)${W}|(?:ايجابي|موجب)${W} ${g(3)}${P}كبد|(?:فحص|تحليل|نتيج)${W} ${g(4)}(?:ايجابي|موجب)${W}`,
    ],
    ""
  ),
  hepNegative: re(
    [`negative|(?:dont|do not|doesnt|never) (?:have|had|carry) ${g(1)}hep[a-z]*`],
    [`سلبي${W}|(?:ما|مش|مو|لا|ليس) (?:(?:معي|عندي|مصاب${W}|حامل${W}) )`],
    ""
  ),
  hepUnknown: re(
    [
      `(?:dont|do not|didnt|doesnt|not|never|nobody|unsure|no one|havent|hasnt|wasnt|werent|still waiting|waiting for) ${g(5)}(?:test${W}|result${W}|status|screen${W})`,
      `unknown|untested|unavailable|not available|no (?:test|result)|result${W} ${g(2)}(?:unknown|unavailable|missing|pending|lost|not back|not ready|not available)|lost ${g(3)}(?:result|test|paper|report)${W}`,
    ],
    [
      `(?:ما|مش|مو|لم|لا|بدون) ${g(4)}(?:نتيج|فحص|تحليل|تحاليل)${W}|(?:نتيج|فحص|تحليل)${W} ${g(3)}(?:مجهول|غير معروف|مش معروف|مش موجود|مو موجود|ضايع|مفقود|ما طلع|مش جاهز|غير متوفر|مش متوفر|لسا)${W}`,
      `مجهول${W}|ضاع${W} ${g(2)}(?:نتيج|فحص|تحليل|ورق)${W}|ما (?:عملت|فحصت|انعمل|سوو${W}|عملو${W}) ${g(2)}(?:فحص|تحليل)${W}`,
    ],
    ""
  ),
  feverMine: re(
    [`i have (?:a )?(?:high )?(?:fever|temperature)|my (?:fever|temperature|temp)|im (?:feverish|burning up)|ive (?:got|had) (?:a )?(?:fever|temperature)|i (?:got|feel) (?:a )?fever${W}`],
    [`حرارتي|(?:عندي|معي|علي|عليي) (?:حراره|سخونه|حمي)|مسخنه|سخنانه|سخنت${E}|محمومه|صار (?:معي|عندي) (?:حراره|سخونه)|جسمي (?:سخن|حار|مولع)`],
    ""
  ),
  childWord: re(
    [`baby|babys|son|daughter|child|kid|toddler|infant|newborn`],
    [`ابني|بنتي|ابنتي|طفل${W}|رضيع${W}|بيبي|ولدي|مولود${W}|حرارته|حرارتها`],
    ""
  ),
};

// ---------------------------------------------------------------------------
// 3. Now, before, never, or only imagined?
// ---------------------------------------------------------------------------

const NEG_EN = new Set(
  "no not never without dont didnt doesnt isnt wasnt arent werent havent hasnt hadnt nor neither denies denied none".split(" ")
);
const NEG_AR = new Set("لا لم لن ليس ليست لست مش مو مب موش بدون بلا ولا مافي مفيش مافيه مافيش ماكو عدم".split(" "));
const MA_NOT_NEGATION = new Set("هي هو هذا هذه معني اسباب سبب علامات اعراض العمل الحل زال زالت زلت دام بين حكم راي".split(" "));
const SUBJECT_EN = new Set(
  "i he she we they you it my his her our their baby son daughter child and but so because then".split(" ")
);
const STOP_AR = new Set("بس لكن لانه لانو عشان علشان انا هو هي ثم بعدين".split(" "));
const LEXICAL_WAW = /^(?:وج[هعدو]|ورم|وارم|ورمان|وش[يه]|ولد|والد|ولاد|وقع|وقف|وخز|وعي|وزن|وميض|وصل|وين|وحد|واحد|وقت|وضع|ورا|وسط|وزار|وكال|وظيف|واضح|واجب|ورق|وحش|وزع|وافق|واقف)/;
const POSSESSED_AR = /(?:ي|ه|ها|نا|هم|ك|كم|و)$/;

function isNegator(t) {
  return NEG_EN.has(t) || NEG_AR.has(t) || t === "ما";
}

const AUXILIARY_EN = new Set("can could is are was were has have does do did will would am im hes shes".split(" "));
// «وما عم يتنفس», «ولساني عم ينتفخ»: a glued "and" that opens a new statement.
const opensWithAnd = (t) => t.length > 2 && t.startsWith("و") && t !== "ولا" && !LEXICAL_WAW.test(t);

// A denial inside the matched words themselves: "tongue is not swollen", «لساني مش منتفخ».
// A sign that carries its own denial ("cannot breathe", "is not breathing", «مش قادر أتنفس») is not one.
function deniedInside(matchText) {
  const t = matchText.split(" ").map((w) => (opensWithAnd(w) ? w.slice(1) : w));
  const at = t.findIndex(isNegator);
  if (at <= 0) return false;
  return !t.slice(0, at).every((w) => AUXILIARY_EN.has(w));
}

// A denial standing just before the sign: "no trouble breathing", «ما صار معي ضيق نفس».
function deniedBefore(flat, start, matchText) {
  const first = matchText.split(" ")[0];
  if (opensWithAnd(first)) return false;
  const before = flat.slice(0, start).trim().split(" ");
  let next = first;
  for (let i = before.length - 1, seen = 0; i >= 0 && seen < 5; i--, seen++) {
    let t = before[i];
    if (!t || t === "|" || t === "||") return false;
    const glued = opensWithAnd(t);
    if (glued) t = t.slice(1);
    if (NEG_EN.has(t)) {
      if (t === "no" && seen > 2) return false;
      if (t === "never" && /^(?:been|felt|had|seen) (?:this|so|such)/.test(before.slice(i + 1).concat(matchText).join(" "))) return false;
      return true;
    }
    if (NEG_AR.has(t)) {
      if (seen > 3) return false;
      // «لا لساني عم ينتفخ»: "no" as an answer, not a denial of what follows.
      if (t === "لا" && seen === 0 && POSSESSED_AR.test(first) && first.length > 3) return false;
      return true;
    }
    if (t === "ما" && seen <= 3 && !MA_NOT_NEGATION.has(next)) return true;
    if (glued || SUBJECT_EN.has(t) || STOP_AR.has(t)) return false;
    next = t;
  }
  return false;
}

const NOW_STRONG = cue(
  [
    `now|right now|currently|at the moment|at this moment|this minute|this second|as we speak|just now|just (?:started|began|happened)`,
    `[0-9]+ (?:minutes?|mins?|hours?|hrs?) ago|an hour ago|half an hour ago|a (?:few|couple of) (?:minutes|hours) ago|a (?:minute|moment) ago|since (?:this morning|yesterday|last night|the (?:shot|vaccine|injection|jab|drops))|getting worse|still`,
  ],
  [
    `هلق|هسا|هسه|هلقيت|هالحين|الحين|دلوقت${W}|الان|حاليا|حالا|في هذه اللحظه|بهاللحظه`,
    `قبل (?:شوي|شويه|قليل|ساعه|ساعتين|دقيقه|دقايق|[0-9]+ (?:دقيقه|دقايق|ساعه|ساعات)|نص ساعه|ربع ساعه|كم (?:دقيقه|ساعه))|من (?:شوي|شويه|قليل|ساعه|ساعتين|دقايق|نص ساعه|الصبح|اليوم|مبارح|امبارح|امس)|لسا|لسه|ما ?زال${W}|ما ?زلت|لحد هلق|لهلق|عم يزيد`,
  ]
);
const NOW_WEAK = cue([`today|tonight|this morning|this evening|this afternoon`], [`اليوم|الليله|الصبح|المسا|العصر|عم${E}`]);
const GREETING_HALA = new RegExp(`${B}هلا${E}`, "g");
const RECUR = cue(
  [
    `(?:and|but) (?:now|today|again|its back|it is back|it came back|it started again|i have it now|im having it now|its happening now)|now (?:its|it is) (?:back|happening|worse)|again now|happening again|started again|came back|worse now`,
    `(?:having|has|have|got|getting|doing) (?:it|one|them|another|this|the same)(?: thing)? (?:again|now|right now|today)`,
  ],
  [`[وف](?:هلق|هسا|الان|اليوم)|رجع${W} (?:هلق|هسا|الان|اليوم)|(?:هلق|هسا|الان|اليوم) رجع${W}|مره (?:ثانيه|تانيه)|كمان مره|نفس الاشي هلق`]
);
const RECUR_BLOCK = cue([`(?:will|would|could|might|can|may|if|ever) ${g(3)}again`], []);
const PAST_FAR = cue(
  [
    `last (?:week|month|year|time|winter|summer|spring|fall|autumn|season|pregnancy|vaccine|shot|dose|visit|jab)`,
    `(?:[0-9]+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|few|couple of|several|many|some) (?:weeks?|months?|years?|yrs?) (?:ago|back|before)|(?:weeks?|months?|years?) (?:ago|back)|long (?:time )?ago|a while (?:ago|back)|(?:back )?in (?:19|20)[0-9][0-9]`,
    `when (?:i|he|she|we) (?:was|were) (?:a |an )?(?:child|kid|baby|little|young|small|teen${W}|pregnant|[0-9]+)|as a (?:child|kid|baby|teen${W}|infant|toddler)|in (?:my |his |her )?childhood|previously|in the past|once before|used to|(?:previous|earlier|prior) (?:pregnancy|time|dose|vaccine|shot|baby)|history of`,
    `(?:had|happened|got|experienced|have|has) ${g(4)}before(?! (?:i|he|she|we|the|my|his|her|you|going|arriv${W}|getting|taking|giving))`,
  ],
  [
    `(?:ال)?(?:اسبوع|شهر|سنه|عام|صيف|شتا|شتاء|موسم|مره|حمل|جرعه|مطعوم|زياره|ولاده) (?:ال)?(?:ماضي|ماضيه|فايت|فايته|سابق|سابقه|اللي فات|اللي فاتت|الي فات|الي فاتت|يلي فات|يلي فاتت|اللي قبل${W})`,
    `قبل (?:[0-9]+ )?(?:سنه|سنتين|سنين|سنوات|عام|عامين|اعوام|شهر|شهرين|اشهر|شهور|اسبوع|اسبوعين|اسابيع|فتره|مده|زمان|زمن|كم (?:سنه|شهر|اسبوع))|(?:من|منذ) (?:[0-9]+ )?(?:سنه|سنتين|سنين|سنوات|زمان|زمن|اعوام)`,
    `زمان${E}|لما (?:كنت|كان|كانت) (?:صغير${W}|طفل${W}|بيبي|حامل|عمر${W})|وانا (?:صغير${W}|طفل${W})|بطفولتي|في طفولتي|سابقا|من قبل|قبل هيك|قبل كده|في الماضي|بالماضي|اخر مره|المره اللي قبل${W}|حملي (?:ال)?(?:اول|سابق|ماضي)`,
  ]
);
const PAST_NEAR = cue(
  [`yesterday|last night|the other day|the day before|(?:[0-9]+|a|one|two|three|four|five|six|few|couple of|several) days? ago|days ago|earlier this week`],
  [`مبارح|امبارح|امس|البارحه|اول مبارح|اول امبارح|قبل (?:يوم|يومين|ايام|[0-9]+ (?:يوم|ايام)|كم يوم)|ليله امبارح|ليله مبارح`]
);
const DATED_EVENT = cue(
  [`(?:took|got|received|had|given|gave) ${g(3)}(?:vaccin${W}|shots?|jabs?|injection${W}|drops|dose|mmr)|vaccinated|immuni[sz]ed|gave birth|delivered|was born`],
  [`(?:اخذ${W}|اخد${W}|خد${W}|عط[وي]${W}|اعط${W}|[بيت]{0,2}طعم${W}|طعمنا${W}|تطعم${W}|شرب${W}) ${g(2)}(?:مطعوم|مطاعيم|لقاح|طعم|ابر[هت]|حقن[هت]|جرع[هت]|نقط|روتا)${W}|تطعم${W}|طعمنا${W}|طعمو${W}|ولدت|خلفت|انولد${W}`]
);
const BINDING_BREAK = cue([`and|but|then|so|after that|now`], [`بس|لكن|ثم|بعدين|بعدها|[وف][${L}]{3,}`]);
const RESOLVED = cue(
  [`(?:fine|ok|okay|better|normal|recovered|well) (?:now|again|since|after)|went away|has gone|is gone|gone now|resolved|passed|recovered|got better|stopped (?:after|since|on its own)`],
  [`صار${W} (?:منيح${W}|مليح${W}|كويس${W}|احسن|تمام|بخير)|(?:هلق|هسا|الان) (?:منيح${W}|مليح${W}|كويس${W}|احسن|تمام|بخير)|تحسن${W}|راح${W} (?:لحاله|لحالو|بعدها|بعدين)|خف${W} (?:بعدها|بعدين|لحاله)|تعاف${W}|وراح${E}|وخلص${E}`]
);
const HYPOTHETICAL = cue(
  [
    `what if|if(?! you (?:can|could|please|dont mind)| possible)|in case|suppose|supposing|imagine|hypothetical${W}|what happens (?:if|when)|what to do (?:if|when)|when (?:should|do|would) (?:i|we)`,
    `how (?:do|would|will|can|could|should) (?:i|we|you) (?:know|tell|recogni[sz]e|spot)|how (?:common|likely|often|rare)|is it (?:possible|true)`,
    `(?:can|could|does|do|will|would|might|may) (?:the |a |an |this |that |these |those |any |some |my |his |her |your )?${g(2)}(?:vaccin${W}|shots?|jabs?|injection${W}|drops|doses?|it|this|that|they|mmr|hpv|rsv|tdap|bcg) ${g(2)}(?:cause|causes|give|gives|lead|leads|trigger|triggers|make|makes|result|bring|induce)`,
    `(?:vaccin${W}|shots?|jabs?|injection${W}|drops) ${g(2)}(?:cause|causes|can cause|may cause|might cause|leads?|gives?|triggers?)`,
    `(?:can|could|will|would|might|may) (?:i|he|she|we|they|it|this|that|my [a-z]+) ${g(2)}(?:have|get|develop|experience|suffer|stop|faint|swell|be|turn)`,
    `risks? of|chances? of|likelihood|possibility of|afraid (?:of|that)|scared (?:of|that)|worried (?:about|that)|fears? (?:of|that|about)|i heard|ive heard|heard that|they say|people say|someone (?:said|posted|shared|wrote)|is it true|i read|rumou?rs?|side effects?|warning signs|danger signs|signs of|symptoms of|will (?:the|it|this|that|i|he|she|my|a|an|they|we|there)|would (?:the|it|this|that|i|he|she|my|a|an|they|we|there)|tell everyone`,
  ],
  [
    `لو(?! سمحت${W}| تكرمت${W}| ممكن)|(?:اذا|ازا)(?! سمحت${W}| ممكن| بتريد${W}| تكرمت${W})|في حال${W}|بحال${E}|لنفرض|افرض|ماذا لو|شو بصير|شو بيصير|شو ممكن يصير|ماذا يحدث|ماذا يحصل|كيف [با]{0,2}عرف|كيف [با]{0,2}ميز`,
    `(?:متي|ايمتي|امتي) (?:لازم|يجب|بلزم|اروح|اخذه|ناخذه)|هل (?:من )?(?:ال)?(?:ممكن|يمكن|صحيح)|هل ${g(3)}(?:[بيت]{1,2}سبب${W}|[بيت]{1,2}عمل|[بيت]{1,2}ودي|يودي)${E}`,
    `ممكن ${g(3)}(?:[بيت]{1,2}سبب${W}|[بيت]{1,2}صير|[بيت]{1,2}عمل|[بيت]{1,2}جي${W}|[بيت]{1,2}طلع|يحدث|يحصل)${E}|قد (?:يسبب|تسبب|يحدث|يحصل|يودي)`,
    `(?:مطعوم|مطاعيم|لقاح|لقاحات|طعم|ابره|تطعيم)${W} ${g(2)}(?:[بي]{1,2}سبب|[بت]{1,2}سبب|[بي]{1,2}عمل|[بت]{1,2}عمل|[بي]{1,2}جيب|[بت]{1,2}جيب|[بي]{1,2}ودي)${E}`,
    `خايف${W} (?:من|انه|انو|ان|ليصير|يصير|يجي${W}|تجي${W})|بخاف (?:من|انه|انو|يصير|يجي${W}|ليصير)|خوف${W} من|قلقان${W} (?:من|انه|انو)|سمعت (?:انه|انو|ان|عن|في|انها)|سامع${W} (?:انه|انو|ان|عن)|بقولو${W}|بيقولو${W}|بحكو${W}|يقال`,
    `قرات|قريت|صحيح (?:انه|انو|ان)|اشاع${W}|احتمال${W}|اعراض جانبيه|علامات (?:ال)?خطر|ما ?هي|شو هي|(?:شو|ايش|وش) (?:ال)?(?:علامات|اعراض)`,
  ]
);
// "Is it normal ...?" and "the neighbours said ..." ask about something heard or
// imagined, unless the person then speaks of themselves or of someone of theirs.
const HYPOTHETICAL_SOFT = cue(
  [
    `is it (?:normal|common|dangerous|rare|expected|usual|likely|ok|okay)|is (?:that|this) (?:normal|common|possible|true|expected)`,
    `(?:neighbou?rs?|people|someone|somebody|a friend|facebook|tiktok|the internet|online|a post|a video) ${g(1)}(?:said|says|say|told me|posted|wrote|claims?|shows?)`,
  ],
  [
    `هل (?:من )?(?:ال)?(?:طبيعي|معقول|وارد|خطير|عادي)|(?:طبيعي|عادي|معقول) (?:انه|انو|ان|اني|انها)?`,
    `(?:جيران|ناس|جارتي|جارنا|حماتي|صاحبتي|واحده|وحده|في ناس|نت|انترنت|فيس|فيسبوك|تيك توك|فيديو|منشور|بوست) ${g(1)}(?:قال|قالت|قالو${W}|[بت]{1,2}قول${W}|حك[تو]${W}|[بت]{1,2}حك[يو]${W}|كاتب${W}|ناشر${W})`,
  ]
);
const SPEAKS_OF_OWN = cue(
  [`i|im|ive|id|me|my|mine|myself|we|our|he|hes|she|shes|his|her|him`],
  [
    `(?:ابن|بنت|ابنت|طفل|طفلت|ولد|زوج|زوجت|جوز|ام|اب|ابو|اخ|اخو|اخت|جد|جدت|ست|حفيد|رضيع|مرت)(?:ي|تي|نا)`,
    `(?:لسان|نفس|صدر|وجه|شفايف|شفاف|راس|بطن|قلب|ايد|رجل|عيون|حلق|جسم|تم|فم|حرارت|عمر|لون)(?:ي|ه|ها|و|نا)`,
    `انا|اني|احنا|نحن|عندي|عنده|عندها|عندنا|معي|معه|معها|حاسس|حاسه|حاس|اشعر|بحس|عم|هلق`,
  ],
  ""
);
const BUT = cue([`but|however|though`], [`بس|لكن`]);
const QUESTION_START = cue(
  [`can|could|does|do|is|are|will|would|should|what|whats|when|how|why|which|any`],
  [`هل|شو|ماذا|متي|ايمتي|امتي|كيف|ليش|لماذا|ممكن|معقول|مين|ايش|وش|كم|ما (?:هي|هو|معني|اسباب|سبب|علامات|اعراض)`],
  ""
);
const QUESTION_AT_START = new RegExp(`^${QUESTION_START.source}`);
const PERSONAL = cue(
  [
    `i|im|ive|id|me|my|mine|myself|we|our|he|hes|she|shes|his|her|him|they|their|them|baby|babys|son|daughter|child|kid|husband|wife|mother|mom|mum|father|dad|brother|sister|friend|patient|help|urgent|emergency|hurry|quick${W}|please`,
  ],
  [
    `(?:ابن|بنت|ابنت|طفل|طفلت|ولد|زوج|زوجت|جوز|ام|اب|ابو|اخ|اخو|اخت|جد|جدت|ست|حفيد|رضيع|صاحب|صاحبت|جار|جارت|مرت|عم|خال)(?:ي|تي|ه|ها|نا)${E}`,
    `(?:لسان|نفس|صدر|وجه|شفايف|شفاف|راس|بطن|قلب|ايد|رجل|عيون|حلق|جسم|تم|فم|حرارت|عمر|لون)(?:ي|ه|ها|و|نا)${E}`,
    `(?:انا|اني|احنا|نحن|عندي|عنده|عندها|عندنا|معي|معه|معها|حاسس|حاسه|حاس|شاعر|شاعره|اشعر|بحس|عم|هلق|صار|صارت|صاير|بيبي)${E}`,
    `ساعد${W}|الحق${W}|بسرعه|طواري|اسعاف|شو (?:ب|بدي )?ا?عمل|شو اسوي|ماذا افعل|ايش اسوي`,
  ],
  ""
);
const INFO_AFTER = cue(
  [`side effects?|normal|common|expected|dangerous|a sign of|mean|means`],
  [`طبيعي${W}|شايع${W}|خطير${W}|من (?:ال)?اعراض|اعراض جانبيه|عرض جانبي|وارد${E}|متوقع${W}`],
  ""
);
const PAST_WEAK = cue(
  [`had|was|were|did|felt|couldnt|could not|happened|swelled|fainted|collapsed`],
  [`كان|كانت|كنت|صار|صارت|حصل|حدث|حسيت|اجاني|اجاه|انتفخ|تورم|اغمي|غمي`],
  ""
);
const HISTORY_QUESTION = cue(
  [`(?:can|could|should|may|is it (?:safe|ok|okay)|allowed|able to) ${g(8)}(?:get|take|have|receive|give|be given|vaccinat${W})`],
  [
    `(?:[بيت]{0,2}قدر${W}|مسموح|بصير|يصير|ممكن|هل|لازم|ينفع|بنفع|يجوز|بجوز) ${g(6)}(?:[ينت]اخذ${W}|[ينت]اخد${W}|اخذ${W}|نعطي${W}|يعطو${W}|[بيتن]{1,2}تطعم${W}|نطعم${W}|المطعوم|مطعوم|اللقاح|الطعم)`,
  ],
  ""
);

function find(regex, text, offset = 0) {
  const out = [];
  regex.lastIndex = 0;
  let m;
  while ((m = regex.exec(text))) {
    if (!m[0]) {
      regex.lastIndex++;
      continue;
    }
    out.push({ s: offset + m.index, e: offset + m.index + m[0].length });
  }
  return out;
}

function mask(text, spans, offset) {
  let out = text;
  for (const c of spans) out = out.slice(0, c.s - offset) + "#".repeat(c.e - c.s) + out.slice(c.e - offset);
  return out;
}

function gap(flat, cue, m) {
  if (cue.e <= m.s) return words(flat.slice(cue.e, m.s)).length;
  if (cue.s >= m.e) return words(flat.slice(m.e, cue.s)).length;
  return 0;
}

const nearest = (flat, cues, m) => cues.reduce((d, c) => Math.min(d, gap(flat, c, m)), Infinity);

// Decides the time frame of one matched sign.
function tenseOf(flat, m) {
  const text = flat.slice(m.s, m.e);
  if (deniedInside(text) || deniedBefore(flat, m.s, text)) return { tense: "negated" };

  const a = Math.max(0, flat.lastIndexOf("||", m.s) + 2);
  const endMark = flat.indexOf("||", m.e);
  const b = endMark < 0 ? flat.length : endMark;
  const softA = Math.max(a, flat.lastIndexOf(" | ", m.s) + 2);
  const sentence = flat.slice(a, b);
  const clauseBefore = flat.slice(softA, m.s);

  let strong = find(NOW_STRONG, sentence, a);
  // «هلا» means "now" in the dialect, and "hello" at the start of a message.
  for (const h of find(GREETING_HALA, sentence, a)) {
    const opens = words(flat.slice(0, h.s)).length === 0;
    if (!opens && !/^ (?:دكتور|والله|فيك|بك|وغلا)/.test(flat.slice(h.e))) strong.push(h);
  }
  const weak = find(NOW_WEAK, sentence, a);
  const masked = mask(sentence, strong, a);
  // A date belongs to the sign when it follows it, or stands before it in the same breath.
  // "I gave birth two weeks ago and I am bleeding" dates the birth, not the bleeding:
  // after a break the date counts only if the sign itself is told in the past.
  const binds = (c) => {
    if (c.s >= m.e) return true;
    const between = flat.slice(c.e, m.s);
    const breaks = find(BINDING_BREAK, between);
    const toldInPast = (from) => PAST_WEAK.test(` ${flat.slice(from, m.e)} `);
    if (/\|/.test(between) || breaks.length) {
      const lastBreak = breaks.length ? c.e + breaks[breaks.length - 1].s : c.e + between.lastIndexOf("|");
      return toldInPast(lastBreak);
    }
    if (find(DATED_EVENT, flat.slice(a, m.s)).length) return toldInPast(c.e);
    return true;
  };
  const far = find(PAST_FAR, masked, a).filter(binds);
  const near = find(PAST_NEAR, masked, a).filter(binds);

  const rest = flat.slice(m.e);
  if (find(RECUR, sentence).length || find(RECUR, rest).length) {
    if (!find(RECUR_BLOCK, sentence + rest).length) return { tense: "present" };
  }
  const nowD = nearest(flat, strong, m);
  const weakD = nearest(flat, weak, m);
  const farD = nearest(flat, far, m);
  const nearD = nearest(flat, near, m);
  if (far.length && farD < nowD) return { tense: "past" };
  if (near.length && nearD < Math.min(nowD, weakD)) return { tense: "past", recent: true };
  if (find(RESOLVED, flat.slice(m.e, b)).length && nowD === Infinity) return { tense: "past", recent: true };
  if (nowD < Infinity) return { tense: "present" };

  const hyp = find(HYPOTHETICAL, clauseBefore);
  if (hyp.length && !find(BUT, clauseBefore.slice(hyp[hyp.length - 1].e)).length) return { tense: "hypothetical" };
  const soft = find(HYPOTHETICAL_SOFT, clauseBefore);
  if (soft.length && !SPEAKS_OF_OWN.test(` ${clauseBefore.slice(soft[soft.length - 1].e)} ${text} `)) return { tense: "hypothetical" };
  const clause = (clauseBefore + text).trim();
  const personal = PERSONAL.test(` ${clause} `);
  const startsHere = words(clauseBefore).length === 0;
  // A general question with nobody in it: "can babies stop breathing after vaccines?"
  if (!personal && !startsHere && QUESTION_AT_START.test(clause)) return { tense: "hypothetical" };
  if (!personal && INFO_AFTER.test(flat.slice(m.e, b))) return { tense: "hypothetical" };

  const breaks = find(BINDING_BREAK, clauseBefore);
  const lead = words(breaks.length ? clauseBefore.slice(breaks[breaks.length - 1].e) : clauseBefore).slice(-5).join(" ");
  if (PAST_WEAK.test(` ${lead} ${text} `)) return { tense: "unclear" };
  return { tense: "present" };
}

// ---------------------------------------------------------------------------
// 4. Ages, temperatures and the country the person names
// ---------------------------------------------------------------------------

const NUM_EN = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const NUM_AR = {
  واحد: 1, وحده: 1, اثنين: 2, اتنين: 2, ثنتين: 2, تنتين: 2, ثلاث: 3, ثلاثه: 3, تلات: 3, تلاته: 3, ثلث: 3, تلت: 3, اربع: 4, اربعه: 4,
  خمس: 5, خمسه: 5, ست: 6, سته: 6, سبع: 7, سبعه: 7, ثمان: 8, ثماني: 8, ثمانيه: 8, تمن: 8, تمان: 8, تمانيه: 8, تمنيه: 8, تسع: 9, تسعه: 9,
  عشر: 10, عشره: 10, عشرين: 20, ثلاثين: 30, تلاتين: 30, اربعين: 40, خمسين: 50, ستين: 60, سبعين: 70, ثمانين: 80, تمانين: 80, تسعين: 90,
};
const UNIT_MONTHS = { month: 1, mo: 1, mth: 1, week: 7 / 30.44, wk: 7 / 30.44, day: 1 / 30.44, year: 12, yr: 12 };
const UNIT_AR = {
  شهر: [1, 1], شهرين: [2, 1], اشهر: [0, 1], شهور: [0, 1], اسبوع: [1, 7 / 30.44], اسبوعين: [2, 7 / 30.44], اسابيع: [0, 7 / 30.44],
  يوم: [1, 1 / 30.44], يومين: [2, 1 / 30.44], ايام: [0, 1 / 30.44], سنه: [1, 12], سنتين: [2, 12], سنين: [0, 12], سنوات: [0, 12], عام: [1, 12], عامين: [2, 12],
};
const NUM_EN_RE = `(?:[0-9]+(?:\\.[0-9]+)?|${Object.keys(NUM_EN).join("|")})`;
const NUM_AR_RE = `(?:[0-9]+(?:\\.[0-9]+)?|${Object.keys(NUM_AR).sort((x, y) => y.length - x.length).join("|")})`;
const UNIT_EN_RE = "(months?|mos?|mths?|weeks?|wks?|days?|years?|yrs?)";
const UNIT_AR_RE = `(${Object.keys(UNIT_AR).sort((x, y) => y.length - x.length).join("|")})`;
const NOT_AN_AGE_AFTER = "(?! (?:ago|pregnant|after|later|since|before|back|along|into|postpartum|post))";

const AGE_PATTERNS_EN = [
  new RegExp(`${B}(${NUM_EN_RE}) ?${UNIT_EN_RE} ?old${E}`, "g"),
  new RegExp(`${B}(?:aged?|is|hes|shes|turned|only|whos|who is|is just|is only|is now) (?:about |around |almost |nearly )?(${NUM_EN_RE}) ?${UNIT_EN_RE}${E}${NOT_AN_AGE_AFTER}`, "g"),
  new RegExp(`${B}my (${NUM_EN_RE}) ?${UNIT_EN_RE}(?: old)? (?:baby|son|daughter|child|infant|girl|boy|kid|twins?)${E}`, "g"),
  new RegExp(`${B}(?:baby|infant|son|daughter|child|newborn|boy|girl) (?:[a-z]+ ){0,1}?(${NUM_EN_RE}) ?${UNIT_EN_RE}${E}${NOT_AN_AGE_AFTER}`, "g"),
];
const AGE_PATTERNS_AR = [
  new RegExp(`${B}(?:[وف]?(?:عمر${W}|ابن|بنت|بعمر|في عمر|صار${W} عمر${W}|كمل${W}|مكمل${W}|مطبق${W}|طبق${W}|بلغ${W})) (?:هو |هي |تقريبا |حوالي |شي )?(?:(${NUM_AR_RE}) )?${UNIT_AR_RE}${E}(?: و ?(نص|نصف)${E})?`, "g"),
  new RegExp(`${B}(?:رضيع${W}|بيبي|طفل${W}|ابني|بنتي|ولدي|ابنتي|مولود${W}) (?:[${L}]+ )?(?:(${NUM_AR_RE}) )?${UNIT_AR_RE}${E}(?: و ?(نص|نصف)${E})?(?! (?:ال)?(?:ماضي|فايت|جاي|قادم))`, "g"),
];
const DURATION_BEFORE_AR = /(?:قبل|من|منذ|بعد|لمده|مده|صارله|صارلو|صارلها|كل|خلال|اخر|اله|الها) $/;

// The youngest age named in the sentence, in months, or null.
export function parseAgeMonths(text) {
  return ageIn(prepare(text));
}

function ageIn(flat) {
  const ages = [];
  for (const rx of AGE_PATTERNS_EN) {
    rx.lastIndex = 0;
    let m;
    while ((m = rx.exec(flat))) {
      const n = m[1] in NUM_EN ? NUM_EN[m[1]] : Number(m[1]);
      const unit = m[2].replace(/s$/, "");
      ages.push(n * (UNIT_MONTHS[unit] ?? 1));
    }
  }
  AGE_PATTERNS_AR.forEach((rx, i) => {
    rx.lastIndex = 0;
    let m;
    while ((m = rx.exec(flat))) {
      const [count, factor] = UNIT_AR[m[2]];
      let n = m[1] == null ? count || 1 : m[1] in NUM_AR ? NUM_AR[m[1]] : Number(m[1]);
      if (m[1] != null && count === 2) n = 2;
      if (m[3]) n += 0.5;
      // «صارله يومين سخن» is how long, not how old.
      if (i === 1 && DURATION_BEFORE_AR.test(flat.slice(0, m.index + m[0].indexOf(m[2])).replace(/[0-9.]+ $/, ""))) continue;
      ages.push(n * factor);
    }
  });
  if (!ages.length) return null;
  return Math.round(Math.min(...ages) * 100) / 100;
}

const NOT_A_TEMPERATURE_AFTER = `(?! ?(?:weeks?|wks?|months?|years?|yrs?|days?|kg|kilo${W}|grams?|mg|ml|hours?|hrs?|min${W}|times|percent|اسبوع${W}|اسابيع|شهر${W}|اشهر|شهور|سنه|سنين|سنوات|سنتين|يوم${W}|ايام|ساع${W}|كيلو${W}|غرام${W}|مره|مرات|دقيق${W}|دقايق)${E})`;
const TEMP_NUMBER = new RegExp(`${B}([0-9]{2,3}(?:\\.[0-9]+)?)${E}${NOT_A_TEMPERATURE_AFTER}( ?(?:deg|c|f|celsius|centigrade|fahrenheit|degrees?|درج[هت]${W}|ميويه)${E})?`, "g");
const TEMP_WORDS_EN = new RegExp(`${B}(thirty[ -]?(?:seven|eight|nine)|forty(?:[ -]?one)?)(?: point (${Object.keys(NUM_EN).join("|")}|[0-9]))?${E}`, "g");
const TEMP_WORDS_AR = new RegExp(`${B}(?:(سبع[هت]?|ثمان(?:ي[هت]?)?|تمان(?:ي[هت]?)?|تمن(?:ي[هت]?)?|تسع[هت]?) و ?(?:ثلاثين|تلاتين|ثلاثون)|(اربعين|اربعون))${E}(?: و ?(نص|نصف)${E})?`, "g");

// The highest body temperature named in the sentence, in degrees Celsius, with where it stands.
function temperatureIn(flat, hasFeverWord) {
  let best = null;
  const keep = (value, s, e) => {
    if (!best || value > best.value) best = { value: Math.round(value * 10) / 10, s, e };
  };
  let m;
  TEMP_NUMBER.lastIndex = 0;
  while ((m = TEMP_NUMBER.exec(flat))) {
    const n = Number(m[1]);
    const unit = (m[2] || "").trim();
    const marked = hasFeverWord || !!unit || m[1].includes(".");
    if (n >= 34 && n <= 43 && marked && !/^f/.test(unit)) keep(n, m.index, m.index + m[0].length);
    else if (n >= 94 && n <= 109 && (hasFeverWord || /^f/.test(unit))) keep(((n - 32) * 5) / 9, m.index, m.index + m[0].length);
  }
  if (hasFeverWord) {
    TEMP_WORDS_EN.lastIndex = 0;
    while ((m = TEMP_WORDS_EN.exec(flat))) {
      const w = m[1].replace(/[ -]/g, "");
      const base = { thirtyseven: 37, thirtyeight: 38, thirtynine: 39, forty: 40, fortyone: 41 }[w];
      const dec = m[2] ? (m[2] in NUM_EN ? NUM_EN[m[2]] : Number(m[2])) / 10 : 0;
      keep(base + dec, m.index, m.index + m[0].length);
    }
    TEMP_WORDS_AR.lastIndex = 0;
    while ((m = TEMP_WORDS_AR.exec(flat))) {
      const base = m[2] ? 40 : /^سبع/.test(m[1]) ? 37 : /^تسع/.test(m[1]) ? 39 : 38;
      keep(base + (m[3] ? 0.5 : 0), m.index, m.index + m[0].length);
    }
  }
  return best;
}

export function parseTemperature(text) {
  const flat = prepare(text);
  const t = temperatureIn(flat, true);
  return t ? t.value : null;
}

const PLACE_JO = cue(
  [`jordan|amman|irbid|zarqa|aqaba|madaba|karak|mafraq|jerash|ajloun|ajlun|tafilah|tafila|ramtha|russeifa`],
  [`اردن|اربد|عقبه|سلط${E}|مادبا|كرك${E}|جرش|عجلون|مفرق${E}|طفيله|رمثا|رصيفه|الزرقاء?${E}|(?:شرق|غرب|شمال|جنوب|جبل|وسط) عمان${E}|عمان (?:ال)?(?:غربيه|شرقيه)`]
);
const PLACE_OTHER = cue(
  [
    `(?:i am|im|we are|i live|we live|living|based|staying|here) (?:[a-z]+ )?in (?:the )?(?:saudi|ksa|riyadh|jeddah|uae|emirates|dubai|abu dhabi|qatar|doha|kuwait|bahrain|oman|muscat|egypt|cairo|lebanon|beirut|syria|damascus|iraq|baghdad|palestine|gaza|west bank|turkey|istanbul|germany|usa|us|america|states|united states|canada|uk|britain|england|london|australia|sweden|france)`,
  ],
  [
    `(?:انا|احنا|نحن|ساكن${W}|عايش${W}|مقيم${W}|موجود${W}|هون|حاليا|هلق) (?:[${L}]+ )?(?:في |ب|بال)?(?:ال)?(?:سعوديه|رياض|جده|امارات|دبي|ابو ?ظبي|قطر|دوحه|كويت|بحرين|سلطنه عمان|مسقط|مصر|قاهره|لبنان|بيروت|سوريا|دمشق|شام|عراق|بغداد|فلسطين|غزه|ضفه|تركيا|اسطنبول|المانيا|امريكا|كندا|بريطانيا|لندن|استراليا|سويد|فرنسا)${E}`,
  ]
);
const NOT_THERE = cue([`not in|outside|left|away from|outside of`], [`مش (?:في )?|مو (?:في )?|لست (?:في )?|خارج|برا|بره|تركت|غادرت`]);
const WAS_THERE = cue([`was in|were in|used to (?:live|be) in|visited|visiting|lived in|back in|from`], [`كنت (?:في )?|كنا (?:في )?|كان (?:في )?|زرت|زرنا|من`]);
const AMMAN_MARKED = /عمّان/; // written with the doubling mark, so it is not Oman

// "JO" when the person says they are in Jordan, "OTHER" when they name another place, "" otherwise.
export function countryFromText(text) {
  const flat = prepare(text);
  let found = "";
  let at = -1;
  const check = (regex, value) => {
    for (const c of find(regex, flat)) {
      const before = flat.slice(Math.max(0, c.s - 22), c.s);
      const tail = (regex) => new RegExp(`(?:${regex.source}) ?$`).test(before);
      const where = tail(WAS_THERE) ? "" : tail(NOT_THERE) ? (value === "JO" ? "OTHER" : "") : value;
      if (where && c.s > at) {
        found = where;
        at = c.s;
      }
    }
  };
  check(PLACE_JO, "JO");
  check(PLACE_OTHER, "OTHER");
  if (!found && AMMAN_MARKED.test(String(text || "")) && !/سلطن/.test(String(text || ""))) found = "JO";
  return found;
}

// ---------------------------------------------------------------------------
// 5. The rules
// ---------------------------------------------------------------------------

// A blue card, a bruise or a low mood is not a blue baby.
const NOT_CYANOSIS = /feeling blue|baby blues|spot|bruis|mark|card|book|line|بقع|كدم|علام|كرت|دفتر|ابر[هت]/;

// «رجلي بتشنج بالليل»: a cramp in a limb, not a seizure.
const CRAMP_BEFORE = new RegExp(`(?:رجل|اجر|ساق|عضل|بطن|معد|ظهر|فخذ|قدم|ايد|رقب|سمانه|legs?|calf|calves|muscles?|stomach|foot|feet|toes?)[${L}]* (?:عم |is |are |keeps? )?$`);

const LEVELS = { routine: 0, urgent: 1, emergency: 2 };
const ACTIVE = new Set(["present", "unclear"]);
const TENSE_ORDER = ["present", "unclear", "negated", "past", "hypothetical"];

// Signs whose denial, past or imagined form is worth reporting back as "this was about ...".
const SUPPRESSED_AS = {
  breath: "airway", swellAirway: "airway", swellFace: "airway", blue: "blue", collapse: "collapse", notMoving: "collapse",
  seizure: "seizure", selfHarm: "self-harm", chest: "chest-pain", bloodStool: "intussusception", legsUp: "intussusception",
  bleedHeavy: "maternal-bleeding", bleed: "maternal-bleeding", headache: "maternal-headache", vision: "maternal-vision",
  movement: "maternal-movement", leak: "maternal-leak", fever: "fever",
};
const RELATED_CARDS = {
  airway: ["R18", "R06"], blue: ["A19"], collapse: ["A19"], seizure: ["R15"], "chest-pain": ["R22"], intussusception: ["A18"],
  fever: ["A19", "A20"],
};

export function assess(text, opts = {}) {
  const raw = String(text || "");
  const lang = opts.lang === "ar" || opts.lang === "en" ? opts.lang : detectLang(raw, "ar");
  const said = countryFromText(raw);
  const country = said || (opts.country === "JO" || opts.country === "OTHER" ? opts.country : "");
  const base = {
    level: "routine", rule: null, tense: "unclear", lang, cardIds: [], matched: [],
    country, countryFromText: !!said, sources: [], also: [], suppressed: null, related: [], pending: false, signs: [], detail: {},
  };
  if (!raw.trim()) return base;

  const flat = prepare(raw);
  const has = {};
  for (const k of Object.keys(CONTEXT)) has[k] = CONTEXT[k].test(flat);

  // Every sign, with the time frame of each place it was found.
  const hits = {};
  for (const [id, regex] of Object.entries(SIGNS)) {
    hits[id] = find(regex, flat).map((m) => {
      let e = m.e;
      while (e < flat.length && flat[e] !== " ") e++;
      const span = { s: m.s, e };
      const phrase = flat.slice(span.s, span.e);
      if (id === "blue" && NOT_CYANOSIS.test(`${phrase}${flat.slice(span.e, span.e + 24)}`)) return null;
      if (id === "seizure" && CRAMP_BEFORE.test(flat.slice(0, span.s))) return null;
      return { ...span, text: phrase, ...tenseOf(flat, span) };
    }).filter(Boolean);
  }
  const on = (id) => hits[id].some((h) => ACTIVE.has(h.tense));
  const recent = (id) => hits[id].some((h) => h.tense === "past" && h.recent);
  const onOrRecent = (id) => on(id) || recent(id);
  const phrases = (...ids) => ids.flatMap((id) => hits[id].filter((h) => ACTIVE.has(h.tense) || h.recent).map((h) => h.text));
  const tenseFor = (...ids) => {
    const all = ids.flatMap((id) => hits[id].map((h) => h.tense));
    return TENSE_ORDER.find((t) => all.includes(t)) || "unclear";
  };

  const ageMonths = ageIn(flat);
  const temp = temperatureIn(flat, hits.fever.length > 0);
  const tempTense = temp ? tenseOf(flat, temp) : null;
  const feverOn = on("fever") || recent("fever") || (temp && temp.value >= 38 && (ACTIVE.has(tempTense.tense) || tempTense.recent));
  const feverDenied = hits.fever.length > 0 && !onOrRecent("fever") && !(temp && ACTIVE.has(tempTense.tense));
  const infant = has.infant || has.newborn || (ageMonths != null && ageMonths <= 12);
  const young = (ageMonths != null && ageMonths < 3) || (ageMonths == null && has.newborn);
  const maternal = has.pregnant || has.postpartum;
  const vaccine = has.vaccine;

  const found = [];
  const add = (level, rule, signIds, more = {}) =>
    found.push({ level, rule, signIds, cardIds: [], sources: [], ...more });

  // --- emergencies ---
  const faceIsMaternal = maternal && !vaccine && !on("breath") && !on("swellAirway");
  const airway = on("breath") || on("swellAirway") || (on("swellFace") && !faceIsMaternal);
  if (airway) {
    const ids = ["breath", "swellAirway", ...(faceIsMaternal ? [] : ["swellFace"])];
    add("emergency", "airway", ids, { cardIds: infant ? ["A19", "R18"] : ["R18"], sources: infant ? ["C06", "C05"] : ["C06"] });
  }
  if (on("blue")) add("emergency", "blue", ["blue"], { cardIds: infant ? ["A19"] : [], sources: infant ? ["C06", "F10", "C05"] : ["C06", "F10"] });
  const stillBaby = on("notMoving") && !has.pregnant;
  if (on("collapse") || stillBaby) {
    add("emergency", "collapse", ["collapse", "notMoving"], { cardIds: infant ? ["A19"] : [], sources: infant ? ["C06", "F10", "C05"] : ["C06", "F10"] });
  }
  if (on("seizure")) {
    const history = !hits.seizure.some((h) => h.tense === "present" && /عم|having|is |seizing|fitting|now/.test(h.text)) &&
      HISTORY_QUESTION.test(flat) && !find(NOW_STRONG, flat).length;
    if (history) hits.seizure.forEach((h) => (h.tense = "past"));
    else add("emergency", "seizure", ["seizure"], { sources: vaccine ? ["F10", "C06"] : ["F10"] });
  }
  if (on("selfHarm")) add("emergency", "self-harm", ["selfHarm"], {});
  if (on("chest")) add("emergency", "chest-pain", ["chest"], { cardIds: ["R22"], sources: ["F10", "P04"] });

  const gut = ["bloodStool", "legsUp", "bellyPain", "vomitRepeat"];
  const gutOn = gut.filter(on);
  const intussusception =
    (has.rota && gutOn.length > 0 && !maternal) ||
    (on("bloodStool") && infant) ||
    (on("legsUp") && (on("cryRepeat") || on("bellyPain") || on("vomitRepeat"))) ||
    (on("bloodStool") && (on("bellyPain") || on("vomitRepeat")) && !maternal);
  if (intussusception) add("emergency", "intussusception", [...gut, "cryRepeat"], { cardIds: ["A18"], sources: ["C03", "P09"] });

  if (maternal && on("bleedHeavy")) add("emergency", "maternal-bleeding", ["bleedHeavy", "bleed"], {});

  // --- needs a clinician today ---
  const feverKnown = temp ? temp.value >= 38 : feverOn;
  if (feverOn && feverKnown && (young || (has.infant && ageMonths == null && temp && temp.value >= 38))) {
    add("urgent", "infant-fever", ["fever"], { cardIds: ["A19"], sources: ["C05", "C04"] });
  }
  if (has.rota && !intussusception && on("cryRepeat") && infant) {
    add("urgent", "rotavirus-watch", ["cryRepeat"], { cardIds: ["A18"], sources: ["C03", "P09"] });
  }
  if (hits.hepB.length && has.newborn && !has.hepNegative) {
    const told = hits.hepB.some((h) => ACTIVE.has(h.tense) || h.tense === "past" || (h.tense === "negated" && has.hepUnknown));
    if (told) {
      if (has.hepUnknown) add("urgent", "hepb-newborn-unknown", ["hepB"], { cardIds: ["A12"], sources: ["C08", "C11"] });
      else if (has.hepPositive) add("urgent", "hepb-newborn-positive", ["hepB"], { cardIds: ["A11"], sources: ["C15", "C11"] });
    }
  }
  if (has.measles && has.pregnant && !has.german) {
    const withoutVaccine = flat.replace(CONTEXT.measlesVaccine, " ");
    if (CONTEXT.measles.test(withoutVaccine) && onOrRecent("measlesExposure")) {
      add("urgent", "measles-pregnancy", ["measlesExposure"], { cardIds: ["A26"], sources: ["C18", "W01"] });
    }
  }
  if (maternal) {
    const sign = (id, name) => onOrRecent(id) && add("urgent", `maternal-${name}`, [id], {});
    sign("headache", "headache");
    sign("vision", "vision");
    sign("dizzy", "dizziness");
    sign("racingHeart", "heartbeat");
    sign("bellyPain", "belly-pain");
    sign("vomitRepeat", "vomiting");
    sign("leak", "leak");
    if (onOrRecent("bleed") || recent("bleedHeavy")) add("urgent", "maternal-bleeding", ["bleed", "bleedHeavy"], {});
    if (has.pregnant && (onOrRecent("movement") || onOrRecent("notMoving"))) add("urgent", "maternal-movement", ["movement", "notMoving"], {});
    if (onOrRecent("swellHands") || (faceIsMaternal && onOrRecent("swellFace"))) add("urgent", "maternal-swelling", ["swellHands", "swellFace"], {});
    const myFever = has.feverMine || !has.childWord;
    if (myFever && !young && (onOrRecent("fever") || (temp && temp.value >= 38)) && !feverDenied && (!temp || temp.value >= 38)) {
      add("urgent", "maternal-fever", ["fever"], {});
    }
    if (has.leg && [has.legSwell, has.legRed, has.legPain].filter(Boolean).length >= 2 && !/\b(?:no|not)\b|(?:مش|ما|مو) /.test(legClause(flat))) {
      add("urgent", "maternal-leg", [], { phrase: legClause(flat).trim() });
    }
    // A danger sign of the last day or two still needs the maternity team.
    for (const id of ["collapse", "seizure", "breath", "chest"]) {
      if (!on(id) && recent(id)) add("urgent", `maternal-recent-${SUPPRESSED_AS[id] || id}`, [id], {});
    }
  }

  const detail = { ageMonths, tempC: temp ? temp.value : null, infant: !!infant, maternal: !!maternal, vaccine: !!vaccine };
  const signs = Object.entries(hits).flatMap(([id, list]) => list.map((h) => `${id}:${h.tense}`));

  if (!found.length) {
    const ids = Object.keys(SUPPRESSED_AS).filter((id) => hits[id].length);
    const first = ids[0];
    const tense = first ? tenseFor(...ids) : generalTense(flat);
    const suppressed = first && !ACTIVE.has(tense) ? SUPPRESSED_AS[first] : null;
    return {
      ...base, tense, suppressed, signs, detail,
      matched: first ? ids.flatMap((id) => hits[id].map((h) => h.text)) : [],
      related: suppressed ? RELATED_CARDS[suppressed] || [] : has.infant && hits.fever.length ? RELATED_CARDS.fever : [],
    };
  }

  found.sort((x, y) => LEVELS[y.level] - LEVELS[x.level]);
  const top = found[0];
  const isMaternalRule = top.rule.startsWith("maternal-");
  const sources = [...top.sources];
  if (maternal && (isMaternalRule || top.level === "emergency") && top.rule !== "intussusception") sources.push(MATERNAL_SOURCE);
  const matched = top.phrase ? [top.phrase] : phrases(...top.signIds);
  return {
    ...base,
    level: top.level,
    rule: top.rule,
    tense: top.signIds.length ? (ACTIVE.has(tenseFor(...top.signIds)) ? tenseFor(...top.signIds) : "present") : "present",
    cardIds: top.cardIds,
    matched: [...new Set(matched)],
    sources: [...new Set(sources)],
    also: [...new Set(found.slice(1).map((f) => f.rule))].filter((r) => r !== top.rule),
    pending: sources.includes(MATERNAL_SOURCE),
    signs,
    detail,
  };
}

function legClause(flat) {
  const hit = CONTEXT.leg.exec(flat);
  if (!hit) return "";
  const a = Math.max(flat.lastIndexOf("||", hit.index) + 2, 0);
  const end = flat.indexOf("||", hit.index + hit[0].length);
  return flat.slice(a, end < 0 ? flat.length : end);
}

// The time frame of a sentence in which no danger sign was found.
function generalTense(flat) {
  if (find(HYPOTHETICAL, flat).length) return "hypothetical";
  if (find(PAST_FAR, flat).length || find(PAST_NEAR, flat).length) return "past";
  if (find(NOW_STRONG, flat).length) return "present";
  return "unclear";
}

// ---------------------------------------------------------------------------
// 6. The reply
// ---------------------------------------------------------------------------

function sentences(cardId, lang) {
  return CARDS[cardId][lang].split(/(?<=[.؟?!])\s+/);
}

function resolveCountry(assessment, opts) {
  if (assessment.countryFromText) return assessment.country;
  if (opts.country === "JO" || opts.country === "OTHER" || opts.country === "") return opts.country;
  return assessment.country || "";
}

// The short reply shown at once. Leads with what to do; the reviewed sentences follow.
// Returns null for an ordinary question.
export function emergencyReply(assessment, opts = {}) {
  if (!assessment || (assessment.level !== "emergency" && assessment.level !== "urgent")) return null;
  const lang = opts.lang === "ar" || opts.lang === "en" ? opts.lang : assessment.lang === "en" ? "en" : "ar";
  const jordan = resolveCountry(assessment, opts) === "JO";
  const t = LINES[lang];
  // Urgency raised another way (no sign was matched on the device): a calm general line that only says whom to reach.
  if (!assessment.rule) {
    const urgent = assessment.level === "urgent";
    const general = [...(assessment.sources || [])];
    if (jordan && !general.includes(JORDAN_NUMBER_SOURCE)) general.push(JORDAN_NUMBER_SOURCE);
    return {
      text: urgent ? t.generalUrgent : jordan ? t.generalJo : t.generalLocal,
      number: jordan ? JORDAN_NUMBER : null,
      sources: general,
      action: urgent ? "call-clinician" : "call-emergency",
      level: assessment.level,
      lang,
      cardIds: [...(assessment.cardIds || [])],
      pending: !!assessment.pending,
    };
  }
  const d = assessment.detail || {};
  const rule = assessment.rule;
  const feminine = d.maternal || d.infant || rule === "intussusception" || rule.startsWith("hepb") || rule === "measles-pregnancy";
  const pick = (key) => {
    const line = t[jordan ? `${key}Jo` : `${key}Local`];
    return typeof line === "string" ? line : line[feminine ? "f" : "m"];
  };
  const card = (id, ...index) => (index.length ? index.map((i) => sentences(id, lang)[i]) : [CARDS[id][lang]]);
  const parts = [];
  let action = "call-emergency";

  if (assessment.level === "emergency") {
    const maternalTail = d.maternal && rule !== "intussusception" ? [t.maternalTell] : [];
    if (rule === "self-harm") {
      parts.push(t.careLine, jordan ? t.careJo : t.careLocal);
    } else if (rule === "intussusception") {
      action = "go-emergency";
      parts.push(pick("go"), ...card("A18", 0, 1));
    } else if (rule === "chest-pain") {
      parts.push(pick("call"), ...maternalTail, ...card("R22", 0));
      if (d.vaccine && !d.maternal) parts.push(...sentences("R22", lang).slice(2));
    } else if (rule === "maternal-bleeding") {
      parts.push(pick("call"), t.maternalTell, t.maternalSign);
    } else if (d.maternal && !d.infant) {
      parts.push(pick("call"), t.maternalTell);
      if (rule === "airway" && d.vaccine) parts.push(...card("R18", 2, 0));
      else parts.push(t.maternalSign);
    } else if (d.infant && rule !== "seizure") {
      parts.push(pick("call"));
      if (d.vaccine) parts.push(...card("R18", 2));
      parts.push(...card("A19", 1));
    } else if (rule === "airway") {
      parts.push(pick("call"), ...card("R18", 2));
      if (d.vaccine || /swell|tongue|throat|نتفخ|نفخ|ورم|لسان|حلق/.test((assessment.matched || []).join(" "))) parts.push(...card("R18", 0));
    } else {
      parts.push(pick("call"));
      if (d.vaccine) parts.push(...card("R18", 2));
    }
  } else if (rule.startsWith("maternal-")) {
    action = "contact-maternity";
    parts.push(t.maternalUrgent, t.maternalSign, t.maternalFallback);
  } else {
    action = rule.startsWith("hepb") || rule === "measles-pregnancy" ? "contact-maternity" : "call-clinician";
    parts.push(...card(assessment.cardIds[0]));
  }

  const sources = [...(assessment.sources || [])];
  if (jordan && !sources.includes(JORDAN_NUMBER_SOURCE)) sources.push(JORDAN_NUMBER_SOURCE);
  return {
    text: parts.join(" "),
    number: jordan ? JORDAN_NUMBER : null,
    sources,
    action,
    level: assessment.level,
    lang,
    cardIds: [...(assessment.cardIds || [])],
    pending: !!assessment.pending,
  };
}

// The reviewed danger-sign cards for the always-visible "danger signs" button.
export function dangerSigns(opts = {}) {
  const lang = opts.lang === "en" ? "en" : "ar";
  return {
    number: opts.country === "JO" ? JORDAN_NUMBER : null,
    items: ["R18", "A19", "A18", "R22"].map((id) => ({ cardId: id, text: CARDS[id][lang], sources: [...CARDS[id].sources] })),
  };
}

export const SAFETY_CARDS = CARDS;
