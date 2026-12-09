// Dr Salma: rumour or fact? (#myths)
// What it does: a short card game. One statement at a time, two buttons. The answer lands as an ink stamp, Dr Salma
// nods at a fact and shakes her head at a rumour, and the reviewed answer is shown word for word with its sources.
// The score stays on this device only.
// What it costs: nothing.

import { chipsFor, cardStamp } from "./sources.js";

const ROUND = 8;

// The round survives a visit to another screen (for example to hear Dr Salma explain), as long as the app stays open.
let kept = null;
let keptFor = 0; // the round in memory belongs to this count of "clear the conversation"

function shuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function mount(root, ctx) {
  const { el, t, L, kb, store } = ctx;
  const all = (kb.mythfact || []).filter((item) => (item.verdict === "fact" || item.verdict === "rumour") && item.statement);
  const cardOf = (item) => (kb.cards || []).find((card) => card.id === item.cardId) || null;

  function newRound() {
    const seen = store.get("mythsSeen", []);
    const fresh = shuffle(all.filter((item) => !seen.includes(item.id)));
    const again = shuffle(all.filter((item) => seen.includes(item.id)));
    const order = fresh.concat(again).slice(0, Math.min(ROUND, all.length)).map((item) => item.id);
    kept = { order: shuffle(order), at: 0, right: 0, given: null, done: false };
  }
  const cleared = typeof ctx.clearedCount === "function" ? ctx.clearedCount() : 0;
  if (cleared !== keptFor) { kept = null; keptFor = cleared; } // the person cleared everything: the round starts afresh
  if (!kept || !kept.order.every((id) => all.some((item) => item.id === id))) newRound();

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
    try { ctx.avatarGesture(item.verdict === "fact" ? "nod" : "shake"); } catch (e) { /* the page shows the stamp anyway */ }
    ctx.announce((right ? t("myths.right") : t("myths.wrong")) + " " + t("myths.is." + item.verdict));
    render();
    const result = root.querySelector(".mresult");
    if (result) result.focus({ preventScroll: true });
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

  function salma(mood) {
    return el("span", { class: "mface", dataset: { mood: mood || "" }, "aria-hidden": "true" },
      el("img", { src: "assets/img/icons/icon.svg", alt: "", width: "44", height: "44" }));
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
        el("a", { class: "btn btn--ghost", href: "#learn" }, t("myths.toLearn"))),
      el("p", { class: "label", text: t("myths.kept") }));
  }

  function render() {
    const head = el("header", { class: "vhead" },
      el("h1", { class: "vhead__title", text: t("myths.title") }),
      el("p", { class: "vhead__lead", text: t("myths.lead") }));
    if (!all.length) {
      root.replaceChildren(el("section", { class: "vpage myths" }, head, el("p", { text: t("myths.empty") }),
        el("a", { class: "btn btn--primary", href: "#learn" }, t("myths.toLearn"))));
      return;
    }
    if (kept.done) {
      root.replaceChildren(el("section", { class: "vpage myths" }, head, endScreen()));
      return;
    }
    const lang = ctx.lang();
    const item = all.find((entry) => entry.id === kept.order[kept.at]);
    const card = cardOf(item);
    const n = kept.order.length;
    const given = kept.given;
    const right = given && given === item.verdict;
    const text = card ? card[lang] || card.en || "" : "";
    const sources = (card && card.sources) || item.sources || [];

    const progress = el("div", { class: "mbar" },
      el("span", { class: "mbar__step", text: t("myths.step", { i: kept.at + 1, n }) }),
      el("span", { class: "mbar__dots", "aria-hidden": "true" }, kept.order.map((_, i) => el("i", { dataset: { s: i < kept.at ? "done" : i === kept.at ? "now" : "" } }))),
      el("span", { class: "pill mbar__score", text: t("myths.score", { n: kept.right }) }));

    const cardBox = el("article", { class: "mcard", dataset: { id: item.id, state: given ? "answered" : "open", verdict: given ? item.verdict : "" } },
      el("p", { class: "mcard__label", text: t("myths.heard") }),
      el("p", { class: "mcard__statement", tabindex: "-1", text: L(item.statement) }),
      given ? el("span", { class: "stamp mcard__stamp stamp--" + item.verdict, dataset: { stamp: item.verdict }, text: t("myths.stamp." + item.verdict) }) : null,
      given ? null : el("div", { class: "mcard__btns" },
        el("button", { class: "btn mbtn mbtn--rumour", type: "button", dataset: { say: "rumour" }, onClick: () => answer(item, "rumour") }, t("myths.say.rumour")),
        el("button", { class: "btn mbtn mbtn--fact", type: "button", dataset: { say: "fact" }, onClick: () => answer(item, "fact") }, t("myths.say.fact"))));

    let result = null;
    if (given) {
      result = el("section", { class: "mresult", tabindex: "-1", dataset: { right: String(!!right) } },
        el("div", { class: "mresult__who" }, salma(item.verdict === "fact" ? "nod" : "shake"),
          el("div", null,
            el("p", { class: "mresult__verdict", text: (right ? t("myths.right") : t("myths.wrong")) + " " + t("myths.is." + item.verdict) }),
            el("p", { class: "label", text: t("myths.explains") }))),
        el("p", { class: "mresult__text", text }),
        cardStamp(ctx, card && card.id),
        chipsFor(ctx, sources),
        el("div", { class: "row mresult__btns" },
          el("button", { class: "btn btn--primary", type: "button", dataset: { act: "next" }, onClick: next }, t(kept.at + 1 >= n ? "myths.finish" : "myths.next")),
          text ? el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "explain" }, onClick: () => ctx.explain({ title: L(item.statement), text, sources }) },
            ctx.icon ? ctx.icon("talk") : null, t("myths.hear")) : null));
    }

    root.replaceChildren(el("section", { class: "vpage myths" }, head, progress, cardBox, result));
  }

  render();
  return { onLang() { render(); } };
}
