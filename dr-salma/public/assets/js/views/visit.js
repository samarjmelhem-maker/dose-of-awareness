// Dr Salma: the next-visit page (#visit).
// What it does: gathers the questions asked in the conversation and the next steps Dr Salma gave, and adds the
// checklist of what to bring, what to ask and what to do after the vaccine (taken from the knowledge inside the app).
// The page can be copied; sharing and printing appear only where this browser allows them.
// Everything stays on this device. The ticks are remembered here so the list can be prepared over several days.
// What it costs: nothing.

import { chipsFor } from "./sources.js";
import { journeyTabs } from "./parts.js";

export function mount(root, ctx) {
  const { el, t, L, kb, store } = ctx;
  let off = null;
  let copyHelp = null;

  const env = ctx.env || {};
  let framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  const canShare = env.canShare !== undefined ? !!env.canShare : (!framed && typeof navigator.share === "function");
  const canPrint = env.canPrint !== undefined ? !!env.canPrint : (!framed && typeof window.print === "function");

  const notes = () => {
    const visit = (ctx.convo && ctx.convo.state && ctx.convo.state.visit) || {};
    return { questions: (visit.questions || []).filter(Boolean), steps: (visit.steps || []).filter(Boolean) };
  };
  const groups = () => ((kb.visit && kb.visit.groups) || []).filter((g) => (g.items || []).length);
  const ticks = () => new Set(store.get("visitChecks", []));

  function summary() {
    const lang = ctx.lang();
    const { questions, steps } = notes();
    const done = ticks();
    // The name of her own app (config.js, appName) goes with the text she shares, when she is used as her own app.
    const app = (ctx.config && ctx.config.appName && ctx.env && ctx.env.alone) ? L(ctx.config.appName) : "";
    const lines = [app ? t("visit.copyTitle", { app }) : t("visit.copyTitleShort"), ""];
    if (questions.length) { lines.push(t("visit.questions") + ":"); for (const q of questions) lines.push("- " + q); lines.push(""); }
    if (steps.length) { lines.push(t("visit.steps") + ":"); for (const s of steps) lines.push("- " + s); lines.push(""); }
    for (const group of groups()) {
      lines.push(L(group.title) + ":");
      for (const item of group.items) lines.push((done.has(item.id) ? "✓ " : "- ") + (item[lang] || item.en || ""));
      lines.push("");
    }
    lines.push(t("visit.copyFoot"));
    return lines.join("\n");
  }

  function showCopyHelp(text) {
    if (!copyHelp) return;
    const area = el("textarea", { class: "visit__copyarea", readonly: true, rows: "8", "aria-label": t("visit.copyManualLabel") });
    area.value = text;
    copyHelp.replaceChildren(el("p", { class: "label", text: t("visit.copyManual") }), area);
    copyHelp.hidden = false;
    try { area.focus(); area.select(); } catch (e) { /* the text is on the page either way */ }
  }

  function copy() {
    const text = summary();
    const said = (key) => { if (typeof ctx.toast === "function") ctx.toast(t(key)); ctx.announce(t(key)); };
    let attempt = null;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") attempt = navigator.clipboard.writeText(text);
    } catch (e) { attempt = null; }
    if (!attempt || typeof attempt.then !== "function") { showCopyHelp(text); return; }
    attempt.then(() => { if (copyHelp) copyHelp.hidden = true; said("visit.copied"); }).catch(() => showCopyHelp(text));
  }

  function share() {
    try {
      const sent = navigator.share({ title: t("visit.title"), text: summary() });
      if (sent && typeof sent.catch === "function") sent.catch(() => {});
    } catch (e) { /* the person closed the share panel, or sharing is not allowed here */ }
  }

  function listCard(tabKey, items, emptyKey, colour) {
    const card = el("section", { class: "tabcard vnotes", dataset: { tab: t(tabKey), list: tabKey.split(".")[1] } },
      items.length
        ? el("ul", { class: "vnotes__list" }, items.map((line) => el("li", { dir: "auto", text: line })))
        : el("p", { class: "vnotes__empty", text: t(emptyKey) }));
    card.style.setProperty("--tab", colour);
    return card;
  }

  function checklist() {
    const lang = ctx.lang();
    const done = ticks();
    const list = groups();
    if (!list.length) return null;
    const isDraft = lang === "ar" && kb.visit && kb.visit.arDraft;
    return el("section", { class: "vcheck", "aria-labelledby": "vcheck-h" },
      el("h2", { id: "vcheck-h", text: t("visit.checklist") }),
      isDraft ? el("span", { class: "pill pill--pending", text: t("journey.draft") }) : null,
      list.map((group) => {
        const sources = [];
        for (const item of group.items) for (const id of item.sources || []) if (!sources.includes(id)) sources.push(id);
        return el("div", { class: "vcheck__group", dataset: { group: group.id } },
          el("h3", { text: L(group.title) }),
          el("ul", { class: "vcheck__list" }, group.items.map((item) => {
            const box = el("input", { type: "checkbox", id: "vc-" + item.id, checked: done.has(item.id) });
            box.checked = done.has(item.id);
            box.addEventListener("change", () => {
              const now = ticks();
              if (box.checked) now.add(item.id); else now.delete(item.id);
              store.set("visitChecks", Array.from(now));
              paintReset();
              // The last box was ticked: everything is ready for the visit, and Dr Salma celebrates it once.
              const every = list.reduce((sum, g) => sum + g.items.length, 0);
              if (box.checked && every > 0 && now.size >= every && list.every((g) => g.items.every((it) => now.has(it.id)))) {
                try { if (typeof ctx.avatarMoment === "function") ctx.avatarMoment("celebrate"); } catch (e) { /* the list is complete anyway */ }
                ctx.announce(t("visit.allReady"));
              }
            });
            return el("li", null, el("label", { class: "vcheck__item", for: "vc-" + item.id }, box, el("span", { text: item[lang] || item.en || "" })));
          })),
          chipsFor(ctx, sources));
      }),
      el("button", { class: "linkbtn linkbtn--quiet vcheck__reset", type: "button", dataset: { act: "reset-ticks" }, hidden: !done.size, onClick: () => { store.remove("visitChecks"); render(); } }, t("visit.resetTicks")));
  }

  function paintReset() {
    const button = root.querySelector(".vcheck__reset");
    if (button) button.hidden = !ticks().size;
  }

  function render() {
    const { questions, steps } = notes();
    const empty = !questions.length && !steps.length;
    copyHelp = el("div", { class: "visit__copyhelp", hidden: true });
    root.replaceChildren(el("section", { class: "vpage visit" },
      journeyTabs(ctx, "visit"),
      el("header", { class: "vhead" },
        el("h1", { class: "vhead__title", text: t("visit.title") }),
        el("p", { class: "vhead__lead", text: t("visit.lead") })),
      empty ? el("div", { class: "card visit__start" },
        el("p", { text: t("visit.empty") }),
        el("a", { class: "btn btn--primary", href: "#talk" }, ctx.icon ? ctx.icon("talk") : null, t("visit.toTalk"))) : null,
      empty ? null : listCard("visit.questions", questions, "visit.noQuestions", "var(--teal-deep)"),
      empty ? null : listCard("visit.steps", steps, "visit.noSteps", "var(--green)"),
      checklist(),
      el("div", { class: "visit__actions" },
        el("button", { class: "btn btn--primary", type: "button", dataset: { act: "copy" }, onClick: copy }, t("visit.copy")),
        canShare ? el("button", { class: "btn", type: "button", dataset: { act: "share" }, onClick: share }, t("visit.share")) : null,
        canPrint ? el("button", { class: "btn", type: "button", dataset: { act: "print" }, onClick: () => { try { window.print(); } catch (e) { /* printing is not allowed here */ } } }, t("visit.print")) : null),
      copyHelp,
      el("p", { class: "note visit__privacy" }, t("visit.privacy"), " ",
        typeof ctx.confirmClear === "function" && !empty ? el("button", { class: "linkbtn", type: "button", dataset: { act: "clear" }, onClick: () => ctx.confirmClear() }, t("visit.clear")) : null)));
  }

  render();
  let seen = JSON.stringify(notes());
  try {
    off = ctx.convo.on("state", () => {
      const now = JSON.stringify(notes());
      if (now === seen) return;
      const wiped = now === JSON.stringify({ questions: [], steps: [] });
      seen = now;
      if (wiped) store.remove("visitChecks");
      render();
    });
  } catch (e) { off = null; }
  return {
    onLang() { render(); },
    unmount() { if (typeof off === "function") off(); }
  };
}
