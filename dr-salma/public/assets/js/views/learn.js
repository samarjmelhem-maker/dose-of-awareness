// Dr Salma: the library screen (#learn).
// What it does: a search box over every reviewed answer and every health topic, a "tip of the day" taken from the
// reviewed answers, and the library itself as index tabs: Vaccines (six modules of question buttons) and the health
// groups that have topics. A question button goes to the conversation, where Dr Salma answers. A topic opens its page.
// What it costs: nothing. Everything is read from the knowledge kept inside the app.

import { chipsFor, cardStamp } from "./sources.js";

const VACCINES = "vaccines";
const MODULES = ["winter", "pregnancy", "children", "cancer", "after", "access"];
const FIRST_SHOWN = 4;

function dayNumber() {
  let asked = "";
  try { asked = new URLSearchParams(location.search).get("date") || ""; } catch (e) { asked = ""; }
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(asked);
  const now = new Date();
  const stamp = parts ? Date.UTC(+parts[1], +parts[2] - 1, +parts[3]) : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor(stamp / 86400000);
}

// A plain word match, used until the full search is ready and whenever it cannot be loaded.
function plainSearch(kb, health, text, lang) {
  const words = text.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const score = (hay) => words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
  const out = [];
  for (const card of kb.cards || []) {
    const hay = [card.chip && card.chip[lang], card.title, ((card.keywords && card.keywords[lang]) || []).join(" ")].join(" ").toLowerCase();
    const s = score(hay);
    if (s) out.push({ type: "card", card, score: s + 0.5 });
  }
  for (const topic of (health && health.topics) || []) {
    const hay = [topic.title && topic.title[lang], ((topic.keywords && topic.keywords[lang]) || []).join(" ")].join(" ").toLowerCase();
    const s = score(hay);
    if (s) out.push({ type: "topic", topic, score: s });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}

export function mount(root, ctx) {
  const { el, t, L, kb, store } = ctx;
  let alive = true;
  let finder = null;        // { search(text, lang) } once the full search is loaded
  let finderAsked = false;
  let query = "";
  // The first shelf is "Caring for your child" when the library holds it.
  let tab = store.get("learnTab", (ctx.health && (ctx.health.topics || []).some((topic) => topic.group === "children")) ? "children" : VACCINES);
  const opened = new Set(); // modules showing every question

  function groups() {
    const health = ctx.health || { groups: [], topics: [] };
    const list = [{ id: VACCINES, label: t("learn.g.vaccines"), title: t("learn.g.vaccinesFull"), colour: "var(--teal-deep)" }];
    for (const group of health.groups || []) {
      const topics = (health.topics || []).filter((topic) => topic.group === group.id);
      if (!topics.length) continue;
      const shortKey = "learn.g." + group.id;
      const short = t(shortKey);
      const shelf = { id: group.id, label: short === shortKey ? L(group.title) : short, title: L(group.title), blurb: L(group.blurb), colour: "var(--g-" + group.id + ")", topics };
      // caring for children comes first of all, before the vaccine questions
      if (group.id === "children") list.unshift(shelf); else list.push(shelf);
    }
    return list;
  }

  function loadFinder() {
    if (finderAsked) return;
    finderAsked = true;
    import("../core/retrieval.js").then((mod) => {
      if (!alive || !mod || typeof mod.createIndex !== "function") return;
      const index = mod.createIndex(kb, ctx.health);
      finder = { search: (text, lang) => mod.search(index, text, { lang, limit: 8 }) };
      if (query) paintResults();
    }).catch(() => { finder = null; });
  }

  function find(text) {
    const lang = ctx.lang();
    if (finder) {
      try {
        const found = finder.search(text, lang) || [];
        if (found.length) return found;
      } catch (e) { /* the plain match below still answers */ }
    }
    return plainSearch(kb, ctx.health, text, lang);
  }

  /* ───── parts ───── */

  const resultsBox = el("div", { class: "learn__results", "aria-live": "polite" });
  const browseBox = el("div", { class: "learn__browse" });
  let input = null;
  let clearBtn = null;

  function questionChip(card) {
    const lang = ctx.lang();
    const label = (card.chip && card.chip[lang]) || card.title;
    return el("button", { class: "chip qchip", type: "button", dataset: { card: card.id }, onClick: () => ctx.ask({ cardId: card.id }) },
      card.urgency === "emergency" || card.urgency === "urgent" ? el("span", { class: "qchip__dot", "aria-hidden": "true" }) : null,
      el("span", { text: label }));
  }

  function topicLink(topic) {
    const pending = isPending(topic);
    return el("a", { class: "topiclink", href: "#topic-" + topic.id, dataset: { topic: topic.id } },
      el("span", { class: "topiclink__title", text: L(topic.title) }),
      el("span", { class: "topiclink__sum", text: L(topic.summary) }),
      pending ? el("span", { class: "pill pill--pending", text: t("topic.pendingShort") }) : null);
  }

  function isPending(topic) {
    if (topic.review && topic.review.status === "approved") return false;
    if (typeof ctx.isSignedOff === "function" && ctx.isSignedOff(topic.id)) return false; // signed on the campaign server
    return (ctx.config.review && ctx.config.review.health) === "pending";
  }

  function paintResults() {
    const text = query.trim();
    if (text.length < 2) {
      resultsBox.replaceChildren();
      resultsBox.hidden = true;
      browseBox.hidden = false;
      return;
    }
    const lang = ctx.lang();
    const found = find(text);
    const rows = [];
    for (const hit of found) {
      if (hit.type === "topic" && hit.topic) {
        const group = ((ctx.health && ctx.health.groups) || []).find((g) => g.id === hit.topic.group);
        rows.push(el("li", null, el("a", { class: "hit", href: "#topic-" + hit.topic.id, dataset: { topic: hit.topic.id } },
          el("span", { class: "hit__kind", style: null, dataset: { g: hit.topic.group }, text: group ? L(group.title) : t("learn.kind.topic") }),
          el("span", { class: "hit__text", text: L(hit.topic.title) }),
          el("span", { class: "hit__go", text: t("learn.openTopic") }))));
      } else if (hit.card) {
        const card = hit.card;
        rows.push(el("li", null, el("button", { class: "hit", type: "button", dataset: { card: card.id }, onClick: () => ctx.ask({ cardId: card.id }) },
          el("span", { class: "hit__kind", dataset: { m: card.module || "" }, text: t("learn.m." + (card.module || "winter")) }),
          el("span", { class: "hit__text", text: (card.chip && card.chip[lang]) || card.title }),
          el("span", { class: "hit__go", text: t("learn.answer") }))));
      }
    }
    const head = el("h2", { class: "learn__resultsHead", text: rows.length ? t("learn.results", { n: rows.length }) : t("learn.none") });
    const askTyped = el("button", { class: "btn btn--primary", type: "button", dataset: { act: "ask-typed" }, onClick: () => ctx.ask(text, { via: "text" }) },
      ctx.icon ? ctx.icon("talk") : null, t("learn.askTyped"));
    resultsBox.replaceChildren(head,
      rows.length ? el("ul", { class: "hits" }, rows) : el("p", { class: "learn__noneBody", text: t("learn.noneBody") }),
      el("div", { class: "learn__askTyped" }, rows.length ? el("p", { class: "label", text: t("learn.notThese") }) : null, askTyped));
    resultsBox.hidden = false;
    browseBox.hidden = true;
  }

  function tipCard() {
    const lang = ctx.lang();
    const pool = (kb.cards || []).filter((card) => card.urgency === "routine" && card.chip && card.chip[lang] && card[lang]);
    if (!pool.length) return null;
    const card = pool[dayNumber() % pool.length];
    const tip = el("article", { class: "tabcard tip", dataset: { tab: t("learn.tip"), card: card.id } },
      el("h2", { class: "tip__q", text: card.chip[lang] }),
      el("p", { class: "tip__a", text: card[lang] }),
      cardStamp(ctx, card.id),
      chipsFor(ctx, card.sources),
      el("div", { class: "row" },
        el("button", { class: "btn btn--primary", type: "button", dataset: { act: "tip-ask" }, onClick: () => ctx.ask({ cardId: card.id }) }, ctx.icon ? ctx.icon("talk") : null, t("learn.tipAsk"))));
    tip.style.setProperty("--tab", "var(--amber-ink)");
    return tip;
  }

  function vaccinesPanel() {
    const lang = ctx.lang();
    const blocks = [];
    for (const id of MODULES) {
      const cards = (kb.cards || []).filter((card) => card.module === id);
      if (!cards.length) continue;
      const all = opened.has(id);
      const shown = all ? cards : cards.slice(0, FIRST_SHOWN);
      const label = (kb.labels && kb.labels.modules && kb.labels.modules[id] && kb.labels.modules[id][lang]) || t("learn.m." + id);
      const block = el("section", { class: "tabcard module", dataset: { tab: t("learn.m." + id), module: id } },
        el("h3", { class: "module__title", text: label }),
        el("div", { class: "module__chips" }, shown.map(questionChip)),
        cards.length > FIRST_SHOWN ? el("button", { class: "linkbtn module__more", type: "button", "aria-expanded": String(all), dataset: { act: "more" }, onClick: () => {
          if (all) opened.delete(id); else opened.add(id);
          paintPanel();
          const again = browseBox.querySelector('.module[data-module="' + id + '"] .module__more');
          if (again) again.focus({ preventScroll: true });
        } }, all ? t("learn.fewer") : t("learn.all", { n: cards.length })) : null);
      block.style.setProperty("--tab", "var(--m-" + id + ")");
      blocks.push(block);
    }
    return blocks;
  }

  let tabsBox = null;
  let panelBox = null;

  function paintPanel() {
    const list = groups();
    const current = list.find((g) => g.id === tab) || list[0];
    tab = current.id;
    for (const button of tabsBox.querySelectorAll("[role=tab]")) {
      const on = button.dataset.group === tab;
      button.setAttribute("aria-selected", String(on));
      button.tabIndex = on ? 0 : -1;
    }
    panelBox.style.setProperty("--tab", current.colour);
    panelBox.setAttribute("aria-labelledby", "ftab-" + current.id);
    panelBox.dataset.group = current.id;
    if (current.id === VACCINES) {
      panelBox.replaceChildren(
        el("h2", { class: "fpanel__title", text: current.title }),
        el("p", { class: "fpanel__blurb", text: t("learn.vaccinesBlurb") }),
        ...vaccinesPanel());
    } else {
      panelBox.replaceChildren(...[
        el("h2", { class: "fpanel__title", text: current.title }),
        current.blurb ? el("p", { class: "fpanel__blurb", text: current.blurb }) : null,
        el("div", { class: "topiclist" }, current.topics.map(topicLink))].filter(Boolean));
    }
  }

  function pickTab(id, focus) {
    tab = id;
    store.set("learnTab", id);
    paintPanel();
    if (focus) {
      const button = tabsBox.querySelector('[data-group="' + id + '"]');
      if (button) button.focus();
    }
  }

  function render() {
    const list = groups();
    tabsBox = el("div", { class: "ftabs", role: "tablist", "aria-label": t("learn.tabsLabel") },
      list.map((group) => {
        const button = el("button", { class: "ftab", type: "button", role: "tab", id: "ftab-" + group.id, "aria-controls": "fpanel", dataset: { group: group.id }, onClick: () => pickTab(group.id, false) }, group.label);
        button.style.setProperty("--tab", group.colour);
        return button;
      }));
    tabsBox.addEventListener("keydown", (event) => {
      const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
      if (!keys.includes(event.key)) return;
      const ids = groups().map((g) => g.id);
      let at = ids.indexOf(tab);
      const rtl = document.documentElement.dir === "rtl";
      if (event.key === "Home") at = 0;
      else if (event.key === "End") at = ids.length - 1;
      else at = (at + ((event.key === "ArrowRight") !== rtl ? 1 : -1) + ids.length) % ids.length;
      event.preventDefault();
      pickTab(ids[at], true);
    });
    panelBox = el("div", { class: "fpanel", role: "tabpanel", id: "fpanel", tabindex: "0" });

    input = el("input", { class: "vsearch__input", type: "search", id: "learn-q", autocomplete: "off", enterkeyhint: "search", placeholder: t("learn.searchPh"), value: query });
    clearBtn = el("button", { class: "vsearch__clear", type: "button", "aria-label": t("learn.searchClear"), hidden: !query, onClick: () => { query = ""; input.value = ""; clearBtn.hidden = true; paintResults(); input.focus(); } }, ctx.icon ? ctx.icon("close") : "×");
    input.addEventListener("input", () => {
      query = input.value;
      clearBtn.hidden = !query;
      loadFinder();
      paintResults();
    });
    // Enter is handled on the field itself: inside a restricted frame a form is not allowed to submit at all.
    input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); paintResults(); } });
    const form = el("form", { class: "vsearch", role: "search", onSubmit: (event) => { event.preventDefault(); paintResults(); } },
      el("label", { class: "vsearch__label", for: "learn-q", text: t("learn.searchLabel") }),
      el("div", { class: "vsearch__box" }, input, clearBtn));

    browseBox.replaceChildren(...[tipCard(), tabsBox, panelBox].filter(Boolean));
    root.replaceChildren(el("section", { class: "vpage learn" },
      el("header", { class: "vhead" },
        el("h1", { class: "vhead__title", text: t("learn.title") }),
        el("p", { class: "vhead__lead", text: t("learn.lead") })),
      form, resultsBox, browseBox));
    paintPanel();
    paintResults();
  }

  render();
  return {
    onLang() { render(); },
    unmount() { alive = false; }
  };
}
