// Dr Salma: the journey (#journey).
// What it does: two timelines drawn like the monitoring chart of a health record. One shows Jordan's childhood
// vaccination visits from birth to school; tapping an age marks its visit on the chart and opens it. The other shows
// the stages of a woman's life with the reviewed answers that belong to each. Every text is taken word for word from
// the knowledge inside the app, with its sources; the dated-schedule caution and the "first translation" label are
// always shown. No age and no date of birth is kept.
// What it costs: nothing.

import { chipsFor, cardStamp } from "./sources.js";
import { journeyTabs } from "./parts.js";

// The child-care topics of the library that belong with each visit of the vaccine journey (newborn care at birth,
// starting solids at the 6 to 9 month visits, and so on). A topic shows only when the library holds it.
const CARE_AT = {
  birth: ["child-newborn-care", "child-safe-sleep"],
  m2: ["child-safe-sleep", "child-growth-development"],
  m3: ["child-growth-development", "child-cough-cold"],
  m4: ["child-growth-development", "child-safe-sleep"],
  m6: ["child-starting-solids", "child-teeth"],
  m9: ["child-starting-solids", "child-nutrition-anaemia", "child-home-safety"],
  m12: ["child-nutrition-anaemia", "child-teeth", "child-home-safety"],
  m18: ["child-growth-development", "child-teeth", "child-home-safety"],
  school: ["child-teeth", "child-medicines-safety", "child-nutrition-anaemia"]
};

const SVG_NS = "http://www.w3.org/2000/svg";

function svg(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key of Object.keys(attrs || {})) node.setAttribute(key, String(attrs[key]));
  return node;
}

// The small chart above the ages: grid paper, a rising curve and one dot for each visit.
function chart(ids, chosen) {
  const w = 320, h = 70, pad = 22;
  const root = svg("svg", { viewBox: "0 0 " + w + " " + h, class: "jchart__svg", "aria-hidden": "true", focusable: "false", preserveAspectRatio: "none" });
  for (let x = pad; x <= w - pad + 0.5; x += (w - 2 * pad) / 14) root.appendChild(svg("line", { x1: x.toFixed(1), y1: 4, x2: x.toFixed(1), y2: h - 6, class: "jchart__grid" }));
  for (let y = 10; y < h - 6; y += 12) root.appendChild(svg("line", { x1: 6, y1: y, x2: w - 6, y2: y, class: "jchart__grid" }));
  const n = ids.length;
  const at = (i) => {
    const f = n > 1 ? i / (n - 1) : 0;
    return [pad + f * (w - 2 * pad), h - 14 - Math.pow(f, 0.62) * (h - 30)];
  };
  let d = "";
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i);
    if (i === 0) d += "M" + x.toFixed(1) + " " + y.toFixed(1);
    else {
      const [px, py] = at(i - 1);
      const mx = (px + x) / 2;
      d += " C" + mx.toFixed(1) + " " + py.toFixed(1) + " " + mx.toFixed(1) + " " + y.toFixed(1) + " " + x.toFixed(1) + " " + y.toFixed(1);
    }
  }
  root.appendChild(svg("path", { d, class: "jchart__band" }));
  root.appendChild(svg("path", { d, class: "jchart__curve" }));
  ids.forEach((id, i) => {
    const [x, y] = at(i);
    const dot = svg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: id === chosen ? 6.5 : 4, class: "jchart__dot" });
    dot.dataset.id = id;
    if (id === chosen) dot.dataset.on = "true";
    root.appendChild(dot);
  });
  return root;
}

export function mount(root, ctx) {
  const { el, t, L, kb, store } = ctx;
  const schedule = kb.schedule || {};
  const visits = schedule.visits || [];
  const stages = schedule.lifeStages || [];
  const vaccines = schedule.vaccines || [];
  let track = store.get("journeyTrack", "child") === "life" ? "life" : "child";
  let chosen = "";           // the visit or stage that is open; kept in memory only
  const openQa = new Set();
  const openVac = new Set();
  let off = null;

  const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const draft = (flag) => (flag && ctx.lang() === "ar" ? el("span", { class: "pill pill--pending draft", text: t("journey.draft") }) : null);
  const cardById = (id) => (kb.cards || []).find((card) => card.id === id) || null;

  function ageLabel(visit) {
    const key = "journey.age." + visit.id;
    const short = t(key);
    return short === key ? L(visit.age) : short;
  }

  function choose(id, from) {
    chosen = chosen === id && from === "stop" ? "" : id;
    render();
    if (!chosen) {
      const button = root.querySelector('.stop[data-id="' + id + '"] .stop__btn');
      if (button) button.focus({ preventScroll: true });
      return;
    }
    const stop = root.querySelector('.stop[data-id="' + chosen + '"]');
    if (!stop) return;
    const button = stop.querySelector(".stop__btn");
    if (from === "ruler") {
      try { stop.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" }); } catch (e) { stop.scrollIntoView(); }
      const visit = visits.find((v) => v.id === chosen);
      if (visit) ctx.announce(t("journey.marked", { age: L(visit.age) }));
    }
    if (button) button.focus({ preventScroll: true });
  }

  function qa(card) {
    const lang = ctx.lang();
    const isOpen = openQa.has(card.id);
    const pid = "qa-" + card.id;
    return el("div", { class: "qa", dataset: { card: card.id, open: String(isOpen) } },
      el("button", { class: "qa__q", type: "button", id: pid + "-b", "aria-expanded": String(isOpen), "aria-controls": pid, onClick: () => {
        if (isOpen) openQa.delete(card.id); else openQa.add(card.id);
        render();
        const again = root.querySelector("#" + pid + "-b");
        if (again) again.focus({ preventScroll: true });
      } }, el("span", { text: (card.chip && card.chip[lang]) || card.title }), el("span", { class: "fold__mark", "aria-hidden": "true" })),
      el("div", { class: "qa__a", id: pid, role: "region", "aria-labelledby": pid + "-b", hidden: !isOpen },
        el("p", { text: card[lang] || card.en || "" }),
        cardStamp(ctx, card.id),
        chipsFor(ctx, card.sources),
        el("button", { class: "linkbtn", type: "button", dataset: { act: "ask-card" }, onClick: () => ctx.ask({ cardId: card.id }) }, ctx.icon ? ctx.icon("talk") : null, t("journey.askThis"))));
  }

  function stopItem({ id, label, body, isOpen }) {
    const pid = "stop-" + id;
    return el("li", { class: "stop", dataset: { id, on: String(isOpen) } },
      el("span", { class: "stop__dot", "aria-hidden": "true" }),
      el("div", { class: "stop__card" },
        el("h3", { class: "stop__head" },
          el("button", { class: "stop__btn", type: "button", id: pid + "-b", "aria-expanded": String(isOpen), "aria-controls": pid, onClick: () => choose(id, "stop") },
            el("span", { class: "stop__age", text: label }),
            el("span", { class: "stop__hint", text: t(isOpen ? "journey.close" : "journey.open") }))),
        el("div", { class: "stop__panel", id: pid, role: "region", "aria-labelledby": pid + "-b", hidden: !isOpen }, isOpen ? body() : null)));
  }

  // The child-care topics for this visit (only those of the "children" shelf that exist).
  function careTopics(visit) {
    const topics = ((ctx.health && ctx.health.topics) || []).filter((topic) => topic.group === "children");
    return (CARE_AT[visit.id] || []).map((id) => topics.find((topic) => topic.id === id)).filter(Boolean);
  }

  function visitBody(visit) {
    const lang = ctx.lang();
    const text = (visit.text && visit.text[lang]) || "";
    const related = (visit.cardIds || []).map(cardById).filter(Boolean);
    const care = careTopics(visit);
    return [
      draft(visit.arDraft),
      el("p", { class: "stop__text", text }),
      chipsFor(ctx, visit.sources),
      el("button", { class: "btn btn--primary", type: "button", dataset: { act: "explain" }, onClick: () => ctx.explain({ title: L(visit.age), text, sources: visit.sources }) },
        ctx.icon ? ctx.icon("talk") : null, t("journey.explain")),
      related.length ? el("p", { class: "label", text: t("journey.related") }) : null,
      related.length ? el("div", { class: "stop__chips" }, related.map((card) => el("button", { class: "chip", type: "button", dataset: { card: card.id }, onClick: () => ctx.ask({ cardId: card.id }) }, (card.chip && card.chip[lang]) || card.title))) : null,
      care.length ? el("div", { class: "stop__care" },
        el("p", { class: "label", text: t("journey.care") }),
        care.map((topic) => el("a", { class: "topiclink topiclink--care", href: "#topic-" + topic.id, dataset: { topic: topic.id } },
          el("span", { class: "topiclink__title", text: L(topic.title) })))) : null
    ];
  }

  function stageBody(stage) {
    const cards = (stage.cardIds || []).map(cardById).filter(Boolean);
    return [
      el("p", { class: "label", text: t("journey.stageLead") }),
      el("div", { class: "qas" }, cards.map(qa))
    ];
  }

  function vaccineFold(v) {
    const lang = ctx.lang();
    const isOpen = openVac.has(v.id);
    const pid = "vac-" + v.id;
    return el("div", { class: "qa", dataset: { vaccine: v.id, open: String(isOpen) } },
      el("button", { class: "qa__q", type: "button", id: pid + "-b", "aria-expanded": String(isOpen), "aria-controls": pid, onClick: () => {
        if (isOpen) openVac.delete(v.id); else openVac.add(v.id);
        render();
        const again = root.querySelector("#" + pid + "-b");
        if (again) again.focus({ preventScroll: true });
      } }, el("span", { text: L(v.name) }), el("span", { class: "fold__mark", "aria-hidden": "true" })),
      el("div", { class: "qa__a", id: pid, role: "region", "aria-labelledby": pid + "-b", hidden: !isOpen },
        draft(v.arDraft),
        el("p", { text: (v.text && v.text[lang]) || "" }),
        chipsFor(ctx, v.sources)));
  }

  function childTrack() {
    const lang = ctx.lang();
    const caution = schedule.caution || null;
    const country = (ctx.convo && ctx.convo.state && ctx.convo.state.country) || "";
    const ids = visits.map((v) => v.id);
    const ruler = el("div", { class: "jchart" },
      el("h3", { class: "jchart__ask", id: "jruler-h", text: t("journey.pickAge") }),
      el("div", { class: "jchart__plot" }, chart(ids, chosen)),
      el("div", { class: "jruler", role: "group", "aria-labelledby": "jruler-h" },
        visits.map((visit) => el("button", { class: "jruler__age", type: "button", "aria-pressed": String(chosen === visit.id), dataset: { age: visit.id }, onClick: () => choose(visit.id, "ruler") }, ageLabel(visit)))),
      el("p", { class: "label", text: t("journey.notKept") }));
    return [
      el("h2", { class: "journey__h", text: t("journey.childTitle") }),
      country === "OTHER" ? el("p", { class: "note", dataset: { note: "other-country" }, text: t("journey.otherCountry") }) : null,
      ruler,
      caution ? el("div", { class: "note caution-dated", dataset: { note: "dated" } },
        el("p", { class: "caution-dated__title", text: t("journey.cautionTitle") }),
        draft(caution.arDraft),
        el("p", { text: caution[lang] || caution.en || "" }),
        chipsFor(ctx, caution.sources)) : null,
      el("ol", { class: "stops" }, visits.map((visit) => stopItem({ id: visit.id, label: L(visit.age), isOpen: chosen === visit.id, body: () => visitBody(visit) }))),
      vaccines.length ? el("section", { class: "vaccines" },
        el("h2", { class: "journey__h", text: t("journey.vaccinesTitle") }),
        el("div", { class: "qas" }, vaccines.map(vaccineFold))) : null
    ];
  }

  function lifeTrack() {
    return [
      el("h2", { class: "journey__h", text: t("journey.lifeTitle") }),
      el("p", { class: "journey__sub", text: t("journey.lifeLead") }),
      el("ol", { class: "stops stops--life" }, stages.map((stage) => stopItem({ id: stage.id, label: L(stage.title), isOpen: chosen === stage.id, body: () => stageBody(stage) })))
    ];
  }

  function render() {
    const tracks = [["child", t("journey.track.child")], ["life", t("journey.track.life")]];
    const seg = el("div", { class: "vseg", role: "group", "aria-label": t("journey.trackLabel") },
      tracks.map(([id, label]) => el("button", { type: "button", "aria-pressed": String(track === id), dataset: { track: id }, onClick: () => {
        if (track === id) return;
        track = id; chosen = "";
        store.set("journeyTrack", id);
        render();
        const again = root.querySelector('.vseg [data-track="' + id + '"]');
        if (again) again.focus({ preventScroll: true });
      } }, label)));
    root.replaceChildren(el("section", { class: "vpage journey", dataset: { track } },
      journeyTabs(ctx, "journey"),
      el("header", { class: "vhead" },
        el("h1", { class: "vhead__title", text: t("journey.title") }),
        el("p", { class: "vhead__lead", text: t("journey.lead") })),
      seg,
      el("div", { class: "journey__sheet" }, track === "child" ? childTrack() : lifeTrack()),
      typeof ctx.share === "function" ? el("div", { class: "row journey__share" },
        el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "share-journey" }, onClick: () => ctx.share({ kind: "journey", id: "", title: t("journey.title"), text: t("journey.shareText") }) }, ctx.icon("share"), t("journey.share"))) : null));
  }

  render();
  // The place of care may change while this screen is open; the note about another country follows it.
  let seenCountry = (ctx.convo && ctx.convo.state && ctx.convo.state.country) || "";
  try {
    off = ctx.convo.on("state", (state) => {
      const now = (state && state.country) || "";
      if (now === seenCountry) return;
      seenCountry = now;
      if (track === "child") render();
    });
  } catch (e) { off = null; }
  return {
    onLang() { render(); },
    unmount() { if (typeof off === "function") off(); }
  };
}
