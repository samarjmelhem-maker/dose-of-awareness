// Dr Salma: the conversation screen (the main screen of the app).
// What it does: shows her in the consultation window, writes her words under her as she speaks, and gives each
// finished answer its record card with the "Source" tab. It also holds the danger banner, the notice shown before a
// live conversation, the question buttons, the text box and the microphone.
// It never decides what she says: every word comes from the conversation part through its events.
// What it costs: nothing by itself.

const SVG_NS = "http://www.w3.org/2000/svg";
const ABOUT = ["self", "pregnant", "child", "elder"];
const ABOUT_MODULE = { self: "winter", pregnant: "pregnancy", child: "children", elder: "winter" };

function svg(tag, attrs, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const key of Object.keys(attrs || {})) node.setAttribute(key, attrs[key]);
  for (const child of children) if (child) node.appendChild(child);
  return node;
}

// A calm drawn figure that holds her place in the window until she has loaded.
function placeholderFigure() {
  return svg("svg", { viewBox: "0 0 300 330", "aria-hidden": "true", focusable: "false" },
    svg("g", { class: "ph-breathe" },
      svg("path", { d: "M82 150c-8-62 22-112 70-112s80 46 68 112c-4 30 6 62 22 86H60c16-26 26-56 22-86z", fill: "#3A241A" }),
      svg("path", { d: "M32 330c2-56 34-86 84-92h68c50 6 82 36 84 92z", fill: "#FFFFFF", stroke: "#C3D0E3", "stroke-width": "2" }),
      svg("path", { d: "M118 236h64l-32 62z", fill: "#0E7C86" }),
      svg("path", { d: "M116 238l34 62-40 22-22-70z M184 238l-34 62 40 22 22-70z", fill: "#FFFFFF", stroke: "#C3D0E3", "stroke-width": "2", "stroke-linejoin": "round" }),
      svg("path", { d: "M132 196h36v40c-10 12-26 12-36 0z", fill: "#D9A481" }),
      svg("ellipse", { cx: "150", cy: "140", rx: "52", ry: "64", fill: "#E8B895" }),
      svg("path", { d: "M96 138c-4-52 22-84 58-84 40 0 58 34 52 84-10-26-26-44-50-52-18 14-44 26-60 52z", fill: "#3A241A" }),
      svg("path", { d: "M134 172c10 8 22 8 32 0", fill: "none", stroke: "#B8606A", "stroke-width": "3.5", "stroke-linecap": "round" })
    )
  );
}

export function mount(root, ctx) {
  const { el, icon, t, L, config, store, env } = ctx;
  const convo = ctx.convo;
  const offs = [];
  const avatarPlan = Object.assign({ first: "3d", then: "2d" }, (config.salma && config.salma.avatar) || {});
  const only2d = avatarPlan.first === "2d" && avatarPlan.then === "2d";

  // What this screen remembers between events
  let state = convo.state || {};
  let latest = null;        // her latest turn
  let lastUser = null;      // the person's latest question
  let partial = null;       // { id, text } while she is writing or speaking
  let heard = null;         // { text, final } while the person speaks
  let emergency = null;     // the banner that is showing
  let clarify = null;       // the options she offered
  let suggested = null;     // question buttons from the conversation
  let asked = 0;            // questions in this visit
  let settled = false;      // her greeting is over
  let closing = false;      // the closing summary card is showing
  let wasInCall = false;
  let avatar = null;
  let visible = true;
  let pendingGesture = "";
  let settleTimer = 0;
  let announced = "";

  /* ───────────── the parts of the screen ───────────── */

  const avatarHost = el("div", { class: "stage__avatar", role: "img" });
  const holder = el("div", { class: "stage__ph" }, placeholderFigure());
  const aiChip = el("span", { class: "pill pill--ai stage__ai" });
  const liveChip = el("span", { class: "stage__live" });
  const mode3d = el("button", { type: "button", text: "3D", dataset: { mode: "3d" }, onClick: () => chooseMode("3d") });
  const mode2d = el("button", { type: "button", text: "2D", dataset: { mode: "2d" }, onClick: () => chooseMode("2d") });
  const modeSeg = el("div", { class: "seg", role: "group", hidden: true }, mode3d, mode2d);
  const soundBtn = el("button", { class: "stage__btn", type: "button", hidden: true, dataset: { act: "sound" }, onClick: () => ctx.setSound(!state.sound) });
  const whoName = el("h1", { class: "who__name" });
  const whoRole = el("p", { class: "who__role" });
  const who = el("header", { class: "who" }, whoName, whoRole);
  const stage = el("div", { class: "stage" },
    el("div", { class: "stage__arch" }), el("div", { class: "stage__sill" }),
    holder, avatarHost, aiChip, liveChip,
    el("div", { class: "stage__tools" }, modeSeg, soundBtn),
    who
  );
  const status = el("p", { class: "status", role: "status" });

  const sessText = el("span");
  const sessFill = el("b", { class: "sess__fill" });
  const sess = el("div", { class: "sess", hidden: true }, sessText, el("i", { class: "sess__bar", "aria-hidden": "true" }, sessFill));
  const endBtn = el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "end" }, onClick: endCall });
  const callRow = el("div", { class: "callrow", hidden: true }, endBtn);

  const banner = el("section", { class: "emergency", role: "alert", tabindex: "-1", hidden: true });
  const askedLine = el("p", { class: "asked", hidden: true, dir: "auto" });

  const tabCount = el("b");
  const tabLabel = el("span");
  const tabBtn = el("button", { class: "answer__tab", type: "button", hidden: true, dataset: { act: "sources" }, onClick: () => { if (latest) ctx.openSources(latest.sources || []); } }, icon("source"), tabLabel, tabCount);
  const lead = el("p", { class: "answer__lead", dir: "auto", hidden: true });
  const words = el("p", { class: "answer__text", dir: "auto" });
  const foot = el("div", { class: "answer__foot" });
  const answer = el("article", { class: "answer tabcard no-tab", hidden: true }, tabBtn, el("div", { class: "answer__words" }, lead, words), foot);

  const clarifyBox = el("div", { class: "clarify", hidden: true });
  const followBox = el("div", { class: "chips chips--follow", hidden: true });
  const closingBox = el("section", { class: "tabcard closing", hidden: true });

  const aboutLabel = el("span", { class: "label", id: "talk-about-label" });
  const aboutRow = el("div", { class: "chips", role: "group", "aria-labelledby": "talk-about-label" });
  const aboutGroup = el("div", { class: "group group--about" }, aboutLabel, aboutRow);
  const chipsLabel = el("span", { class: "label", id: "talk-chips-label" });
  const chipsRow = el("div", { class: "chips", role: "group", "aria-labelledby": "talk-chips-label" });
  const chipsGroup = el("div", { class: "group" }, chipsLabel, chipsRow);

  const careBtn = el("button", { class: "chip care", type: "button", dataset: { act: "care" }, onClick: openCare });
  const logBtn = el("button", { class: "linkbtn", type: "button", dataset: { act: "transcript" }, onClick: openTranscript });
  const clearBtn = el("button", { class: "linkbtn linkbtn--quiet", type: "button", dataset: { act: "clear" }, onClick: () => ctx.confirmClear() });
  const meta = el("div", { class: "talk__meta" }, careBtn, logBtn, clearBtn);

  const input = el("input", { class: "composer__input", id: "talk-q", type: "text", autocomplete: "off", enterkeyhint: "send", maxlength: "300", dir: "auto" });
  const inputLabel = el("label", { class: "sr-only", for: "talk-q" });
  const sendBtn = el("button", { class: "composer__send", type: "submit", disabled: true }, icon("send"));
  const micBtn = el("button", { class: "composer__mic", type: "button", hidden: true, "aria-pressed": "false", dataset: { act: "mic" } }, icon("mic"));
  const ownPage = el("a", { class: "btn btn--ghost composer__own", target: "_blank", rel: "noopener", hidden: true });
  const form = el("form", { class: "composer", novalidate: true },
    ownPage,
    el("div", { class: "composer__row" }, el("div", { class: "composer__box" }, inputLabel, input, sendBtn), micBtn)
  );

  const body = el("div", { class: "talk__body" }, status, sess, callRow, banner, askedLine, answer, clarifyBox, followBox, closingBox, aboutGroup, chipsGroup, meta);
  const screen = el("section", { class: "talk", dataset: { dock: "full", call: "off", voice: "off", busy: "false" } }, stage, body, form);
  root.replaceChildren(screen);

  /* ───────────── words that follow the language ───────────── */

  function labels() {
    avatarHost.setAttribute("aria-label", t("talk.stageLabel"));
    aiChip.textContent = t("talk.aiChip");
    liveChip.textContent = t("talk.live");
    modeSeg.setAttribute("aria-label", t("talk.mode.label"));
    mode3d.setAttribute("aria-label", t("talk.mode.3d"));
    mode2d.setAttribute("aria-label", t("talk.mode.2d"));
    whoName.textContent = L(config.salma.name);
    whoRole.textContent = L(config.salma.role);
    tabLabel.textContent = t("talk.sourceTab");
    aboutLabel.textContent = t("talk.about.label");
    chipsLabel.textContent = t("talk.chips");
    clearBtn.textContent = t("talk.clear");
    input.placeholder = t("talk.placeholder");
    inputLabel.textContent = t("talk.inputLabel");
    sendBtn.setAttribute("aria-label", t("talk.send"));
    endBtn.textContent = t("talk.endCall");
    ownPage.replaceChildren(icon("external"), t("talk.ownPage"));
  }

  /* ───────────── her window ───────────── */

  function currentMode() {
    return avatar && avatar.mode === "3d" ? "3d" : "2d";
  }
  function paintDock() {
    const started = asked > 0 || settled;
    const flat = avatar ? currentMode() === "2d" : false;
    const dock = !started ? (flat ? "mid" : "full") : (flat || !avatar ? "docked" : "mid");
    if (screen.dataset.dock !== dock) {
      screen.dataset.dock = dock;
      window.setTimeout(resizeAvatar, 620);
    }
    mode3d.setAttribute("aria-pressed", String(!flat));
    mode2d.setAttribute("aria-pressed", String(flat));
  }
  function resizeAvatar() {
    if (avatar && typeof avatar.resize === "function") { try { avatar.resize(); } catch (e) { /* she keeps her size */ } }
  }
  function settle() {
    window.clearTimeout(settleTimer);
    if (settled) return;
    settled = true;
    const kept = store.get("avatarMode", null);
    if (avatar && typeof avatar.setMode === "function" && !kept && avatarPlan.then === "2d" && avatar.mode === "3d") {
      Promise.resolve(avatar.setMode("2d")).catch(() => {}).then(paintDock);
    }
    paintDock();
  }
  function chooseMode(mode) {
    if (!avatar || typeof avatar.setMode !== "function") return;
    store.set("avatarMode", mode);
    Promise.resolve(avatar.setMode(mode)).catch(() => {}).then(paintDock);
  }

  async function loadAvatar() {
    let mod = null;
    try { mod = await import("../avatar/index.js"); } catch (e) { mod = null; }
    if (!mod || typeof mod.createAvatar !== "function") { settleTimer = window.setTimeout(settle, 7000); return; }
    const kept = store.get("avatarMode", null);
    const mode = only2d || kept === "2d" || (!kept && avatarPlan.first === "2d") ? "2d" : "auto";
    let made = null;
    try {
      made = await mod.createAvatar(avatarHost, {
        lang: ctx.lang(), reducedMotion: !!env.reducedMotion, quality: "auto", mode,
        look: (config.salma && config.salma.look) || {}, modelUrl: (config.salma && config.salma.modelUrl) || ""
      });
    } catch (e) { made = null; }
    if (!made) { settleTimer = window.setTimeout(settle, 7000); return; }
    avatar = made;
    stage.classList.add("has-avatar");
    try { convo.setAvatar(avatar); } catch (e) { /* she still shows */ }
    if (typeof avatar.onMode === "function") { try { avatar.onMode(() => paintDock()); } catch (e) { /* the switch still works */ } }
    modeSeg.hidden = !(typeof avatar.setMode === "function" && !only2d && avatar.isWebGL !== false);
    paintDock();
    if (!visible && typeof avatar.pause === "function") avatar.pause();
    if ("ResizeObserver" in window) {
      const watch = new ResizeObserver(() => resizeAvatar());
      watch.observe(avatarHost);
      offs.push(() => watch.disconnect());
    }
    const firstVisit = !kept && asked === 0;
    if (avatar.mode === "3d" && firstVisit && typeof avatar.entrance === "function") {
      try { await avatar.entrance(); } catch (e) { /* she is simply there */ }
    } else if (asked === 0 && typeof avatar.gesture === "function") {
      try { avatar.gesture("wave"); } catch (e) { /* no wave */ }
    }
    if (pendingGesture && visible) { const name = pendingGesture; pendingGesture = ""; gesture(name); }
    // Her greeting takes a few seconds to read; then she settles so that the conversation has room.
    if (!settled) settleTimer = window.setTimeout(settle, asked > 0 ? 0 : 9000);
  }

  let lookFrame = 0;
  function onPointer(event) {
    if (!avatar || !visible || lookFrame || typeof avatar.lookAt !== "function") return;
    lookFrame = window.requestAnimationFrame(() => {
      lookFrame = 0;
      const box = stage.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, -(((event.clientY - box.top) / box.height) * 2 - 1)));
      try { avatar.lookAt(x, y); } catch (e) { /* she looks ahead */ }
    });
  }
  window.addEventListener("pointermove", onPointer, { passive: true });
  offs.push(() => window.removeEventListener("pointermove", onPointer));

  function gesture(name) {
    if (!name) return;
    if (!avatar || !visible) { pendingGesture = name; return; }
    try { avatar.gesture(name); } catch (e) { /* no gesture */ }
  }

  /* ───────────── status, call controls, session ───────────── */

  function paintState() {
    const voice = state.voice || "off";
    const inCall = voice !== "off" && state.engine === "live";
    screen.dataset.voice = voice;
    screen.dataset.busy = String(!!state.busy);
    screen.dataset.call = inCall ? "on" : "off";
    screen.dataset.engine = state.engine || "device";

    let line = "";
    if (!convo || convo.ready === false) line = t("talk.status.notReady");
    else if (voice === "connecting") line = t("talk.status.connecting");
    else if (voice === "listening") line = t("talk.status.listening");
    else if (voice === "thinking") line = t("talk.status.thinking");
    else if (voice === "speaking") line = t("talk.status.speaking");
    else if (state.busy) line = t("talk.status.busy");
    if (status.textContent !== line) status.textContent = line;
    status.hidden = !line;

    const can = state.can || {};
    soundBtn.hidden = !can.speak;
    soundBtn.setAttribute("aria-pressed", String(!!state.sound));
    soundBtn.setAttribute("aria-label", t(state.sound ? "talk.soundOn" : "talk.soundOff"));
    soundBtn.replaceChildren(icon(state.sound ? "sound" : "mute"));

    const listening = voice !== "off";
    micBtn.hidden = !can.listen;
    micBtn.setAttribute("aria-pressed", String(listening));
    micBtn.setAttribute("aria-label", t(listening ? "talk.micStop" : "talk.mic"));
    micBtn.replaceChildren(icon(listening ? "stop" : "mic"));
    const site = typeof config.siteUrl === "string" && /^https?:\/\//i.test(config.siteUrl) ? config.siteUrl : "";
    ownPage.hidden = !(site && !can.listen && (can.openOwnPage || env.inFrame));
    if (site) ownPage.href = site + (site.includes("?") ? "&" : "?") + "lang=" + ctx.lang();

    paintSession(inCall);
    paintCare();
    paintAbout();
    logBtn.hidden = !(state.turns && state.turns.length > 1);
    logBtn.textContent = t("talk.transcript");
    clearBtn.hidden = !(state.turns && state.turns.some((turn) => turn.role === "user"));

    if (wasInCall && !inCall && asked > 0) showClosing();
    wasInCall = inCall;
  }

  function paintSession(inCall) {
    const limits = (config.salma && config.salma.session) || {};
    const end = (Number(limits.end) || 0) * 60000;
    const nudge = (Number(limits.nudge) || 0) * 60000;
    const can = state.can || {};
    callRow.hidden = !inCall;
    if (!end || !(inCall || (can.liveVoice && !closing)) || (!inCall && !state.sessionMs && !can.liveVoice)) { sess.hidden = true; return; }
    sess.hidden = false;
    const spent = Math.max(0, Number(state.sessionMs) || 0);
    const left = Math.max(0, Math.ceil((end - spent) / 60000));
    const done = spent >= end;
    sess.classList.toggle("is-done", done);
    let line;
    if (done) line = t("talk.sess.ended");
    else if (!inCall && !spent) line = t("talk.sess.before", { a: nudge ? nudge / 60000 : 1, b: end / 60000 });
    else if (left <= 1) line = t("talk.sess.one");
    else line = t("talk.sess.left", { n: left });
    if (sessText.textContent !== line) sessText.textContent = line;
    sessFill.style.width = Math.min(100, Math.round((spent / end) * 100)) + "%";
  }

  function endCall() {
    try { convo.stopListening(); } catch (e) { /* the call is over either way */ }
    try { convo.stopSpeaking(); } catch (e) { /* nothing was playing */ }
  }

  function showClosing() {
    closing = true;
    closingBox.hidden = false;
    closingBox.dataset.tab = t("nav.visit");
    closingBox.replaceChildren(
      el("div", { class: "stack" },
        el("h2", { text: t("talk.closing.title") }),
        el("p", { text: t("talk.closing.body") }),
        el("div", { class: "row" },
          el("a", { class: "btn btn--primary", href: "#visit" }, icon("visit"), t("talk.closing.open")),
          el("button", { class: "btn btn--ghost", type: "button", onClick: hideClosing }, t("talk.closing.more"))
        )
      )
    );
  }
  function hideClosing() {
    closing = false;
    closingBox.hidden = true;
    closingBox.replaceChildren();
  }

  /* ───────────── the danger banner ───────────── */

  function paintEmergency() {
    if (!emergency) { banner.hidden = true; banner.replaceChildren(); return; }
    const reply = emergency.reply || {};
    const level = emergency.level === "urgent" ? "urgent" : "emergency";
    banner.dataset.level = level;
    banner.hidden = false;
    const number = reply.number ? String(reply.number) : "";
    const safeNumber = /^[0-9+]{2,15}$/.test(number) ? number : "";
    banner.replaceChildren(
      el("div", { class: "emergency__head" },
        el("h2", { class: "emergency__title" }, icon("alert"), el("span", { text: t(level === "urgent" ? "emergency.urgent" : "emergency.title") })),
        el("button", { class: "emergency__close", type: "button", "aria-label": t("emergency.close"), onClick: () => { emergency = null; paintEmergency(); paintAnswer(); } }, icon("close"))
      ),
      el("p", { class: "emergency__text", text: reply.text || "", dir: "auto", lang: (latest && latest.lang) || ctx.lang() }),
      safeNumber
        ? el("div", { class: "emergency__call" },
            el("a", { href: "tel:" + safeNumber }, icon("phone"), t("emergency.call", { n: safeNumber })),
            el("span", { class: "emergency__num" }, t("emergency.number", { n: "" }), el("b", { text: safeNumber, dir: "ltr" })))
        : (level === "emergency" && !String(reply.text || "").trim() ? el("p", { class: "emergency__num", text: t("emergency.local") }) : null),
      ctx.sourceChips(reply.sources || [])
    );
  }

  /* ───────────── her words and the record card ───────────── */

  function paintAsked() {
    if (heard && heard.text && !(lastUser && heard.final && lastUser.text === heard.text)) {
      askedLine.hidden = false;
      askedLine.classList.add("is-heard");
      askedLine.replaceChildren(el("b", { text: t("talk.heard") }), heard.text);
      return;
    }
    askedLine.classList.remove("is-heard");
    if (!lastUser) { askedLine.hidden = true; askedLine.replaceChildren(); return; }
    askedLine.hidden = false;
    askedLine.replaceChildren(el("b", { text: t("talk.youAsked") }), lastUser.text || "");
  }

  function stepParts(text) {
    const label = t("talk.nextStep");
    const value = String(text || "").trim();
    if (value.startsWith(label)) return value.slice(label.length).trim();
    const other = ["وخطوتك اليوم:", "Your step for today:"].find((opening) => value.startsWith(opening));
    return other ? value.slice(other.length).trim() : value;
  }

  function paintAnswer() {
    const turn = latest;
    const live = partial && (!turn || partial.id === turn.id || !turn.done);
    const text = live && partial.text ? partial.text : (turn ? turn.text : "");
    const coveredByBanner = !!(emergency && turn && (turn.kind === "emergency" || turn.kind === "urgent"));
    if ((!turn && !live) || coveredByBanner || !String(text || (turn && turn.lead) || "").trim()) {
      answer.hidden = true;
      followBox.hidden = true;
      clarifyBox.hidden = true;
      return;
    }
    answer.hidden = false;
    const done = !!(turn && turn.done) && !(live && partial.id !== (turn && turn.id));
    answer.dataset.kind = (turn && turn.kind) || "answer";
    answer.dataset.engine = (turn && turn.engine) || "";
    answer.dataset.turn = (turn && turn.id) || (partial && partial.id) || "";
    answer.dataset.done = String(done);
    const turnLang = (turn && turn.lang) || ctx.lang();
    words.lang = turnLang;
    lead.lang = turnLang;

    const leadText = turn && turn.lead ? String(turn.lead) : "";
    lead.hidden = !leadText;
    if (lead.textContent !== leadText) lead.textContent = leadText;
    if (words.textContent !== text) words.textContent = text || "";

    const sources = done && turn ? (turn.sources || []) : [];
    const chips = ctx.sourceChips(sources);
    const count = chips.children.length;
    tabBtn.hidden = !count;
    tabCount.textContent = String(count);
    answer.classList.toggle("no-tab", !count);

    const parts = [];
    if (done && turn.pending && (!config.review || config.review.health !== "reviewed")) parts.push(el("span", { class: "pill pill--pending", text: t("talk.pending") }));
    if (count) parts.push(chips);
    if (done && turn.nextStep) parts.push(el("p", { class: "answer__step", dir: "auto" }, el("b", { text: t("talk.nextStep") }), stepParts(turn.nextStep)));
    const helped = done ? helpfulRow(turn) : null;
    if (helped) parts.push(helped);
    foot.replaceChildren(...parts);

    paintFollow(done ? turn : null);
    paintClarify(done ? turn : null);
    paintChips();

    if (done && turn.id !== announced) {
      announced = turn.id;
      if (screen.dataset.call !== "on" && !state.sound) ctx.announce([leadText, turn.text].filter(Boolean).join(" "));
    }
  }

  // "Did this answer help?" Shown only when the campaign server is there to receive the reply.
  const rated = new Set();
  function helpfulRow(turn) {
    if (!ctx.hasServer() || !["answer", "bridge"].includes(turn.kind) || !lastUser) return null;
    if (rated.has(turn.id)) return el("p", { class: "helped", text: t("talk.helpfulThanks") });
    const row = el("div", { class: "helped", role: "group", "aria-label": t("talk.helpful") });
    const send = (helpful) => () => {
      rated.add(turn.id);
      ctx.sendFeedback({ helpful, question: lastUser.text || "", engine: turn.engine || "", card_ids: turn.cardIds || [], lang: turn.lang || ctx.lang() });
      row.replaceChildren(t("talk.helpfulThanks"));
      ctx.announce(t("talk.helpfulThanks"));
    };
    row.append(
      el("span", { text: t("talk.helpful") }),
      el("button", { class: "chip", type: "button", dataset: { act: "helpful-yes" }, onClick: send(true) }, t("talk.helpfulYes")),
      el("button", { class: "chip", type: "button", dataset: { act: "helpful-no" }, onClick: send(false) }, t("talk.helpfulNo")),
      el("small", { text: t("talk.helpfulNote") })
    );
    return row;
  }

  function chipFor(item, where) {
    const label = String((item && item.label) || (item && item.text) || "").trim();
    if (!label) return null;
    return el("button", { class: "chip", type: "button", dir: "auto", dataset: { from: where }, onClick: () => pick(item, where) }, label);
  }
  function pick(item, where) {
    if (item.route) { ctx.go(item.route); return; }
    if (item.topicId && where === "follow" && !item.text) { ctx.go("topic-" + item.topicId); return; }
    if (item.cardId) { ctx.ask({ cardId: item.cardId, text: item.text || item.label }); return; }
    if (item.topicId) { ctx.ask({ topicId: item.topicId, sectionKey: item.sectionKey, text: item.text || item.label }); return; }
    ctx.ask(item.text || item.label);
  }

  const keyOf = (item) => String((item && (item.cardId || item.topicId || item.route || item.label || item.text)) || "");
  function followList(turn) {
    // Her greeting offers the same starter questions that the question row already shows, so they are not shown twice.
    if (!turn || !turn.done || !Array.isArray(turn.followUps) || turn.kind === "greeting" || (clarify && turn.kind === "clarify")) return [];
    return turn.followUps.slice(0, 4);
  }
  function paintFollow(turn) {
    const list = followList(turn);
    const nodes = list.map((item) => chipFor(item, "follow")).filter(Boolean);
    followBox.hidden = !nodes.length;
    followBox.replaceChildren(...nodes);
  }

  function paintClarify(turn) {
    const open = clarify && turn && turn.kind === "clarify" && Array.isArray(clarify.options) && clarify.options.length;
    if (!open) { clarifyBox.hidden = true; clarifyBox.replaceChildren(); return; }
    clarifyBox.hidden = false;
    const row = el("div", { class: "chips chips--follow", role: "group", "aria-label": clarify.question || "" });
    for (const option of clarify.options) {
      row.appendChild(el("button", { class: "chip", type: "button", dir: "auto", dataset: { from: "clarify" }, onClick: () => {
        clarify = null;
        clarifyBox.hidden = true;
        try { convo.answerClarify(option.value); } catch (e) { /* she asks again */ }
      } }, String(option.label || option.value || "")));
    }
    clarifyBox.replaceChildren(row);
  }

  /* ───────────── question buttons, "who is this about?", place of care ───────────── */

  function starterChips() {
    if (typeof convo.suggestions === "function") {
      try { const own = convo.suggestions(); if (Array.isArray(own) && own.length) return own; } catch (e) { /* the list below is used */ }
    }
    const lang = ctx.lang();
    const wanted = ABOUT_MODULE[state.about] || "";
    const cards = (ctx.kb.cards || []).filter((card) => card.chip && card.chip[lang] && card.urgency !== "emergency");
    const pool = (wanted ? cards.filter((card) => card.module === wanted) : []).concat(cards);
    const seen = new Set();
    const list = [];
    for (const card of pool) {
      if (seen.has(card.id)) continue;
      seen.add(card.id);
      list.push({ label: card.chip[lang], cardId: card.id });
      if (list.length >= 5) break;
    }
    if (list.length) return list;
    return [1, 2, 3, 4].map((n) => ({ label: t("talk.starter." + n), text: t("talk.starter." + n) }));
  }
  function paintChips() {
    const shown = new Set(followList(latest).map(keyOf));
    let list = (suggested || []).filter((item) => !shown.has(keyOf(item)));
    if (!list.length) list = starterChips().filter((item) => !shown.has(keyOf(item)));
    list = list.slice(0, 5);
    const nodes = list.map((item) => chipFor(item, "suggest")).filter(Boolean);
    chipsGroup.hidden = !nodes.length;
    chipsRow.replaceChildren(...nodes);
  }

  let aboutShown = null;
  function paintAbout() {
    const value = state.about || "";
    const key = ctx.lang() + "|" + value;
    if (aboutShown === key) return;
    aboutShown = key;
    aboutGroup.hidden = typeof convo.setAbout !== "function";
    aboutRow.replaceChildren(...ABOUT.map((id) => el("button", { class: "chip", type: "button", "aria-pressed": String(value === id), dataset: { about: id }, onClick: () => {
      try { convo.setAbout(value === id ? "" : id); } catch (e) { /* stays as it was */ }
      if (!suggested) paintChips();
    } }, t("talk.about." + id))));
  }

  function paintCare() {
    const code = state.country === "JO" || state.country === "OTHER" ? state.country : "";
    careBtn.replaceChildren(icon("pin"), el("span", null, t("talk.care.label") + ": ", el("b", { text: t(code ? "talk.care." + code : "talk.care.none") })));
    careBtn.dataset.country = code;
  }
  function openCare() {
    let opened = null;
    const current = state.country || "";
    const option = (code, key) => el("button", { class: "chip", type: "button", "aria-pressed": String(current === code), dataset: { country: code }, onClick: () => { ctx.setCountry(code); opened.close(); } }, t(key));
    opened = ctx.sheet({
      title: t("talk.care.title"),
      name: "care",
      body: [el("p", { text: t("talk.care.why") }), el("div", { class: "stack" }, option("JO", "talk.care.optJO"), option("OTHER", "talk.care.optOTHER"), option("", "talk.care.optNone"))]
    });
  }

  /* ───────────── the whole conversation, and the notice before a live one ───────────── */

  function openTranscript() {
    const turns = (state.turns || []).slice();
    const list = el("div", { class: "log" });
    if (!turns.length) list.appendChild(el("p", { text: t("talk.transcriptEmpty") }));
    for (const turn of turns) {
      if (turn.role === "user") {
        list.appendChild(el("div", { class: "log__turn log__turn--user" }, el("span", { class: "log__who", text: t("talk.you") }), el("p", { class: "log__text", text: turn.text || "", dir: "auto" })));
        continue;
      }
      const box = el("div", { class: "log__turn log__turn--salma", dataset: { kind: turn.kind || "answer" } }, el("span", { class: "log__who", text: L(config.salma.name) }));
      if (turn.lead) box.appendChild(el("p", { class: "log__lead", text: turn.lead, dir: "auto" }));
      box.appendChild(el("p", { class: "log__text", text: turn.text || "", dir: "auto", lang: turn.lang || ctx.lang() }));
      if (turn.pending && (!config.review || config.review.health !== "reviewed")) box.appendChild(el("span", { class: "pill pill--pending", text: t("talk.pending") }));
      if (turn.nextStep) box.appendChild(el("p", { class: "answer__step", dir: "auto" }, el("b", { text: t("talk.nextStep") }), stepParts(turn.nextStep)));
      box.appendChild(ctx.sourceChips(turn.sources || []));
      list.appendChild(box);
    }
    ctx.sheet({ title: t("talk.transcript"), body: list, name: "transcript" });
  }

  function openConsent(request) {
    let answered = false;
    let opened = null;
    const reply = (yes) => {
      if (answered) return;
      answered = true;
      try { (yes ? request.accept : request.decline)(); } catch (e) { /* the device answer follows */ }
      if (opened) opened.close("answered");
    };
    const inJordan = state.country === "JO";
    opened = ctx.sheet({
      title: t("consent.title"),
      name: "consent",
      body: el("ul", { class: "stack" },
        el("li", { text: t("consent.1") }), el("li", { text: t("consent.2") }), el("li", { text: t("consent.3") }), el("li", { text: t(inJordan ? "consent.4JO" : "consent.4") })),
      actions: [
        el("button", { class: "btn btn--primary", type: "button", dataset: { act: "consent-yes" }, onClick: () => reply(true) }, t("consent.yes")),
        el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "consent-no" }, onClick: () => reply(false) }, t("consent.no"))
      ],
      onClose: () => reply(false)
    });
  }

  /* ───────────── typing and speaking ───────────── */

  function beforeAsk() {
    hideClosing();
    if (!settled) settle();
    try { window.scrollTo({ top: 0, behavior: env.reducedMotion ? "auto" : "smooth" }); } catch (e) { window.scrollTo(0, 0); }
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    sendBtn.disabled = true;
    beforeAsk();
    Promise.resolve().then(() => convo.ask(text, { via: "text" })).catch(() => {});
  });
  input.addEventListener("input", () => { sendBtn.disabled = !input.value.trim(); });
  micBtn.addEventListener("click", () => {
    // Called straight from the tap, with nothing awaited first: browsers allow the microphone only that way.
    if ((state.voice || "off") === "off") { hideClosing(); convo.startListening(); if (!settled) settle(); }
    else convo.stopListening();
  });

  /* ───────────── events from the conversation ───────────── */

  function syncTurns() {
    const turns = state.turns || [];
    let salma = null, user = null, count = 0;
    for (const turn of turns) {
      if (turn.role === "user") { user = turn; count++; }
      else salma = turn;
    }
    latest = salma;
    lastUser = user;
    asked = Math.max(count, 0);
  }

  offs.push(convo.on("state", (next) => {
    const hadTurns = (state.turns || []).length;
    state = next || {};
    if (hadTurns && !(state.turns || []).length) { latest = null; lastUser = null; partial = null; heard = null; emergency = null; clarify = null; suggested = null; asked = 0; paintAll(); return; }
    paintState();
    if (!suggested) paintChips();
  }));
  offs.push(convo.on("turn", (turn) => {
    if (!turn) return;
    if (turn.role === "user") {
      lastUser = turn; asked++; partial = null; heard = null; emergency = null; clarify = null;
      hideClosing();
      if (!settled) settle();
      paintEmergency(); paintAsked(); paintDock();
      return;
    }
    latest = turn;
    if (turn.done && partial && partial.id === turn.id) partial = null;
    paintAnswer();
  }));
  offs.push(convo.on("partial", (part) => {
    if (!part) return;
    partial = { id: part.id, text: part.text || "" };
    if (latest && latest.id !== part.id && latest.done) latest = null;
    paintAnswer();
  }));
  offs.push(convo.on("heard", (said) => { heard = said && said.text ? { text: said.text, final: !!said.final } : null; paintAsked(); }));
  offs.push(convo.on("emergency", (alarm) => {
    emergency = alarm || null;
    paintEmergency();
    paintAnswer();
    if (emergency) window.scrollTo(0, 0);
  }));
  offs.push(convo.on("clarify", (ask) => { clarify = ask || null; paintAnswer(); }));
  offs.push(convo.on("consent", (request) => { if (request && typeof request.accept === "function") openConsent(request); }));
  offs.push(convo.on("suggest", (list) => { suggested = Array.isArray(list) && list.length ? list : null; paintChips(); }));
  offs.push(convo.on("notice", (note) => {
    if (!note) return;
    if (note.code === "session-ended") showClosing();
    // A schedule answer depends on where care is received: the place-of-care button asks for attention, nothing more.
    if (note.code === "country") { careBtn.classList.add("is-nudge"); window.setTimeout(() => careBtn.classList.remove("is-nudge"), 6000); }
  }));

  function paintAll() {
    labels();
    paintState();
    paintDock();
    paintEmergency();
    paintAsked();
    paintAnswer();
    paintChips();
  }

  function greetIfEmpty() {
    if (!(state.turns || []).length) { try { convo.greet(); } catch (e) { /* the screen still works by typing */ } }
  }

  /* ───────────── start ───────────── */

  syncTurns();
  paintAll();
  greetIfEmpty();
  loadAvatar();

  return {
    show() {
      visible = true;
      if (avatar && typeof avatar.resume === "function") { try { avatar.resume(); } catch (e) { /* she stays still */ } }
      resizeAvatar();
      if (pendingGesture && avatar) { const name = pendingGesture; pendingGesture = ""; window.setTimeout(() => gesture(name), 300); }
    },
    hide() {
      visible = false;
      if (avatar && typeof avatar.pause === "function") { try { avatar.pause(); } catch (e) { /* nothing to pause */ } }
    },
    onLang(lang) {
      aboutShown = null;
      suggested = null;
      // Only her greeting so far: it is said again in the new language, and what the person chose stays.
      const onlyGreeting = (state.turns || []).every((turn) => turn.role !== "user");
      if (onlyGreeting && (state.turns || []).length) {
        const keep = { country: state.country || "", about: state.about || "" };
        ctx.quietly(() => {
          try { convo.clear(); } catch (e) { /* the old greeting stays */ }
          try { convo.setCountry(keep.country); if (typeof convo.setAbout === "function") convo.setAbout(keep.about); } catch (e) { /* asked again later */ }
        });
        latest = null; partial = null; emergency = null; clarify = null;
      }
      state = convo.state || state;
      paintAll();
      if (onlyGreeting) greetIfEmpty();
      return lang;
    },
    reset() {
      latest = null; lastUser = null; partial = null; heard = null; emergency = null; clarify = null; suggested = null; asked = 0; announced = "";
      hideClosing();
      state = convo.state || state;
      paintAll();
      greetIfEmpty();
    },
    beforeAsk,
    gesture,
    unmount() {
      window.clearTimeout(settleTimer);
      for (const off of offs) { try { if (typeof off === "function") off(); } catch (e) { /* already gone */ } }
      try { convo.setAvatar(null); } catch (e) { /* nothing attached */ }
      if (avatar && typeof avatar.destroy === "function") { try { avatar.destroy(); } catch (e) { /* already gone */ } }
      root.replaceChildren();
    }
  };
}
