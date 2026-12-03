/* A Dose of Awareness: Dr Omar's words. How he greets, the words he listens for, and the few answers that are not taken from the leaflets.
   His medical answers are read straight from data-vaccines.js and data-myths.js, so a correction made there reaches him too.
   Arabic lines marked "say" are spoken in everyday Jordanian Arabic. Facts stay in the reviewed wording.
   Every line is one short sentence or two, because each is recorded on its own and answers are put together from them. */
window.DW = window.DW || {};

DW.omar = {
  /* What he says around the facts. {v} vaccine, {a} and {b} the season's two vaccines, {s} season name, {d} a date. */
  say: {
    hello: { ar: "أهلاً وسهلاً، أنا الدكتور عمر، مسؤول الحملة التوعوية الافتراضي في «جرعة وعي». اسألني عن مطعومَي هالموسم: {a} و{b}. وأسئلة الدواء نفسه بتجاوبك عليها زميلتي الدكتورة سارة.", en: "Hello, I am Dr Omar, the virtual awareness officer of A Dose of Awareness. Ask me about this season's two vaccines: the {a} and the {b}. Questions about the medicine itself go to my colleague, Dr Sarah." },
    helloShort: { ar: "أهلاً، أنا د. عمر، ومعي د. سارة. اسألنا عن {a} و{b}.", en: "Hello, I am Dr Omar, with Dr Sarah. Ask us about the {a} and the {b}." },
    toSarah: { ar: "هذا سؤال عن الدواء نفسه، وبتجاوبك عليه زميلتي الدكتورة سارة.", en: "That is a question about the medicine itself. My colleague Dr Sarah will answer it." },
    sarahHello: { ar: "أهلاً، أنا الدكتورة سارة، دكتورة صيدلة افتراضية. الجرعات والأسعار وما بعد المطعوم عندي.", en: "Hello, I am Dr Sarah, a virtual Doctor of Pharmacy. Doses, prices and what follows a vaccine are mine." },
    toOmar: { ar: "هذا سؤال عن المرض نفسه، وبيجاوبك عليه الدكتور عمر.", en: "That is a question about the disease itself. Dr Omar will answer it." },
    sarahTap: { ar: "تفضّل، اسألني عن الجرعات والمواعيد، وين بتلاقي المطعوم وبكم، وشو تتوقع بعده.", en: "Go ahead. Ask me about doses and timing, where to find the vaccine and what it costs, and what to expect afterwards." },
    morning: { ar: "صباح الخير.", en: "Good morning." },
    evening: { ar: "مساء الخير.", en: "Good evening." },
    who: { ar: "مين أولى فيه؟", en: "Who should have it first?" },
    dose: { ar: "عن الجرعات والمواعيد:", en: "On doses and timing:" },
    where: { ar: "وين بتلاقيه وبكم:", en: "Where to find it and what it costs:" },
    safety: { ar: "سؤال بمحلّه. من ناحية الأمان:", en: "A fair question. On safety:" },
    preg: { ar: "بخصوص الحمل:", en: "On pregnancy:" },
    after: { ar: "بعد الجرعة، هذا المتوقع:", en: "After the dose, this is what to expect:" },
    what: { ar: "باختصار:", en: "In short:" },
    myth: { ar: "هاي إشاعة بتنحكى كثير. والحقيقة:", en: "That is a rumour heard often. The fact:" },
    step: { ar: "وخطوتك اليوم:", en: "Your step today:" },
    mine: { ar: "حسب اللي حكيته:", en: "From what you told me:" },
    moreLead: { ar: "وكمان:", en: "There is more:" },
    noMore: { ar: "هذا كل اللي عندي بهالنقطة. اسألني عن شي ثاني.", en: "That is all I have on this point. Ask me something else." },
    src: { ar: "المصدر: {n}.", en: "Source: {n}." },
    sourcesAll: { ar: "مصادري بالترتيب: وزارة الصحة الأردنية والمؤسسة العامة للغذاء والدواء أولاً، بعدها منظمة الصحة العالمية، وبعدها مراكز مكافحة الأمراض الأمريكية واليونيسف والدراسات المحكّمة. ومصدر كل معلومة مكتوب تحتها.", en: "My sources, in order: Jordan's Ministry of Health and the Jordan Food and Drug Administration first, then the World Health Organization, then the US CDC, UNICEF and peer-reviewed studies. The source of every fact is written beneath it." },
    sourcesLast: { ar: "المصادر مكتوبة تحت كل جواب. وهاي مصادر آخر جواب كاملة قدامك:", en: "The sources are written under every answer. Here are the full sources of the last one, on your screen:" },
    sourcesOf: { ar: "هاي مصادر النشرة كاملة قدامك:", en: "Here are the full sources of the leaflet, on your screen:" },
    helloTime: { ar: "محادثتنا قصيرة، وبآخرها بتاخذ خلاصتك معك.", en: "Our talk is short, and at the end you take your summary with you." },
    nudge: { ar: "قرّبنا نخلّص وقتنا. إذا عندك سؤال أخير تفضّل، وبعدها بجهّزلك خلاصتك.", en: "Our time is nearly up. If you have one last question, go ahead, and then I will prepare your summary." },
    close: { ar: "خلّينا نوقف هون. هاي خلاصة اللي حكيناه، بكلام بسيط ومع مصادرها. ابعثها لحالك على واتساب، أو صوّر الرمز وافتحها على تلفونك.", en: "Let us stop here. This is a summary of what we covered, in plain words and with its sources. Send it to yourself on WhatsApp, or scan the code to open it on your phone." },
    closeEmpty: { ar: "خلّصنا المحادثة، وما في معلومة موثّقة ألخّصها. ابدأ محادثة جديدة واسألني عن مطعوم من مطاعيم الموسم.", en: "We have finished, and there is no sourced fact to summarise. Start a new conversation and ask me about one of the season's vaccines." },
    needMore: { ar: "وفي مطاعيم ثانية ممكن تخصّك. القائمة كاملة بأداة «أي مطعوم أسأل عنه؟».", en: "Other vaccines may apply as well. The full list is in the Which vaccines? tool." },
    need: { ar: "حسب اللي حكيته، هذا اللي بيخصّ سؤالك من مطاعيم المواسم المفتوحة:", en: "From what you told me, this is what applies among the vaccines of the open seasons:" },
    needEnd: { ar: "والقرار الأخير للطبيب أو الصيدلاني اللي بيعرف الحالة.", en: "The final decision rests with the doctor or pharmacist who knows the case." },
    needAsk: { ar: "احكيلي أكثر عن الشخص اللي بتسأل عنه، أو اختار من هدول:", en: "Tell me a little more about the person you are asking for, or choose one of these:" },
    needNone: { ar: "ما لقيت بمطاعيم المواسم المفتوحة فئة بتطابق اللي حكيته. جرّب أداة «أي مطعوم أسأل عنه؟»، أو اسأل طبيبك أو الصيدلاني.", en: "I found no group among the open seasons' vaccines that matches what you told me. Try the Which vaccines? tool, or ask your doctor or pharmacist." },
    clarify: { ar: "ما لقطت سؤالك منيح. إذا قصدك {v}، اختار من هدول أو اسألني بكلمات ثانية.", en: "I did not quite catch that. If you mean the {v}, choose one of these or ask me in other words." },
    yes: { ar: "آه، ممكن.", en: "Yes, they can." },
    rumourList: { ar: "ما لقيت هالحكي بين الإشاعات اللي راجعناها. هدول أكثر ما بينحكى عن {v}:", en: "I did not find that among the rumours we have reviewed. These are the ones heard most about the {v}:" },
    rumourAll: { ar: "هدول أكثر الإشاعات اللي بتنحكى عن المطاعيم:", en: "These are the rumours heard most about vaccines:" },
    which: { ar: "عن أي مطعوم بتسأل؟", en: "Which vaccine are you asking about?" },
    whichLiver: { ar: "التهاب الكبد نوعان إلهم مطعوم. عن أيّهم بتسأل؟", en: "Two kinds of hepatitis have a vaccine. Which one do you mean?" },
    unknown: { ar: "ما عندي جواب موثّق لهالسؤال. جرّب تسألني: مين لازم ياخذ المطعوم، مواعيده، وين بتلاقيه وبكم، وهل هو آمن. وإذا سؤالك عن حالتك الصحية، اسأل طبيبك أو الصيدلاني.", en: "I have no sourced answer to that. Try asking me who needs the vaccine, when it is given, where to find it and what it costs, or whether it is safe. If your question is about your own health, ask your doctor or pharmacist." },
    locked: { ar: "{v} موضوع حملة «{s}»، وبتفتح يوم {d}. لحد هداك اليوم، إذا سؤالك ما بستنى اسأل طبيبك أو الصيدلاني.", en: "The {v} is part of the season '{s}', which opens on {d}. Until then, if your question cannot wait, ask your doctor or pharmacist." },
    lockedAlso: { ar: "{v} موضوع حملة «{s}»، وبتفتح يوم {d}.", en: "The {v} is part of the season '{s}', which opens on {d}." },
    priority: { ar: "ومن الفئات اللي إلها أولوية:", en: "Among the priority groups:" },
    lockedMening: { ar: "وللمسافر للعمرة أو الحج قبل هذا الموعد: مطعوم السحايا الرباعي يؤخذ قبل الوصول إلى السعودية بعشرة أيام على الأقل.", en: "For anyone travelling for Umrah or Hajj before then: the meningococcal ACWY vaccine is given at least ten days before arrival in Saudi Arabia." },
    personal: { ar: "ما بقدر أعطي نصيحة لحالة بعينها، فخذ هالسؤال لطبيبك أو الصيدلاني، هم بيعرفوا أدويتك وتاريخك الصحي. وبشكل عام:", en: "I cannot advise on an individual case, so take this question to your doctor or pharmacist, who know your medicines and history. In general:" },
    personalOnly: { ar: "ما بقدر أعطي نصيحة لحالة بعينها. خذ هالسؤال لطبيبك أو الصيدلاني، هم بيعرفوا أدويتك وتاريخك الصحي.", en: "I cannot advise on an individual case. Take this question to your doctor or pharmacist, who know your medicines and history." },
    emergency: { ar: "هذا عرض ما بستنى. إذا في صعوبة بالتنفس، أو تورّم بالوجه أو الشفايف، أو إغماء، أو تشنّج: اتصل بالطوارئ على 911 أو روح على أقرب مستشفى هسّا.", en: "This cannot wait. With difficulty breathing, swelling of the face or lips, fainting or a seizure: call the emergency number 911 or go to the nearest hospital now." },
    identity: { ar: "أنا شخصية افتراضية، مش طبيب ولا صيدلاني حقيقي. بجاوبك من محتوى الحملة اللي بيراجعه أعضاء هيئة التدريس، ومصدر كل معلومة مكتوب معها. وللحالات الخاصة، طبيبك والصيدلاني هم المرجع.", en: "I am a virtual character, not a real doctor or pharmacist. I answer from the campaign's content, which faculty review, and every fact carries its source. For individual cases, your doctor and pharmacist are the reference." },
    thanks: { ar: "على الرحب والسعة. دير بالك على حالك وعلى أهلك.", en: "You are welcome. Look after yourself and your family." },
    bye: { ar: "مع السلامة. وتذكّر: قبل المطعوم، جرعة وعي.", en: "Goodbye. And remember: before the vaccine, a dose of awareness." },
    noPreg: { ar: "ما في بنشرة هالمطعوم معلومة خاصة بالحمل. اسألي طبيبتك أو الصيدلاني.", en: "This vaccine's leaflet has no specific statement on pregnancy. Ask your doctor or pharmacist." },
    redflags: { ar: "وإذا ظهر عرض شديد أو غير متوقع، مثل صعوبة التنفس أو تورّم الوجه أو حرارة عالية ما بتنزل، راجع الطبيب أو الطوارئ فوراً.", en: "If a severe or unexpected effect appears, such as difficulty breathing, swelling of the face or a high fever that does not settle, see a doctor or go to emergency care at once." },
    fasting: { ar: "دائرة الإفتاء العام الأردنية أفتت سنة 2021 بأن أخذ لقاح كورونا بالحقن في نهار رمضان لا يفطّر الصائم، ومطاعيم الحملة تُعطى بالحقن أيضاً. وإذا بتفضّل، بتقدر تاخذ المطعوم بعد الإفطار، فالصيدليات بتفتح بالمسا. وللسؤال الشرعي عن حالتك، دائرة الإفتاء هي المرجع.", en: "In 2021 Jordan's General Iftaa Department ruled that the injected COVID-19 vaccine does not break the Ramadan fast, and the campaign's vaccines are also given by injection. If you prefer, you can have the vaccine after iftar, since pharmacies open in the evening. For the religious question in your own case, the Iftaa Department is the reference." },
    together: { ar: "إعطاء أكثر من مطعوم في زيارة واحدة مدروس ومأمون.", en: "Giving more than one vaccine at a single visit has been studied and is safe." },
    campaign: { ar: "الحملة ماشية على مدار سنة 2027 بأربعة مواسم، بكل موسم مطعومين:", en: "The campaign runs through 2027 in four seasons, with two vaccines in each:" }
  },
  /* Pieces of a sentence, and words on buttons. */
  frag: { open: { ar: "مفتوح", en: "open" }, opens: { ar: "بيفتح يوم", en: "opens on" } },
  label: {
    more: { ar: "كمّل", en: "Tell me more" },
    end: { ar: "جهّز خلاصتي", en: "Prepare my summary" },
    fresh: { ar: "محادثة جديدة", en: "New conversation" },
    plainer: { ar: "بكلمات أبسط", en: "In plainer words" }
  },

  /* Greetings on special days. Dates that follow the moon are expected dates. */
  occasions: [
    { from: "2027-02-08", to: "2027-03-08", say: { ar: "رمضان كريم.", en: "Ramadan Kareem." } },
    { from: "2027-03-09", to: "2027-03-11", say: { ar: "كل عام وأنتم بخير.", en: "Eid Mubarak." } },
    { from: "2027-05-16", to: "2027-05-19", say: { ar: "كل عام وأنتم بخير.", en: "Eid Mubarak." } }
  ],

  /* Words that point to each vaccine, in everyday and formal Arabic and in English. */
  topics: {
    flu: ["انفلونزا", "انفلوانزا", "انفلونزه", "فلونزا", "فلوانزا", "كريب", "رشح", "flu", "influenza"],
    pneumo: ["مكورات", "رئوي", "رئويه", "الرئه", "الرئتين", "ذات الرئه", "التهاب رئوي", "نيموكوكال", "pneumo", "pneumococcal", "pneumococcus", "pneumonia", "pcv", "pcv13"],
    mening: ["سحايا", "سحائي", "سحائيه", "حج", "عمرة", "حاج", "حجاج", "معتمر", "معتمرين", "الحمى الشوكيه", "meningitis", "meningococcal", "acwy", "hajj", "umrah"],
    hepa: ["يرقان", "صفار", "ابو صفار", "hepatitis a", "hep a"],
    hepb: ["hepatitis b", "hep b"],
    measles: ["حصبه", "mmr", "الثلاثي الفيروسي", "نكاف", "ابو كعب", "ابو دغيم", "measles", "mumps", "rubella"],
    varicella: ["جدري", "حماق", "جديري", "عنقز", "chickenpox", "varicella"],
    hpv: ["hpv", "الورم الحليمي", "حليمي", "عنق الرحم", "سرطان الرحم", "cervical", "papilloma"]
  },

  /* Words that point to what is being asked. The first group that matches best wins; on a tie the earlier group wins. */
  intents: [
    ["emergency", ["ضيق نفس", "ضيق تنفس", "ضيق بالتنفس", "صعوبه تنفس", "صعوبه بالتنفس", "صعوبه في التنفس", "مش قادر اتنفس", "اختناق", "تورم الوجه", "تورم بالوجه", "تورم الشفاه", "انتفاخ الوجه", "اغماء", "اغمي", "غاب عن الوعي", "تشنج", "تشنجات", "طوارئ", "اسعاف", "cannot breathe", "can't breathe", "difficulty breathing", "trouble breathing", "swelling of the face", "swollen face", "fainted", "seizure", "emergency"]],
    ["identity", ["مين انت", "من انت", "انت مين", "مين حضرتك", "دكتور حقيقي", "طبيب حقيقي", "صيدلاني حقيقي", "انت حقيقي", "شخص حقيقي", "انت انسان", "روبوت", "ذكاء اصطناعي", "who are you", "are you real", "robot", "a real doctor", "a real person", "are you human", "are you an ai"]],
    ["fasting", ["صيام", "صايم", "صائم", "رمضان", "يفطر", "بفطر", "تفطر", "بتفطر", "الصوم", "fasting", "break the fast", "break my fast", "ramadan"]],
    ["end", ["خلصت", "خلصنا", "خلاصتي", "الخلاصه", "خلاصه", "لخصلي", "لخص لي", "لخص", "لخصها", "تلخص", "تلخصلي", "تلخيص", "ملخص", "الملخص", "summary", "summarise", "summarize", "that is all", "that's all", "i am done", "wrap up"]],
    ["need", ["شو لازم اعمل", "شو اعمل", "شو اسوي", "what should i do", "شو لازم ياخذ", "شو لازم اخذ", "شو لازم تاخذ", "شو لازم ناخذ", "شو بلزمه", "شو بلزمني", "شو بلزمها", "شو بيلزم", "شو يلزم", "اي مطعوم", "اي مطاعيم", "اي لقاح", "اي المطاعيم", "شو المطاعيم", "شو المطعوم المناسب", "بتنصحني", "تنصحني", "شو بتنصح", "بشو بتنصح", "which vaccine", "which vaccines", "what vaccine", "what vaccines", "what should", "do i need", "does he need", "does she need", "do they need", "do you recommend", "would you recommend"]],
    ["together", ["مع بعض", "نفس اليوم", "بنفس اليوم", "نفس الزياره", "بنفس الزياره", "مطعومين", "مطعومان", "اكثر من مطعوم", "same day", "same visit", "both vaccines", "two vaccines", "together"]],
    ["preg", ["حامل", "حمل", "الحمل", "بالحمل", "حوامل", "مرضع", "رضاعه", "pregnant", "pregnancy", "breastfeeding"]],
    ["after", ["بعد المطعوم", "بعد الجرعه", "بعد الابره", "بعد التطعيم", "بعد الطعم", "بعد ما اخذ", "بعد ما اخد", "بعد ما ياخذ", "بعد ما اوخذ", "بعد ما نوخذ", "اخذته وصار", "اتوقع", "كمادات", "مسكن", "خافض", "احمرار", "ورم مكان", "after the dose", "after the vaccine", "after vaccination", "what to expect", "afterwards"]],
    ["safety", ["امن", "مامون", "امان", "خطر", "خطير", "خطوره", "ضرر", "اضرار", "يضر", "بضر", "جانبيه", "اثار", "مضاعفات", "وجع", "بوجع", "يوجع", "بيوجع", "الم", "يمرض", "بمرض", "حراره", "سخونه", "خايف", "خايفه", "بخاف", "بخوف", "مخاطر", "مضاعفاته", "اعراضه", "اضراره", "safe", "safety", "side effect", "side effects", "dangerous", "risk", "risks", "hurt", "harm", "harmful", "worried", "afraid", "scared", "reaction", "fever"]],
    ["where", ["وين", "اين", "فين", "مكان", "مركز", "صيدليه", "بكم", "بكام", "قديش", "قديه", "اديش", "سعر", "سعره", "اسعار", "بكلف", "يكلف", "تكلفه", "كلفه", "حقه", "حقها", "ثمنه", "ثمن", "مجاني", "مجانا", "ببلاش", "بلاش", "تامين", "دينار", "دنانير", "ليره", "ليرات", "مصاري", "بلاقي", "بلاقيه", "الاقيه", "متوفر", "موجود", "ببيعوه", "بنباع", "المركز الصحي", "where", "price", "cost", "how much", "free", "pharmacy", "insurance", "available"]],
    ["dose", ["متي", "امتي", "ايمتي", "ايمتا", "وقت", "موعد", "مواعيد", "جرعه", "جرعات", "جرعتين", "جدول", "كل سنه", "كل عام", "سنويا", "مره", "مرات", "عمر", "شهر", "اشهر", "قبل السفر", "كم ابره", "كم مره", "كل قديش", "كل كم", "بتكرر", "يتكرر", "اعيده", "when", "how many", "dose", "doses", "schedule", "how often", "age"]],
    ["who", ["مين", "لمين", "يحتاج", "يحتاجه", "محتاج", "لازم", "ضروري", "فئات", "فئه", "اولويه", "ياخذ", "ياخذه", "ياخد", "ياخده", "اخذه", "اخده", "اوخذ", "اوخذه", "بوخذ", "يوخذ", "توخذ", "نوخذ", "بلزم", "بيلزم", "بحتاج", "بحتاجه", "اتطعم", "يتطعم", "تتطعم", "نتطعم", "لابني", "لبنتي", "لطفلي", "لامي", "لابوي", "لوالدي", "كبار السن", "who", "need", "needs", "should i", "should my", "eligible", "priority"]],
    ["source", ["مصدر", "مصدرك", "مصادر", "مصادرك", "دليل", "دليلك", "مرجع", "مرجعك", "مراجع", "من وين جبت", "من وين جايب", "من وين عرفت", "من وين المعلومه", "من وين المعلومات", "من وين هالحكي", "من وين هالكلام", "مين قال", "مين حكي", "source", "sources", "evidence", "reference", "references", "proof", "says who", "who says", "how do you know", "where is this from"]],
    ["more", ["كمل", "كملي", "كمللي", "شو كمان", "في كمان", "وكمان", "كمان شي", "زيدني", "زياده", "تفاصيل", "شو بعد", "وبعدين", "احكيلي اكثر", "خبرني اكثر", "اشرحلي اكثر", "فهمني اكثر", "اكثر شوي", "more", "tell me more", "go on", "continue", "anything else", "what else", "details"]],
    ["term", ["شو يعني", "شو معني", "ما معني", "ايش يعني", "يعني ايش", "يعني شو", "شو المقصود", "ما المقصود", "شو قصدك", "معني", "mean", "means", "meaning", "what is meant", "define"]],
    ["what", ["شو", "ما هو", "ماهو", "ما هي", "ايش", "وش", "عرفني", "يعني", "معلومات", "احكيلي", "خبرني", "ينتقل", "اعراض", "what is", "what are", "tell me", "explain", "symptoms"]],
    ["campaign", ["الحمله", "المواسم", "الموسم", "القادم", "الجاي", "campaign", "season", "seasons"]],
    ["thanks", ["شكرا", "يسلمو", "يسلموا", "تسلم", "يعطيك العافيه", "مشكور", "مشكورين", "thanks", "thank you"]],
    ["bye", ["مع السلامه", "باي", "وداعا", "bye", "goodbye"]],
    ["greet", ["مرحبا", "اهلا", "السلام عليكم", "سلام", "هلا", "صباح الخير", "مساء الخير", "مسا الخير", "صباحو", "كيفك", "كيف حالك", "شلونك", "هاي", "hello", "hi", "hey", "good morning", "good evening"]]
  ],

  /* Short words that count only when they stand as they are, because a longer everyday word begins with them. */
  exact: ["الم"],

  /* Signs that the question is about one person's own treatment. Dr Omar then points to the pharmacist or doctor first. */
  personal: ["دواء", "دوائي", "ادويه", "ادويتي", "علاجي", "كورتيزون", "كيماوي", "مميع", "انسولين", "عمليه", "زراعه", "تحاليلي", "حالتي", "وضعي", "عندي حساسيه", "حساسيه بيض", "my medication", "my medicine", "my medicines", "i take", "i am on", "my condition", "i am allergic"],

  /* What a question says about the person it concerns. Dr Omar keeps this for the conversation only, to put what applies first. Nothing is stored. */
  heard: [
    { id: "old", k: ["ختيار", "ختياره", "مسن", "مسنه", "كبير بالعمر", "كبير بالسن", "كبيره بالعمر", "كبيره بالسن", "كبار السن", "جدي", "جدتي", "سيدي", "ستي", "تيتا", "جدو", "elderly", "grandfather", "grandmother", "grandpa", "grandma", "older adult", "pensioner", "retired"] },
    { id: "chronic", k: ["سكري", "السكري", "سكر", "ضغط", "قلب", "ربو", "ازمه", "كلي", "مزمن", "مزمنه", "ثلاسيميا", "سرطان", "ضعف المناعه", "مناعته ضعيفه", "مناعتي ضعيفه", "مناعتها ضعيفه", "مدخن", "بدخن", "diabetes", "diabetic", "asthma", "heart disease", "heart condition", "kidney", "chronic", "cancer", "immunocompromised", "smoker", "copd"] },
    { id: "preg", k: ["حامل", "حوامل", "حملي", "pregnant", "pregnancy"] },
    { id: "parent", k: ["طفل", "طفلي", "طفله", "طفلتي", "ابني", "بنتي", "ولدي", "اولادي", "رضيع", "رضيعه", "مولود", "مولوده", "بيبي", "baby", "infant", "child", "children", "son", "daughter", "toddler", "newborn", "kid", "kids"] },
    { id: "travel", k: ["مسافر", "مسافره", "مسافرين", "سفر", "اسافر", "نسافر", "عمرة", "حج", "travel", "travelling", "traveling", "trip", "hajj", "umrah"] }
  ],

  /* A person named in the question. What was said about someone else earlier no longer applies. */
  people: ["ابوي", "ابي", "والدي", "بابا", "امي", "والدتي", "ماما", "اخوي", "اختي", "مرتي", "زوجتي", "زوجي", "جوزي", "عمي", "خالي", "خالتي", "عمتي", "جاري", "جارتي", "صاحبي", "صاحبتي", "ابني", "بنتي", "ولدي", "جدي", "جدتي", "سيدي", "ستي", "حماي", "حماتي", "father", "mother", "dad", "mum", "mom", "wife", "husband", "brother", "sister", "son", "daughter", "grandfather", "grandmother", "friend", "neighbour", "neighbor"],

  /* Signs that the visitor is repeating something heard from others. */
  hearsay: ["سمعت", "سمعنا", "بحكوا", "بيحكوا", "بحكو", "بقولوا", "بيقولوا", "بقولو", "قالولي", "قالتلي", "قالوا", "صحيح انه", "هل صحيح", "مزبوط انه", "اشاعه", "اشاعات", "خرافه", "خرافات", "i heard", "i read", "they say", "people say", "someone said", "is it true", "rumour", "rumor", "rumours", "rumors", "myth", "myths"],

  /* "And the other one?" switches to the season's second vaccine. */
  other: ["المطعوم الثاني", "المطعوم التاني", "اللقاح الثاني", "اللقاح التاني", "والثاني", "والتاني", "the other vaccine", "the other one", "about the other"],

  /* Everyday words that carry no topic of their own. They help Dr Omar notice when a question is about something else entirely. */
  filler: ("يا دكتور دكتوره د عمر استاذ حضرتك لو سمحت سمحتي الله يخليك يعطيك يسعدك يرضى عليك العافيه طيب ماشي اوكي تمام يعني كمان برضه برضو هيك هيكي ليش كيف شلون بدي بدنا بده بدها بقدر بتقدر بيقدر نقدر بنفع ينفع ممكن يمكن لازم ضروري " +
    "اسال اسالك سؤال سؤالي اسئله عندي عنده عندها عندنا عندهم انا هو هي احنا انت انتي انتو هم هاد هاي هذا هذه هدول اللي الي لما اذا لو بس او ولا و في فيه فيها مش مو ما لا اه ايوه نعم صح مزبوط هلا هسا هلق اليوم بكره امبارح السنه الجاي الجايه كل شي اشي حد واحد وحده كثير كتير شوي اكثر اقل منيح منيحه كويس زي مثل عن على ع من الى ل مع بعد قبل عشان علشان لانه بخصوص عن " +
    "اخذ اخد ياخذ ياخد تاخذ تاخد ناخذ اخذت اخدت اخذنا اوخذ بوخذ يوخذ توخذ نوخذ وخذت طعم طعوم ابره حقنه بدي بدك بدو اعرف افهم اسمع اعطي يعطي يعطوه اعمل اروح روح نروح احكي حكى حكيت قال قلت قلي قولي خبرني فهمني اشرح اشرحلي بعرف بتعرف عارف عارفه شفت قريت صار صارت كان كانت يكون بكون رح راح حاب حابه حابب " +
    "ابوي ابي والدي امي والدتي اخوي اختي مرتي زوجتي زوجي جوزي عمي خالي خالتي عمتي جاري جارتي صاحبي صاحبتي اهلي عيلتي بيتي البيت الدار نفسي حالي عمره عمرها عمري سنه سنين سنوات شهر شهرين اشهر شهور اسبوع اسبوعين يوم يومين " +
    "ok okay please doctor dr omar sir hi hey so and but what about can could would should shall may might do does did is are was were be been am i my me mine we our us you your he she his her it its they them their the a an of for to in on at by or if then than that this these those there here how why when where who whom which get gets got take takes took taken give gives given have has had need needs want wants know tell ask say said heard think really very much many more less some any no not yes now today tomorrow yesterday year years old month months week weeks day days also too just only still again one two other another first second time times thing something someone people person man woman father mother dad mum mom wife husband brother sister family friend neighbour neighbor home house myself").split(" "),

  /* Phrases that point straight to one rumour. v and i: the i-th rumour of that vaccine in data-myths.js, counting from 0. */
  rumours: [
    { v: "flu", i: 0, k: ["يسبب الانفلونزا", "بسبب الانفلونزا", "بسبب انفلونزا", "بيسبب الانفلونزا", "بيسبب انفلونزا", "سبب لي انفلونزا", "بجيب الانفلونزا", "بجيب انفلونزا", "بيجيب الانفلونزا", "بيجيب انفلونزا", "جابلي انفلونزا", "مرضني", "بمرض الواحد", "مرضت بعد", "مرضت من", "ومرضت", "gave me flu", "gives you flu", "give you flu", "give me flu", "causes flu", "cause flu", "got sick after", "made me sick"] },
    { v: "flu", i: 1, k: ["بصحه جيده", "صحتي منيحه", "ما بمرض", "لا امرض", "i am healthy", "never get sick"] },
    { v: "flu", i: 2, k: ["السنه الماضيه", "العام الماضي", "اخذته قبل", "last year"] },
    { v: "pneumo", i: 0, k: ["ترهق", "يرهق", "كثيره علي", "كثير عليه", "overload", "too many vaccines"] },
    { v: "pneumo", i: 2, k: ["مضادات", "المضاد الحيوي", "antibiotic", "antibiotics"] },
    { v: "pneumo", i: 3, k: ["للاطفال فقط", "بس للاطفال", "only for children"] },
    { v: "mening", i: 1, k: ["في المطار", "بالمطار", "ليله السفر", "at the airport", "night before"] },
    { v: "hepa", i: 3, k: ["للمسافرين فقط", "بس للمسافرين", "only for travellers"] },
    { v: "varicella", i: 3, k: ["الحزام الناري", "حزام ناري", "shingles"] },
    { v: "measles", i: 0, k: ["توحد", "autism"] },
    { v: "hpv", i: 1, k: ["عقم", "infertility", "infertile"] },
    { v: "all", i: 0, k: ["المناعه الطبيعيه", "مناعه طبيعيه", "natural immunity"] },
    { v: "all", i: 1, k: ["شركات الادويه", "pharma", "drug companies"] },
    { v: "all", i: 3, k: ["اختفت", "disappeared"] }
  ],

  /* Who is asking. The visitor may tick these; Dr Omar then puts what applies to them first. Nothing is stored beyond the device. */
  me: [
    { id: "preg", label: { ar: "حامل", en: "Pregnant" }, re: "حمل|حامل|حوامل|pregnan" },
    { id: "old", label: { ar: "فوق الخمسين", en: "Over fifty" }, re: "كبار السن|50|65|older adults|age 50" },
    { id: "chronic", label: { ar: "عندي مرض مزمن", en: "A chronic condition" }, re: "مزمن|سكري|chronic|diabet" },
    { id: "parent", label: { ar: "عندي طفل صغير", en: "A young child at home" }, re: "طفل|أطفال|الرضّع|رضيع|الفتيات|اليافع|child|infant|girls|adolescen" },
    { id: "travel", label: { ar: "مسافر قريباً", en: "Travelling soon" }, re: "مساف|الحج|العمرة|travel|Hajj|Umrah" }
  ],

  /* Starter questions shown as buttons. {v} is replaced by each open vaccine of the season. */
  starters: [
    { ar: "مين لازم ياخذ {v}؟", en: "Who needs the {v}?" },
    { ar: "متى وكم جرعة؟", en: "When, and how many doses?" },
    { ar: "وين بلاقيه وبكم؟", en: "Where do I find it, and what does it cost?" },
    { ar: "هل هو آمن؟", en: "Is it safe?" },
    { ar: "شو أتوقع بعد الجرعة؟", en: "What should I expect after the dose?" }
  ],

  /* Words from the leaflets, said simply. A word is explained under an answer the first time it comes up, and whenever someone asks what it means.
     w: the forms listened for. re: how the word looks in the leaflets. v: only with these vaccines. not: never under these. s: where the explanation comes from.
     by: "sarah" for words about the vaccine as a medicine. The rest are Dr Omar's.
     New words go at the end of the list, because a shared summary remembers a word by its place. */
  glossary: [
    { k: "inactivated", by: "sarah", w: ["معطل", "معطله", "المعطل", "المعطله", "inactivated", "killed vaccine"], re: "معطل|inactivated", s: ["cdc-glossary"],
      d: { ar: "معطَّل: الجرثومة في المطعوم مقتولة أو مأخوذ منها جزء فقط، فلا تستطيع أن تسبب المرض.", en: "Inactivated: the germ in the vaccine has been killed, or only a part of it is used, so it cannot cause the disease." } },
    { k: "live", by: "sarah", w: ["حي مضعف", "مضعف", "المضعف", "مطعوم حي", "لقاح حي", "live vaccine", "live attenuated", "attenuated"], re: "حي مضعف|live attenuated", s: ["cdc-glossary"],
      d: { ar: "حيّ مضعَّف: في المطعوم فيروس حيّ أُضعف، فيبني الجسم مناعته دون أن يصاب بمرض شديد.", en: "Live attenuated: the vaccine holds a living virus that has been weakened, so the body builds immunity without a severe illness." } },
    { k: "conjugate", by: "sarah", w: ["مقترن", "المقترن", "مقترنه", "conjugate"], re: "مقترن|conjugate", s: ["cdc-glossary"],
      d: { ar: "مقترن: مطعوم يُربط فيه جزء من سطح البكتيريا ببروتين، فتصير حمايته أقوى.", en: "Conjugate: a vaccine in which a part of the bacterium's surface is joined to a protein, which makes it work better." } },
    { k: "booster", by: "sarah", w: ["منشطه", "منشط", "جرعه منشطه", "تنشيطيه", "داعمه", "تذكيريه", "booster", "boosters"], re: "منشط|booster", s: ["cdc-glossary"],
      d: { ar: "جرعة منشّطة: جرعة إضافية تُعطى بعد مدة لتقوية المناعة التي بناها الجسم.", en: "Booster: an extra dose given later to strengthen the immunity the body has already built." } },
    { k: "antibody", by: "sarah", w: ["اجسام مضاده", "الاجسام المضاده", "antibody", "antibodies"], re: "[أا]جسام المضادة|antibod", s: ["cdc-glossary"],
      d: { ar: "الأجسام المضادة: بروتينات في الدم يصنعها الجسم حين يدخله جسم غريب، مثل فيروس أو بكتيريا.", en: "Antibodies: proteins in the blood that the body makes when something foreign enters it, such as a virus or a bacterium." } },
    { k: "outbreak", w: ["فاشيه", "فاشيات", "الفاشيات", "outbreak", "outbreaks"], re: "فاشي|outbreak", s: ["cdc-glossary"],
      d: { ar: "الفاشية: ظهور إصابات بمرض في منطقة أكثر من العدد المتوقع.", en: "Outbreak: more cases of a disease in an area than would normally be expected." } },
    { k: "immuno", w: ["ضعف المناعه", "نقص المناعه", "ضعيف المناعه", "مناعه ضعيفه", "weakened immunity", "weak immunity", "immunocompromised", "immunosuppression"], re: "ضعف المناعة|نقص المناعة|نقص مناعي|weakened immunity|immune deficienc", s: ["cdc-glossary"],
      d: { ar: "ضعف المناعة: حالة لا يقدر فيها جهاز المناعة على حماية الجسم من الأمراض كما يجب.", en: "Weakened immunity: a state in which the immune system cannot protect the body from disease as it should." } },
    { k: "anaph", by: "sarah", w: ["حساسيه شديده", "الحساسيه الشديده", "تحسس شديد", "صدمه تحسسيه", "anaphylaxis", "severe allergic reaction", "severe allergy"], re: "حساسية شديدة|severe allergic", s: ["cdc-glossary"],
      d: { ar: "حساسية شديدة: ردّ فعل تحسسي فوري وقوي لمادة مثل طعام أو دواء، وقد يهدد الحياة. يحتاج إسعافاً فورياً.", en: "Severe allergic reaction: an immediate and strong allergic reaction to a substance such as a food or a medicine. It can threaten life and needs emergency care at once." } },
    { k: "chronic", w: ["مرض مزمن", "امراض مزمنه", "الامراض المزمنه", "مزمن", "مزمنه", "chronic condition", "chronic disease", "chronic"], re: "مزمن|chronic", s: ["cdc-glossary"],
      d: { ar: "مرض مزمن: حالة صحية تستمر مدة طويلة، مثل الربو أو السرطان.", en: "Chronic condition: a health state that lasts a long time, such as asthma or cancer." } },
    { k: "meninges", not: ["mening"], w: ["التهاب السحايا", "meningitis"], re: "التهاب السحايا|meningitis", s: ["cdc-glossary", "who-mening-fs"],
      d: { ar: "التهاب السحايا: التهاب الغشاء الذي يغطي الدماغ والنخاع الشوكي. مرض خطير قد يسبب الوفاة.", en: "Meningitis: inflammation of the membrane that covers the brain and spinal cord. It is serious and can be fatal." } },
    { k: "shingles", w: ["الحزام الناري", "حزام ناري", "shingles", "zoster"], re: "الحزام الناري|shingles", s: ["cdc-glossary"],
      d: { ar: "الحزام الناري: طفح جلدي مؤلم يظهر حين ينشط فيروس جدري الماء من جديد في الجسم.", en: "Shingles: a painful skin rash that appears when the chickenpox virus becomes active again in the body." } },
    { k: "rubella", w: ["الحصبه الالمانيه", "حصبه المانيه", "german measles"], re: "الحصبة ال[أا]لمانية|rubella", s: ["cdc-glossary"],
      d: { ar: "الحصبة الألمانية: عدوى فيروسية خطرها الأكبر على الجنين إذا أصابت الأم في أول الحمل.", en: "Rubella: a viral infection that does most harm to the unborn baby when the mother catches it early in pregnancy." } },
    { k: "valent", by: "sarah", v: ["flu"], w: ["الثلاثي", "الرباعي", "ثلاثي", "رباعي", "trivalent", "quadrivalent"], re: "الثلاثي|الرباعي|trivalent|quadrivalent", s: ["who-flu-pp"],
      d: { ar: "الثلاثي والرباعي: مطعوم الإنفلونزا الثلاثي يحمي من ثلاث سلالات من الفيروس، والرباعي من أربع.", en: "Trivalent and quadrivalent: the trivalent flu vaccine protects against three strains of the virus, the quadrivalent against four." } },
    { k: "acwy", by: "sarah", v: ["mening"], w: ["الرباعي", "رباعي", "acwy"], re: "الرباعي|ACWY", s: ["who-mening-fs", "ksa-1447"],
      d: { ar: "الرباعي (ACWY): مطعوم يحمي من أربع مجموعات من بكتيريا السحايا: A وC وW وY.", en: "ACWY: a vaccine that protects against four groups of the meningococcal bacterium: A, C, W and Y." } },
    { k: "mmr", by: "sarah", v: ["measles"], w: ["المطعوم الثلاثي"], re: "MMR", s: ["cdc-measles", "jo-sched"],
      d: { ar: "MMR: مطعوم واحد يحمي من ثلاثة أمراض: الحصبة والنكاف والحصبة الألمانية.", en: "MMR: one vaccine that protects against three diseases: measles, mumps and rubella." } },
    { k: "pcv", by: "sarah", v: ["pneumo"], w: ["بي سي في"], re: "PCV13", s: ["moh-pcv-25", "jhu-pcv"],
      d: { ar: "PCV13: مطعوم المكورات الرئوية المقترن الذي يحمي من 13 نوعاً من هذه البكتيريا.", en: "PCV13: the pneumococcal conjugate vaccine that protects against 13 types of the bacterium." } },
    { k: "national", w: ["البرنامج الوطني", "برنامج وطني", "البرنامج الوطني للتطعيم", "national programme", "national program", "national immunisation programme"], re: "البرنامج الوطني|national (immunisation )?programme", s: ["unicef-jo-nip", "jo-sched"],
      d: { ar: "البرنامج الوطني للتطعيم: جدول المطاعيم التي تعطيها وزارة الصحة للأطفال مجاناً في المراكز الصحية.", en: "National immunisation programme: the schedule of vaccines that the Ministry of Health gives children free of charge at health centres." } }
  ]
};
