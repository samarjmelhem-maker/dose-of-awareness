// Dr Salma: small parts shared by several screens.
// What it does: the two parts of the Journey tab ("The journey" and "My visit") as a pair of links at the top of both
//   screens, so that #journey and #visit each keep their own address and both light the Journey tab.
// What it costs: nothing.

export function journeyTabs(ctx, current) {
  const { el, t } = ctx;
  return el("nav", { class: "jtabs", "aria-label": t("journey.partsLabel") },
    ["journey", "visit"].map((id) => el("a", { class: "jtabs__item", href: "#" + id, dataset: { part: id }, "aria-current": current === id ? "page" : null },
      ctx.icon ? ctx.icon(id === "visit" ? "visit" : "journey") : null, el("span", { text: t("journey.part." + id) }))));
}
