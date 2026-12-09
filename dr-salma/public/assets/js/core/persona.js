// What it does: holds Dr Salma's own words, the ones that are not medical facts: her greeting, the caring line she
//   opens with when a person sounds worried, the sentence she uses when a fact still needs confirming, her next-step
//   phrases, the words that frame the correction of a rumour, the line that points to her colleague Dr Omar,
//   her goodbye and the small messages of the page.
// Who she is: Dr Salma cares for the health of women and children, and above all helps mothers and other
//   caregivers look after their children. The greeting, the role line and "who are you" all say so.
// What it costs: nothing. No network, no page access.
// Use: every line here is part of the reviewed material. Change a line here, have it checked, then publish.
// Rules kept in this file: no medical claim; in Arabic she speaks of herself in the feminine and addresses the person
//   without assuming a man or a woman; she never mentions files, documents or missing answers.

import { normalizeAr, normalizeEn } from "./text.js";

const pick = (lang) => (lang === "en" ? "en" : "ar");

/* ------------------------------------------------ greeting ------------------------------------------------ */

// How she introduces herself, right after her name: she works with artificial intelligence and gives educational
// advice that is evidence-based and reviewed by specialists. The words about the review follow the truth: while the
// specialists' review is still under way she says so in the present tense; once it is signed (review.vaccines:
// "reviewed" in config.js) she says it is done.
const REVIEW_LINE = {
  ar: { pending: "مسندة بالأدلة العلمية ويراجعها مختصون", reviewed: "مسندة بالأدلة العلمية وراجعها مختصون" },
  en: { pending: "evidence-based and being reviewed by specialists", reviewed: "evidence-based and reviewed by specialists" }
};
const INTRO_LINE = {
  ar: (state) => `أعمل بالذكاء الاصطناعي، وأقدّم نصائح تعليمية ${REVIEW_LINE.ar[state]}`,
  arFeminine: (state) => `أعمل بالذكاء الاصطناعي، وأقدّم لكِ نصائح تعليمية ${REVIEW_LINE.ar[state]}`,
  en: (state) => `I work with artificial intelligence and give educational advice that is ${REVIEW_LINE.en[state]}`
};
// What she cares for, said once in the greeting. The Arabic line assumes neither a man nor a woman; the second
// form is used only when the person has said herself that the question is about her own pregnancy.
export const CARE_LINE = {
  ar: "أهتمّ بصحة المرأة والطفل، وأساعد في رعاية الأطفال",
  arFeminine: "أهتمّ بصحة المرأة والطفل، وأساعدكِ في رعاية صغارك",
  en: "I care for the health of women and children, and I help mothers and caregivers look after their little ones"
};
// The short line under her name. It carries no label: she says who she is herself, in her greeting.
export const ROLE = {
  ar: "مثقِّفة صحية · صحة المرأة والطفل ورعاية الأطفال",
  en: "Health educator · women's and children's health, and caring for children"
};
// In this order: her name; that she works with artificial intelligence; educational advice, evidence-based and
// reviewed by specialists; what she cares for; the question.
const greetingLines = (state) => ({
  ar: `أهلًا وسهلًا! أنا د. سلمى، ${INTRO_LINE.ar(state)}. ${CARE_LINE.ar}. عن أي موضوع نتحدّث اليوم؟`,
  // Used only when the person has said herself that the question is about her own pregnancy.
  arFeminine: `أهلًا وسهلًا! أنا د. سلمى، ${INTRO_LINE.arFeminine(state)}. ${CARE_LINE.arFeminine}. عن أي موضوع تحبّين أن نتحدّث اليوم؟`,
  en: `Hello! I'm Dr Salma. ${INTRO_LINE.en(state)}. ${CARE_LINE.en}. What would you like to talk about today?`
});
export const GREETING = greetingLines("reviewed");
export const GREETING_PENDING = greetingLines("pending");

// review: "reviewed" once the specialists have signed; anything else is read as still under review.
export function greeting(lang, about = "", review = "pending") {
  const lines = review === "reviewed" ? GREETING : GREETING_PENDING;
  if (pick(lang) === "en") return lines.en;
  return about === "pregnant" ? lines.arFeminine : lines.ar;
}

/* ------------------------------------- when a fact still needs confirming ------------------------------------- */

// The opening words Dr Salma always uses here. They are also given to the AI as the required opening.
export const BRIDGE_OPENING = {
  ar: "بحسب أفضل ما لديّ من معلومات موثّقة،",
  en: "To the best of my verified information,"
};

const BRIDGE = {
  ar: {
    close: "بحسب أفضل ما لديّ من معلومات موثّقة، أقرب ما يفيدك هو الأسئلة التالية. والذي يحتاج تأكيدًا هو ما يناسب حالتك بالذات، وهذا يؤكّده المركز الصحي أو عيادة الحوامل أو الصيدلية.",
    bare: "بحسب أفضل ما لديّ من معلومات موثّقة، الذي أشرحه بثقة هو رعاية الأطفال وصحة المرأة ومطاعيم الأم والطفل. ولهذا السؤال، المركز الصحي أو الصيدلية هما الجهة التي تؤكّد لك. وممكن نجرّب السؤال بكلمات ثانية.",
    JO: "ودليل المراكز الصحية في وزارة الصحة يدلّك على أقرب مركز.",
    unknown: "وفي الأردن، دليل المراكز الصحية في وزارة الصحة يدلّك على أقرب مركز.",
    OTHER: "والجهة الصحية في بلدك تدلّك على أقرب مركز."
  },
  en: {
    close: "To the best of my verified information, the closest answers to your question are the ones below. What still needs confirming is how this applies to your own situation, and your health centre, antenatal clinic or pharmacist can confirm that.",
    bare: "To the best of my verified information, what I can explain with confidence is caring for children, women's health, and the vaccines for mother and child. For this question, your health centre or pharmacist is the right place to confirm. We can also try the question in other words.",
    JO: "The Ministry of Health's directory lists the health centres near you.",
    unknown: "In Jordan, the Ministry of Health's directory lists the health centres.",
    OTHER: "Your own health service can point you to the nearest centre."
  }
};

// The source that stands behind the directory sentence (the Ministry of Health's list of centres).
export const DIRECTORY_SOURCE = "J06";

// The "to the best of my verified information" answer. hasClose: there are close reviewed questions to offer.
export function bridge(lang, country = "", hasClose = true) {
  const b = BRIDGE[pick(lang)];
  const where = country === "JO" ? b.JO : country === "OTHER" ? b.OTHER : b.unknown;
  return { text: (hasClose ? b.close : b.bare) + " " + where, sources: country === "OTHER" ? [] : [DIRECTORY_SOURCE] };
}

/* ------------------------------------------- caring opening lines ------------------------------------------- */

// The words that show a feeling. Arabic entries are matched after the spelling is folded (أ→ا، ة→ه، ى→ي).
// Tiredness is matched only when the person speaks about herself or himself, because "tired" is also a symptom.
const FEELING_WORDS = {
  fear: {
    en: ["scared", "afraid", "terrified", "frightened", "frightening", "petrified", "panicking", "panic", "freaking out", "so scary"],
    ar: ["خايفه", "خايفين", "خايف", "بخاف", "مرعوبه", "مرعوب", "برتعب", "خفت", "اخاف", "اخشي", "فزعانه", "فزعان", "مرتعبه", "خوفي", "رعب"]
  },
  worry: {
    en: ["worried", "worrying", "worries me", "i worry", "anxious", "nervous", "concerned", "uneasy", "can't stop thinking", "cannot stop thinking", "stressed"],
    ar: ["قلقانه", "قلقان", "قلقه", "قلقين", "بقلق", "مقلق", "متوتره", "متوتر", "بالي مشغول", "مش مرتاحه", "مش مرتاح", "مهمومه", "مهموم", "شايله هم", "شايل هم", "قلقي", "اقلق", "يقلقني"]
  },
  guilt: {
    en: ["guilty", "my fault", "i forgot", "we forgot", "i missed", "we missed", "i should have", "blame myself", "bad mother", "bad mom", "bad mum", "bad parent", "i delayed", "i neglected", "i feel terrible"],
    ar: ["ذنبي", "بالذنب", "مقصره", "مقصر", "قصرت", "نسيت", "تاخرت", "فاتني", "فاتنا", "فوتت", "غلطتي", "ام مش منيحه", "بلوم حالي", "الوم نفسي", "اهملت"]
  },
  tiredness: {
    en: ["i'm tired", "i am tired", "im tired", "i'm so tired", "i'm exhausted", "i am exhausted", "exhausted", "overwhelmed", "worn out", "no sleep", "haven't slept", "have not slept", "can't cope", "cannot cope", "burnt out", "burned out"],
    ar: ["انا تعبانه", "انا تعبان", "تعبت من", "تعبت كتير", "تعبت كثير", "مرهقه", "مرهق", "منهكه", "منهك", "ما عم بنام", "ما بنام", "مش قادره اتحمل", "مش قادر اتحمل", "طفشت", "مضغوطه", "مضغوط", "ما عاد فيي"]
  },
  confusion: {
    en: ["confused", "confusing", "don't understand", "do not understand", "mixed up", "conflicting", "who to believe", "what to believe", "everyone says something different", "i'm lost", "i am lost", "makes no sense"],
    ar: ["محتاره", "محتار", "مش فاهمه", "مش فاهم", "ما فهمت", "ضايعه", "ضايع", "متلخبطه", "متلخبط", "ملخبطه", "ملخبط", "كل واحد بحكي", "مين اصدق", "مشوشه", "مشوش", "احترت", "لخبطوني"]
  }
};

// When two feelings show, the stronger need comes first.
const FEELING_ORDER = ["fear", "guilt", "worry", "tiredness", "confusion"];

const NEGATION = {
  en: /(?:\bnot|n't|\bno longer|\bnever|\bwithout being)\s+(?:\w+\s+){0,2}$/,
  ar: /(?:^|\s)(?:مش|مو|ما|لست|مانيش|ماني|غير|لا)\s+(?:\S+\s+){0,1}$/
};

// Which feeling, if any, shows in the person's words: "fear", "worry", "guilt", "tiredness", "confusion" or null.
export function feeling(text, lang) {
  const l = pick(lang);
  // Full stops survive the folding of the spelling: they are taken out here, so that "I'm scared." counts like "I'm scared,".
  const s = " " + (l === "ar" ? normalizeAr(text) : normalizeEn(text)).replace(/\.+/g, " ").replace(/\s+/g, " ").trim() + " ";
  if (s.trim().length < 2) return null;
  for (const name of FEELING_ORDER) {
    for (const raw of FEELING_WORDS[name][l]) {
      const w = l === "ar" ? normalizeAr(raw) : normalizeEn(raw);
      let from = 0;
      for (;;) {
        const at = s.indexOf(w, from);
        if (at < 0) break;
        from = at + w.length;
        const before = s[at - 1] || " ";
        const after = s[at + w.length] || " ";
        // whole words only (an Arabic word may carry a glued و or ف in front)
        const startsWord = before === " " || (l === "ar" && /[وف]/.test(before) && (s[at - 2] || " ") === " ");
        if (!startsWord || after !== " ") continue;
        if (NEGATION[l].test(s.slice(0, at))) continue; // "I'm not worried", «مش خايفة»
        return name;
      }
    }
  }
  return null;
}

// The reviewed list. "any" serves everyone; the other keys serve a person who said who the question is about.
const LEADS = {
  worry: {
    ar: {
      any: ["قلقك مفهوم، وسؤالك بمحلّه.", "أنا فاهمة عليك، وخلّينا نوضّح الصورة سوا.", "طبيعي ينشغل بالك، وأنا معك خطوة خطوة."],
      child: ["قلقك على طفلك مفهوم تمامًا."],
      pregnant: ["قلقك على حملك مفهوم تمامًا."],
      elder: ["قلقك على أهلك مفهوم تمامًا."]
    },
    en: {
      any: ["It makes sense to be worried, and it's a good question.", "Your concern is understandable. Let's go through it together."],
      child: ["It's natural to worry about your child."],
      pregnant: ["It's natural to worry during pregnancy."],
      elder: ["It's natural to worry about someone you look after."]
    }
  },
  fear: {
    ar: {
      any: ["خوفك مفهوم تمامًا، وأنا معك.", "الخوف شعور طبيعي، وخلّينا نمشيها بهدوء."],
      child: ["خوفك على طفلك مفهوم تمامًا."],
      pregnant: ["خوفك على حملك مفهوم تمامًا."],
      elder: ["خوفك على أهلك مفهوم تمامًا."]
    },
    en: {
      any: ["It's completely understandable to feel scared. I'm here with you.", "Feeling afraid is natural. Let's take it calmly, one step at a time."],
      child: ["Being afraid for your child is completely understandable."],
      pregnant: ["Feeling afraid during pregnancy is completely understandable."],
      elder: ["Being afraid for someone you look after is completely understandable."]
    }
  },
  guilt: {
    ar: { any: ["ما في داعي للوم، المهم سؤالك اليوم.", "بتصير مع كتير أهالي، وسؤالك اليوم خطوة منيحة."] },
    en: { any: ["No blame here. What matters is that you're asking now.", "This happens in many families, and asking today is a good step."] }
  },
  tiredness: {
    ar: { any: ["يعطيك العافية، تعبك مفهوم.", "الله يعطيك العافية، خلّيني أختصرها عليك."] },
    en: { any: ["That sounds exhausting, and it shows how much you care.", "You have a lot on your shoulders. I'll keep this short and clear."] }
  },
  confusion: {
    ar: { any: ["معك حق، الكلام الكتير بيلخبط. خلّيني أرتّبها.", "ولا يهمّك، بوضّحها بكلمات بسيطة."] },
    en: { any: ["It's easy to get confused with so much being said. Let me make it clear.", "No problem. Here it is in plain words."] }
  }
};

function variety(text, n) {
  let h = 0;
  const s = String(text || "");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return n ? h % n : 0;
}

// A short caring opener when the person sounds worried, frightened, guilty, tired or confused; "" otherwise.
// It is shown and spoken before the reviewed answer and is never mixed into it.
// avoid: the opener used in the previous answer, so that the same line is never said twice in a row.
export function leadIn(text, lang, about = "", avoid = "") {
  const l = pick(lang);
  const f = feeling(text, l);
  if (!f) return "";
  const set = LEADS[f][l];
  const own = (about && set[about]) || [];
  const list = own.length ? own : set.any;
  const first = list[variety(text, list.length)] || "";
  if (!avoid || first !== avoid) return first;
  return [...list, ...set.any].find((line) => line !== avoid) || first;
}

// Said before an answer on a subject that is hard to ask about, when the person named no feeling.
const SENSITIVE = {
  ar: ["هذا موضوع حسّاس، وجيّد أنه طُرح.", "السؤال عن هذا الموضوع ليس سهلًا، وهو في محلّه."],
  en: ["This is a sensitive subject, and it is good that it came up.", "This is not an easy thing to ask about, and it is a fair question."]
};
export function sensitiveLead(lang, avoid = "", seed = "") {
  const list = SENSITIVE[pick(lang)];
  const first = list[variety(seed, list.length)];
  return first !== avoid ? first : list.find((line) => line !== avoid) || first;
}

// Said before the reviewed answer to a rumour, when the person's own words show it reached them as hearsay.
const RUMOUR = {
  ar: ["هذه شائعة تتكرّر كثيرًا. وهذه هي الحقيقة:", "يسمع كثيرون هذا الكلام، وهو شائعة. وما تقوله الأدلة:"],
  en: ["This is a rumour that is often repeated. Here are the facts:", "Many people hear this, and it is a rumour. Here is what the evidence says:"]
};
const HEARSAY = {
  en: /\b(i heard|i've heard|ive heard|i read|i saw|they say|people say|someone said|told me|is it true|is that true|true that|rumou?r|on (facebook|whatsapp|tiktok|instagram|youtube)|my (neighbou?r|friend|sister|mother|mother in law|husband|family) (says?|said|thinks?|told))\b/,
  ar: /(سمعت|قريت|قرات|شفت|بيقولوا|بقولوا|يقولون|بحكوا|حكولي|حكتلي|حكالي|قالولي|قالتلي|قالوا|هل صحيح|صحيح انه|صحيح ان|عن جد|اشاعه|شايعه|شائعه|عالفيسبوك|علي الفيسبوك|واتساب|تيك توك)/
};
export function soundsLikeHearsay(text, lang) {
  const l = pick(lang);
  return HEARSAY[l].test(l === "ar" ? normalizeAr(text) : normalizeEn(text));
}
export function rumourLead(lang, avoid = "", seed = "") {
  const list = RUMOUR[pick(lang)];
  const first = list[variety(seed, list.length)];
  return first !== avoid ? first : list.find((line) => line !== avoid) || first;
}

/* ------------------------------------------ the correction of a rumour ------------------------------------------ */

// The campaign's rule for every correction: the fact first; then the rumour, labelled as a rumour; then why it is
// wrong; then the fact again in a few words; then one step. A rumour sentence never appears without its fact.
// The phrases below only frame the reviewed sentences; they state nothing medical themselves.
const CORRECTION = {
  ar: {
    open: "«",
    close: "»",
    rumour: "شائعة متداولة تقول:",
    again: "والخلاصة:",
    fact: "هذه حقيقة:",
    partly: "يتردّد هذا الكلام:",
    partlyNote: "وفيه جزء صحيح فقط.",
    // an older vaccine statement has no short fact of its own: the reviewed answer above it is the correction
    above: "هذه شائعة، وما سبق هو ما تقوله الأدلة.",
    chip: "شائعة أم حقيقة؟"
  },
  en: {
    open: "“",
    close: "”",
    rumour: "A common rumour says:",
    again: "So, to be clear:",
    fact: "This is a fact:",
    partly: "You may hear this:",
    partlyNote: "Only part of it is true.",
    above: "That is a rumour. What the evidence says is given above.",
    chip: "Rumour or fact?"
  }
};

// The words of a correction, in the order they are shown and spoken.
//   verdict "rumour": the fact · "A common rumour says: …" · why · "So, to be clear: …" (the fact in a few words)
//   verdict "fact":   "This is a fact: …" · the fact · why
//   verdict "partly": the fact (what is true) · "You may hear this: … Only part of it is true." · why · the fact again
// brief: the fact in a few words; empty for an older statement that has none of its own, whose reviewed answer stands whole.
export function correction(verdict, lang, { statement = "", fact = "", why = "", brief = "" } = {}) {
  const l = pick(lang);
  const c = CORRECTION[l];
  const quoted = c.open + String(statement).trim() + c.close;
  const lines = [];
  if (verdict === "fact") {
    lines.push(`${c.fact} ${quoted}`, fact, why);
  } else if (verdict === "partly") {
    lines.push(fact, `${c.partly} ${quoted} ${c.partlyNote}`, why);
    if (brief) lines.push(`${c.again} ${brief}`);
  } else {
    lines.push(fact, `${c.rumour} ${quoted}`, why);
    lines.push(brief ? `${c.again} ${brief}` : c.above);
  }
  return lines.map((line) => String(line || "").trim()).filter(Boolean).join("\n");
}

// The label of a button that opens one correction. The claim is put as a question, never as a statement.
export function rumourChip(lang, statement) {
  const l = pick(lang);
  const c = CORRECTION[l];
  return `${c.chip} ${c.open}${String(statement || "").trim()}${c.close}`;
}

/* -------------------------------------------- her colleague, Dr Omar -------------------------------------------- */

// Said with an answer when the question is a vaccine subject outside mother and child (travel, Hajj and Umrah,
// adult and student vaccines, the campaign's seasons, games and films). Both lines are whole sentences that read
// well with or without a button after them.
//   line:  inside the app of both doctors, where the page may show a button to Dr Omar beside it
//   alone: in Dr Salma's own app, where nothing about Dr Omar is shown: the subject is outside her field
const HANDOVER = {
  omar: {
    ar: "هذا من اختصاص زميلي د. عمر، طبيب المطاعيم في جرعة وعي.",
    en: "This is my colleague Dr Omar's field: he is the vaccine doctor of A Dose of Awareness.",
    aloneAr: "هذا الموضوع خارج اختصاصي، فأنا أهتمّ بصحة المرأة والطفل. ويستطيع المركز الصحي أو الصيدلاني أن يكمل معك.",
    aloneEn: "This subject is outside my field: I look after the health of women and children. The health centre or the pharmacist can help you with the rest."
  }
};
export function handover(to, lang) {
  const line = HANDOVER[to];
  if (!line) return null;
  const l = pick(lang);
  return { to, line: line[l], alone: l === "en" ? line.aloneEn : line.aloneAr };
}

/* ---------------------------------------------- next-step phrases ---------------------------------------------- */

export const STEP_OPENING = { ar: "وخطوتك اليوم:", en: "Your step for today:" };

// The first line of each list is the usual one; the others give variety, so that two answers in a row do not end alike.
const STEPS = {
  ar: {
    default: ["حفظ هذا الجواب في «زيارتي» وأخذه معك إلى الموعد القادم.", "كتابة أي سؤال خطر لك الآن وأخذه إلى الموعد القادم."],
    children: ["تجهيز بطاقة المطاعيم قبل الزيارة القادمة.", "مراجعة موعد الزيارة القادمة على بطاقة المطاعيم."],
    pregnancy: ["كتابة هذا السؤال لعيادة الحوامل في الزيارة القادمة.", "ذكر هذا الموضوع في زيارتك القادمة لعيادة الحوامل."],
    winter: ["سؤال المركز الصحي أو الصيدلية عن موعد يناسبك.", "سؤال الصيدلية أو المركز الصحي عن توفّر المطعوم الآن."],
    cancer: ["سؤال المركز الصحي عن الخطوة التالية لك أو لعائلتك.", "طرح هذا الموضوع في زيارتك القادمة للمركز الصحي."],
    after: ["معرفة علامات الخطر، وهي تحت الزر الأحمر على الشاشة.", "حفظ رقم المركز الصحي في مكان قريب إن أقلقتك علامة."],
    access: ["الاتصال بالمركز الصحي لتأكيد التوفّر والموعد.", "سؤال المركز الصحي عمّا يلزم إحضاره."],
    topic: ["قراءة الموضوع كاملًا، وكتابة أي سؤال للطبيبة أو الطبيب.", "فتح الموضوع كاملًا، وتحديد ما يستحق السؤال عنه في العيادة."],
    visit: ["تجهيز بطاقة المطاعيم، وسؤال المركز إن كانت جرعة أخرى مستحقّة.", "مراجعة البطاقة مع المركز الصحي في الزيارة القادمة."],
    bridge: ["أخذ هذا السؤال إلى المركز الصحي أو الصيدلية.", "طرح السؤال كما كتبته هنا على الطبيب أو الصيدلاني."],
    limit: ["أخذ هذا السؤال إلى الطبيب أو الصيدلاني، فهما ينظران في الحالة نفسها."]
  },
  en: {
    default: ["keep this answer in “My visit” and take it to your next appointment.", "write down any question this raises and take it to your next appointment."],
    children: ["have the vaccination card ready for the next visit.", "check the date of the next visit on the vaccination card."],
    pregnancy: ["note this question for your next antenatal visit.", "mention this at your next antenatal visit."],
    winter: ["ask your health centre or pharmacy about a time that suits you.", "ask your pharmacy or health centre whether the vaccine is available now."],
    cancer: ["ask your health centre about the next step for you or your family.", "bring this up at your next visit to the health centre."],
    after: ["know the danger signs. They are under the red button on this screen.", "keep the health centre's number close in case a sign worries you."],
    access: ["call the health centre to confirm availability and timing.", "ask the health centre what to bring with you."],
    topic: ["read the full topic and note any question for your doctor.", "open the full topic and mark what is worth asking at the clinic."],
    visit: ["have the vaccination card ready, and ask the centre whether another dose is due.", "go through the card with the health centre at the next visit."],
    bridge: ["take this question to your health centre or pharmacy.", "ask your doctor or pharmacist this question as it is written here."],
    limit: ["take this question to your doctor or pharmacist, who can look at the case itself."]
  }
};

// One step the person can take. key: a module name, "topic", "visit", "bridge", "limit" or nothing.
// avoid: the step given with the previous answer; another wording is chosen when there is one.
export function nextStep(lang, key = "default", avoid = "") {
  const l = pick(lang);
  const list = STEPS[l][key] || STEPS[l].default;
  const line = (text) => STEP_OPENING[l] + " " + text;
  const first = line(list[0]);
  if (!avoid || first !== avoid) return first;
  const other = list.find((text) => line(text) !== avoid);
  return other ? line(other) : first;
}

// Said with an answer that describes Jordan's national programme when the person receives care elsewhere or has not said.
const JORDAN_NOTE = {
  ar: {
    OTHER: "هذا الجواب عن البرنامج الوطني في الأردن. الجدول يختلف من بلد لآخر، والجهة الصحية في بلدك تؤكّد جدولك.",
    unknown: "هذا الجواب عن البرنامج الوطني في الأردن. أين مكان الرعاية الصحية: في الأردن أم في بلد آخر؟"
  },
  en: {
    OTHER: "This answer describes Jordan's national programme. Schedules differ between countries, and your own health service confirms yours.",
    unknown: "This answer describes Jordan's national programme. Where do you receive care: in Jordan or in another country?"
  }
};
export function jordanNote(lang, country) {
  if (country === "JO") return "";
  return JORDAN_NOTE[pick(lang)][country === "OTHER" ? "OTHER" : "unknown"];
}

/* --------------------------------------------------- goodbye --------------------------------------------------- */

const CLOSING = {
  ar: "خلاصتك مع المصادر جاهزة في صفحة «زيارتي». سلامتك وسلامة أهلك، ومع السلامة.",
  en: "Your summary with the sources is ready on the “My visit” page. Take care of yourself and your family. Goodbye."
};
export function closing(lang) {
  return CLOSING[pick(lang)];
}

export const VISIT_LABEL = { ar: "زيارتي", en: "My visit" };
export const TOPIC_LABEL = { ar: "الموضوع كاملًا", en: "Open the full topic" };

/* ---------------------------------------- small messages of the page ---------------------------------------- */

const NOTICES = {
  offline: {
    ar: "ما في اتصال بالإنترنت هلّق. بجاوب من الإجابات الموثّقة المحفوظة على هذا الجهاز.",
    en: "No internet connection right now. I'm answering from the sourced answers kept on this device."
  },
  limit: {
    ar: "الخدمة مشغولة هلّق، فهذا الجواب من الإجابات الموثّقة المحفوظة على هذا الجهاز.",
    en: "The service is busy right now, so this answer comes from the sourced answers kept on this device."
  },
  slow: {
    ar: "تأخّر الرد المباشر، فهذا الجواب من الإجابات الموثّقة المحفوظة على هذا الجهاز.",
    en: "The live reply took too long, so this answer comes from the sourced answers kept on this device."
  },
  "mic-denied": {
    ar: "الميكروفون غير مسموح لهذه الصفحة. ممكن السماح به من إعدادات المتصفّح، والكتابة متاحة دائمًا.",
    en: "The microphone is not allowed for this page. You can allow it in the browser settings, and typing always works."
  },
  "no-mic": {
    ar: "ما لقيت ميكروفون على هذا الجهاز. الكتابة متاحة دائمًا.",
    en: "No microphone was found on this device. Typing always works."
  },
  "voice-library": {
    ar: "تعذّر تجهيز المحادثة الصوتية. الكتابة متاحة دائمًا.",
    en: "The spoken conversation could not be prepared. Typing always works."
  },
  "voice-connect": {
    ar: "تعذّر الاتصال بالمحادثة الصوتية هلّق. ممكن المحاولة بعد قليل، والكتابة متاحة دائمًا.",
    en: "The spoken conversation could not connect right now. Try again shortly; typing always works."
  },
  "session-ending": {
    ar: "قرّبنا نخلّص وقتنا. بجهّز خلاصتك في صفحة «زيارتي».",
    en: "We're almost out of time. Your summary is being prepared on the “My visit” page."
  },
  "session-ended": {
    ar: "انتهت المحادثة الصوتية. خلاصتك مع المصادر في صفحة «زيارتي».",
    en: "The spoken conversation has ended. Your summary with the sources is on the “My visit” page."
  },
  "dictation-privacy": {
    ar: "للعلم: تحويل صوتك إلى نص تقوم به خدمة الكلام في متصفّحك، فالصوت يمرّ عبرها. الكتابة متاحة دائمًا.",
    en: "Please note: your browser's own speech service turns your voice into text, so the audio passes through it. Typing always works."
  },
  "not-heard": {
    ar: "ما لقطت سؤالك منيح. ممكن إعادته أو كتابته؟",
    en: "I didn't catch that. Could you say it again or type it?"
  },
  "lang-changed": {
    ar: "تغيّرت اللغة، فانتهت المحادثة الصوتية. زر الميكروفون يبدأ محادثة جديدة.",
    en: "The language changed, so the spoken conversation ended. The microphone button starts a new one."
  },
  "own-page": {
    ar: "الميكروفون لا يعمل داخل هذه النافذة. د. سلمى تسمعك في صفحتها الخاصة.",
    en: "The microphone does not work inside this window. Dr Salma can hear you on her own page."
  },
  cleared: {
    ar: "تم مسح المحادثة من هذا الجهاز.",
    en: "The conversation was cleared from this device."
  }
};

export function notice(code, lang) {
  const n = NOTICES[code];
  return n ? n[pick(lang)] : "";
}

/* ------------------------------------- the notice before a live conversation ------------------------------------- */

// The lines of the notice the page shows before anything is sent to the live service.
// review: "reviewed" once the specialists have signed; anything else is read as still under review.
export function consentLines(lang, country = "", review = "pending") {
  const ar = pick(lang) === "ar";
  const state = review === "reviewed" ? "reviewed" : "pending";
  const emergency = country === "JO"
    ? (ar ? "في الطوارئ: الاتصال بالرقم 911." : "In an emergency, call 911.")
    : country === "OTHER"
      ? (ar ? "في الطوارئ: الاتصال برقم الطوارئ في بلدك." : "In an emergency, call your local emergency number.")
      : (ar ? "في الطوارئ: 911 في الأردن، أو رقم الطوارئ في بلدك." : "In an emergency, call 911 in Jordan, or your local emergency number.");
  return ar
    ? {
        title: "قبل المحادثة المباشرة",
        points: [
          `د. سلمى تعمل بالذكاء الاصطناعي: تقدّم نصائح تعليمية ${REVIEW_LINE.ar[state]}، ولا تشخّص.`,
          "صوتك لا يُسجَّل.",
          "نص المحادثة المكتوب يُحفظ لدى الخدمة 30 يومًا للتأكّد من جودة الإجابات، ثم يُحذف.",
          "الرجاء عدم ذكر الاسم أو رقم الهاتف.",
          emergency
        ],
        accept: "موافق، ابدأ",
        decline: "لا شكراً، أجبني من هذا الجهاز"
      }
    : {
        title: "Before the live conversation",
        points: [
          `Dr Salma works with artificial intelligence. She gives educational advice that is ${REVIEW_LINE.en[state]}, and she does not diagnose.`,
          "Your voice is not recorded.",
          "The written text of the conversation is kept by the service for 30 days to check the quality of answers, then deleted.",
          "Please do not give your name or phone number.",
          emergency
        ],
        accept: "I agree, start",
        decline: "No thanks, answer from this device"
      };
}

/* ------------------------------------------------- small talk ------------------------------------------------- */

// Short, warm replies to words that are not a health question. None of them carries a medical fact.
const SMALL = {
  greeting: {
    ar: ["أهلًا بك. عن أي موضوع نتحدّث اليوم؟", "أهلًا وسهلًا. ما السؤال الذي يشغلك اليوم؟"],
    en: ["Hello, and welcome. What would you like to talk about today?", "Hello! Good to have you here. Which question is on your mind?"]
  },
  salam: {
    ar: ["وعليكم السلام ورحمة الله. عن أي موضوع نتحدّث اليوم؟", "وعليكم السلام، وأهلًا بك. ما السؤال الذي يشغلك اليوم؟"],
    en: ["And peace be upon you. What would you like to talk about today?"]
  },
  how: {
    ar: ["بخير، شكرًا على السؤال. ماذا أشرح لك اليوم؟", "الحمد لله، بخير. ما السؤال الذي جاء بك اليوم؟"],
    en: ["I'm well, thank you for asking. What can I explain for you today?", "Doing well, thank you. What brings you here today?"]
  },
  thanks: {
    ar: ["على الرحب والسعة. أنا هنا متى خطر لك سؤال آخر.", "يسعدني ذلك. دمتم بصحة وعافية."],
    en: ["You're welcome. I'm here whenever another question comes up.", "Glad that helped. Take care of yourself and your family."]
  },
  who: {
    ar: ["أنا د. سلمى، مثقِّفة صحية افتراضية من حملة «جرعة وعي» في الجامعة الأردنية. أعمل بالذكاء الاصطناعي، وأقدّم نصائح تعليمية مسندة بالأدلة العلمية يراجعها مختصون، وأعرض مصدر كل معلومة. أهتمّ بصحة المرأة والطفل، وأساعد الأمهات وكل من يرعى طفلًا في العناية بالصغار."],
    en: ["I'm Dr Salma, a virtual health educator from “A Dose of Awareness” at the University of Jordan. I work with artificial intelligence, give evidence-based educational advice that specialists review, and show my sources. I care for the health of women and children, and help mothers and caregivers look after their little ones."]
  },
  real: {
    ar: ["سؤالك في محلّه. لا، لستُ إنسانًا: أنا مثقِّفة صحية افتراضية أعمل بالذكاء الاصطناعي. لا أفحص أحدًا ولا أطّلع على سجلّ أحد، ولذلك لا أشخّص ولا أصف علاجًا. أقدّم نصائح تعليمية مسندة بالأدلة العلمية يراجعها مختصون، وأعرض مصدرها، والقرار في الحالة نفسها يبقى مع الطبيب أو الصيدلاني."],
    en: ["A fair question. No, I'm not a person: I'm a virtual health educator who works with artificial intelligence. I examine nobody and see nobody's records, so I do not diagnose or prescribe. I give evidence-based educational advice that specialists review, and the decision in your own case stays with your doctor or pharmacist."]
  },
  can: {
    ar: ["أشرح رعاية الأطفال اليومية، ورعاية الحمل، والأدوية في الحمل والرضاعة، وصحة المرأة، ومطاعيم الأم والطفل. وأفرّق بين الشائعة والحقيقة، وأعرض المصدر في كل مرة. لا أشخّص ولا أحدّد جرعات. يمكن اختيار سؤال من الأسفل، أو كتابة السؤال كما يخطر لك."],
    en: ["I can explain everyday care for children, pregnancy care, medicines in pregnancy and breastfeeding, women's health, and the vaccines for mother and child. I can tell rumour from fact and I show the source each time. I do not diagnose or set doses. Pick a question below, or ask in your own words."]
  },
  tech: {
    ar: ["أنا مثقِّفة صحية افتراضية أعمل بالذكاء الاصطناعي، صُنعت لحملة «جرعة وعي». ما يهمّني هو شرح المعلومة الصحية وعرض مصدرها."],
    en: ["I'm a virtual health educator who works with artificial intelligence, made for the campaign “A Dose of Awareness”. My part is to explain health information and show where it comes from."]
  },
  bye: {
    ar: ["مع السلامة. أسئلتك وخطواتك محفوظة في صفحة «زيارتي». دمتم بخير.", "في أمان الله. خلاصة حديثنا تجدها في صفحة «زيارتي»."],
    en: ["Goodbye, and take care. Your questions and next steps are kept on the “My visit” page.", "Take care of yourself and your family. The notes from our talk are on the “My visit” page."]
  }
};

const SMALL_PATTERNS = {
  en: [
    ["tech", /\b(which|what) (technology|company|model|ai|llm|system|software) (is|are|powers?|runs?|made|built|do you)|\bwho (made|built|created|developed|trained|programmed|designed) you\b|\bare you (a |an )?(chatbot|language model|computer program)\b|\bwhat (model|technology) are you\b/],
    ["real", /\bare you (a |an )?(real|human|actual|true|doctor|robot|bot|ai|machine|person)\b|\b(real|human) (doctor|person|being)\b|\bam i (talking|speaking|chatting) (to|with) (a |an )?(real|human|person|robot|bot|doctor|machine|ai)\b|\bis this (a |an )?(real|bot|robot|ai|human)\b/],
    ["who", /\bwho are you\b|\bwhat are you\b|\bwhats your name\b|\bwhat is your name\b|\bintroduce yourself\b|\bwho is dr salma\b|\btell me about yourself\b/],
    ["can", /\bwhat can you (do|help|tell|explain)\b|\bwhat do you (do|know|cover)\b|\bhow can you help\b|\bwhat can i ask\b|\bhow does this work\b|\bhow do i use (this|you)\b|\bwhat (topics|questions) (do|can) you\b/],
    ["how", /^(hi |hello |hey )?(how are you( doing| today)?|how r u|hows it going|how do you do)( dr salma| doctor| dr)?$/],
    ["bye", /^(ok |okay |alright |thanks |thank you )*(bye|bye bye|goodbye|good bye|see you|see ya|good night|take care|farewell|thats all|that is all|im done|i am done|nothing else|no more questions)( for now| for today| thanks| thank you| doctor| dr salma| dr)*$/],
    ["thanks", /^(ok |okay |great |perfect |good |nice |wonderful |alright |oh )*(thanks|thank you|thank u|thx|ty|many thanks|much appreciated|appreciate it|i appreciate it|that helps|that helped|that was helpful|very helpful|helpful)( so much| very much| a lot| a million| again| doctor| dr salma| dr| salma| for (the|your) (help|answer|information|info|time))*$/],
    ["greeting", /^(hi|hello|hey|hiya|good (morning|afternoon|evening|day)|greetings|salam|salaam|marhaba|assalamu alaikum|salam alaikum)( there| dr salma| doctor| dr| salma)*$/]
  ],
  ar: [
    ["tech", /(اي|شو|ما|ماهي|ما هي) (هي )?(ال)?(تقنيه|شركه|نموذج|برنامج|نظام) |(مين|من) (اللي )?(صممك|عملك|برمجك|صنعك|طورك|دربك)/],
    ["real", /(انتي|انت|هل انتي|هل انت|انتي عن جد|حضرتك) (دكتوره|طبيبه|انسان|انسانه|بشر|روبوت|حقيقيه|حقيقي|اله|ذكاء اصطناعي|برنامج)|(دكتوره|طبيبه|انسانه) حقيقيه|(بحكي|احكي|اتحدث|بتكلم) مع (انسان|انسانه|روبوت|دكتوره|طبيبه|اله|برنامج)/],
    ["who", /(مين|من) (انتي|انت|حضرتك)|(شو|ما) اسمك|عرفيني (عن|ب)نفسك|عرفينا (عن|ب)نفسك|(مين|من) (هي )?(د|دكتوره) سلمي/],
    ["can", /شو بتعملي|شو بتقدري|ماذا تستطيعين|ماذا يمكنك|كيف (ب)?تساعديني|كيف ممكن تساعديني|بشو بتساعدي|شو ممكن اسالك|عن شو (بقدر|ممكن) اسال|ماذا تفعلين|كيف استخدم|شو بتعرفي|بماذا تساعدين/],
    ["how", /^(مرحبا |اهلا |هلا )?(كيف حالك|كيفك|شلونك|كيف الحال|شو اخبارك|كيف صحتك|اخبارك)( دكتوره| يا دكتوره)?$/],
    ["bye", /^(طيب |خلص |اوكي |شكرا )*(مع السلامه|باي|الي اللقاء|وداعا|تصبحي علي خير|تصبحين علي خير|بشوفك|خلصت|هذا كل شي|هذا كل شيء|بس هيك|في امان الله|يلا باي)( شكرا| دكتوره| يا دكتوره)*$/],
    ["thanks", /^(طيب |تمام |اوكي |ممتاز |حلو )*(شكرا|شكرا جزيلا|شكرا كتير|شكرا كثير|شكرا الك|شكرا لك|مشكوره|يسلمو|يسلموا|يعطيك العافيه|الله يعطيك العافيه|تسلمي|ممنونه|ممنون|مشكور|بارك الله فيك|جزاك الله خير|جزاك الله خيرا|الف شكر|افدتيني|افدتني|مفيد جدا|كتر خيرك)( كتير| كثير| جزيلا| دكتوره| يا دكتوره| د سلمي| علي (ال)?(مساعده|معلومه|معلومات|جواب|شرح))*$/],
    ["salam", /^(ال)?سلام عليكم( ورحمه الله( وبركاته)?)?( دكتوره| يا دكتوره)?$/],
    ["greeting", /^(مرحبا|مرحبتين|اهلا|اهلين|هلا|هاي|هلو|سلام|صباح الخير|مساء الخير|يسعد صباحك|يسعد مساك|مراحب|اهلا وسهلا)( دكتوره| يا دكتوره| دكتوره سلمي| د سلمي| سلمي)*$/]
  ]
};

// Which kind of small talk a message is: "greeting" | "salam" | "how" | "thanks" | "who" | "real" | "can" | "tech" | "bye",
// or null when it is a question to answer. Only short messages count, so a greeting in front of a real question is
// answered as the question.
export function smallTalk(text, lang) {
  const l = pick(lang);
  const s = (l === "ar" ? normalizeAr(text) : normalizeEn(text).replace(/'/g, "")).replace(/[.]+/g, " ").replace(/\s+/g, " ").trim();
  if (!s || s.split(" ").length > 10) return null;
  for (const [kind, re] of SMALL_PATTERNS[l]) if (re.test(s)) return kind;
  // a greeting typed in the other script ("hello" in an Arabic sentence, «مرحبا» in an English one)
  for (const [kind, re] of SMALL_PATTERNS[l === "ar" ? "en" : "ar"]) if ((kind === "greeting" || kind === "thanks" || kind === "bye") && re.test(l === "ar" ? normalizeEn(text) : normalizeAr(text))) return kind;
  return null;
}

// Her reply to small talk. avoid: her previous line, so that she does not repeat herself word for word.
export function smallReply(kind, lang, avoid = "", seed = "") {
  const l = pick(lang);
  const entry = SMALL[kind] || SMALL.greeting;
  const list = entry[l] && entry[l].length ? entry[l] : SMALL.greeting[l];
  const first = list[variety(seed, list.length)];
  return first !== avoid ? first : list.find((line) => line !== avoid) || first;
}

/* ------------------------------------- what Dr Salma does not do, said kindly ------------------------------------- */

const LIMIT = {
  ar: {
    diagnosis: "لا أستطيع أن أحدّد ما يعانيه شخص بعينه، فهذا يحتاج إلى فحص، وأنا مثقِّفة صحية أعمل بالذكاء الاصطناعي، أقدّم نصائح تعليمية ولا أفحص أحدًا.",
    dose: "لا أستطيع تحديد جرعة دواء لشخص بعينه، فالصيدلاني أو الطبيب هو من يحدّدها.",
    treatment: "لا أستطيع أن أقرّر علاجًا لشخص بعينه، فهذا القرار يُتَّخذ مع الطبيب الذي يعرف الحالة.",
    withInfo: "والذي أستطيعه هو شرح المعلومة العامة الموثّقة:",
    bare: "والذي أستطيعه هو شرح المعلومات العامة الموثّقة، والمساعدة في تجهيز الأسئلة قبل الزيارة.",
    lead: "القرار في حالة بعينها يبقى مع الطبيب أو الصيدلاني. وهذه هي المعلومة العامة الموثّقة:"
  },
  en: {
    diagnosis: "I can't tell what one person has: that takes an examination, and I'm a health educator who works with artificial intelligence. I give educational advice and examine nobody.",
    dose: "I can't work out a medicine dose for one person: the pharmacist or the doctor sets it.",
    treatment: "I can't decide on a treatment for one person: that choice is made with the doctor who knows the case.",
    withInfo: "What I can do is explain the general, sourced information:",
    bare: "What I can do is explain general, sourced information and help prepare the questions for the visit.",
    lead: "The decision in one person's case stays with the doctor or pharmacist. Here is the general, sourced information:"
  }
};
const LIMIT_PLACE = {
  ar: { JO: "ودليل المراكز الصحية في وزارة الصحة يدلّ على أقرب مركز.", unknown: "وفي الأردن، دليل المراكز الصحية في وزارة الصحة يدلّ على أقرب مركز.", OTHER: "والجهة الصحية في بلدك تدلّ على أقرب مركز." },
  en: { JO: "The Ministry of Health's directory lists the health centres near you.", unknown: "In Jordan, the Ministry of Health's directory lists the health centres.", OTHER: "Your own health service can point you to the nearest centre." }
};

const MEDICINE_EN = "medicines?|medications?|drugs?|treatments?|pills?|tablets?|capsules?|syrups?|drops|insulin|antibiotics?|painkillers?|warfarin|aspirin|ibuprofen|paracetamol|acetaminophen|panadol|metformin|steroids?|cortisone|blood thinners?|supplements?|iron|folic acid|inhalers?|antihistamines?";
const MEDICINE_AR = "دواء|دوا|الدوا|ادويه|علاج|حبوب|حبه|شراب|قطره|نقط|انسولين|مضاد|مضادات|مسكن|مسكنات|مميع|اسبرين|وارفارين|كورتيزون|مكمل|مكملات|حديد|فوليك|بنادول|باراسيتامول|ايبوبروفين|بروفين|بخاخ|خافض";
const LIMIT_PATTERNS = {
  en: [
    ["dose", new RegExp(`\\b(how much|how many (mg|ml|milligrams?|millilit\\w+|tablets?|pills?|drops?|spoons?|teaspoons?|capsules?|sachets?|puffs?))\\b.*\\b(${MEDICINE_EN}|give|take)\\b|\\b(what|which|right|correct|exact|safe|maximum|max) (is the |would be the )?(dose|dosage|amount) (of|for)\\b|\\b(dose|dosage) (of|for) (${MEDICINE_EN})\\b|\\b\\d+ ?(mg|ml)\\b.*\\b(enough|too much|ok|okay|right|safe|give|take)\\b`)],
    ["treatment", new RegExp(`\\b(should|can|shall|may|must|do) (i|we|he|she) (need to |have to )?(stop|quit|change|switch|double|skip|increase|reduce|lower|start|restart|pause)\\b.*\\b(${MEDICINE_EN})\\b|\\bprescribe\\b|\\b(which|what) (${MEDICINE_EN}) (should|can|do|must) (i|we|he|she) (take|use|give|buy)\\b|\\bwhat should i (take|give (him|her|my \\w+)) for\\b`)],
    ["diagnosis", /\b(do|does|could|might|can) (i|he|she|my (son|daughter|baby|child|mother|father|husband|wife)) (possibly |maybe )?have (a |an |the )?(?!to\b|time\b|any\b|a choice\b|the right\b)[a-z]|\bdiagnos\w*\b|\bwhat(s| is) wrong with (me|him|her|my)\b|\bis (it|this|that) (cancer|measles|an infection|infected|pcos|appendicitis|a miscarriage|diabetes)\b|\bwhat (do i|does (he|she|my \w+)) have\b|\bam i (sick|ill|infected|pregnant|infertile)\b|\bwhat is (causing|the cause of) my\b/]
  ],
  ar: [
    ["dose", new RegExp(`(كم|قديش|اديش|قد ايش) (ملغ|مل|ملي|ميلي|حبه|حبات|نقطه|نقط|ملعقه|معلقه|سم|بخه)|(كم|قديش|اديش|قد ايش|شو|ما) (هي |هو )?(ال)?(جرعه|كميه|الجرعه|الكميه) (ال)?(مناسبه |صحيحه |لازمه )?(من |لل|ل)?(ال)?(${MEDICINE_AR})|(كم|قديش|اديش|قد ايش) (لازم |بقدر |ممكن )?(اعطي|اعطيه|اعطيها|اخذ|اخد|ياخذ|ياخد|تاخذ|تاخد)( |$)|جرعه (ال)?(${MEDICINE_AR})`)],
    ["treatment", new RegExp(`(هل|لازم|ممكن|بقدر|اقدر|بصير|يجب ان|هل يجب ان)? ?(اوقف|اترك|ابطل|اغير|ابدل|ازيد|اخفف|اقطع|ابدا|ارجع علي) .*(${MEDICINE_AR})|(اي|شو|ما|ماهو|ما هو) (هو )?(ال)?(دواء|دوا|علاج|مضاد|مسكن) (حيوي |الحيوي )?(اللي |الذي )?(اخذ|اخد|اخذه|استعمل|استخدم|اعطي|اعطيه|اعطيها|المناسب|الافضل)|اوصفيلي|وصفيلي|اكتبيلي (دواء|دوا|علاج|وصفه)|شو اخذ (لل|ل|عشان|مشان)`)],
    ["diagnosis", /(شو|ما|ماذا) (اللي |الذي )?(عندي|عنده|عندها|فيني|معي|معه|معها|مرضي|مرضه|مرضها|صاير معي|صاير معه)( |$)|هل (انا |هو |هي |ابني |بنتي |طفلي )?(مصاب|مصابه|مريض|مريضه) |هل (عندي|معي|عنده|عندها|معه|معها) |(ممكن|معقول|يمكن) (يكون |تكون )?(عندي|معي|عنده|عندها) |شخصي|شخصيلي|شخصيني|تشخيص|هل (هذا|هاد|هذه|هاي) (سرطان|حصبه|التهاب|تكيس|اجهاض|سكري|زايده)|(شو|ما) سبب (ال)?(الم|وجع|نزيف|حراره|صداع) (عندي|عنده|عندها|اللي)/]
  ]
};
const VACCINE_WORD = { en: /\b(vaccin\w*|shots?|jabs?|doses? of the|booster|immuni[sz]\w*)\b/, ar: /(مطعوم|مطاعيم|لقاح|تطعيم|طعم)/ };
const MEDICINE_WORD = { en: new RegExp(`\\b(${MEDICINE_EN}|mg|ml)\\b`), ar: new RegExp(`(${MEDICINE_AR}|ملغ)`) };

// A request Dr Salma does not take on: "diagnosis", "dose" (a medicine dose for one person) or "treatment"
// (a treatment decision for one person); null otherwise. The number of doses of a vaccine is ordinary information.
export function limitOf(text, lang) {
  const l = pick(lang);
  const s = " " + (l === "ar" ? normalizeAr(text) : normalizeEn(text).replace(/'/g, "")).replace(/[.]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  for (const [kind, re] of LIMIT_PATTERNS[l]) {
    if (!re.test(s)) continue;
    if (kind === "dose" && VACCINE_WORD[l].test(s) && !MEDICINE_WORD[l].test(s)) continue;
    return kind;
  }
  return null;
}

// The words for such a request. related: a general reviewed answer follows in the same turn.
export function limitReply(kind, lang, country = "", related = false) {
  const l = pick(lang);
  const set = LIMIT[l];
  const where = LIMIT_PLACE[l][country === "JO" ? "JO" : country === "OTHER" ? "OTHER" : "unknown"];
  return {
    text: (set[kind] || set.treatment) + " " + (related ? set.withInfo : set.bare + " " + where),
    lead: set.lead,
    sources: related || country === "OTHER" ? [] : [DIRECTORY_SOURCE]
  };
}

/* --------------------------------------- connecting phrases and button labels --------------------------------------- */

// The short phrases that join two reviewed passages in one answer. They state nothing medical.
const LINKS = {
  second: { ar: ["وعن الشق الثاني من سؤالك:", "وأما النقطة الأخرى في سؤالك:"], en: ["On the second part of your question:", "And on your other point:"] },
  pregnant: { ar: ["وفي الحمل تحديدًا:", "ولأن السؤال عن الحمل:"], en: ["For pregnancy in particular:", "Because this is about a pregnancy:"] },
  child: { ar: ["وللطفل تحديدًا:", "ولأن السؤال عن طفل:"], en: ["For a child in particular:", "Because this is about a child:"] },
  elder: { ar: ["ولكبار السن تحديدًا:", "ولأن السؤال عن شخص كبير في السن:"], en: ["For an older adult in particular:", "Because this is about an older adult:"] },
  self: { ar: ["ومعلومة قريبة من سؤالك:"], en: ["A related point:"] },
  more: { ar: ["وبتفصيل أكثر:", "وللتوضيح أكثر:"], en: ["In more detail:", "To add to that:"] },
  related: { ar: ["ومعلومة قريبة من سؤالك:", "ومما يتّصل بهذا:"], en: ["A related point:", "Closely linked to this:"] },
  pointer: { ar: ["الجزء الذي يجيب عن هذا:"], en: ["The part that answers this:"] },
  bring: { ar: ["للزيارة:"], en: ["For the visit:"] },
  protects: { ar: ["ما الذي تحمي منه هذه المطاعيم:"], en: ["What these vaccines protect against:"] },
  listed: { ar: ["الزيارات التي تذكره في جدول الأردن:"], en: ["The visits that list it in Jordan's schedule:"] }
};
export function link(key, lang, avoid = "", seed = "") {
  const l = pick(lang);
  const list = (LINKS[key] || LINKS.related)[l];
  const first = list[variety(seed, list.length)];
  return first !== avoid ? first : list.find((line) => line !== avoid) || first;
}

// Headings for an answer taken from the childhood visits table. `age` is the table's own label for the visit.
const VISIT_LINES = {
  ar: { last: (age) => `آخر زيارة مستحقّة (${age}):`, next: (age) => `الزيارة التالية (${age}):`, before: (age) => `وما تذكره زيارة (${age}):`, title: (age) => `جدول الأردن · ${age}` },
  en: { last: (age) => `The latest visit already due (${age}):`, next: (age) => `The next visit (${age}):`, before: (age) => `What the earlier visit lists (${age}):`, title: (age) => `Jordan's schedule · ${age}` }
};
export function visitLine(kind, lang, age) {
  const fn = VISIT_LINES[pick(lang)][kind];
  return fn ? fn(String(age || "")) : "";
}

export const CHIPS = {
  more: { ar: "تفاصيل أكثر", en: "More detail" },
  protects: { ar: "من ماذا تحمي هذه المطاعيم؟", en: "What do these vaccines protect against?" },
  when: { ar: "متى يُعطى؟", en: "When is it given?" },
  journey: { ar: "كل زيارات المطاعيم", en: "All the vaccine visits" },
  // a related reviewed film; the second Arabic form only when the person said the question is about her own pregnancy
  video: { ar: "مشاهدة فيلم قصير عن هذا", arFeminine: "شاهدي فيلمًا قصيرًا عن هذا", en: "Watch a short film about this" },
  other: { ar: "شيء آخر", en: "Something else" }
};

// Asked when two reviewed answers fit a question almost equally well.
const CLOSE_QUESTION = { ar: "أيّ هذين أقرب إلى سؤالك؟", en: "Which of these is closer to your question?" };
export function closeQuestion(lang) {
  return CLOSE_QUESTION[pick(lang)];
}

// Asked when a question is about the childhood visits and no age was given. The options are the visits themselves.
const AGE_QUESTION = { ar: "كم عمر الطفل؟", en: "How old is the child?" };
export function ageQuestion(lang) {
  return AGE_QUESTION[pick(lang)];
}

// Said when "more detail" is asked and everything reviewed on the point has been given.
const NO_MORE = {
  ar: "بحسب أفضل ما لديّ من معلومات موثّقة، هذا ما يُقال بثقة في هذه النقطة. وما يخصّ الحالة نفسها يؤكّده المركز الصحي أو الطبيب.",
  en: "To the best of my verified information, that is what can be said with confidence on this point. What applies to the case itself is for the health centre or the doctor to confirm."
};
export function noMore(lang) {
  return NO_MORE[pick(lang)];
}
