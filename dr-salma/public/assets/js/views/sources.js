// Dr Salma: the register of sources (#sources).
// What it does: lists every reference behind the answers and the health topics, grouped by the authority that
// published it, each with its country label, its kind, its title and a link that opens outside the app.
// A search box and country buttons narrow the list. The date the references were last checked is shown.
// What it costs: nothing. A link is opened only when the person taps it.

const ORDER = ["JO", "GLOBAL", "US", "UK", "OTHER"];

// A tidy row of source chips for the other screens: one chip for each authority instead of one for each reference,
// so the same name is not repeated. When references were folded together, a small button says how many there are,
// and any chip in the row opens the full list.
// The small stamp for a vaccine answer shown outside the conversation, while the specialists have not signed it.
export function cardStamp(ctx, id) {
  if (!id || typeof ctx.awaitingReview !== "function" || !ctx.awaitingReview("vaccines", id)) return null;
  return ctx.el("span", { class: "pill pill--pending", dataset: { review: "pending" }, text: ctx.t("topic.pending") });
}

export function chipsFor(ctx, ids) {
  const all = Array.from(new Set((ids || []).filter(Boolean)));
  const seen = new Set();
  const first = [];
  for (const id of all) {
    const s = (ctx.kb && ctx.kb.sources && ctx.kb.sources[id]) || (ctx.health && ctx.health.sources && ctx.health.sources[id]) || null;
    const key = s ? (s.jurisdiction || "") + "|" + ((s.authority && (s.authority.en || s.authority.ar)) || s.publisher || s.site || id) : id;
    if (seen.has(key)) continue;
    seen.add(key);
    first.push(id);
  }
  const row = ctx.sourceChips(first);
  row.dataset.all = all.join(" ");
  if (first.length < all.length && row.querySelector(".src")) {
    row.appendChild(ctx.el("button", { class: "srcs__more", type: "button", text: ctx.t("sources.more", { n: all.length }) }));
    row.addEventListener("click", (event) => {
      if (!event.target.closest("button")) return;
      event.stopPropagation();
      ctx.openSources(all);
    }, true);
  }
  return row;
}

function fold(text) {
  return String(text || "").toLowerCase()
    .replace(/[ً-ْـ]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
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
  const { el, t, L, kb } = ctx;
  let query = "";
  let place = "ALL";
  const toggled = new Map(); // group key -> open or closed, once the person has tapped it

  const placeOf = (code) => (ORDER.includes(code) ? code : "OTHER");
  const placeLabel = (code) => t("src.j." + placeOf(code));
  function kindLabel(kind) {
    const lang = ctx.lang();
    const fromKb = kb.labels && kb.labels.kinds && kb.labels.kinds[kind] && kb.labels.kinds[kind][lang];
    if (fromKb) return fromKb;
    const key = "src.k." + kind;
    return t(key) === key ? "" : t(key);
  }

  function entries() {
    const list = [];
    const pendingHealth = (ctx.config.review && ctx.config.review.health) === "pending";
    for (const s of Object.values(kb.sources || {})) {
      list.push({ id: s.id, title: s.title || s.id, url: s.url, who: L(s.authority) || s.site || "", whoKey: (s.authority && s.authority.en) || s.site || "", place: placeOf(s.jurisdiction), kind: s.kind || "", site: s.site || "", pending: false });
    }
    const health = (ctx.health && ctx.health.sources) || {};
    for (const s of Object.values(health)) {
      if (list.some((item) => item.id === s.id)) continue;
      list.push({ id: s.id, title: s.title || s.id, url: s.url, who: s.publisher || "", whoKey: s.publisher || "", place: placeOf(s.jurisdiction), kind: s.kind || "", site: "", year: s.year || "", pending: pendingHealth });
    }
    // The maternal warning signs used by the danger check name one source of their own.
    if (typeof ctx.findSource === "function" && !list.some((item) => item.id === "H-CDC-HEARHER")) {
      const s = ctx.findSource("H-CDC-HEARHER");
      if (s && s.url) list.push({ id: s.id, title: s.title, url: s.url, who: s.who || "", whoKey: s.who || "", place: placeOf(s.jurisdiction), kind: s.kind || "", site: "", pending: true });
    }
    for (const item of list) {
      if (!/^https?:\/\//i.test(item.url || "")) item.url = "";
      if (!item.site && item.url) item.site = item.url.replace(/^https?:\/\//i, "").split("/")[0].replace(/^www\./, "");
      item.hay = fold([item.title, item.who, item.whoKey, item.id, item.site, kindLabel(item.kind), placeLabel(item.place)].join(" "));
    }
    return list;
  }

  function matches(item) {
    if (place !== "ALL" && item.place !== place) return false;
    const words = fold(query).split(/\s+/).filter(Boolean);
    return words.every((w) => item.hay.includes(w));
  }

  let listBox = null;
  let countBox = null;
  let all = [];

  function paintList() {
    const shown = all.filter(matches);
    const filtering = !!query.trim() || place !== "ALL";
    const groups = new Map();
    for (const item of shown) {
      const key = item.place + "|" + item.whoKey;
      if (!groups.has(key)) groups.set(key, { key, place: item.place, who: item.who, items: [] });
      groups.get(key).items.push(item);
    }
    const ordered = Array.from(groups.values()).sort((a, b) => ORDER.indexOf(a.place) - ORDER.indexOf(b.place) || b.items.length - a.items.length || a.who.localeCompare(b.who));
    countBox.textContent = filtering ? t("sources.shown", { n: shown.length, all: all.length }) : t("sources.count", { n: all.length });

    if (!ordered.length) {
      listBox.replaceChildren(el("div", { class: "card sources__none" },
        el("p", { text: t("sources.none") }),
        el("button", { class: "btn", type: "button", dataset: { act: "reset" }, onClick: () => { query = ""; place = "ALL"; render(); } }, t("sources.reset"))));
      return;
    }
    listBox.replaceChildren(...ordered.map((group, index) => {
      const isOpen = toggled.has(group.key) ? toggled.get(group.key) : (filtering || index < 2);
      const pid = "sg-" + index;
      const block = el("section", { class: "tabcard sgroup", dataset: { tab: placeLabel(group.place), j: group.place, open: String(isOpen) } },
        el("h2", { class: "sgroup__head" },
          el("button", { class: "sgroup__btn", type: "button", id: pid + "-b", "aria-expanded": String(isOpen), "aria-controls": pid, onClick: () => {
            toggled.set(group.key, !isOpen);
            paintList();
            const again = listBox.querySelector("#" + pid + "-b");
            if (again) again.focus({ preventScroll: true });
          } },
            el("span", { class: "sgroup__who", text: group.who, dir: "auto" }),
            el("span", { class: "sgroup__n", text: t("sources.n", { n: group.items.length }) }),
            el("span", { class: "fold__mark", "aria-hidden": "true" }))),
        el("ul", { class: "reg", id: pid, hidden: !isOpen }, isOpen ? group.items.map((item) => el("li", { class: "reg__item", dataset: { id: item.id } },
          item.url
            ? el("a", { class: "reg__title", href: item.url, target: "_blank", rel: "noopener noreferrer", dir: "auto" }, el("span", { text: item.title }), ctx.icon ? ctx.icon("external") : null)
            : el("span", { class: "reg__title", dir: "auto", text: item.title }),
          el("p", { class: "reg__meta" },
            el("span", { class: "reg__kind", text: kindLabel(item.kind) }),
            el("span", { class: "reg__id", dir: "ltr", text: item.id }),
            item.site ? el("span", { class: "reg__site", dir: "ltr", text: item.site }) : null,
            item.pending ? el("span", { class: "pill pill--pending", text: t("topic.pendingShort") }) : null))) : null));
      block.style.setProperty("--tab", group.place === "JO" ? "var(--green)" : group.place === "GLOBAL" ? "var(--blue)" : "var(--ink)");
      return block;
    }));
  }

  function render() {
    all = entries();
    const checked = ctx.config.reviewed || (kb.meta && kb.meta.evidenceChecked) || "";
    const checkedText = checked ? t("sources.checked", { d: typeof ctx.formatDate === "function" ? ctx.formatDate(checked) : plainDate(checked, ctx.lang()) }) : "";
    const input = el("input", { class: "vsearch__input", type: "search", id: "sources-q", autocomplete: "off", enterkeyhint: "search", placeholder: t("sources.searchPh"), value: query });
    input.addEventListener("input", () => { query = input.value; paintList(); });
    const counts = { ALL: all.length };
    for (const item of all) counts[item.place] = (counts[item.place] || 0) + 1;
    const places = ["ALL"].concat(ORDER.filter((code) => counts[code]));
    const filter = el("div", { class: "sfilter", role: "group", "aria-label": t("sources.placeLabel") },
      places.map((code) => el("button", { class: "chip", type: "button", "aria-pressed": String(place === code), dataset: { place: code }, onClick: () => {
        place = code;
        for (const button of filter.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.place === place));
        paintList();
      } }, (code === "ALL" ? t("sources.all") : placeLabel(code)) + " " + counts[code])));
    input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.isComposing) event.preventDefault(); });
    countBox = el("p", { class: "label sources__count", role: "status" });
    listBox = el("div", { class: "sources__list" });
    root.replaceChildren(el("section", { class: "vpage sources" },
      el("header", { class: "vhead" },
        el("h1", { class: "vhead__title", text: t("sources.title") }),
        el("p", { class: "vhead__lead", text: t("sources.lead") }),
        checkedText ? el("p", { class: "sources__checked" }, el("span", { class: "stamp stamp--fact", text: t("sources.checkedStamp") }), el("span", { text: checkedText })) : null),
      el("form", { class: "vsearch", role: "search", onSubmit: (event) => event.preventDefault() },
        el("label", { class: "vsearch__label", for: "sources-q", text: t("sources.searchLabel") }),
        el("div", { class: "vsearch__box" }, input)),
      filter, countBox, listBox,
      el("p", { class: "note", text: t("sources.note") })));
    paintList();
  }

  render();
  return { onLang() { render(); } };
}
