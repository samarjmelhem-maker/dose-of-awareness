/* A Dose of Awareness: Dr Omar's words. How he greets, the words he listens for, and the few answers that are not taken from the leaflets.
   His medical answers are read straight from data-vaccines.js and data-myths.js, so a correction made there reaches him too.
   Arabic lines marked "say" are spoken in everyday Jordanian Arabic. Facts stay in the reviewed wording. */
window.DW = window.DW || {};

DW.omar = {
  /* What he says around the facts. {v} vaccine, {a} and {b} the season's two vaccines, {s} season name, {d} a date. */
  say: {
    hello: { ar: "أهلاً وسهلاً، أنا الدكتور عمر، الصيدلاني الافتراضي لحملة «جرعة وعي». اسألني عن مطعومَي هالموسم: {a} و{b}. احكي معي بصوتك أو اكتب سؤالك.", en: "Hello, I am Dr Omar, the virtual pharmacist of A Dose of Awareness. Ask me about this season's two vaccines: the {a} and the {b}. Speak to me or type your question." },
    helloShort: { ar: "أهلاً، أنا د. عمر. اسألني عن {a} و{b}.", en: "Hello, I am Dr Omar. Ask me about the {a} and the {b}." },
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
    more: { ar: "التفاصيل كلها في النشرة.", en: "The full detail is in the leaflet." },
    mine: { ar: "حسب اللي حكيته:", en: "From what you told me:" },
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
    campaign: { ar: "الحملة ماشية على مدار سنة 2027 بأربعة مواسم، بكل موسم مطعومين:", en: "The campaign runs through 2027 in four seasons, with two vaccines in each:" },
    open: { ar: "مفتوح", en: "open" },
    opens: { ar: "بيفتح يوم", en: "opens on" }
  },

  /* Greetings on special days. Dates that follow the moon are expected dates. */
  occasions: [
    { from: "2027-02-08", to: "2027-03-08", say: { ar: "رمضان كريم.", en: "Ramadan Kareem." } },
    { from: "2027-03-09", to: "2027-03-11", say: { ar: "كل عام وأنتم بخير.", en: "Eid Mubarak." } },
    { from: "2027-05-16", to: "2027-05-19", say: { ar: "كل عام وأنتم بخير.", en: "Eid Mubarak." } }
  ],

  /* Words that point to each vaccine, in everyday and formal Arabic and in English. */
  topics: {
    flu: ["انفلونزا", "فلونزا", "كريب", "رشح", "flu", "influenza"],
    pneumo: ["مكورات", "رئوي", "رئويه", "الرئه", "ذات الرئه", "pneumo", "pneumococcal", "pneumonia", "pcv"],
    mening: ["سحايا", "حج", "عمرة", "حاج", "حجاج", "معتمر", "معتمرين", "الحمى الشوكيه", "meningitis", "meningococcal", "hajj", "umrah"],
    hepa: ["يرقان", "صفار", "ابو صفار", "hepatitis a", "hep a"],
    hepb: ["hepatitis b", "hep b"],
    measles: ["حصبه", "mmr", "الثلاثي الفيروسي", "نكاف", "measles", "rubella"],
    varicella: ["جدري", "حماق", "جديري", "عنقز", "chickenpox", "varicella"],
    hpv: ["hpv", "الورم الحليمي", "حليمي", "عنق الرحم", "cervical", "papilloma"]
  },

  /* Words that point to what is being asked. The first group that matches best wins; on a tie the earlier group wins. */
  intents: [
    ["emergency", ["ضيق نفس", "ضيق تنفس", "ضيق بالتنفس", "صعوبه تنفس", "صعوبه بالتنفس", "صعوبه في التنفس", "مش قادر اتنفس", "اختناق", "تورم الوجه", "تورم بالوجه", "تورم الشفاه", "انتفاخ الوجه", "اغماء", "اغمي", "غاب عن الوعي", "تشنج", "تشنجات", "طوارئ", "اسعاف", "cannot breathe", "can't breathe", "difficulty breathing", "trouble breathing", "swelling of the face", "swollen face", "fainted", "seizure", "emergency"]],
    ["identity", ["مين انت", "من انت", "انت مين", "مين حضرتك", "دكتور حقيقي", "طبيب حقيقي", "صيدلاني حقيقي", "انت حقيقي", "شخص حقيقي", "انت انسان", "روبوت", "ذكاء اصطناعي", "who are you", "are you real", "robot", "a real doctor", "a real person", "are you human", "are you an ai"]],
    ["fasting", ["صيام", "صايم", "صائم", "رمضان", "يفطر", "بفطر", "تفطر", "بتفطر", "الصوم", "fasting", "break the fast", "break my fast", "ramadan"]],
    ["need", ["شو لازم اعمل", "شو اعمل", "شو اسوي", "what should i do", "شو لازم ياخذ", "شو لازم اخذ", "شو لازم تاخذ", "شو لازم ناخذ", "شو بلزمه", "شو بلزمني", "شو بلزمها", "شو بيلزم", "شو يلزم", "اي مطعوم", "اي مطاعيم", "اي لقاح", "اي المطاعيم", "شو المطاعيم", "شو المطعوم المناسب", "بتنصحني", "تنصحني", "شو بتنصح", "بشو بتنصح", "which vaccine", "which vaccines", "what vaccine", "what vaccines", "what should", "do i need", "does he need", "does she need", "do they need", "do you recommend", "would you recommend"]],
    ["together", ["مع بعض", "نفس اليوم", "بنفس اليوم", "نفس الزياره", "بنفس الزياره", "مطعومين", "مطعومان", "اكثر من مطعوم", "same day", "same visit", "both vaccines", "two vaccines", "together"]],
    ["preg", ["حامل", "حمل", "الحمل", "بالحمل", "حوامل", "مرضع", "رضاعه", "pregnant", "pregnancy", "breastfeeding"]],
    ["after", ["بعد المطعوم", "بعد الجرعه", "بعد الابره", "بعد التطعيم", "بعد ما اخذ", "بعد ما اخد", "بعد ما ياخذ", "اتوقع", "كمادات", "مسكن", "خافض", "after the dose", "after the vaccine", "after vaccination", "what to expect", "afterwards"]],
    ["safety", ["امن", "مامون", "امان", "خطر", "خطير", "خطوره", "ضرر", "اضرار", "يضر", "بضر", "جانبيه", "اثار", "مضاعفات", "وجع", "بوجع", "يوجع", "بيوجع", "الم", "يمرض", "بمرض", "حراره", "سخونه", "safe", "safety", "side effect", "side effects", "dangerous", "risk", "hurt", "fever"]],
    ["where", ["وين", "اين", "فين", "مكان", "مركز", "صيدليه", "بكم", "بكام", "قديش", "قديه", "اديش", "سعر", "سعره", "اسعار", "بكلف", "يكلف", "تكلفه", "كلفه", "حقه", "مجاني", "مجانا", "ببلاش", "بلاش", "تامين", "دينار", "دنانير", "where", "price", "cost", "how much", "free", "pharmacy", "insurance"]],
    ["dose", ["متي", "امتي", "ايمتي", "ايمتا", "وقت", "موعد", "مواعيد", "جرعه", "جرعات", "جرعتين", "جدول", "كل سنه", "كل عام", "سنويا", "مره", "مرات", "عمر", "شهر", "اشهر", "قبل السفر", "when", "how many", "dose", "doses", "schedule", "how often", "age"]],
    ["who", ["مين", "لمين", "يحتاج", "يحتاجه", "محتاج", "لازم", "ضروري", "فئات", "فئه", "اولويه", "ياخذ", "ياخذه", "ياخد", "ياخده", "اخذه", "اخده", "لابني", "لبنتي", "لطفلي", "لامي", "لابوي", "لوالدي", "كبار السن", "who", "need", "needs", "should i", "should my", "eligible", "priority"]],
    ["what", ["شو", "ما هو", "ماهو", "ما هي", "ايش", "وش", "عرفني", "يعني", "معلومات", "احكيلي", "خبرني", "ينتقل", "اعراض", "what is", "tell me", "explain", "symptoms"]],
    ["campaign", ["الحمله", "المواسم", "الموسم", "القادم", "الجاي", "campaign", "season", "seasons"]],
    ["thanks", ["شكرا", "يسلمو", "يعطيك العافيه", "مشكور", "thanks", "thank you"]],
    ["bye", ["مع السلامه", "باي", "وداعا", "bye", "goodbye"]],
    ["greet", ["مرحبا", "اهلا", "السلام عليكم", "سلام", "هلا", "صباح الخير", "مساء الخير", "هاي", "hello", "hi", "hey", "good morning", "good evening"]]
  ],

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

  /* Signs that the visitor is repeating something heard from others. */
  hearsay: ["سمعت", "سمعنا", "بحكوا", "بيحكوا", "بحكو", "بقولوا", "بيقولوا", "بقولو", "قالولي", "قالتلي", "قالوا", "صحيح انه", "هل صحيح", "مزبوط انه", "اشاعه", "اشاعات", "خرافه", "خرافات", "i heard", "i read", "they say", "people say", "someone said", "is it true", "rumour", "rumor", "rumours", "rumors", "myth", "myths"],

  /* "And the other one?" switches to the season's second vaccine. */
  other: ["المطعوم الثاني", "المطعوم التاني", "اللقاح الثاني", "اللقاح التاني", "والثاني", "والتاني", "the other vaccine", "the other one", "about the other"],

  /* Everyday words that carry no topic of their own. They help Dr Omar notice when a question is about something else entirely. */
  filler: ("يا دكتور دكتوره د عمر استاذ حضرتك لو سمحت سمحتي الله يخليك يعطيك يسعدك يرضى عليك العافيه طيب ماشي اوكي تمام يعني كمان برضه برضو هيك هيكي ليش كيف شلون بدي بدنا بده بدها بقدر بتقدر بيقدر نقدر بنفع ينفع ممكن يمكن لازم ضروري " +
    "اسال اسالك سؤال سؤالي اسئله عندي عنده عندها عندنا عندهم انا هو هي احنا انت انتي انتو هم هاد هاي هذا هذه هدول اللي الي لما اذا لو بس او ولا و في فيه فيها مش مو ما لا اه ايوه نعم صح مزبوط هلا هسا هلق اليوم بكره امبارح السنه الجاي الجايه كل شي اشي حد واحد وحده كثير كتير شوي اكثر اقل منيح منيحه كويس زي مثل عن على ع من الى ل مع بعد قبل عشان علشان لانه بخصوص عن " +
    "اخذ اخد ياخذ ياخد تاخذ تاخد ناخذ اخذت اخدت اخذنا اعطي يعطي يعطوه اعمل اروح روح نروح احكي حكى حكيت قال قلت قلي قولي خبرني فهمني اشرح اشرحلي بعرف بتعرف عارف عارفه شفت قريت صار صارت كان كانت يكون بكون رح راح حاب حابه حابب " +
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
  ]
};
