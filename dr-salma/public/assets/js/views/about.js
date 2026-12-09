// Dr Salma: about (#about).
// What it does: says plainly what Dr Salma is (a virtual health educator who works with artificial intelligence and
//   does not diagnose), how an answer is made, which parts have
// been reviewed and which are still waiting, what is kept on the device, what to do in an emergency, and who is behind
// the campaign. The review table and the privacy lines are read from the knowledge and the settings, so they say what
// this copy of the app really does, and they change when the settings change.
// What it costs: nothing.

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
  const { el, t, L, kb, config } = ctx;
  let off = null;

  const date = (iso) => (iso ? (typeof ctx.formatDate === "function" ? ctx.formatDate(iso) : plainDate(iso, ctx.lang())) : "");

  function reviewRows() {
    const meta = kb.meta || {};
    const counts = meta.counts || {};
    const review = config.review || {};
    const cardsReviewed = review.vaccines === "reviewed" || (review.vaccines !== "pending" && meta.status && !/draft|review/i.test(meta.status));
    const topics = ((ctx.health && ctx.health.topics) || []).length;
    const healthReviewed = review.health === "reviewed";
    const rows = [
      { part: t("about.r.cards", { n: counts.cards || (kb.cards || []).length }), state: cardsReviewed ? "reviewed" : "waiting", body: t(cardsReviewed ? "about.r.cardsDone" : "about.r.cardsBody", { d: date(meta.evidenceChecked || config.reviewed) }) },
      { part: t("about.r.schedule"), state: kb.schedule && kb.schedule.arDraft ? "draft" : "reviewed", body: t(kb.schedule && kb.schedule.arDraft ? "about.r.scheduleBody" : "about.r.scheduleDone") },
      { part: t("about.r.words"), state: "waiting", body: t("about.r.wordsBody") },
      { part: t("about.r.health"), state: !topics ? "none" : healthReviewed ? "reviewed" : "waiting", body: !topics ? t("about.r.healthNone") : t(healthReviewed ? "about.r.healthDone" : "about.r.healthBody", { n: topics }) },
      { part: t("about.r.maternal"), state: "waiting", body: t("about.r.maternalBody") },
      { part: t("about.r.ai"), state: paidAI() || framedAI() ? "live" : "off", body: t(paidAI() || framedAI() ? "about.r.aiBody" : "about.r.aiOff") }
    ];
    return rows;
  }

  // What is switched on in this copy (config.js), and where it is open.
  const paidAI = () => !!(config.ai && config.ai.mode && config.ai.mode !== "off");
  const liveOn = () => !!(config.live && (config.live.on === true || config.live.on === "review"));
  const framedAI = () => !!(ctx.env && ctx.env.inFrame && !(config.ai && config.ai.preview === false));
  const withServer = () => typeof ctx.hasServer === "function" && !!ctx.hasServer();

  // The privacy lines say only what really happens with the settings as they are.
  function privacyLines() {
    const lines = ["about.p1", "about.p2", "about.p3"];
    lines.push(!paidAI() && !liveOn() ? "about.pLocal" : "about.pSome");
    if (framedAI()) lines.push("about.pFrame");
    lines.push("about.pMic");
    if (liveOn()) lines.push("about.p4");
    if (paidAI()) lines.push("about.p6");
    if (withServer()) lines.push("about.pServer");
    lines.push("about.p5");
    return lines;
  }

  // Her own pages on social media (config.js, doctors.salma.social). Empty addresses are not shown.
  const SOCIAL = ["instagram", "facebook", "youtube", "tiktok", "x", "whatsapp"];
  const NAMES = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok", x: "X", whatsapp: "WhatsApp" };
  function socialLinks() {
    const given = (config.doctors && config.doctors.salma && config.doctors.salma.social) || {};
    const list = SOCIAL.filter((key) => typeof given[key] === "string" && /^https:\/\//i.test(given[key].trim()));
    if (!list.length) return null;
    return el("ul", { class: "social" }, list.map((key) => el("li", null,
      el("a", { class: "social__link", href: given[key].trim(), target: "_blank", rel: "noopener noreferrer", dataset: { social: key } },
        el("span", { class: "share__logo", dataset: { channel: key }, "aria-hidden": "true", text: NAMES[key].slice(0, 1) }), el("span", { text: NAMES[key] })))));
  }

  function section(id, title, ...children) {
    return el("section", { class: "about__sec", "aria-labelledby": "about-" + id },
      el("h2", { id: "about-" + id, text: title }), children);
  }

  function render() {
    const inJordan = ((ctx.convo && ctx.convo.state && ctx.convo.state.country) || config.country || "") === "JO";
    const meta = kb.meta || {};
    const reviewedAll = !!(config.review && config.review.vaccines === "reviewed");
    const links = typeof ctx.appLinks === "function" ? ctx.appLinks() : null;

    const badge = el("div", { class: "tabcard idcard", dataset: { tab: L(config.campaign) } },
      el("img", { class: "idcard__mark", src: "assets/img/icons/icon.svg", alt: "", width: "72", height: "72" }),
      el("div", { class: "idcard__text" },
        el("p", { class: "idcard__name", text: L(config.salma.name) }),
        el("p", { class: "idcard__role", text: t("about.role") })));
    badge.style.setProperty("--tab", "var(--blue)");

    const states = { reviewed: "about.s.reviewed", waiting: "about.s.waiting", draft: "about.s.draft", none: "about.s.none", live: "about.s.live", off: "about.s.off" };

    root.replaceChildren(el("section", { class: "vpage about" },
      el("header", { class: "vhead" },
        el("h1", { class: "vhead__title", text: t("about.title") })),
      badge,
      section("what", t("about.what"),
        el("p", { text: t("about.what1") }),
        el("p", { text: t("about.what2") }),
        el("p", { dataset: { review: reviewedAll ? "reviewed" : "pending" }, text: t(reviewedAll ? "about.evidence.reviewed" : "about.evidence.pending") }),
        el("p", { class: "note", text: t("about.what3") }),
        (config.appName && ctx.env && ctx.env.alone) ? el("p", { class: "about__app", text: t("about.app", { app: L(config.appName), campaign: L(config.campaign) }) }) : null,
        el("div", { class: "row about__share" },
          typeof ctx.shareApp === "function" ? el("button", { class: "btn btn--primary", type: "button", dataset: { act: "share-app" }, onClick: () => ctx.shareApp() }, ctx.icon ? ctx.icon("share") : null, t("about.share")) : null,
          links && links.doctors ? el("a", { class: "btn btn--ghost", href: links.doctors, dataset: { act: "switch-doctor" } }, ctx.icon ? ctx.icon("swap") : null, t("about.switch")) : null),
        socialLinks() ? el("div", { class: "about__social" }, el("h3", { text: t("about.social") }), socialLinks()) : null),
      section("how", t("about.how"),
        el("ol", { class: "about__steps" },
          ["about.how1", "about.how2", "about.how3", "about.how4"].map((key) => el("li", null, el("strong", { text: t(key + "t") }), " ", el("span", { text: t(key) }))))),
      section("review", t("about.review"),
        el("p", { text: t("about.reviewLead") }),
        el("ul", { class: "rtable" }, reviewRows().map((row) => el("li", { class: "rtable__row", dataset: { state: row.state } },
          el("div", { class: "rtable__top" },
            el("span", { class: "rtable__part", text: row.part }),
            el("span", { class: "pill rtable__state", dataset: { state: row.state }, text: t(states[row.state]) })),
          el("p", { class: "rtable__body", text: row.body })))),
        el("a", { class: "linkbtn", href: "#sources" }, t("about.toSources"))),
      section("privacy", t("about.privacy"),
        el("ul", { class: "about__list" }, privacyLines().map((key) => el("li", { dataset: { line: key.slice(6) }, text: t(key) }))),
        typeof ctx.confirmClear === "function" ? el("button", { class: "btn", type: "button", dataset: { act: "clear" }, onClick: () => ctx.confirmClear() }, ctx.icon ? ctx.icon("trash") : null, t("about.clear")) : null),
      section("emergency", t("about.emergency"),
        el("div", { class: "note note--danger about__emergency" },
          el("p", { text: t(inJordan ? "about.emergencyJO" : "about.emergencyOther") }),
          inJordan ? el("p", { class: "row" },
            el("a", { class: "btn btn--danger", href: "tel:911" }, ctx.icon ? ctx.icon("phone") : null, t("emergency.call", { n: "911" })),
            el("strong", { text: t("emergency.number", { n: "911" }) })) : null,
          el("p", { text: t("about.emergency2") }))),
      section("people", t("about.people"),
        el("p", { class: "about__unit", text: L(config.unit) }),
        el("ul", { class: "people" }, (config.people || []).map((person) => el("li", { class: "people__item" },
          el("span", { class: "people__role", text: L(person.role) }),
          el("span", { class: "people__name", text: L(person.name) }),
          el("span", { class: "people__title", text: L(person.title) })))),
        config.campaignUrl ? el("a", { class: "linkbtn", href: config.campaignUrl, target: "_blank", rel: "noopener noreferrer" }, t("about.campaign", { name: L(config.campaign) }), ctx.icon ? ctx.icon("external") : null) : null),
      el("footer", { class: "about__foot" },
        el("p", { class: "about__rights", text: L(config.copyright) }),
        el("p", { class: "label", text: t("about.version", { v: config.version || "1.0.0", e: date(meta.edition) || meta.edition || "" }) }))));
  }

  render();
  let seenCountry = (ctx.convo && ctx.convo.state && ctx.convo.state.country) || "";
  try {
    off = ctx.convo.on("state", (state) => {
      const now = (state && state.country) || "";
      if (now === seenCountry) return;
      seenCountry = now;
      render();
    });
  } catch (e) { off = null; }
  return {
    onLang() { render(); },
    unmount() { if (typeof off === "function") off(); }
  };
}
