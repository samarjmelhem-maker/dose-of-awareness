// What it does: holds Dr Salma's own words, the ones that are not medical facts: her greeting, the caring line she
//   opens with when a person sounds worried, the sentence she uses when a fact still needs confirming, her next-step
//   phrases, her goodbye and the small messages of the page.
// What it costs: nothing. No network, no page access.
// Use: every line here is part of the reviewed material. Change a line here, have it checked, then publish.
// Rules kept in this file: no medical claim; in Arabic she speaks of herself in the feminine and addresses the person
//   without assuming a man or a woman; she never mentions files, documents or missing answers.

import { normalizeAr, normalizeEn } from "./text.js";

const pick = (lang) => (lang === "en" ? "en" : "ar");

/* ------------------------------------------------ greeting ------------------------------------------------ */

// The sentence about the review follows the truth: while the specialists' review is still under way she says so in
// the present tense; once it is signed (review.vaccines: "reviewed" in config.js) she says it is done.
const REVIEW_LINE = {
  ar: { pending: "معلوماتي مبنية على الأدلة العلمية ويراجعها مختصون", reviewed: "معلوماتي مبنية على الأدلة العلمية وراجعها مختصون" },
  en: { pending: "My information is evidence-based and under review by specialists", reviewed: "My information is evidence-based and reviewed by specialists" }
};
const greetingLines = (state) => ({
  ar: `أهلًا وسهلًا! أنا د. سلمى، مثقِّفة صحية بالذكاء الاصطناعي من حملة جرعة وعي. ${REVIEW_LINE.ar[state]}، وأعرض مصدر كل معلومة. عن أي مطعوم نتحدّث اليوم؟`,
  // Used only when the person has said herself that the question is about her own pregnancy.
  arFeminine: `أهلًا وسهلًا! أنا د. سلمى، مثقِّفتكِ الصحية بالذكاء الاصطناعي في حملة جرعة وعي. ${REVIEW_LINE.ar[state]}، وأعرض لكِ مصدر كل معلومة. عن أي مطعوم تحبّين أن نتحدّث؟`,
  en: `Hello! I'm Dr Salma, an AI vaccine educator from A Dose of Awareness. ${REVIEW_LINE.en[state]}, and I show the source behind every answer. Which vaccine would you like to talk about?`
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
    bare: "بحسب أفضل ما لديّ من معلومات موثّقة، الذي أشرحه بثقة هو المطاعيم وصحة المرأة والطفل. ولهذا السؤال، المركز الصحي أو الصيدلية هما الجهة التي تؤكّد لك. وممكن نجرّب السؤال بكلمات ثانية.",
    JO: "ودليل المراكز الصحية في وزارة الصحة يدلّك على أقرب مركز.",
    unknown: "وفي الأردن، دليل المراكز الصحية في وزارة الصحة يدلّك على أقرب مركز.",
    OTHER: "والجهة الصحية في بلدك تدلّك على أقرب مركز."
  },
  en: {
    close: "To the best of my verified information, the closest answers to your question are the ones below. What still needs confirming is how this applies to your own situation, and your health centre, antenatal clinic or pharmacist can confirm that.",
    bare: "To the best of my verified information, what I can explain with confidence is vaccines and women's and children's health. For this question, your health centre or pharmacist is the right place to confirm. We can also try the question in other words.",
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
export function leadIn(text, lang, about = "") {
  const l = pick(lang);
  const f = feeling(text, l);
  if (!f) return "";
  const set = LEADS[f][l];
  const list = (about && set[about]) || set.any;
  return list[variety(text, list.length)] || "";
}

/* ---------------------------------------------- next-step phrases ---------------------------------------------- */

export const STEP_OPENING = { ar: "وخطوتك اليوم:", en: "Your step for today:" };

const STEPS = {
  ar: {
    default: "حفظ هذا الجواب في «زيارتي» وأخذه معك إلى الموعد القادم.",
    children: "تجهيز بطاقة المطاعيم قبل الزيارة القادمة.",
    pregnancy: "كتابة هذا السؤال لعيادة الحوامل في الزيارة القادمة.",
    winter: "سؤال المركز الصحي أو الصيدلية عن موعد يناسبك.",
    cancer: "سؤال المركز الصحي عن الخطوة التالية لك أو لعائلتك.",
    after: "معرفة علامات الخطر، وهي تحت الزر الأحمر على الشاشة.",
    access: "الاتصال بالمركز الصحي لتأكيد التوفّر والموعد.",
    topic: "قراءة الموضوع كاملًا، وكتابة أي سؤال للطبيبة أو الطبيب.",
    bridge: "أخذ هذا السؤال إلى المركز الصحي أو الصيدلية."
  },
  en: {
    default: "keep this answer in “My visit” and take it to your next appointment.",
    children: "have the vaccination card ready for the next visit.",
    pregnancy: "note this question for your next antenatal visit.",
    winter: "ask your health centre or pharmacy about a time that suits you.",
    cancer: "ask your health centre about the next step for you or your family.",
    after: "know the danger signs. They are under the red button on this screen.",
    access: "call the health centre to confirm availability and timing.",
    topic: "read the full topic and note any question for your doctor.",
    bridge: "take this question to your health centre or pharmacy."
  }
};

// One step the person can take. key: a module name, "topic", "bridge" or nothing.
export function nextStep(lang, key = "default") {
  const l = pick(lang);
  return STEP_OPENING[l] + " " + (STEPS[l][key] || STEPS[l].default);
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
export function consentLines(lang, country = "") {
  const ar = pick(lang) === "ar";
  const emergency = country === "JO"
    ? (ar ? "في الطوارئ: الاتصال بالرقم 911." : "In an emergency, call 911.")
    : country === "OTHER"
      ? (ar ? "في الطوارئ: الاتصال برقم الطوارئ في بلدك." : "In an emergency, call your local emergency number.")
      : (ar ? "في الطوارئ: 911 في الأردن، أو رقم الطوارئ في بلدك." : "In an emergency, call 911 in Jordan, or your local emergency number.");
  return ar
    ? {
        title: "قبل المحادثة المباشرة",
        points: [
          "د. سلمى مثقِّفة صحية بالذكاء الاصطناعي، ولا تشخّص.",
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
          "Dr Salma is an AI educator. She does not diagnose.",
          "Your voice is not recorded.",
          "The written text of the conversation is kept by the service for 30 days to check the quality of answers, then deleted.",
          "Please do not give your name or phone number.",
          emergency
        ],
        accept: "I agree, start",
        decline: "No thanks, answer from this device"
      };
}
