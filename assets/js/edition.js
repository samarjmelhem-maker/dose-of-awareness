/* A Dose of Awareness: which edition of the app this is.
   "both"  the app with two virtual doctors and the page "Choose your doctor" (the default).
   "omar"  the campaign app with Dr Omar alone, as it was before the second doctor joined.
   The setting "edition" in config.js decides first: when it is "omar", nothing else changes it. Otherwise a device is put in
   the Dr Omar edition by opening any page once with ?edition=omar, and back with ?edition=both. The choice is remembered on
   this device only, under the name "dw.edition". Every script asks DW.edition(), which answers "omar" or "both".
   This file runs in the head of every page, before anything is drawn, so a page never shows the other edition first. */
(function () {
  "use strict";
  var DW = window.DW = window.DW || {}, C = DW.config || {}, KEY = "dw.edition";
  var fixed = C.edition === "omar", ed = "both", asked = /[?&]edition=(omar|both)(?=&|#|$)/.exec(location.search), kept = "";
  if (fixed) ed = "omar";
  else if (asked) {
    ed = asked[1];
    try { window.localStorage.setItem(KEY, ed); } catch (e) {}
    try { window.sessionStorage.setItem(KEY, ed); } catch (e) {}
  } else {
    try { kept = window.localStorage.getItem(KEY) || ""; } catch (e) {}
    if (!kept) { try { kept = window.sessionStorage.getItem(KEY) || ""; } catch (e) {} }
    if (kept === "omar") ed = "omar";
  }
  /* In the Dr Omar edition chosen by address, a link to another page of the site carries ?edition=omar, so that the next page
     stays in it even where the device keeps nothing (private windows, a new tab opened from inside another site). */
  var carry = ed === "omar" && !fixed;
  function href(u) {
    u = String(u == null ? "" : u);
    if (!carry || !u || u.charAt(0) === "#" || /^(?:mailto|tel|sms|javascript|data|blob):/i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.indexOf("//") === 0) {
      try { if (new URL(u, location.href).origin !== location.origin) return u; } catch (e) { return u; }
    }
    var at = u.indexOf("#"), hash = at >= 0 ? u.slice(at) : "", rest = at >= 0 ? u.slice(0, at) : u;
    var qat = rest.indexOf("?"), path = qat >= 0 ? rest.slice(0, qat) : rest, query = qat >= 0 ? rest.slice(qat + 1) : "";
    if (!/(?:^|\/)(?:[^\/.]+\.html)?$/.test(path) || /(?:^|&)edition=/.test(query)) return u;
    return path + "?" + (query ? query + "&" : "") + "edition=omar" + hash;
  }
  function edition() { return ed; }
  edition.fixed = fixed;
  edition.href = href;
  DW.edition = edition;

  if (ed !== "omar") return;

  /* The pages of the merged app lead to their Dr Omar counterparts at once. */
  var to = { "doctors.html": "omar.html", "about-salma.html": "about-omar.html" }, file = (/[^\/]*$/.exec(location.pathname) || [""])[0];
  if (to[file]) {
    var search = location.search.replace(/^\?/, "").split("&").filter(function (kv) { return kv && !/^edition=/.test(kv); });
    if (carry) search.push("edition=omar");
    window.location.replace(to[file] + (search.length ? "?" + search.join("&") : ""));
  }

  /* The head of the page: the Dr Omar edition's manifest, name and description. */
  var mf = document.querySelector('link[rel="manifest"]');
  if (mf) mf.setAttribute("href", "manifest-omar.webmanifest");
  Array.prototype.forEach.call(document.querySelectorAll("meta[data-omar]"), function (m) { m.setAttribute("content", m.getAttribute("data-omar")); });
  var tt = document.querySelector("title[data-omar]");
  if (tt) document.title = tt.getAttribute("data-omar");

  /* A last safeguard for links drawn by any script: the edition goes with the visitor. */
  if (carry) {
    var fix = function (e) { var a = e.target && e.target.closest ? e.target.closest("a[href]") : null; if (a) { var h = a.getAttribute("href"), n = href(h); if (n !== h) a.setAttribute("href", n); } };
    document.addEventListener("click", fix, true);
    document.addEventListener("auxclick", fix, true);
    document.addEventListener("contextmenu", fix, true);
  }
})();
