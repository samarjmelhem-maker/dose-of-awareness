/* A Dose of Awareness: certificates that can be checked without a server.
   The supervisor signs each certificate on her own computer with a private key that never leaves it.
   The site holds only the matching public key (certKey in config.js) and uses it to check the link a certificate carries.
   A certificate is therefore a link: it opens the certificate, shows whether its signature is good, and prints to PDF. */
(function () {
  "use strict";
  var DW = window.DW, A = DW.app, C = DW.config, L = A.L, T = A.T, esc = A.esc, qs = A.qs, qsa = A.qsa;
  var subtle = window.crypto && window.crypto.subtle, ALG = { name: "ECDSA", namedCurve: "P-256" }, SIG = { name: "ECDSA", hash: "SHA-256" }, priv = null, rows = [];
  var KINDS = [["enrol", { ar: "شهادة التحاق بالحملة", en: "Enrolment in the campaign" }], ["workshop", { ar: "شهادة ورشة تدريبية", en: "Training workshop" }], ["campaign", { ar: "شهادة مشاركة", en: "Participation" }], ["merit", { ar: "شهادة تميّز", en: "Merit" }]];

  function b64u(bytes) { var s = "", i; for (i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return window.btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(t) { t = t.replace(/-/g, "+").replace(/_/g, "/"); while (t.length % 4) t += "="; var s = window.atob(t), out = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
  function utf8(t) { return new window.TextEncoder().encode(t); }
  function base() { return (C.siteUrl || location.href.split(/[?#]/)[0].replace(/[^/]*$/, "")).replace(/\/$/, ""); }
  function certUrl(token, lang) { return base() + "/certificate.html?lang=" + (lang || A.lang()) + "#certificate?c=" + token; }
  function tokenFromUrl() { var m = /[?&]c=([A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+)/.exec(location.hash || ""); return m ? m[1] : ""; }
  function readToken(token) {
    try { var d = JSON.parse(new window.TextDecoder().decode(unb64u(token.split(".")[0]))); return { n: String(d.n || "").slice(0, 80), k: String(d.k || ""), s: String(d.s || ""), t: String(d.t || "").slice(0, 40), d: String(d.d || ""), h: +d.h || 0 }; } catch (e) { return null; }
  }
  /* true: the signature is good. false: it is not. null: this copy of the site has no key to check with. */
  function verify(token) {
    var k = C.certKey, p = token.split(".");
    if (!subtle || !k || !k.x || !k.y) return Promise.resolve(null);
    return subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: k.x, y: k.y, ext: true }, ALG, false, ["verify"]).then(function (key) { return subtle.verify(SIG, key, unb64u(p[1]), utf8(p[0])); }).catch(function () { return false; });
  }
  function sign(data) { var p = b64u(utf8(JSON.stringify(data))); return subtle.sign(SIG, priv, utf8(p)).then(function (sig) { return p + "." + b64u(new Uint8Array(sig)); }); }
  function say(id, t) { var o = qs("#" + id); if (o) o.textContent = t || ""; }
  function drawQR(url) {
    var el = qs("#cert-qr"); if (!el || typeof window.qrcode !== "function") return;
    try { var q = window.qrcode(0, "L"); q.addData(url); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 3, margin: 6, scalable: true }); } catch (e) { el.remove(); }
  }
  function showToken(token) {
    var out = qs("#cf-out"), d = readToken(token); if (!out) return;
    if (!d || !d.n) { out.innerHTML = '<p class="note y">' + L("هذا الرابط لا يحمل شهادة.", "This link does not carry a certificate.") + "</p>"; return; }
    verify(token).then(function (ok) {
      if (ok === false) { out.innerHTML = '<p class="note y"><b>' + L("شهادة غير صحيحة.", "This certificate is not valid.") + "</b> " + L("توقيعها لا يطابق مفتاح الحملة، أو أن الرابط تغيّر.", "Its signature does not match the campaign's key, or the link has been altered.") + "</p>"; return; }
      var c = { name: d.n, kind: d.k, season: d.s, team: d.t, hours: d.h, date: d.d, code: token.split(".")[1].slice(0, 10).toUpperCase(), url: certUrl(token) };
      out.innerHTML = '<p class="fb noprint"><b>' + (ok ? L("شهادة موثّقة.", "A verified certificate.") : L("شهادة لم يُتحقق منها.", "A certificate that has not been verified.")) + "</b> " + (ok ? L("توقيعها يطابق مفتاح حملة «جرعة وعي».", "Its signature matches the key of the Dose of Awareness campaign.") : L("لم يُضبط مفتاح التحقق في إعدادات هذا الموقع بعد.", "The verification key is not yet set in this site's settings.")) + '</p><div class="row noprint">' + (A.framed ? "" : '<button class="btn" data-act="cf-print">' + L("اطبع أو احفظ PDF", "Print or save as PDF") + "</button>") + "</div>" + DW.certHTML(c);
      qsa("#cf-out img[data-opt]").forEach(function (im) { im.addEventListener("error", function () { im.remove(); }); });
      A.wmFix(); drawQR(c.url);
    });
  }

  /* ---------- the supervisor's side: key, list of names, signed links ---------- */
  function keyNote() {
    var k = C.certKey;
    return k && k.x ? L("مفتاح التحقق مضبوط في إعدادات الموقع.", "The verification key is set in the site's settings.") : L("لا مفتاح تحقق في إعدادات الموقع بعد. أنشئ مفتاحاً والصق السطر الذي يظهر في config.js.", "No verification key is in the site's settings yet. Create a key and paste the line that appears into config.js.");
  }
  function makerHTML() {
    var today = A.today(), iso = today.getFullYear() + "-" + ("0" + (today.getMonth() + 1)).slice(-2) + "-" + ("0" + today.getDate()).slice(-2);
    return '<details class="ohow cmk noprint"' + (priv ? " open" : "") + "><summary>" + L("للمشرفة: إصدار الشهادات وإرسالها", "For the supervisor: issue and send certificates") + '</summary><div class="stack">' +
      "<p>" + L("الشهادة رابط موقّع. يفتحه الطالب فيرى شهادته وعليها علامة التوثيق ورمز للتحقق، ويحفظها PDF. التوقيع يتم على جهازك بمفتاح خاص يبقى عندك، والموقع يحتفظ بالمفتاح العام فقط.", "A certificate is a signed link. The student opens it, sees the certificate with its verification mark and code, and saves it as a PDF. Signing happens on your device with a private key that stays with you. The site keeps only the public key.") + "</p>" +
      '<div class="tool"><b>' + L("1. مفتاح التوقيع", "1. The signing key") + '</b><p class="small" id="ck-note">' + keyNote() + '</p><div class="row"><button class="btn line" type="button" data-act="ck-new">' + L("أنشئ مفتاحاً جديداً (مرة واحدة)", "Create a new key (once)") + '</button><label class="btn line" for="ck-file">' + L("اختر ملف المفتاح المحفوظ", "Choose the saved key file") + '</label><input class="sr" id="ck-file" type="file" accept="application/json,.json"></div><p class="small" id="ck-out" role="status"></p><div id="ck-pub"></div></div>' +
      '<div class="tool"><b>' + L("2. الشهادات", "2. The certificates") + '</b><div class="grid2"><label class="field" for="cm-kind">' + L("النوع", "Kind") + '<select id="cm-kind">' + KINDS.map(function (k) { return '<option value="' + k[0] + '">' + T(k[1]) + "</option>"; }).join("") + '</select></label><label class="field" for="cm-season">' + L("الموسم", "Season") + '<select id="cm-season"><option value="">' + L("بلا موسم", "No season") + "</option>" + A.QS.map(function (q) { return '<option value="' + q.id + '"' + (A.currentSeason() && A.currentSeason().id === q.id ? " selected" : "") + ">" + T(q.s.name) + "</option>"; }).join("") + '</select></label><label class="field" for="cm-date">' + L("التاريخ", "Date") + '<input id="cm-date" type="date" value="' + iso + '"></label><label class="field" for="cm-lang">' + L("لغة الشهادة", "Language of the certificate") + '<select id="cm-lang"><option value="ar">العربية</option><option value="en"' + (A.lang() === "en" ? " selected" : "") + ">English</option></select></label></div>" +
      '<label class="field" for="cm-list">' + L("الطلبة: سطر لكل طالب، بالترتيب: الاسم، البريد الإلكتروني، الفريق", "Students: one line each, in this order: name, e-mail, team") + '<textarea id="cm-list" rows="6" dir="auto" placeholder="' + L("ليان أحمد، student@example.com، الفريق 3", "Layan Ahmad, student@example.com, Team 3") + '"></textarea></label><div class="row"><button class="btn" type="button" data-act="cm-go">' + L("وقّع الشهادات", "Sign the certificates") + '</button></div><p class="small" id="cm-out" role="status"></p><div id="cm-rows"></div></div></div></details>';
  }
  function rowsHTML() {
    if (!rows.length) return "";
    return '<div class="row">' + (A.framed ? "" : '<button class="btn line" type="button" data-act="cm-csv">' + L("نزّل الجدول (CSV) للإرسال الجماعي", "Download the table (CSV) for sending in bulk") + "</button>") + '<button class="btn line" type="button" data-act="cm-copy">' + L("انسخ الجدول", "Copy the table") + '</button></div><ul class="clean crow">' + rows.map(function (r, i) {
      return "<li><b>" + esc(r.name) + "</b><span class=\"small\" dir=\"ltr\">" + esc(r.email) + '</span><span class="row"><a class="chip" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + L("افتح الشهادة", "Open the certificate") + "</a>" + (r.email ? '<a class="chip" href="' + esc(mailto(r)) + '">' + L("أرسلها بالبريد", "Send by e-mail") + "</a>" : "") + '<button class="chip" type="button" data-act="cm-link" data-i="' + i + '">' + L("انسخ الرابط", "Copy the link") + "</button></span></li>";
    }).join("") + "</ul>";
  }
  function mailText(r) {
    return r.lang === "en"
      ? { s: "Your certificate, A Dose of Awareness", b: "Dear " + r.name + ",\n\nYour certificate from the Dose of Awareness vaccine awareness campaign is ready. Open this link to see it, check it and save it as a PDF:\n\n" + r.url + "\n\nWith best wishes,\nThe Dose of Awareness campaign\nThe University of Jordan" }
      : { s: "شهادتك في حملة «جرعة وعي»", b: "تحية طيبة " + r.name + "،\n\nشهادتك في حملة «جرعة وعي» للتوعية بالمطاعيم جاهزة. افتح الرابط لتراها وتتحقق منها وتحفظها PDF:\n\n" + r.url + "\n\nمع أطيب التمنيات،\nحملة «جرعة وعي»\nالجامعة الأردنية" };
  }
  function mailto(r) { var m = mailText(r); return "mailto:" + encodeURIComponent(r.email) + "?subject=" + encodeURIComponent(m.s) + "&body=" + encodeURIComponent(m.b); }
  function csvCell(t) { t = String(t == null ? "" : t); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }
  function tableText(sep, quote) { var q = quote ? csvCell : function (t) { return String(t).replace(/\s+/g, " "); }; return [["name", "email", "team", "kind", "subject", "link"].join(sep)].concat(rows.map(function (r) { return [q(r.name), q(r.email), q(r.team), q(r.kind), q(mailText(r).s), q(r.url)].join(sep); })).join("\n"); }
  function download(name, text, type) { try { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return true; } catch (e) { return false; } }
  function copy(t, done) { try { navigator.clipboard.writeText(t).then(done, function () { done(false); }); } catch (e) { done(false); } }
  function usePair(jwk) {
    return subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d, ext: true }, ALG, false, ["sign"]).then(function (key) {
      priv = key; var same = C.certKey && C.certKey.x === jwk.x && C.certKey.y === jwk.y, line = 'certKey: { x: "' + jwk.x + '", y: "' + jwk.y + '" },';
      say("ck-out", same ? L("المفتاح جاهز، ويطابق مفتاح التحقق في الموقع.", "The key is ready and matches the site's verification key.") : L("المفتاح جاهز. مفتاح التحقق في الموقع مختلف أو غير مضبوط: الصق السطر التالي في config.js ثم انشر الموقع، وإلا ظهرت الشهادات غير موثّقة.", "The key is ready. The site's verification key is different or not set: paste the line below into config.js and publish the site, or certificates will show as not verified."));
      var pub = qs("#ck-pub"); if (pub) pub.innerHTML = same ? "" : '<pre class="ckline" dir="ltr">' + esc(line) + '</pre><button class="chip" type="button" data-act="ck-copy">' + L("انسخ السطر", "Copy the line") + "</button>";
      DW._certLine = line;
    });
  }
  DW.acts["ck-new"] = function () {
    if (!subtle) { say("ck-out", L("هذا المتصفح لا يدعم التوقيع. استعملي كروم أو إيدج أو سفاري حديثاً، وعلى عنوان يبدأ بـ https.", "This browser cannot sign. Use a recent Chrome, Edge or Safari, at an address that starts with https.")); return; }
    subtle.generateKey(ALG, true, ["sign", "verify"]).then(function (pair) { return subtle.exportKey("jwk", pair.privateKey); }).then(function (jwk) {
      var keep = { note: "A Dose of Awareness: certificate signing key. Keep this file private. Anyone who holds it can issue certificates.", kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, d: jwk.d };
      var ok = A.framed ? false : download("dose-certificate-key.json", JSON.stringify(keep, null, 1), "application/json");
      return usePair(keep).then(function () { if (!ok) say("ck-out", L("أُنشئ المفتاح لهذه الجلسة فقط، لأن التنزيل غير متاح هنا. افتحي الموقع على عنوانه المباشر لتحفظي ملف المفتاح.", "The key was created for this session only, because downloads are not available here. Open the site at its own address to save the key file.")); });
    }).catch(function () { say("ck-out", L("تعذّر إنشاء المفتاح.", "The key could not be created.")); });
  };
  DW.acts["ck-copy"] = function () { copy(DW._certLine || "", function (ok) { say("ck-out", ok === false ? L("تعذّر النسخ. ظلّلي السطر وانسخيه.", "Copying did not work. Select the line and copy it.") : L("نُسخ السطر. الصقيه في config.js.", "The line is copied. Paste it into config.js.")); }); };
  DW.acts["cm-go"] = function () {
    if (!priv) { say("cm-out", L("اختاري ملف المفتاح أولاً، أو أنشئي مفتاحاً.", "Choose the key file first, or create a key.")); return; }
    var kind = qs("#cm-kind").value, season = qs("#cm-season").value, date = qs("#cm-date").value, lang = qs("#cm-lang").value, list = (qs("#cm-list").value || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 300), jobs;
    if (!list.length) { say("cm-out", L("اكتبي اسماً واحداً على الأقل.", "Enter at least one name.")); return; }
    jobs = list.map(function (line) {
      var p = line.split(/\s*[,،;\t]\s*/), em = p.filter(function (x) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x); })[0] || "", rest = p.filter(function (x) { return x !== em; }), name = (rest[0] || "").slice(0, 80), team = (rest[1] || "").slice(0, 40);
      return sign({ n: name, k: kind, s: season, t: team, d: date, h: kind === "workshop" ? 6 : 0 }).then(function (tok) { return { name: name, email: em, team: team, kind: kind, lang: lang, url: certUrl(tok, lang) }; });
    });
    Promise.all(jobs).then(function (out) { rows = out.filter(function (r) { return r.name; }); qs("#cm-rows").innerHTML = rowsHTML(); say("cm-out", L("وُقّعت " + rows.length + " شهادة. افتحي واحدة للتأكد، ثم أرسليها.", rows.length + " certificates signed. Open one to check, then send them.")); A.send("cert-issue", { n: rows.length, k: kind }); }, function () { say("cm-out", L("تعذّر التوقيع.", "Signing failed.")); });
  };
  DW.acts["cm-csv"] = function () { download("certificates.csv", "﻿" + tableText(",", true), "text/csv"); };
  DW.acts["cm-copy"] = function () { copy(tableText("\t", false), function (ok) { say("cm-out", ok === false ? L("تعذّر النسخ.", "Copying did not work.") : L("نُسخ الجدول. الصقيه في جدول غوغل أو إكسل.", "The table is copied. Paste it into Google Sheets or Excel.")); }); };
  DW.acts["cm-link"] = function (el) { var r = rows[+el.getAttribute("data-i")]; if (r) copy(r.url, function (ok) { say("cm-out", ok === false ? L("تعذّر النسخ.", "Copying did not work.") : L("نُسخ رابط شهادة ", "Copied the certificate link of ") + r.name + "."); }); };

  DW.titles.certificate = function () { return L("الشهادات", "Certificates"); };
  DW.pages.certificate = function () {
    return '<section class="band first"><div class="wrap"><h1 class="noprint">' + L("الشهادات", "Certificates") + '</h1><p class="lead noprint">' + L("افتح رابط شهادتك أو صوّر رمزها لتراها هنا وتتحقق منها.", "Open the link of your certificate, or scan its code, to see it here and check it.") + '</p><div id="cf-out" role="status"></div>' + makerHTML() + "</div></section>";
  };
  var old = DW.after.certificate;
  DW.after.certificate = function () {
    if (!qs("#cert-page")) { var st = document.createElement("style"); st.id = "cert-page"; st.textContent = "@page { size: A4 landscape; margin: 10mm; }"; document.head.appendChild(st); }
    var tok = tokenFromUrl(), f = qs("#ck-file");
    if (tok) showToken(tok);
    if (f) f.addEventListener("change", function () {
      var file = f.files && f.files[0]; if (!file || !subtle) return;
      var rd = new window.FileReader(); rd.onload = function () { try { var j = JSON.parse(rd.result); if (!j.d || !j.x || !j.y) throw 0; usePair(j).catch(function () { say("ck-out", L("ملف المفتاح غير صالح.", "The key file is not valid.")); }); } catch (e) { say("ck-out", L("هذا ليس ملف مفتاح الحملة.", "This is not the campaign's key file.")); } };
      rd.readAsText(file);
    });
    void old;
  };
  DW.cert = { read: readToken, verify: verify, url: certUrl };

  /* Every page file is loaded: start the site. */
  DW.start();
})();
