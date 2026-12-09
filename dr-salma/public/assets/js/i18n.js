// Dr Salma: the words of the app's frame and of the conversation screen, in Arabic and English.
// What it does: one place for every label, so that a wording change is made once.
// The words of the other screens live in i18n-views.js and are merged in when that file is present.
// Clinical sentences are never written here: they come from the reviewed knowledge only.

export const strings = {
  ar: {
    "app.name": "د. سلمى",
    "app.skip": "تخطَّ إلى المحتوى",
    "app.ribbon": "نسخة تجريبية قبل الإطلاق، للمراجعة",
    "app.loading": "لحظة…",

    "nav.label": "أقسام التطبيق",
    "nav.talk": "المحادثة",
    "nav.learn": "المكتبة",
    "nav.journey": "الرحلة",
    "nav.myths": "إشاعات",
    "nav.visit": "زيارتي",
    "nav.more": "المزيد",
    "nav.sources": "المصادر",
    "nav.about": "عن د. سلمى",

    "more.title": "المزيد",
    "more.lang": "English",
    "more.langHint": "لغة التطبيق",
    "more.soundOn": "صوت د. سلمى يعمل",
    "more.soundOff": "صوت د. سلمى متوقف",
    "more.clear": "امسح المحادثة",
    "lang.switch": "Switch to English",
    "lang.short": "EN",

    "danger.button": "علامات الخطر",
    "danger.title": "علامات الخطر",
    "danger.nowJO": "إذا كانت الحالة طارئة الآن، اتصل بالطوارئ على 911 فورًا.",
    "danger.nowOther": "إذا كانت الحالة طارئة الآن، اتصل برقم الطوارئ في بلدك فورًا.",
    "danger.askLead": "اسأل د. سلمى، وتجيبك فورًا من الإجابات الموثّقة المحفوظة على هذا الجهاز:",
    "danger.ask": "ما علامات الخطر بعد المطعوم؟",

    "emergency.title": "قد تكون هذه حالة طارئة",
    "emergency.urgent": "هذا يحتاج رعاية طبية عاجلة",
    "emergency.call": "اتصل بـ {n}",
    "emergency.number": "رقم الطوارئ: {n}",
    "emergency.local": "اتصل برقم الطوارئ في بلدك.",
    "emergency.close": "أغلق التنبيه",

    "talk.live": "مباشر",
    "talk.stageLabel": "د. سلمى في نافذة الاستشارة",
    "talk.avatarControl": "د. سلمى، مثقِّفة صحية تعمل بالذكاء الاصطناعي. اضغط لتتفاعل معها.",
    // Her greeting on the first screen, shown before the conversation part has arrived. These four lines are copies,
    // word for word, of the greeting in assets/js/core/persona.js; "npm run build" and "npm run test:ui" fail when
    // they differ.
    "talk.hello": "أهلًا وسهلًا! أنا د. سلمى، أعمل بالذكاء الاصطناعي، وأقدّم نصائح تعليمية مسندة بالأدلة العلمية ويراجعها مختصون. أهتمّ بصحة المرأة والطفل، وأساعد في رعاية الأطفال. عن أي موضوع نتحدّث اليوم؟",
    "talk.helloReviewed": "أهلًا وسهلًا! أنا د. سلمى، أعمل بالذكاء الاصطناعي، وأقدّم نصائح تعليمية مسندة بالأدلة العلمية وراجعها مختصون. أهتمّ بصحة المرأة والطفل، وأساعد في رعاية الأطفال. عن أي موضوع نتحدّث اليوم؟",
    "talk.helloHer": "أهلًا وسهلًا! أنا د. سلمى، أعمل بالذكاء الاصطناعي، وأقدّم لكِ نصائح تعليمية مسندة بالأدلة العلمية ويراجعها مختصون. أهتمّ بصحة المرأة والطفل، وأساعدكِ في رعاية صغارك. عن أي موضوع تحبّين أن نتحدّث اليوم؟",
    "talk.helloHerReviewed": "أهلًا وسهلًا! أنا د. سلمى، أعمل بالذكاء الاصطناعي، وأقدّم لكِ نصائح تعليمية مسندة بالأدلة العلمية وراجعها مختصون. أهتمّ بصحة المرأة والطفل، وأساعدكِ في رعاية صغارك. عن أي موضوع تحبّين أن نتحدّث اليوم؟",
    "talk.status.idle": "اكتب سؤالك، أو اختر سؤالًا من الأسئلة.",
    "talk.status.busy": "لحظة، د. سلمى تجهّز الجواب…",
    "talk.status.connecting": "جارٍ الاتصال بد. سلمى…",
    "talk.status.listening": "د. سلمى تسمعك الآن.",
    "talk.status.thinking": "د. سلمى تفكّر…",
    "talk.status.speaking": "د. سلمى تتكلّم. كلامها مكتوب تحتها.",
    "talk.status.notReady": "د. سلمى تجهّز نفسها. حاول بعد قليل.",
    "talk.placeholder": "اكتب سؤالك هنا",
    "talk.inputLabel": "سؤالك",
    "talk.send": "أرسل",
    "talk.mic": "تحدّث مع د. سلمى بصوتك",
    "talk.micStop": "أوقف الاستماع",
    "talk.ownPage": "افتح د. سلمى في صفحتها لتتحدّث معها بصوتك",
    "talk.youAsked": "سؤالك:",
    "talk.heard": "كلامك:",
    "talk.sourceTab": "المصدر · Source",
    "talk.sourcesFor": "مصادر هذه الإجابة",
    "talk.pending": "قيد مراجعة المختصين",
    "talk.arDraft": "ترجمة أولية بانتظار المراجعة",
    "talk.byAI": "صاغها الذكاء الاصطناعي من المعلومات الموثّقة",
    "talk.inferred": "أقرب المصادر لهذا الجواب:",
    "talk.nextStep": "وخطوتك اليوم:",
    "talk.helpful": "هل أفادتك الإجابة؟",
    "talk.helpfulYes": "نعم",
    "talk.helpfulNo": "لا",
    "talk.helpfulNote": "يُرسَل رأيك مع نص السؤال فقط، بلا أي معلومة عنك.",
    "talk.helpfulThanks": "شكرًا، وصل رأيك.",
    "talk.about.label": "عمّن نتحدّث؟ (اختياري)",
    "talk.about.self": "عنّي",
    "talk.about.pregnant": "أنا حامل",
    "talk.about.child": "طفلي",
    "talk.about.elder": "قريب كبير في السن",
    "talk.care.label": "مكان الرعاية",
    "talk.care.none": "لم يُحدَّد",
    "talk.care.JO": "الأردن",
    "talk.care.OTHER": "بلد آخر",
    "talk.care.title": "أين تتلقّى الرعاية الصحية؟",
    "talk.care.why": "يغيّر هذا جدول المطاعيم ورقم الطوارئ في إجابات د. سلمى. يبقى على هذا الجهاز فقط.",
    "talk.care.optJO": "في الأردن",
    "talk.care.optOTHER": "في بلد آخر",
    "talk.care.optNone": "لا أريد أن أحدّد",
    "talk.chips": "أسئلة تُسأل كثيرًا",
    "talk.transcript": "المحادثة كاملة",
    "talk.transcriptEmpty": "لا توجد محادثة بعد.",
    "talk.you": "أنت",
    "talk.clear": "امسح المحادثة",
    "talk.clearTitle": "مسح المحادثة من هذا الجهاز؟",
    "talk.clearBody": "تُمسح من هذا الجهاز المحادثة، وملاحظات «زيارتي» وعلاماتها، ونتيجة لعبة الإشاعات، ومكان الرعاية. تبقى اللغة وشكل د. سلمى فقط. مفيد إذا كان الهاتف مشتركًا.",
    "talk.clearYes": "نعم، امسحها",
    "talk.clearNo": "تراجع",
    "talk.cleared": "مُسحت المحادثة من هذا الجهاز.",
    "talk.mode.label": "شكل د. سلمى",
    "talk.mode.3d": "ثلاثي الأبعاد",
    "talk.mode.2d": "مرسوم",
    "talk.soundOn": "الصوت يعمل. اضغط لإيقافه",
    "talk.soundOff": "الصوت متوقف. اضغط لتشغيله",
    "talk.endCall": "أنهِ المحادثة وخذ خلاصتك",
    "talk.sess.before": "محادثة قصيرة، من {a} إلى {b} دقائق، وفي آخرها خلاصة تأخذها معك.",
    "talk.sess.left": "بقي نحو {n} دقائق.",
    "talk.sess.one": "بقيت دقيقة تقريبًا.",
    "talk.sess.ended": "انتهت المحادثة. خلاصتك في «زيارتي».",
    "talk.closing.title": "خلاصتك جاهزة",
    "talk.closing.body": "أسئلتك وخطواتك القادمة مجموعة في صفحة «زيارتي»، لتأخذها معك إلى الموعد.",
    "talk.closing.open": "افتح خلاصتي",
    "talk.closing.more": "كمّل المحادثة",
    "talk.starter.1": "هل مطعوم الإنفلونزا آمن في الحمل؟",
    "talk.starter.2": "هل مطعوم الإنفلونزا يسبّب الإنفلونزا؟",
    "talk.starter.3": "من يحتاج مطعوم المكوّرات الرئوية؟",
    "talk.starter.4": "ماذا يجري في زيارات متابعة الحمل؟",
    "talk.starter.5": "متى يلزم فحص ألم الدورة الشهرية؟",

    "consent.title": "قبل المحادثة الحيّة",
    "consent.1": "صوت د. سلمى الحيّ وردودها المكتوبة يعملان عبر خدمة ذكاء اصطناعي صوتية. ما تقوله أو تكتبه يُرسَل إليها لتجيبك.",
    "consent.2": "صوتك لا يُسجَّل. يُحفظ نص المحادثة 30 يومًا لمراجعة جودة الإجابات ثم يُحذف.",
    "consent.3": "لا تذكر اسمك ولا رقم هاتفك ولا أي معلومة خاصة.",
    "consent.4JO": "د. سلمى تعمل بالذكاء الاصطناعي: تقدّم نصائح تعليمية مسندة بالأدلة العلمية وراجعها مختصون، ولا تشخّص. في الطوارئ اتصل على 911.",
    "consent.4": "د. سلمى تعمل بالذكاء الاصطناعي: تقدّم نصائح تعليمية مسندة بالأدلة العلمية وراجعها مختصون، ولا تشخّص. في الطوارئ اتصل برقم الطوارئ في بلدك.",
    "consent.4JO.pending": "د. سلمى تعمل بالذكاء الاصطناعي: تقدّم نصائح تعليمية مسندة بالأدلة العلمية ويراجعها مختصون، ولا تشخّص. في الطوارئ اتصل على 911.",
    "consent.4.pending": "د. سلمى تعمل بالذكاء الاصطناعي: تقدّم نصائح تعليمية مسندة بالأدلة العلمية ويراجعها مختصون، ولا تشخّص. في الطوارئ اتصل برقم الطوارئ في بلدك.",
    "consent.yes": "موافق، ابدأ",
    "consent.no": "لا شكراً، أجبني من هذا الجهاز",

    "src.open": "افتح المصدر",
    "src.checked": "تاريخ التحقق: {d}",
    "src.close": "أغلق",
    "src.more": "كل المصادر ({n})",
    "src.j.JO": "الأردن",
    "src.j.GLOBAL": "عالمي",
    "src.j.US": "الولايات المتحدة",
    "src.j.UK": "المملكة المتحدة",
    "src.j.OTHER": "دولة أخرى",
    "src.k.national-policy": "سياسة وطنية",
    "src.k.who-guidance": "إرشاد منظمة الصحة العالمية",
    "src.k.other-country-guidance": "إرشاد من دولة أخرى",
    "src.k.clinical-evidence": "دليل سريري",
    "src.k.observed-discourse": "ما يتداوله الناس",
    "src.k.service": "خدمة صحية",
    "src.k.regulator": "جهة رقابية",
    "src.k.professional-body": "هيئة مهنية",

    "sheet.close": "أغلق",
    "page.loading": "لحظة، الصفحة في الطريق…",
    "page.soon": "هذه الصفحة قيد التجهيز.",
    "page.soonBody": "في هذه الأثناء، د. سلمى جاهزة لأسئلتك.",
    "page.toTalk": "اسأل د. سلمى",

    "notice.offline": "لا يوجد اتصال الآن. الإجابات المحفوظة على هذا الجهاز تعمل.",
    "notice.mic-denied": "الميكروفون غير مسموح به. يمكنك أن تكتب سؤالك.",
    "notice.limit": "الخدمة مشغولة الآن. الإجابة من هذا الجهاز.",
    "notice.session-ending": "قرّبنا نخلّص وقتنا. خلاصتك تُجهَّز."
  },

  en: {
    "app.name": "Dr Salma",
    "app.skip": "Skip to content",
    "app.ribbon": "Pre-launch preview, for review",
    "app.loading": "One moment…",

    "nav.label": "Sections of the app",
    "nav.talk": "Talk",
    "nav.learn": "Learn",
    "nav.journey": "Journey",
    "nav.myths": "Rumours",
    "nav.visit": "My visit",
    "nav.more": "More",
    "nav.sources": "Sources",
    "nav.about": "About Dr Salma",

    "more.title": "More",
    "more.lang": "العربية",
    "more.langHint": "Language of the app",
    "more.soundOn": "Dr Salma's voice is on",
    "more.soundOff": "Dr Salma's voice is off",
    "more.clear": "Clear the conversation",
    "lang.switch": "التحويل إلى العربية",
    "lang.short": "ع",

    "danger.button": "Danger signs",
    "danger.title": "Danger signs",
    "danger.nowJO": "If this is an emergency now, call 911 straight away.",
    "danger.nowOther": "If this is an emergency now, call your local emergency number straight away.",
    "danger.askLead": "Ask Dr Salma. She answers at once from the sourced answers kept on this device:",
    "danger.ask": "What are the danger signs after a vaccine?",

    "emergency.title": "This may be an emergency",
    "emergency.urgent": "This needs urgent medical care",
    "emergency.call": "Call {n}",
    "emergency.number": "Emergency number: {n}",
    "emergency.local": "Call your local emergency number.",
    "emergency.close": "Close this alert",

    "talk.live": "Live",
    "talk.stageLabel": "Dr Salma in the consultation window",
    "talk.avatarControl": "Dr Salma, a health educator who works with artificial intelligence. Press to interact with her.",
    // Her greeting on the first screen: copies, word for word, of the greeting in assets/js/core/persona.js.
    "talk.hello": "Hello! I'm Dr Salma. I work with artificial intelligence and give educational advice that is evidence-based and being reviewed by specialists. I care for the health of women and children, and I help mothers and caregivers look after their little ones. What would you like to talk about today?",
    "talk.helloReviewed": "Hello! I'm Dr Salma. I work with artificial intelligence and give educational advice that is evidence-based and reviewed by specialists. I care for the health of women and children, and I help mothers and caregivers look after their little ones. What would you like to talk about today?",
    "talk.helloHer": "Hello! I'm Dr Salma. I work with artificial intelligence and give educational advice that is evidence-based and being reviewed by specialists. I care for the health of women and children, and I help mothers and caregivers look after their little ones. What would you like to talk about today?",
    "talk.helloHerReviewed": "Hello! I'm Dr Salma. I work with artificial intelligence and give educational advice that is evidence-based and reviewed by specialists. I care for the health of women and children, and I help mothers and caregivers look after their little ones. What would you like to talk about today?",
    "talk.status.idle": "Type your question, or pick one below.",
    "talk.status.busy": "One moment, Dr Salma is preparing the answer…",
    "talk.status.connecting": "Connecting to Dr Salma…",
    "talk.status.listening": "Dr Salma is listening.",
    "talk.status.thinking": "Dr Salma is thinking…",
    "talk.status.speaking": "Dr Salma is speaking. Her words are written below.",
    "talk.status.notReady": "Dr Salma is getting ready. Try again in a moment.",
    "talk.placeholder": "Type your question here",
    "talk.inputLabel": "Your question",
    "talk.send": "Send",
    "talk.mic": "Talk with Dr Salma",
    "talk.micStop": "Stop listening",
    "talk.ownPage": "Open Dr Salma on her own page to talk with her",
    "talk.youAsked": "You asked:",
    "talk.heard": "You said:",
    "talk.sourceTab": "المصدر · Source",
    "talk.sourcesFor": "Sources of this answer",
    "talk.pending": "Awaiting specialist review",
    "talk.arDraft": "First translation, awaiting review",
    "talk.byAI": "Worded by the AI from the verified information",
    "talk.inferred": "The closest sources for this answer:",
    "talk.nextStep": "Your step for today:",
    "talk.helpful": "Did this answer help?",
    "talk.helpfulYes": "Yes",
    "talk.helpfulNo": "No",
    "talk.helpfulNote": "Your reply is sent with the text of the question only, and nothing about you.",
    "talk.helpfulThanks": "Thank you, your reply was received.",
    "talk.about.label": "Who is this about? (optional)",
    "talk.about.self": "Me",
    "talk.about.pregnant": "I am pregnant",
    "talk.about.child": "My child",
    "talk.about.elder": "An older relative",
    "talk.care.label": "Care in",
    "talk.care.none": "not said",
    "talk.care.JO": "Jordan",
    "talk.care.OTHER": "another country",
    "talk.care.title": "Where do you receive care?",
    "talk.care.why": "This changes the vaccine schedule and the emergency number in Dr Salma's answers. It stays on this device only.",
    "talk.care.optJO": "In Jordan",
    "talk.care.optOTHER": "In another country",
    "talk.care.optNone": "I would rather not say",
    "talk.chips": "Questions people often ask",
    "talk.transcript": "Whole conversation",
    "talk.transcriptEmpty": "No conversation yet.",
    "talk.you": "You",
    "talk.clear": "Clear the conversation",
    "talk.clearTitle": "Clear the conversation from this device?",
    "talk.clearBody": "The conversation, the notes and ticks of “My visit”, the score of the rumour game and the place of care are removed from this device. Only the language and Dr Salma's form stay. Useful on a shared phone.",
    "talk.clearYes": "Yes, clear it",
    "talk.clearNo": "Keep it",
    "talk.cleared": "The conversation was cleared from this device.",
    "talk.mode.label": "How Dr Salma is shown",
    "talk.mode.3d": "3D",
    "talk.mode.2d": "Drawn",
    "talk.soundOn": "Sound is on. Press to turn it off",
    "talk.soundOff": "Sound is off. Press to turn it on",
    "talk.endCall": "End and take your summary",
    "talk.sess.before": "A short conversation, {a} to {b} minutes, with a summary to take with you at the end.",
    "talk.sess.left": "About {n} minutes left.",
    "talk.sess.one": "About a minute left.",
    "talk.sess.ended": "The conversation has ended. Your summary is in My visit.",
    "talk.closing.title": "Your summary is ready",
    "talk.closing.body": "Your questions and next steps are collected on the My visit page, to take to the appointment.",
    "talk.closing.open": "Open my summary",
    "talk.closing.more": "Carry on talking",
    "talk.starter.1": "Is the flu vaccine safe in pregnancy?",
    "talk.starter.2": "Can the flu shot give me the flu?",
    "talk.starter.3": "Who needs the pneumococcal vaccine?",
    "talk.starter.4": "What happens at antenatal visits?",
    "talk.starter.5": "When should period pain be checked?",

    "consent.title": "Before the live conversation",
    "consent.1": "Dr Salma's live voice and her written replies run on an AI voice service. What you say or type is sent to it so that she can answer you.",
    "consent.2": "Your voice is not recorded. The written text of the conversation is kept for 30 days to check the quality of answers, then deleted.",
    "consent.3": "Please do not give your name, your phone number or any private detail.",
    "consent.4JO": "Dr Salma works with artificial intelligence. She gives educational advice that is evidence-based and reviewed by specialists, and she does not diagnose. In an emergency call 911.",
    "consent.4": "Dr Salma works with artificial intelligence. She gives educational advice that is evidence-based and reviewed by specialists, and she does not diagnose. In an emergency call your local emergency number.",
    "consent.4JO.pending": "Dr Salma works with artificial intelligence. She gives educational advice that is evidence-based and being reviewed by specialists, and she does not diagnose. In an emergency call 911.",
    "consent.4.pending": "Dr Salma works with artificial intelligence. She gives educational advice that is evidence-based and being reviewed by specialists, and she does not diagnose. In an emergency call your local emergency number.",
    "consent.yes": "I agree, start",
    "consent.no": "No thanks, answer from this device",

    "src.open": "Open the source",
    "src.checked": "Checked {d}",
    "src.close": "Close",
    "src.more": "All sources ({n})",
    "src.j.JO": "Jordan",
    "src.j.GLOBAL": "Global",
    "src.j.US": "United States",
    "src.j.UK": "United Kingdom",
    "src.j.OTHER": "Another country",
    "src.k.national-policy": "National policy",
    "src.k.who-guidance": "WHO guidance",
    "src.k.other-country-guidance": "Another country's guidance",
    "src.k.clinical-evidence": "Clinical evidence",
    "src.k.observed-discourse": "What people are saying",
    "src.k.service": "Health service",
    "src.k.regulator": "Regulator",
    "src.k.professional-body": "Professional body",

    "sheet.close": "Close",
    "page.loading": "One moment, the page is on its way…",
    "page.soon": "This page is being prepared.",
    "page.soonBody": "Meanwhile, Dr Salma is ready for your questions.",
    "page.toTalk": "Ask Dr Salma",

    "notice.offline": "No connection right now. The answers kept on this device still work.",
    "notice.mic-denied": "The microphone is not allowed. You can type your question.",
    "notice.limit": "The service is busy right now. This answer comes from this device.",
    "notice.session-ending": "Our time is nearly up. Your summary is being prepared."
  }
};

// Looks a label up. A missing Arabic label falls back to English, then to the key itself,
// so that a gap shows up in testing instead of leaving an empty button.
export function translate(lang, key, vars) {
  const table = strings[lang] || strings.ar;
  let text = table[key];
  if (text == null) text = strings.en[key];
  if (text == null) text = key;
  if (vars) {
    text = text.replace(/\{(\w+)\}/g, (whole, name) => (vars[name] == null ? whole : String(vars[name])));
  }
  return text;
}

// Adds the words of the other screens when their file is present. Safe to call more than once.
// A label defined in this file keeps its wording; the other screens add the labels this file does not have.
let viewsLoaded = null;
export function loadViewStrings() {
  if (!viewsLoaded) {
    viewsLoaded = import("./i18n-views.js")
      .then((mod) => {
        const extra = (mod && mod.stringsViews) || {};
        for (const lang of ["ar", "en"]) {
          if (extra[lang]) strings[lang] = Object.assign({}, extra[lang], strings[lang]);
        }
        return true;
      })
      .catch(() => false);
  }
  return viewsLoaded;
}

// Dates in the house style: Western digits, Levantine month names in Arabic.
export function formatDate(iso, lang) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!parts) return iso || "";
  const date = new Date(Date.UTC(+parts[1], +parts[2] - 1, +parts[3], 12));
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  } catch (e) {
    return iso;
  }
}
