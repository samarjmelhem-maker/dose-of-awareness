// Dr Salma: short films (#videos, and #video-<id> for one film).
// What it does: lists the films of the campaign, of its doctors and of the supervisor as vertical cards (their own
//   poster, or a card drawn in the campaign's colours when there is none; never a picture from another site), with
//   filters (all, by the supervisor, by doctors, campaign films, and by shelf of the library). One film opens on its
//   own page: a film kept with the app plays in the page's own player; a film on a video site opens on that site,
//   or, only when config.videos.embed is true and the site allows it, in the site's own privacy-mode player inside
//   the page after a tap (never inside another site's frame). Under the film: its summary, the related topic,
//   "Ask Dr Salma about this" and "Share".
//   Only reviewed films show; during the preview, films awaiting review show too, with their stamp.
// What it costs: nothing. The list is a small file read on the device; a film is downloaded only when it is played.

const FILTERS = ["all", "supervisor", "doctor", "campaign"];

function minutesLabel(value) {
  const total = Math.round(Number(value || 0) * 60);
  if (!total) return "";
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}
function idFromAddress() {
  let raw = "";
  try { raw = decodeURIComponent((location.hash || "").replace(/^#/, "")); } catch (e) { raw = ""; }
  return raw.startsWith("video-") ? raw.slice(6) : "";
}
// The privacy-mode player address of a film on a site that allows it, or "".
export function embedUrl(url) {
  let u = null;
  try { u = new URL(url); } catch (e) { return ""; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id = "";
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") || "";
    const parts = u.pathname.split("/").filter(Boolean);
    if (!id && ["embed", "shorts", "live"].includes(parts[0])) id = parts[1] || "";
  }
  if (id && /^[A-Za-z0-9_-]{6,20}$/.test(id)) return "https://www.youtube-nocookie.com/embed/" + id + "?rel=0&playsinline=1";
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const num = (u.pathname.match(/(\d{5,12})/) || [])[1];
    if (num) return "https://player.vimeo.com/video/" + num + "?dnt=1";
  }
  return "";
}

// The label of a shelf: the library's own short name when there is one.
function shelfLabel(ctx, id) {
  const key = "learn.g." + id;
  const short = ctx.t(key);
  if (short !== key) return short;
  const group = ((ctx.health && ctx.health.groups) || []).find((g) => g.id === id);
  return group ? ctx.L(group.title) : id;
}

function awaiting(item) { return item.reviewed !== true; }

// One film as a vertical card. Used here and under a topic.
export function videoCard(ctx, item, opts) {
  const { el, t, L } = ctx;
  const poster = item.source && item.source.poster && !/^[a-z][a-z0-9+.-]*:|^\/|\.\./i.test(item.source.poster) ? item.source.poster : "";
  const by = item.by === "supervisor" || item.by === "doctor" ? item.by : "campaign";
  const speaker = item.speaker && item.speaker.name && L(item.speaker.name) ? L(item.speaker.name) : "";
  const length = minutesLabel(item.minutes);
  const external = item.source && item.source.kind === "link";
  const art = poster
    ? el("img", { class: "vcard__poster", src: poster, alt: "", loading: "lazy", decoding: "async", width: "270", height: "480" })
    : el("span", { class: "vcard__drawn", "aria-hidden": "true" },
        el("span", { class: "vcard__arch" }),
        el("span", { class: "vcard__drawnTitle", text: L(item.title) }));
  return el("a", { class: "vcard", href: "#video-" + item.id, dataset: { video: item.id, by }, "aria-label": L(item.title) + (length ? " · " + t("videos.length", { m: length }) : "") },
    el("span", { class: "vcard__media" }, art,
      el("span", { class: "vcard__play", "aria-hidden": "true" }, ctx.icon(external ? "external" : "play")),
      length ? el("span", { class: "vcard__len", "aria-hidden": "true", dir: "ltr", text: length }) : null,
      awaiting(item) ? el("span", { class: "pill pill--pending vcard__pending", text: t("videos.pending") }) : null),
    el("span", { class: "vcard__text" },
      el("span", { class: "vcard__title", text: L(item.title) }),
      el("span", { class: "vcard__by", text: speaker || t("videos.by." + by) }),
      opts && opts.compact ? null : el("span", { class: "vcard__lang", text: t("videos.lang." + (["ar", "en", "both"].includes(item.lang) ? item.lang : "both")) })));
}

// Films related to a topic or to answers, for the topic page. Resolves with a section, or null when there is none.
export function relatedVideos(ctx, { topicId = "", cardIds = [] } = {}) {
  const pickFrom = (list) => (list && list.items ? list.items : []).filter((item) => (topicId && (item.topics || []).includes(topicId)) || (item.cards || []).some((id) => cardIds.includes(id))).slice(0, 4);
  const draw = (found) => {
    if (!found.length) return null;
    return ctx.el("section", { class: "vrelated", "aria-labelledby": "vrelated-h" },
      ctx.el("h2", { id: "vrelated-h", text: ctx.t("videos.related") }),
      ctx.el("div", { class: "vgrid vgrid--row" }, found.map((item) => videoCard(ctx, item, { compact: true }))));
  };
  if (ctx.videos) return Promise.resolve(draw(pickFrom(ctx.videos)));
  if (typeof ctx.loadVideos !== "function") return Promise.resolve(null);
  return Promise.resolve(ctx.loadVideos()).then((list) => draw(pickFrom(list))).catch(() => null);
}

let keptFilter = "all";

export function mount(root, ctx) {
  const { el, t, L, config } = ctx;
  let alive = true;
  let filter = keptFilter;
  let state = ctx.videos ? "ready" : "loading";
  const framed = !!(ctx.env && ctx.env.inFrame);
  const openId = idFromAddress();

  function load() {
    if (typeof ctx.loadVideos !== "function") { state = "error"; render(); return; }
    state = "loading";
    render();
    Promise.resolve(ctx.loadVideos()).then((list) => {
      if (!alive) return;
      state = list ? "ready" : "error";
      render();
    }).catch(() => { if (alive) { state = "error"; render(); } });
  }

  const items = () => ((ctx.videos && ctx.videos.items) || []);
  const submitUrl = () => {
    const url = config.videos && typeof config.videos.submitUrl === "string" ? config.videos.submitUrl.trim() : "";
    return /^(https:\/\/|mailto:)/i.test(url) ? url : "";
  };

  function head() {
    return el("header", { class: "vhead" },
      el("h1", { class: "vhead__title", text: t("videos.title") }),
      el("p", { class: "vhead__lead", text: t("videos.lead") }));
  }

  function filters(list) {
    const shelves = [];
    for (const item of list) if (item.shelf && !shelves.includes(item.shelf)) shelves.push(item.shelf);
    const order = ((ctx.health && ctx.health.groups) || []).map((g) => g.id);
    shelves.sort((a, b) => (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)));
    // a filter is offered only when it has films and narrows the list; each shows its count
    const countOf = (id) => list.filter((item) => matchOf(item, id)).length;
    const options = FILTERS.map((id) => ({ id, label: t("videos.f." + id) })).concat(shelves.map((id) => ({ id: "shelf:" + id, label: shelfLabel(ctx, id) })))
      .map((option) => ({ ...option, n: countOf(option.id) }))
      .filter((option) => option.id === "all" || (option.n > 0 && option.n < list.length) || option.id === filter && option.n > 0);
    if (!options.some((o) => o.id === filter)) { filter = "all"; keptFilter = filter; }
    if (options.length < 2) return null;
    const row = el("div", { class: "vfilters", role: "group", "aria-label": t("videos.filterLabel") },
      options.map((option) => el("button", { class: "chip vfilter", type: "button", "aria-pressed": String(filter === option.id), dataset: { filter: option.id }, onClick: () => {
        filter = option.id;
        keptFilter = filter;
        render();
        const again = root.querySelector('.vfilter[data-filter="' + option.id + '"]');
        if (again) again.focus({ preventScroll: true });
      } }, option.label, " ", el("span", { class: "vfilter__n", text: String(option.n) }))));
    return row;
  }

  function matchOf(item, id) {
    if (id === "all") return true;
    if (id.startsWith("shelf:")) return item.shelf === id.slice(6);
    return (item.by || "campaign") === id;
  }
  const matches = (item) => matchOf(item, filter);

  // Inside a frame that may not open new windows, a link to another page would do nothing: the address is offered to copy.
  function openOutside(event, href, holder) {
    if (!framed) return;
    event.preventDefault();
    let opened = null;
    try { opened = window.open(href, "_blank"); } catch (e) { opened = null; }
    if (opened || !holder) return;
    const field = el("input", { class: "share__field", type: "text", readonly: true, dir: "ltr", "aria-label": t("videos.blocked") });
    field.value = new URL(href, location.href).href;
    holder.replaceChildren(el("p", { class: "label", text: t("videos.blocked") }), field);
    holder.hidden = false;
    ctx.announce(t("videos.blocked"));
    try { field.focus(); field.select(); } catch (e) { /* the address is on the page either way */ }
  }

  function sendButton() {
    const url = submitUrl();
    if (!url) return null;
    return el("a", { class: "btn vsend", href: url, target: "_blank", rel: "noopener noreferrer", dataset: { act: "send-video" } }, ctx.icon("videos"), t("videos.send"));
  }

  function emptyBox(key) {
    return el("div", { class: "vempty card" },
      el("span", { class: "vempty__art", "aria-hidden": "true" }, ctx.icon("videos")),
      el("p", { class: "vempty__title", text: t(key) }),
      el("p", { text: t("videos.emptyBody") }),
      el("div", { class: "row" },
        el("a", { class: "btn btn--primary", href: "#talk" }, ctx.icon("talk"), t("videos.toTalk")),
        filter !== "all" ? el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "all" }, onClick: () => { filter = "all"; keptFilter = filter; render(); } }, t("videos.showAll")) : null),
      sendButton());
  }

  function listPage() {
    if (state === "loading") {
      return el("section", { class: "vpage videos", "aria-busy": "true" }, head(),
        el("p", { class: "sr-only", role: "status", text: t("videos.loading") }),
        el("div", { class: "vgrid" }, [0, 1, 2, 3].map(() => el("span", { class: "vcard vcard--wait", "aria-hidden": "true" }, el("span", { class: "vcard__media" }), el("span", { class: "vcard__text" }, el("i"), el("i"))))));
    }
    if (state === "error") {
      return el("section", { class: "vpage videos" }, head(),
        el("div", { class: "vempty card", role: "status" },
          el("p", { class: "vempty__title", text: t("videos.error") }),
          el("p", { text: t("videos.errorBody") }),
          el("button", { class: "btn btn--primary", type: "button", dataset: { act: "retry" }, onClick: load }, t("videos.retry"))));
    }
    const all = items();
    if (!all.length) return el("section", { class: "vpage videos" }, head(), emptyBox("videos.empty"));
    const shown = all.filter(matches);
    return el("section", { class: "vpage videos" }, head(),
      filters(all),
      el("p", { class: "label vcount", role: "status", text: t("videos.count", { n: shown.length }) }),
      shown.length ? el("div", { class: "vgrid" }, shown.map((item) => videoCard(ctx, item))) : emptyBox("videos.emptyFilter"),
      shown.length ? el("div", { class: "vfoot" }, sendButton(), el("p", { class: "label", text: t("videos.note") })) : null);
  }

  /* ───── one film ───── */

  let playing = false; // an embedded player was asked for by a tap
  function player(item) {
    const source = item.source || {};
    if (source.kind === "file") {
      const video = el("video", { class: "vplayer__video", controls: true, playsinline: true, preload: "metadata", poster: source.poster || null, "aria-label": L(item.title) });
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.appendChild(el("source", { src: source.file, type: /\.webm$/i.test(source.file) ? "video/webm" : "video/mp4" }));
      if (source.captions && !/^[a-z][a-z0-9+.-]*:|^\/|\.\./i.test(source.captions)) video.appendChild(el("track", { kind: "captions", src: source.captions, srclang: item.lang === "en" ? "en" : "ar", label: t("videos.captions"), default: true }));
      const copyFile = el("div", { class: "vplayer__copy", hidden: true });
      const trouble = el("div", { class: "vplayer__trouble note", role: "status", hidden: true },
        el("p", { text: t("videos.playError") }),
        el("a", { class: "linkbtn", href: source.file, target: "_blank", rel: "noopener", dataset: { act: "open-file" }, onClick: (event) => openOutside(event, source.file, copyFile) }, ctx.icon("external"), t("videos.openFile")),
        copyFile);
      const fail = () => { trouble.hidden = false; box.dataset.state = "error"; };
      video.addEventListener("error", fail);
      const last = video.querySelector("source");
      if (last) last.addEventListener("error", fail);
      const box = el("div", { class: "vplayer", dataset: { kind: "file", state: "ready" } }, video, trouble);
      return box;
    }
    // a film on a video site
    let host = "";
    try { host = new URL(source.url).hostname.replace(/^www\.|^m\./, ""); } catch (e) { host = ""; }
    const embeddable = ((ctx.videos && ctx.videos.embeddable) || []).some((h) => h.replace(/^www\.|^m\./, "") === host);
    const embed = config.videos && config.videos.embed === true && embeddable && !framed ? embedUrl(source.url) : "";
    const copyLink = el("div", { class: "vplayer__copy", hidden: true });
    const outside = el("a", { class: "btn btn--primary vplayer__out", href: source.url, target: "_blank", rel: "noopener noreferrer", dataset: { act: "watch-outside" }, onClick: (event) => openOutside(event, source.url, copyLink) }, ctx.icon("external"), t("videos.watchOn", { site: host }));
    if (embed && playing) {
      return el("div", { class: "vplayer vplayer--embed", dataset: { kind: "embed" } },
        el("iframe", { class: "vplayer__frame", src: embed, title: L(item.title), allow: "encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin", loading: "lazy" }),
        el("p", { class: "label", text: t("videos.embedNote", { site: host }) }));
    }
    const poster = source.poster && !/^[a-z][a-z0-9+.-]*:|^\/|\.\./i.test(source.poster) ? source.poster : "";
    return el("div", { class: "vplayer vplayer--link", dataset: { kind: "link" } },
      el("div", { class: "vplayer__cover" },
        poster ? el("img", { src: poster, alt: "", width: "270", height: "480" }) : el("span", { class: "vcard__drawn", "aria-hidden": "true" }, el("span", { class: "vcard__arch" }), el("span", { class: "vcard__drawnTitle", text: L(item.title) })),
        embed ? el("button", { class: "vplayer__tap", type: "button", dataset: { act: "play-here" }, "aria-label": t("videos.playHere"), onClick: () => { playing = true; render(); const frame = root.querySelector(".vplayer__frame"); if (frame) frame.focus(); } }, ctx.icon("play")) : null),
      el("div", { class: "row vplayer__acts" }, embed ? el("button", { class: "btn", type: "button", dataset: { act: "play-here-2" }, onClick: () => { playing = true; render(); } }, ctx.icon("play"), t("videos.playHere")) : null, outside),
      copyLink,
      el("p", { class: "label", text: t(framed ? "videos.framedNote" : "videos.linkNote", { site: host }) }));
  }

  function onePage(item) {
    const by = item.by === "supervisor" || item.by === "doctor" ? item.by : "campaign";
    const speaker = item.speaker && item.speaker.name && L(item.speaker.name) ? L(item.speaker.name) : "";
    const role = item.speaker && item.speaker.role ? L(item.speaker.role) : "";
    const topics = (item.topics || []).map((id) => ((ctx.health && ctx.health.topics) || []).find((topic) => topic.id === id)).filter(Boolean);
    const cards = (item.cards || []).filter((id) => ((ctx.kb && ctx.kb.cards) || []).some((card) => card.id === id));
    const ask = () => {
      if (cards.length) ctx.ask({ cardId: cards[0] });
      else if (topics.length) ctx.ask({ topicId: topics[0].id });
      else ctx.ask(L(item.title));
    };
    const length = minutesLabel(item.minutes);
    const others = items().filter((other) => other.id !== item.id && (other.shelf === item.shelf)).slice(0, 4);
    return el("article", { class: "vpage vone", dataset: { video: item.id } },
      el("a", { class: "backlink", href: "#videos" }, ctx.icon("arrow"), el("span", { text: t("videos.back") })),
      el("div", { class: "vone__grid" },
        player(item),
        el("div", { class: "vone__text" },
          awaiting(item) ? el("span", { class: "pill pill--pending", text: t("videos.pending") }) : null,
          el("h1", { class: "vone__title", text: L(item.title) }),
          el("p", { class: "vone__meta" },
            el("span", { text: speaker ? speaker + (role ? " · " + role : "") : t("videos.by." + by) }),
            length ? el("span", { dir: "ltr", text: length }) : null,
            el("span", { text: t("videos.lang." + (["ar", "en", "both"].includes(item.lang) ? item.lang : "both")) })),
          item.summary ? el("p", { class: "vone__summary", text: L(item.summary) }) : null,
          topics.length ? el("div", { class: "vone__topics" },
            el("p", { class: "label", text: t("videos.topic") }),
            topics.map((topic) => el("a", { class: "topiclink", href: "#topic-" + topic.id, dataset: { topic: topic.id } },
              el("span", { class: "topiclink__title", text: L(topic.title) }), el("span", { class: "topiclink__sum", text: L(topic.summary) })))) : null,
          el("div", { class: "row vone__acts" },
            el("button", { class: "btn btn--primary", type: "button", dataset: { act: "ask-video" }, onClick: ask }, ctx.icon("talk"), t("videos.ask")),
            typeof ctx.share === "function" ? el("button", { class: "btn", type: "button", dataset: { act: "share-video" }, onClick: () => ctx.share({ kind: "video", id: item.id, title: L(item.title), text: L(item.title) + (item.summary ? "\n" + L(item.summary) : "") }) }, ctx.icon("share"), t("videos.share")) : null))),
      others.length ? el("section", { class: "vrelated" },
        el("h2", { text: t("videos.more") }),
        el("div", { class: "vgrid vgrid--row" }, others.map((other) => videoCard(ctx, other, { compact: true })))) : null);
  }

  function missingPage() {
    return el("section", { class: "vpage vempty-page" },
      el("h1", { class: "vhead__title", text: t("videos.missing") }),
      el("p", { text: t("videos.missingBody") }),
      el("a", { class: "btn btn--primary", href: "#videos" }, t("videos.back")));
  }

  function render() {
    if (!alive) return;
    if (openId) {
      if (state !== "ready") { root.replaceChildren(listPage()); return; }
      const item = items().find((entry) => entry.id === openId);
      root.replaceChildren(item ? onePage(item) : missingPage());
      return;
    }
    root.replaceChildren(listPage());
  }

  if (state === "loading") load(); else render();
  return {
    onLang() { render(); },
    unmount() {
      alive = false;
      for (const video of root.querySelectorAll("video")) { try { video.pause(); video.removeAttribute("src"); } catch (e) { /* already stopped */ } }
    }
  };
}
