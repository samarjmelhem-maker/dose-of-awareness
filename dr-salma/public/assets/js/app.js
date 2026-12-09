// Dr Salma: the frame of the app.
// What it does: chooses the language and the reading direction, shows the header, the five tabs and the "more" menu,
// moves between the screens (plain #hash addresses), finds out what this browser allows (microphone, sharing, frames),
// and hands every screen one shared toolbox (ctx). The conversation screen stays loaded so that Dr Salma is not
// rebuilt on every visit to it; the other screens are fetched only when they are opened.
// Order of work, so that nobody waits: the first screen (header, her drawn figure, her greeting, the question field)
// is drawn from this file and a few small ones. The knowledge, the search and the conversation part are large, so
// they are fetched after that first picture; a question asked in the meantime is kept and answered the moment they
// arrive. The other screens are fetched while the page is idle, so that opening one is immediate.
// What it costs: nothing. Nothing here contacts another address.

import { config } from "./config.js";
import { store } from "./core/store.js";
import { translate, loadViewStrings, formatDate } from "./i18n.js";
import { mount as mountTalk } from "./views/talk.js";

// The reviewed knowledge. Empty until its file has arrived (see loadRest below).
let kb = { meta: {}, sources: {}, cards: [], chapters: [], schedule: { visits: [], vaccines: [] }, mythfact: [] };

const SVG_NS = "http://www.w3.org/2000/svg";
const params = new URLSearchParams(location.search);

/* ───────────── what this browser allows ───────────── */

function detectEnv() {
  let inFrame = false;
  try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  const nav = navigator;
  let reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { /* stays false */ }
  return {
    inFrame,
    embed: params.get("embed") === "1",
    app: params.get("app") === "1",
    online: nav.onLine !== false,
    review: params.get("review") || "",
    reducedMotion,
    canShare: !inFrame && typeof nav.share === "function",
    canPrint: !inFrame && typeof window.print === "function",
    canCopy: !!(nav.clipboard && typeof nav.clipboard.writeText === "function"),
    canServiceWorker: !inFrame && "serviceWorker" in nav && location.protocol !== "file:" && params.get("embed") !== "1"
  };
}
const env = detectEnv();

/* Is this page her own app (Mamadose), or her room inside the merged app (Megadose)?
   She is on her own when the address has no "/dr-salma/" (her own phone app, her own server, a copy of this folder
   alone) or when the page was opened once with ?solo=1 (kept for this visit, and used by her installed app). Opened from
   the merged app's "Choose your doctor" page (its links carry ?solo=0) she is inside it: the name of her own app is then
   not shown, even if the same tab opened her own app before. */
function isAlone() {
  let kept = false;
  try {
    if (params.get("solo") === "1") window.sessionStorage.setItem("dw.solo", "1");
    else if (params.get("solo") === "0") window.sessionStorage.removeItem("dw.solo");
    kept = window.sessionStorage.getItem("dw.solo") === "1";
  } catch (e) { kept = params.get("solo") === "1"; }
  return kept || !/\/dr-salma\//.test(location.pathname);
}
env.alone = isAlone();

/* Inside the merged app: the addresses of its home, of "Choose your doctor" and of Dr Omar's room (config.js, app),
   or null when she is on her own. They are offered only when the settings fill them, the page is not inside another
   site's frame, its address holds "/dr-salma/" and it was not opened as her own app (?solo=1). */
function appLinks() {
  if (env.alone || env.inFrame || env.embed) return null;
  const given = config.app && typeof config.app === "object" ? config.app : {};
  const ok = (value) => (typeof value === "string" && value.trim() && !/^\s*(javascript|data):/i.test(value) ? value.trim() : "");
  const links = { home: ok(given.home), doctors: ok(given.doctors), omar: ok(given.omar) };
  return links.home || links.doctors || links.omar ? links : null;
}
// The merged app has one name on a phone's home screen: inside it, this room offers no installation of its own, and
// the chooser of the merged app remembers that Dr Salma was the last doctor visited.
if (appLinks()) {
  try { const card = document.querySelector('link[rel="manifest"]'); if (card) card.remove(); } catch (e) { /* the card stays */ }
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); });
}
if (!env.alone && /\/dr-salma\//.test(location.pathname)) {
  try { window.localStorage.setItem("dw.doctor", "salma"); } catch (e) { /* storage refused: the chooser simply does not mark her */ }
}

/* ───────────── small DOM helpers (data always goes in as text) ───────────── */

export function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const key of Object.keys(attrs)) {
      const value = attrs[key];
      if (value == null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "dataset") Object.assign(node.dataset, value);
      else if (key === "on") { for (const type of Object.keys(value)) node.addEventListener(type, value[type]); }
      else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2).toLowerCase(), value);
      else if (value === true) node.setAttribute(key, "");
      else node.setAttribute(key, String(value));
    }
  }
  append(node, children);
  return node;
}
function append(node, children) {
  for (const child of children) {
    if (child == null || child === false) continue;
    if (Array.isArray(child)) append(node, child);
    else node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

const ICONS = {
  talk: "M4 5.5h16v10.5h-8.5L7 19.5V16H4z",
  learn: "M12 6c-2.7-1.5-5.3-1.5-8-.5v13c2.7-1 5.3-1 8 .5 2.7-1.5 5.3-1.5 8-.5v-13c-2.7-1-5.3-1-8 .5z M12 6v13",
  journey: "M6 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M18 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M8 17.5h6.5a3 3 0 0 0 0-6h-5a2.5 2.5 0 0 1 0-5H16",
  myths: "M4 10v4h3l7 4V6l-7 4z M17 9.5a3.5 3.5 0 0 1 0 5 M19.3 7a7 7 0 0 1 0 10",
  visit: "M9 4.5h6v3H9z M9 6H5.5v14.5h13V6H15 M9 14l2.2 2.2L15.5 12",
  more: "M5 12h.01 M12 12h.01 M19 12h.01",
  alert: "M12 4 2.8 19.5h18.4z M12 10v4.5 M12 17.2v.1",
  send: "M4 12h15 M13 6l6 6-6 6",
  mic: "M12 3.5a3 3 0 0 0-3 3V11a3 3 0 0 0 6 0V6.5a3 3 0 0 0-3-3z M5.5 11a6.5 6.5 0 0 0 13 0 M12 17.5V21",
  stop: "M7.5 7.5h9v9h-9z",
  sound: "M4 9.5v5h3.5L12 18V6L7.5 9.5z M15.5 9a4 4 0 0 1 0 6 M18 6.5a7.5 7.5 0 0 1 0 11",
  mute: "M4 9.5v5h3.5L12 18V6L7.5 9.5z M16 9.5l5 5 M21 9.5l-5 5",
  close: "M6 6l12 12 M18 6 6 18",
  source: "M7 3.5h10v17l-5-3.5-5 3.5z",
  external: "M9 6h9v9 M18 6 7 17",
  phone: "M6 3.5h3.5l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5V18a2.5 2.5 0 0 1-2.5 2.5C10.5 20.5 3.5 13.5 3.5 6A2.5 2.5 0 0 1 6 3.5z",
  trash: "M5 7h14 M9.5 7V4.5h5V7 M7 7l1 13h8l1-13",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5.5 M12 7.6v.1",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c2.8 3 2.8 15 0 18 M12 3c-2.8 3-2.8 15 0 18",
  list: "M8.5 7H19 M8.5 12H19 M8.5 17H19 M5 7h.01 M5 12h.01 M5 17h.01",
  pin: "M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  videos: "M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z M10.2 9v6l5-3z",
  play: "M8 5.5v13l10.5-6.5z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  share: "M12 3.5v11 M8 7.5l4-4 4 4 M6 11.5H5v9h14v-9h-1",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  download: "M12 4v11 M7.5 10.5 12 15l4.5-4.5 M5 19.5h14",
  home: "M4 11 12 4.5 20 11 M6.5 9.5V19.5h11V9.5",
  swap: "M7 7.5h11 M14.5 4 18 7.5 14.5 11 M17 16.5H6 M9.5 13 6 16.5 9.5 20"
};
export function icon(name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", ICONS[name] || ICONS.info);
  if (name === "more" || name === "list") path.setAttribute("stroke-width", name === "more" ? "3" : "2");
  svg.appendChild(path);
  return svg;
}

/* ───────────── language ───────────── */

function firstLang() {
  const asked = params.get("lang");
  if (asked === "ar" || asked === "en") return asked;
  const kept = store.get("lang", null);
  return kept === "en" ? "en" : "ar";
}
let lang = firstLang();
const t = (key, vars) => translate(lang, key, vars);
const L = (pair) => (pair && typeof pair === "object" ? (pair[lang] || pair.ar || pair.en || "") : (pair || ""));

function applyLang() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  // The name of her own app (config.js, appName) and her own name, as in the page's title line. Inside the merged app
  // the title is her name alone, since the merged app has a name of its own.
  document.title = (config.appName && env.alone) ? L(config.appName) + " · " + L(config.salma.name) : (lang === "ar" ? "د. سلمى · Dr Salma" : "Dr Salma · د. سلمى");
}

/* ───────────── announcements, toast, sheets ───────────── */

const announcer = document.getElementById("announcer");
function announce(text) {
  if (!announcer) return;
  announcer.textContent = "";
  window.setTimeout(() => { announcer.textContent = text || ""; }, 60);
}

const toastBox = document.getElementById("toast");
let toastTimer = 0;
function toast(text) {
  if (!toastBox || !text) return;
  toastBox.textContent = text;
  toastBox.classList.add("is-on");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastBox.classList.remove("is-on");
    window.setTimeout(() => { if (!toastBox.classList.contains("is-on")) toastBox.textContent = ""; }, 260);
  }, Math.min(9000, 3200 + text.length * 45));
}

const sheetHost = document.getElementById("sheets");
const behind = ["top", "main", "tabbar", "ribbon"].map((id) => document.getElementById(id)).filter(Boolean);
let sheetSeq = 0;
const openSheets = [];

// Opens a panel over the page. Returns { close(), panel }. Escape, the close button and a tap outside close it.
function sheet({ title, body, actions, onClose, closable = true, name = "" }) {
  const id = "sheet-title-" + (++sheetSeq);
  const before = document.activeElement;
  let closed = false;
  const closeBtn = closable ? el("button", { class: "sheet__close", type: "button", "aria-label": t("sheet.close"), onClick: () => api.close("button") }, icon("close")) : null;
  const panel = el("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": id, tabindex: "-1", dataset: { sheet: name } },
    el("div", { class: "sheet__head" }, el("h2", { class: "sheet__title", id, text: title }), closeBtn),
    el("div", { class: "sheet__body" }, body),
    actions && actions.length ? el("div", { class: "sheet__actions" }, actions) : null
  );
  const back = el("div", { class: "sheet-back" }, panel);
  back.addEventListener("mousedown", (event) => { if (event.target === back && closable) api.close("outside"); });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && closable) { event.stopPropagation(); api.close("escape"); return; }
    if (event.key !== "Tab") return;
    const items = panel.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex="0"]');
    if (!items.length) { event.preventDefault(); return; }
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  const api = {
    panel,
    close(reason) {
      if (closed) return;
      closed = true;
      back.remove();
      const at = openSheets.indexOf(api);
      if (at >= 0) openSheets.splice(at, 1);
      if (!openSheets.length) behind.forEach((node) => { node.inert = false; });
      if (before && typeof before.focus === "function" && document.contains(before)) { try { before.focus({ preventScroll: true }); } catch (e) { /* nothing to restore */ } }
      if (onClose) onClose(reason || "");
    }
  };
  openSheets.push(api);
  behind.forEach((node) => { node.inert = true; });
  sheetHost.appendChild(back);
  const target = panel.querySelector(".sheet__actions .btn, .sheet__body button, .sheet__body a[href]") || closeBtn || panel;
  try { target.focus({ preventScroll: true }); } catch (e) { /* focus is a courtesy */ }
  return api;
}

/* ───────────── sources ───────────── */

let health = { groups: [], topics: [], sources: {} };

// Sources that only the danger-sign rules name (the maternal warning signs). They are read from the safety part itself,
// so that a source shown under a danger notice always opens, like any other.
let safetySources = {};

function findSource(id) {
  const raw = (kb.sources && kb.sources[id]) || (health.sources && health.sources[id]) || safetySources[id];
  if (!raw) return null;
  const url = typeof raw.url === "string" && /^https?:\/\//i.test(raw.url) ? raw.url : "";
  return {
    id,
    title: raw.title || id,
    url,
    who: L(raw.authority) || raw.publisher || raw.site || "",
    jurisdiction: raw.jurisdiction || "OTHER",
    kind: raw.kind || "",
    year: raw.year || ""
  };
}
function uniqueSources(ids) {
  const seen = new Set();
  const list = [];
  for (const id of ids || []) {
    if (seen.has(id)) continue;
    seen.add(id);
    const found = findSource(id);
    if (found) list.push(found);
  }
  return list;
}
function jurisdictionLabel(code) {
  return t("src.j." + (["JO", "GLOBAL", "US", "UK"].includes(code) ? code : "OTHER"));
}

// A row of small source chips. Pressing one opens the stamped source cards.
function sourceChips(ids) {
  const list = uniqueSources(ids);
  const row = el("div", { class: "srcs" });
  for (const item of list) {
    row.appendChild(el("button", { class: "src", type: "button", dataset: { j: item.jurisdiction, id: item.id }, onClick: () => openSources(ids, item.id) },
      el("span", { class: "src__where", text: jurisdictionLabel(item.jurisdiction) }),
      el("span", { class: "src__who", text: item.who || item.title })
    ));
  }
  if (!list.length) row.hidden = true;
  return row;
}

// The same row, tidied: one chip for each authority instead of one for each reference, so that a name is not repeated.
// When references were folded together a small button says how many there are; any chip then opens the full list.
function sourceChipsFolded(ids) {
  const all = Array.from(new Set((ids || []).filter(Boolean))).filter((id) => findSource(id));
  const seen = new Set();
  const first = [];
  for (const id of all) {
    const found = findSource(id);
    const key = found.jurisdiction + "|" + (found.who || found.title || id);
    if (seen.has(key)) continue;
    seen.add(key);
    first.push(id);
  }
  const row = sourceChips(first);
  row.dataset.all = all.join(" ");
  if (first.length < all.length && row.querySelector(".src")) {
    row.appendChild(el("button", { class: "srcs__more", type: "button", text: t("src.more", { n: all.length }) }));
    row.addEventListener("click", (event) => {
      if (!event.target.closest("button")) return;
      event.stopPropagation();
      openSources(all);
    }, true);
  }
  return row;
}

function openSources(ids, focusId) {
  const list = uniqueSources(ids);
  if (!list.length) return null;
  const checked = t("src.checked", { d: formatDate(config.reviewed || (kb.meta && kb.meta.evidenceChecked) || "", lang) });
  const cards = list.map((item) => {
    const kindKey = "src.k." + item.kind;
    const kind = item.kind && t(kindKey) !== kindKey ? t(kindKey) : "";
    return el("article", { class: "srccard", dataset: { j: item.jurisdiction, id: item.id } },
      el("div", { class: "srccard__top" },
        el("span", { class: "srccard__who", text: item.who, dir: "auto" }),
        el("span", { class: "stamp", text: jurisdictionLabel(item.jurisdiction) })
      ),
      el("p", { class: "srccard__title", text: item.title, dir: "auto" }),
      el("p", { class: "srccard__meta", text: [kind, item.id, checked].filter(Boolean).join(" · ") }),
      item.url ? el("a", { class: "srccard__link", href: item.url, target: "_blank", rel: "noopener noreferrer" }, t("src.open"), icon("external")) : null,
      item.url ? el("p", { class: "srccard__meta", text: item.url.replace(/^https?:\/\//i, "").split("/")[0], dir: "ltr" }) : null
    );
  });
  const opened = sheet({ title: t("talk.sourcesFor"), body: cards, name: "sources" });
  if (focusId) {
    const card = Array.from(opened.panel.querySelectorAll(".srccard")).find((node) => node.dataset.id === focusId);
    if (card && card.scrollIntoView) card.scrollIntoView({ block: "center" });
  }
  return opened;
}

/* ───────────── the conversation (built elsewhere; the frame must stand without it) ───────────── */

// The conversation part and the knowledge it answers from are fetched after the first screen is drawn. Until they
// arrive this object holds their place: it shows her greeting, keeps a question that is asked early (she shows that
// she is thinking) and hands everything over the moment the real conversation is there. Every screen talks to this
// one object for the whole visit, so nothing has to be wired twice.
const EVENTS = ["state", "turn", "partial", "heard", "emergency", "clarify", "consent", "suggest", "notice", "review"];
const ABOUTS = ["self", "pregnant", "child", "elder"];
function holdConversation() {
  const listeners = new Map();
  let real = null;
  let failed = false;
  let avatar = null;
  let unlocked = false;
  let films = null;
  let waiting = [];
  let seq = 0;
  const kept = (key, allowed, fallback) => { const value = store.get(key, null); return allowed.includes(value) ? value : fallback; };
  let own = {
    lang, country: kept("country", ["JO", "OTHER", ""], config.country || ""), about: kept("about", ABOUTS, ""),
    sound: false, turns: [], busy: false, engine: "device", voice: "off",
    can: { ai: false, listen: false, speak: false, liveVoice: false }, consent: { live: null }, visit: { questions: [], steps: [] }, sessionMs: 0
  };
  const emit = (event, payload) => {
    for (const fn of Array.from(listeners.get(event) || [])) { try { fn(payload); } catch (e) { /* one listener must not stop the others */ } }
  };
  const change = (patch) => { own = Object.assign({}, own, patch); emit("state", own); };
  const newTurn = (fields) => Object.assign({ id: "w" + (++seq), role: "salma", text: "", lead: "", lang: own.lang, at: Date.now(), via: "text", kind: null,
    engine: null, cardIds: [], topicIds: [], sources: [], pending: false, done: true, followUps: [], nextStep: null }, fields);
  const onlyGreeting = () => own.turns.length > 0 && own.turns.every((turn) => turn.kind === "greeting");
  const pass = (name, args) => { if (real && typeof real[name] === "function") return real[name](...args); return undefined; };

  // A question or a passage asked for before the conversation has arrived: it is shown at once and kept.
  function keep(kind, args) {
    return new Promise((resolve) => {
      waiting.push({ kind, args, resolve });
      if (kind === "ask") {
        const asked = newTurn({ role: "user", text: String(args[0] || ""), via: (args[1] && args[1].via) || "text" });
        change({ turns: own.turns.concat(asked), busy: true });
        emit("turn", asked);
      } else change({ busy: true });
      try { if (avatar) avatar.setState("thinking"); } catch (e) { /* she waits as she is */ }
    });
  }
  function drop() {
    const left = waiting;
    waiting = [];
    for (const item of left) item.resolve(null);
  }

  const api = {
    get ready() { return !failed; },
    get loaded() { return !!real; },
    get state() { return real ? real.state : own; },
    get server() { return real ? real.server || null : null; },
    on(event, fn) {
      if (typeof fn !== "function") return () => {};
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(fn);
      return () => { const set = listeners.get(event); if (set) set.delete(fn); };
    },
    setAvatar(next) { avatar = next || null; pass("setAvatar", [avatar]); },
    setLang(next) {
      if (real) { real.setLang(next); return; }
      const to = next === "en" ? "en" : "ar";
      if (to === own.lang) return;
      const again = onlyGreeting();
      change(again ? { lang: to, turns: [] } : { lang: to });
      if (again) api.greet();
    },
    setCountry(code) { if (real) real.setCountry(code); else change({ country: code === "JO" || code === "OTHER" ? code : "" }); },
    setAbout(who) { if (real) pass("setAbout", [who]); else change({ about: ABOUTS.includes(who) ? who : "" }); },
    setSound(on) { pass("setSound", [on]); },
    // The list of films, once it has arrived: the answers can then offer a related film.
    setVideos(list) { films = list || null; pass("setVideos", [films]); },
    greet() {
      if (real) return real.greet();
      const had = own.turns.find((turn) => turn.kind === "greeting");
      if (had) return had;
      const review = config.review && config.review.vaccines === "reviewed" ? "reviewed" : "pending";
      // (her words come from the conversation part, which arrives after the first screen; until then the copy kept
      // with the page's own strings is shown: the same sentence, word for word)
      const key = "talk.hello" + (own.about === "pregnant" ? "Her" : "") + (review === "reviewed" ? "Reviewed" : "");
      const hello = newTurn({ text: translate(own.lang === "en" ? "en" : "ar", key), kind: "greeting", engine: "device" });
      change({ turns: own.turns.concat(hello) });
      emit("turn", hello);
      return hello;
    },
    ask(text, how) { return real ? real.ask(text, how) : failed ? Promise.resolve(null) : keep("ask", [text, how]); },
    explain(passage) { return real ? real.explain(passage) : failed ? Promise.resolve(null) : keep("explain", [passage]); },
    answerClarify(value) { pass("answerClarify", [value]); },
    // (called straight from a tap, with nothing awaited first: the real conversation needs it that way)
    startListening() { pass("startListening", []); },
    stopListening() { pass("stopListening", []); },
    stopSpeaking() { pass("stopSpeaking", []); },
    consent(kind, granted) { pass("consent", [kind, granted]); },
    clear() {
      if (real) { real.clear(); return; }
      drop();
      change({ turns: [], busy: false });
    },
    destroy() { drop(); pass("destroy", []); listeners.clear(); },
    unlock() { unlocked = true; pass("unlock", []); },
    suggestions() { const list = pass("suggestions", []); return Array.isArray(list) ? list : null; },
    signedOff() { return pass("signedOff", []) || {}; },

    // The real conversation has arrived: it takes over, with what the person did in the meantime.
    attach(made) {
      if (real || !made) return;
      const before = own;
      const queued = waiting;
      waiting = [];
      real = made;
      try { real.setLang(lang); } catch (e) { /* the default language stays */ }
      try { if (before.country !== real.state.country) real.setCountry(before.country); } catch (e) { /* stays as kept */ }
      try { if (before.about !== (real.state.about || "") && typeof real.setAbout === "function") real.setAbout(before.about); } catch (e) { /* stays as kept */ }
      for (const event of EVENTS) { try { real.on(event, (payload) => emit(event, payload)); } catch (e) { /* that event is not offered */ } }
      try { if (avatar) real.setAvatar(avatar); } catch (e) { /* she still shows */ }
      try { if (unlocked && typeof real.unlock === "function") real.unlock(); } catch (e) { /* sound stays as it is */ }
      try { if (films && typeof real.setVideos === "function") real.setVideos(films); } catch (e) { /* answers offer no film */ }
      emit("state", real.state);
      if (!queued.length) {
        if (before.turns.some((turn) => turn.kind === "greeting")) { try { real.greet(); } catch (e) { /* typing still works */ } }
        return;
      }
      for (const item of queued) {
        Promise.resolve()
          .then(() => (item.kind === "ask" ? real.ask(item.args[0], item.args[1]) : real.explain(item.args[0])))
          .then(item.resolve, () => item.resolve(null));
      }
    },
    // The conversation part could not be fetched: the page says so calmly and no question is left hanging.
    fail() {
      if (real || failed) return;
      failed = true;
      drop();
      change({ busy: false });
    }
  };
  return api;
}
const convo = holdConversation();

// The campaign server, when there is one: anonymous counts (the app was opened; a screen was opened) and the
// "did this help?" replies. Nothing is sent when no server answers, and never a name, an address or anything that
// identifies a person: only the event's name, the language and the screen.
let serverOn = false;
function count(name, route) {
  if (!serverOn || !convo.server || typeof convo.server.event !== "function") return;
  try { convo.server.event(name, { lang, route: String(route || "").replace(/^#/, "") }); } catch (e) { /* counting is a courtesy */ }
}
function sendFeedback(data) {
  if (!serverOn || !convo.server || typeof convo.server.feedback !== "function") return Promise.resolve(false);
  return Promise.resolve().then(() => convo.server.feedback(data)).catch(() => false);
}

// The specialists' review. "vaccines" and "health" in config.js say whether each part is signed; with the campaign
// server, a sign-off recorded there for one answer or topic counts for that one.
let signedOff = {};
function isSignedOff(id) {
  const entry = id && signedOff ? signedOff[id] : null;
  return !!(entry && entry.status === "approved");
}
// Does this answer (kind "vaccines") or topic (kind "health") still carry the stamp "Awaiting specialist review"?
function awaitingReview(kind, id) {
  const part = kind === "health" ? "health" : "vaccines";
  if (config.review && config.review[part] === "reviewed") return false;
  return !isSignedOff(id);
}

/* ───────────── moving between screens ───────────── */

// The bottom bar: Talk · Library · Videos · Rumours · Journey. "My visit" is the second part of the Journey tab.
const TABS = [
  { id: "talk", icon: "talk" },
  { id: "learn", icon: "learn" },
  { id: "videos", icon: "videos" },
  { id: "myths", icon: "myths" },
  { id: "journey", icon: "journey" }
];
const PAGES = { talk: "talk", learn: "learn", topics: "learn", journey: "journey", myths: "myths", rumours: "myths", visit: "visit", videos: "videos", sources: "sources", about: "about" };
const TAB_OF = { visit: "journey", sources: "", about: "" };
// Addresses that name one item: #topic-<id>, #video-<id>, #rumour-<id>, and #card-<id> (one of her answers, asked
// in the conversation).
const ONE = [["topic-", "topic", "learn"], ["video-", "videos", "videos"], ["rumour-", "myths", "myths"], ["card-", "talk", "talk"]];

function readRoute() {
  let raw = "";
  try { raw = decodeURIComponent((location.hash || "").replace(/^#/, "")); } catch (e) { raw = ""; }
  for (const [prefix, name, tab] of ONE) {
    if (raw.startsWith(prefix) && raw.length > prefix.length) return { name, id: raw.slice(prefix.length), hash: raw, tab };
  }
  const name = PAGES[raw] || "talk";
  return { name, id: "", hash: raw || "talk", tab: name in TAB_OF ? TAB_OF[name] : name };
}
const isAppRoute = (raw) => !!(PAGES[raw] || ONE.some(([prefix]) => raw.startsWith(prefix) && raw.length > prefix.length));
// A change of screen is drawn at the tap itself. The browser's own notice of the new address arrives a few pictures
// later; "drawnFor" remembers the address the screen was last drawn for, so that it is not drawn a second time.
let drawnFor = null;
function route(opts) {
  drawnFor = location.hash;
  return showRoute(opts);
}
function go(target) {
  const hash = "#" + String(target || "talk").replace(/^#/, "");
  if (location.hash !== hash) location.hash = hash;
  route();
}
// Links inside the app that lead to one of its screens (the tabs, a topic, "ask Dr Salma").
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target && event.target.closest ? event.target.closest('a[href^="#"]') : null;
  if (!link || link.target === "_blank") return;
  let raw = "";
  try { raw = decodeURIComponent(link.getAttribute("href").slice(1)); } catch (e) { return; }
  if (!isAppRoute(raw)) return;
  event.preventDefault();
  go(link.getAttribute("href"));
});

const talkRoot = document.getElementById("view-talk");
const pageRoot = document.getElementById("view-other");
const mainEl = document.getElementById("main");
let talk = null;
let page = { key: "", view: null };
let routeSeq = 0;

// A calm line while a screen waits for the knowledge on a slow connection.
function waitingNote(root) {
  root.replaceChildren(el("section", { class: "soon soon--wait", role: "status" }, el("p", { text: t("page.loading") })));
}

function placeholder(root) {
  root.replaceChildren(el("section", { class: "soon" },
    el("h1", { text: t("page.soon") }),
    el("p", { text: t("page.soonBody") }),
    el("a", { class: "btn btn--primary", href: "#talk" }, icon("talk"), t("page.toTalk"))
  ));
}

async function showRoute(opts) {
  const route = readRoute();
  const seq = ++routeSeq;
  const quiet = opts && opts.quiet;
  paintTabs(route);
  // #card-<id>: one of her answers, shared as a link. It is asked in the conversation, and the address becomes #talk.
  if (route.name === "talk" && route.id && route.hash.startsWith("card-")) {
    const cardId = route.id;
    try { history.replaceState(null, "", "#talk"); } catch (e) { /* the address keeps the card */ }
    drawnFor = location.hash;
    Promise.resolve(restReady).then(() => { if ((kb.cards || []).some((card) => card.id === cardId)) askSalma({ cardId }); });
  }
  if (route.name === "talk") {
    if (page.view && page.view.unmount) { try { page.view.unmount(); } catch (e) { /* the screen is leaving anyway */ } }
    page = { key: "", view: null };
    pageRoot.hidden = true;
    pageRoot.replaceChildren();
    talkRoot.hidden = false;
    if (talk) talk.show();
  } else {
    talkRoot.hidden = true;
    if (talk) talk.hide();
    pageRoot.hidden = false;
    if (page.key !== route.hash) {
      if (page.view && page.view.unmount) { try { page.view.unmount(); } catch (e) { /* the screen is leaving anyway */ } }
      page = { key: route.hash, view: null };
      pageRoot.replaceChildren();
      pageRoot.dataset.view = route.name;
      // A screen needs the knowledge, its own words and its own styles. They are usually there already (fetched while
      // the page was idle); on a slow connection a short note shows while they arrive.
      const note = window.setTimeout(() => { if (seq === routeSeq && !pageRoot.childElementCount) waitingNote(pageRoot); }, 220);
      let mod = null;
      try {
        await Promise.all([restReady, viewStyles(), loadViewStrings()]);
        mod = await viewModule(route.name);
      } catch (e) { mod = null; }
      window.clearTimeout(note);
      if (seq !== routeSeq) return;
      pageRoot.replaceChildren();
      if (mod && typeof mod.mount === "function") {
        try { page.view = mod.mount(pageRoot, ctx) || {}; } catch (e) { page.view = null; placeholder(pageRoot); }
      } else {
        placeholder(pageRoot);
      }
    }
  }
  if (!quiet) {
    window.scrollTo(0, 0);
    try { mainEl.focus({ preventScroll: true }); } catch (e) { /* focus is a courtesy */ }
    const key = "nav." + (route.name === "topic" ? "learn" : route.name);
    announce(t(key));
    count("route", route.hash);
  }
}

/* ───────────── header, tabs, ribbon, menus ───────────── */

const topEl = document.getElementById("top");
const tabEl = document.getElementById("tabbar");
const ribbonEl = document.getElementById("ribbon");

function today() {
  const asked = params.get("date");
  if (asked && /^\d{4}-\d{2}-\d{2}$/.test(asked)) return asked;
  const now = new Date();
  const two = (n) => String(n).padStart(2, "0");
  return now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate());
}
function previewOn() {
  if (config.preview === true) return true;
  if (config.preview === "auto" && /^\d{4}-\d{2}-\d{2}$/.test(config.launch || "")) return today() < config.launch;
  return false;
}

function paintFrame() {
  ribbonEl.hidden = !previewOn() || env.embed;
  ribbonEl.textContent = t("app.ribbon");

  const langBtn = el("button", { class: "top__btn top__lang", type: "button", lang: lang === "ar" ? "en" : "ar", "aria-label": t("lang.switch"), text: t("lang.short"), dataset: { act: "lang" }, onClick: () => setLang(lang === "ar" ? "en" : "ar") });
  topEl.replaceChildren(
    el("a", { class: "brand", href: "#talk", "aria-label": L(config.salma.name) + " · " + L(config.campaign) },
      el("img", { class: "brand__mark", src: "assets/img/icons/icon.svg", alt: "", width: "34", height: "34" }),
      el("span", { class: "brand__text" },
        el("span", { class: "brand__name", text: L(config.salma.name) }),
        el("span", { class: "brand__sub", text: L(config.campaign) })
      )
    ),
    el("button", { class: "top__danger", type: "button", dataset: { act: "danger" }, onClick: openDanger }, icon("alert"), el("span", { text: t("danger.button") })),
    langBtn,
    el("button", { class: "top__btn", type: "button", "aria-label": t("nav.more"), "aria-haspopup": "dialog", dataset: { act: "more" }, onClick: openMore }, icon("more"))
  );

  tabEl.setAttribute("aria-label", t("nav.label"));
  tabEl.replaceChildren(...TABS.map((tab) => el("a", { href: "#" + tab.id, dataset: { tab: tab.id } }, icon(tab.icon), el("span", { text: t("nav." + tab.id) }))));
  paintTabs(readRoute());
}
function paintTabs(route) {
  for (const link of tabEl.querySelectorAll("a")) {
    if (link.dataset.tab === route.tab) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function openMore() {
  let opened = null;
  const state = convo.state || {};
  const close = () => opened && opened.close();
  const links = appLinks();
  const items = [];
  // Inside the merged app: back to "Choose your doctor" and to the app's home.
  if (links && links.doctors) items.push(el("a", { class: "menu-item menu-item--app", href: links.doctors, dataset: { act: "switch-doctor" } }, icon("swap"), el("span", { text: t("more.switch") })));
  if (links && links.home) items.push(el("a", { class: "menu-item menu-item--app", href: links.home, dataset: { act: "app-home" } }, icon("home"), el("span", { text: t("more.home") })));
  items.push(
    el("a", { class: "menu-item", href: "#visit", onClick: close }, icon("visit"), el("span", { text: t("nav.visit") })),
    el("a", { class: "menu-item", href: "#sources", onClick: close }, icon("source"), el("span", { text: t("nav.sources") })),
    el("a", { class: "menu-item", href: "#about", onClick: close }, icon("info"), el("span", { text: t("nav.about") })),
    el("button", { class: "menu-item", type: "button", lang: lang === "ar" ? "en" : "ar", dataset: { act: "lang" }, onClick: () => { close(); setLang(lang === "ar" ? "en" : "ar"); } },
      icon("globe"), el("span", null, t("more.lang"), el("small", { lang, text: t("more.langHint") }))),
    el("button", { class: "menu-item", type: "button", dataset: { act: "share-app" }, onClick: () => { close(); shareApp(); } }, icon("share"), el("span", { text: t("share.app") }))
  );
  if (state.can && state.can.speak) {
    items.push(el("button", { class: "menu-item", type: "button", "aria-pressed": String(!!state.sound), dataset: { act: "sound" }, onClick: () => { close(); setSound(!state.sound); } },
      icon(state.sound ? "sound" : "mute"), el("span", { text: t(state.sound ? "more.soundOn" : "more.soundOff") })));
  }
  items.push(el("button", { class: "menu-item menu-item--danger", type: "button", dataset: { act: "clear" }, onClick: () => { close(); confirmClear(); } }, icon("trash"), el("span", { text: t("more.clear") })));
  opened = sheet({ title: t("more.title"), body: el("ul", { class: "menu-list" }, items.map((item) => el("li", null, item))), name: "more" });
}

// The red button. Shows the emergency number at once, then the reviewed danger-sign questions (answered on the device).
function openDanger() {
  let opened = null;
  const inJordan = (convo.state && convo.state.country) === "JO";
  const body = [el("p", { class: "note note--danger", text: t(inJordan ? "danger.nowJO" : "danger.nowOther") })];
  if (inJordan) {
    body.push(el("div", { class: "row" },
      el("a", { class: "btn btn--danger", href: "tel:911" }, icon("phone"), t("emergency.call", { n: "911" })),
      el("strong", { text: t("emergency.number", { n: "911" }) })
    ));
  }
  body.push(el("p", { text: t("danger.askLead") }));
  const ask = (question, cardId) => () => { opened.close(); askSalma(cardId ? { cardId } : question); };
  const list = el("div", { class: "stack" }, el("button", { class: "chip", type: "button", dataset: { act: "danger-ask" }, onClick: ask(t("danger.ask")) }, t("danger.ask")));
  const urgent = (kb.cards || []).filter((card) => (card.urgency === "emergency" || card.urgency === "urgent") && card.chip && card.chip[lang]).slice(0, 6);
  for (const card of urgent) list.appendChild(el("button", { class: "chip", type: "button", onClick: ask(card.chip[lang], card.id) }, card.chip[lang]));
  body.push(list);
  opened = sheet({ title: t("danger.title"), body, name: "danger" });
}

let clears = 0; // how many times the person cleared everything; a screen that keeps a game in memory drops it then
function confirmClear() {
  let opened = null;
  opened = sheet({
    title: t("talk.clearTitle"),
    body: el("p", { text: t("talk.clearBody") }),
    name: "clear",
    actions: [
      el("button", { class: "btn btn--danger", type: "button", dataset: { act: "clear-yes" }, onClick: () => {
        opened.close();
        clears++;
        quietly(() => { try { convo.clear(); } catch (e) { /* nothing was kept */ } });
        if (talk) talk.reset();
        if (page.key) remountPage(); // the open screen forgets its notes, ticks and score too
        toast(t("talk.cleared"));
        announce(t("talk.cleared"));
      } }, t("talk.clearYes")),
      el("button", { class: "btn btn--ghost", type: "button", onClick: () => opened.close() }, t("talk.clearNo"))
    ]
  });
}

/* ───────────── settings the person changes ───────────── */

function setLang(next) {
  if (next !== "ar" && next !== "en") return;
  if (next === lang) return;
  lang = next;
  store.set("lang", lang);
  applyLang();
  paintFrame();
  try { convo.setLang(lang); } catch (e) { /* the frame still changes language */ }
  if (talk) talk.onLang(lang);
  if (page.view && typeof page.view.onLang === "function") { try { page.view.onLang(lang); } catch (e) { remountPage(); } }
  else if (page.key) remountPage();
}
function remountPage() {
  page.key = "";
  showRoute({ quiet: true });
}
function setSound(on) {
  try { convo.setSound(!!on); } catch (e) { /* stays as it was */ }
}
function setCountry(code) {
  try { convo.setCountry(code === "JO" || code === "OTHER" ? code : ""); } catch (e) { /* stays as it was */ }
}
// Runs a step without its passing messages (used when the greeting is renewed in another language).
let hush = 0;
function quietly(step) {
  hush++;
  try { return step(); } finally { hush--; }
}

// Goes to the conversation and asks. x is a question, or { cardId }, or { topicId, sectionKey }, or { rumourId }.
function askSalma(x, opts) {
  go("talk");
  let text = "";
  const how = { via: (opts && opts.via) || "chip" };
  if (typeof x === "string") text = x;
  else if (x && x.cardId) {
    const card = (kb.cards || []).find((item) => item.id === x.cardId);
    how.cardId = x.cardId;
    text = x.text || (card && ((card.chip && card.chip[lang]) || card.title)) || x.cardId;
  } else if (x && x.rumourId) {
    // one rumour-or-fact item, answered as a correction (the fact first)
    how.rumourId = x.rumourId;
    text = x.text || x.label || x.rumourId;
  } else if (x && x.topicId) {
    const topic = (health.topics || []).find((item) => item.id === x.topicId);
    how.topicId = x.topicId;
    if (x.sectionKey) how.sectionKey = x.sectionKey;
    text = x.text || (topic && L(topic.title)) || x.topicId;
  }
  text = String(text || "").trim();
  if (!text) return Promise.resolve(null);
  if (talk) talk.beforeAsk();
  return Promise.resolve().then(() => convo.ask(text, how)).catch(() => null);
}
function explain(passage) {
  go("talk");
  if (talk) talk.beforeAsk();
  const given = Object.assign({ lang }, passage || {});
  return Promise.resolve().then(() => convo.explain(given)).catch(() => null);
}

/* ───────────── sharing and films (fetched only when they are first needed) ───────────── */

let shareMod = null;
function loadShare() {
  if (!shareMod) shareMod = import("./share.js").catch((error) => { shareMod = null; throw error; });
  return shareMod;
}
function shareKit() {
  return { el, icon, t, L, lang, config, env, alone: env.alone, sheet, toast, announce };
}
function share(payload) {
  return loadShare().then((mod) => mod.share(payload, shareKit())).catch(() => { toast(t("share.failed")); return ""; });
}
function shareApp() {
  const app = config.appName && env.alone ? L(config.appName) : L(config.salma.name);
  return share({ kind: "app", id: "", title: app, text: t("share.appText", { name: L(config.salma.name) }) });
}

// The films (assets/data/videos.js), checked once: reviewed ones only (unreviewed ones too during the preview, with
// their stamp), files inside the app, and links only to https addresses on the allowed video sites.
let videos = null;
let videosLoad = null;
function cleanVideos(mod) {
  const data = mod && mod.videos && Array.isArray(mod.videos.items) ? mod.videos : { items: [], hosts: [], embeddable: [] };
  const extra = (config.videos && Array.isArray(config.videos.hosts) ? config.videos.hosts : []).map((host) => String(host || "").toLowerCase().trim()).filter(Boolean);
  const hosts = new Set((data.hosts || []).map((host) => String(host).toLowerCase()).concat(extra));
  const preview = previewOn();
  const items = [];
  for (const item of data.items) {
    if (!item || !item.id || !item.source || !item.title) continue;
    if (item.reviewed !== true && !preview) continue;
    const source = item.source;
    if (source.kind === "file") {
      if (typeof source.file !== "string" || /^[a-z][a-z0-9+.-]*:|^\/|\.\./i.test(source.file)) continue;
    } else if (source.kind === "link") {
      let url = null;
      try { url = new URL(source.url); } catch (e) { url = null; }
      if (!url || url.protocol !== "https:" || !hosts.has(url.hostname.toLowerCase())) continue;
    } else continue;
    items.push(item);
  }
  return { items, hosts: Array.from(hosts), embeddable: (data.embeddable || []).map((host) => String(host).toLowerCase()) };
}
function loadVideos() {
  if (!videosLoad) {
    videosLoad = import("../data/videos.js")
      .then((mod) => { videos = cleanVideos(mod); try { convo.setVideos(videos); } catch (e) { /* answers offer no film */ } return videos; })
      .catch(() => { videosLoad = null; videos = null; return null; });
  }
  return videosLoad;
}

/* ───────────── the shared toolbox handed to every screen ───────────── */

const ctx = {
  get kb() { return kb; },
  get health() { return health; },
  // the films: null until their list has arrived (loadVideos() fetches it)
  get videos() { return videos; },
  loadVideos,
  openVideo: (id) => go("video-" + id),
  share,
  shareApp,
  appLinks,
  previewOn,
  config,
  convo,
  store,
  env,
  lang: () => lang,
  t,
  L,
  go,
  el,
  icon,
  ask: askSalma,
  explain,
  sourceChips,
  sourceChipsFolded,
  openSources,
  findSource,
  isSignedOff,
  awaitingReview,
  // Her reactions and big moments, also from another screen (she then shows in a small window for a moment).
  avatarGesture: (name) => { if (talk) talk.gesture(name); },
  avatarMoment: (name) => { if (talk && typeof talk.moment === "function") talk.moment(name); },
  // true once the knowledge and the conversation part have arrived; whenLoaded() resolves at that moment
  loaded: () => loaded,
  whenLoaded: () => restReady,
  announce,
  toast,
  sheet,
  setLang,
  setSound,
  setCountry,
  confirmClear,
  clearedCount: () => clears,
  quietly,
  hasServer: () => serverOn,
  sendFeedback,
  formatDate: (iso) => formatDate(iso, lang)
};

/* ───────────── what is fetched after the first screen ───────────── */

let loaded = false;
let restDone = () => {};
const restReady = new Promise((resolve) => { restDone = resolve; });

// Resolves after the next picture of the page (or shortly, where a hidden page gets no pictures).
function painted() {
  return new Promise((resolve) => {
    let done = false;
    const go = () => { if (!done) { done = true; resolve(); } };
    if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(() => window.setTimeout(go, 0));
    window.setTimeout(go, 300);
  });
}
// Resolves when the page has a quiet moment.
function idle(limit) {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => resolve(), { timeout: limit || 800 });
    else window.setTimeout(resolve, 50);
  });
}
// Asks the browser to fetch program files side by side, before the part that needs them asks one after another.
function fetchAhead(files) {
  for (const file of files) {
    try {
      const link = document.createElement("link");
      link.rel = "modulepreload";
      link.href = new URL(file, import.meta.url).href;
      document.head.appendChild(link);
    } catch (e) { /* the file is then fetched when it is needed */ }
  }
}

// The styles of the other screens are not needed for the conversation screen: they are put in force after it is drawn.
let stylesReady = null;
function viewStyles() {
  if (stylesReady) return stylesReady;
  stylesReady = new Promise((resolve) => {
    const timer = window.setTimeout(resolve, 5000);
    const done = () => { window.clearTimeout(timer); resolve(); };
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "assets/css/views.css";
    link.addEventListener("load", done, { once: true });
    link.addEventListener("error", done, { once: true });
    document.head.appendChild(link);
  });
  return stylesReady;
}

const VIEW_FILES = ["learn", "topic", "videos", "myths", "journey", "visit", "sources", "about"];
const viewModules = new Map();
function viewModule(name) {
  if (!viewModules.has(name)) viewModules.set(name, import("./views/" + name + ".js").catch((error) => { viewModules.delete(name); throw error; }));
  return viewModules.get(name);
}
// While the page is idle the other screens are fetched one by one, so that opening one does not wait for the network.
async function fetchViews() {
  try {
    await idle(1500);
    await loadViewStrings();
    await idle(1500);
    await loadVideos();
    for (const name of VIEW_FILES) {
      await idle(1500);
      await viewModule(name).catch(() => null);
    }
  } catch (e) { /* a screen is then fetched when it is opened */ }
}

// The knowledge, the search and the conversation part. Fetched side by side; the search index is then built while
// the page is idle, and the conversation takes over from its stand-in.
// A breath between two short turns of background work: taps, keys and the next picture of the page go first.
const breathPort = typeof MessageChannel === "function" ? new MessageChannel() : null;
const breathQueue = [];
if (breathPort) breathPort.port1.onmessage = () => { const fn = breathQueue.shift(); if (fn) { try { fn(); } catch (e) { /* that turn is lost, the next still runs */ } } };
function breath(fn) {
  if (!breathPort) { window.setTimeout(fn, 0); return; }
  breathQueue.push(fn);
  breathPort.port2.postMessage(0);
}

// The first safety check and the first search of a visit cost more than the later ones (the browser prepares their
// patterns on first use). They are run once on a harmless line while the page is idle, so that the person's first
// question does not pay for it. Nothing is shown and nothing is kept.
function warmUp(safe, find, index) {
  const lines = lang === "ar" ? ["ما فائدة المطاعيم للأطفال؟", "What do vaccines do for children?"] : ["What do vaccines do for children?", "ما فائدة المطاعيم للأطفال؟"];
  const jobs = [];
  for (const line of lines) {
    const tongue = /[\u0600-\u06FF]/.test(line) ? "ar" : "en";
    if (safe && typeof safe.assess === "function") jobs.push(() => safe.assess(line, { lang: tongue }), () => safe.assess(line + " ", { lang: tongue }));
    if (find && index && typeof find.search === "function") jobs.push(() => find.search(index, line, { lang: tongue }));
  }
  const next = () => {
    const job = jobs.shift();
    if (!job) return;
    idle(1500).then(() => { try { job(); } catch (e) { /* the first question prepares it instead */ } window.setTimeout(next, 60); });
  };
  next();
}

// The knowledge and the conversation part start their journey as soon as the line is free. They are only fetched
// here, side by side; they are run later, by loadRest(), once her figure is drawn.
function fetchRest() {
  fetchAhead(["./core/conversation.js", "./core/persona.js", "./core/text.js", "./core/safety.js", "./core/retrieval.js", "./core/grounding.js", "./core/engine-device.js",
    "./core/engine-server.js", "./core/engine-live.js", "./core/engine-artifact.js", "./server-flag.js", "../data/kb.js", "../data/health.js"]);
}

async function loadRest() {
  const [data, lib, core, safe, find] = await Promise.all([
    import("../data/kb.js").catch(() => null),
    import("../data/health.js").catch(() => null),
    import("./core/conversation.js").catch(() => null),
    import("./core/safety.js").catch(() => null),
    import("./core/retrieval.js").catch(() => null)
  ]);
  if (data && data.kb && Array.isArray(data.kb.cards)) kb = data.kb;
  if (lib && lib.health && Array.isArray(lib.health.topics)) health = lib.health;
  if (safe && safe.SAFETY_SOURCES && typeof safe.SAFETY_SOURCES === "object") safetySources = safe.SAFETY_SOURCES;

  let made = null;
  let index = null;
  if (data && data.kb && core && typeof core.createConversation === "function") {
    const about = { inFrame: env.inFrame };
    // The search index is the heavy part of the start. It is built here in short turns with a breath between them, so
    // the page keeps answering taps and the keyboard meanwhile; the conversation then receives the finished index
    // instead of building its own in one long go.
    if (find && typeof find.createIndexAsync === "function") {
      try {
        index = await find.createIndexAsync(kb, health || undefined, { slice: 40, pause: breath });
        if (index) {
          about.retrieval = {
            ...find,
            createIndex: () => index,
            createIndexSteps: () => ({ index, done: () => true, step: () => true, finish: () => index }),
            createIndexAsync: () => Promise.resolve(index)
          };
        }
      } catch (e) { index = null; /* the conversation builds its own index */ }
    }
    try {
      made = core.createConversation({ kb, health, config, env: about });
    } catch (e) { made = null; }
  }
  if (made) convo.attach(made);
  else convo.fail();
  loaded = true;
  document.documentElement.dataset.data = made ? "1" : "0";
  restDone();
  if (made) warmUp(safe, find, index);

  // The campaign server, when there is one: counts and the "did this help?" control.
  const server = convo.server;
  if (server && typeof server.probe === "function") {
    Promise.resolve().then(() => server.probe()).then((found) => {
      serverOn = !!(found && found.ok);
      if (!serverOn) return;
      count("open", readRoute().hash); // once for each start of the app
      if (talk && typeof talk.refresh === "function") talk.refresh(); // the quiet "did this help?" control may now show
    }).catch(() => {});
  }
}

/* ───────────── start ───────────── */

async function start() {
  applyLang();
  document.body.classList.toggle("is-embed", env.embed);
  document.body.classList.toggle("is-framed", env.inFrame);
  paintFrame();

  // These reach the real conversation through its stand-in, whenever it arrives.
  convo.on("notice", (note) => {
    if (!note || hush > 0 || note.code === "country") return;
    const known = t("notice." + note.code);
    const text = note.text || (known !== "notice." + note.code ? known : "");
    if (text) toast(text);
  });
  // The sign-off list arrives a moment after the start: the screen that is open is drawn again without its stamps.
  convo.on("review", (table) => {
    signedOff = table && typeof table === "object" ? table : {};
    if (!Object.keys(signedOff).length) return;
    if (page.key) remountPage();
    if (talk && typeof talk.refresh === "function") talk.refresh();
  });

  // The first tap or key press lets sound play on phones that need it.
  const firstTouch = () => {
    window.removeEventListener("pointerdown", firstTouch, true);
    window.removeEventListener("keydown", firstTouch, true);
    try { convo.unlock(); } catch (e) { /* sound stays as it is */ }
  };
  window.addEventListener("pointerdown", firstTouch, true);
  window.addEventListener("keydown", firstTouch, true);

  // The first screen: drawn now, from what is already here.
  talk = mountTalk(talkRoot, ctx);
  window.addEventListener("hashchange", () => { if (location.hash !== drawnFor) route(); });
  window.addEventListener("online", () => { env.online = true; });
  window.addEventListener("offline", () => { env.online = false; toast(t("notice.offline")); });
  const shown = route({ quiet: true });
  // Everything else comes after that first picture, and after the files of her figure, the last part of the first
  // screen, have arrived (or a few seconds have passed on a very slow line): the knowledge does not take their
  // place in the queue. It travels while her figure is put together, and is put to work once she is drawn.
  // A visit that opens on another screen does not wait for her: that screen needs the knowledge first.
  const onTalk = readRoute().name === "talk";
  const atMost = (promise, ms) => Promise.race([Promise.resolve(promise).catch(() => {}), new Promise((resolve) => window.setTimeout(resolve, ms))]);
  await painted();
  if (onTalk) await atMost(talk && talk.figureFiles, 4000);
  fetchRest();
  if (onTalk) await atMost(talk && talk.drawn, 4000);
  document.documentElement.dataset.first = "1";
  await painted();
  viewStyles();
  await loadRest().catch(() => { if (!loaded) { convo.fail(); loaded = true; restDone(); } });
  await shown.catch(() => {});
  document.documentElement.dataset.ready = "1";
  fetchViews();

  if (env.canServiceWorker) {
    const register = () => { navigator.serviceWorker.register("sw.js").catch(() => {}); };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }
}

start();
