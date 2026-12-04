/* A Dose of Awareness: opens the full view (every season) for this browser tab, then goes to the site. */
(function () {
  "use strict";
  var kept = false, lang = /[?&]lang=(ar|en)/.exec(location.search), page = /^#[a-z]+$/.test(location.hash) ? location.hash : "", code = (window.DW && window.DW.config && window.DW.config.reviewCode) || "", q = [];
  try { window.sessionStorage.setItem("dw-review", "1"); window.sessionStorage.setItem("dw-full", "1"); window.sessionStorage.removeItem("dw-date"); kept = window.sessionStorage.getItem("dw-full") === "1"; } catch (e) {}
  if (lang) q.push("lang=" + lang[1]);
  /* a browser that keeps nothing for the tab is given the reviewers' way in */
  if (!kept && code) q.push("review=" + encodeURIComponent(code));
  var to = "../index.html" + (q.length ? "?" + q.join("&") : "") + page, a = document.getElementById("go");
  if (a) a.setAttribute("href", to);
  window.location.replace(to);
})();
