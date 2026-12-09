// Dr Salma: rumours (#myths, also #rumours; #rumour-<id> opens one correction).
// What it does: two ways in.
//   "Play": the rumour-or-fact game. One sentence at a time, two buttons; the answer lands as an ink stamp, Dr Salma
//     nods at a fact and shakes her head at a rumour, and the correction is shown. A filter keeps the game to one
//     subject. The score stays on this device only.
//   "Browse": every correction, by subject, with a search box.
//   Every correction is shown in the campaign's order: the FACT first and large; then the rumour, marked with a
//   warning sign; why; the fact again in a few words; one step; the sources; and the "awaiting specialist review"
//   stamp while the specialists have not signed it. A rumour sentence never appears without its fact.
//   The items are the vaccine statements of the reviewed answers (kb.mythfact, the fact is the answer itself) and
//   the rumour sets of the health library (health.rumours). With no rumour set, the vaccine statements alone show.
// What it costs: nothing.

import { chipsFor, cardStamp } from "./sources.js";

const ROUND = 8;
const GROUPS = ["vaccines", "children", "pregnancy", "medicines", "gyn", "diseases"];

// The round survives a visit to another screen (for example to hear Dr Salma explain), as long as the app stays open.
let kept = null;
let keptFor = 0; // the round in memory belongs to this count of "clear the conversation"
let keptKey = ""; // and to this filter

function shuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// A fact may open with a bare verdict ("True.", «صحيح.»); the short form skips it and takes the next sentence.
const VERDICT_ONLY = /^(?:(?:this|that|it) is |it's )?(?:true|partly(?: true)?|false|correct|not true|right|wrong)[.!]?$|^(?:هذا |هذه )?(?:صحيح|صحيحة|خطأ|غير صحيح|صحيح جزئيًا|صحيح جزئيا|صحيح جزئياً)[.!]?$/i;
const fold = (text) => String(text || "").toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
function firstSentence(text) {
  let clean = String(text || "").replace(/\s+/g, " ").trim();
  let match = /^.+?[.!؟?](?=\s|$)/.exec(clean);
  if (match && match[0].length < 26 && VERDICT_ONLY.test(match[0].trim()) && clean.length > match[0].length) {
    clean = clean.slice(match[0].length).trim();
    match = /^.+?[.!؟?](?=\s|$)/.exec(clean);
  }
  return match ? match[0] : clean;
}
function idFromAddress() {
  let raw = "";
  try { raw = decodeURIComponent((location.hash || "").replace(/^#/, "")); } catch (e) { raw = ""; }
  return raw.startsWith("rumour-") ? raw.slice(7) : "";
}

// Every rumour-or-fact item, in one shape, in the page's language: { id, group, verdict, statement, fact, why, step,
// topicId, cardId, src, pending, keywords }. Items without a statement or a fact are left out.
export function rumourItems(ctx) {
  const lang = ctx.lang();
  const L = ctx.L;
  const out = [];
  const kb = ctx.kb || {};
  for (const item of (ctx.health && ctx.health.rumours) || []) {
    const statement = L(item.statement), fact = L(item.fact);
    if (!item.id || !statement || !fact) continue;
    out.push({ id: item.id, group: GROUPS.includes(item.group) ? item.group : "diseases", verdict: ["rumour", "fact", "partly"].includes(item.verdict) ? item.verdict : "rumour",
      statement, fact, why: L(item.why), step: L(item.step), topicId: item.topicId || "", cardId: item.cardId || "", src: item.src || [], pending: item.pending !== false,
      keywords: (item.keywords && item.keywords[lang]) || [] });
  }
  for (const item of kb.mythfact || []) {
    const card = (kb.cards || []).find((entry) => entry.id === item.cardId) || null;
    const statement = L(item.statement);
    const fact = card ? card[lang] || card.en || "" : "";
    if (!item.id || !statement || !fact || (item.verdict !== "fact" && item.verdict !== "rumour")) continue;
    out.push({ id: item.id, group: "vaccines", verdict: item.verdict, statement, fact, why: "", step: "", topicId: "", cardId: item.cardId || "",
      src: (card && card.sources) || item.sources || [], pending: false, legacy: true, keywords: (item.keywords && item.keywords[lang]) || [] });
  }
  return out;
}

function groupLabel(ctx, id) {
  const key = "learn.g." + id;
  const short = ctx.t(key);
  if (short !== key) return short;
  const group = ((ctx.health && ctx.health.groups) || []).find((g) => g.id === id);
  return group ? ctx.L(group.title) : id;
}

// The name of the first source of a correction (for the text and the picture that are shared).
function sourceName(ctx, ids) {
  for (const id of ids || []) {
    const raw = (ctx.kb && ctx.kb.sources && ctx.kb.sources[id]) || (ctx.health && ctx.health.sources && ctx.health.sources[id]);
    if (raw) return ctx.L(raw.authority) || raw.publisher || raw.site || raw.title || "";
  }
  return "";
}
export function shareRumour(ctx, item) {
  if (typeof ctx.share !== "function" || !item || !item.fact) return;
  ctx.share({ kind: "rumour", id: item.id, title: ctx.t("myths.shareTitle"), rumour: { verdict: item.verdict, statement: item.statement, fact: item.fact }, source: sourceName(ctx, item.src) });
}
function isPending(ctx, item) {
  if (item.legacy) return typeof ctx.awaitingReview === "function" && item.cardId ? ctx.awaitingReview("vaccines", item.cardId) : false;
  if (!item.pending) return false;
  if (typeof ctx.isSignedOff === "function" && ctx.isSignedOff(item.id)) return false;
  return !(ctx.config.review && ctx.config.review.health === "reviewed" && item.pending === false);
}

// One correction, in the campaign's order. opts.compact gives the short form used in lists (fact, then the rumour).
export function correctionBlock(ctx, item, opts = {}) {
  const { el, t } = ctx;
  const verdict = item.verdict;
  const again = verdict !== "fact" && item.why ? firstSentence(item.fact) : "";
  const pending = isPending(ctx, item);
  const fact = opts.compact ? firstSentence(item.fact) : item.fact;
  return el("div", { class: "rcard" + (opts.compact ? " rcard--compact" : ""), dataset: { verdict, id: item.id } },
    el("p", { class: "rcard__label" }, ctx.icon("check"), el("span", { text: t("myths.fact") })),
    el("p", { class: "rcard__fact", text: fact }),
    el("div", { class: "rcard__said", dataset: { verdict } },
      el("p", { class: "rcard__saidLabel" }, ctx.icon(verdict === "fact" ? "check" : "alert"), el("span", { text: t("myths.said." + verdict) })),
      el("p", { class: "rcard__statement", text: item.statement })),
    !opts.compact && item.why ? el("h3", { class: "rcard__whyH", text: t("myths.why." + verdict) }) : null,
    !opts.compact && item.why ? el("p", { class: "rcard__why", text: item.why }) : null,
    !opts.compact && again && again !== item.fact.trim() ? el("p", { class: "rcard__again" }, el("b", { text: t("myths.again") }), " ", again) : null,
    !opts.compact && item.step ? el("p", { class: "answer__step" }, el("b", { text: t("myths.step1") }), " ", item.step) : null,
    !opts.compact ? chipsFor(ctx, item.src) : null,
    !opts.compact && item.legacy ? cardStamp(ctx, item.cardId) : null,
    !opts.compact && !item.legacy && pending ? el("span", { class: "pill pill--pending", dataset: { review: "pending" }, text: t("myths.pending") }) : null,
    opts.compact && pending ? el("span", { class: "pill pill--pending", dataset: { review: "pending" }, text: t("myths.pendingShort") }) : null);
}

// The corrections that belong to a topic, for the topic page. Returns a section, or null when there is none.
export function topicRumours(ctx, topicId) {
  const list = rumourItems(ctx).filter((item) => item.topicId === topicId).slice(0, 4);
  if (!list.length) return null;
  const { el, t } = ctx;
  return el("section", { class: "trumours", "aria-labelledby": "trumours-h" },
    el("h2", { id: "trumours-h", text: t("myths.onTopic") }),
    el("ul", { class: "rlist" }, list.map((item) => el("li", { class: "rlist__item" },
      correctionBlock(ctx, item, { compact: true }),
      el("div", { class: "row rlist__acts" },
        el("a", { class: "linkbtn", href: "#rumour-" + item.id, dataset: { act: "open-rumour" } }, t("myths.read")),
        typeof ctx.share === "function" ? el("button", { class: "linkbtn", type: "button", dataset: { act: "share-rumour" }, onClick: () => shareRumour(ctx, item) }, ctx.icon("share"), t("myths.share")) : null)))));
}

const PREVIEW = 3;

export function mount(root, ctx) {
  const { el, t, store } = ctx;
  let all = rumourItems(ctx);
  const openId = idFromAddress();
  let mode = store.get("rumoursMode", "play") === "browse" ? "browse" : "play";
  let group = store.get("rumoursGroup", "all");
  let query = "";

  const groupsPresent = () => GROUPS.filter((id) => all.some((item) => item.group === id));
  if (group !== "all" && !groupsPresent().includes(group)) group = "all";
  const playable = () => all.filter((item) => (item.verdict === "fact" || item.verdict === "rumour") && (group === "all" || item.group === group));

  function newRound() {
    const pool = playable();
    const seen = store.get("mythsSeen", []);
    const fresh = shuffle(pool.filter((item) => !seen.includes(item.id)));
    const again = shuffle(pool.filter((item) => seen.includes(item.id)));
    const order = fresh.concat(again).slice(0, Math.min(ROUND, pool.length)).map((item) => item.id);
    kept = { order: shuffle(order), at: 0, right: 0, given: null, done: false };
    keptKey = group;
  }
  const cleared = typeof ctx.clearedCount === "function" ? ctx.clearedCount() : 0;
  if (cleared !== keptFor) { kept = null; keptFor = cleared; } // the person cleared everything: the round starts afresh
  const roundOk = () => kept && keptKey === group && kept.order.every((id) => playable().some((item) => item.id === id));
  if (!roundOk()) newRound();

  function record(item, right) {
    const tally = store.get("myths", { right: 0, total: 0, best: 0, rounds: 0 });
    tally.right += right ? 1 : 0;
    tally.total += 1;
    store.set("myths", tally);
    const seen = store.get("mythsSeen", []);
    if (!seen.includes(item.id)) seen.push(item.id);
    store.set("mythsSeen", seen.length >= all.length ? [] : seen);
  }
  function finish() {
    const tally = store.get("myths", { right: 0, total: 0, best: 0, rounds: 0 });
    tally.rounds = (tally.rounds || 0) + 1;
    tally.best = Math.max(tally.best || 0, kept.right);
    store.set("myths", tally);
  }

  function answer(item, say) {
    if (kept.given) return;
    const right = say === item.verdict;
    kept.given = say;
    if (right) kept.right += 1;
    record(item, right);
    ctx.announce((right ? t("myths.right") : t("myths.wrong")) + " " + t("myths.is." + item.verdict) + " " + firstSentence(item.fact));
    render();
    const result = root.querySelector(".mresult");
    if (result) {
      result.focus({ preventScroll: true });
      // the result comes up to the top of the screen, so the fact can be read at once
      const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      try { result.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); } catch (e) { result.scrollIntoView(); }
    }
    // Her small figure nods or shakes her head in the corner, but never over the correction while it is being read
    // (the result card shows her face with the same look).
    if (!coversFact()) { try { ctx.avatarGesture(item.verdict === "fact" ? "nod" : "shake"); } catch (e) { /* the page shows the stamp anyway */ } }
  }
  // The corner where her small figure appears (see .peek in app.css), against the correction on the screen.
  function coversFact() {
    const fact = root.querySelector(".mresult .rcard");
    if (!fact) return false;
    const box = fact.getBoundingClientRect();
    const wide = window.innerWidth >= 900;
    const w = wide ? 180 : 140, h = wide ? 200 : 160;
    const bar = wide ? 0 : 62;
    const rtl = document.documentElement.dir === "rtl";
    const zone = { left: rtl ? 0 : window.innerWidth - w, right: rtl ? w : window.innerWidth, top: window.innerHeight - bar - h, bottom: window.innerHeight - bar };
    // the page scrolls smoothly to the result: the fact's place once it has arrived
    const result = root.querySelector(".mresult");
    const shift = result ? result.getBoundingClientRect().top - (wide ? 62 : 54) : 0;
    const top = box.top - shift, bottom = box.bottom - shift;
    return box.right > zone.left && box.left < zone.right && bottom > zone.top && top < zone.bottom;
  }

  function next() {
    kept.given = null;
    kept.at += 1;
    if (kept.at >= kept.order.length) {
      kept.done = true;
      finish();
      // The round is finished: Dr Salma celebrates it (in her small window, since this is not her own screen).
      try { if (typeof ctx.avatarMoment === "function") ctx.avatarMoment("celebrate"); } catch (e) { /* the score shows anyway */ }
    }
    render();
    const focus = root.querySelector(".mcard__statement, .mend__score");
    if (focus) focus.focus({ preventScroll: true });
  }

  function explainItem(item) {
    // the conversation answers it as a correction (fact first); the older statements are explained from their answer
    if (item.legacy && item.cardId) ctx.ask({ cardId: item.cardId });
    else ctx.ask({ rumourId: item.id, text: item.statement });
  }

  function salma(mood) {
    return el("span", { class: "mface", dataset: { mood: mood || "" }, "aria-hidden": "true" },
      el("img", { src: "assets/img/icons/icon.svg", alt: "", width: "44", height: "44" }));
  }

  /* ───── parts ───── */

  function head() {
    return el("header", { class: "vhead" },
      el("h1", { class: "vhead__title", text: t("myths.title") }),
      el("p", { class: "vhead__lead", text: t(mode === "browse" ? "myths.leadBrowse" : "myths.lead") }));
  }
  function modeSeg() {
    return el("div", { class: "vseg rmode", role: "group", "aria-label": t("myths.modeLabel") },
      ["play", "browse"].map((id) => el("button", { type: "button", "aria-pressed": String(mode === id), dataset: { mode: id }, onClick: () => {
        if (mode === id) return;
        mode = id;
        store.set("rumoursMode", id);
        render();
        const again = root.querySelector('.rmode [data-mode="' + id + '"]');
        if (again) again.focus({ preventScroll: true });
      } }, t("myths.mode." + id))));
  }
  function groupFilter(onPick) {
    const present = groupsPresent();
    if (present.length < 2) return null;
    const count = (id) => all.filter((item) => (id === "all" || item.group === id) && (mode === "browse" || item.verdict !== "partly")).length;
    return el("div", { class: "vfilters rfilter", role: "group", "aria-label": t("myths.groupLabel") },
      ["all"].concat(present).map((id) => el("button", { class: "chip", type: "button", "aria-pressed": String(group === id), dataset: { group: id }, onClick: () => {
        if (group === id) return;
        group = id;
        store.set("rumoursGroup", id);
        onPick();
        const again = root.querySelector('.rfilter [data-group="' + id + '"]');
        if (again) again.focus({ preventScroll: true });
      } }, (id === "all" ? t("myths.all") : groupLabel(ctx, id)) + " " + count(id))));
  }

  function endScreen() {
    const tally = store.get("myths", { right: 0, total: 0, best: 0, rounds: 0 });
    const n = kept.order.length;
    return el("section", { class: "mend tabcard", dataset: { tab: t("myths.endTab") } },
      el("p", { class: "mend__score", tabindex: "-1" },
        el("span", { class: "mend__num", text: String(kept.right) }),
        el("span", { class: "mend__of", text: t("myths.outOf", { n }) })),
      el("p", { class: "mend__line", text: t(kept.right === n ? "myths.endAll" : kept.right >= n / 2 ? "myths.endGood" : "myths.endLearn") }),
      el("p", { class: "label", text: t("myths.tally", { best: tally.best || 0, n, rounds: tally.rounds || 1 }) }),
      el("div", { class: "row" },
        el("button", { class: "btn btn--primary", type: "button", dataset: { act: "again" }, onClick: () => { newRound(); render(); } }, t("myths.again")),
        el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "to-browse" }, onClick: () => { mode = "browse"; store.set("rumoursMode", "browse"); render(); } }, t("myths.toBrowse"))),
      el("p", { class: "label", text: t("myths.kept") }));
  }

  function playView() {
    const filter = groupFilter(() => { newRound(); render(); });
    if (!playable().length) {
      return [filter, el("div", { class: "card vempty" }, el("p", { text: t("myths.empty") }), el("a", { class: "btn btn--primary", href: "#learn" }, t("myths.toLearn")))];
    }
    if (kept.done) return [filter, endScreen()];
    const item = playable().find((entry) => entry.id === kept.order[kept.at]) || playable()[0];
    const n = kept.order.length;
    const given = kept.given;
    const right = given && given === item.verdict;

    const progress = el("div", { class: "mbar" },
      el("span", { class: "mbar__step", text: t("myths.step", { i: kept.at + 1, n }) }),
      el("span", { class: "mbar__dots", "aria-hidden": "true" }, kept.order.map((_, i) => el("i", { dataset: { s: i < kept.at ? "done" : i === kept.at ? "now" : "" } }))),
      el("span", { class: "pill mbar__score", text: t("myths.score", { n: kept.right }) }));

    // Before the guess the sentence is shown as a question to think about (labelled "People say"); the buttons ask
    // for a verdict. Once answered, the correction replaces it, fact first.
    const cardBox = given ? null : el("article", { class: "mcard", dataset: { id: item.id, state: "open", group: item.group } },
      el("p", { class: "mcard__label", text: t("myths.heard") }),
      el("p", { class: "mcard__statement", tabindex: "-1", text: item.statement }),
      el("div", { class: "mcard__btns" },
        el("button", { class: "btn mbtn mbtn--rumour", type: "button", dataset: { say: "rumour" }, onClick: () => answer(item, "rumour") }, t("myths.say.rumour")),
        el("button", { class: "btn mbtn mbtn--fact", type: "button", dataset: { say: "fact" }, onClick: () => answer(item, "fact") }, t("myths.say.fact"))));

    let result = null;
    if (given) {
      result = el("section", { class: "mresult", tabindex: "-1", dataset: { right: String(!!right), verdict: item.verdict, id: item.id } },
        el("div", { class: "mresult__who" }, salma(item.verdict === "fact" ? "nod" : "shake"),
          el("div", null,
            el("p", { class: "mresult__verdict", text: (right ? t("myths.right") : t("myths.wrong")) + " " + t("myths.is." + item.verdict) }),
            el("span", { class: "stamp mcard__stamp stamp--" + item.verdict, dataset: { stamp: item.verdict }, text: t("myths.stamp." + item.verdict) }))),
        correctionBlock(ctx, item),
        el("div", { class: "row mresult__btns" },
          el("button", { class: "btn btn--primary", type: "button", dataset: { act: "next" }, onClick: next }, t(kept.at + 1 >= n ? "myths.finish" : "myths.next")),
          el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "explain" }, onClick: () => explainItem(item) }, ctx.icon("talk"), t("myths.hear")),
          typeof ctx.share === "function" ? el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "share-rumour" }, onClick: () => shareRumour(ctx, item) }, ctx.icon("share"), t("myths.share")) : null));
    }
    return [filter, progress, cardBox, result];
  }

  /* ───── browse ───── */

  let listBox = null;
  function matches(item) {
    if (group !== "all" && item.group !== group) return false;
    const words = fold(query).split(/\s+/).filter((w) => w.length > 1);
    if (!words.length) return true;
    const hay = fold([item.statement, item.fact, item.why, item.keywords.join(" ")].join(" "));
    return words.every((w) => hay.includes(w));
  }
  function paintList() {
    const shown = all.filter(matches);
    // With every group and no search, each group shows its first few; one button opens the whole group.
    const short = group === "all" && !fold(query).trim() && groupsPresent().length > 1;
    const blocks = [];
    for (const id of GROUPS) {
      const inGroup = shown.filter((item) => item.group === id);
      if (!inGroup.length) continue;
      blocks.push(el("section", { class: "rgroup", dataset: { group: id } },
        el("h2", { class: "rgroup__title" }, el("span", { text: groupLabel(ctx, id) }), el("span", { class: "rgroup__n", text: t("myths.n", { n: inGroup.length }) })),
        el("ul", { class: "rlist" }, inGroup.slice(0, short ? PREVIEW : inGroup.length).map((item) => el("li", { class: "rlist__item" },
          correctionBlock(ctx, item, { compact: true }),
          el("div", { class: "row rlist__acts" },
            el("a", { class: "linkbtn", href: "#rumour-" + item.id, dataset: { act: "open-rumour" } }, t("myths.read")),
            typeof ctx.share === "function" ? el("button", { class: "linkbtn", type: "button", dataset: { act: "share-rumour" }, onClick: () => shareRumour(ctx, item) }, ctx.icon("share"), t("myths.share")) : null)))),
        short && inGroup.length > PREVIEW ? el("button", { class: "btn btn--ghost rgroup__all", type: "button", dataset: { act: "group-all", group: id }, onClick: () => {
          group = id;
          store.set("rumoursGroup", id);
          render();
          const chip = root.querySelector('.rfilter [aria-pressed="true"]');
          if (chip && chip.parentElement && chip.parentElement.scrollWidth > chip.parentElement.clientWidth) {
            const row = chip.parentElement, a = row.getBoundingClientRect(), b = chip.getBoundingClientRect();
            row.scrollLeft += (b.left + b.width / 2) - (a.left + a.width / 2);
          }
          const head = root.querySelector(".rgroup__title");
          if (head) { head.setAttribute("tabindex", "-1"); head.focus({ preventScroll: false }); }
        } }, t("myths.seeAll", { n: inGroup.length })) : null));
    }
    listBox.replaceChildren(
      el("p", { class: "label", role: "status", text: t("myths.shown", { n: shown.length }) }),
      ...(blocks.length ? blocks : [el("div", { class: "card vempty" },
        el("p", { text: t("myths.none") }),
        el("button", { class: "btn", type: "button", dataset: { act: "reset" }, onClick: () => { query = ""; group = "all"; render(); } }, t("myths.reset")),
        query ? el("button", { class: "btn btn--primary", type: "button", dataset: { act: "ask-typed" }, onClick: () => ctx.ask(query, { via: "text" }) }, ctx.icon("talk"), t("myths.askTyped")) : null)]));
  }
  function browseView() {
    const input = el("input", { class: "vsearch__input", type: "search", id: "rumours-q", autocomplete: "off", enterkeyhint: "search", placeholder: t("myths.searchPh"), value: query });
    input.addEventListener("input", () => { query = input.value; paintList(); });
    input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.isComposing) event.preventDefault(); });
    listBox = el("div", { class: "rbrowse" });
    const form = el("form", { class: "vsearch", role: "search", onSubmit: (event) => event.preventDefault() },
      el("label", { class: "vsearch__label", for: "rumours-q", text: t("myths.searchLabel") }),
      el("div", { class: "vsearch__box" }, input));
    const filter = groupFilter(() => render());
    paintList();
    return [form, filter, listBox];
  }

  /* ───── one correction (#rumour-<id>) ───── */

  function onePage(item) {
    const topic = item.topicId ? ((ctx.health && ctx.health.topics) || []).find((entry) => entry.id === item.topicId) : null;
    const more = all.filter((other) => other.id !== item.id && (item.topicId ? other.topicId === item.topicId : other.group === item.group)).slice(0, 3);
    return el("article", { class: "vpage myths rone", dataset: { id: item.id } },
      el("a", { class: "backlink", href: "#myths" }, ctx.icon("arrow"), el("span", { text: t("myths.back") })),
      el("p", { class: "label", text: groupLabel(ctx, item.group) }),
      el("section", { class: "mresult rone__card", dataset: { verdict: item.verdict } }, correctionBlock(ctx, item)),
      el("div", { class: "row rone__acts" },
        el("button", { class: "btn btn--primary", type: "button", dataset: { act: "explain" }, onClick: () => explainItem(item) }, ctx.icon("talk"), t("myths.hear")),
        typeof ctx.share === "function" ? el("button", { class: "btn", type: "button", dataset: { act: "share-rumour" }, onClick: () => shareRumour(ctx, item) }, ctx.icon("share"), t("myths.share")) : null),
      topic ? el("a", { class: "topiclink rone__topic", href: "#topic-" + topic.id, dataset: { topic: topic.id } },
        el("span", { class: "label", text: t("myths.topic") }),
        el("span", { class: "topiclink__title", text: ctx.L(topic.title) })) : null,
      more.length ? el("section", { class: "rone__more" },
        el("h2", { text: t("myths.more") }),
        el("ul", { class: "rlist" }, more.map((other) => el("li", { class: "rlist__item" },
          correctionBlock(ctx, other, { compact: true }),
          el("a", { class: "linkbtn", href: "#rumour-" + other.id }, t("myths.read")))))) : null);
  }

  function render() {
    all = rumourItems(ctx);
    if (openId) {
      const item = all.find((entry) => entry.id === openId);
      root.replaceChildren(item ? onePage(item) : el("section", { class: "vpage vempty-page" },
        el("h1", { class: "vhead__title", text: t("myths.missing") }),
        el("p", { text: t("myths.missingBody") }),
        el("a", { class: "btn btn--primary", href: "#myths" }, t("myths.back"))));
      return;
    }
    if (!all.length) {
      root.replaceChildren(el("section", { class: "vpage myths" }, head(), el("p", { text: t("myths.empty") }),
        el("a", { class: "btn btn--primary", href: "#learn" }, t("myths.toLearn"))));
      return;
    }
    if (mode === "play" && !roundOk()) newRound();
    root.replaceChildren(el("section", { class: "vpage myths", dataset: { mode } }, head(), modeSeg(), ...(mode === "browse" ? browseView() : playView())));
  }

  render();
  return { onLang() { render(); } };
}
