/* A Dose of Awareness: app modules, part two. Reels plan and student teams, workshop tools, certificates, about and sources. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, A = DW.app;
  var L = A.L, T = A.T, qs = A.qs, qsa = A.qsa, esc = A.esc, link = A.link, store = A.store;
  var R = DW.reelRules, tmQ = null;

  function tint(id) { var v = A.vac(id); return v ? "--bg:" + v.bg + ";--deep:" + v.deep : "--bg:#E6EEF7;--deep:#16264F"; }
  function crefs(ids) { return (ids || []).map(function (id) { var s = DW.csources[id]; return s ? (s.u ? '<a class="ref" href="' + s.u + '" target="_blank" rel="noopener" title="' + esc(s.t) + '">[' + L("المصدر", "source") + "]</a>" : "") : ""; }).join(" "); }
  function teamOptions(sel) { var h = ""; for (var n = 1; n <= DW.teamCount; n++) h += '<option value="' + DW.teamCode(n) + '"' + (DW.teamCode(n) === sel ? " selected" : "") + ">" + DW.teamCode(n) + "</option>"; return h; }
  function num(code) { var n = +String(code).replace(/\D/g, "") || 1; return Math.min(DW.teamCount, Math.max(1, n)); }
  function seasonBy(id) { return A.QS.filter(function (q) { return q.id === id; })[0] || A.currentSeason() || A.QS[0]; }
  function shown() { return seasonBy(tmQ); }

  /* The three working months of a season. A season that opens late in a month starts its plan with the next one. */
  function monthDate(q, m) { var d = q.from, y = d.getFullYear(), mo = d.getMonth() + (d.getDate() > 15 ? 1 : 0); return new Date(y, mo + m, 1); }
  function monthName(q, m) { try { return new Intl.DateTimeFormat(A.lang() === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { month: "long", year: "numeric" }).format(monthDate(q, m)); } catch (e) { return ""; } }
  function monthNow(q) { var t = A.clock(), s = monthDate(q, 0), m = (t.getFullYear() - s.getFullYear()) * 12 + t.getMonth() - s.getMonth(); return Math.min(2, Math.max(0, m)); }

  /* One brief: written in full when the season has its thirty briefs, otherwise built from the outline. */
  function brief(q, m, b) {
    var full = (DW.reels[q.id] || [])[m], o, nx;
    if (full && full[b]) return full[b];
    o = DW.reelOutline[m][b]; nx = A.QS[q.n] || null;
    return { a: o[0], v: o[1] < 2 ? q.vaccines[o[1]] : o[1] === 2 ? "all" : nx ? "next" : "year", outline: true, nx: nx };
  }
  function briefVac(x) { return x.v === "all" || x.v === "next" || x.v === "year" ? "" : x.v; }
  function briefTitle(x) {
    if (!x.outline) return T(x.t);
    var v = A.vac(x.v);
    return v ? A.short(T(v.vac)) : x.v === "all" ? L("مطعوما الموسم معاً", "The season's two vaccines together") : x.v === "next" ? L("تمهيد للموسم التالي: ", "Coming next: ") + T(x.nx.s.name) : L("حصاد السنة: ثمانية مطاعيم في دقيقة", "The year in one minute: eight vaccines");
  }
  function briefTeam(m, b) { return ((b - 3 * m) % 10 + 10) % 10 + 1; }
  function briefHTML(q, m, b, mine) {
    var x = brief(q, m, b), n = briefTeam(m, b), an = DW.angles[x.a];
    return '<details class="brief' + (n === mine ? " mine" : "") + '" style="' + tint(briefVac(x)) + '"><summary><span class="bn">' + (b + 1) + '</span><span class="bt"><em>' + T(an.name) + "</em>" + briefTitle(x) + '</span><span class="bteam">' + DW.teamCode(n) + '</span></summary><div class="ans">' +
      (x.outline ? "<p>" + T(an.what) + '</p><p class="small muted">' + L("يُكتب الموجز الكامل ويُراجَع علمياً قبل افتتاح الموسم.", "The full brief is written and reviewed before the season opens.") + "</p>"
        : "<p>" + T(x.m) + " " + A.refs(x.s || []) + crefs(x.cs) + "</p><p><b>" + L("الخطوة: ", "The step: ") + "</b>" + T(x.act) + '</p><p class="small muted">' + T(an.what) + "</p>") + "</div></details>";
  }

  /* =============================== REELS PLAN AND TEAMS =============================== */
  DW.titles.teams = function () { return L("خطة الأفلام والفرق", "Reels plan and teams"); };
  function tabsHTML(q) {
    return '<div class="stabs" role="tablist" aria-label="' + L("مواسم الحملة", "Campaign seasons") + '">' + A.QS.map(function (s) {
      return '<button role="tab" aria-selected="' + (s.id === q.id ? "true" : "false") + '" class="' + (s.id === q.id ? "on" : "") + '" data-act="tm-season" data-q="' + s.id + '"><b>' + s.n + ". " + T(s.s.name) + "</b><span>" + s.vaccines.map(function (id) { return A.short(T(A.vac(id).name)); }).join(L(" و", " and ")) + "</span></button>";
    }).join("") + "</div>";
  }
  function mineHTML(q) {
    var mine = store.get("dw-team", ""), n = mine ? num(mine) : 0;
    return '<div class="mineb"><label class="field" for="tm-mine">' + L("فريقي", "My team") + '<select id="tm-mine" data-input="tm-mine"><option value="">' + L("اختر فريقك", "Choose your team") + "</option>" + teamOptions(mine) + "</select></label>" +
      (n ? '<ol class="mine3">' + [0, 1, 2].map(function (m) { var x = brief(q, m, DW.teamBrief(n, m)); return '<li style="' + tint(briefVac(x)) + '"><span>' + monthName(q, m) + "</span><b>" + T(DW.angles[x.a].name) + "</b><span>" + briefTitle(x) + "</span></li>"; }).join("") + "</ol>"
        : '<p class="small muted">' + L("اختر رمز فريقك لترى أفلامه الثلاثة في هذا الموسم. يُحفظ الاختيار على هذا الجهاز فقط.", "Choose your team code to see its three reels this season. The choice is saved on this device only.") + "</p>") + "</div>";
  }
  function planHTML(q) {
    var mine = store.get("dw-team", ""), n = mine ? num(mine) : 0, full = !!DW.reels[q.id];
    return tabsHTML(q) + '<p class="small muted">' + A.fmtMonths(q) + (A.seasonOpen(q) ? "" : L("، يفتح للجمهور في ", ", opens to the public on ") + A.fmtDate(q.from)) + ". " + T(q.s.who) + "</p>" + mineHTML(q) +
      '<div class="plan3">' + DW.months.map(function (mo, m) {
        var rows = "", b;
        for (b = 0; b < 10; b++) rows += briefHTML(q, m, b, n);
        return '<section class="mon"><header><span class="mnum">' + (m + 1) + "</span><div><b>" + T(mo.name) + "</b><span>" + monthName(q, m) + '</span></div></header><p class="small">' + T(mo.aim) + "</p>" + rows + "</section>";
      }).join("") + "</div>" +
      (full ? "" : '<p class="note">' + L("هذا مخطط الموسم: الزاوية والمطعوم والفريق لكل فيلم. تُكتب الموجزات الثلاثون كاملة بمصادرها وتُراجَع قبل افتتاح الموسم بشهر.", "This is the season's outline: the angle, the vaccine and the team for each reel. The thirty full briefs, with their sources, are written and reviewed a month before the season opens.") + "</p>");
  }
  function tick(st) { return st === "picked" ? L("اختير للنشر", "chosen for publication") : st === "approved" ? L("اجتاز التدقيق", "passed the check") : st === "pending" ? L("بانتظار المراجعة", "awaiting review") : L("لم يُسلَّم", "not handed in"); }
  function registerHTML(q, data) {
    var by = {}, h = "", n, code, row, mine = store.get("dw-team", "");
    (data || []).forEach(function (t) { by[t.code] = t; });
    for (n = 1; n <= DW.teamCount; n++) {
      code = DW.teamCode(n); row = by[code] || { reels: {} };
      h += "<li" + (code === mine ? ' class="mine"' : "") + '><b class="code">' + code + '</b><span class="tname">' + esc(row.name || L("الفريق " + n, "Team " + n)) + "</span>" + [0, 1, 2].map(function (m) {
        var x = brief(q, m, DW.teamBrief(n, m)), st = (row.reels || {})[q.id + "-" + m] || "";
        return '<span class="tp" style="' + tint(briefVac(x)) + '"><span class="tt">' + T(DW.angles[x.a].name) + L("، ", ", ") + briefTitle(x) + '</span><i class="tk ' + st + '" title="' + esc(monthName(q, m) + L("، ", ", ") + tick(st)) + '"></i></span>';
      }).join("") + "</li>";
    }
    return '<ol class="register r3">' + h + "</ol>";
  }
  function monthOptions(q, sel) { return [0, 1, 2].map(function (m) { return '<option value="' + m + '"' + (m === sel ? " selected" : "") + ">" + (m + 1) + ". " + T(DW.months[m].name) + L("، ", ", ") + monthName(q, m) + "</option>"; }).join(""); }
  function seasonOptions(sel) { return A.QS.filter(function (q) { return A.seasonOpen(q); }).map(function (q) { return '<option value="' + q.id + '"' + (q.id === sel ? " selected" : "") + ">" + q.n + ". " + T(q.s.name) + "</option>"; }).join(""); }
  function submitHTML() {
    var mine = store.get("dw-team", "T01") || "T01", q = A.currentSeason() || A.QS[0];
    return '<form class="tool" id="tm-form" novalidate><p>' + L("يسلّم مسؤول النشر رابط ملف الفيلم قبل الأسبوع الأخير من الشهر. إن اختير الفيلم للنشر تُضاف روابطه على قنوات الحملة لاحقاً بالنموذج نفسه.", "The publishing lead hands in a link to the reel file before the last week of the month. If the reel is chosen for publication, its links on the campaign channels are added later with the same form.") + '</p><div class="grid2">' +
      '<label class="field" for="tm-code">' + L("رمز الفريق", "Team code") + '<select id="tm-code" data-input="tm-pick">' + teamOptions(mine) + "</select></label>" +
      '<label class="field" for="tm-pin">' + L("الرقم السري للفريق", "Team PIN") + '<input id="tm-pin" inputmode="numeric" autocomplete="off" maxlength="8"></label>' +
      '<label class="field" for="tm-q">' + L("الموسم", "Season") + '<select id="tm-q" data-input="tm-pick">' + seasonOptions(q.id) + "</select></label>" +
      '<label class="field" for="tm-m">' + L("الشهر", "Month") + '<select id="tm-m" data-input="tm-pick">' + monthOptions(q, monthNow(q)) + '</select></label></div><p class="small" id="tm-brief"></p>' +
      '<label class="field" for="tm-title">' + L("عنوان الفيلم", "Reel title") + '<input id="tm-title" maxlength="90"></label>' +
      '<label class="field" for="tm-file">' + L("رابط ملف الفيلم للمراجعة (مجلد الحملة المشترك)", "Link to the reel file for review (the campaign's shared folder)") + '<input id="tm-file" type="url" inputmode="url" dir="ltr" placeholder="https://" maxlength="300"></label><div class="grid2">' +
      DW.platforms.map(function (p) { return '<label class="field" for="tm-' + p[0] + '">' + p[1] + L(" (بعد النشر)", " (after publication)") + '<input id="tm-' + p[0] + '" type="url" inputmode="url" dir="ltr" placeholder="https://" maxlength="300"></label>'; }).join("") + "</div>" +
      '<label class="tick" for="tm-ok"><input type="checkbox" id="tm-ok"><span>' + L("اجتاز الفيلم بنود التدقيق العشرة ووقّع عليه المدقق العلمي في الفريق، ومدته دقيقة أو أقل.", "The reel passed the ten checks, the team's evidence reviewer signed it off, and it runs for a minute or less.") + '</span></label><div class="row"><button class="btn go" type="button" data-act="tm-send">' + L("سلّم الفيلم", "Hand in the reel") + '</button></div><div class="out" id="tm-out" role="status"></div></form>';
  }
  function briefNote() {
    var el = qs("#tm-brief"); if (!el) return;
    var q = seasonBy(qs("#tm-q").value), m = +qs("#tm-m").value || 0, n = num(qs("#tm-code").value), b = DW.teamBrief(n, m), x = brief(q, m, b);
    el.innerHTML = L("فيلم الفريق في هذا الشهر: ", "The team's reel this month: ") + "<b>" + (b + 1) + ". " + T(DW.angles[x.a].name) + L("، ", ", ") + briefTitle(x) + "</b>";
  }
  DW.pages.teams = function () {
    var q = shown(), sum = 0;
    DW.rubric.forEach(function (r) { sum += r.max; });
    return '<section class="band first"><div class="wrap"><h1>' + L("خطة الأفلام والفرق", "Reels plan and teams") + '</h1><p class="lead">' + L("في كل موسم عشرة فرق. يصنع كل فريق فيلماً قصيراً واحداً في الشهر، مدته دقيقة أو أقل، ومن الأفلام العشرة يُنشر أفضل أربعة إلى ستة.", "Ten teams work in each season. Every team makes one reel a month, a minute or less, and of the ten reels the best four to six are published.") + "</p>" +
      DW.ledger([[String(R.teamsPerSeason), L("فرق في كل موسم", "teams each season")], [L(R.teamMin + " إلى " + R.teamMax, R.teamMin + " to " + R.teamMax), L("طلبة في الفريق", "students in a team")], [String(R.maxSeconds), L("ثانية على الأكثر للفيلم", "seconds at most for a reel")], [String(R.madePerMonth), L("أفلام تُصنع كل شهر", "reels made each month")], [L(R.publishMin + " إلى " + R.publishMax, R.publishMin + " to " + R.publishMax), L("تُنشر كل شهر", "published each month")]]) +
      "<h2>" + L("خطة الموسم: ثلاثة أشهر، ثلاثون فيلماً", "The season's plan: three months, thirty reels") + '</h2><div id="tm-plan">' + planHTML(q) + "</div>" +
      '<div class="two"><div><h2>' + L("إيقاع الشهر", "The month's rhythm") + '</h2><ol class="steps">' + DW.rhythm.map(function (r) { return "<li><b>" + T(r.when) + ".</b> " + T(r.what) + "</li>"; }).join("") + "</ol></div><div><h2>" + L("ما تضيفه الأفلام إلى الموقع", "What the reels add to the site") + '</h2><ul class="clean">' + DW.gaps.map(function (g) { return "<li>" + T(g) + "</li>"; }).join("") + "</ul></div></div>" +
      "<h2>" + L("الزوايا العشر", "The ten angles") + '</h2><p>' + L("كل زاوية تجيب عن سؤال مختلف عند المشاهد، فيُرى المطعوم الواحد من أكثر من جهة. كل فريق يعمل على ثلاث زوايا مختلفة في الموسم.", "Each angle answers a different question the viewer has, so one vaccine is seen from several sides. Every team works on three different angles in a season.") + '</p><dl class="angles">' + Object.keys(DW.angles).map(function (k) { var a = DW.angles[k]; return "<div><dt>" + T(a.name) + "</dt><dd>" + T(a.what) + "</dd></div>"; }).join("") + "</dl>" +
      "<h2>" + L("كيف يُختار الأفضل؟", "How the best are chosen") + "</h2><p>" + L("تُعرض أفلام الشهر العشرة على لجنة من المشرفة ومدقق علمي وطالبين من خارج الفرق. الدقة العلمية شرط لا يُتجاوز، ثم تُرتَّب الأفلام من " + sum + " نقطة.", "The month's ten reels go to a panel of the supervisor, an evidence reviewer and two students from outside the teams. Accuracy is a condition that cannot be waived, and the reels are then ranked out of " + sum + " points.") + '</p><div class="tblwrap"><table class="tbl"><thead><tr><th>' + L("المعيار", "Criterion") + "</th><th>" + L("ما الذي يُنظر إليه", "What is looked at") + "</th><th>" + L("النقاط", "Points") + "</th></tr></thead><tbody>" + DW.rubric.map(function (r) { return "<tr><td><b>" + T(r.name) + "</b></td><td>" + T(r.how) + "</td><td>" + (r.max ? r.max : L("شرط", "Condition")) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      "<h2>" + L("سجل الفرق", "Team register") + '</h2><div class="legend"><span><i class="tk"></i>' + L("لم يُسلَّم", "Not handed in") + '</span><span><i class="tk pending"></i>' + L("بانتظار المراجعة", "Awaiting review") + '</span><span><i class="tk approved"></i>' + L("اجتاز التدقيق", "Passed the check") + '</span><span><i class="tk picked"></i>' + L("اختير للنشر", "Chosen for publication") + '</span></div><div id="tm-reg">' + registerHTML(q, null) + "</div>" +
      "<h2>" + L("سلّم فيلمك", "Hand in your reel") + '</h2><div id="tm-submit">' + submitHTML() + "</div>" +
      "<h2>" + L("أفلام الطلبة المنشورة", "Published student reels") + '</h2><div id="tm-reels" class="reels"><p class="note">' + L("تظهر الأفلام هنا بعد اختيارها ونشرها.", "Reels appear here once they are chosen and published.") + "</p></div>" +
      '<div class="row"><a class="btn" href="' + link("workshop") + '">' + L("أدوات الورشة: بناء النص وقائمة التدقيق", "Workshop tools: script builder and checklist") + '</a><a class="btn line" href="' + link("students") + '">' + L("ملتقى الطلبة", "Student hub") + "</a></div></div></section>";
  };
  var tmData = null;
  DW.after.teams = function () {
    briefNote();
    A.apiRoot().then(function (b) {
      if (!qs("#tm-reg")) return;
      if (!b) { qs("#tm-submit").innerHTML = '<p class="note">' + L("يُفتح التسليم من هذه الصفحة عند ربط خادم الحملة. إلى ذلك الحين يُسلَّم الفيلم إلى المشرفة بالطريقة المتفق عليها في الورشة.", "Handing in from this page opens once the campaign server is connected. Until then the reel goes to the supervisor by the route agreed in the workshop.") + (C.submitFormUrl ? ' <a href="' + C.submitFormUrl + '" target="_blank" rel="noopener">' + L("نموذج التسليم المؤقت", "Temporary hand-in form") + "</a>" : "") + "</p>"; return; }
      A.apiGet("teams").then(function (d) { if (d && d.teams && qs("#tm-reg")) { tmData = d.teams; qs("#tm-reg").innerHTML = registerHTML(shown(), tmData); } });
      A.apiGet("reels").then(function (d) {
        var el = qs("#tm-reels"); if (!el || !d || !d.items || !d.items.length) return;
        el.innerHTML = d.items.map(function (r) {
          var q = seasonBy(r.season), x = brief(q, Math.min(2, Math.max(0, +r.month || 0)), Math.min(9, Math.max(0, +r.brief || 0)));
          return '<div class="reel" style="' + tint(briefVac(x)) + '"><b>' + esc(r.title) + '</b><span class="small">' + esc(r.team) + L("، ", ", ") + T(DW.angles[x.a].name) + '</span><div class="row">' + DW.platforms.filter(function (p) { return r.links && r.links[p[0]]; }).map(function (p) { return '<a class="chip" href="' + esc(r.links[p[0]]) + '" target="_blank" rel="noopener">' + p[1] + "</a>"; }).join("") + "</div></div>";
        }).join("");
      });
    });
  };
  function repaint() { var q = shown(); if (qs("#tm-plan")) qs("#tm-plan").innerHTML = planHTML(q); if (qs("#tm-reg")) qs("#tm-reg").innerHTML = registerHTML(q, tmData); }
  DW.acts["tm-season"] = function (el) { tmQ = el.getAttribute("data-q"); repaint(); var t = qs('#tm-plan .stabs button.on'); if (t) t.focus(); };
  DW.acts["tm-mine"] = function (el) { store.set("dw-team", el.value); repaint(); var c = qs("#tm-code"); if (c && el.value) { c.value = el.value; briefNote(); } };
  DW.acts["tm-pick"] = function (el) { if (el.id === "tm-q") { var q = seasonBy(el.value); qs("#tm-m").innerHTML = monthOptions(q, monthNow(q)); } briefNote(); };
  DW.acts["tm-send"] = function (el) {
    var v = function (id) { return (qs("#tm-" + id).value || "").trim(); }, links = {}, any = !!v("file"), out = qs("#tm-out"), m = +v("m") || 0;
    DW.platforms.forEach(function (p) { var u = v(p[0]); if (u) { links[p[0]] = u; any = true; } });
    if (!v("pin") || !v("title") || !any || !qs("#tm-ok").checked) { out.innerHTML = L("أكمل الرقم السري والعنوان ورابطاً واحداً على الأقل، وأكّد اجتياز التدقيق.", "Fill in the PIN, the title and at least one link, and confirm the checks."); return; }
    el.disabled = true;
    A.apiPost("reels", { team: v("code"), pin: v("pin"), season: v("q"), month: m, brief: DW.teamBrief(num(v("code")), m), title: v("title"), file: v("file"), links: links }).then(function (r) {
      el.disabled = false;
      if (r.ok) { store.set("dw-team", v("code")); out.innerHTML = "<b>" + L("وصل الفيلم.", "The reel has arrived.") + "</b> " + L("يظهر في السجل بانتظار المراجعة.", "It shows in the register as awaiting review."); ["title", "file"].concat(DW.platforms.map(function (p) { return p[0]; })).forEach(function (id) { qs("#tm-" + id).value = ""; }); qs("#tm-ok").checked = false; DW.after.teams(); }
      else out.innerHTML = r.error === "pin" ? L("الرقم السري غير صحيح.", "The PIN is not correct.") : r.error === "url" ? L("أحد الروابط لا يبدو رابطاً صحيحاً.", "One of the links does not look like a valid link.") : r.error === "rate" ? L("محاولات كثيرة. انتظر دقيقة ثم حاول.", "Too many attempts. Wait a minute and try again.") : L("تعذر الإرسال. حاول مرة أخرى.", "Could not send. Please try again.");
    });
  };

  /* =============================== WORKSHOP =============================== */
  DW.titles.workshop = function () { return L("ورشة المهني الصحي على وسائل التواصل", "Health professional on social media workshop"); };
  function hm(m) { return Math.floor(m / 60) + ":" + ("0" + (m % 60)).slice(-2); }
  DW.pages.workshop = function () {
    var t = 0, sb = store.get("dw-script", {}), ck = store.get("dw-checks", {}), q = A.currentSeason() || A.QS[0];
    var f = function (id, label, rows, ph) { return '<label class="field" for="sb-' + id + '">' + label + (rows ? '<textarea id="sb-' + id + '" rows="' + rows + '" data-input="sb" placeholder="' + esc(ph || "") + '">' + esc(sb[id] || "") + "</textarea>" : '<input id="sb-' + id + '" data-input="sb" placeholder="' + esc(ph || "") + '" value="' + esc(sb[id] || "") + '">') + "</label>"; };
    return '<section class="band first"><div class="wrap"><h1>' + L("ورشة المهني الصحي على وسائل التواصل", "The health professional on social media workshop") + '</h1><p class="lead">' + L("ست ساعات تدريبية عملية لطلبة الحملة قبل كل موسم. يخرج كل فريق منها بنص مدقق ومسودة فيلمه الأول وخطة نشر.", "Six practical training hours for the campaign's students before each season. Each team leaves with a checked script, the draft of its first reel and a publishing plan.") + "</p>" +
      '<div class="note"><b>' + L("لماذا هذه الورشة؟", "Why this workshop?") + "</b><p>" + L("في دراسة حلّلت 682 منشوراً عربياً عن صحة المرأة على ست منصات، كتب الصيادلة 49.6% من المنشورات وكانت 94.1% من منشوراتهم دقيقة مقابل 71.8% لمجمل المنشورات. لكن وصول المنشور ارتبط بالمنصة وبشكل المحتوى أكثر من ارتباطه بهوية كاتبه. الدقة عندنا، والورشة تدرّب على المكان والطريقة. الدراسة عن الصيادلة، والورشة مفتوحة لطلبة التخصصات الصحية كلها.", "A study of 682 Arabic posts on women's health across six platforms found that pharmacists wrote 49.6% of the posts and that 94.1% of their posts were accurate, against 71.8% of all posts. Reach, however, followed the platform and the format more than the author's profession. The accuracy is already there. The workshop trains the where and the how. The study is about pharmacists, and the workshop is open to students of every health field.") + " " + crefs(["melhem-26"]) + "</p></div>" +
      "<h2>" + L("برنامج الساعات الست", "The six-hour programme") + '</h2><ol class="prog">' + DW.workshop.map(function (b) { var s = t; t += b.min; return '<li><span class="when">' + hm(s) + " - " + hm(t) + "</span><div><b>" + T(b.title) + "</b><p>" + T(b.how) + '</p><span class="sticker">' + L("المخرج: ", "Output: ") + T(b.out) + "</span></div></li>"; }).join("") + '</ol><p class="small muted">' + L("الأوقات محسوبة من بداية الورشة، وتُضاف الاستراحات بينها.", "Times count from the start of the workshop. Breaks are added between blocks.") + "</p>" +

      "<h2>" + L("أداة بناء النص", "Script builder") + '</h2><div class="tool" id="sb"><div class="grid2"><label class="field" for="sb-team">' + L("الفريق", "Team") + '<select id="sb-team" data-input="sb-team">' + teamOptions(store.get("dw-team", "T01") || "T01") + '</select></label><label class="field" for="sb-month">' + L("الشهر", "Month") + '<select id="sb-month" data-input="sb-team">' + monthOptions(q, monthNow(q)) + '</select></label></div><div class="sbbrief" id="sb-brief"></div><div class="row"><button class="btn line" type="button" data-act="sb-fill">' + L("املأ الحقول من موجز الفريق", "Fill the fields from the team's brief") + '</button></div><label class="field" for="sb-hook">' + L("طريقة الافتتاح", "Opening pattern") + '<select id="sb-hook" data-input="sb">' + DW.hooks.map(function (h, i) { return '<option value="' + i + '"' + (+sb.hook === i ? " selected" : "") + ">" + T(h.k) + "</option>"; }).join("") + '</select></label><p class="small muted" id="sb-ex"></p>' +
      f("open", L("جملة الافتتاح (أول ثلاث ثوانٍ)", "Opening line (first three seconds)"), 0) + f("fact", L("الحقيقة", "The fact"), 2) + f("warn", L("التنبيه والإشاعة (لفيلم «إشاعة وحقيقة»)", "Warning and rumour (for a Rumour and fact reel)"), 2, L("تنتشر إشاعة تقول...", "A rumour going round says...")) + f("why", L("لماذا هي خطأ؟", "Why it is wrong"), 2) + f("step", L("الخطوة الواحدة", "The one step"), 0) + f("src", L("سطر المصدر", "Source line"), 0, L("المصدر: منظمة الصحة العالمية 2025", "Source: WHO 2025")) +
      '<div class="meter"><div class="bar"><i id="sb-bar"></i></div><span id="sb-count" class="small"></span></div><div class="row"><button class="btn" type="button" data-act="sb-copy">' + L("انسخ النص", "Copy the script") + '</button><button class="btn line" type="button" data-act="sb-clear">' + L("ابدأ من جديد", "Start again") + '</button></div><p class="small muted">' + L("يُحفظ ما تكتبه على هذا الجهاز فقط. المعلومة تبقى كما في الموجز، والأسلوب أسلوبك.", "What you write is saved on this device only. The fact stays as it is in the brief. The style is yours.") + "</p></div>" +

      "<h2>" + L("عشرة بنود قبل التسليم", "Ten checks before you hand in") + '</h2><div class="tool" id="ck">' + DW.prepost.map(function (c, i) { return '<label class="tick" for="ck-' + i + '"><input type="checkbox" id="ck-' + i + '" data-input="ck"' + (ck[i] ? " checked" : "") + "><span>" + T(c) + "</span></label>"; }).join("") + '<div class="out" id="ck-out" role="status"></div></div>' +

      "<h2>" + L("الشهادات", "Certificates") + '</h2><div class="three"><div class="tile" style="--deep:#0B67B2"><b>' + L("شهادة الورشة: 6 ساعات تدريبية", "Workshop certificate: 6 training hours") + "</b><span>" + L("لمن حضر الأجزاء الستة وسلّم مع فريقه النص المدقق ومسودة الفيلم الأول.", "For students who attended all six blocks and, with their team, handed in the checked script and the draft of the first reel.") + '</span></div><div class="tile" style="--deep:#0A7F63"><b>' + L("شهادة الحملة", "Campaign certificate") + "</b><span>" + L("لأعضاء الفريق الذي سلّم أفلام الموسم الثلاثة بعد اجتيازها التدقيق، مع سجل الأرقام الأسبوعي.", "For members of a team that handed in the season's three reels once they passed the check, with the weekly numbers log.") + '</span></div><div class="tile" style="--deep:#8A6A00"><b>' + L("شهادة تميّز", "Certificate of merit") + "</b><span>" + L("لأعضاء الفريق الذي اختير له فيلم للنشر على قنوات الحملة.", "For members of a team with a reel chosen for publication on the campaign channels.") + '</span></div></div><div class="row"><a class="btn line" href="' + link("certificate") + '">' + L("تحقق من شهادة", "Verify a certificate") + "</a></div></div></section>";
  };
  function words(s) { return (String(s || "").trim().match(/\S+/g) || []).length; }
  function sbRead() { var o = {}; ["hook", "open", "fact", "warn", "why", "step", "src"].forEach(function (k) { var el = qs("#sb-" + k); if (el) o[k] = el.value; }); return o; }
  function sbBrief() { var q = A.currentSeason() || A.QS[0], n = num((qs("#sb-team") || {}).value || "T01"), m = +((qs("#sb-month") || {}).value || 0), b = DW.teamBrief(n, m); return { q: q, m: m, b: b, x: brief(q, m, b) }; }
  function srcLine(x) {
    var names = (x.s || []).map(function (id) { return (DW.sources[id] || {}).t; }).concat((x.cs || []).map(function (id) { return (DW.csources[id] || {}).t; })).filter(function (t) { return t; }).map(function (t) { return String(t).split(". ")[0]; });
    return names.length ? L("المصدر: ", "Source: ") + names.filter(function (t, i) { return names.indexOf(t) === i; }).join(L("، ", ", ")) : "";
  }
  function sbPaint() {
    var o = sbRead(), w = words(o.open) + words(o.fact) + words(o.warn) + words(o.why) + words(o.step), sec = Math.round(w / 2.2), h = DW.hooks[+o.hook || 0], B = sbBrief(), x = B.x, an = DW.angles[x.a];
    qs("#sb-ex").textContent = L("مثال: ", "Example: ") + T(h.ex);
    qs("#sb-brief").setAttribute("style", tint(briefVac(x)));
    qs("#sb-brief").innerHTML = '<span class="small">' + L("موجز الفريق، ", "The team's brief, ") + monthName(B.q, B.m) + "</span><b>" + (B.b + 1) + ". " + T(an.name) + L("، ", ", ") + briefTitle(x) + "</b>" + (x.outline ? '<span class="small muted">' + T(an.what) + "</span>" : "<span>" + T(x.m) + " " + A.refs(x.s || []) + crefs(x.cs) + "</span><span><b>" + L("الخطوة: ", "The step: ") + "</b>" + T(x.act) + "</span>");
    qs("#sb-bar").style.width = Math.min(100, Math.round((sec / R.maxSeconds) * 100)) + "%"; qs("#sb-bar").className = sec > R.maxSeconds ? "over" : sec >= 30 ? "fit" : "";
    qs("#sb-count").textContent = L(w + " كلمة، نحو " + sec + " ثانية عند القراءة بسرعة معتدلة. المطلوب بين 30 و" + R.maxSeconds + " ثانية.", w + " words, about " + sec + " seconds at a moderate reading pace. The target is 30 to " + R.maxSeconds + " seconds.");
  }
  DW.acts.sb = function () { store.set("dw-script", sbRead()); sbPaint(); };
  DW.acts["sb-team"] = function (el) { if (el.id === "sb-team") store.set("dw-team", el.value); sbPaint(); };
  DW.acts["sb-clear"] = function () { store.set("dw-script", {}); A.render(true); };
  DW.acts["sb-fill"] = function () {
    var x = sbBrief().x;
    if (x.outline) { DW.kit.toast(L("موجز هذا الموسم لم يُكتب كاملاً بعد.", "This season's brief is not written in full yet.")); return; }
    qs("#sb-fact").value = T(x.m); qs("#sb-step").value = T(x.act); qs("#sb-src").value = srcLine(x);
    DW.acts.sb();
  };
  DW.acts["sb-copy"] = function (el) {
    var o = sbRead(), txt = [o.open, o.fact, o.warn, o.why, o.fact && o.warn ? o.fact : "", o.step, o.src].filter(function (x) { return x && x.trim(); }).join("\n");
    try { navigator.clipboard.writeText(txt).then(function () { el.textContent = L("نُسخ النص", "Script copied"); }); } catch (e) { DW.kit.toast(L("انسخ النص يدوياً من الحقول.", "Copy the text from the fields by hand.")); }
  };
  function ckPaint() {
    var n = qsa("#ck input:checked").length, all = DW.prepost.length;
    qs("#ck-out").innerHTML = n === all ? "<b>" + L("الفيلم جاهز للتسليم.", "The reel is ready to hand in.") + '</b> <a href="' + link("teams") + '">' + L("افتح خطة الأفلام والفرق", "Open the reels plan and teams") + "</a>" : L("أنجزت " + n + " من " + all + ".", n + " of " + all + " done.");
  }
  DW.acts.ck = function () { var o = {}; qsa("#ck input").forEach(function (el, i) { if (el.checked) o[i] = 1; }); store.set("dw-checks", o); ckPaint(); };
  DW.after.workshop = function () { sbPaint(); ckPaint(); };

  /* =============================== CERTIFICATE =============================== */
  DW.titles.certificate = function () { return L("التحقق من شهادة", "Verify a certificate"); };
  function codeFromUrl() { var m = /[?&]code=([A-Za-z0-9-]{4,20})/.exec(location.hash + "&" + location.search.replace("?", "&")); return m ? m[1].toUpperCase() : ""; }
  DW.certHTML = function (c) {
    var ss = c.season && DW.seasons[c.season] ? DW.seasons[c.season].name : null, sn = ss ? "، موسم «" + ss.ar + "»" : "", se = ss ? ", in the season " + ss.en : "";
    var kinds = { enrol: [L("شهادة التحاق", "Certificate of enrolment"), L("للالتحاق بحملة «جرعة وعي» للتوعية بالمطاعيم" + (c.team ? " ضمن " + c.team : "") + sn + "، والالتزام بميثاقها: معلومة موثّقة، ولغة يفهمها الناس، ومراجعة علمية قبل النشر.", "for enrolling in the Dose of Awareness vaccine awareness campaign" + (c.team ? " as a member of " + c.team : "") + se + ", and undertaking its charter: sourced facts, plain language and a scientific review before publication.")],
      workshop: [L("شهادة ورشة تدريبية", "Certificate of training"), L("لإتمام ورشة «المهني الصحي على وسائل التواصل» ومدتها " + (c.hours || 6) + " ساعات تدريبية، ضمن حملة «جرعة وعي» للتوعية بالمطاعيم، وتسليم متطلباتها العملية.", "for completing the Health Professional on Social Media workshop of " + (c.hours || 6) + " training hours, held within the Dose of Awareness vaccine awareness campaign, and handing in its practical work.")],
      campaign: [L("شهادة مشاركة", "Certificate of participation"), L("تقديراً للمشاركة في حملة «جرعة وعي» للتوعية بالمطاعيم" + (c.team ? " ضمن الفريق " + c.team : "") + sn + "، وإنتاج أفلام قصيرة توعوية اجتازت التدقيق العلمي.", "in recognition of taking part in the Dose of Awareness vaccine awareness campaign" + (c.team ? " as a member of team " + c.team : "") + se + ", and producing awareness reels that passed the evidence check.")],
      merit: [L("شهادة تميّز", "Certificate of merit"), L("تقديراً لعمل متميز اختير للنشر على قنوات حملة «جرعة وعي» للتوعية بالمطاعيم" + (c.team ? " ضمن الفريق " + c.team : "") + sn + ".", "in recognition of outstanding work chosen for publication on the channels of the Dose of Awareness vaccine awareness campaign" + (c.team ? " as a member of team " + c.team : "") + se + ".")] };
    var k = kinds[c.kind] || kinds.campaign, ppl = C.people || [];
    return '<div class="cert" id="cert">' + A.wmHTML() + '<div class="chead">' + (C.logos || []).map(function (l) { return '<img data-opt src="' + l.src + '" alt="' + esc(T(l.alt)) + '">'; }).join("") + "<div><b>" + L("الجامعة الأردنية", "The University of Jordan") + "</b><span>" + L("مركز الأمراض المعدية والمطاعيم", "Infectious Disease and Vaccine Center") + "</span><span>" + L("كلية الصيدلة", "Faculty of Pharmacy") + '</span></div></div><p class="ckind">' + k[0] + "</p><p>" + L("تُمنح هذه الشهادة إلى", "This certificate is awarded to") + '</p><p class="cname">' + esc(c.name) + '</p><p class="cbody">' + k[1] + '</p><div class="csign">' + ppl.map(function (x) { return "<div><i></i><b>" + T(x.name) + "</b><span>" + T(x.role) + "</span></div>"; }).join("") + '</div><p class="ccode"><span>' + L("التاريخ: ", "Date: ") + A.fmtDate(A.parseDate(c.date) || A.today()) + "</span><span>" + L("رمز التحقق: ", "Verification code: ") + '<b dir="ltr">' + esc(c.code) + "</b></span></p>" + (c.url ? '<div class="cqr" id="cert-qr" aria-label="' + L("رمز يفتح صفحة التحقق", "A code that opens the verification page") + '"></div>' : "") + "</div>";
  };
  DW.pages.certificate = function () {
    return '<section class="band first"><div class="wrap"><h1 class="noprint">' + L("التحقق من شهادة", "Verify a certificate") + '</h1><div class="tool noprint"><div class="grid2"><label class="field" for="cf-code">' + L("رمز التحقق المطبوع على الشهادة", "The verification code printed on the certificate") + '<input id="cf-code" dir="ltr" maxlength="20" autocomplete="off" value="' + esc(codeFromUrl()) + '"></label></div><div class="row"><button class="btn" data-act="cf-go">' + L("تحقق", "Verify") + '</button></div></div><div id="cf-out" role="status"></div></div></section>';
  };
  DW.acts["cf-go"] = function () {
    var code = (qs("#cf-code").value || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, ""), out = qs("#cf-out"); if (!code) return;
    A.apiRoot().then(function (b) {
      if (!b) { out.innerHTML = '<p class="note">' + L("التحقق يحتاج إلى خادم الحملة، وهو غير متصل بهذه النسخة.", "Verification needs the campaign server, which is not connected to this copy.") + "</p>"; return; }
      A.apiGet("cert/" + encodeURIComponent(code)).then(function (c) {
        if (!c || !c.code) { out.innerHTML = '<p class="note y">' + L("لا توجد شهادة بهذا الرمز.", "No certificate carries this code.") + "</p>"; return; }
        out.innerHTML = '<p class="fb noprint"><b>' + L("شهادة صحيحة.", "This certificate is valid.") + "</b> " + L("صدرت عن حملة «جرعة وعي».", "It was issued by the Dose of Awareness campaign.") + '</p><div class="row noprint"><button class="btn line" data-act="cf-print">' + L("اطبع أو احفظ PDF", "Print or save as PDF") + "</button></div>" + DW.certHTML(c);
        qsa("#cf-out img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
      });
    });
  };
  DW.acts["cf-print"] = function () { window.print(); };
  DW.after.certificate = function () {
    if (!qs("#cert-page")) { var st = document.createElement("style"); st.id = "cert-page"; st.textContent = "@page { size: A4 landscape; margin: 10mm; }"; document.head.appendChild(st); }
    if (codeFromUrl()) DW.acts["cf-go"]();
  };
  window.addEventListener("hashchange", function () { var st = qs("#cert-page"); if (st && A.route() !== "certificate") st.remove(); });

  /* =============================== ABOUT =============================== */
  DW.titles.about = function () { return L("عن الحملة والمصادر", "About and sources"); };
  DW.pages.about = function () {
    var ids = Object.keys(DW.sources), cids = Object.keys(DW.csources), yr = (A.parseDate(C.yearEnds) || A.today()).getFullYear(), O = C.omar || {};
    return '<section class="band first"><div class="wrap"><h1>' + L("عن الحملة", "About the campaign") + '</h1><p class="lead">' + L("«جرعة وعي» حملة توعية رقمية تمتد على عام " + yr + " كله: ثمانية مطاعيم في أربعة مواسم، مطعومان في كل موسم. يقودها طلبة التخصصات الصحية في الجامعة الأردنية، ونواتهم طلبة كلية الصيدلة، مع مركز الأمراض المعدية والمطاعيم.", "A Dose of Awareness is a digital awareness campaign that runs through the whole of " + yr + ": eight vaccines in four seasons, two in each. It is led by healthcare students of the University of Jordan, with pharmacy students at the core, together with the Infectious Disease and Vaccine Center.") + '</p><div class="people">' + (C.people || []).map(function (x) { return '<div class="person"><span>' + T(x.role) + "</span><b>" + T(x.name) + "</b><span>" + T(x.title) + "</span>" + (x.orcid ? '<a class="small" dir="ltr" href="https://orcid.org/' + x.orcid + '" target="_blank" rel="noopener">ORCID ' + x.orcid + "</a>" : "") + "</div>"; }).join("") + "</div>" +
      "<h2>" + L("كيف تُراجَع المعلومات؟", "How the information is reviewed") + '</h2><ul class="clean"><li>' + L("المرجع الأول وزارة الصحة الأردنية ومنظمة الصحة العالمية، ثم مراكز مكافحة الأمراض واليونيسف والدراسات المحكّمة.", "The first references are the Jordanian Ministry of Health and WHO, then the CDC, UNICEF and peer-reviewed studies.") + "</li><li>" + L("كل رقم يُنقل كما ورد في مصدره مع سنته، وكل معلومة في الموقع تحمل رابط مصدرها.", "Every number is reported as published, with its year, and every statement on the site links to its source.") + "</li><li>" + L("يراجع أعضاء هيئة التدريس المحتوى قبل نشره. آخر مراجعة: ", "Faculty review the content before it is published. Last review: ") + A.fmtDate(A.parseDate(C.reviewed) || A.today()) + ".</li><li>" + L("المعلومات للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني.", "The information is for awareness and does not replace advice from your doctor or pharmacist.") + "</li></ul>" +
      "<h2>" + L("المواسم الأربعة", "The four seasons") + '</h2><ul class="clean">' + A.QS.map(function (q) { return "<li><b>" + T(q.s.name) + L("، ", ", ") + A.fmtMonths(q) + ":</b> " + q.vaccines.map(function (id) { return A.short(T(A.vac(id).vac)); }).join(L(" و", " and ")) + ".</li>"; }).join("") + "</ul><p>" + L("يفتح كل موسم في موعده، ويبقى ما فُتح متاحاً حتى نهاية السنة.", "Each season opens on its date, and whatever has opened stays available until the end of the year.") + ' <a href="' + link("year") + '">' + L("مواسم الحملة", "The campaign's seasons") + "</a></p>" +
      "<h2>" + L("من هو د. عمر؟", "Who is Dr Omar?") + "</h2><p>" + L("د. عمر شخصية افتراضية مرسومة، رفيق الزائر في أسئلة المطاعيم، وليس شخصاً حقيقياً ولا طبيباً معالجاً. يجيب من محتوى الحملة المراجَع نفسه ويذكر مصدر كل معلومة، ولا يشخّص حالة ولا يصف علاجاً. في الحالات الطارئة اتصل بالرقم 911.", "Dr Omar is a drawn, virtual character, the visitor's vaccine champion. He is not a real person and not a treating doctor. He answers from the campaign's own reviewed content and names the source of each statement, and he does not diagnose or prescribe. In an emergency call 911.") + ' <a href="' + link("omar") + '">' + L("اسأل د. عمر", "Ask Dr Omar") + "</a></p>" +
      "<h2>" + L("الخصوصية", "Privacy") + '</h2><ul class="clean"><li>' + L("لا يطلب الموقع من الزائر اسماً ولا رقم هاتف، ولا يستخدم ملفات تتبع ولا إعلانات.", "The site asks visitors for no name or phone number and uses no tracking cookies or adverts.") + "</li><li>" + L("الأختام والنتائج والتعهدات تُحفظ على جهازك. يسجل خادم الحملة أعداداً إجمالية فقط: نوع الحدث والصفحة واللغة ومصدر الزيارة، دون عنوان الإنترنت.", "Stamps, scores and pledges are kept on your own device. The campaign server records totals only: the type of event, the page, the language and the source of the visit, without the IP address.") + "</li><li>" + L("أسئلتك إلى د. عمر يُجاب عنها على جهازك، ولا يُرسَل نصها إلى خادم الحملة. تبقى آخر ثمانية أسئلة على جهازك لتظهر في خلاصتك، ويمكنك مسحها من صفحة «رأيك وخلاصتك».", "Your questions to Dr Omar are answered on your own device, and their wording is not sent to the campaign server. The last eight questions stay on your device so that they appear in your summary, and you can clear them from the feedback and summary page.") + "</li><li>" + L("عند استعمال الميكروفون يحوّل متصفحك الصوت إلى نص عبر خدمة التعرّف على الكلام التابعة له، وقد تمرّ هذه الخدمة بخوادم الشركة المصنّعة للمتصفح. الموقع نفسه لا يسجّل الصوت ولا يحفظه، ويمكنك دائماً كتابة السؤال بدلاً من نطقه.", "When you use the microphone, your browser turns speech into text through its own speech recognition service, which may pass through the servers of the browser's maker. The site itself does not record or keep the audio, and you can always type the question instead.") + "</li><li>" + L("صفحة «رأيك وخلاصتك» لا تطلب اسماً ولا رقم هاتف. تُرسَل الإجابات دون هوية إلى سجل الحملة، والخلاصة تبقى على جهازك.", "The feedback and summary page asks for no name or phone number. The answers go to the campaign's record without identity, and the summary stays on your device.") + "</li><li>" + L("لوحة الصدارة تعرض اسماً مستعاراً يختاره اللاعب. روابط أفلام الطلبة تُحفظ مع رمز الفريق، وأسماء الطلبة تُحفظ لإصدار الشهادات فقط.", "The leaderboard shows a nickname the player chooses. Student reel links are stored with the team code, and student names are stored only to issue certificates.") + "</li></ul>" +
      "<h2>" + L("الحقوق", "Rights") + "</h2><p>" + T(C.copyright) + " " + L("لا يجوز نسخ المحتوى أو التصميم أو البرمجيات أو إعادة استخدامها دون إذن خطي.", "The content, design and software may not be copied or reused without written permission.") + "</p>" +
      "<h2>" + L("المصادر الطبية", "Medical sources") + '</h2><ol class="src">' + ids.map(function (id) { var s = DW.sources[id]; return "<li>" + esc(s.t) + (s.u ? ' <a href="' + s.u + '" target="_blank" rel="noopener">' + esc(s.u.replace(/^https?:\/\//, "").slice(0, 60)) + "</a>" : "") + "</li>"; }).join("") + "</ol>" +
      "<h2>" + L("مصادر التواصل الصحي", "Health communication sources") + '</h2><ol class="src">' + cids.map(function (id) { var s = DW.csources[id]; return "<li>" + esc(s.t) + (s.u ? ' <a href="' + s.u + '" target="_blank" rel="noopener">' + esc(s.u.replace(/^https?:\/\//, "").slice(0, 60)) + "</a>" : "") + "</li>"; }).join("") + "</ol></div></section>";
  };

  /* start the application once every page is registered */
  /* the site starts from app-cert.js, the last file to load */
})();
