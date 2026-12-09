/* A Dose of Awareness: one app, two doctors. This file holds the page "Choose your doctor", the page of each doctor,
   and the small rule by which Dr Omar points a question to Dr Salma. The addresses and the social links are settings
   (config.js, "doctors"). The doctor picked last is remembered on the device only, under the name "dw.doctor".
   In the Dr Omar edition (edition.js) only his page is drawn here, without the choice, Dr Salma or the hand-over. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, A = DW.app, O = DW.omar || {}, CO = C.omar || {};
  var L = A.L, T = A.T, esc = A.esc, link = A.link, icon = A.icon;
  var D = C.doctors || {}, KEY = "dw.doctor", mem = "";
  var SET = { omar: D.omar || {}, salma: D.salma || {} };
  var solo = !!A.solo, carry = DW.edition && DW.edition.href ? DW.edition.href : function (u) { return u; };

  /* ---------- the doctor picked last ---------- */
  function setDoctor(id) { if (id !== "omar" && id !== "salma") return; mem = id; try { window.localStorage.setItem(KEY, id); } catch (e) {} }
  function lastDoctor() { var v = ""; try { v = window.localStorage.getItem(KEY) || ""; } catch (e) {} v = String(v || mem).replace(/"/g, ""); return v === "omar" || v === "salma" ? v : ""; }

  /* ---------- addresses ---------- */
  /* The address of a doctor's page, ready to stand inside href="...". The language goes with it, and so does the app view.
     Where the site is shown inside another page, a doctor opens in a tab of their own. */
  function room(id, extra) {
    var base = SET[id].room || (id === "omar" ? "omar.html" : "dr-salma/public/index.html"), q = "?lang=" + A.lang();
    if (id === "salma") q += "&solo=0"; /* opened from this app she is inside it, even if this tab once opened her own app */
    if (/[?&]app=1/.test(location.search)) q += "&app=1";
    return esc(carry(base + q + (extra || ""))) + (A.embed ? '" target="_blank" rel="noopener' : "");
  }
  function ask(id, e) {
    if (id === "omar") return room(id, e.v ? "#omar?v=" + e.v : "");
    return room(id, SET.salma.ask ? "&" + encodeURIComponent(SET.salma.ask) + "=" + encodeURIComponent(e.t) : "");
  }
  function open(id) { return ' data-act="doc-open" data-doc="' + id + '"'; }

  /* ---------- who they are ---------- */
  function nameOf(id) { return id === "omar" ? T(CO.name) : T(SET.salma.name || { ar: "د. سلمى", en: "Dr Salma" }); }
  function roleOf(id) { return id === "omar" ? T(CO.role) : T(SET.salma.role || { ar: "مثقِّفتك الصحية الافتراضية", en: "Your virtual health educator" }); }
  function scope(id) { return id === "omar" ? L("المطاعيم للجميع", "Vaccines for everyone") : L("صحة المرأة والطفل", "Women's and children's health"); }
  function count() {
    var n = (DW.vaccines || []).length, ar = { 6: "الستة", 7: "السبعة", 8: "الثمانية", 9: "التسعة", 10: "العشرة" }, en = { 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten" };
    return { ar: ar[n] ? " " + ar[n] : "", en: en[n] ? " " + en[n] : "" };
  }
  function scopeLine(id) {
    var c = count();
    return id === "omar" ? L("مطاعيم الحملة" + c.ar + " لكل الأعمار، ومطاعيم السفر والحج.", "The campaign's" + c.en + " vaccines for all ages, and vaccines for travel and Hajj.")
      : L("رعاية الحمل، والأدوية في الحمل والرضاعة، وصحة المرأة، ورعاية الأطفال، ومطاعيم الأم والطفل.", "Pregnancy care, medicines in pregnancy and breastfeeding, women's health, caring for children, and vaccines for mother and child.");
  }
  function askLabel(id) { return id === "omar" ? L("اسأل د. عمر", "Ask Dr Omar") : L("اسأل د. سلمى", "Ask Dr Salma"); }
  function face(id, cls) {
    var alt = esc(id === "omar" ? L("د. عمر، شخصية مرسومة", "Dr Omar, a drawn character") : L("د. سلمى، شخصية مرسومة", "Dr Salma, a drawn character"));
    return '<span class="doc-face' + (cls ? " " + cls : "") + '">' + (id === "omar"
      ? '<picture><source type="image/webp" srcset="assets/img/dr-omar.webp 1x, assets/img/dr-omar@2x.webp 2x"><img src="assets/img/dr-omar.png" srcset="assets/img/dr-omar.png 1x, assets/img/dr-omar@2x.png 2x" width="512" height="512" alt="' + alt + '" decoding="async"></picture>'
      : cls === "sm" ? '<picture><source type="image/webp" srcset="assets/img/dr-salma.webp"><img src="assets/img/dr-salma.png" width="512" height="512" alt="' + alt + '" decoding="async"></picture>' /* a small face: the 512 px picture is sharp enough at any screen density */
      : '<picture><source type="image/webp" srcset="assets/img/dr-salma.webp 1x, assets/img/dr-salma@2x.webp 2x"><img src="assets/img/dr-salma.png" srcset="assets/img/dr-salma.png 1x, assets/img/dr-salma@2x.png 2x" width="512" height="512" alt="' + alt + '" decoding="async"></picture>') + "</span>";
  }
  /* Three questions to try. Dr Omar's first two follow the open season, and his page starts on that vaccine. */
  function examples(id) {
    if (id === "salma") return [
      { t: L("أي مسكّن يناسب الحامل؟", "Which pain reliever suits pregnancy?") },
      { t: L("ماذا أفعل إذا ارتفعت حرارة طفلي؟", "What do I do when my child has a fever?") },
      { t: L("كيف أخفّف ألم الدورة الشهرية؟", "How can I ease period pain?") }];
    var cs = A.currentSeason(), out = (cs ? cs.vaccines : []).slice(0, 2).map(function (v) {
      var x = A.vac(v), n = A.short(T(x.vac));
      return { v: v, t: L("احكيلي عن " + n, "Tell me about the " + A.lc(n)) };
    });
    out.push({ t: L("أي مطعوم يلزمني قبل العمرة أو الحج؟", "Which vaccine do I need before Umrah or Hajj?") });
    return out;
  }

  /* =============================== CHOOSE YOUR DOCTOR =============================== */
  DW.titles.doctors = function () { return L("اختر طبيبك", "Choose your doctor"); };
  function card(id, last) {
    return '<article class="doc doc-' + id + (last === id ? " last" : "") + '" id="doc-' + id + '">' +
      (last === id ? '<span class="doc-last">' + L("آخر زيارة", "Last visited") + "</span>" : "") +
      '<div class="doc-top">' + face(id) + '<div class="doc-id"><h2>' + nameOf(id) + "</h2></div></div>" +
      '<div class="doc-body"><p class="doc-scope"><b>' + scope(id) + "</b>" + scopeLine(id) + "</p>" +
      '<div class="doc-try"><span class="small">' + L("أسئلة للتجربة", "Questions to try") + "</span>" +
      examples(id).map(function (e) { return '<a class="doc-q" href="' + ask(id, e) + '"' + open(id) + '><i aria-hidden="true">' + L("؟", "?") + "</i><span>" + esc(e.t) + "</span></a>"; }).join("") + "</div>" +
      '<div class="doc-go"><a class="btn big doc-btn" href="' + room(id) + '"' + open(id) + ">" + icon("omar") + askLabel(id) + "</a>" +
      '<a class="doc-more" href="' + link("about-" + id) + '">' + (id === "omar" ? L("من هو د. عمر؟", "Who is Dr Omar?") : L("من هي د. سلمى؟", "Who is Dr Salma?")) + "</a></div></div></article>";
  }
  DW.pages.doctors = function () {
    var last = lastDoctor();
    return '<section class="docs"><div class="docs-band"><div class="wrap"><span class="docs-eye">' + L("تطبيق واحد، طبيبان", "One app, two doctors") + "</span><h1>" + DW.titles.doctors() + '</h1><p class="lead">' +
      L("في «" + T(A.appName || C.campaign) + "» طبيبان افتراضيان يعملان بالذكاء الاصطناعي. لكل منهما مجاله، فاختر الأقرب إلى سؤالك.", T(A.appName || C.campaign) + " has two virtual doctors, both run by AI. Each has a field of their own, so choose the one closer to your question.") +
      '</p></div></div><div class="wrap"><div class="docs-grid">' + card("omar", last) + card("salma", last) + '</div><p class="docs-note">' +
      L("د. عمر لأسئلة المطاعيم من كل الناس، ود. سلمى لصحة المرأة والطفل، وكلاهما يجيب من معلومات يراجعها مختصون ويكتب المصدر تحت كل إجابة.", "Dr Omar is for vaccine questions from everyone and Dr Salma is for women's and children's health, and both answer from information that specialists review, with the source written under every answer.") +
      '</p><p class="small docs-limit">' + L("معلوماتهما للتوعية، ولا يشخّص أي منهما حالة ولا يصف علاجاً. في الطوارئ في الأردن اتصل بالرقم 911.", "Their information is for awareness, and neither of them diagnoses or prescribes. In an emergency in Jordan call 911.") + "</p></div></section>";
  };
  DW.acts["doc-open"] = function (el) { setDoctor(el.getAttribute("data-doc")); };

  /* =============================== THE PAGE OF EACH DOCTOR =============================== */
  DW.titles["about-omar"] = function () { return L("من هو د. عمر؟", "About Dr Omar"); };
  DW.titles["about-salma"] = function () { return L("من هي د. سلمى؟", "About Dr Salma"); };
  var NETS = [["instagram", "إنستغرام", "Instagram"], ["facebook", "فيسبوك", "Facebook"], ["youtube", "يوتيوب", "YouTube"], ["tiktok", "تيك توك", "TikTok"], ["x", "إكس", "X"], ["whatsapp", "واتساب", "WhatsApp"]];
  /* Only full links that start with https:// are shown. A page that does not exist yet stays hidden. */
  function socialHTML(id) {
    var s = SET[id].social || {}, list = NETS.filter(function (n) { return /^https:\/\/\S+$/i.test(String(s[n[0]] || "").trim()); });
    if (!list.length) return "";
    return '<section class="dsec dfollow" id="follow"><h2>' + (id === "omar" ? L("تابع د. عمر", "Follow Dr Omar") : L("تابع د. سلمى", "Follow Dr Salma")) + '</h2><div class="row">' +
      list.map(function (n) { return '<a class="btn line" data-net="' + n[0] + '" href="' + esc(String(s[n[0]]).trim()) + '" target="_blank" rel="noopener">' + L(n[1], n[2]) + "</a>"; }).join("") + "</div></section>";
  }
  function peopleHTML() {
    return '<div class="people">' + (C.people || []).map(function (x) { return '<div class="person"><span>' + T(x.role) + "</span><b>" + T(x.name) + "</b><span>" + T(x.title) + "</span></div>"; }).join("") + "</div>";
  }
  function list(items, cls) { return '<ul class="clean' + (cls ? " " + cls : "") + '">' + items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>"; }
  function aboutPage(id, x) {
    var other = id === "omar" ? "salma" : "omar", both = !solo;
    return '<div class="dabout doc-' + id + '"><section class="dhero"><div class="wrap">' + face(id, "big") + '<div class="stack"><div class="dname"><h1>' + nameOf(id) + '</h1></div><span class="drole">' + roleOf(id) + '</span><p class="lead"><b>' + scope(id) + ".</b> " + x.tag + '</p><div class="row"><a class="btn big doc-btn" href="' + room(id) + '"' + open(id) + ">" + icon("omar") + askLabel(id) + "</a>" + (both ? '<a class="btn line big" href="' + link("doctors") + '">' + L("اختر طبيبك", "Choose your doctor") + "</a>" : "") + "</div></div></div></section>" +
      '<div class="wrap dgrid">' +
      '<section class="dsec wide" id="who"><h2>' + x.whoH + "</h2><p>" + x.who + "</p></section>" +
      '<section class="dsec" id="ask"><h2>' + x.askH + "</h2>" + list(x.ask, "yes") + "</section>" +
      '<section class="dsec" id="not"><h2>' + x.notH + "</h2>" + list(x.not, "no") + (both ? '<p class="dturn doc-' + other + '"><a class="btn line" href="' + room(other) + '"' + open(other) + ">" + askLabel(other) + '</a><a class="small" href="' + link("about-" + other) + '">' + (other === "omar" ? L("من هو د. عمر؟", "Who is Dr Omar?") : L("من هي د. سلمى؟", "Who is Dr Salma?")) + "</a></p>" : "") + "</section>" +
      '<section class="dsec wide" id="how"><h2>' + x.howH + "</h2>" + list(x.how) + "</section>" +
      '<section class="dsec" id="limits"><h2>' + x.limH + "</h2><p>" + x.lim + '</p><p class="d911"><b>' + L("في الطوارئ في الأردن: اتصل بالرقم 911.", "In an emergency in Jordan: call 911.") + "</b></p></section>" +
      '<section class="dsec" id="languages"><h2>' + L("اللغات", "Languages") + "</h2><p>" + x.langs + "</p></section>" +
      '<section class="dsec wide" id="behind"><h2>' + L("من يقف خلف الحملة؟", "Who stands behind the campaign?") + "</h2><p>" +
      L("«جرعة وعي» حملة توعية رقمية يقودها طلبة التخصصات الصحية في الجامعة الأردنية، مع مركز الأمراض المعدية والمطاعيم.", "A Dose of Awareness is a digital awareness campaign led by healthcare students of the University of Jordan, together with the Infectious Disease and Vaccine Center.") +
      "</p>" + peopleHTML() + '<p class="small"><a href="' + link("about") + '">' + L("عن الحملة والمصادر والخصوصية", "About the campaign, sources and privacy") + "</a></p></section>" +
      socialHTML(id) +
      '<section class="dsec wide dend"><div><b>' + x.end + '</b><span class="small">' + roleOf(id) + '</span></div><div class="row"><a class="btn big doc-btn" href="' + room(id) + '"' + open(id) + ">" + icon("omar") + askLabel(id) + "</a>" + (both ? '<a class="dback" href="' + link("doctors") + '">' + L("العودة إلى صفحة «اختر طبيبك»", "Back to Choose your doctor") + "</a>" : '<a class="dback" href="' + link(A.homeId()) + '">' + L("العودة إلى الرئيسية", "Back to the home page") + "</a>") + "</div></section></div></div>";
  }
  DW.pages["about-omar"] = function () {
    var names = (DW.vaccines || []).map(function (v) { var n = A.short(T(v.name)); return L(n, A.lc(n)); }).join(L("، ", ", "));
    return aboutPage("omar", {
      tag: L("رفيقك في أسئلة المطاعيم، لكل الأعمار.", "Your companion for vaccine questions, at every age."),
      whoH: L("من هو د. عمر؟", "Who is Dr Omar?"),
      who: L("د. عمر شخصية افتراضية مرسومة يشغّلها الذكاء الاصطناعي، ضمن حملة «جرعة وعي» في الجامعة الأردنية. ليس شخصاً حقيقياً، وليس طبيباً معالجاً ولا صيدلانياً. يشرح المطاعيم بلغة واضحة، ويذكر مصدر كل معلومة.", "Dr Omar is a drawn, virtual character run by AI, part of the campaign A Dose of Awareness at the University of Jordan. He is not a real person, and not a treating doctor or pharmacist. He explains vaccines in plain language and names the source of every statement."),
      askH: L("اسأله عن", "Ask him about"),
      ask: [L("مطاعيم الحملة: ", "The campaign's vaccines: ") + names + ".", L("من يحتاج كل مطعوم، وعدد جرعاته ومواعيدها.", "Who needs each vaccine, how many doses and when."), L("أين تجد المطعوم في الأردن، وكم سعره.", "Where to find the vaccine in Jordan, and what it costs."), L("مأمونية المطعوم، وما يُتوقَّع بعد الجرعة.", "How safe the vaccine is, and what to expect after a dose."), L("مطاعيم السفر والحج والعمرة.", "Vaccines for travel, Hajj and Umrah."), L("الإشاعات المتداولة عن المطاعيم وحقيقتها.", "Common rumours about vaccines, and the facts.")],
      notH: L("لا تسأله عن", "Not for him"),
      not: [L("تشخيص حالتك أو وصف علاج لك. هذا دور طبيبك أو الصيدلاني.", "A diagnosis of your condition or a treatment for you. That is for your doctor or pharmacist."), L("الحالات الطارئة. اتصل بالرقم 911 فوراً.", "Emergencies. Call 911 at once."), solo ? L("رعاية الحمل والرضاعة وصحة المرأة ورعاية الأطفال في غير المطاعيم. اسأل عنها طبيبك أو الصيدلاني.", "Pregnancy care, breastfeeding, women's health and caring for children beyond vaccines. Ask your doctor or pharmacist about these.")
        : L("رعاية الحمل والرضاعة وصحة المرأة ورعاية الأطفال. هذه مجال د. سلمى.", "Pregnancy care, breastfeeding, women's health and caring for children. These are Dr Salma's field.")],
      howH: L("كيف تُصنع إجاباته وتُراجَع؟", "How his answers are made and reviewed"),
      how: [L("يجيب من نشرات الحملة التي يراجعها أعضاء هيئة التدريس قبل نشرها. آخر مراجعة: ", "He answers from the campaign leaflets, which faculty review before they are published. Last review: ") + A.fmtDate(A.parseDate(C.reviewed) || A.today()) + ".", L("مصدر كل معلومة مكتوب تحت الإجابة، ويمكنك فتحه.", "The source of every statement is written under the answer, and you can open it."), L("ما لا يجد له جواباً موثّقاً يقول فيه: لا أعرف.", "Where he finds no documented answer, he says: I do not know."), L("هو ذكاء اصطناعي وليس مختصاً سريرياً. والمحادثة الحيّة بصوته لا تبدأ إلا بعد موافقتك.", "He is an AI and not a clinician. The live spoken conversation starts only after you agree.")],
      limH: L("حدوده", "His limits"),
      lim: L("معلوماته للتوعية فقط، ولا تغني عن استشارة الطبيب أو الصيدلاني. لا يشخّص حالة ولا يصف علاجاً.", "His information is for awareness only and does not replace advice from your doctor or pharmacist. He does not diagnose or prescribe."),
      langs: L("العربية والإنجليزية. تتحدث معه بصوتك أو تكتب له، وتبدّل اللغة متى شئت.", "Arabic and English. You can speak to him or type, and change the language whenever you like."),
      end: L("عندك سؤال عن مطعوم؟", "A question about a vaccine?")
    });
  };
  DW.pages["about-salma"] = function () {
    return aboutPage("salma", {
      tag: L("لصحة المرأة والطفل، ولكل من يرعى طفلاً.", "For the health of women and children, and for everyone who looks after a child."),
      whoH: L("من هي د. سلمى؟", "Who is Dr Salma?"),
      who: L("د. سلمى مثقِّفة صحية افتراضية تعمل بالذكاء الاصطناعي، ضمن حملة «جرعة وعي» في الجامعة الأردنية. تقدّم نصائح تعليمية مسندة بالأدلة العلمية يراجعها مختصون، ولا تشخّص ولا تحلّ محلّ الطبيب أو القابلة أو الصيدلاني في حالة الشخص نفسه. تهتم بصحة المرأة والطفل، وتساعد الأمهات وكل من يرعى طفلاً.", "Dr Salma is a virtual health educator who works with artificial intelligence, part of the campaign A Dose of Awareness at the University of Jordan. She gives educational advice that is evidence-based and that specialists review. She does not diagnose, and she does not replace the doctor, midwife or pharmacist for a person's own case. She cares for the health of women and children, and helps mothers and everyone who looks after a child."),
      askH: L("اسألها عن", "Ask her about"),
      ask: [L("رعاية الحمل: زيارات المتابعة، والتغذية، والعلامات التي تستدعي مراجعة الطبيب.", "Pregnancy care: antenatal visits, nutrition, and the signs that need a doctor."), L("الأدوية في الحمل والرضاعة.", "Medicines in pregnancy and while breastfeeding."), L("صحة المرأة، مثل ألم الدورة الشهرية وتكيّس المبايض.", "Women's health, such as period pain and polycystic ovaries."), L("رعاية الأطفال في البيت، مثل التصرف عند ارتفاع حرارة الطفل.", "Caring for children at home, such as what to do when a child has a fever."), L("مطاعيم الأم والطفل ومواعيدها.", "Vaccines for mother and child, and when they are due."), L("الإشاعات الصحية المتداولة وحقيقتها.", "Common health rumours, and the facts.")],
      notH: L("لا تسألها عن", "Not for her"),
      not: [L("تشخيص حالتك أو حالة طفلك، أو وصف دواء أو تغيير جرعته. هذا دور الطبيب أو الصيدلاني.", "A diagnosis for you or your child, or prescribing a medicine or changing its dose. That is for the doctor or pharmacist."), L("الحالات الطارئة. اتصل بالرقم 911 فوراً.", "Emergencies. Call 911 at once."), L("مطاعيم السفر والحج والعمرة، ومطاعيم الكبار والطلبة. هذه مجال د. عمر.", "Vaccines for travel, Hajj and Umrah, and vaccines for adults and students. These are Dr Omar's field.")],
      howH: L("كيف تُصنع إجاباتها وتُراجَع؟", "How her answers are made and reviewed"),
      how: [L("تجيب من مكتبة معلومات صحية جُمعت من مصادر موثوقة، ويراجعها مختصون.", "She answers from a library of health information gathered from trusted sources, which specialists review."), L("الموضوع الذي لم يعتمده المختصون بعد يحمل علامة تقول إنه بانتظار مراجعتهم.", "A topic that specialists have not yet signed off carries a mark saying that it awaits their review."), L("مصدر كل معلومة مكتوب تحت الإجابة، ويمكنك فتحه.", "The source of every statement is written under the answer, and you can open it."), L("تعمل بالذكاء الاصطناعي وتقدّم نصائح تعليمية، ولا تفحص أحداً ولا تشخّص.", "She works with artificial intelligence and gives educational advice. She examines nobody and does not diagnose.")],
      limH: L("حدودها", "Her limits"),
      lim: L("معلوماتها للتوعية فقط، ولا تغني عن استشارة الطبيب أو الصيدلاني. لا تشخّص حالة ولا تصف علاجاً.", "Her information is for awareness only and does not replace advice from your doctor or pharmacist. She does not diagnose or prescribe."),
      langs: L("العربية والإنجليزية. تبدّل اللغة من صفحة المحادثة متى شئت.", "Arabic and English. You can change the language on the conversation page whenever you like."),
      end: L("عندك سؤال عن صحتك أو صحة طفلك؟", "A question about your health or your child's?")
    });
  };

  /* =============================== FROM DR OMAR TO DR SALMA ===============================
     A small rule on the device: a typed question about pregnancy care, breastfeeding, women's health or caring for a child
     gets one more line under Dr Omar's answer, with a button to Dr Salma. A question about a vaccine stays with him. */
  function norm(s) {
    return String(s || "").toLowerCase().replace(/[ً-ٰٟـ]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^ء-يa-z0-9\s']/g, " ").replace(/\s+/g, " ").trim();
  }
  var PRE = "(?:^| )(?:و|ف)?(?:ب|ل|ك)?(?:ال|ل)?", MINE = "(?:ي|ها|هم|ك|نا)?(?= |$)", MANY = "(?:ي|ها|هم|ك|نا|تي|ات|ين)?(?= |$)";
  function words(list, wide) { return new RegExp(PRE + "(?:" + list.map(norm).join("|") + ")" + (wide ? MANY : MINE)); }
  /* subjects that are Dr Salma's whatever else the question says */
  var HERS_AR = words(["رضاعة", "إرضاع", "أرضع", "مرضع", "مرضعة", "حليب", "فطام", "تسنين", "حفاض", "حفاضات", "وحام", "حيض", "طمث", "تكيس", "مهبل", "مهبلية", "نفاس", "إجهاض", "قيصرية", "مخاض", "فوليك",
    "الدورة الشهرية", "دورة شهرية", "دورتي", "ألم الدورة", "تأخر الدورة", "سن اليأس", "منع الحمل", "موانع الحمل", "تنظيم الأسرة", "متابعة الحمل", "مراجعات الحمل", "زيارات الحمل", "فحص الحمل", "اختبار الحمل", "غثيان الحمل", "تغذية الحامل", "أكل الحامل",
    "الطعام الصلب", "الأكل الصلب", "طعام طفلي", "أكل طفلي", "تغذية الطفل", "تغذية طفلي", "نوم الرضيع", "نوم طفلي", "وزن طفلي", "نمو طفلي", "نمو الطفل", "بعد الولادة", "حديث الولادة", "حديثي الولادة", "صحة المرأة"], true);
  var HERS_EN = /\b(?:breast ?fe(?:e|)d|breast ?milk|lactat|formula milk|infant formula|wean|solid foods?\b|solids\b|teething|napp(?:y|ies)\b|diapers?\b|morning sickness|antenatal|prenatal|folic|pregnancy test|(?:my|her|missed|late|heavy|painful|irregular) periods?\b|period (?:pains?|cramps?)\b|menstr|pcos\b|polycystic|menopaus|contracepti|birth control|family planning|vagin|pap (?:smear|test)|smear test|postpartum|postnatal|after (?:giving )?birth|miscarr|labou?r pains?|in labou?r\b|c section|caesarean|cesarean|bab(?:y|y's|ies) (?:sleep|weight|growth|food)|women'?s health)/;
  /* subjects that are hers only when the question is not about a vaccine: "is the flu vaccine safe in pregnancy?" stays with Dr Omar */
  var NEAR_AR = words(["حامل", "حمل", "حوامل", "حبلى", "طفل", "طفله", "طفلة", "طفلت", "أطفال", "رضيع", "رضيعة", "مولود", "مولودة", "ابني", "بنتي", "ابنتي", "أولادي", "صغيري", "بيبي", "مغص"]);
  var NEAR_EN = /\b(?:pregnan|bab(?:y|ies)\b|infants?\b|newborns?\b|toddlers?\b|child(?:ren)?\b|kids?\b|(?:my|our) (?:son|daughter)\b|colic)/;
  var VAC_EN = /\b(?:vaccin|immuni[sz]|shots?\b|jabs?\b|booster|hepatitis|liver\b|travel|hajj|umrah)/, VAC_AR = null;
  function vacAR() {
    if (VAC_AR) return VAC_AR;
    var w = ["مطعوم", "مطاعيم", "لقاح", "لقاحات", "تطعيم", "تطعيمات", "طعم", "طعوم", "إبرة", "حقنة", "كبد", "كبدي", "سفر", "مسافر", "مسافرة", "أسافر", "معتمر"], t = O.topics || {};
    Object.keys(t).forEach(function (v) { t[v].forEach(function (k) { if (/[\u0621-\u064A]/.test(k) && norm(k) !== "عمره") w.push(k); }); });
    VAC_AR = words(w, true);
    return VAC_AR;
  }
  function aboutVaccine(t) {
    if (VAC_EN.test(t) || vacAR().test(t)) return true;
    /* Umrah with its article or beside Hajj, so that "عمره" (his age) is not taken for it */
    if (/(?:^| )(?:و|ف)?(?:ب|ل)?(?:ال|ل)عمره(?= |$)/.test(t)) return true;
    var topics = O.topics || {};
    return Object.keys(topics).some(function (v) { return topics[v].some(function (k) { return /^[a-z0-9 ]+$/.test(k) && (" " + t + " ").indexOf(" " + k + " ") >= 0; }); });
  }
  function toSalma(q) {
    var t = norm(q); if (!t || solo) return false;
    if (HERS_AR.test(t) || HERS_EN.test(t)) return true;
    return (NEAR_AR.test(t) || NEAR_EN.test(t)) && !aboutVaccine(t);
  }
  /* The line and the button shown under Dr Omar's answer. */
  function handHTML() {
    if (solo) return "";
    return '<aside class="ohand doc-salma">' + face("salma", "sm") + "<p>" +
      L("سؤالك أقرب إلى مجال د. سلمى، زميلتي الافتراضية. هي تهتم بصحة المرأة والطفل.", "Your question is closer to the field of Dr Salma, my virtual colleague. She looks after women's and children's health.") +
      '</p><a class="btn doc-btn" href="' + room("salma") + '"' + open("salma") + ">" + askLabel("salma") + "</a></aside>";
  }
  /* The small control at the top of Dr Omar's page that leads back to the choice. */
  function switchHTML() {
    if (solo) return '<div class="oswitch"><a class="small" href="' + link("about-omar") + '">' + L("من هو د. عمر؟", "Who is Dr Omar?") + "</a></div>";
    return '<div class="oswitch"><a class="chip" href="' + link("doctors") + '"' + open("omar") + ">" + icon("doctors") + L("بدّل الطبيب", "Switch doctor") + '</a><a class="small" href="' + link("about-omar") + '">' + L("من هو د. عمر؟", "Who is Dr Omar?") + "</a></div>";
  }
  /* Dr Salma beside Dr Omar's badge on the home page. */
  function alsoHTML() {
    if (solo) return "";
    return '<a class="oalso doc-salma" href="' + room("salma") + '"' + open("salma") + ">" + face("salma", "sm") + "<span><b>" + nameOf("salma") + "</b><small>" + scope("salma") + "</small></span></a>";
  }

  DW.doctors = { room: room, open: open, set: setDoctor, last: lastDoctor, toSalma: toSalma, handHTML: handHTML, switchHTML: switchHTML, alsoHTML: alsoHTML, name: nameOf, scope: scope };
})();
