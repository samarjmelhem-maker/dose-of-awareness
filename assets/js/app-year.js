/* A Dose of Awareness: the home page, the four seasons of the year, and the feedback page with its take-home summary. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, A = DW.app, CO = C.omar || {};
  var L = A.L, T = A.T, qs = A.qs, qsa = A.qsa, esc = A.esc, link = A.link, store = A.store, icon = A.icon, refs = A.refs, pict = A.pict, out = A.out;

  /* =============================== ONE HUNDRED PEOPLE =============================== */
  /* Three figures: a man, a woman and a child. Each of the hundred stands for one person in a neighbourhood. */
  var FOLK = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
    '<symbol id="pp-a" viewBox="0 0 20 24"><circle cx="10" cy="5.6" r="4.4"/><path d="M2.4 23.4v-5c0-4.4 3.3-7.3 7.6-7.3s7.600 2.900 7.600 7.300v5z"/></symbol>' +
    '<symbol id="pp-b" viewBox="0 0 20 24"><path d="M10 .9c3.500 0 5.900 2.500 5.900 5.700 0 2.100-.800 3.700-1.700 5H5.800C4.900 10.300 4.100 8.700 4.100 6.600 4.100 3.400 6.500.9 10 .9z"/><path d="M1.900 23.400v-4.300c0-4.400 3.500-7.200 8.100-7.200s8.100 2.800 8.100 7.200v4.300z"/></symbol>' +
    '<symbol id="pp-c" viewBox="0 0 20 24"><circle cx="10" cy="9.800" r="3.800"/><path d="M4.500 23.400v-3.300c0-3.200 2.400-5.300 5.500-5.300s5.500 2.100 5.500 5.300v3.300z"/></symbol></svg>';
  FOLK = FOLK.replace(/(\d)\.(\d)00\b/g, "$1.$2");
  function fieldHTML() {
    var s = "", i, k;
    for (i = 0; i < 100; i++) { k = (i * 7 + 3) % 10; s += '<svg class="pp" style="--i:' + i + '" viewBox="0 0 20 24"><use href="#pp-' + (k < 4 ? "a" : k < 8 ? "b" : "c") + '"/></svg>'; }
    return FOLK + '<div class="field100" id="hf" aria-hidden="true">' + s + "</div>";
  }
  function paintField(n) {
    var hf = qs("#hf"); if (!hf) return; var gaps = {}, k, ok = n >= 95, msg = qs("#hf-msg");
    for (k = 0; k < 100 - n; k++) gaps[(k * 37 + 11) % 100] = 1;
    qsa(".pp", hf).forEach(function (c, i) { c.setAttribute("class", "pp" + (gaps[i] ? " gap" : "")); });
    hf.classList.toggle("open", !ok);
    if (msg) msg.innerHTML = "<b>" + L(n + " من كل 100 أخذوا جرعتي مطعوم الحصبة.", n + " in every 100 have had both measles doses.") + "</b> " + (ok ? L("لا تجد العدوى طريقاً بينهم، فتتوقف الفاشيات.", "The infection finds no path between them, so outbreaks stop.") : L("الفراغات تتصل، فتصل العدوى إلى من لا يستطيعون أخذ المطعوم.", "The gaps join up, and infection reaches people who cannot be vaccinated.")) + " " + refs(["who-measles-25"]);
  }
  DW.acts.herofield = function (el) { paintField(+el.value); };

  /* =============================== HOME =============================== */
  function stateOf(q) { var cs = A.currentSeason(); return !A.seasonOpen(q) ? "shut" : cs && q.id === cs.id ? "now" : "open"; }
  function stateText(q) { var s = stateOf(q); return s === "now" ? (A.pre && q.n === 1 ? L("ينطلق في ", "Starts on ") + A.fmtDate(A.launch) : L("مفتوح الآن", "Open now")) : s === "open" ? L("ما زال مفتوحاً", "Still open") : L("يفتح في ", "Opens on ") + A.fmtDate(q.from); }
  function trackHTML() {
    return '<ol class="track">' + A.QS.map(function (q) {
      return '<li class="' + stateOf(q) + '"><a href="' + link("year") + '"><span class="qn">' + q.n + "</span><b>" + T(q.s.name) + '</b><span class="small">' + A.fmtMonths(q) + '</span><span class="two">' +
        q.vaccines.map(function (id) { var v = A.vac(id); return '<span class="sticker" style="--bg:' + v.bg + '">' + A.short(T(v.name)) + "</span>"; }).join("") + '</span><span class="st">' + stateText(q) + "</span></a></li>";
    }).join("") + "</ol>";
  }
  function goHTML() {
    var items = [A.solo ? ["omar", "omar", L("اسأل د. عمر", "Ask Dr Omar"), L("بصوتك أو بالكتابة", "By voice or by typing")] : ["doctors", "doctors", L("اختر طبيبك", "Choose your doctor"), L("د. عمر أو د. سلمى", "Dr Omar or Dr Salma")], ["videos", "films", L("الأفلام القصيرة", "Short films"), L("فيلم لكل مطعوم", "One film per vaccine")], ["year", "year", L("مواسم الحملة", "The seasons"), L("أربع حملات في 2027", "Four campaigns in 2027")], ["checker", "checker", L("أي مطعوم أسأل عنه؟", "Which vaccine?"), L("قائمة تأخذها إلى الصيدلاني", "A list to take to the pharmacist")],
      ["myths", "myths", L("إشاعات وحقائق", "Rumours and facts"), L("ردّ موثّق على كل إشاعة", "A sourced answer to each rumour")], ["play", "play", L("العب وتعلّم", "Play and learn"), (DW.gameWord ? DW.gameWord() : L("ألعاب قصيرة", "Short games"))], ["feedback", "feedback", L("رأيك وخلاصتك", "Feedback and summary"), L("خذ الخلاصة إلى البيت", "Take the summary home")], ["teams", "teams", L("فرق الطلبة", "Student teams"), L("خطة الأفلام والمشاركة", "Reels plan and submissions")]];
    return '<nav class="go8" aria-label="' + L("أهم أقسام الموقع", "Main parts of the site") + '">' + items.map(function (i) { return '<a href="' + link(i[0]) + '">' + icon(i[1]) + "<b>" + i[2] + "</b><span>" + i[3] + "</span></a>"; }).join("") + "</nav>";
  }
  function vcardHTML(v) {
    var s = v.stats[0];
    return '<article class="vcard" style="--bg:' + v.bg + ";--deep:" + v.deep + '"><div class="vfilm">' + A.filmHTML(v.id) + '</div><div class="stack"><div class="row">' + pict(v.id) + "<h3>" + A.nameHTML(T(v.vac)) + '</h3></div><div><span class="sticker">' + T(v.tag) + "</span></div>" + A.plainHTML(v) + '<div class="stat"><b>' + T(s.n) + "</b><span>" + T(s.l) + refs([s.s]) + '</span></div><div class="row"><a class="btn" href="' + link(v.id) + '">' + L("اقرأ النشرة", "Read the leaflet") + '</a><a class="btn line" data-act="o-about" data-v="' + v.id + '" href="' + link("omar", "?v=" + v.id) + '">' + L("اسأل د. عمر", "Ask Dr Omar") + "</a></div></div></article>";
  }
  DW.pages.home = function () {
    var cs = A.currentSeason(), nx = A.nextSeason(), two = cs ? cs.vaccines.map(A.vac) : [], pk = cs ? "dw-pledge-" + cs.id : "dw-pledge", pl = store.get(pk, null);
    var pledges = cs && cs.s.pledges ? cs.s.pledges : [], hello = DW.omarHello ? DW.omarText(DW.omarHello(true)) : "";
    var before = cs ? A.QS.filter(function (q) { return q.n < cs.n; }) : [], rules = DW.reelRules || {};
    return '<section class="hero"><div class="wrap"><div class="stack">' +
      (cs ? '<a class="spill" href="' + link("year") + '"><i></i>' + (A.pre ? L("ينطلق يوم ", "Starting on ") + A.fmtDate(A.launch) + L(" بموسم ", " with ") : L("الموسم المفتوح الآن: ", "Open now: ")) + "<b>" + T(cs.s.name) + "</b></a>" : "") +
      "<h1>" + L("قبل المطعوم، جرعة وعي", "Before the vaccine, a dose of awareness") + '</h1><p class="lead">' +
      L("ثمانية مطاعيم على مدار 2027، مطعومان في كل موسم. معلومات تستند إلى وزارة الصحة ومنظمة الصحة العالمية، يشرحها طلبة التخصصات الصحية بلغة واضحة.", "Eight vaccines through 2027, two in each season. Information grounded in the Ministry of Health and WHO, explained in plain language by healthcare students.") +
      '</p><div class="row">' + (A.solo ? '<a class="btn light big" href="' + link("omar") + '">' + icon("omar") + L("اسأل د. عمر", "Ask Dr Omar") : '<a class="btn light big" href="' + link("doctors") + '">' + icon("doctors") + L("اختر طبيبك", "Choose your doctor")) + '</a><a class="btn ghost big" href="' + link("videos") + '">' + icon("films") + L("شاهد الأفلام", "Watch the films") + "</a></div></div>" +
      (A.solo ? "" : '<div class="oduo">') + '<a class="ocard" href="' + link("omar") + '"' + (DW.doctors && !A.solo ? DW.doctors.open("omar") : "") + ">" + (DW.omarFigure ? DW.omarFigure("h") : "") + '<span class="obubble">' + esc(hello) + '</span><span class="oname"><b>' + T(CO.name) + "</b><small>" + T(CO.role) + '</small></span><span class="otap">' + icon("omar") + L("اضغط وتحدّث معه", "Tap and talk with him") + "</span></a>" + (DW.doctors && !A.solo ? DW.doctors.alsoHTML() + "</div>" : "") + "</div></section>" +

      (cs ? '<section class="band"><div class="wrap"><div class="shead"><h2>' + L("موسم ", "The season: ") + T(cs.s.name) + '</h2><span class="small muted">' + A.fmtMonths(cs) + '</span></div><p class="lead">' + T(cs.s.line) + '</p><div class="duo">' + two.map(vcardHTML).join("") + "</div>" +
        (before.length ? '<div class="row earlier"><span class="small">' + L("ما زال مفتوحاً من المواسم السابقة:", "Still open from earlier seasons:") + "</span>" + before.map(function (q) { return q.vaccines.map(function (id) { var v = A.vac(id); return '<a class="sticker" style="--bg:' + v.bg + '" href="' + link(id) + '">' + A.short(T(v.name)) + "</a>"; }).join(""); }).join("") + "</div>" : "") +
        (nx ? '<a class="nextup" href="' + link("year") + '"><b>' + L("الموسم القادم: ", "Next season: ") + T(nx.s.name) + "</b><span>" + L("يفتح يوم " + A.fmtDate(nx.from) + "، بعد " + A.daysTo(nx.from) + " يوماً: ", "Opens on " + A.fmtDate(nx.from) + ", in " + A.daysTo(nx.from) + " days: ") + nx.vaccines.map(function (id) { return A.short(T(A.vac(id).name)); }).join(L(" و", " and ")) + "</span></a>" : "") +
        "</div></section>" : "") +

      '<section class="band folk"><div class="wrap split"><div class="stack"><h2>' + L("مئة شخص من حيّنا", "One hundred people from our neighbourhood") + "</h2><p>" +
      L("كل من يأخذ المطعوم يحمي نفسه، ويسدّ طريق العدوى عن جاره الذي لا يستطيع أخذه: رضيع لم يبلغ عمر الجرعة، أو مريض ضعيف المناعة.", "Everyone who is vaccinated protects themselves and blocks the path of infection to a neighbour who cannot be: a baby too young for the dose, or a patient with weakened immunity.") +
      '</p><p id="hf-msg" aria-live="polite"></p><label class="sr" for="hf-range">' + L("نسبة من أخذوا المطعوم", "Share of people vaccinated") + '</label><input id="hf-range" type="range" min="60" max="100" step="1" value="95" data-input="herofield"><span class="small">' + L("حرّك المؤشر لترى ما يحدث حين تنخفض النسبة.", "Move the slider to see what happens when coverage falls.") + '</span></div><figure class="commune">' + fieldHTML() + "</figure></div></section>" +

      '<section class="band"><div class="wrap"><h2>' + L("أربعة مواسم على مدار 2027", "Four seasons through 2027") + "</h2><p>" + L("تفتح كل حملة في موعدها وتبقى مفتوحة بعده، فتجد في نهاية السنة المطاعيم الثمانية كلها.", "Each campaign opens on its date and stays open afterwards, so by the end of the year all eight vaccines are here.") + "</p>" + trackHTML() +
      "<h2>" + L("إلى أين تريد أن تذهب؟", "Where would you like to go?") + "</h2>" + goHTML() + "</div></section>" +

      '<section class="band tint"><div class="wrap split"><div class="stack"><h2>' + L("اجمع أختام بطاقة الوعي", "Collect the stamps on your awareness card") + "</h2><p>" + L("ثمانية مطاعيم، وسؤال واحد عن كل مطعوم. ختمان جديدان مع كل موسم، والبطاقة المكتملة في نهاية السنة تستحق المشاركة.", "Eight vaccines and one question on each. Two new stamps every season, and a full card at the end of the year is worth sharing.") + '</p><div id="install-slot"></div></div>' + A.cardHTML() + "</div></section>" +

      '<section class="band"><div class="wrap two"><div class="stack"><h2>' + L("تعهّد بخطوة واحدة", "Pledge one step") + '</h2><div class="opts" id="pledges">' +
      pledges.map(function (t, i) { return '<button class="opt' + (pl === i ? " ok" : "") + '" data-act="pledge" data-i="' + i + '">' + T(t) + "</button>"; }).join("") + '</div><p class="small muted" id="pledge-msg">' + (pl === null ? "" : L("سُجّل تعهدك على هذا الجهاز. شكراً لك.", "Your pledge is saved on this device. Thank you.")) + "</p></div>" +
      '<div class="stack"><h2>' + L("قل لنا رأيك وخذ خلاصتك", "Tell us what you think and take your summary") + "</h2><p>" + L("دقيقة واحدة: خمسة أسئلة قصيرة بلا اسم ولا رقم هاتف، ثم بطاقة فيها أهم ما يلزمك لتأخذها إلى البيت أو ترسلها إلى أهلك.", "One minute: five short questions with no name or phone number, then a card with what matters most for you, to take home or send to your family.") + '</p><div class="row"><a class="btn go" href="' + link("feedback") + '">' + icon("feedback") + L("ابدأ الآن", "Start now") + "</a></div>" +
      '<div class="note y"><b>' + L("جديد البرنامج الوطني للتطعيم", "New in the national immunisation programme") + "</b><p>" +
      L("دخل مطعوم المكورات الرئوية (PCV13) البرنامج في 20 أيلول 2025 للمواليد من 1 كانون الثاني 2025، ودخل مطعوم جدري الماء في نيسان 2026 ليصبح المطعوم الرابع عشر.", "The pneumococcal vaccine (PCV13) joined the programme on 20 September 2025 for children born from 1 January 2025, and the varicella vaccine joined in April 2026 as the fourteenth vaccine.") + refs(["moh-pcv-25", "moh-var-26"]) + "</p></div></div></div></section>" +

      '<section class="band tint"><div class="wrap"><h2>' + L("طلبة التخصصات الصحية يقودون الحملة", "Healthcare students lead the campaign") + "</h2><p>" +
      L("في كل موسم " + (rules.teamsPerSeason || 10) + " فرق من طلبة التخصصات الصحية: نواتها طلبة الصيدلة، ومعهم طلبة التمريض والطب وتخصصات أخرى مثل الطب البيطري عند الحاجة. يتدرب الطلبة في ورشة «المهني الصحي على وسائل التواصل»، ثم يصنع كل فريق فيلماً قصيراً كل شهر، مدته دقيقة أو أقل. يراجع أعضاء هيئة التدريس الأفلام، ويُنشر أفضلها على قنوات الحملة.", "Each season has " + (rules.teamsPerSeason || 10) + " teams of healthcare students: pharmacy students at the core, joined by nursing and medical students and others, such as veterinary medicine, where needed. They train in the Health Professional on Social Media workshop, then each team makes one reel a month, a minute or less. Faculty review the reels, and the best are published on the campaign channels.") +
      '</p><div class="row"><a class="btn" href="' + link("teams") + '">' + L("خطة الأفلام ولوحة الفرق", "Reels plan and teams board") + '</a><a class="btn line" href="' + link("workshop") + '">' + L("برنامج الورشة وأدواتها", "Workshop programme and tools") + "</a></div></div></section>";
  };
  DW.after.home = function () {
    paintField(95); if (DW.installSlot) DW.installSlot();
    qsa(".ofig img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    /* Dr Omar greets the visitor once */
    setTimeout(function () { if (DW.omarGesture && A.route() === A.homeId()) DW.omarGesture("wave", 2300); }, 1100);
  };

  /* =============================== THE YEAR =============================== */
  DW.titles.year = function () { return L("مواسم الحملة", "The seasons of the campaign"); };
  DW.pages.year = function () {
    var rules = DW.reelRules || {}, tools = "";
    if (A.previewOn || A.review) {
      tools = '<div class="note y noprint"><b>' + L("للمراجعين", "For reviewers") + "</b><p>" + L("اعرض الموقع كما سيكون في أول كل موسم، أو افتح المواسم كلها دفعة واحدة:", "See the site as it will be on the first day of each season, or open every season at once:") + '</p><div class="row">' +
        A.QS.map(function (q) { return '<button class="chip" data-act="rv-set" data-go="home" data-date="' + C.quarters[q.n - 1].from + '">' + A.fmtDate(q.from) + "</button>"; }).join("") + '<button class="chip" data-act="rv-set" data-all="1">' + L("كل المواسم مفتوحة", "Every season open") + '</button><button class="chip" data-act="rv-set">' + L("العرض العادي", "Normal view") + "</button></div></div>";
    }
    return '<section class="band first"><div class="wrap"><h1>' + L("مواسم الحملة", "The seasons of the campaign") + '</h1><p class="lead">' +
      L("أربع حملات على مدار 2027، في كل واحدة مطعومان اختيرا لموسمهما ولمن يحتاجهما فيه. تفتح كل حملة في موعدها وتبقى مفتوحة حتى نهاية السنة.", "Four campaigns through 2027, each with two vaccines chosen for the season and for the people who need them then. Each campaign opens on its date and stays open until the end of the year.") + "</p>" + tools +
      A.QS.map(function (q) {
        var st = stateOf(q), s = q.s;
        return '<section class="season ' + st + '" id="s-' + q.id + '"><header><span class="qn">' + q.n + '</span><div><h2>' + T(s.name) + '</h2><span class="small">' + A.fmtDate(q.from) + L(" إلى ", " to ") + A.fmtDate(q.to) + '</span></div><span class="stamp' + (st === "shut" ? " no" : "") + '">' + (st === "shut" ? L("قريباً", "Soon") : st === "now" ? L("الآن", "Now") : L("مفتوح", "Open")) + "</span></header>" +
          "<p>" + T(s.line) + '</p><p class="small"><b>' + L("لمن: ", "For: ") + "</b>" + T(s.who) + '</p><div class="two">' +
          q.vaccines.map(function (id) { var v = A.vac(id), open = A.isOpen(id); return '<a class="tile" style="--deep:' + v.deep + '" href="' + link(id) + '"><div class="row">' + pict(id) + "<b>" + A.nameHTML(T(v.vac)) + "</b></div><span>" + T(v.tag) + '</span><span class="small">' + (open ? L("افتح النشرة والفيلم", "Open the leaflet and the film") : A.lockNote(id)) + "</span></a>"; }).join("") + "</div>" +
          (s.hooks && s.hooks.length ? '<ul class="hooks">' + s.hooks.map(function (h) { var d = A.parseDate(h.d); return "<li><b>" + (h.approx ? L("نحو ", "About ") : "") + A.fmtDay(d) + "</b><span>" + T(h.t) + (h.approx ? ' <i class="small">' + L("(موعد متوقع)", "(expected date)") + "</i>" : "") + (h.recap ? ' <i class="small">' + L("(تذكير بحملة سابقة ما زالت مفتوحة)", "(a reminder of an earlier campaign that is still open)") + "</i>" : "") + "</span></li>"; }).join("") + "</ul>" : "") +
          '<p class="small muted">' + L("أفلام الطلبة في هذا الموسم: " + (rules.madePerMonth || 10) + " أفلام تُصنع كل شهر، ويُنشر أفضل " + (rules.publishMin || 4) + " إلى " + (rules.publishMax || 6) + " منها.", "Student reels this season: " + (rules.madePerMonth || 10) + " are made each month, and the best " + (rules.publishMin || 4) + " to " + (rules.publishMax || 6) + " are published.") + ' <a href="' + link("teams") + '">' + L("خطة الأفلام", "The reels plan") + "</a></p></section>";
      }).join("") +
      '<div class="row"><a class="btn" href="' + link("omar") + '">' + icon("omar") + L("اسأل د. عمر", "Ask Dr Omar") + '</a><a class="btn line" href="' + link("checker") + '">' + L("أي المطاعيم أسأل عنها؟", "Which vaccines should I ask about?") + "</a></div></div></section>";
  };

  /* =============================== FEEDBACK AND THE TAKE-HOME SUMMARY =============================== */
  DW.titles.feedback = function () { return L("رأيك وخلاصتك", "Your feedback and summary"); };
  var FROM = [["qr", { ar: "رمز QR على بروشور أو ملصق", en: "A QR code on a brochure or poster" }], ["social", { ar: "وسائل التواصل", en: "Social media" }], ["pharmacy", { ar: "صيدلية", en: "A pharmacy" }], ["uni", { ar: "الجامعة", en: "The university" }], ["friend", { ar: "قريب أو صديق", en: "A relative or friend" }], ["other", { ar: "غير ذلك", en: "Something else" }]];
  var OMAR = [["yes", { ar: "سألته وأجابني", en: "I asked and he answered" }], ["part", { ar: "سألته ولم أجد جوابي", en: "I asked and did not find my answer" }], ["no", { ar: "لم أسأله", en: "I did not ask him" }]];
  var STEP = [["ask", { ar: "سأسأل الصيدلاني أو الطبيب", en: "I will ask the pharmacist or doctor" }], ["card", { ar: "سأراجع بطاقة مطاعيم أطفالي", en: "I will check my children's vaccination card" }], ["take", { ar: "سآخذ المطعوم أو أحجز موعداً", en: "I will have the vaccine or book a visit" }], ["share", { ar: "سأشارك معلومة مع عائلتي", en: "I will share a fact with my family" }], ["none", { ar: "لا شيء الآن", en: "Nothing for now" }]];
  function label(list, k) { var x = list.filter(function (i) { return i[0] === k; })[0]; return x ? T(x[1]) : ""; }
  function radios(name, list, val) { return '<div class="pick" role="radiogroup">' + list.map(function (i) { return '<label><input type="radio" name="' + name + '" value="' + i[0] + '"' + (val === i[0] ? " checked" : "") + "><span>" + T(i[1]) + "</span></label>"; }).join("") + "</div>"; }
  function dayKey() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function takeData() {
    var cs = A.currentSeason(), fb = store.get("dw-fb", {}), log = store.get("dw-omar-log", []).slice(-3);
    return { cs: cs, two: cs ? cs.vaccines.map(A.vac) : [], fb: fb, log: log };
  }
  function takeText(d) {
    var t = [L("خلاصتي من «جرعة وعي»", "My summary from A Dose of Awareness") + (d.cs ? L("، موسم ", ", season: ") + T(d.cs.s.name) : "")];
    d.two.forEach(function (v) { t.push("• " + T(v.vac) + ": " + T(v.tag) + ". " + (v.plain ? T(v.plain) + " " : "") + L("الخطوة: ", "The step: ") + T(v.cta) + "."); });
    d.log.forEach(function (m) { t.push(L("سألت: ", "I asked: ") + m.q + "\n" + m.a); });
    if (d.fb.keep) t.push(L("أهم ما أحمله معي: ", "What I take with me: ") + d.fb.keep);
    if (d.fb.step && d.fb.step !== "none") t.push(L("خطوتي: ", "My step: ") + label(STEP, d.fb.step));
    t.push(L("المعلومات للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني.", "This information is for awareness and does not replace advice from your doctor or pharmacist."));
    t.push((C.siteUrl || location.href.split(/[?#]/)[0]) + " " + T(C.hashtag));
    return t.join("\n\n");
  }
  function takeHTML() {
    var d = takeData(), txt = takeText(d);
    return '<div class="take" id="take"><header><b>' + L("خلاصتك من «جرعة وعي»", "Your summary from A Dose of Awareness") + "</b><span>" + A.fmtDate(A.today()) + "</span></header>" +
      (d.cs ? '<p class="tseason">' + L("موسم ", "Season: ") + T(d.cs.s.name) + "</p>" : "") +
      d.two.map(function (v) { return '<div class="trow" style="--bg:' + v.bg + ";--deep:" + v.deep + '">' + pict(v.id) + "<div><b>" + A.nameHTML(T(v.vac)) + "</b><span>" + T(v.tag) + "</span>" + (v.plain ? "<span>" + esc(T(v.plain)) + "</span>" : "") + "<span>" + L("الخطوة: ", "The step: ") + T(v.cta) + "</span></div></div>"; }).join("") +
      (d.log.length ? '<div class="tsec"><b>' + L("ما سألت عنه د. عمر", "What you asked Dr Omar") + "</b>" + d.log.map(function (m) { return '<p><span class="tq">' + esc(m.q) + "</span>" + esc(m.a) + "</p>"; }).join("") + (DW.omarRecord && DW.omarRecord.kept() ? '<p class="noprint"><a href="' + link("record") + '">' + L("خلاصة محادثتك كاملة مع مصادرها", "The full summary of your conversation, with its sources") + "</a></p>" : "") + "</div>" : "") +
      (d.fb.keep ? '<div class="tsec"><b>' + L("أهم ما تحمله معك", "What you take with you") + "</b><p>" + esc(d.fb.keep) + "</p></div>" : "") +
      (d.fb.step && d.fb.step !== "none" ? '<div class="tsec"><b>' + L("خطوتك", "Your step") + "</b><p>" + label(STEP, d.fb.step) + "</p></div>" : "") +
      '<footer><span>' + L("المعلومات للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني. كل معلومة في الموقع موثّقة بمصدرها.", "This information is for awareness and does not replace advice from your doctor or pharmacist. Every fact on the site carries its source.") + "</span><span>" + T(C.campaign) + " " + T(C.hashtag) + "</span></footer></div>" +
      '<div class="row noprint"><a class="btn go" href="https://wa.me/?text=' + encodeURIComponent(txt) + '" target="_blank" rel="noopener">' + L("أرسلها عبر واتساب", "Send it on WhatsApp") + '</a><button class="btn line" data-act="fb-copy">' + L("انسخ النص", "Copy the text") + "</button>" + (A.framed ? "" : '<button class="btn line" data-act="fb-print">' + L("اطبع أو احفظ PDF", "Print or save as PDF") + "</button>") + '<button class="btn line" data-act="fb-clear">' + L("امسح خلاصتي من هذا الجهاز", "Clear my summary from this device") + "</button></div>";
  }
  function formHTML(fb) {
    return '<form class="tool fbform" id="fb-form" novalidate><div class="q"><b>1. ' + L("من أين عرفت بالحملة؟", "How did you hear about the campaign?") + "</b>" + radios("from", FROM, fb.from) + "</div>" +
      '<div class="q"><b>2. ' + L("ما مدى وضوح المعلومات؟", "How clear was the information?") + '</b><div class="pick scale" role="radiogroup">' + [1, 2, 3, 4, 5].map(function (n) { return '<label><input type="radio" name="clear" value="' + n + '"' + (+fb.clear === n ? " checked" : "") + "><span>" + n + "</span></label>"; }).join("") + '</div><span class="small muted">' + L("1 غير واضحة، 5 واضحة جداً", "1 not clear, 5 very clear") + "</span></div>" +
      '<div class="q"><b>3. ' + L("هل سألت د. عمر؟", "Did you ask Dr Omar?") + "</b>" + radios("omar", OMAR, fb.omar) + "</div>" +
      '<div class="q"><b>4. ' + L("ما الخطوة التي ستفعلها بعد هذه الزيارة؟", "What step will you take after this visit?") + "</b>" + radios("step", STEP, fb.step) + "</div>" +
      '<label class="field q" for="fb-keep">5. ' + L("ما أهم معلومة ستحملها معك إلى البيت؟ (اختياري)", "What is the most important thing you will take home? (optional)") + '<textarea id="fb-keep" rows="2" maxlength="200">' + esc(fb.keep || "") + "</textarea></label>" +
      '<label class="field q" for="fb-miss">' + L("هل بحثت عن شيء ولم تجده؟ (اختياري)", "Was there something you looked for and did not find? (optional)") + '<textarea id="fb-miss" rows="2" maxlength="200">' + esc(fb.miss || "") + "</textarea></label>" +
      '<p class="small muted">' + L("لا نطلب اسماً ولا رقم هاتف. لا تكتب معلومات شخصية أو صحية عنك في الخانتين.", "We ask for no name or phone number. Please do not write personal or health details about yourself in the two boxes.") + '</p><div class="row"><button type="submit" class="btn go">' + L("أرسل رأيي واعرض خلاصتي", "Send my feedback and show my summary") + '</button><button type="button" class="btn line" data-act="fb-skip">' + L("اعرض خلاصتي دون إرسال", "Show my summary without sending") + '</button></div><div class="out" id="fb-out" role="status"></div></form>';
  }
  DW.pages.feedback = function () {
    var fb = store.get("dw-fb", {}), done = fb.day === dayKey();
    return '<section class="band first"><div class="wrap"><h1 class="noprint">' + L("رأيك وخلاصتك", "Your feedback and summary") + '</h1><p class="lead noprint">' + L("دقيقة واحدة: قل لنا رأيك، وخذ معك خلاصة ما يهمّك إلى البيت.", "One minute: tell us what you think, and take home a summary of what matters to you.") + '</p><div id="fb-area">' +
      (done ? '<p class="fb noprint"><b>' + L("وصل رأيك، شكراً لك.", "Your feedback has arrived. Thank you.") + '</b> <button class="chip" data-act="fb-again">' + L("عدّل إجاباتي", "Change my answers") + "</button></p>" + takeHTML() : formHTML(fb)) + "</div></div></section>";
  };
  function val(name) { var el = qs('#fb-form input[name="' + name + '"]:checked'); return el ? el.value : ""; }
  function show(sent) {
    var a = qs("#fb-area"); if (!a) return;
    a.innerHTML = (sent ? '<p class="fb noprint"><b>' + L("وصل رأيك، شكراً لك.", "Your feedback has arrived. Thank you.") + "</b></p>" : "") + takeHTML();
    try { a.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
  }
  DW.after.feedback = function () {
    var f = qs("#fb-form"); if (!f) return;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = { from: val("from"), clear: +val("clear") || 0, omar: val("omar"), step: val("step"), keep: (qs("#fb-keep").value || "").trim().slice(0, 200), miss: (qs("#fb-miss").value || "").trim().slice(0, 200) };
      if (!d.clear || !d.step) { out("fb-out", L("أجب عن السؤالين 2 و4 على الأقل.", "Please answer at least questions 2 and 4.")); return; }
      d.day = dayKey(); store.set("dw-fb", d);
      var cs = A.currentSeason(), body = { season: cs ? cs.id : "", lang: A.lang(), from: d.from, clear: d.clear, omar: d.omar, step: d.step, keep: d.keep, miss: d.miss, day: d.day };
      A.send("feedback", { clear: d.clear, step: d.step, omar: d.omar, src: d.from });
      A.apiRoot().then(function (b) {
        if (b) { A.apiPost("feedback", body); return; }
        if (C.feedbackUrl) { try { fetch(C.feedbackUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) }).catch(function () {}); } catch (e2) {} }
      });
      if (DW.kit && d.step !== "none") DW.kit.toast(L("شكراً. خلاصتك جاهزة.", "Thank you. Your summary is ready."));
      show(true);
    });
  };
  DW.acts["fb-skip"] = function () { show(false); };
  DW.acts["fb-again"] = function () { var fb = store.get("dw-fb", {}); fb.day = ""; store.set("dw-fb", fb); A.render(true); };
  DW.acts["fb-print"] = function () { window.print(); };
  DW.acts["fb-clear"] = function () { store.set("dw-fb", {}); store.set("dw-omar-log", []); A.render(true); };
  DW.acts["fb-copy"] = function (el) {
    try { navigator.clipboard.writeText(takeText(takeData())).then(function () { el.textContent = L("نُسخ النص", "Text copied"); }, function () {}); } catch (e) {}
  };
})();
