/* A Dose of Awareness: campaign plan data. The four seasons of the year, the reels plan, teams, workshop, tools and game content. Edit the text here; ids stay as they are. */
window.DW = window.DW || {};

/* Sources on health communication and other non-medical references, used by the workshop, Dr Omar and the About page */
DW.csources = {
  "melhem-26": { t: "Melhem SJ, Almomani H, Mousa R, Alefan Q, Al Mazrouei N, Mohammad BA, Amrani I, Darwish R, Tubeileh R, AlRashadan Y, Bulatova N, Alabbadi I. Behind the counter, behind the discourse: the paradox of pharmacist influence in Arabic women's health online. Explor Res Clin Soc Pharm 2026;21:100697.", u: "https://pubmed.ncbi.nlm.nih.gov/41509009/" },
  "dh-20": { t: "Lewandowsky S, Cook J, Ecker UKH, et al. The Debunking Handbook 2020.", u: "https://doi.org/10.17910/b7.1182" },
  "unicef-vmm-20": { t: "UNICEF, First Draft, Yale Institute for Global Health, PGP. Vaccine Misinformation Management Field Guide. 2020.", u: "https://vaccinemisinformation.guide" },
  "who-vvd-17": { t: "WHO Regional Office for Europe. How to respond to vocal vaccine deniers in public: best practice guidance. 2017.", u: "" },
  "who-scf-17": { t: "WHO. Strategic Communications Framework for effective communications. 2017.", u: "https://www.who.int/about/communications" },
  "roozenbeek-22": { t: "Roozenbeek J, van der Linden S, Goldberg B, Rathje S, Lewandowsky S. Psychological inoculation improves resilience against misinformation on social media. Sci Adv 2022;8(34):eabo6254.", u: "https://doi.org/10.1126/sciadv.abo6254" },
  "zhu-23": { t: "Zhu Z, Liu S, Zhang R. Examining the persuasive effects of health communication in short videos: systematic review. J Med Internet Res 2023;25:e48508.", u: "https://doi.org/10.2196/48508" },
  "jmirinf-26": { t: "The impact of social media videos on quantitative health outcomes: systematic review. JMIR Infodemiology 2026;6:e77578.", u: "https://doi.org/10.2196/77578" },
  "cdc-cci": { t: "CDC. Clear Communication Index: user guide.", u: "https://www.cdc.gov/ccindex/" },
  "iftaa-21": { n: { ar: "دائرة الإفتاء العام، كما نقلت جوردان تايمز 2021", en: "General Iftaa Department, reported by The Jordan Times 2021" }, t: "The Jordan Times. COVID vaccine does not break Ramadan fasting: Iftaa Department. 2021.", u: "https://jordantimes.com/news/local/covid-vaccine-does-not-break-ramadan-fasting-%E2%80%94-iftaa-department" }
};

/* ============================ THE CAMPAIGN YEAR ============================
   Dates and the two vaccines of each season are set in config.js (quarters).
   hooks: dates worth planning around. approx marks dates that depend on the sighting of the moon.
   recap: earlier campaigns to bring back on a matching day, since every opened campaign stays open. */
DW.seasons = {
  q1: {
    name: { ar: "شتاء آمن", en: "A safe winter" },
    line: { ar: "الإنفلونزا والمكورات الرئوية: مطعومان يمكن أخذهما في زيارة واحدة.", en: "Influenza and pneumococcal disease: two vaccines that can be given at one visit." },
    who: { ar: "كبار السن، أصحاب الأمراض المزمنة، الحوامل، أهل الرضّع", en: "Older adults, people with chronic conditions, pregnant women, parents of infants" },
    hooks: [
      { d: "2026-12-27", t: { ar: "انطلاق الحملة", en: "Campaign launch" } },
      { d: "2027-02-08", approx: true, t: { ar: "بداية رمضان: المطعوم ممكن بعد الإفطار", en: "Start of Ramadan: the vaccine can be given after iftar" } },
      { d: "2027-03-09", approx: true, t: { ar: "عيد الفطر", en: "Eid al-Fitr" } }
    ],
    pledges: [
      { ar: "سأسأل الصيدلاني عن مطعوم الإنفلونزا هذا الأسبوع", en: "I will ask my pharmacist about the flu vaccine this week" },
      { ar: "سأسأل عن مطعوم المكورات الرئوية لوالديّ أو لطفلي", en: "I will ask about the pneumococcal vaccine for my parents or my child" },
      { ar: "سأتحقق من أي منشور عن المطاعيم قبل إعادة إرساله", en: "I will check any post about vaccines before forwarding it" }
    ]
  },
  q2: {
    name: { ar: "سفر آمن وصيف آمن", en: "Safe travel, safe summer" },
    line: { ar: "مطعوم السحايا قبل الحج والعمرة، ومطعوم التهاب الكبد (أ) قبل موسم السفر والصيف.", en: "The meningococcal vaccine before Hajj and Umrah, and the hepatitis A vaccine before the travel and summer season." },
    who: { ar: "الحجاج والمعتمرون، المسافرون، أهل الأطفال في عمر سنة وسنة ونصف", en: "Hajj and Umrah pilgrims, travellers, parents of children aged twelve and eighteen months" },
    hooks: [
      { d: "2027-04-24", t: { ar: "أسبوع التحصين العالمي، من 24 إلى 30 نيسان", en: "World Immunization Week, 24 to 30 April" } },
      { d: "2027-05-14", approx: true, t: { ar: "موسم الحج، والمطعوم قبل الوصول بعشرة أيام على الأقل", en: "The Hajj season, with the vaccine due at least ten days before arrival" } },
      { d: "2027-06-15", approx: true, t: { ar: "بداية موسم السفر الصيفي", en: "Start of the summer travel season" } }
    ],
    pledges: [
      { ar: "سأحسب آخر موعد لمطعوم السحايا قبل سفري", en: "I will work out my meningococcal vaccine deadline before I travel" },
      { ar: "سأتأكد من جرعتي التهاب الكبد (أ) في بطاقة طفلي", en: "I will check the two hepatitis A doses on my child's card" },
      { ar: "سأتحقق من أي منشور عن المطاعيم قبل إعادة إرساله", en: "I will check any post about vaccines before forwarding it" }
    ]
  },
  q3: {
    name: { ar: "من عامه الأول إلى المدرسة", en: "From the first birthday to school" },
    line: { ar: "مطعوم الحصبة (MMR) ومطعوم جدري الماء: زيارة عمر السنة، وبطاقة مكتملة قبل المدرسة.", en: "The measles (MMR) vaccine and the chickenpox vaccine: the twelve-month visit, and a complete card before school." },
    who: { ar: "أهل الرضّع والأطفال، طلبة المدارس والجامعات", en: "Parents of infants and children, school and university students" },
    hooks: [
      { d: "2027-07-28", recap: "hepa", t: { ar: "اليوم العالمي لالتهاب الكبد: تذكير بمطعوم التهاب الكبد (أ)", en: "World Hepatitis Day: a reminder of the hepatitis A vaccine" } },
      { d: "2027-08-22", approx: true, t: { ar: "العودة إلى المدارس: افتح بطاقة المطاعيم", en: "Back to school: open the vaccination card" } }
    ],
    pledges: [
      { ar: "سأفتح بطاقة مطاعيم طفلي قبل بدء المدرسة", en: "I will open my child's vaccination card before school starts" },
      { ar: "سأسأل عن مطعوم جدري الماء في المركز الصحي", en: "I will ask about the chickenpox vaccine at the health centre" },
      { ar: "سأتحقق من أي منشور عن المطاعيم قبل إعادة إرساله", en: "I will check any post about vaccines before forwarding it" }
    ]
  },
  q4: {
    name: { ar: "مطعومان يقيان من السرطان", en: "Two vaccines that prevent cancer" },
    line: { ar: "مطعوم HPV يقي من سرطان عنق الرحم، ومطعوم التهاب الكبد (ب) يقي من عدوى تنتهي بسرطان الكبد.", en: "The HPV vaccine prevents cervical cancer, and the hepatitis B vaccine prevents an infection that can end in liver cancer." },
    who: { ar: "الفتيات من 9 إلى 14 عاماً وأهلهن، النساء، البالغون من مواليد ما قبل 1995", en: "Girls aged 9 to 14 and their parents, women, adults born before 1995" },
    hooks: [
      { d: "2027-10-05", recap: "mening", t: { ar: "اليوم العالمي لالتهاب السحايا: تذكير قبل موسم العمرة", en: "World Meningitis Day: a reminder before the Umrah season" } },
      { d: "2027-10-15", approx: true, recap: "flu", t: { ar: "موعد مطعوم الإنفلونزا للموسم الجديد: تشرين الأول وتشرين الثاني", en: "Time for the new season's flu vaccine: October and November" } },
      { d: "2027-11-12", recap: "pneumo", t: { ar: "اليوم العالمي للالتهاب الرئوي", en: "World Pneumonia Day" } },
      { d: "2027-11-17", t: { ar: "يوم العمل للقضاء على سرطان عنق الرحم", en: "Cervical Cancer Elimination Day of Action" } }
    ],
    pledges: [
      { ar: "سأسأل الطبيبة عن مطعوم HPV لابنتي", en: "I will ask the doctor about the HPV vaccine for my daughter" },
      { ar: "سأسأل عن فحص التهاب الكبد (ب) ومطعومه", en: "I will ask about a hepatitis B test and the vaccine" },
      { ar: "سأتحقق من أي منشور عن المطاعيم قبل إعادة إرساله", en: "I will check any post about vaccines before forwarding it" }
    ]
  }
};

/* ============================ THE REELS PLAN ============================ */
DW.reelRules = { teamsPerSeason: 10, teamMin: 3, teamMax: 4, maxSeconds: 60, madePerMonth: 10, publishMin: 4, publishMax: 6 };
DW.teamCount = DW.reelRules.teamsPerSeason;
DW.teamCode = function (n) { return "T" + (n < 10 ? "0" : "") + n; };
/* In month m (0, 1, 2) of a season, team n (1 to 10) makes the brief at this position. Every team meets three different angles. */
DW.teamBrief = function (n, m) { return ((n - 1) + m * 3) % 10; };
DW.platforms = [["instagram", "Instagram Reels"], ["tiktok", "TikTok"], ["youtube", "YouTube Shorts"], ["facebook", "Facebook Reels"]];

/* Ten angles. Each one answers a different question a viewer has, so the same vaccine is seen from several sides. */
DW.angles = {
  why:     { name: { ar: "في 60 ثانية", en: "In 60 seconds" }, what: { ar: "ما المرض، ولماذا هذا المطعوم الآن.", en: "What the disease is, and why this vaccine now." } },
  who:     { name: { ar: "لمن؟", en: "Who is it for?" }, what: { ar: "فئة واحدة يخاطبها الفيلم باسمها: الحامل، كبير السن، وليّ الأمر، المسافر.", en: "One group addressed by name: the pregnant woman, the older adult, the parent, the traveller." } },
  number:  { name: { ar: "رقم واحد", en: "One number" }, what: { ar: "رقم يستوقف، مع سنته ومصدره ومعناه للمشاهد.", en: "A number that stops the scroll, with its year, its source and what it means for the viewer." } },
  counter: { name: { ar: "عند الكاونتر", en: "At the counter" }, what: { ar: "مشهد تمثيلي قصير بين مهني صحي ومراجع: في الصيدلية أو العيادة أو مركز الأمومة والطفولة، بلهجة الناس.", en: "A short acted scene between a health professional and a visitor: at the pharmacy, the clinic or the mother and child centre, in everyday speech." } },
  how:     { name: { ar: "خطوة بخطوة", en: "Step by step" }, what: { ar: "أين آخذه، وماذا أحضر معي، وكم يكلّف.", en: "Where to get it, what to bring, and what it costs." } },
  myth:    { name: { ar: "إشاعة وحقيقة", en: "Rumour and fact" }, what: { ar: "تصحيح إشاعة واحدة بالترتيب: الحقيقة، التنبيه، سبب الخطأ، الحقيقة.", en: "One rumour corrected in order: fact, warning, why it is wrong, fact." } },
  after:   { name: { ar: "بعد الجرعة", en: "After the dose" }, what: { ar: "ما المتوقع بعد المطعوم، ومتى أراجع الطبيب.", en: "What to expect after the vaccine, and when to see a doctor." } },
  voice:   { name: { ar: "صوت من الناس", en: "A voice from the community" }, what: { ar: "تجربة حقيقية يرويها صاحبها بإذن خطي: أمّ، جدّ، حاجّ، صيدلاني.", en: "A real experience told by the person, with written consent: a mother, a grandfather, a pilgrim, a pharmacist." } },
  omar:    { name: { ar: "اسأل د. عمر", en: "Ask Dr Omar" }, what: { ar: "جواب في دقيقة عن أكثر سؤال طرحه الزوار على د. عمر هذا الشهر.", en: "A one-minute answer to the question visitors asked Dr Omar most this month." } },
  act:     { name: { ar: "افعلها اليوم", en: "Do it today" }, what: { ar: "دعوة إلى خطوة واحدة تُنجز اليوم، مع رمز QR إلى الموقع.", en: "A call to one step that can be done today, with a QR code to the site." } }
};

/* Three months, three aims. Month 1 informs, month 2 answers doubts, month 3 moves people to act. */
DW.months = [
  { name: { ar: "اعرف", en: "Know" }, aim: { ar: "ما المرض، ومن يحتاج المطعوم، وأين يجده.", en: "What the disease is, who needs the vaccine, and where to find it." } },
  { name: { ar: "تأكّد", en: "Trust" }, aim: { ar: "الإشاعات، والأمان، وما يحدث بعد الجرعة.", en: "Rumours, safety, and what happens after the dose." } },
  { name: { ar: "تحرّك", en: "Act" }, aim: { ar: "خطوة واحدة واضحة، وتجارب الناس، وتمهيد للموسم التالي.", en: "One clear step, people's experiences, and a bridge to the next season." } }
];

/* Outline for a season whose briefs are not written yet. Each pair is [angle, slot]: slot 0 and 1 are the season's two vaccines, 2 is both, 3 is the next season. */
DW.reelOutline = [
  [["why", 0], ["why", 1], ["who", 0], ["who", 1], ["number", 0], ["number", 1], ["counter", 0], ["counter", 1], ["how", 0], ["act", 2]],
  [["myth", 0], ["myth", 1], ["myth", 0], ["myth", 1], ["after", 0], ["after", 1], ["who", 0], ["who", 1], ["why", 2], ["omar", 2]],
  [["how", 1], ["act", 0], ["act", 1], ["voice", 0], ["voice", 1], ["counter", 2], ["myth", 2], ["who", 2], ["omar", 2], ["act", 3]]
];

/* Season 1 in full: thirty briefs, ten for each month. a: angle, v: vaccine id or "all", s: medical source ids, cs: other source ids. */
DW.reels = {
  q1: [
    [
      { a: "why", v: "flu", t: { ar: "الإنفلونزا ليست نزلة برد", en: "Flu is not a bad cold" }, m: { ar: "الإنفلونزا عدوى فيروسية قد تنتهي بالتهاب رئوي أو بدخول المستشفى، خصوصاً عند كبار السن وأصحاب الأمراض المزمنة والحوامل والأطفال الصغار. تسبب بين 290 و650 ألف وفاة تنفسية في العالم كل عام.", en: "Flu is a viral infection that can end in pneumonia or a hospital bed, especially for older adults, people with chronic conditions, pregnant women and young children. It causes 290,000 to 650,000 respiratory deaths worldwide every year." }, act: { ar: "اسأل صيدلانيك عن المطعوم هذا الأسبوع.", en: "Ask your pharmacist about the vaccine this week." }, s: ["who-flu-fs"] },
      { a: "why", v: "pneumo", t: { ar: "بكتيريا اسمها المكورات الرئوية", en: "A bacterium called pneumococcus" }, m: { ar: "تسبب الالتهاب الرئوي والتهاب السحايا وتسمم الدم والتهاب الأذن الوسطى. أشدّ من تصيبهم الأطفال دون الثانية وكبار السن وأصحاب الأمراض المزمنة.", en: "It causes pneumonia, meningitis, bloodstream infection and middle ear infection. It hits children under two, older adults and people with chronic conditions hardest." }, act: { ar: "اسأل: من في بيتي يحتاج هذا المطعوم؟", en: "Ask: who in my home needs this vaccine?" }, s: ["jhu-pcv", "unicef-pneu"] },
      { a: "who", v: "flu", t: { ar: "من يحتاج مطعوم الإنفلونزا أولاً؟", en: "Who needs the flu vaccine first?" }, m: { ar: "أصحاب الأمراض المزمنة والحوامل وكبار السن والأطفال من 6 أشهر إلى 5 سنوات والعاملون الصحيون هم الفئات ذات الأولوية.", en: "People with chronic conditions, pregnant women, older adults, children aged 6 months to 5 years and health workers are the priority groups." }, act: { ar: "إن كنت منهم فلا تؤجل.", en: "If you are one of them, do not put it off." }, s: ["who-flu-pp"] },
      { a: "who", v: "pneumo", t: { ar: "ليس للأطفال فقط", en: "Not only for children" }, m: { ar: "يرتفع الخطر من جديد بعد الخمسين ومع السكري وأمراض القلب والرئة والتدخين. جرعة واحدة تكفي معظم البالغين.", en: "The risk rises again after fifty and with diabetes, heart and lung disease and smoking. One dose is enough for most adults." }, act: { ar: "اسأل طبيبك عن مطعوم والديك.", en: "Ask your doctor about the vaccine for your parents." }, s: ["cdc-adult"] },
      { a: "number", v: "flu", t: { ar: "10.4% فقط", en: "Only 10.4%" }, m: { ar: "في موسم 2022/2023 أخذ المطعوم 10.4% فقط من البالغين المصابين بأمراض مزمنة في الأردن، وهم من أكثر الناس عرضة لمضاعفات الإنفلونزا.", en: "In the 2022/23 season only 10.4% of adults with chronic disease in Jordan were vaccinated, although they are among those most at risk of flu complications." }, act: { ar: "عندك مرض مزمن؟ اسأل عن جرعتك اليوم.", en: "Living with a chronic condition? Ask about your dose today." }, s: ["abuhelalah-25"] },
      { a: "number", v: "pneumo", t: { ar: "2، 4، 12", en: "2, 4, 12" }, m: { ar: "دخل مطعوم المكورات الرئوية البرنامج الوطني في 20 أيلول 2025 مجاناً لمواليد 1 كانون الثاني 2025 وما بعده، بثلاث جرعات في الأشهر 2 و4 و12.", en: "The pneumococcal vaccine joined the national programme on 20 September 2025, free for children born from 1 January 2025, with three doses at 2, 4 and 12 months." }, act: { ar: "طفلك من مواليد 2025 أو بعدها؟ تأكد من الجرعات.", en: "Child born in 2025 or later? Check the doses." }, s: ["moh-pcv-25"] },
      { a: "counter", v: "flu", t: { ar: "«أخذته السنة الماضية ومرضت»", en: "'I took it last year and got sick'" }, m: { ar: "مراجع يظن أن المطعوم أمرضه. الحقنة تحتوي على فيروسات معطَّلة لا تسبب العدوى، وما شعر به ردّ فعل مناعي قصير أو نزلة برد صادفت الموعد.", en: "A customer believes the vaccine made him ill. The injection contains inactivated viruses that cannot cause infection, and what he felt was a short immune reaction or a cold that arrived at the same time." }, act: { ar: "لا تؤجل الجرعة بسبب إشاعة.", en: "Do not put the dose off because of a rumour." }, s: ["who-flu-pp"] },
      { a: "counter", v: "pneumo", t: { ar: "«حقنتان في يوم واحد؟»", en: "'Two injections in one day?'" }, m: { ar: "أمّ تتردد أمام مطعوم جديد على جدول رضيعها. إعطاء أكثر من مطعوم في زيارة واحدة مدروس ومأمون، والمطعوم يُعطى في الجلسة نفسها مع مطاعيم البرنامج الأخرى.", en: "A mother hesitates over a new vaccine on her baby's schedule. Giving more than one vaccine at a single visit has been studied and is safe, and the vaccine is given in the same session as the other programme vaccines." }, act: { ar: "لا تؤجلي جرعة الشهرين.", en: "Do not delay the two-month dose." }, s: ["jhu-pcv", "moh-pcv-25"] },
      { a: "how", v: "flu", t: { ar: "أين آخذه وكم يكلّف؟", en: "Where to get it and what it costs" }, m: { ar: "متوفر في الصيدليات بسعر رسمي لموسم 2026/2027: 8.04 دنانير للثلاثي و9.48 دنانير للرباعي، ويستطيع الصيدلاني المدرَّب إعطاءه منذ آب 2020.", en: "It is available in pharmacies at the official 2026/27 price of 8.04 JOD for the trivalent and 9.48 JOD for the quadrivalent vaccine, and trained pharmacists have been able to give it since August 2020." }, act: { ar: "اسأل في أقرب صيدلية.", en: "Ask at your nearest pharmacy." }, s: ["jfda-26", "alnahar-22"] },
      { a: "act", v: "all", t: { ar: "زيارة واحدة، مطعومان", en: "One visit, two vaccines" }, m: { ar: "يمكن أخذ مطعوم الإنفلونزا ومطعوم المكورات الرئوية في الزيارة نفسها. كبار السن وأصحاب الأمراض المزمنة يحتاجون الاثنين.", en: "The flu vaccine and the pneumococcal vaccine can be given at the same visit. Older adults and people with chronic conditions need both." }, act: { ar: "اسأل هذا الأسبوع عن المطعومين لوالديك.", en: "This week, ask about both vaccines for your parents." }, s: ["cdc-adult"] }
    ],
    [
      { a: "myth", v: "flu", t: { ar: "«المطعوم أصابني بالإنفلونزا»", en: "'The shot gave me flu'" }, m: { ar: "الحقنة تحتوي على فيروسات معطَّلة لا تسبب العدوى. ألم الذراع أو الحرارة الخفيفة ليوم أو يومين علامة على استجابة المناعة.", en: "The injection contains inactivated viruses that cannot cause infection. A sore arm or a mild fever for a day or two is the immune response." }, act: { ar: "لا تؤجل الجرعة بسبب إشاعة.", en: "Do not put the dose off because of a rumour." }, s: ["who-flu-pp"] },
      { a: "myth", v: "pneumo", t: { ar: "«المطاعيم الكثيرة ترهق مناعة الرضيع»", en: "'Too many vaccines overload a baby's immunity'" }, m: { ar: "جهاز الرضيع المناعي يواجه يومياً آلاف الجراثيم في الهواء والطعام. مكونات المطاعيم كلها جزء ضئيل من ذلك، والجدول مصمَّم ليُعطى أكثر من مطعوم في الزيارة الواحدة.", en: "A baby's immune system meets thousands of germs in air and food every day. All the vaccine components together are a tiny fraction of that, and the schedule is designed for more than one vaccine per visit." }, act: { ar: "التزم بمواعيد البطاقة.", en: "Keep to the dates on the card." }, s: ["moh-pcv-25"] },
      { a: "myth", v: "flu", t: { ar: "«أنا بصحة جيدة ولا أحتاجه»", en: "'I am healthy, I do not need it'" }, m: { ar: "الأصحاء يصابون وينقلون العدوى إلى رضيع أو جدّة أو مريض سكري في البيت. المطعوم يحميك ويحمي من حولك.", en: "Healthy people catch flu and pass it to a baby, a grandmother or someone with diabetes at home. The vaccine protects you and the people around you." }, act: { ar: "تطعّم لتحمي من في بيتك.", en: "Get vaccinated to protect the people at home." }, s: ["who-flu-pp"] },
      { a: "myth", v: "pneumo", t: { ar: "«المضادات الحيوية تكفي»", en: "'Antibiotics are enough'" }, m: { ar: "الالتهاب الرئوي ما زال أول سبب معدٍ لوفيات الأطفال دون الخامسة في العالم، ومقاومة البكتيريا للمضادات الحيوية في ازدياد. الوقاية أسلم من العلاج.", en: "Pneumonia is still the leading infectious cause of death in children under five worldwide, and resistance to antibiotics is growing. Prevention is safer than treatment." }, act: { ar: "اسأل عن المطعوم قبل أن تحتاج العلاج.", en: "Ask about the vaccine before treatment is needed." }, s: ["unicef-pneu"] },
      { a: "how", v: "flu", t: { ar: "في رمضان: هل أؤجل المطعوم؟", en: "In Ramadan: should I put the vaccine off?" }, m: { ar: "أفتت دائرة الإفتاء العام الأردنية عام 2021 بأن أخذ لقاح كورونا بالحقن في نهار رمضان لا يفطّر الصائم. ومن أراد أخذ مطعوم الإنفلونزا بعد الإفطار فالصيدليات تعمل مساءً. في السؤال الشرعي المرجع دائرة الإفتاء.", en: "In 2021 Jordan's General Iftaa Department ruled that the injected COVID-19 vaccine does not break the Ramadan fast. Anyone who prefers the flu vaccine after iftar will find pharmacies open in the evening. On the religious question the Iftaa Department is the reference." }, act: { ar: "لا تؤجل شهراً كاملاً: اسأل صيدلانيك عن موعد مسائي.", en: "Do not wait a whole month: ask your pharmacist about an evening visit." }, s: [], cs: ["iftaa-21"] },
      { a: "after", v: "pneumo", t: { ar: "بعد جرعة الرضيع: ماذا أتوقع؟", en: "After the baby's dose: what to expect" }, m: { ar: "الشائع: احمرار أو ألم مكان الحقنة، حرارة خفيفة، نعاس أو قلة شهية ليوم أو يومين.", en: "Common effects: redness or soreness at the injection site, a mild fever, sleepiness or reduced appetite for a day or two." }, act: { ar: "إن استمرت الحرارة أو أقلقك عرض ما فراجعي المركز الصحي.", en: "If the fever continues or anything worries you, go back to the health centre." }, s: ["jhu-pcv", "moh-pcv-25"] },
      { a: "after", v: "flu", t: { ar: "بعد المطعوم: ألم الذراع وحرارة خفيفة", en: "After the vaccine: a sore arm and a mild fever" }, m: { ar: "الشائع: ألم مكان الحقنة، حرارة خفيفة أو تعب ليوم أو يومين. أخبر الصيدلاني أو الطبيب إن أصبت سابقاً بحساسية شديدة بعد جرعة مطعوم.", en: "Common effects: a sore arm, a mild fever or tiredness for a day or two. Tell the pharmacist or doctor if you ever had a severe allergic reaction after a vaccine dose." }, act: { ar: "بلّغ الصيدلاني عن أي عرض يقلقك.", en: "Tell your pharmacist about any effect that worries you." }, s: ["who-flu-pp"] },
      { a: "who", v: "flu", t: { ar: "الحامل ومطعوم الإنفلونزا", en: "Pregnancy and the flu vaccine" }, m: { ar: "الحوامل من الفئات ذات الأولوية في أي شهر من الحمل. المطعوم آمن في كل مراحل الحمل، ويحمي المولود في أشهره الأولى.", en: "Pregnant women are a priority group at any stage of pregnancy. The vaccine is safe throughout pregnancy and protects the newborn in the first months of life." }, act: { ar: "اسألي طبيبتك في الزيارة القادمة.", en: "Ask your doctor at the next visit." }, s: ["who-flu-pp"] },
      { a: "why", v: "all", t: { ar: "كيف تُراقَب سلامة المطاعيم؟", en: "How vaccine safety is monitored" }, m: { ar: "تُراقَب المطاعيم بعد طرحها مراقبة مستقلة: أنظمة وطنية للتبليغ ولجنة عالمية للسلامة في منظمة الصحة العالمية تنشر مراجعاتها علناً.", en: "Vaccines are monitored independently after release: national reporting systems and a global safety committee at WHO that publishes its reviews openly." }, act: { ar: "بلّغ الصيدلاني عن أي عرض يقلقك بعد الجرعة.", en: "Tell your pharmacist about any effect that worries you after a dose." }, s: ["who-hpv-pp"] },
      { a: "omar", v: "all", t: { ar: "سؤال الشهر إلى د. عمر", en: "The month's question to Dr Omar" }, m: { ar: "يجيب الفريق في دقيقة عن أكثر سؤال طرحه الزوار على د. عمر هذا الشهر، من محتوى الحملة المراجَع ومع مصدره.", en: "The team answers in one minute the question visitors asked Dr Omar most this month, from the campaign's reviewed content and with its source." }, act: { ar: "اسأل د. عمر سؤالك التالي.", en: "Ask Dr Omar your next question." }, s: [] }
    ],
    [
      { a: "why", v: "flu", t: { ar: "لماذا جرعة كل سنة؟", en: "Why a dose every year?" }, m: { ar: "فيروسات الإنفلونزا تتغير وتركيبة المطعوم تُحدَّث كل موسم، والحماية تبدأ بعد أسبوعين تقريباً من الجرعة. أفضل وقت تشرين الأول وتشرين الثاني.", en: "Flu viruses change and the vaccine formula is updated each season. Protection builds about two weeks after the dose. The best time is October and November." }, act: { ar: "ضع تذكيراً في هاتفك لتشرين الأول القادم.", en: "Set a reminder on your phone for next October." }, s: ["who-flu-pp", "who-flu-fs"] },
      { a: "act", v: "pneumo", t: { ar: "افتح البطاقة الليلة", en: "Open the card tonight" }, m: { ar: "المطعوم مجاني في مراكز وزارة الصحة للمواليد من 1 كانون الثاني 2025، بثلاث جرعات في الأشهر 2 و4 و12.", en: "The vaccine is free at Ministry of Health centres for children born from 1 January 2025, with three doses at 2, 4 and 12 months." }, act: { ar: "افتح بطاقة طفلك الليلة وتأكد من الجرعات.", en: "Open your child's card tonight and check the doses." }, s: ["moh-pcv-25"] },
      { a: "who", v: "pneumo", t: { ar: "والداك فوق الخمسين؟", en: "Parents over fifty?" }, m: { ar: "توصي CDC بالمطعوم من عمر 50 عاماً، وتبدأ دول كثيرة من 65. وهو للبالغين خارج البرنامج الوطني.", en: "The CDC recommends the vaccine from age 50, and many countries start at 65. For adults it is outside the national programme." }, act: { ar: "اسأل طبيب والديك عن المطعوم وعن التوفر والسعر.", en: "Ask your parents' doctor about the vaccine, its availability and its price." }, s: ["cdc-adult"] },
      { a: "voice", v: "flu", t: { ar: "صيدلاني يعطي المطعوم", en: "A pharmacist who gives the vaccine" }, m: { ar: "منذ آب 2020 تسمح وزارة الصحة للصيادلة المدرَّبين بإعطاء مطعوم الإنفلونزا في الصيدليات. صيدلاني يروي ما يسأله الناس قبل الجرعة.", en: "Since August 2020 the Ministry of Health has allowed trained pharmacists to give the flu vaccine in pharmacies. A pharmacist describes what people ask before the dose." }, act: { ar: "اسأل في أقرب صيدلية.", en: "Ask at your nearest pharmacy." }, s: ["alnahar-22"] },
      { a: "voice", v: "pneumo", t: { ar: "أمّ في مركز الأمومة والطفولة", en: "A mother at the health centre" }, m: { ar: "أمّ تروي زيارة الشهرين: ما سألته، وما قيل لها عن المطعوم الجديد. بإذن خطي، ودون تصوير وجه الطفل.", en: "A mother describes the two-month visit: what she asked, and what she was told about the new vaccine. With written consent, and without filming the child's face." }, act: { ar: "شاركي تجربتك مع أمّ أخرى.", en: "Share your experience with another mother." }, s: ["moh-pcv-25"] },
      { a: "act", v: "all", t: { ar: "اسأل صيدلانيك وراجع بطاقات العائلة", en: "Ask your pharmacist, check the family's cards" }, m: { ar: "محادثة واحدة مع الصيدلاني تغطي البيت كله: بطاقة الأطفال، وكبار السن، وأصحاب الأمراض المزمنة.", en: "One conversation with the pharmacist covers the whole household: the children's card, older relatives and anyone with a chronic condition." }, act: { ar: "خذ هذه القائمة إلى الصيدلية.", en: "Take this list to the pharmacy." }, s: ["alnahar-22"] },
      { a: "myth", v: "all", t: { ar: "ست حيل تصنع الإشاعة", en: "Six tricks behind a rumour" }, m: { ar: "ربط خاطئ بين حدثين، خبير في غير اختصاصه، رقم بلا سياق، نظرية مؤامرة، توقع المستحيل، و«الطبيعي أفضل دائماً». من يعرف الحيلة لا تخدعه.", en: "False cause, fake expert, cherry-picking, conspiracy theory, impossible expectations and the appeal to nature. Someone who can name the trick is harder to fool." }, act: { ar: "سمِّ الحيلة قبل أن تشارك المنشور.", en: "Name the trick before you share the post." }, s: [], cs: ["dh-20", "roozenbeek-22"] },
      { a: "who", v: "flu", t: { ar: "سكري أو ربو أو قلب؟ أنت أولوية", en: "Diabetes, asthma or heart disease? You are a priority" }, m: { ar: "أصحاب الأمراض المزمنة، ومنها السكري والربو وأمراض القلب والرئة والكلى، من الفئات ذات الأولوية لمطعوم الإنفلونزا.", en: "People with chronic conditions, including diabetes, asthma and heart, lung and kidney disease, are a priority group for the flu vaccine." }, act: { ar: "اسأل طبيبك أو الصيدلاني في زيارتك القادمة.", en: "Ask your doctor or pharmacist at your next visit." }, s: ["who-flu-pp"] },
      { a: "act", v: "all", t: { ar: "تحدّي مجموعة العائلة", en: "The family group challenge" }, m: { ar: "حقيقة واحدة موثّقة من الموقع، مع مصدرها، تُرسل إلى مجموعة العائلة على واتساب.", en: "One sourced fact from the site, sent with its source to the family WhatsApp group." }, act: { ar: "افتح «جرعة اليوم» وأرسل الحقيقة.", en: "Open Today's dose and send the fact." }, s: [] },
      { a: "act", v: "mening", t: { ar: "تمهيد: مسافر للحج أو العمرة؟", en: "Coming next: travelling for Hajj or Umrah?" }, m: { ar: "يؤخذ مطعوم السحايا الرباعي قبل الوصول إلى السعودية بعشرة أيام على الأقل. حملة «سفر آمن وصيف آمن» تفتح في 1 نيسان.", en: "The meningococcal ACWY vaccine is given at least ten days before arrival in Saudi Arabia. The Safe travel, safe summer campaign opens on 1 April." }, act: { ar: "احسب آخر موعد قبل الحجز.", en: "Work out your deadline before you book." }, s: ["ksa-1447"] }
    ]
  ]
};

/* How the month's reels are judged. The first line is a gate: a reel that fails it is not published anywhere. */
DW.rubric = [
  { name: { ar: "الدقة العلمية", en: "Accuracy" }, how: { ar: "كل معلومة من المحتوى المراجَع ومصدرها ظاهر. شرط للنشر وليس للترتيب.", en: "Every fact comes from the reviewed content and shows its source. A condition for publishing, not a ranking score." }, max: 0 },
  { name: { ar: "الافتتاح", en: "Opening" }, how: { ar: "أول ثلاث ثوانٍ توقف التمرير.", en: "The first three seconds stop the scroll." }, max: 4 },
  { name: { ar: "رسالة واحدة وخطوة واحدة", en: "One message, one step" }, how: { ar: "يخرج المشاهد بفكرة واحدة وبخطوة يفعلها اليوم.", en: "The viewer leaves with one idea and one step to take today." }, max: 4 },
  { name: { ar: "القرب من الناس", en: "Closeness to people" }, how: { ar: "لغة ومشهد من الحياة اليومية في الأردن، دون تخويف ولا وعظ.", en: "Language and a scene from daily life in Jordan, without fear or preaching." }, max: 4 },
  { name: { ar: "الصنعة", en: "Craft" }, how: { ar: "صوت واضح، نص مكتوب على الشاشة، عمودي 1080×1920، دقيقة أو أقل.", en: "Clear sound, captions on screen, vertical 1080×1920, one minute or less." }, max: 4 },
  { name: { ar: "الزاوية", en: "Angle" }, how: { ar: "يلتزم بزاويته ويقول ما لا يقوله الموقع.", en: "It keeps to its angle and says what the site does not." }, max: 4 }
];

/* Roles in a team of three or four */
DW.roles = [
  { name: { ar: "النص والمصادر", en: "Script and sources" }, does: { ar: "يكتب النص من المحتوى المراجَع ويثبت المصدر. في فريق من ثلاثة يتولى النشر والقياس أيضاً.", en: "Writes the script from the reviewed content and pins the source. In a team of three, also handles publishing and measurement." } },
  { name: { ar: "التقديم والصوت", en: "Presenter and voice" }, does: { ar: "يظهر أو يسجّل الصوت، ويتدرّب على دقيقة واحدة بلا ارتجال في المعلومة.", en: "Appears on camera or records the voice, and rehearses one minute with no improvised facts." } },
  { name: { ar: "التصوير والمونتاج", en: "Filming and editing" }, does: { ar: "يصوّر عمودياً ويحرّر ويضيف النص المكتوب على الشاشة.", en: "Films vertically, edits and adds the on-screen captions." } },
  { name: { ar: "النشر والقياس", en: "Publishing and measurement" }, does: { ar: "يرفع الروابط، ويتابع الأرقام والتعليقات كل أسبوع، ويجمع الأسئلة لفيلم «اسأل د. عمر».", en: "Submits the links, follows numbers and comments every week, and collects questions for the Ask Dr Omar reel." } }
];

/* The rhythm of a month: ten reels made, the best four to six published */
DW.rhythm = [
  { when: { ar: "الأسبوع الأول", en: "Week one" }, what: { ar: "النص من الموجز، ثم توقيع المدقق العلمي في الفريق.", en: "The script from the brief, then sign-off by the team's evidence reviewer." } },
  { when: { ar: "الأسبوع الثاني", en: "Week two" }, what: { ar: "التصوير والمونتاج والنص المكتوب على الشاشة.", en: "Filming, editing and on-screen captions." } },
  { when: { ar: "حتى اليوم الحادي والعشرين", en: "By the twenty-first" }, what: { ar: "تسليم الفيلم. ما يصل بعد هذا اليوم يدخل اختيار الشهر التالي.", en: "The reel is handed in. Anything later joins the next month's selection." } },
  { when: { ar: "الأسبوع الأخير", en: "The last week" }, what: { ar: "اختيار أفضل أربعة إلى ستة ونشرها، وملاحظات مكتوبة لكل فريق.", en: "The best four to six are chosen and published, with written comments for every team." } }
];

/* Gaps in the site that the reels are meant to fill */
DW.gaps = [
  { ar: "ما المتوقع بعد الجرعة ومتى أراجع الطبيب: الموقع يذكره في سطر، والفيلم يُريه.", en: "What to expect after the dose and when to see a doctor: the site gives it one line, a reel can show it." },
  { ar: "الطريق خطوة بخطوة: أين أذهب، وماذا أحضر، وكم أدفع.", en: "The route step by step: where to go, what to bring, what to pay." },
  { ar: "أصوات حقيقية: مشاهد الموقع بشخصيات متخيَّلة، والناس يثقون بمن يشبههم.", en: "Real voices: the site's scenes use invented characters, and people trust those who are like them." },
  { ar: "لهجة الناس: الموقع بالفصيحة المبسطة، والفيلم يتكلم كما يتكلم البيت.", en: "Everyday speech: the site is in plain standard Arabic, a reel can speak the way a household does." },
  { ar: "المواسم: رمضان والحج والعودة إلى المدرسة أسئلة لها وقتها.", en: "Seasons: Ramadan, Hajj and back to school bring questions with their own timing." },
  { ar: "أسئلة الزوار: ما يُسأل عنه د. عمر كثيراً يصبح فيلماً.", en: "Visitors' questions: what Dr Omar is asked most becomes a reel." }
];

/* Six-hour workshop: the Health Professional on Social Media */
DW.workshop = [
  { min: 45, title: { ar: "أين يقف المهني الصحي على وسائل التواصل؟", en: "Where health professionals stand on social media" }, how: { ar: "جرد سريع: كل فريق يتصفح سبع دقائق ويسجل خمسة منشورات عن المطاعيم، ثم نقارن النتيجة بدراسة 682 منشوراً عربياً كتب الصيادلة نصفها تقريباً.", en: "Feed audit: each team scrolls for seven minutes and logs five posts on vaccines, then the room compares its tally with the study of 682 Arabic posts, about half of them written by pharmacists." }, out: { ar: "ورقة جرد الفريق", en: "Team audit sheet" } },
  { min: 60, title: { ar: "جمهور واحد، رسالة واحدة، خطوة واحدة", en: "One audience, one message, one step" }, how: { ar: "خريطة الرسالة لكل فيلم من أفلام الفريق الثلاثة هذا الموسم: من نخاطب، ما الذي يمنعه، ما الحقيقة، ما الخطوة.", en: "A message map for each of the team's three reels this season: who we address, what holds them back, the fact, the step." }, out: { ar: "ثلاث خرائط رسالة", en: "Three message maps" } },
  { min: 60, title: { ar: "صحّح دون أن تنشر الإشاعة", en: "Correct without spreading the rumour" }, how: { ar: "الحيل الست في لعبة «اكشف الحيلة»، ثم إعادة كتابة منشور متداول بترتيب: الحقيقة، التنبيه، سبب الخطأ، الحقيقة.", en: "The six tricks in the Spot the trick game, then a circulating post rewritten in the order fact, warning, why it is wrong, fact." }, out: { ar: "نص تصحيح واحد", en: "One correction script" } },
  { min: 75, title: { ar: "من النص إلى الشاشة", en: "From script to screen" }, how: { ar: "تشريح الفيلم القصير: جملة افتتاح في ثلاث ثوانٍ، فكرة واحدة، نص على الشاشة، مصدر، خطوة. يكتب الفريق نص فيلم الشهر الأول بأداة بناء النص ويرسم ستة مشاهد.", en: "Anatomy of a reel: an opening line in three seconds, one idea, on-screen text, a source, a step. The team writes the script of its first month's reel in the script builder and sketches six frames." }, out: { ar: "نص ولوحة مشاهد للفيلم الأول", en: "Script and storyboard for the first reel" } },
  { min: 75, title: { ar: "صوّر وحرّر وراجِع", en: "Film, edit and review" }, how: { ar: "تصوير عمودي بالهاتف وتحرير أولي، ثم مراجعة متبادلة بين كل فريقين على قائمة التدقيق.", en: "Vertical filming on the phone and a first edit, then peer review between pairs of teams, against the checklist." }, out: { ar: "مسودة فيلم وورقة مراجعة", en: "Draft reel and review sheet" } },
  { min: 45, title: { ar: "انشر وقِس وتصرّف بمهنية", en: "Publish, measure and stay professional" }, how: { ar: "نسخة واحدة لأربع منصات، التعامل مع التعليقات، الخصوصية وحدود النصيحة، سجل الأرقام الأسبوعي، ورفع الروابط على لوحة الفرق.", en: "One master for four platforms, handling comments, privacy and the limits of advice, the weekly numbers log, and submitting links on the teams board." }, out: { ar: "خطة نشر الفريق والتعهد المهني", en: "Team publishing plan and professional pledge" } }
];

/* Opening lines for the script builder */
DW.hooks = [
  { k: { ar: "سؤال مباشر", en: "Direct question" }, ex: { ar: "هل أخذ والدك مطعوم هذا الشتاء؟", en: "Has your father had this winter's vaccine?" } },
  { k: { ar: "رقم يستوقف", en: "A number that stops the scroll" }, ex: { ar: "10.4% فقط. والباقون؟", en: "Only 10.4%. And the rest?" } },
  { k: { ar: "مشهد عند الكاونتر", en: "A scene at the counter" }, ex: { ar: "سألتني أم خالد: لماذا المطعوم كل سنة؟", en: "Um Khaled asked me: why a dose every year?" } },
  { k: { ar: "الحقيقة أولاً", en: "Fact first" }, ex: { ar: "مطعوم الإنفلونزا لا يسبب الإنفلونزا. وهذا السبب.", en: "The flu vaccine does not give you flu. Here is why." } },
  { k: { ar: "خطوة الآن", en: "A step right now" }, ex: { ar: "افتح بطاقة مطاعيم طفلك الآن وابحث عن هذه الخانة.", en: "Open your child's vaccination card now and find this box." } }
];

/* Ten checks before a reel is submitted */
DW.prepost = [
  { ar: "رسالة واحدة وخطوة واحدة.", en: "One message and one step." },
  { ar: "كل معلومة لها مصدر من القائمة المعتمدة، ظاهر على الشاشة أو في الوصف.", en: "Every fact has a source from the approved list, shown on screen or in the caption." },
  { ar: "الأرقام كما وردت في مصدرها مع سنتها.", en: "Numbers are as published, with their year." },
  { ar: "الإشاعة ليست في العنوان ولا في المشهد الأول، والتصحيح بترتيب: الحقيقة، التنبيه، سبب الخطأ، الحقيقة.", en: "The rumour is not in the title or the first frame, and the correction runs fact, warning, why it is wrong, fact." },
  { ar: "لا أسماء تجارية ولا شعارات شركات.", en: "No brand names and no company logos." },
  { ar: "لا نصيحة طبية لحالة بعينها، والفيلم ينتهي بـ«اسأل الصيدلاني أو الطبيب».", en: "No advice for an individual case, and the reel ends with 'ask your pharmacist or doctor'." },
  { ar: "لا صور لمرضى، ولا لأطفال دون إذن خطي، ولا وجوه لأشخاص في الخلفية.", en: "No images of patients, none of children without written consent, and no faces of bystanders." },
  { ar: "عمودي 1080×1920، دقيقة واحدة أو أقل، النص مكتوب على الشاشة وواضح دون صوت، والافتتاح في أول ثلاث ثوانٍ.", en: "Vertical 1080×1920, one minute or less, captions on screen and clear without sound, and the opening line in the first three seconds." },
  { ar: "الكلام بلهجة أردنية واضحة أو بفصيحة مبسطة، والنص المكتوب بفصيحة مبسطة، وقد راجعه زميل.", en: "Speech in clear Jordanian Arabic or plain standard Arabic, captions in plain standard Arabic, checked by a colleague." },
  { ar: "وقّع المدقق العلمي واعتمد المشرف.", en: "Signed off by the evidence reviewer and approved by the supervisor." }
];

/* "When?" game. v: the vaccine the question belongs to. */
DW.when = [
  { v: "measles", q: { ar: "متى تُعطى الجرعة الأولى من مطعوم الحصبة في البرنامج الوطني؟", en: "When is the first measles dose given in the national programme?" }, o: [{ ar: "الشهر 2", en: "2 months" }, { ar: "الشهر 9", en: "9 months" }, { ar: "الشهر 18", en: "18 months" }, { ar: "4 سنوات", en: "4 years" }], a: 1, s: "jo-sched" },
  { v: "measles", q: { ar: "متى تُعطى جرعتا MMR؟", en: "When are the two MMR doses given?" }, o: [{ ar: "الشهران 2 و4", en: "2 and 4 months" }, { ar: "الشهران 12 و18", en: "12 and 18 months" }, { ar: "6 و10 سنوات", en: "6 and 10 years" }], a: 1, s: "jo-sched" },
  { v: "pneumo", q: { ar: "ما مواعيد جرعات مطعوم المكورات الرئوية للرضّع؟", en: "When are the infant pneumococcal doses given?" }, o: [{ ar: "الأشهر 2 و4 و12", en: "2, 4 and 12 months" }, { ar: "الأشهر 9 و12 و18", en: "9, 12 and 18 months" }, { ar: "عند الولادة فقط", en: "At birth only" }], a: 0, s: "moh-pcv-25" },
  { v: "pneumo", q: { ar: "متى دخل مطعوم المكورات الرئوية البرنامج الوطني الأردني؟", en: "When did the pneumococcal vaccine join Jordan's national programme?" }, o: [{ ar: "عام 1995", en: "1995" }, { ar: "أيلول 2025", en: "September 2025" }, { ar: "لم يدخل بعد", en: "Not yet" }], a: 1, s: "moh-pcv-25" },
  { v: "pneumo", q: { ar: "من أي عمر توصي CDC بمطعوم المكورات الرئوية للبالغين؟", en: "From what age does the CDC recommend the pneumococcal vaccine for adults?" }, o: [{ ar: "30 عاماً", en: "30" }, { ar: "50 عاماً", en: "50" }, { ar: "80 عاماً", en: "80" }], a: 1, s: "cdc-adult" },
  { v: "hepb", q: { ar: "ما جدول مطعوم التهاب الكبد (ب) للبالغين؟", en: "What is the adult hepatitis B schedule?" }, o: [{ ar: "جرعة كل سنة", en: "One dose every year" }, { ar: "اليوم، بعد شهر، بعد ستة أشهر", en: "Today, after one month, after six months" }, { ar: "جرعة واحدة فقط", en: "A single dose" }], a: 1, s: "who-hepb-fs" },
  { v: "mening", q: { ar: "قبل الوصول إلى السعودية بكم يوماً على الأقل يؤخذ مطعوم السحايا؟", en: "How long before arrival in Saudi Arabia must the meningococcal vaccine be given?" }, o: [{ ar: "يوم واحد", en: "1 day" }, { ar: "10 أيام", en: "10 days" }, { ar: "3 أشهر", en: "3 months" }], a: 1, s: "ksa-1447" },
  { v: "mening", q: { ar: "كم تبقى شهادة مطعوم السحايا المقترن صالحة؟", en: "How long is the conjugate meningococcal certificate valid?" }, o: [{ ar: "سنة واحدة", en: "1 year" }, { ar: "5 سنوات", en: "5 years" }, { ar: "مدى الحياة", en: "For life" }], a: 1, s: "ksa-1447" },
  { v: "flu", q: { ar: "ما أفضل وقت لمطعوم الإنفلونزا؟", en: "When is the best time for the flu vaccine?" }, o: [{ ar: "تشرين الأول وتشرين الثاني", en: "October and November" }, { ar: "في الصيف فقط", en: "Only in summer" }, { ar: "بعد الإصابة بالإنفلونزا", en: "After catching flu" }], a: 0, s: "who-flu-pp" },
  { v: "flu", q: { ar: "بعد كم تبدأ حماية مطعوم الإنفلونزا؟", en: "How soon does protection from the flu vaccine build?" }, o: [{ ar: "في اليوم نفسه", en: "The same day" }, { ar: "بعد أسبوعين تقريباً", en: "After about two weeks" }, { ar: "بعد ستة أشهر", en: "After six months" }], a: 1, s: "who-flu-pp" },
  { v: "flu", q: { ar: "كم جرعة يحتاج البالغ من مطعوم الإنفلونزا كل عام؟", en: "How many flu vaccine doses does an adult need each year?" }, o: [{ ar: "جرعة واحدة", en: "One" }, { ar: "جرعتان", en: "Two" }, { ar: "ثلاث جرعات", en: "Three" }], a: 0, s: "who-flu-pp" },
  { v: "flu", q: { ar: "منذ متى يُسمح للصيادلة المدرَّبين في الأردن بإعطاء مطعوم الإنفلونزا؟", en: "Since when have trained pharmacists in Jordan been allowed to give the flu vaccine?" }, o: [{ ar: "آب 2020", en: "August 2020" }, { ar: "عام 1995", en: "1995" }, { ar: "لا يُسمح لهم", en: "They are not allowed" }], a: 0, s: "alnahar-22" },
  { v: "hpv", q: { ar: "ما الفئة العمرية ذات الأولوية لمطعوم HPV عند منظمة الصحة العالمية؟", en: "Which age group does WHO prioritise for the HPV vaccine?" }, o: [{ ar: "حديثو الولادة", en: "Newborns" }, { ar: "9 إلى 14 عاماً", en: "9 to 14 years" }, { ar: "بعد الثلاثين", en: "After thirty" }], a: 1, s: "who-hpv-pp" },
  { v: "hepa", q: { ar: "متى تُعطى جرعتا التهاب الكبد (أ) في البرنامج الوطني؟", en: "When are the two hepatitis A doses given in the national programme?" }, o: [{ ar: "الشهران 2 و4", en: "2 and 4 months" }, { ar: "عمر سنة وسنة ونصف", en: "One year and eighteen months" }, { ar: "عند دخول المدرسة", en: "At school entry" }], a: 1, s: "petra-21" },
  { v: "varicella", q: { ar: "متى يُعطى مطعوم جدري الماء في البرنامج الوطني؟", en: "When is the chickenpox vaccine given in the national programme?" }, o: [{ ar: "عند الولادة", en: "At birth" }, { ar: "عمر 12 شهراً", en: "12 months" }, { ar: "عمر 6 سنوات", en: "6 years" }], a: 1, s: "jn-var-26" }
];

/* Badges earned in the app */
DW.badges = [
  { id: "first", name: { ar: "الختم الأول", en: "First stamp" }, how: { ar: "احصل على أول ختم في بطاقة الوعي", en: "Earn your first stamp on the awareness card" } },
  { id: "season", name: { ar: "ختما الموسم", en: "The season's two stamps" }, how: { ar: "اجمع ختمَي الموسم المفتوح", en: "Collect both stamps of the open season" } },
  { id: "card", name: { ar: "بطاقة كاملة", en: "Full card" }, how: { ar: "اجمع الأختام الثمانية على مدار السنة", en: "Collect all eight stamps over the year" } },
  { id: "omar", name: { ar: "سؤال في محله", en: "A good question" }, how: { ar: "اسأل د. عمر ثلاثة أسئلة", en: "Ask Dr Omar three questions" } },
  { id: "streak3", name: { ar: "ثلاثة أيام", en: "Three days" }, how: { ar: "جرعة اليوم ثلاثة أيام متتالية", en: "Today's dose three days in a row" } },
  { id: "streak7", name: { ar: "أسبوع وعي", en: "A week of awareness" }, how: { ar: "جرعة اليوم سبعة أيام متتالية", en: "Today's dose seven days in a row" } },
  { id: "race", name: { ar: "صائد الإشاعات", en: "Rumour hunter" }, how: { ar: "10 إجابات صحيحة في سباق الدقيقة", en: "10 correct answers in the one-minute race" } },
  { id: "memory", name: { ar: "ذاكرة حادة", en: "Sharp memory" }, how: { ar: "أكمل لعبة الذاكرة في 14 محاولة أو أقل", en: "Finish the memory game in 14 turns or fewer" } },
  { id: "when", name: { ar: "في الموعد", en: "On time" }, how: { ar: "أجب عن كل أسئلة «في أي وقت؟»", en: "Answer every question in the When? game" } },
  { id: "shield", name: { ar: "درع الحيّ", en: "Community shield" }, how: { ar: "أوقف العدوى من المحاولة الأولى", en: "Stop the outbreak at the first attempt" } },
  { id: "pledge", name: { ar: "صاحب تعهد", en: "Pledge maker" }, how: { ar: "تعهّد بخطوة واحدة", en: "Pledge one step" } }
];
