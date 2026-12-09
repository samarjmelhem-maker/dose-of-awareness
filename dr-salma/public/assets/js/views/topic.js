// Dr Salma: one health topic (#topic-<id>).
// What it does: shows a topic in layers. First the summary in simple words, then the caution ("when to see a doctor")
// which is always open, then the other sections as folds that open one by one. Every point carries its source chips.
// While the health library is awaiting its specialists, a stamp says so. A short "check what you understood" asks
// only where a point of this topic is listed, so it adds no new fact.
// What it costs: nothing.

import { chipsFor } from "./sources.js";
import { topicRumours } from "./myths.js";
import { relatedVideos } from "./videos.js";

const CAUTION_KEYS = ["urgent", "doctor"];
// Sections whose points are plainly not a reason to seek care; only these are used as the "no" lines of the check.
const CALM_KEYS = ["prevent", "care", "what", "spread", "vaccine", "feeding", "planning"];

function topicIdFromAddress() {
  let raw = "";
  try { raw = decodeURIComponent((location.hash || "").replace(/^#/, "")); } catch (e) { raw = ""; }
  return raw.startsWith("topic-") ? raw.slice(6) : "";
}

// Dates in the house style (Western digits, Levantine month names in Arabic), for when the frame offers no formatter.
function plainDate(iso, lang) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!parts) return iso || "";
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(new Date(Date.UTC(+parts[1], +parts[2] - 1, +parts[3], 12)));
  } catch (e) { return iso; }
}

export function mount(root, ctx) {
  const { el, t, L } = ctx;
  let alive = true;
  let approved = false;
  const open = new Set();
  let firstPaint = true;
  const answers = new Map(); // teach-back: line number -> true | false

  const id = topicIdFromAddress();
  const find = () => ((ctx.health && ctx.health.topics) || []).find((item) => item.id === id) || null;

  function pending(topic) {
    if (approved) return false;
    if (topic.review && topic.review.status === "approved") return false;
    if (typeof ctx.isSignedOff === "function" && ctx.isSignedOff(topic.id)) return false;
    return (ctx.config.review && ctx.config.review.health) === "pending";
  }

  function pointItem(p) {
    return el("li", { class: "point" },
      el("p", { class: "point__text", text: L(p) }),
      ctx.sourceChips(p.src || []));
  }

  function fold(topic, section, index) {
    const key = section.key + "-" + index;
    const isOpen = open.has(key);
    const panelId = "fold-" + index;
    const button = el("button", { class: "fold__btn", type: "button", id: panelId + "-btn", "aria-expanded": String(isOpen), "aria-controls": panelId, dataset: { key: section.key }, onClick: () => {
      if (open.has(key)) open.delete(key); else open.add(key);
      render();
      const again = root.querySelector("#" + panelId + "-btn");
      if (again) again.focus({ preventScroll: true });
    } },
      el("span", { class: "fold__title", text: L(section.title) }),
      el("span", { class: "fold__count", text: t("topic.points", { n: (section.points || []).length }) }),
      el("span", { class: "fold__mark", "aria-hidden": "true" }));
    return el("section", { class: "fold", dataset: { open: String(isOpen) } },
      el("h3", { class: "fold__head" }, button),
      el("div", { class: "fold__panel", id: panelId, role: "region", "aria-labelledby": panelId + "-btn", hidden: !isOpen },
        el("ul", { class: "points" }, (section.points || []).map(pointItem)),
        el("button", { class: "linkbtn", type: "button", dataset: { act: "ask-section" }, onClick: () => ctx.ask({ topicId: topic.id, sectionKey: section.key, text: L(topic.title) + ": " + L(section.title) }) },
          ctx.icon ? ctx.icon("talk") : null, t("topic.askSection"))));
  }

  // Two or three lines for the check, each one a point of this topic, with the true heading it sits under.
  function teachLines(topic) {
    if (Array.isArray(topic.teachback) && topic.teachback.length) {
      return topic.teachback.slice(0, 3).map((line) => ({ text: L(line), answer: !!line.answer, src: line.src || [], authored: true, why: line.why ? L(line.why) : "" }));
    }
    const caution = (topic.sections || []).find((s) => CAUTION_KEYS.includes(s.key) && (s.points || []).length);
    const calm = (topic.sections || []).find((s) => CALM_KEYS.includes(s.key) && (s.points || []).length);
    if (!caution || !calm) return [];
    const make = (section, p, answer) => ({ text: L(p), answer, src: p.src || [], heading: L(caution.title), from: L(section.title) });
    const lines = [make(caution, caution.points[0], true), make(calm, calm.points[calm.points.length - 1], false)];
    if (caution.points.length > 1) lines.push(make(caution, caution.points[caution.points.length - 1], true));
    return lines;
  }

  function teachBack(topic) {
    const lines = teachLines(topic);
    if (lines.length < 2) return null;
    const items = lines.map((line, n) => {
      const given = answers.get(n);
      const done = given !== undefined;
      const right = done && given === line.answer;
      const choose = (value) => () => {
        answers.set(n, value);
        ctx.announce(t(value === line.answer ? "topic.checkRight" : "topic.checkWrong"));
        render();
        const next = root.querySelector('.check__item[data-n="' + n + '"] .check__result');
        if (next) next.focus({ preventScroll: true });
      };
      const question = line.authored ? t("topic.checkTrue") : t("topic.checkAsk", { h: line.heading });
      let verdict = "";
      if (done) {
        if (line.authored) verdict = (right ? t("topic.checkRight") : t("topic.checkWrong")) + (line.why ? " " + line.why : "");
        else verdict = (right ? t("topic.checkRight") : t("topic.checkWrong")) + " " + t(line.answer ? "topic.checkIs" : "topic.checkIsNot", { h: line.heading, s: line.from });
      }
      return el("li", { class: "check__item", dataset: { n: String(n), done: String(done) } },
        el("blockquote", { class: "check__quote", text: line.text }),
        el("p", { class: "check__ask", text: question }),
        el("div", { class: "row check__btns" },
          el("button", { class: "chip", type: "button", "aria-pressed": String(given === true), disabled: done, dataset: { say: "yes" }, onClick: choose(true) }, t("topic.yes")),
          el("button", { class: "chip", type: "button", "aria-pressed": String(given === false), disabled: done, dataset: { say: "no" }, onClick: choose(false) }, t("topic.no"))),
        done ? el("p", { class: "check__result", tabindex: "-1", dataset: { right: String(right) }, text: verdict }) : null,
        done ? ctx.sourceChips(line.src) : null);
    });
    return el("section", { class: "check", "aria-labelledby": "check-h" },
      el("h2", { id: "check-h", text: t("topic.check") }),
      el("p", { class: "check__lead", text: t("topic.checkLead") }),
      el("ol", { class: "check__list" }, items));
  }

  // The related films arrive with their list; the box keeps its place meanwhile and stays empty when there is none.
  const filmsBox = el("div", { class: "topic__films" });
  let filmsFor = "";
  function paintFilms(topic) {
    if (!topic || filmsFor === topic.id + "|" + ctx.lang()) return;
    filmsFor = topic.id + "|" + ctx.lang();
    const cardIds = [];
    for (const s of topic.sections || []) for (const p of s.points || []) for (const id of p.cards || []) cardIds.push(id);
    relatedVideos(ctx, { topicId: topic.id, cardIds }).then((section) => { if (alive) filmsBox.replaceChildren(...(section ? [section] : [])); });
  }
  function shareTopic(topic, sources) {
    let who = "";
    for (const id of sources) { const found = typeof ctx.findSource === "function" ? ctx.findSource(id) : null; if (found && found.who) { who = found.who; break; } }
    ctx.share({ kind: "topic", id: topic.id, title: L(topic.title), text: L(topic.title) + "\n" + L(topic.summary), brief: false, source: who });
  }

  function render() {
    const topic = find();
    if (!topic) {
      root.replaceChildren(el("section", { class: "vpage vempty" },
        el("h1", { class: "vhead__title", text: t("topic.missing") }),
        el("p", { text: t("topic.missingBody") }),
        el("a", { class: "btn btn--primary", href: "#learn" }, t("topic.back"))));
      return;
    }
    const group = ((ctx.health && ctx.health.groups) || []).find((g) => g.id === topic.group);
    const sections = topic.sections || [];
    const caution = sections.filter((s) => CAUTION_KEYS.includes(s.key)).sort((a, b) => CAUTION_KEYS.indexOf(a.key) - CAUTION_KEYS.indexOf(b.key));
    const rest = sections.map((s, i) => ({ s, i })).filter(({ s }) => !CAUTION_KEYS.includes(s.key));
    if (firstPaint && rest.length) { open.add(rest[0].s.key + "-" + rest[0].i); }
    firstPaint = false;
    const isPending = pending(topic);
    const allSources = [];
    for (const s of topic.sources || []) allSources.push(typeof s === "string" ? s : s.id);
    for (const s of sections) for (const p of s.points || []) for (const sid of p.src || []) if (!allSources.includes(sid)) allSources.push(sid);
    const gathered = topic.review && topic.review.gathered ? (typeof ctx.formatDate === "function" ? ctx.formatDate(topic.review.gathered) : plainDate(topic.review.gathered, ctx.lang())) : "";

    const head = el("header", { class: "tabcard topic__head", dataset: { tab: group ? L(group.title) : t("nav.learn") } },
      isPending ? el("span", { class: "stamp stamp--pending topic__stamp", dataset: { stamp: "pending" }, text: t("topic.pending") }) : null,
      el("h1", { class: "topic__title", text: L(topic.title) }),
      el("h2", { class: "topic__simple", text: t("topic.simple") }),
      el("p", { class: "topic__summary", text: L(topic.summary) }),
      el("button", { class: "btn btn--primary topic__ask", type: "button", dataset: { act: "ask-topic" }, onClick: () => ctx.ask({ topicId: topic.id }) },
        ctx.icon ? ctx.icon("talk") : null, t("topic.ask")));

    const page = el("article", { class: "vpage topic", dataset: { topic: topic.id, group: topic.group } },
      el("a", { class: "backlink", href: "#learn" }, ctx.icon ? ctx.icon("arrow") : null, el("span", { text: t("topic.back") })),
      head,
      caution.map((section) => el("section", { class: "note note--danger caution", dataset: { key: section.key } },
        el("h2", { class: "caution__title" }, ctx.icon ? ctx.icon("alert") : null, el("span", { text: L(section.title) })),
        el("ul", { class: "points" }, (section.points || []).map(pointItem)))),
      el("p", { class: "topic__edu", text: t("topic.edu") }),
      rest.length ? el("div", { class: "folds" }, rest.map(({ s, i }) => fold(topic, s, i))) : null,
      teachBack(topic),
      el("section", { class: "topic__sources", "aria-labelledby": "topic-src-h" },
        el("h2", { id: "topic-src-h", text: t("topic.sources") }),
        chipsFor(ctx, allSources),
        el("p", { class: "label", text: [gathered ? t("topic.gathered", { d: gathered }) : "", isPending ? t("topic.pendingNote") : ""].filter(Boolean).join(" ") })),
      topicRumours(ctx, topic.id),
      filmsBox,
      el("div", { class: "row topic__foot" },
        el("button", { class: "btn btn--primary", type: "button", dataset: { act: "ask-topic-2" }, onClick: () => ctx.ask({ topicId: topic.id }) }, ctx.icon ? ctx.icon("talk") : null, t("topic.ask")),
        typeof ctx.share === "function" ? el("button", { class: "btn", type: "button", dataset: { act: "share-topic" }, onClick: () => shareTopic(topic, allSources) }, ctx.icon("share"), t("topic.share")) : null,
        el("a", { class: "btn btn--ghost", href: "#learn" }, t("topic.back"))));
    page.style.setProperty("--tab", "var(--g-" + topic.group + ")");
    head.style.setProperty("--tab", "var(--g-" + topic.group + ")");
    root.replaceChildren(page);
    paintFilms(topic);
  }

  render();

  // Where the campaign server keeps the specialists' sign-off, an approved topic loses its stamp.
  try {
    const server = ctx.convo && ctx.convo.server;
    if (typeof ctx.hasServer === "function" && ctx.hasServer() && server && typeof server.review === "function") {
      Promise.resolve().then(() => server.review()).then((table) => {
        if (!alive || !table || !table[id] || table[id].status !== "approved") return;
        approved = true;
        render();
      }).catch(() => {});
    }
  } catch (e) { /* the stamp stays */ }

  return {
    onLang() { render(); },
    unmount() { alive = false; }
  };
}
