// A Dose of Awareness: page builder.
// Run from the site folder after changing a page title, adding a page, or at go-live:   node tools/build-pages.mjs
// It rewrites the small HTML shell of every page, the page that opens the full view (dr-samar-melhem/), the offline list (sw.js)
// and the app manifest. It does not touch the content.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const ctx = { window: {} }; ctx.window.DW = {}; ctx.DW = ctx.window.DW; vm.createContext(ctx);
for (const f of ["config.js", "data-vaccines.js", "data-myths.js", "data-campaign.js"]) vm.runInContext(read("assets/js/" + f), ctx);
const DW = ctx.DW, C = DW.config;

// config and edition run in the head of every page, before anything is drawn (edition.js decides which edition this is).
const HEAD = ["config", "edition"];
const SCRIPTS = ["data-vaccines", "data-myths", "data-campaign", "data-omar", "qrcode", "site", "site-more", "app-doctors", "app-plus", "pwa", "app-live", "app-omar", "app-year", "app-team", "app-cert"];
const name = C.campaign.ar, count = DW.vaccines.length;
const words = ["", "مطعوم واحد", "مطعومان", "ثلاثة مطاعيم", "أربعة مطاعيم", "خمسة مطاعيم", "ستة مطاعيم", "سبعة مطاعيم", "ثمانية مطاعيم", "تسعة مطاعيم", "عشرة مطاعيم"];
const lead = `${words[count] || count + " مطعوماً"} على مدار السنة، مطعومان في كل موسم. معلومات موثوقة من وزارة الصحة ومنظمة الصحة العالمية، يشرحها طلبة التخصصات الصحية، ويجيب عن أسئلتك طبيبان افتراضيان بالذكاء الاصطناعي: د. عمر عن المطاعيم، ود. سلمى عن صحة المرأة والطفل.`;
// The Dr Omar edition (config.js, edition): the same pages with Dr Omar alone. Its own description where the page names both doctors.
const leadOmar = `${words[count] || count + " مطعوماً"} على مدار السنة، مطعومان في كل موسم. معلومات موثوقة من وزارة الصحة ومنظمة الصحة العالمية، يشرحها طلبة التخصصات الصحية، ويجيب عن أسئلتك د. عمر.`;
// The names of the apps (config.js, names): the merged app, the app with Dr Omar alone, and the campaign itself.
const NAMES = C.names || {}, appBoth = NAMES.both || C.campaign, appOmar = NAMES.omar || C.campaign, camp = NAMES.campaign || C.campaign;
const nameOmar = appOmar.ar;
// The pages that belong to the app (the doctors, the games, the films): their title carries the app's name. The campaign's own
// pages (the seasons, the vaccine leaflets, the checker, certificates, about the campaign) keep the campaign's name.
const APP_PAGES = ["index", "doctors", "about-omar", "about-salma", "omar", "record", "today", "play", "games", "myths", "videos"];
const from = { ar: "من حملة " + camp.ar, en: "from the " + camp.en + " campaign" };
const leadEn = `${(["", "One vaccine", "Two vaccines", "Three vaccines", "Four vaccines", "Five vaccines", "Six vaccines", "Seven vaccines", "Eight vaccines", "Nine vaccines", "Ten vaccines"][count] || count + " vaccines")} through the year, two in each season. Trusted information from the Ministry of Health and WHO, explained by healthcare students`;
const first = t => (t.match(/^[^.]*\./) || [t])[0];
const PAGES = [
  ["index", "home", "", lead, leadOmar],
  ...DW.vaccines.map(v => [v.id, v.id, v.vac.ar, first(v.intro.ar)]),
  ["doctors", "doctors", "اختر طبيبك", "تطبيق واحد وطبيبان افتراضيان يعملان بالذكاء الاصطناعي: د. عمر للمطاعيم للجميع، ود. سلمى لصحة المرأة والطفل."],
  ["about-omar", "about-omar", "من هو د. عمر؟", "د. عمر شخصية افتراضية يشغّلها الذكاء الاصطناعي. يجيب عن أسئلة المطاعيم لكل الأعمار من محتوى الحملة الذي يراجعه المختصون، ويذكر مصدر كل معلومة."],
  ["about-salma", "about-salma", "من هي د. سلمى؟", "د. سلمى مثقِّفة صحية افتراضية يشغّلها الذكاء الاصطناعي. تهتم بصحة المرأة والطفل، وتجيب من معلومات يراجعها المختصون، وتذكر مصدر كل معلومة."],
  ["omar", "omar", "اسأل د. عمر", "تحدّث مع د. عمر، مقدّم رعايتك الصحية الافتراضي، بصوتك أو بالكتابة. يجيبك من محتوى الحملة الذي راجعه المختصون."],
  ["record", "record", "خلاصة محادثتك مع د. عمر", "خلاصة قصيرة بما يخصّك من المطاعيم، مع مصادرها، لتحتفظ بها أو ترسلها إلى أهلك."],
  ["year", "year", "مواسم الحملة", "أربع حملات على مدار السنة، في كل واحدة مطعومان. تفتح كل حملة في موعدها وتبقى مفتوحة."],
  ["feedback", "feedback", "رأيك وخلاصتك", "قل لنا رأيك في دقيقة، وخذ معك خلاصة ما يهمّك إلى البيت."],
  ["checker", "checker", "أي المطاعيم أسأل عنها؟", "أجب عن بضعة أسئلة واحصل على قائمة تأخذها إلى طبيبك أو الصيدلاني."],
  ["myths", "myths", "إشاعات وحقائق", "أكثر ما يُتداول عن المطاعيم، وردّ موثق على كل إشاعة."],
  ["play", "play", "العب وتعلّم", "ثماني ألعاب قصيرة عن المطاعيم والإشاعات."],
  ["games", "games", "العب وتعلّم", "ثماني ألعاب قصيرة عن المطاعيم والإشاعات."],
  ["today", "today", "جرعة اليوم", "سؤال واحد كل يوم عن المطاعيم: حقيقة أم إشاعة؟"],
  ["videos", "videos", "الأفلام", "أفلام قصيرة، فيلم لكل مطعوم، وأفلام الطلبة."],
  ["teams", "teams", "فرق الطلبة وخطة الأفلام", "عشرة فرق في كل موسم، وعشرة أفلام قصيرة كل شهر يُنشر أفضلها."],
  ["workshop", "workshop", "ورشة المهني الصحي على وسائل التواصل", "ست ساعات تدريبية عملية وأدواتها."],
  ["students", "students", "ملتقى الطلبة", "أدوار الطلبة ومعايير المحتوى وأدوات النشر."],
  ["impact", "impact", "أثر الحملة", "مؤشرات قياس أثر الحملة وطريقة جمعها."],
  ["certificate", "certificate", "الشهادات", "افتح شهادتك الصادرة عن حملة جرعة وعي وتحقق منها."],
  ["about", "about", "عن الحملة والمصادر", "القائمون على الحملة، طريقة مراجعة المعلومات، الخصوصية والمصادر."]
];

const today = new Date(), launch = new Date(C.launch + "T00:00:00");
const hidden = C.preview === true || (C.preview === "auto" && today < launch);
const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const person = (C.people || []).find(p => p.orcid) || {};
// In the Dr Omar edition, doctors.html and about-salma.html lead to these pages (edition.js); this is the link for a browser without scripts.
const FORWARD = { doctors: ["omar.html", "اسأل د. عمر", "Ask Dr Omar"], "about-salma": ["about-omar.html", "من هو د. عمر؟", "About Dr Omar"] };
const omarAttr = v => v ? ` data-omar="${esc(v)}"` : "";
// The title of a page in each edition: [merged app, Dr Omar's app]. They differ only on the app's own pages.
const titles = (file, title) => {
  if (file === "index") return [appBoth.ar === camp.ar ? name : appBoth.ar + "، " + from.ar, appOmar.ar === camp.ar ? name : appOmar.ar + "، " + from.ar];
  if (APP_PAGES.includes(file)) return [title + " - " + appBoth.ar, title + " - " + appOmar.ar];
  return [title ? title + " - " + name : name, title ? title + " - " + name : name];
};
const shell = (page, title, desc, descOmar, file) => `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title${omarAttr(titles(file, title)[1] !== titles(file, title)[0] && titles(file, title)[1])}>${esc(titles(file, title)[0])}</title>
<meta name="description" content="${esc(desc)}"${omarAttr(descOmar)}>
<meta name="author" content="${esc("Dr. " + (person.name ? person.name.en.replace(/^Dr\s+/, "") : ""))}">
<meta name="copyright" content="${esc(C.copyright.en)}">
${hidden ? '<meta name="robots" content="noindex, nofollow">\n' : ""}<meta name="theme-color" content="#0B67B2">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(titles(file, title)[0])}"${omarAttr(titles(file, title)[1] !== titles(file, title)[0] && titles(file, title)[1])}>
<meta property="og:description" content="${esc(desc)}"${omarAttr(descOmar)}>
<meta property="og:image" content="assets/img/share.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/img/icons/favicon-48.png" sizes="48x48" type="image/png">
<link rel="icon" href="assets/img/icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="application-name" content="${esc(appBoth.ar)}" data-omar="${esc(nameOmar)}">
<meta name="apple-mobile-web-app-title" content="${esc(appBoth.ar)}" data-omar="${esc(nameOmar)}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="preload" href="assets/fonts/alexandria-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/site.css">
${HEAD.map(s => `<script src="assets/js/${s}.js"></script>`).join("\n")}
</head>
<body data-page="${page}">
<a class="skip" href="#app">تخطَّ إلى المحتوى</a>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="ink" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
<header id="top"></header>
<main id="app" tabindex="-1"><noscript><p style="padding:24px">يحتاج هذا الموقع إلى تفعيل جافاسكربت في المتصفح. This site needs JavaScript enabled in the browser.</p>${FORWARD[page] ? `<p style="padding:0 24px"><a href="${FORWARD[page][0]}">${FORWARD[page][1]}</a> · <a href="${FORWARD[page][0]}?lang=en" lang="en" dir="ltr">${FORWARD[page][2]}</a></p>` : ""}</noscript></main>
<footer id="foot" class="foot"></footer>
${SCRIPTS.map(s => `<script src="assets/js/${s}.js"></script>`).join("\n")}
</body>
</html>
`;
for (const [file, page, title, desc, descOmar] of PAGES) fs.writeFileSync(path.join(root, file + ".html"), shell(page, title, desc, descOmar, file));

// The full view: one address that opens every season, for presenting the whole site. Search engines are always asked not to list it.
const who = person.name ? person.name.en.replace(/^Dr\s+/, "Dr ") : "the campaign lead";
const fullDir = path.join(root, "dr-samar-melhem");
fs.mkdirSync(fullDir, { recursive: true });
fs.writeFileSync(path.join(fullDir, "index.html"), `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(C.campaign.en)}: the full website, presented by ${esc(who)}</title>
<meta name="description" content="The whole campaign website with every season open, presented by ${esc(who)}.">
<meta name="author" content="${esc("Dr. " + who.replace(/^Dr\s+/, ""))}">
<meta name="copyright" content="${esc(C.copyright.en)}">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0B67B2">
<link rel="icon" href="../assets/img/icons/favicon-48.png" sizes="48x48" type="image/png">
<link rel="stylesheet" href="../assets/css/site.css">
</head>
<body class="fullgate">
<main>
<img src="../assets/img/seal-light.svg" alt="" width="96" height="96">
<h1>${esc(C.campaign.ar)}<br><span lang="en">${esc(C.campaign.en)}</span></h1>
<p>The full website, with every season open.<br>Presented by ${esc(who)}.</p>
<p><a class="btn light big" id="go" href="../index.html">Open the full website</a></p>
<noscript><p>This site needs JavaScript enabled in the browser.</p></noscript>
</main>
<script src="../assets/js/config.js"></script>
<script src="open.js"></script>
</body>
</html>
`);
fs.writeFileSync(path.join(fullDir, "open.js"), `/* A Dose of Awareness: opens the full view (every season) for this browser tab, then goes to the site. */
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
`);

// manifest
// Each edition installs as an app of its own, and its address says which edition it is, so that two apps installed on one
// phone never take each other's edition (the choice is remembered on the device, see assets/js/edition.js).
const mf = JSON.parse(read("manifest.webmanifest"));
mf.name = appBoth.ar;
mf.short_name = appBoth.ar;
mf.description = (appBoth.ar === camp.ar ? "" : `«${appBoth.ar}» ${from.ar}. `) + lead;
mf.start_url = "./index.html?app=1&edition=both";
// One app, two doctors: a shortcut for each. Dr Salma's page lives in its own folder (config.js, doctors.salma.room).
const salmaRoom = ((C.doctors || {}).salma || {}).room || "dr-salma/public/index.html";
mf.shortcuts = [
  { name: "اسأل د. عمر", url: "./index.html?app=1&edition=both#omar" },
  { name: "اسأل د. سلمى", url: "./" + salmaRoom + "?app=1" },
  { name: "أي مطعوم أسأل عنه؟", url: "./index.html?app=1&edition=both#checker" },
  { name: "العب وتعلّم", url: "./index.html?app=1&edition=both#play" }
];
mf.translations = { en: { name: appBoth.en, short_name: appBoth.en, description: (appBoth.en === camp.en ? "" : `${appBoth.en}, ${from.en}. `) + leadEn + ", and two virtual doctors run by AI answer your questions: Dr Omar on vaccines and Dr Salma on women's and children's health." } };
fs.writeFileSync(path.join(root, "manifest.webmanifest"), JSON.stringify(mf, null, 2) + "\n");

// The Dr Omar edition's manifest: its own name and address, the same icons and colours.
const mo = {
  name: appOmar.ar, short_name: appOmar.ar, description: (appOmar.ar === camp.ar ? "" : `«${appOmar.ar}» ${from.ar}. `) + leadOmar, lang: "ar", dir: "rtl",
  id: "./index.html?edition=omar", start_url: "./index.html?app=1&edition=omar", scope: "./",
  display: mf.display, orientation: mf.orientation, background_color: mf.background_color, theme_color: mf.theme_color,
  categories: mf.categories, icons: mf.icons,
  shortcuts: [
    { name: "اسأل د. عمر", url: "./index.html?app=1&edition=omar#omar" },
    { name: "أي مطعوم أسأل عنه؟", url: "./index.html?app=1&edition=omar#checker" },
    { name: "العب وتعلّم", url: "./index.html?app=1&edition=omar#play" }
  ],
  translations: { en: { name: appOmar.en, short_name: appOmar.en, description: (appOmar.en === camp.en ? "" : `${appOmar.en}, ${from.en}. `) + leadEn + ", and Dr Omar answers your questions." } }
};
fs.writeFileSync(path.join(root, "manifest-omar.webmanifest"), JSON.stringify(mo, null, 2) + "\n");

// Dr Omar's figure: the drawn (2D) files of the shared avatar module that his room uses, when Dr Salma's folder is there.
// Its 3D files and the 3D library are not listed: they are fetched the first time he is shown in 3D and kept from then on.
const AV = "dr-salma/public/assets/";
const figure2d = fs.existsSync(path.join(root, AV, "js/avatar/index.js")) ? [
  "assets/js/omar-figure.js", AV + "css/avatar.css",
  ...["", "characters/", "flat/"].flatMap(d => fs.readdirSync(path.join(root, AV, "js/avatar", d)).filter(f => f.endsWith(".js")).sort().map(f => AV + "js/avatar/" + d + f))
] : [];

// offline list: every page, style, script, font and picture the app needs without a connection. Films and recorded voice stay online.
// Under dr-salma/ only the shared figure files above are saved here (and the 3D ones once used): her own pages keep their own offline copy.
const core = [
  ...PAGES.map(p => p[0] + ".html"), "manifest.webmanifest", "manifest-omar.webmanifest", "assets/css/site.css",
  ...HEAD.concat(SCRIPTS).map(s => `assets/js/${s}.js`),
  ...fs.readdirSync(path.join(root, "assets/fonts")).filter(f => f.endsWith(".woff2")).sort().map(f => "assets/fonts/" + f),
  "assets/img/seal.svg", "assets/img/seal-light.svg", "assets/img/icons/icon-192.png", "assets/img/icons/icon.svg",
  ...["assets/img/dr-omar.webp", "assets/img/dr-omar@2x.webp", "assets/img/dr-salma.webp", "assets/img/dr-salma@2x.webp"].filter(f => fs.existsSync(path.join(root, f))),
  ...Object.values(C.videos || {}).map(v => v.poster).filter(f => f && fs.existsSync(path.join(root, f)))
];
const hash = crypto.createHash("sha256");
for (const f of core.concat(figure2d)) hash.update(f).update(fs.readFileSync(path.join(root, f)));
const sw = `/* A Dose of Awareness: offline support. Generated by tools/build-pages.mjs. Pictures and fonts are served from the saved copy and refreshed behind it. */
const VERSION = "dose-${hash.digest("hex").slice(0, 10)}";
const CORE = ${JSON.stringify(core)};
/* Dr Omar's drawn figure, kept one file at a time: a copy of the site without Dr Salma's folder still works offline, with his older drawing. */
const FIGURE = ${JSON.stringify(figure2d)};
/* Under dr-salma/ only the files of the figure that Dr Omar's room shares (the avatar module, its style sheet, the 3D library and the font of its 3D badge) are kept. */
const SHARED = /\\/dr-salma\\/public\\/assets\\/(?:js\\/avatar\\/|vendor\\/three\\/|css\\/avatar\\.css$|fonts\\/alexandria-arabic\\.woff2$)/;
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE).then(() => Promise.all(FIGURE.map(f => c.add(f).catch(() => null))))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if ((url.pathname.includes("/dr-salma/") && !SHARED.test(url.pathname)) || url.pathname.includes("/api/") || url.pathname.includes("/admin") || /\\.(mp4|webm|mp3|m4a|ogg|wav)$/.test(url.pathname) || req.headers.has("range")) return;
  const keep = r => { if (r && r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; };
  /* Pages, scripts, styles and data come from the network first, so a visit never mixes a new page with old code. Offline, the saved copy is used. */
  if (req.mode === "navigate" || /\\.(?:html|js|css|json|webmanifest)$/.test(url.pathname)) {
    e.respondWith(fetch(req).then(keep).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === "navigate" ? caches.match("index.html") : Response.error()))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => { const net = fetch(req).then(keep).catch(() => hit); return hit || net; }));
});
`;
fs.writeFileSync(path.join(root, "sw.js"), sw);
console.log(`${PAGES.length} pages, ${core.length} offline files and ${figure2d.length} of Dr Omar's figure, search engines ${hidden ? "asked not to list the site (preview)" : "may list the site"}.`);
