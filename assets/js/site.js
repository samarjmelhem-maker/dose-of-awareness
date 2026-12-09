/* A Dose of Awareness: application core. No dependencies. Pages are rendered from the data files. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, mem = {};
  var qs = function (s, r) { return (r || document).querySelector(s); };
  var qsa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var store = {
    get: function (k, d) { try { var v = window.localStorage.getItem(k); if (v !== null) return JSON.parse(v); } catch (e) {} return k in mem ? mem[k] : d; },
    set: function (k, v) { mem[k] = v; try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* The vaccines are shown in the order of the campaign year. */
  var QORDER = []; (C.quarters || []).forEach(function (q) { (q.vaccines || []).forEach(function (id) { QORDER.push(id); }); });
  DW.vaccines = DW.vaccines.map(function (v, i) { return [QORDER.indexOf(v.id) < 0 ? 100 + i : QORDER.indexOf(v.id), v]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  var VIDS = DW.vaccines.map(function (v) { return v.id; });
  var PAGES = ["home"].concat(VIDS).concat(["doctors", "about-omar", "about-salma", "omar", "record", "year", "feedback", "checker", "myths", "games", "videos", "students", "impact", "today", "play", "teams", "workshop", "certificate", "about"]);
  var fixed = document.body.getAttribute("data-page") || "home";
  /* The Dr Omar edition (edition.js): the site as it was before the second doctor joined. Pages of the merged app lead to his. */
  var solo = !!(DW.edition && DW.edition() === "omar"), ALIAS = solo ? { doctors: "omar", "about-salma": "about-omar" } : {};
  var carry = DW.edition && DW.edition.href ? DW.edition.href : function (u) { return u; };
  /* The name of this app (config.js, names): the merged app's name, or the Dr Omar app's name in his edition. The campaign
     keeps its own name on its own pages; the app's own pages (APP_PAGES) carry the app's name in their title. */
  var NAMES = C.names || {}, appName = (solo ? NAMES.omar : NAMES.both) || C.campaign, campName = NAMES.campaign || C.campaign;
  var ownName = !!(appName && campName && appName.ar !== campName.ar);
  var APP_PAGES = ["home", "today", "doctors", "about-omar", "about-salma", "omar", "record", "play", "games", "myths", "videos"];
  var embed = /[?&]embed=1/.test(location.search);
  var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  /* The full view: every season open, for presenting the whole site. It is entered through the page dr-samar-melhem/ and lasts for the browser tab. */
  var full = false; try { full = window.sessionStorage.getItem("dw-full") === "1"; } catch (e) {}
  var lang = /[?&]lang=en/.test(location.search) ? "en" : (/[?&]lang=ar/.test(location.search) ? "ar" : store.get("dw-lang", "ar"));

  function L(ar, en) { return lang === "ar" ? ar : en; }
  function T(o) { return o == null ? "" : (typeof o === "object" && "ar" in o ? o[lang] : o); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function vac(id) { return DW.vaccines.filter(function (v) { return v.id === id; })[0]; }
  function homeId() { return isApp ? "today" : "home"; }
  function route() { var h = (location.hash || "").replace("#", "").split("?")[0], r = PAGES.indexOf(h) >= 0 ? h : (fixed === "home" ? homeId() : fixed); return ALIAS[r] || r; }
  function link(p, q) { q = typeof q === "string" ? q : ""; return embed ? carry("index.html") + "#" + p + q + '" target="_blank" rel="noopener' : "#" + p + q; }
  function fmtDate(d) { try { return new Intl.DateTimeFormat(lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(d); } catch (e) { return d.toISOString().slice(0, 10); } }
  function parseDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function addMonths(d, n) { var x = new Date(d); x.setMonth(x.getMonth() + n); return x; }
  function today() { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- the campaign year: four seasons that open in turn and stay open ---------- */
  var QS = (C.quarters || []).map(function (q, i) { return { id: q.id, n: i + 1, from: parseDate(q.from), to: parseDate(q.to), vaccines: (q.vaccines || []).filter(function (id) { return VIDS.indexOf(id) >= 0; }), s: (DW.seasons || {})[q.id] || {} }; }).filter(function (q) { return q.from; });
  var launch = parseDate(C.launch) || (QS[0] ? QS[0].from : today());
  var pre = today() < launch;
  var previewOn = C.preview === true || (C.preview === "auto" && pre);
  /* Reviewers open every season with ?review=code, and add &date=YYYY-MM-DD to see the site as on that day. While the preview ribbon is on, ?all=1 and ?date= work without the code. */
  var review = !!C.openAll, testDate = null, mayReview = false, coded = false;
  (function () {
    var m = /[?&]review=([^&#]*)/.exec(location.search), on = false, d = null;
    try { on = window.sessionStorage.getItem("dw-review") === "1"; d = window.sessionStorage.getItem("dw-date"); } catch (e) {}
    try { if (m && C.reviewCode && decodeURIComponent(m[1]) === C.reviewCode) on = true; } catch (e) {}
    if (previewOn && /[?&]all=1/.test(location.search)) on = true;
    if (/[?&]all=0/.test(location.search)) on = false;
    m = /[?&]date=(\d{4}-\d{2}-\d{2}|off)/.exec(location.search);
    if (m && (previewOn || on)) d = m[1] === "off" ? null : m[1];
    if (!previewOn && !on) d = null;
    try { window.sessionStorage.setItem("dw-review", on ? "1" : "0"); if (d) window.sessionStorage.setItem("dw-date", d); else window.sessionStorage.removeItem("dw-date"); } catch (e) {}
    if (on) review = true; testDate = parseDate(d); coded = on; mayReview = previewOn || on;
  })();
  function clock() { return testDate || today(); }
  function seasonOf(id) { for (var i = 0; i < QS.length; i++) if (QS[i].vaccines.indexOf(id) >= 0) return QS[i]; return null; }
  /* A test date wins over "every season open", so a reviewer can also see one day of the year after launch. */
  function seasonOpen(q) { return (review && !testDate) || !q || q.n === 1 || clock() >= q.from; }
  function isOpen(id) { return seasonOpen(seasonOf(id)); }
  function openVids() { return VIDS.filter(isOpen); }
  function currentSeason() { var t = clock(), cur = QS[0] || null; QS.forEach(function (q) { if (t >= q.from) cur = q; }); return cur; }
  function nextSeason() { var t = clock(); for (var i = 0; i < QS.length; i++) if (QS[i].from > t && QS[i].n > 1) return QS[i]; return null; }
  function daysTo(d) { return Math.round((d - clock()) / 864e5); }
  function fmtDay(d) { try { return new Intl.DateTimeFormat(lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { day: "numeric", month: "long" }).format(d); } catch (e) { return fmtDate(d); } }
  function fmtMonths(q) { try { var f = new Intl.DateTimeFormat(lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { month: "long", year: "numeric" }); return f.format(q.from) + L(" إلى ", " to ") + f.format(q.to); } catch (e) { return ""; } }
  function lockNote(id) { var q = seasonOf(id); return q ? L("يفتح في ", "Opens on ") + fmtDate(q.from) : ""; }
  function lc(t) { t = String(t); return /^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }

  /* ---------- data service: the campaign server when present, otherwise the optional sheet, otherwise nothing ---------- */
  var isApp = /[?&]app=1/.test(location.search) || !!window.Capacitor || window.navigator.standalone === true || !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  var utm = (function () { var o = {}; (location.search || "").replace(/[?&](utm_[a-z]+)=([^&]*)/g, function (_, k, v) { try { o[k] = decodeURIComponent(v).slice(0, 60); } catch (e) {} }); return o; })();
  var apiReady = null, apiNow = "";
  function apiRoot() {
    if (apiReady) return apiReady;
    var set = C.apiBase || "", known = null;
    if (set && set !== "auto") { apiNow = set.replace(/\/$/, "") + "/api/"; apiReady = Promise.resolve(apiNow); return apiReady; }
    // Inside the phone apps the pages are packed with the app, so "auto" looks for the server at the public address of the site.
    if (set === "auto" && window.Capacitor && /^https?:\/\//.test(C.siteUrl || "")) { apiNow = C.siteUrl.replace(/\/$/, "") + "/api/"; apiReady = Promise.resolve(apiNow); return apiReady; }
    if (set !== "auto" || !/^https?:$/.test(location.protocol) || window.Capacitor) { apiReady = Promise.resolve(""); return apiReady; }
    var guess = new URL("api/", document.baseURI).href;
    try { known = window.sessionStorage.getItem("dw-api"); } catch (e) {}
    if (known !== null) { apiNow = known; apiReady = Promise.resolve(known); return apiReady; }
    apiReady = fetch(guess + "health", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.ok ? guess : ""; }).catch(function () { return ""; })
      .then(function (b) { apiNow = b; try { window.sessionStorage.setItem("dw-api", b); } catch (e) {} return b; });
    return apiReady;
  }
  function hasApi() { return !!apiNow || !!C.backendUrl; }
  function send(type, data) {
    var payload = JSON.stringify(Object.assign({ type: type, lang: lang, page: route(), app: isApp ? 1 : 0 }, utm, data || {}));
    apiRoot().then(function (b) {
      var url = b ? b + (type === "score" ? "score" : "event") : C.backendUrl; if (!url) return;
      try { fetch(url, { method: "POST", body: payload, headers: { "Content-Type": "text/plain" }, mode: b ? "cors" : "no-cors" }).catch(function () {}); } catch (e) {}
    });
  }
  function apiGet(path) {
    return apiRoot().then(function (b) {
      if (b) return fetch(b + path).then(function (r) { return r.ok ? r.json() : null; });
      if (C.backendUrl && /^(scores|videos|stats)$/.test(path)) return fetch(C.backendUrl + "?action=" + path).then(function (r) { return r.json(); });
      return null;
    }).catch(function () { return null; });
  }
  function apiPost(path, body) {
    return apiRoot().then(function (b) {
      if (!b) return { ok: false, error: "offline" };
      return fetch(b + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); });
    }).catch(function () { return { ok: false, error: "network" }; });
  }
  var api = apiGet;

  /* ---------- pictograms ---------- */
  var PICT = {
    flu: '<circle cx="24" cy="24" r="9"/><path d="M24 9v4M24 35v4M9 24h4M35 24h4M13.4 13.4l2.8 2.8M31.8 31.8l2.8 2.8M34.6 13.4l-2.8 2.8M16.2 31.8l-2.8 2.8"/><circle class="f" cx="24" cy="24" r="3.4"/>',
    hpv: '<path d="M15 43l15-25c3-6-1-11-6-11s-9 5-6 11l15 25"/><circle class="f" cx="24" cy="14" r="2.6"/>',
    measles: '<circle cx="24" cy="24" r="15"/><circle class="f" cx="18" cy="19" r="2.2"/><circle class="f" cx="29" cy="17" r="1.8"/><circle class="f" cx="31" cy="27" r="2.4"/><circle class="f" cx="21" cy="30" r="1.9"/><circle class="f" cx="24" cy="23" r="1.4"/>',
    hepb: '<path d="M7 21c0-7 9-10 19-10s15 5 15 11c0 5-6 7-11 10-5 3-8 6-13 6-7 0-10-9-10-17z"/><path class="f" d="M30 19a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/>',
    pneumo: '<path d="M24 7v13"/><path d="M24 20c-4 0-9 4-11 10-2 6-2 11 1 12 4 1 9-3 10-8zM24 20c4 0 9 4 11 10 2 6 2 11-1 12-4 1-9-3-10-8z"/><circle class="f" cx="17" cy="33" r="2.4"/><circle class="f" cx="31" cy="33" r="2.4"/>',
    mening: '<path d="M6 25L42 8 31 42l-8-13z"/><path d="M23 29L42 8"/><circle class="f" cx="12" cy="38" r="3"/>',
    hepa: '<path d="M13 9h22l-3 31H16z"/><path d="M14.6 21c4-3 7 3 10.4 0s6-2 8.6 0"/><circle class="f" cx="21" cy="30" r="2.4"/><circle class="f" cx="28" cy="34" r="1.7"/>',
    varicella: '<path d="M17 8L6 14l4 9 5-3v20h18V20l5 3 4-9-11-6c-1 3-4 5-7 5s-6-2-7-5z"/><circle class="f" cx="20" cy="23" r="2.2"/><circle class="f" cx="28" cy="27" r="1.8"/><circle class="f" cx="21" cy="33" r="1.6"/>'
  };
  function pict(id) { return '<svg class="pict" viewBox="0 0 48 48" aria-hidden="true">' + (PICT[id] || "") + "</svg>"; }
  var DROP = '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M17 2c7 9 11 14 11 20a11 11 0 0 1-22 0c0-6 4-11 11-20z" fill="#0B67B2"/><path d="M12 22a5 5 0 0 0 5 5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';

  /* ---------- shared pieces ---------- */
  function refs(ids, order) {
    return (ids || []).map(function (id) { var s = DW.sources[id]; if (!s) return ""; var n = order ? order.indexOf(id) + 1 : 0; return '<a class="ref" href="' + s.u + '" target="_blank" rel="noopener" title="' + esc(s.t) + '">[' + (n || L("المصدر", "source")) + "]</a>"; }).join(" ");
  }
  /* Arabic names carry the English name in brackets. short() drops it where space is tight or the text is read aloud. */
  function short(t) { t = String(t == null ? "" : t); return lang === "ar" ? t.replace(/\s*\((?=[^)]*[A-Za-z])[^)]*\)/g, "").trim() : t; }
  /* The same name on a page: the English part in a lighter span of its own. */
  function nameHTML(t) { t = esc(t == null ? "" : t); return lang === "ar" ? t.replace(/\s*(\((?=[^)]*[A-Za-z])[^)]*\))/g, ' <span class="nen" dir="ltr">$1</span>') : t; }
  /* What the disease is, in two short everyday sentences. */
  function plainHTML(v) { return v && v.plain ? '<p class="plain"><b>' + L("بكلمات بسيطة:", "In plain words:") + "</b> " + esc(T(v.plain)) + "</p>" : ""; }
  /* Sources by name: who says so, and when. */
  function srcOf(id) { return DW.sources[id] || (DW.csources || {})[id] || null; }
  function srcName(id) { var s = srcOf(id); return s ? (s.n ? T(s.n) : String(s.t).split(". ")[0]) : ""; }
  function srcList(ids) { var seen = {}; return (ids || []).filter(function (id) { var n = srcName(id); if (!n || seen[n]) return false; seen[n] = 1; return true; }); }
  function refNames(ids) { return srcList(ids).map(function (id) { var s = srcOf(id); return s.u ? '<a class="refn" href="' + s.u + '" target="_blank" rel="noopener" title="' + esc(s.t) + '">' + esc(srcName(id)) + "</a>" : '<span class="refn">' + esc(srcName(id)) + "</span>"; }).join(L("، ", ", ")); }
  function refText(ids) { return srcList(ids).map(srcName).join(L("، ", ", ")); }
  function stamps() { return store.get("dw-stamps", {}); }
  function cardHTML() {
    var st = stamps(), n = VIDS.filter(function (id) { return st[id]; }).length, all = VIDS.length;
    return '<div class="acard" id="card"><header><b>' + L("بطاقة الوعي 2027", "Awareness card 2027") + '</b><span class="small">' + L(n + " من " + all + " أختام", n + " of " + all + " stamps") + '</span></header><div class="slots">' +
      DW.vaccines.map(function (v) {
        var open = isOpen(v.id), q = seasonOf(v.id);
        return '<a class="slot' + (open ? "" : " locked") + '" style="--bg:' + v.bg + ";--deep:" + v.deep + '" href="' + link(v.id) + '">' + pict(v.id) + "<b>" + nameHTML(T(v.name)) + "</b><small>" + (open ? T(v.tag) : lockNote(v.id)) + "</small>" + (st[v.id] ? '<span class="stamp">' + L("تمّ", "Done") + "</span>" : "") + (q ? '<i class="qn">' + q.n + "</i>" : "") + "</a>";
      }).join("") + '</div><p class="small" style="margin-top:10px">' +
      (n === all ? L("أكملتَ البطاقة. شاركها وادعُ غيرك إلى جمع الأختام.", "Card complete. Share it and invite someone else to collect the stamps.") : L("ختمان في كل موسم. افتح مطعوم الموسم وأجب عن سؤاله لتحصل على الختم.", "Two stamps each season. Open a vaccine of the season and answer its question to earn the stamp.")) + "</p></div>";
  }
  function filmHTML(id) {
    var f = (C.videos || {})[id], v = vac(id);
    if (!f) return "";
    if (!isOpen(id)) return '<div class="film"><div class="ph lockph" style="background:' + v.bg + '">' + icon("lock") + "<span>" + lockNote(id) + "</span></div></div>";
    if (!f.ready && !f.youtube) return '<div class="film"><div class="ph" style="background:' + v.bg + '">' + pict(id) + "<span>" + L("الفيلم قيد الإعداد", "Film in preparation") + "</span></div></div>";
    if (f.youtube) return '<div class="film" data-yt="' + esc(f.youtube) + '"><button class="ph" data-act="yt" style="border:0;cursor:pointer;background:' + v.bg + '">' + pict(id) + "<span>" + L("شغّل الفيلم", "Play the film") + "</span></button></div>";
    return '<div class="film"><video controls playsinline preload="none" poster="' + f.poster + '" aria-label="' + esc(short(T(v.vac))) + '"><source src="' + f.file + '" type="video/mp4"></video></div>';
  }
  function mythHTML(m) {
    var tr = m.t && DW.tricks[m.t];
    return '<details class="myth"><summary><span class="stamp no">' + L("إشاعة", "Rumour") + "</span><span>" + T(m.claim) + '</span></summary><div class="ans"><span class="stamp">' + L("حقيقة", "Fact") + "</span><p>" + T(m.fact) + refs([m.s]) + "</p>" +
      (tr ? '<p class="small muted">' + L("الحيلة المستخدمة: ", "The trick at work: ") + "<b>" + T(tr.name) + "</b>. " + T(tr.desc) + "</p>" : "") + "</div></details>";
  }
  function shareRow(p) {
    var base = C.siteUrl ? C.siteUrl.replace(/\/$/, "") + "/" + (p === "home" ? "" : p + ".html") : location.href.split("#")[0] + "#" + p;
    var text = L("جرعة وعي: معلومة موثوقة عن ", "A Dose of Awareness: reliable information on ") + (vac(p) ? short(T(vac(p).vac)) : T(C.campaign)) + " " + base;
    return '<div class="row noprint"><button class="btn line" data-act="copy" data-text="' + esc(base) + '">' + L("انسخ الرابط", "Copy link") + '</button><a class="btn line" href="https://wa.me/?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">' + L("أرسل عبر واتساب", "Send on WhatsApp") + "</a></div>";
  }

  /* ---------- header, tab bar and footer ---------- */
  var ICON = {
    home: '<path d="M4 11.5 12 4l8 7.5M6.5 10v9.5h11V10"/>',
    checker: '<path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6z"/><path d="M9 12l2.2 2.2 4-4.2"/>',
    myths: '<path d="M5 5h14v10h-9l-4 4v-4H5z"/><path d="M9 9h6M9 12h4"/>',
    play: '<rect x="3.5" y="7" width="17" height="10" rx="5"/><path d="M8 10.5v3M6.5 12h3"/><circle cx="15.3" cy="11" r=".6"/><circle cx="17.2" cy="13" r=".6"/>',
    teams: '<circle cx="8.5" cy="9" r="2.6"/><circle cx="16" cy="10" r="2.1"/><path d="M3.5 18.5c.6-3 2.6-4.6 5-4.6s4.4 1.6 5 4.6M14.2 14.2c2.6-.5 4.9.9 5.8 4.3"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    omar: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    doctors: '<path d="M6 3.5v5a4 4 0 0 0 8 0v-5M10 12.5v2.5a4.5 4.5 0 0 0 9 0V14"/><circle cx="19" cy="11.5" r="2.5"/><path d="M5 3.5h2M13 3.5h2"/>',
    films: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
    year: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2.5M13.5 14H16M8 17h2.5"/>',
    feedback: '<path d="M4.5 5h15v11h-8l-4.5 4v-4h-2.5z"/><path d="M9 10.5l2 2 4-4"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'
  };
  function icon(k) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + "</svg>"; }
  function sections() {
    if (solo) return [[homeId(), L("الرئيسية", "Home")], ["omar", L("اسأل د. عمر", "Ask Dr Omar")]].concat(sections2());
    return [[homeId(), L("الرئيسية", "Home")], ["doctors", L("الطبيبان", "Doctors")], ["omar", L("اسأل د. عمر", "Ask Dr Omar"), "omar"], ["salma", L("اسأل د. سلمى", "Ask Dr Salma"), "salma"]].concat(sections2());
  }
  /* the sections after the doctors, the same in both editions */
  function sections2() {
    return [["year", L("مواسم الحملة", "The seasons")], ["videos", L("الأفلام", "Films")], ["myths", L("إشاعات وحقائق", "Rumours and facts")], ["play", L("العب وتعلّم", "Play and learn")],
      ["checker", L("أي مطعوم أسأل عنه؟", "Which vaccine?")], ["feedback", L("رأيك وخلاصتك", "Your feedback and summary")], ["teams", L("فرق الطلبة وخطة الأفلام", "Student teams and reels plan")],
      ["workshop", L("ورشة المهني الصحي على وسائل التواصل", "Health professional on social media workshop")], ["students", L("ملتقى الطلبة", "Student hub")], ["impact", L("أثر الحملة", "Campaign impact")], ["about", L("عن الحملة والمصادر", "About and sources")]].concat(isApp ? [["home", L("صفحة الحملة", "Campaign page")]] : [["today", L("جرعة اليوم", "Today's dose")]]);
  }
  /* The centre's mark, faint, behind a card. The official logo when its file is in place, the campaign's seal until then. */
  function wmHTML() { var a = C.watermark || C.watermarkFallback || ""; return a ? '<img class="wm" data-wm src="' + a + '" alt="">' : ""; }
  function wmFix() { qsa("img[data-wm]").forEach(function (im) { if (im.getAttribute("data-wm") === "1") return; im.setAttribute("data-wm", "1"); im.addEventListener("error", function () { if (C.watermarkFallback && im.getAttribute("src") !== C.watermarkFallback) im.setAttribute("src", C.watermarkFallback); else im.remove(); }); }); }
  function logosHTML(cls) { return (C.logos || []).map(function (l) { return '<img class="' + cls + '" data-opt src="' + l.src + '" alt="' + esc(T(l.alt)) + '">'; }).join(""); }
  var DOCS = ["doctors", "about-omar", "about-salma", "omar", "record"];
  /* wide: the entry "Doctors" also stands for the pages behind it, where no entry of their own is shown beside it */
  function current(id, p, wide) { return id === p || (id === "play" && p === "games") || (id === "year" && VIDS.indexOf(p) >= 0) || (id === "doctors" && DOCS.indexOf(p) >= 0 && (wide || p.indexOf("about-") === 0)) ? ' aria-current="page"' : ""; }
  /* One entry of the header or the menu. A doctor's own entry opens that doctor's page and is remembered as the last pick. */
  function navA(i, p, wide) {
    var D = DW.doctors;
    if (i[2] === "salma") return D ? '<a href="' + D.room("salma") + '"' + D.open("salma") + ">" + i[1] + "</a>" : "";
    return '<a href="' + link(i[0]) + '"' + (i[2] && D ? D.open(i[2]) : "") + current(i[0], p, wide) + ">" + i[1] + "</a>";
  }
  function ribbonHTML() {
    var h = "";
    if (previewOn) h += '<div class="ribbon">' + L("نسخة تجريبية قبل الإطلاق، بانتظار المراجعة والاعتماد", "Pre-launch preview, pending review and approval") + "</div>";
    var whole = full && review && !testDate;
    if ((review && !C.openAll) || testDate) h += '<div class="ribbon rv' + (whole ? " full" : "") + '">' + (whole ? L("الموقع كاملاً: كل المواسم مفتوحة. تقدّمه د. سمر ملحم.", "The full website: every season is open. Presented by Dr Samar J. Melhem.") : (review && !C.openAll ? (testDate ? L("وضع المراجعة.", "Review mode.") : L("وضع المراجعة: كل المواسم مفتوحة.", "Review mode: every season is open.")) : "") + (testDate ? " " + L("الموقع معروض كما في ", "The site is shown as on ") + fmtDate(testDate) + "." : "")) + ' <button data-act="review-off">' + (whole ? L("عُد إلى عرض الحملة الموسمي", "Back to the seasonal campaign") : L("عُد إلى العرض العادي", "Back to the normal view")) + "</button></div>";
    return h;
  }
  function headerHTML(p) {
    var s = sections();
    return ribbonHTML() +
      '<div class="top"><div class="wrap"><a class="brand" href="' + link(homeId()) + '">' + logosHTML("ulogo") + DROP + '<span class="bn"><b>' + T(appName) + "</b>" + (ownName ? '<small class="from">' + L("من حملة ", "from the ") + T(campName) + L("", " campaign") : "<small>" + T(C.unit)) + '</small></span></a><nav class="nav" aria-label="' + L("أقسام الموقع", "Site sections") + '">' +
      s.filter(function (i) { return !i[2]; }).slice(0, 6).map(function (i) { return navA(i, p, true); }).join("") + "</nav>" +
      '<button class="langbtn" data-act="lang" lang="' + (lang === "ar" ? "en" : "ar") + '">' + (lang === "ar" ? "English" : "العربية") + "</button>" +
      '<details class="menu"><summary aria-label="' + L("القائمة", "Menu") + '">' + icon("menu") + '</summary><div class="sheet">' + s.map(function (i) { return navA(i, p); }).join("") + "</div></details></div></div>";
  }
  function tabsHTML(p) {
    var mid = solo ? "omar" : "doctors";
    var t = [[homeId(), L("الرئيسية", "Home"), "home"], ["year", L("المواسم", "Seasons"), "year"], solo ? ["omar", L("د. عمر", "Dr Omar"), "omar"] : ["doctors", L("الطبيبان", "Doctors"), "doctors"], ["videos", L("الأفلام", "Films"), "films"], ["play", L("العب", "Play"), "play"]];
    var on = function (id) { return id === p || (id === "play" && p === "games") || (id === "year" && (VIDS.indexOf(p) >= 0 || p === "checker")) || (id === "doctors" && DOCS.indexOf(p) >= 0); };
    return t.map(function (i) { return '<a class="' + (i[0] === mid ? "mid" : "") + '" href="' + link(i[0]) + '"' + (on(i[0]) ? ' aria-current="page"' : "") + ">" + icon(i[2]) + "<span>" + i[1] + "</span></a>"; }).join("");
  }
  function footerHTML() {
    var soc = C.social || {}, links = [["instagram", "Instagram"], ["facebook", "Facebook"], ["youtube", "YouTube"], ["tiktok", "TikTok"]].filter(function (s) { return soc[s[0]]; });
    var ppl = (C.people || []).map(function (x) { return '<div class="cr"><span>' + T(x.role) + "</span><b>" + T(x.name) + "</b><span>" + T(x.title) + "</span></div>"; }).join("");
    return '<div class="wrap fgrid"><div class="stack"><b class="fname">' + T(C.campaign) + "</b><span>" + T(C.slogan) + "</span><span>" + T(C.owner) + "</span><span>" + T(C.unit) + "</span>" + ((C.logos || []).length ? '<div class="logos">' + logosHTML("flogo") + "</div>" : "") + "</div>" +
      '<div class="stack"><b>' + L("عن المعلومات", "About the information") + "</b><span>" + L("المعلومات هنا للتوعية ولا تغني عن استشارة الطبيب أو الصيدلاني.", "This information is for awareness and does not replace advice from your doctor or pharmacist.") + "</span><span>" +
      L("المرجع الأول وزارة الصحة الأردنية ومنظمة الصحة العالمية، ثم الهيئات العلمية الأخرى. كل معلومة موثقة بمصدرها.", "The first references are the Jordanian Ministry of Health and WHO, then other scientific bodies. Every statement carries its source.") + "</span><span>" +
      L("آخر مراجعة علمية: ", "Last scientific review: ") + fmtDate(parseDate(C.reviewed) || today()) + "</span></div>" +
      '<div class="stack"><b>' + L("تابع وشارك", "Follow and share") + "</b>" +
      (links.length ? '<div class="row">' + links.map(function (s) { return '<a href="' + soc[s[0]] + '" target="_blank" rel="noopener">' + s[1] + "</a>"; }).join("") + "</div>" : "<span>" + L("قنوات الحملة تُعلن عند الانطلاق.", "Campaign channels will be announced at launch.") + "</span>") +
      "<span>" + T(C.hashtag) + "</span>" + (DW.doctors && !solo ? '<span class="fdocs">' + L("الطبيبان الافتراضيان: ", "The two virtual doctors: ") + '<a href="' + link("omar") + '"' + DW.doctors.open("omar") + ">" + DW.doctors.name("omar") + "</a>" + L(" و", " and ") + '<a href="' + DW.doctors.room("salma") + '"' + DW.doctors.open("salma") + ">" + DW.doctors.name("salma") + '</a>. <a href="' + link("doctors") + '">' + L("اختر طبيبك", "Choose your doctor") + "</a></span>" : "") + '<a href="' + link("feedback") + '">' + L("قل لنا رأيك وخذ خلاصتك", "Give your feedback and take your summary") + '</a><a href="' + link("impact") + '">' + L("أثر الحملة وطريقة قياسه", "Campaign impact and how it is measured") + "</a><span>" +
      L("لا يجمع الموقع بيانات شخصية عن الزوار ولا يستخدم ملفات تتبع.", "The site collects no personal data about visitors and uses no tracking cookies.") + "</span>" + (C.contactEmail ? "<span>" + esc(C.contactEmail) + "</span>" : "") + "</div></div>" +
      '<div class="wrap credits">' + ppl + '<div class="cr legal"><span>' + T(C.copyright) + '</span><a href="' + link("about") + '">' + L("عن الحملة والمصادر والخصوصية", "About, sources and privacy") + "</a></div></div>";
  }

  /* ---------- pages ---------- */
  DW.pages = {}; DW.after = {}; DW.acts = {};

  function listSec(id, title, items, srcIds, order) {
    return '<section class="sec" id="' + id + '"><h2>' + title + '</h2><ul class="clean">' + items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + '</ul><p class="small">' + refs(srcIds, order) + "</p></section>";
  }

  function lockedPage(id) {
    var v = vac(id), q = seasonOf(id), d = daysTo(q.from), mates = q.vaccines.filter(function (x) { return x !== id; }).map(function (x) { return short(T(vac(x).vac)); });
    return '<div style="--bg:' + v.bg + ";--deep:" + v.deep + '"><section class="vhead"><div class="wrap"><div class="stack">' + vchips(id) + "<h1>" + nameHTML(T(v.vac)) + '</h1><div><span class="sticker" style="background:#fff">' + T(v.tag) + "</span></div></div>" + pict(id) + "</div></section>" +
      '<div class="wrap"><div class="soon"><span class="stamp no">' + L("قريباً", "Soon") + "</span><h2>" + L("تفتح هذه النشرة يوم ", "This leaflet opens on ") + fmtDate(q.from) + "</h2><p>" +
      L("هي جزء من حملة «" + T(q.s.name) + "»" + (mates.length ? " مع " + mates.join(" و") : "") + ". بقي " + d + " يوماً.", "It is part of the " + T(q.s.name) + " campaign" + (mates.length ? ", together with the " + mates.map(lc).join(" and the ") : "") + ". " + d + " days to go.") + "</p><p>" +
      L("إن كان سؤالك عن هذا المطعوم لا ينتظر، فاسأل طبيبك أو الصيدلاني اليوم.", "If your question about this vaccine cannot wait, ask your doctor or pharmacist today.") + "</p>" +
      (id === "mening" ? '<div class="note y"><b>' + L("مسافر للعمرة أو الحج قبل هذا الموعد؟", "Travelling for Umrah or Hajj before then?") + "</b><p>" + L("مطعوم السحايا الرباعي شرط لدخول السعودية، ويؤخذ قبل الوصول بعشرة أيام على الأقل. احسب آخر موعد لك:", "The meningococcal ACWY vaccine is an entry requirement for Saudi Arabia and is given at least ten days before arrival. Work out your deadline:") + " " + refs(["ksa-1447"]) + "</p></div>" + TOOLS.mening() : "") +
      '<div class="row"><a class="btn" href="' + link("year") + '">' + L("مواسم الحملة الأربعة", "The four seasons of the campaign") + '</a><a class="btn line" href="' + link("omar") + '">' + L("اسأل د. عمر عن مطعومَي هذا الموسم", "Ask Dr Omar about this season's two vaccines") + "</a></div></div></div></div>";
  }
  function vchips(id) {
    return '<div class="chips">' + DW.vaccines.map(function (x) { return '<a class="chip' + (isOpen(x.id) ? "" : " shut") + '" style="text-decoration:none' + (x.id === id ? ";background:var(--ink);color:var(--paper);border-color:var(--ink)" : "") + '" href="' + link(x.id) + '">' + short(T(x.name)) + "</a>"; }).join("") + "</div>";
  }
  function vaccinePage(id) {
    if (!isOpen(id)) return lockedPage(id);
    var v = vac(id), o = v.src, st = stamps();
    var myths = DW.myths.filter(function (m) { return m.v === id; });
    var toc = [["who", L("من يحتاجه؟", "Who needs it?")], ["dose", L("متى وكم جرعة؟", "When and how many doses?")], ["jordan", L("أين أجده في الأردن؟", "Where in Jordan?")], ["safety", L("هل هو مأمون؟", "Is it safe?")], ["scene", L("مشهد من الحياة", "A scene from daily life")], ["try", L("جرّب بنفسك", "Try it yourself")], ["rumours", L("إشاعات وحقائق", "Rumours and facts")], ["stampq", L("سؤال الختم", "Stamp question")], ["sources", L("المصادر", "Sources")]];
    return '<div style="--bg:' + v.bg + ";--deep:" + v.deep + '"><section class="vhead"><div class="wrap"><div class="stack">' + vchips(id) +
      "<h1>" + nameHTML(T(v.vac)) + '</h1><div><span class="sticker" style="background:#fff">' + T(v.tag) + "</span></div>" + plainHTML(v) + "<p>" + T(v.intro) + "</p></div>" + pict(id) + "</div></section>" +
      '<div class="wrap">' + (v.pending ? '<p class="note y" style="margin-top:18px">' + L("نشرة جديدة أُضيفت للحملة السنوية. هي بانتظار مراجعة أعضاء هيئة التدريس قبل افتتاح موسمها.", "A new leaflet added for the year-long campaign. It is awaiting faculty review before its season opens.") + "</p>" : "") +
      '<div class="row" style="padding-top:18px"><a class="btn go" data-act="o-about" data-v="' + id + '" href="' + link("omar", "?v=" + id) + '">' + icon("omar") + L("اسأل د. عمر عن هذا المطعوم", "Ask Dr Omar about this vaccine") + '</a></div><div class="stats" style="padding-top:18px">' + v.stats.map(function (s) { return '<div class="stat"><b>' + T(s.n) + "</b><span>" + T(s.l) + refs([s.s], o) + "</span></div>"; }).join("") + "</div>" +
      '<div class="leaf"><nav class="toc" aria-label="' + L("أقسام النشرة", "Leaflet sections") + '">' + toc.map(function (t) { return '<a href="#' + t[0] + '" data-act="jump">' + t[1] + "</a>"; }).join("") + "</nav><div>" +
      listSec("who", toc[0][1], T(v.who), v.whoSrc, o) + listSec("dose", toc[1][1], T(v.dose), v.doseSrc, o) + listSec("jordan", toc[2][1], T(v.jordan), v.jordanSrc, o) + listSec("safety", toc[3][1], T(v.safety), v.safetySrc, o) +
      '<section class="sec" id="scene"><h2>' + toc[4][1] + '</h2><div class="scene">' + filmHTML(id) + '<div class="stack"><p class="quote">' + T(v.story) + '</p><p class="small muted">' + L("مشهد توضيحي بشخصيات متخيَّلة.", "An illustrative scene with invented characters.") + "</p></div></div></section>" +
      '<section class="sec" id="try"><h2>' + toc[5][1] + "</h2>" + (TOOLS[id] ? TOOLS[id]() : "") + "</section>" +
      '<section class="sec" id="rumours"><h2>' + toc[6][1] + "</h2>" + myths.map(mythHTML).join("") + '<p><a href="' + link("myths") + '">' + L("كل الإشاعات والحقائق", "All rumours and facts") + "</a></p></section>" +
      '<section class="sec" id="stampq"><h2>' + toc[7][1] + '</h2><div class="tool" id="sq"><p><b>' + T(v.check.q) + "</b></p>" +
      (st[id] ? '<div class="row"><span class="stamp">' + L("تمّ", "Done") + "</span><span>" + L("حصلت على ختم هذا المطعوم.", "You have this vaccine's stamp.") + "</span></div>" : '<div class="pair"><button class="btn fact" data-act="stamp" data-id="' + id + '" data-a="1">' + L("حقيقة", "Fact") + '</button><button class="btn rumour" data-act="stamp" data-id="' + id + '" data-a="0">' + L("إشاعة", "Rumour") + "</button></div>") +
      '<div class="out" id="sq-out" role="status"></div></div></section>' +
      '<section class="sec"><div class="cta"><b>' + T(v.cta) + "</b>" + shareRow(id) + "</div></section>" +
      '<section class="sec" id="sources"><h2>' + toc[8][1] + '</h2><ol class="src">' + o.map(function (sid) { var s = DW.sources[sid]; return "<li>" + esc(s.t) + ' <a href="' + s.u + '" target="_blank" rel="noopener">' + esc(s.u) + "</a></li>"; }).join("") + "</ol></section></div></div></div></div>";
  }
  VIDS.forEach(function (id) { DW.pages[id] = function () { return vaccinePage(id); }; });

  /* ---------- per-vaccine tools ---------- */
  function tick(id, label) { return '<label class="tick" for="' + id + '"><input type="checkbox" id="' + id + '"><span>' + label + "</span></label>"; }
  var TOOLS = {
    flu: function () {
      return '<div class="tool"><p><b>' + L("هل أنت من الفئات ذات الأولوية؟", "Are you in a priority group?") + '</b></p><div class="grid2">' +
        tick("fl-chronic", L("عندي مرض مزمن: سكري، ربو، قلب، رئة، كلى", "I have a chronic condition: diabetes, asthma, heart, lung, kidney")) + tick("fl-preg", L("أنا حامل", "I am pregnant")) + tick("fl-old", L("عمري 65 عاماً أو أكثر", "I am 65 or older")) + tick("fl-kid", L("طفلي بين 6 أشهر و5 سنوات", "My child is between 6 months and 5 years")) + tick("fl-hcw", L("أعمل أو أتدرب في المجال الصحي", "I work or train in health care")) + tick("fl-home", L("أعيش مع شخص من هذه الفئات", "I live with someone in these groups")) +
        '</div><div class="row"><button class="btn" data-act="tool-flu">' + L("اعرف أولويتك", "See your priority") + '</button></div><div class="out" id="fl-out" role="status"></div></div>';
    },
    hpv: function () {
      return '<div class="tool"><p><b>' + L("كم جرعة بحسب العمر؟", "How many doses for this age?") + '</b></p><div class="grid2"><label class="field" for="hp-age">' + L("العمر بالسنوات", "Age in years") + '<input type="number" id="hp-age" min="5" max="60" inputmode="numeric" value="12"></label>' + tick("hp-imm", L("يوجد ضعف في المناعة", "Weakened immunity")) +
        '</div><div class="row"><button class="btn" data-act="tool-hpv">' + L("اعرض الجدول", "Show the schedule") + '</button></div><div class="out" id="hp-out" role="status"></div></div>';
    },
    measles: function () {
      return '<div class="tool"><p><b>' + L("لماذا نحتاج 95%؟ جرّب بنفسك", "Why 95%? Try it yourself") + "</b></p><p class=\"small\">" + L("400 شخص في مدرسة. اختر نسبة المطعَّمين بجرعتين ثم أدخل مصاباً واحداً.", "A school of 400 people. Choose the share vaccinated with two doses, then introduce one case.") +
        '</p><label class="field" for="ms-cov">' + L("نسبة المطعَّمين: ", "Vaccinated: ") + '<output id="ms-val">80%</output><input type="range" id="ms-cov" min="40" max="99" value="80" data-input="herd-val"></label><div class="row"><button class="btn" data-act="herd-run">' + L("أدخل مصاباً", "Introduce a case") + '</button></div><canvas class="herd" id="ms-canvas" width="400" height="400" aria-label="' + L("شبكة تمثل 400 شخص", "Grid of 400 people") + '"></canvas><div class="legend"><span><i style="background:#0B7D61"></i>' + L("محمي بالمطعوم", "Protected by vaccine") + '</span><span><i style="background:#fff"></i>' + L("غير محمي", "Unprotected") + '</span><span><i style="background:#C22D38"></i>' + L("أصيب", "Infected") + '</span></div><div class="out" id="ms-out" role="status"></div><p class="small muted">' +
        L("محاكاة مبسّطة للتوضيح: كل مصاب يخالط 12 شخصاً، وجرعتان تحميان 97% ممن يتلقونهما.", "A simplified illustration: each case contacts 12 people, and two doses protect 97% of those who receive them.") + "</p></div>";
    },
    hepb: function () {
      return '<div class="tool"><p><b>' + L("هل تلقيت المطعوم رضيعاً؟", "Were you vaccinated as an infant?") + '</b></p><div class="grid2"><label class="field" for="hb-year">' + L("سنة الميلاد", "Year of birth") + '<input type="number" id="hb-year" min="1930" max="2026" inputmode="numeric" value="1990"></label><label class="field" for="hb-d1">' + L("تاريخ الجرعة الأولى، إن بدأت", "Date of first dose, if started") + '<input type="date" id="hb-d1"></label></div><div class="row"><button class="btn" data-act="tool-hepb">' + L("اعرض النتيجة", "Show the result") + '</button></div><div class="out" id="hb-out" role="status"></div></div>';
    },
    pneumo: function () {
      return '<div class="tool"><p><b>' + L("مواعيد جرعات طفلك", "Your child's dose dates") + '</b></p><div class="grid2"><label class="field" for="pn-dob">' + L("تاريخ ميلاد الطفل", "Child's date of birth") + '<input type="date" id="pn-dob"></label></div><div class="row"><button class="btn" data-act="tool-pneumo">' + L("احسب المواعيد", "Work out the dates") + '</button></div><div class="out" id="pn-out" role="status"></div></div>';
    },
    hepa: function () {
      return '<div class="tool"><p><b>' + L("موعدا جرعتي طفلك", "Your child's two dose dates") + '</b></p><div class="grid2"><label class="field" for="ha-dob">' + L("تاريخ ميلاد الطفل", "Child's date of birth") + '<input type="date" id="ha-dob"></label></div><div class="row"><button class="btn" data-act="tool-hepa">' + L("احسب الموعدين", "Work out the dates") + '</button></div><div class="out" id="ha-out" role="status"></div></div>';
    },
    varicella: function () {
      return '<div class="tool"><p><b>' + L("هل طفلي مشمول في البرنامج الوطني؟", "Is my child covered by the national programme?") + '</b></p><div class="grid2"><label class="field" for="vz-dob">' + L("تاريخ ميلاد الطفل", "Child's date of birth") + '<input type="date" id="vz-dob"></label></div><div class="row"><button class="btn" data-act="tool-varicella">' + L("اعرض النتيجة", "Show the result") + '</button></div><div class="out" id="vz-out" role="status"></div></div>';
    },
    mening: function () {
      return '<div class="tool"><p><b>' + L("آخر موعد لمطعوم العمرة أو الحج", "Vaccination deadline for Umrah or Hajj") + '</b></p><div class="grid2"><label class="field" for="mn-arr">' + L("تاريخ الوصول إلى السعودية", "Date of arrival in Saudi Arabia") + '<input type="date" id="mn-arr"></label><label class="field" for="mn-last">' + L("تاريخ آخر جرعة، إن وُجدت", "Date of last dose, if any") + '<input type="date" id="mn-last"></label></div><div class="row"><button class="btn" data-act="tool-mening">' + L("احسب الموعد", "Work out the deadline") + '</button></div><div class="out" id="mn-out" role="status"></div></div>';
    }
  };
  function out(id, html) { var el = qs("#" + id); if (el) el.innerHTML = html; }
  function chk(id) { var el = qs("#" + id); return !!(el && el.checked); }

  DW.acts["tool-flu"] = function () {
    var pri = chk("fl-chronic") || chk("fl-preg") || chk("fl-old") || chk("fl-kid") || chk("fl-hcw");
    out("fl-out", pri ? L("<b>أنت من الفئات ذات الأولوية.</b> لا تؤجل. المطعوم متوفر في الصيدليات بسعر 8.04 دنانير للثلاثي، واسأل مركزك الصحي عن الكميات المخصصة للفئات ذات الأولوية.", "<b>You are in a priority group.</b> Do not put it off. The vaccine is in pharmacies at 8.04 JOD for the trivalent, and your health centre can tell you about doses reserved for priority groups.")
      : chk("fl-home") ? L("<b>مطعومك يحمي من تعيش معهم.</b> من حولك أكثر عرضة للمضاعفات، وتطعيمك يقلل احتمال أن تنقل العدوى إليهم.", "<b>Your vaccine protects the people you live with.</b> They are more likely to have complications, and your dose lowers the chance of passing flu to them.")
      : L("لست من الفئات ذات الأولوية، والمطعوم ما زال مفيداً لك: يقلل احتمال المرض وأيام الغياب، ويحمي من حولك.", "You are not in a priority group, and the vaccine is still worth having: it lowers your chance of illness and days off, and protects those around you."));
  };
  DW.acts["tool-hpv"] = function () {
    var a = parseInt((qs("#hp-age") || {}).value, 10), t;
    if (!a || a < 1) t = L("اكتب العمر بالسنوات.", "Enter the age in years.");
    else if (a < 9) t = L("يبدأ التطعيم من عمر 9 سنوات.", "Vaccination starts at age 9.");
    else if (a <= 14) t = L("<b>العمر الأمثل.</b> منظمة الصحة العالمية: جرعة واحدة أو جرعتان. جدول CDC: جرعتان بينهما 6 إلى 12 شهراً.", "<b>The ideal age.</b> WHO: one or two doses. CDC schedule: two doses 6 to 12 months apart.");
    else if (a <= 20) t = L("منظمة الصحة العالمية: جرعة واحدة أو جرعتان. جدول CDC: ثلاث جرعات (اليوم، بعد شهر إلى شهرين، بعد 6 أشهر).", "WHO: one or two doses. CDC schedule: three doses (today, after 1 to 2 months, after 6 months).");
    else if (a <= 26) t = L("منظمة الصحة العالمية: جرعتان بينهما 6 أشهر. جدول CDC: ثلاث جرعات.", "WHO: two doses six months apart. CDC schedule: three doses.");
    else if (a <= 45) t = L("بين 27 و45 عاماً القرار مشترك مع الطبيب، لأن الفائدة تقل كلما زاد احتمال التعرض السابق للفيروس.", "Between 27 and 45 the decision is shared with a doctor, because the benefit falls as earlier exposure becomes more likely.");
    else t = L("لا يُنصح به عادةً بعد 45 عاماً. الأهم في هذا العمر الفحص الدوري لعنق الرحم.", "It is not usually advised after 45. At this age regular cervical screening matters most.");
    if (a >= 9 && a <= 45 && chk("hp-imm")) t += " " + L("مع ضعف المناعة: جرعتان على الأقل، والأفضل ثلاث.", "With weakened immunity: at least two doses, ideally three.");
    out("hp-out", t + ' <span class="small muted">' + L("الطبيب يحدد الجدول المناسب.", "Your doctor will set the right schedule.") + "</span>" + refs(["who-hpv-pp", "cdc-adult"]));
  };
  DW.acts["tool-hepb"] = function () {
    var y = parseInt((qs("#hb-year") || {}).value, 10), d1 = parseDate((qs("#hb-d1") || {}).value), t = "";
    if (y && y < 1995) t = L("<b>وُلدت قبل إدخال المطعوم في البرنامج الوطني عام 1995.</b> على الأغلب لم تتلقَّه رضيعاً. اسأل طبيبك عن فحص دم بسيط وعن الجرعات الثلاث.", "<b>You were born before the vaccine entered the national programme in 1995.</b> You were probably not vaccinated as an infant. Ask your doctor about a simple blood test and the three doses.");
    else if (y) t = L("<b>تلقيته على الأغلب رضيعاً ضمن البرنامج الوطني.</b> تأكد من بطاقة مطاعيمك. العاملون الصحيون يُنصحون بفحص الأجسام المضادة للتأكد من الاستجابة.", "<b>You most likely received it as an infant through the national programme.</b> Check your vaccination card. Health workers are advised to have an antibody test to confirm the response.");
    if (d1) t += "<br>" + L("مواعيد جرعاتك: الثانية ", "Your dose dates: second on ") + "<b>" + fmtDate(addMonths(d1, 1)) + "</b>" + L("، والثالثة ", ", third on ") + "<b>" + fmtDate(addMonths(d1, 6)) + "</b>.";
    out("hb-out", t || L("اكتب سنة الميلاد.", "Enter the year of birth."));
  };
  DW.acts["tool-pneumo"] = function () {
    var d = parseDate((qs("#pn-dob") || {}).value), t;
    if (!d) t = L("اختر تاريخ الميلاد.", "Choose the date of birth.");
    else if (d < new Date(2025, 0, 1)) t = L("البرنامج الوطني يشمل المواليد من 1 كانون الثاني 2025. لطفل أكبر من ذلك اسأل طبيب الأطفال عن التطعيم الاستدراكي.", "The national programme covers children born from 1 January 2025. For an older child, ask the paediatrician about catch-up vaccination.");
    else t = L("<b>طفلك مشمول في البرنامج الوطني مجاناً.</b> المواعيد التقريبية: ", "<b>Your child is covered by the national programme, free of charge.</b> Approximate dates: ") + "<br>" + L("الجرعة الأولى: ", "First dose: ") + "<b>" + fmtDate(addMonths(d, 2)) + "</b><br>" + L("الجرعة الثانية: ", "Second dose: ") + "<b>" + fmtDate(addMonths(d, 4)) + "</b><br>" + L("الجرعة المنشطة: ", "Booster: ") + "<b>" + fmtDate(addMonths(d, 12)) + "</b>";
    out("pn-out", t + refs(["moh-pcv-25"]));
  };
  DW.acts["tool-hepa"] = function () {
    var d = parseDate((qs("#ha-dob") || {}).value), t, d1, d2;
    if (!d) t = L("اختر تاريخ الميلاد.", "Choose the date of birth.");
    else {
      d1 = addMonths(d, 12); d2 = addMonths(d, 18);
      t = L("الجرعة الأولى في عمر سنة: ", "First dose at one year: ") + "<b>" + fmtDate(d1) + "</b><br>" + L("الجرعة الثانية في عمر سنة ونصف: ", "Second dose at eighteen months: ") + "<b>" + fmtDate(d2) + "</b>";
      if (d2 < today()) t += "<br>" + L("مرّ الموعدان. افتح بطاقة المطاعيم وتأكد من وجود الجرعتين، وإن لم تجدهما فاسأل المركز الصحي أو طبيب الأطفال.", "Both dates have passed. Open the vaccination card and check that both doses are there. If they are not, ask the health centre or the paediatrician.");
    }
    out("ha-out", t + refs(["petra-21"]));
  };
  DW.acts["tool-varicella"] = function () {
    var d = parseDate((qs("#vz-dob") || {}).value), t;
    if (!d) t = L("اختر تاريخ الميلاد.", "Choose the date of birth.");
    else if (d < new Date(2025, 0, 1)) t = L("البرنامج الوطني يشمل المواليد من 1 كانون الثاني 2025. لطفل أكبر لم يصب بجدري الماء ولم يتطعم، اسأل طبيب الأطفال عن الجرعتين.", "The national programme covers children born from 1 January 2025. For an older child who has not had chickenpox or the vaccine, ask the paediatrician about the two doses.");
    else t = L("<b>طفلك مشمول في البرنامج الوطني مجاناً.</b> موعد الجرعة عند إتمام السنة: ", "<b>Your child is covered by the national programme, free of charge.</b> The dose is due at twelve months: ") + "<b>" + fmtDate(addMonths(d, 12)) + "</b>";
    out("vz-out", t + refs(["jn-var-26"]));
  };
  DW.acts["tool-mening"] = function () {
    var arr = parseDate((qs("#mn-arr") || {}).value), last = parseDate((qs("#mn-last") || {}).value), t;
    if (!arr) { out("mn-out", L("اختر تاريخ الوصول.", "Choose the arrival date.")); return; }
    var dl = addDays(arr, -10), left = Math.round((dl - today()) / 864e5);
    if (last && addMonths(last, 60) >= arr && last <= dl) t = L("<b>شهادتك سارية وقت السفر</b> إذا كان المطعوم من النوع المقترن: خمس سنوات من ", "<b>Your certificate is valid at the time of travel</b> if the vaccine was the conjugate type: five years from ") + fmtDate(last) + L(". احتفظ بها مع جواز السفر.", ". Keep it with your passport.");
    else if (left < 0) t = L("<b>فات الموعد الذي تشترطه السعودية.</b> راجع المركز الصحي غداً ومعك ما يثبت السفر، واسألهم عما يلزم في حالتك.", "<b>The deadline required by Saudi Arabia has passed.</b> Go to the health centre tomorrow with proof of travel and ask what applies in your case.");
    else t = L("آخر موعد لأخذ المطعوم: ", "Last day to have the vaccine: ") + "<b>" + fmtDate(dl) + "</b>. " + (left === 0 ? L("اليوم هو آخر يوم.", "Today is the last day.") : L("بقي " + left + " يوماً. لا تنتظر اليوم الأخير.", left + " days left. Do not wait for the last day.")) + (last ? " " + L("شهادتك السابقة لا تغطي هذه الرحلة.", "Your earlier certificate does not cover this trip.") : "");
    out("mn-out", t + refs(["ksa-1447", "moh-hajj-26"]));
  };

  /* Herd immunity illustration */
  var herd = { timer: null };
  function herdDraw(state) {
    var c = qs("#ms-canvas"); if (!c) return; var x = c.getContext("2d"), n = 20, s = c.width / n;
    x.clearRect(0, 0, c.width, c.height);
    for (var i = 0; i < 400; i++) { var px = (i % n) * s, py = Math.floor(i / n) * s; x.fillStyle = state[i] === 2 ? "#C22D38" : state[i] === 1 ? "#0B7D61" : "#FFFFFF"; x.fillRect(px + 2, py + 2, s - 4, s - 4); x.strokeStyle = "#C6CFE4"; x.strokeRect(px + 2.5, py + 2.5, s - 5, s - 5); }
  }
  function herdInit() { var cov = +(qs("#ms-cov") || { value: 80 }).value, st = []; for (var i = 0; i < 400; i++) st.push(Math.random() * 100 < cov && Math.random() < 0.97 ? 1 : 0); herd.state = st; herdDraw(st); return st; }
  DW.acts["herd-val"] = function (el) { var o = qs("#ms-val"); if (o) o.textContent = el.value + "%"; clearTimeout(herd.timer); herdInit(); out("ms-out", ""); };
  DW.acts["herd-run"] = function () {
    clearTimeout(herd.timer);
    var st = herdInit(), sus = []; st.forEach(function (v, i) { if (v === 0) sus.push(i); });
    if (!sus.length) { out("ms-out", L("لا يوجد شخص غير محمي. الحصبة لا تجد من تصيبه.", "No one is unprotected. Measles finds no one to infect.")); return; }
    var wave = [sus[Math.floor(Math.random() * sus.length)]], total = 1; st[wave[0]] = 2; herdDraw(st);
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function step() {
      var next = [];
      wave.forEach(function () { for (var k = 0; k < 12; k++) { var j = Math.floor(Math.random() * 400); if (st[j] === 0) { st[j] = 2; next.push(j); total++; } } });
      herdDraw(st); wave = next;
      if (next.length) { if (reduce) step(); else herd.timer = setTimeout(step, 420); }
      else {
        var cov = +qs("#ms-cov").value;
        out("ms-out", L("أصيب <b>" + total + "</b> من 400. ", "<b>" + total + "</b> of 400 were infected. ") + (total <= 5 ? L("العدوى توقفت قبل أن تصبح فاشية. هذا ما تفعله التغطية المرتفعة.", "The infection died out before becoming an outbreak. That is what high coverage does.") : cov >= 95 ? L("حتى مع تغطية مرتفعة قد تقع سلسلة إصابات صغيرة، لكنها تتوقف سريعاً. أعد التجربة.", "Even with high coverage a short chain of cases can happen, but it stops quickly. Run it again.") : L("فاشية. ارفع النسبة إلى 95% وأعد التجربة.", "An outbreak. Raise coverage to 95% and run it again.")));
      }
    }
    herd.timer = setTimeout(step, reduce ? 0 : 420);
  };
  DW.after.measles = function () { herdInit(); };

  /* ---------- checker ---------- */
  DW.pages.checker = function () {
    var ages = [["9", L("9 إلى 14 عاماً", "9 to 14")], ["15", L("15 إلى 26 عاماً", "15 to 26")], ["27", L("27 إلى 49 عاماً", "27 to 49")], ["50", L("50 إلى 64 عاماً", "50 to 64")], ["65", L("65 عاماً فأكثر", "65 or older")]];
    return '<section class="band" style="border:0"><div class="wrap"><h1>' + L("أي المطاعيم أسأل عنها؟", "Which vaccines should I ask about?") + '</h1><p class="lead">' + L("اختر ما ينطبق عليك. تحصل على قائمة قصيرة تأخذها إلى طبيبك أو الصيدلاني. لا يُحفظ أي شيء مما تختاره.", "Tick what applies to you. You get a short list to take to your doctor or pharmacist. Nothing you select is stored.") +
      '</p><div class="tool"><div class="grid2"><label class="field" for="ck-age">' + L("عمرك", "Your age") + '<select id="ck-age">' + ages.map(function (a, i) { return '<option value="' + a[0] + '"' + (i === 2 ? " selected" : "") + ">" + a[1] + "</option>"; }).join("") + '</select></label><label class="field" for="ck-sex">' + L("الجنس", "Sex") + '<select id="ck-sex"><option value="f">' + L("أنثى", "Female") + '</option><option value="m">' + L("ذكر", "Male") + '</option></select></label></div><div class="grid2">' +
      tick("ck-chronic", L("عندي مرض مزمن: سكري، قلب، رئة، كلى، ضعف مناعة", "I have a chronic condition: diabetes, heart, lung, kidney, weakened immunity")) + tick("ck-preg", L("أنا حامل", "I am pregnant")) + tick("ck-plan", L("أخطط للحمل", "I am planning a pregnancy")) + tick("ck-hcw", L("أعمل أو أدرس في المجال الصحي", "I work or study in health care")) + tick("ck-b95", L("وُلدت قبل عام 1995", "I was born before 1995")) + tick("ck-smoke", L("أدخّن", "I smoke")) + tick("ck-hajj", L("أنوي السفر للعمرة أو الحج", "I plan to travel for Umrah or Hajj")) + tick("ck-trip", L("أنوي السفر خارج الأردن", "I plan to travel outside Jordan")) + tick("ck-kid", L("لدي طفل دون 5 سنوات", "I have a child under 5")) + tick("ck-girl", L("لدي ابنة بين 9 و14 عاماً", "I have a daughter aged 9 to 14")) +
      '</div><div class="row"><button class="btn go" data-act="check">' + L("اعرض قائمتي", "Show my list") + '</button></div></div><div id="ck-out" class="stack" role="status"></div></div></section>';
  };
  DW.acts.check = function () {
    var age = qs("#ck-age").value, male = qs("#ck-sex").value === "m", map = {}, order = [];
    function add(id, ar, en) { if (!map[id]) { map[id] = []; order.push(id); } map[id].push(L(ar, en)); }
    var c = function (k) { return chk("ck-" + k); };
    if (c("preg") && !male) add("flu", "الحامل من الفئات ذات الأولوية في أي شهر من الحمل.", "Pregnant women are a priority group at any stage of pregnancy.");
    if (c("chronic")) add("flu", "الأمراض المزمنة ترفع خطر مضاعفات الإنفلونزا.", "Chronic conditions raise the risk of flu complications.");
    if (age === "65") add("flu", "كبار السن من الفئات ذات الأولوية.", "Older adults are a priority group.");
    if (c("hcw")) add("flu", "العاملون الصحيون يتطعمون كل عام لحماية أنفسهم ومرضاهم.", "Health workers are vaccinated every year to protect themselves and their patients.");
    if (c("kid")) add("flu", "الأطفال من 6 أشهر إلى 5 سنوات من الفئات ذات الأولوية.", "Children aged 6 months to 5 years are a priority group.");
    if (c("hajj")) add("flu", "يُنصح به للحجاج والمعتمرين.", "Advised for Hajj and Umrah pilgrims.");
    if (!map.flu) add("flu", "جرعة سنوية مفيدة لكل من أتمّ 6 أشهر، بحسب CDC.", "A yearly dose benefits everyone aged 6 months and over, according to the CDC.");
    if (age === "9") add("hpv", male ? "يمكن تطعيم الفتيان أيضاً. اسأل الطبيب." : "العمر الأمثل للمطعوم بحسب منظمة الصحة العالمية.", male ? "Boys can be vaccinated too. Ask the doctor." : "The ideal age for the vaccine, according to WHO.");
    if (age === "15") add("hpv", "تطعيم استدراكي حتى عمر 26 عاماً.", "Catch-up vaccination up to age 26.");
    if (age === "27") add("hpv", "حتى 45 عاماً: قرار يُتخذ مع الطبيب.", "Up to 45: a decision to make with your doctor.");
    if (c("girl")) add("hpv", "لابنتك: العمر الأمثل من 9 إلى 14 عاماً.", "For your daughter: the ideal age is 9 to 14.");
    if (c("kid")) add("measles", "لطفلك: تأكد من جرعات الشهر 9 و12 و18 في بطاقة المطاعيم.", "For your child: check the doses at 9, 12 and 18 months on the vaccination card.");
    if (c("hcw") || age === "15") add("measles", "طلبة الجامعات والعاملون الصحيون يحتاجون ما يثبت جرعتين.", "University students and health workers need a record of two doses.");
    if (c("plan") && !male) add("measles", "قبل الحمل: تأكدي من مناعتك ضد الحصبة الألمانية. المطعوم لا يُعطى أثناء الحمل.", "Before pregnancy: check your immunity to rubella. The vaccine is not given during pregnancy.");
    if (c("b95")) add("hepb", "وُلدت قبل إدخال المطعوم في البرنامج الوطني. اسأل عن الفحص والجرعات الثلاث.", "You were born before the vaccine entered the national programme. Ask about a test and the three doses.");
    if (c("hcw")) add("hepb", "للعاملين الصحيين: توثيق الجرعات وفحص الاستجابة.", "For health workers: a record of doses and a check of the response.");
    if (c("chronic")) add("hepb", "بعض الأمراض المزمنة مثل السكري وأمراض الكلى: اسأل طبيبك.", "With some chronic conditions such as diabetes and kidney disease: ask your doctor.");
    if (age === "65") add("pneumo", "كبار السن من الفئات الموصى بتطعيمها.", "Older adults are among the groups advised to be vaccinated.");
    if (age === "50") add("pneumo", "توصي CDC به من عمر 50 عاماً. اسأل طبيبك.", "The CDC recommends it from age 50. Ask your doctor.");
    if (c("chronic")) add("pneumo", "السكري وأمراض القلب والرئة والكلى ترفع خطر المرض.", "Diabetes and heart, lung and kidney disease raise the risk.");
    if (c("smoke")) add("pneumo", "التدخين يرفع خطر عدوى المكورات الرئوية.", "Smoking raises the risk of pneumococcal infection.");
    if (c("kid")) add("pneumo", "للمواليد من 1 كانون الثاني 2025: ثلاث جرعات مجانية في الشهر 2 و4 و12.", "For children born from 1 January 2025: three free doses at 2, 4 and 12 months.");
    if (c("hajj")) add("mening", "قبل الوصول إلى السعودية بعشرة أيام على الأقل. الشهادة سارية 5 سنوات.", "At least ten days before arrival in Saudi Arabia. The certificate is valid for 5 years.");
    if (c("kid")) add("hepa", "لطفلك: جرعتان في عمر سنة وسنة ونصف ضمن البرنامج الوطني.", "For your child: two doses at one year and at eighteen months, through the national programme.");
    if (c("trip")) add("hepa", "المسافرون غير المحصَّنين: اسأل الطبيب قبل السفر بوقت كافٍ.", "Unprotected travellers: ask the doctor well before you travel.");
    if (c("kid")) add("varicella", "للمواليد من 1 كانون الثاني 2025: جرعة مجانية عند إتمام السنة.", "For children born from 1 January 2025: a free dose at twelve months.");
    if (c("plan") && !male) add("varicella", "قبل الحمل: إن لم تصابي بجدري الماء ولم تتطعمي فاسألي الطبيبة. المطعوم لا يُعطى أثناء الحمل.", "Before pregnancy: if you never had chickenpox or the vaccine, ask your doctor. The vaccine is not given during pregnancy.");
    if (c("hcw")) add("varicella", "العاملون الصحيون غير المحصَّنين: جرعتان.", "Health workers who are not immune: two doses.");
    order.sort(function (a, b) { return VIDS.indexOf(a) - VIDS.indexOf(b); });
    out("ck-out", "<h2>" + L("تحدّث مع طبيبك أو الصيدلاني عن:", "Talk to your doctor or pharmacist about:") + "</h2>" + order.map(function (id) {
      var v = vac(id); return '<div class="tile" style="--deep:' + v.deep + '"><div class="row"><span class="sticker" style="--bg:' + v.bg + '">' + short(T(v.vac)) + "</span>" + (isOpen(id) ? '<a href="' + link(id) + '">' + L("اقرأ النشرة", "Read the leaflet") + "</a>" : '<span class="small muted">' + L("النشرة: ", "Leaflet: ") + lc(lockNote(id)) + "</span>") + '</div><ul class="clean">' + map[id].map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>";
    }).join("") + '<p class="note">' + L("هذه القائمة للتوعية وليست تشخيصاً ولا وصفة. القرار يُتخذ مع مقدم الرعاية الصحية بحسب حالتك.", "This list is for awareness. It is not a diagnosis or a prescription. The decision is made with a health professional based on your situation.") + "</p>");
    send("checker", { n: order.length });
  };

  /* ---------- rumours and facts ---------- */
  var mythFilter = "x";
  function mythList() {
    var q = ((qs("#my-q") || {}).value || "").trim().toLowerCase();
    var list = DW.myths.filter(function (m) { return (m.v === "all" || isOpen(m.v)) && (mythFilter === "x" || m.v === mythFilter) && (!q || (T(m.claim) + " " + T(m.fact)).toLowerCase().indexOf(q) >= 0); });
    return list.length ? list.map(mythHTML).join("") : "<p>" + L("لا توجد نتيجة بهذه الكلمات. جرّب كلمة أخرى.", "Nothing matches those words. Try another word.") + "</p>";
  }
  DW.pages.myths = function () {
    var chips = [["x", L("الكل", "All")]].concat(DW.vaccines.filter(function (v) { return isOpen(v.id); }).map(function (v) { return [v.id, short(T(v.name))]; })).concat([["all", L("عن المطاعيم عموماً", "Vaccines in general")]]), nx = nextSeason();
    if (chips.every(function (c) { return c[0] !== mythFilter; })) mythFilter = "x";
    return '<section class="band" style="border:0"><div class="wrap"><h1>' + L("إشاعات وحقائق", "Rumours and facts") + '</h1><p class="lead">' + L("أكثر ما يُتداول عن مطاعيم المواسم المفتوحة. افتح الإشاعة لترى الحقيقة ومصدرها.", "The most common claims about the vaccines of the open seasons. Open a rumour to see the fact and its source.") + (nx ? " " + L("تُضاف إشاعات الموسم القادم يوم " + fmtDate(nx.from) + ".", "The next season's rumours are added on " + fmtDate(nx.from) + ".") : "") +
      '</p><div class="note y"><b>' + L("ثلاثة أسئلة قبل أن تصدّق أو تعيد الإرسال", "Three questions before you believe or forward") + '</b><ol class="steps" style="margin-top:10px"><li>' + L("من قال هذا، وما اختصاصه؟", "Who said this, and what is their field?") + "</li><li>" + L("أين الدليل، وهل نشرته جهة موثوقة؟", "Where is the evidence, and did a trusted body publish it?") + "</li><li>" + L("لماذا يستعجلني أو يخيفني؟", "Why is it rushing or frightening me?") + "</li></ol></div>" +
      '<div class="chips" role="group" aria-label="' + L("تصفية بحسب المطعوم", "Filter by vaccine") + '">' + chips.map(function (c) { return '<button class="chip" data-act="myth-f" data-v="' + c[0] + '" aria-pressed="' + (mythFilter === c[0]) + '">' + c[1] + "</button>"; }).join("") + '</div><label class="field" for="my-q">' + L("ابحث في الإشاعات", "Search the rumours") + '<input type="search" id="my-q" data-input="myth-q" autocomplete="off"></label><div class="stack" id="my-list">' + mythList() + "</div>" +
      "<h2>" + L("ست حيل تتكرر في الإشاعات", "Six tricks that keep coming back") + '</h2><div class="two">' + Object.keys(DW.tricks).map(function (k) { var t = DW.tricks[k]; return '<div class="tile"><b>' + T(t.name) + "</b><span>" + T(t.desc) + "</span></div>"; }).join("") + '</div><div class="row"><a class="btn" href="' + link("games") + '">' + L("تدرّب على كشفها في اللعبة", "Practise spotting them in the game") + "</a></div></div></section>";
  };
  DW.acts["myth-f"] = function (el) { mythFilter = el.getAttribute("data-v"); qsa(".chip[data-act='myth-f']").forEach(function (c) { c.setAttribute("aria-pressed", c === el); }); out("my-list", mythList()); };
  DW.acts["myth-q"] = function () { out("my-list", mythList()); };

  /* ---------- common actions ---------- */
  /* Reviewers switch the view in place: one day of the year, every season, or the normal view. Nothing is reloaded, so it also works where the site is shown inside another page. */
  DW.acts["rv-set"] = function (el) {
    var d = el.getAttribute("data-date") || "", all = el.getAttribute("data-all") === "1", go = el.getAttribute("data-go") || "", normal = !d && !all, keep;
    if (!normal && !mayReview) return;
    if (normal) { coded = false; mayReview = previewOn; full = false; DW.app.full = false; try { window.sessionStorage.removeItem("dw-full"); } catch (e) {} }
    review = !!C.openAll || all || (coded && !normal);
    testDate = d && !all ? parseDate(d) : null;
    DW.app.review = review;
    try { window.sessionStorage.setItem("dw-review", all || (coded && !normal) ? "1" : "0"); if (testDate) window.sessionStorage.setItem("dw-date", d); else window.sessionStorage.removeItem("dw-date"); } catch (e) {}
    try {
      keep = location.search.replace(/^\?/, "").split("&").filter(function (kv) { return kv && !/^(review|date|all)=/.test(kv); }).join("&");
      if (keep !== location.search.replace(/^\?/, "")) window.history.replaceState(null, "", location.pathname + (keep ? "?" + keep : "") + location.hash);
    } catch (e) {}
    if (all) coded = true;
    if (go && route() !== go) { location.hash = "#" + go; return; }
    render(false); window.scrollTo(0, 0);
  };
  DW.acts["review-off"] = function (el) { DW.acts["rv-set"](el); };
  DW.acts.lang = function () { lang = lang === "ar" ? "en" : "ar"; store.set("dw-lang", lang); render(true); };
  DW.acts.jump = function (el, e) { e.preventDefault(); var t = qs(el.getAttribute("href")); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); };
  DW.acts.copy = function (el) {
    var done = function () { var old = el.textContent; el.textContent = L("نُسخ الرابط", "Link copied"); setTimeout(function () { el.textContent = old; }, 1600); };
    try { navigator.clipboard.writeText(el.getAttribute("data-text")).then(done, function () {}); } catch (e) {}
  };
  DW.acts.yt = function (el) { var box = el.closest(".film"), id = box.getAttribute("data-yt"); box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>'; };
  DW.acts.pledge = function (el) {
    var i = +el.getAttribute("data-i"), cs = currentSeason(); store.set("dw-pledge", i); if (cs) store.set("dw-pledge-" + cs.id, i);
    qsa("#pledges .opt").forEach(function (b, k) { b.classList.toggle("ok", k === i); });
    out("pledge-msg", L("سُجّل تعهدك على هذا الجهاز. شكراً لك.", "Your pledge is saved on this device. Thank you.")); send("pledge", { i: i });
  };
  DW.acts.stamp = function (el) {
    var id = el.getAttribute("data-id"), v = vac(id), ok = (el.getAttribute("data-a") === "1") === v.check.a;
    if (!isOpen(id)) return;
    if (ok) {
      var st = stamps(); st[id] = Date.now(); store.set("dw-stamps", st);
      var done = VIDS.filter(function (x) { return st[x]; }).length;
      qs("#sq .pair").outerHTML = '<div class="row"><span class="stamp new">' + L("تمّ", "Done") + "</span><span>" + L("إجابة صحيحة. حصلت على الختم " + done + " من " + VIDS.length + ".", "Correct. You have stamp " + done + " of " + VIDS.length + ".") + "</span></div>";
      out("sq-out", done === VIDS.length ? L("<b>أكملت بطاقة الوعي.</b> عد إلى الرئيسية وشاركها.", "<b>You have completed the awareness card.</b> Go back to the home page and share it.") + ' <a href="' + link("home") + '">' + L("افتح البطاقة", "Open the card") + "</a>" : (openVids().some(function (x) { return !st[x]; }) ? L("المطعوم التالي بانتظارك.", "The next vaccine is waiting.") : L("جمعت أختام المواسم المفتوحة. الختم التالي مع افتتاح الموسم القادم.", "You have the stamps of every open season. The next one comes when the next season opens.")) + ' <a href="' + link("home") + '">' + L("افتح البطاقة", "Open the card") + "</a>");
      send("stamp", { v: id, n: done });
    } else out("sq-out", L("ليست هذه الإجابة. اقرأ قسم «إشاعات وحقائق» في هذه الصفحة ثم حاول ثانية.", "That is not the answer. Read the rumours and facts on this page, then try again."));
  };

  /* ---------- render ---------- */
  DW.titles = {
    checker: function () { return L("أي المطاعيم أسأل عنها؟", "Which vaccines should I ask about?"); }, myths: function () { return L("إشاعات وحقائق", "Rumours and facts"); },
    games: function () { return L("العب وتعلّم", "Play and learn"); }, play: function () { return L("العب وتعلّم", "Play and learn"); }, videos: function () { return L("الأفلام", "Films"); },
    students: function () { return L("ملتقى الطلبة", "Student hub"); }, impact: function () { return L("أثر الحملة", "Campaign impact") }
  };
  function render(keep) {
    var p = route(), root = document.documentElement, tb = qs("#tabs");
    root.lang = lang; root.dir = lang === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("embed", embed); document.body.classList.toggle("app", isApp); document.body.setAttribute("data-route", p);
    if (DW.leave) DW.leave(p);
    qs("#top").innerHTML = headerHTML(p); qs("#foot").innerHTML = footerHTML();
    qs("#app").innerHTML = (DW.pages[p] || DW.pages.home)(p);
    if (!tb) { tb = document.createElement("nav"); tb.id = "tabs"; tb.className = "tabbar"; document.body.appendChild(tb); }
    tb.setAttribute("aria-label", L("التنقل السريع", "Quick navigation")); tb.innerHTML = tabsHTML(p);
    qsa("img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
    wmFix();
    var v = vac(p);
    document.title = (v ? short(T(v.vac)) : DW.titles[p] ? DW.titles[p]() : T(C.slogan)) + (p === "home" ? (ownName ? " - " + T(appName) : "") : " - " + T(APP_PAGES.indexOf(p) >= 0 ? appName : C.campaign));
    if (DW.after[p]) DW.after[p]();
    if (!keep) window.scrollTo(0, 0);
    if (embed && framed) { try { window.parent.postMessage({ dwHeight: document.documentElement.scrollHeight }, "*"); } catch (e) {} }
    if (!keep) send("view");
  }
  document.addEventListener("click", function (e) { var el = e.target.closest ? e.target.closest("[data-act]") : null; if (el && DW.acts[el.getAttribute("data-act")]) DW.acts[el.getAttribute("data-act")](el, e); });
  document.addEventListener("input", function (e) { var el = e.target.closest ? e.target.closest("[data-input]") : null; if (el && DW.acts[el.getAttribute("data-input")]) DW.acts[el.getAttribute("data-input")](el, e); });
  window.addEventListener("hashchange", function () { render(false); });

  DW.app = { solo: solo, appName: appName, L: L, T: T, esc: esc, qs: qs, qsa: qsa, vac: vac, link: link, refs: refs, wmHTML: wmHTML, wmFix: wmFix, refNames: refNames, refText: refText, srcName: srcName, srcList: srcList, srcOf: srcOf, short: short, nameHTML: nameHTML, plainHTML: plainHTML, pict: pict, store: store, send: send, api: api, apiGet: apiGet, apiPost: apiPost, hasApi: hasApi, apiRoot: apiRoot, out: out, shuffle: shuffle, filmHTML: filmHTML, mythHTML: mythHTML, cardHTML: cardHTML, stamps: stamps, fmtDate: fmtDate, parseDate: parseDate, today: today, framed: framed, embed: embed, isApp: isApp, route: route, homeId: homeId, render: render, lang: function () { return lang; }, VIDS: VIDS, icon: icon, addMonths: addMonths, addDays: addDays, shareRow: shareRow,
    QS: QS, seasonOf: seasonOf, seasonOpen: seasonOpen, isOpen: isOpen, openVids: openVids, currentSeason: currentSeason, nextSeason: nextSeason, clock: clock, daysTo: daysTo, fmtDay: fmtDay, fmtMonths: fmtMonths, lockNote: lockNote, lc: lc, launch: launch, pre: pre, previewOn: previewOn, full: full, review: review };
  DW.start = function () {
    var rb = qs('meta[name="robots"]'); if (rb && !previewOn) rb.setAttribute("content", "index, follow");
    apiRoot();
    render(false);
    if (embed && framed && window.ResizeObserver) { try { new ResizeObserver(function () { window.parent.postMessage({ dwHeight: document.documentElement.scrollHeight }, "*"); }).observe(document.body); } catch (e) {} }
  };
})();
