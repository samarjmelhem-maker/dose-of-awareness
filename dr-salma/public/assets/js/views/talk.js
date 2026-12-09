// Dr Salma: the conversation screen (the main screen of the app).
// What it does: shows her in the consultation window, writes her words under her as she speaks, and gives each
// finished answer its record card with the "Source" tab. It also holds the danger banner, the notice shown before a
// live conversation, the question buttons, the text box and the microphone.
// It never decides what she says: every word comes from the conversation part through its events.
// Her drawn (2D) form is on screen at once and is her everyday form. The 3D form is fetched only for a moment that
// earns it: her entrance on a first visit when the device can afford it, a big moment (a finished rumour game, a
// completed checklist, the closing wave), or when the person presses "3D". The character part itself decides when
// 3D is affordable, follows the finger, answers a tap and rests her; this screen only tells it what is happening:
// a question arrived, the conversation rests, a moment is due.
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

// A fact may open with a bare verdict ("True.", «صحيح.»); the short form skips it and takes the next sentence.
const VERDICT_ONLY = /^(?:(?:this|that|it) is |it's )?(?:true|partly(?: true)?|false|correct|not true|right|wrong)[.!]?$|^(?:هذا |هذه )?(?:صحيح|صحيحة|خطأ|غير صحيح|صحيح جزئيًا|صحيح جزئيا|صحيح جزئياً)[.!]?$/i;

export function mount(root, ctx) {
  const { el, icon, t, L, config, store, env } = ctx;
  const convo = ctx.convo;
  const offs = [];
  const avatarPlan = Object.assign({ first: "3d", then: "2d", backTo2dMs: 20000, moments: true }, (config.salma && config.salma.avatar) || {});
  const only2d = avatarPlan.first === "2d" && avatarPlan.then === "2d";
  const stay3d = !only2d && avatarPlan.then === "3d";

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
  let can3d = false;        // this device can draw her 3D form
  let entering = false;     // her first appearance is still to come, or is playing
  let presenceDue = false;  // she has loaded while this screen was hidden: her first appearance waits for it
  let gone = false;         // this screen was closed
  let closing = false;      // the closing summary card is showing
  let wasInCall = false;
  let wasBusy = false;
  let avatar = null;
  let linked = false;       // the conversation drives her (her state, her mouth, her gestures)
  let visible = true;
  let pending = null;       // a reaction asked for before she was there: { gesture } or { moment }
  let settleTimer = 0;
  let announced = "";
  let announcedText = "";

  /* ───────────── the parts of the screen ───────────── */

  const avatarHost = el("div", { class: "stage__avatar" });
  const holder = el("div", { class: "stage__ph", "aria-hidden": "true" }, placeholderFigure());
  const liveChip = el("span", { class: "stage__live" });
  const mode3d = el("button", { type: "button", text: "3D", dataset: { mode: "3d" }, onClick: () => chooseMode("3d") });
  const mode2d = el("button", { type: "button", text: "2D", dataset: { mode: "2d" }, onClick: () => chooseMode("2d") });
  const modeSeg = el("div", { class: "seg", role: "group", hidden: true }, mode3d, mode2d);
  const soundBtn = el("button", { class: "stage__btn", type: "button", hidden: true, dataset: { act: "sound" }, onClick: () => ctx.setSound(!state.sound) });
  const whoName = el("h1", { class: "who__name" });
  const whoRole = el("p", { class: "who__role" });
  const who = el("header", { class: "who" }, whoName, whoRole);
  const stage = el("div", { class: "stage", role: "group" },
    el("div", { class: "stage__arch" }), el("div", { class: "stage__sill" }),
    holder, avatarHost, liveChip,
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
  const heading = el("h2", { class: "answer__title", dir: "auto", hidden: true });
  const words = el("p", { class: "answer__text", dir: "auto" });
  // A rumour correction is laid out in the campaign's order: the fact first and large, then the rumour with a warning
  // mark, why, the fact again in a few words; the step, the sources and the review stamp follow in the foot.
  const correction = el("div", { class: "rcard", hidden: true });
  const foot = el("div", { class: "answer__foot" });
  const answer = el("article", { class: "answer tabcard no-tab", hidden: true }, tabBtn, el("div", { class: "answer__words" }, heading, lead, words, correction), foot);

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
    // Her control (a tap, Enter or Space makes her react) carries her name in the language of the page.
    if (avatar && typeof avatar.setLabel === "function") avatar.setLabel(t("talk.avatarControl"));
    stage.setAttribute("aria-label", t("talk.stageLabel"));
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
  const keptMode = () => { if (only2d) return ""; const kept = store.get("avatarMode", null); return kept === "3d" || kept === "2d" ? kept : ""; };
  const firstVisit = !store.get("met", false);
  const wide = () => { try { return window.matchMedia("(min-width: 900px)").matches; } catch (e) { return false; } };

  // Her entrance belongs to a first visit: she is given the whole window for it, then settles.
  function entrancePlanned() {
    if (only2d || avatarPlan.first !== "3d" || env.reducedMotion || !firstVisit || keptMode()) return false;
    return (state.turns || []).every((turn) => turn.role !== "user");
  }

  function paintDock() {
    const mode = currentMode();
    // Large for her entrance, smaller once a question was asked so that the answer has room. A big moment in 3D
    // does not change the size of her window: nothing on the page moves for it.
    const chose3d = !!avatar && avatar.choice === "3d";
    const dock = entering ? "full" : (asked > 0 && !chose3d ? "docked" : "mid");
    if (screen.dataset.dock !== dock) {
      screen.dataset.dock = dock;
      window.setTimeout(resizeAvatar, 620);
    }
    screen.dataset.form = mode;
    const pressed = avatar && avatar.choice ? avatar.choice : mode;
    mode3d.setAttribute("aria-pressed", String(pressed === "3d"));
    mode2d.setAttribute("aria-pressed", String(pressed !== "3d"));
  }
  function resizeAvatar() {
    if (avatar && typeof avatar.resize === "function") { try { avatar.resize(); } catch (e) { /* she keeps her size */ } }
  }

  // From now on the conversation drives her: her state, her mouth and her gestures while she speaks.
  // Her reactions never hold back the words. What the conversation asks of her (a pose, a gesture, a face, her
  // mouth) is done right after the next picture of the page, in the order it was asked.
  const lateCalls = [];
  let lateDue = false;
  function afterPaint(fn) {
    lateCalls.push(fn);
    if (lateDue) return;
    lateDue = true;
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      lateDue = false;
      for (const call of lateCalls.splice(0)) { try { call(); } catch (e) { /* one reaction less */ } }
    };
    window.requestAnimationFrame(() => window.setTimeout(go, 0));
    window.setTimeout(go, 200); // a page that is not being drawn (a hidden tab) still gets them
  }
  function link() {
    if (linked || !avatar) return;
    linked = true;
    const body = avatar;
    const later = (name) => (...args) => { afterPaint(() => { if (!gone && typeof body[name] === "function") body[name](...args); }); };
    const mouth = (name) => (...args) => { afterPaint(() => { if (!gone && body.speak && typeof body.speak[name] === "function") body.speak[name](...args); }); };
    const calm = {
      setState: later("setState"), gesture: later("gesture"), setExpression: later("setExpression"), autoGesture: later("autoGesture"),
      speak: { fromText: mouth("fromText"), fromFrequency: mouth("fromFrequency"), fromLevel: mouth("fromLevel"), hold: mouth("hold"), stop: mouth("stop") }
    };
    try { convo.setAvatar(calm); } catch (e) { /* she still shows */ }
  }

  // The conversation rests, or a question has come: she takes her everyday form and her window makes room.
  // With "soon" her window changes size one picture later: the words that were just written are drawn first.
  function settle(soon) {
    window.clearTimeout(settleTimer);
    entering = false;
    link();
    const rest = () => {
      if (gone) return;
      if (avatar && typeof avatar.settle === "function") { try { Promise.resolve(avatar.settle()).catch(() => {}); } catch (e) { /* she stays as she is */ } }
      paintDock();
    };
    if (soon) afterPaint(rest); else rest();
  }

  // The 3D / 2D switch: the person's own choice, remembered on this device.
  function chooseMode(mode) {
    if (!avatar || typeof avatar.setMode !== "function") return;
    window.clearTimeout(settleTimer);
    entering = false;
    link();
    store.set("avatarMode", mode);
    let asked3d = null;
    try { asked3d = avatar.setMode(mode); } catch (e) { asked3d = null; }
    Promise.resolve(asked3d).catch(() => {}).then(() => {
      if (gone || !avatar) return;
      // 3D cannot be drawn here after all: she stays drawn and the switch is taken away
      if (mode === "3d" && avatar.mode !== "3d") { can3d = false; modeSeg.hidden = true; store.remove("avatarMode"); }
      paintDock();
    });
    paintDock();
  }

  // Her first appearance on a first visit. The knowledge is fetched before her 3D form, so that an early question is
  // not kept waiting by it; the drawn form holds the stage meanwhile.
  async function playEntrance() {
    try { if (typeof ctx.whenLoaded === "function") await ctx.whenLoaded(); } catch (e) { /* she appears anyway */ }
    if (gone || !avatar) return;
    store.set("met", true);
    if (!entering) return; // a question came first
    let shown = "2d";
    if (typeof avatar.entrance === "function") { try { shown = await avatar.entrance(); } catch (e) { shown = "2d"; } }
    if (gone || !entering) return;
    paintDock();
    // Her greeting takes a few seconds to read; then she settles so that the conversation has room.
    settleTimer = window.setTimeout(settle, shown === "3d" ? 4200 : 2600);
  }

  // The first time she is seen on this screen.
  function appear() {
    presenceDue = false;
    if (!avatar) return;
    if (entering) { playEntrance(); return; }
    link();
    paintDock();
    const after = typeof ctx.whenLoaded === "function" ? ctx.whenLoaded() : Promise.resolve();
    Promise.resolve(after).catch(() => {}).then(() => {
      if (gone || !avatar) return;
      // the form the person chose on an earlier visit (asked for only now, after the first screen and the knowledge)
      if (keptMode() === "3d" && can3d && avatar.mode !== "3d") { try { Promise.resolve(avatar.setMode("3d")).catch(() => {}).then(paintDock); } catch (e) { /* she stays drawn */ } }
      // a first visit that began on another screen: she was not seen arriving, so she welcomes the person now
      else if (firstVisit && !store.get("met", false) && asked === 0) { store.set("met", true); moment("welcome"); }
    });
  }

  // "figureFiles" settles when the files of her figure have arrived (or could not be fetched): from then on the
  // network is free for the knowledge, while her figure is put together.
  let figureFilesIn = () => {};
  const figureFiles = new Promise((resolve) => { figureFilesIn = resolve; });
  async function loadAvatar() {
    let made = null;
    try {
      const mod = await import("../avatar/index.js").finally(() => figureFilesIn());
      const back = Number(avatarPlan.backTo2dMs);
      const policy = {
        // 3D by itself only for the entrance of a first visit (or always, when the settings keep her in 3D)
        first: !only2d && avatarPlan.first === "3d" && (stay3d || entering) ? "3d" : "2d",
        then: stay3d ? "3d" : "2d",
        backTo2dMs: Number.isFinite(back) && back >= 0 ? back : 20000,
        moments: !only2d && avatarPlan.moments !== false,
        // a device that was found too slow for 3D keeps the drawn form ("2D on this device")
        allow3d: !only2d && !store.get("avatarSlow", false),
        // her 3D form is never fetched with the first screen: only when her entrance or a moment asks for it
        preload: false
      };
      if (Number.isFinite(Number(avatarPlan.waitMs)) && avatarPlan.waitMs !== undefined) policy.waitMs = Number(avatarPlan.waitMs);
      made = await mod.createAvatar(avatarHost, {
        lang: ctx.lang(), reducedMotion: !!env.reducedMotion, quality: "auto",
        look: (config.salma && config.salma.look) || {}, modelUrl: (config.salma && config.salma.modelUrl) || "",
        label: t("talk.avatarControl"), policy,
        choice: keptMode() === "2d" ? "2d" : null,
        interactive: true, habits: true,
        pointTo: wide() ? "up" : "down" // on a phone her answer is written under her
      });
    } catch (e) { made = null; }
    if (gone) { if (made && typeof made.destroy === "function") { try { made.destroy(); } catch (e) { /* already gone */ } } return; }
    if (!made) { entering = false; stage.classList.add("no-avatar"); avatarHost.setAttribute("role", "img"); avatarHost.setAttribute("aria-label", t("talk.stageLabel")); paintDock(); return; }
    avatar = made;
    stage.classList.add("has-avatar");
    if (typeof avatar.onMode === "function") {
      try {
        offs.push(avatar.onMode((mode, how) => {
          if (how && how.by === "person") store.set("avatarMode", mode);
          paintDock();
        }));
      } catch (e) { /* the switch still works */ }
    }
    // The character part measures how well this device draws 3D. When it gives up, that is remembered: from the next
    // visit on she keeps the drawn form here by herself (the person can still press "3D").
    if (typeof avatar.onQuality === "function") {
      try {
        offs.push(avatar.onQuality((report) => {
          if (!report) return;
          if (report.fellBack || (report.level === "2d" && report.reason === "slow-frames")) store.set("avatarSlow", true);
          if (report.reason === "unavailable" || avatar.isWebGL === false) { can3d = false; modeSeg.hidden = true; }
          paintDock();
        }));
      } catch (e) { /* she still shows */ }
    }
    can3d = !only2d && typeof avatar.setMode === "function" && avatar.isWebGL !== false;
    modeSeg.hidden = !can3d;
    if (!entering) link();
    paintDock();
    if ("ResizeObserver" in window) {
      const watch = new ResizeObserver(() => resizeAvatar());
      watch.observe(avatarHost);
      offs.push(() => watch.disconnect());
    }
    if (!visible || document.hidden) {
      presenceDue = true;
      if (!visible && typeof avatar.pause === "function") avatar.pause();
    } else appear();
    if (pending) { const due = pending; pending = null; if (due.moment) moment(due.moment); else gesture(due.gesture); }
  }

  const onHidden = () => { if (!document.hidden && visible && presenceDue) appear(); };
  document.addEventListener("visibilitychange", onHidden);
  offs.push(() => document.removeEventListener("visibilitychange", onHidden));

  // A reaction asked for while another screen is open: she shows in a small round window above the tab bar for as
  // long as it takes, then goes back to her own window. Nothing there can be pressed or focused.
  const peekBox = el("div", { class: "peek", hidden: true });
  peekBox.inert = true;
  peekBox.setAttribute("aria-hidden", "true");
  let peeking = false;
  let peekTimer = 0;
  let peekSeq = 0;
  function peek(play, hold) {
    if (!avatar || gone) return;
    window.clearTimeout(peekTimer);
    const run = ++peekSeq;
    if (!peeking) {
      peeking = true;
      if (!peekBox.parentNode) document.body.appendChild(peekBox);
      peekBox.hidden = false;
      peekBox.appendChild(avatarHost);
      try { avatar.resume(); } catch (e) { /* she stays still */ }
      resizeAvatar();
      window.requestAnimationFrame(() => { if (peeking) peekBox.classList.add("is-on"); });
      // she is given a moment to be in view before she moves
      window.setTimeout(() => { if (peeking && run === peekSeq) play(); }, 320);
    } else play();
    peekTimer = window.setTimeout(() => endPeek(false), hold);
  }
  function endPeek(atOnce) {
    window.clearTimeout(peekTimer);
    if (!peeking) return;
    peeking = false;
    peekSeq++;
    peekBox.classList.remove("is-on");
    const back = () => {
      if (peeking || gone) return;
      stage.insertBefore(avatarHost, liveChip);
      peekBox.hidden = true;
      if (!visible && avatar && typeof avatar.pause === "function") { try { avatar.pause(); } catch (e) { /* nothing to pause */ } }
      resizeAvatar();
    };
    if (atOnce) back(); else window.setTimeout(back, 260);
  }
  offs.push(() => { window.clearTimeout(peekTimer); peekBox.remove(); });

  // One of her gestures, asked for by a screen (a nod for a fact, a shake of the head for a rumour).
  function gesture(name) {
    if (!name) return;
    if (!avatar) { pending = { gesture: name }; return; }
    const play = () => { try { avatar.gesture(name); } catch (e) { /* no gesture */ } };
    if (visible) play(); else peek(play, 2900);
  }
  // A big moment: "celebrate", "farewell" or "welcome". The character part brings 3D back for it when the device can
  // afford it, and plays the same gesture in the drawn form when not.
  function moment(name) {
    if (!name) return;
    if (!avatar) { pending = { moment: name }; return; }
    const play = () => {
      try {
        if (typeof avatar.moment === "function") Promise.resolve(avatar.moment(name)).catch(() => {});
        else avatar.gesture(name === "celebrate" ? "celebrate" : "wave");
      } catch (e) { /* no gesture */ }
    };
    if (visible) play(); else peek(play, 4300);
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
    // The conversation rests (her answer is written and nothing is being said): she takes her everyday form again.
    const busyNow = !!state.busy || voice !== "off";
    if (wasBusy && !busyNow && avatar && !entering && typeof avatar.settle === "function") { try { Promise.resolve(avatar.settle()).catch(() => {}); } catch (e) { /* she stays as she is */ } }
    wasBusy = busyNow;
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
    if (!closing) moment("farewell"); // her closing wave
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
    // (a part that does not apply is left out: an empty place here would be written as a word)
    const parts = [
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
      reply.pending && reviewPending("health") ? el("span", { class: "pill pill--pending", text: t("talk.pending") }) : null,
      chipsOf(reply.sources || [])
    ];
    banner.replaceChildren(...parts.filter(Boolean));
  }

  /* ───────────── her words and the record card ───────────── */

  // One chip for each authority; the full list opens from any of them.
  function chipsOf(ids) {
    return typeof ctx.sourceChipsFolded === "function" ? ctx.sourceChipsFolded(ids) : ctx.sourceChips(ids);
  }
  const reviewPending = (part) => !(config.review && config.review[part] === "reviewed");
  // Is this answer still waiting for the specialists? A health-library answer while that library is under review, or
  // a vaccine answer until the specialists sign it (in config.js, or for this one answer on the campaign server).
  function awaiting(turn) {
    if (!turn || turn.role === "user") return false;
    return !!((turn.pending && reviewPending("health")) || turn.awaiting);
  }
  // Small honest labels under an answer.
  function notesFor(turn) {
    const notes = [];
    if (awaiting(turn)) notes.push(el("span", { class: "pill pill--pending", text: t("talk.pending") }));
    if (turn.arDraft) notes.push(el("span", { class: "pill pill--pending", dataset: { note: "draft" }, text: t("talk.arDraft") }));
    if (["server", "artifact", "live"].includes(turn.engine) && ["answer", "bridge"].includes(turn.kind)) notes.push(el("span", { class: "pill", dataset: { note: "ai" }, text: t("talk.byAI") }));
    return notes.length ? el("div", { class: "answer__notes" }, notes) : null;
  }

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

  // Her answer is painted in two steps. The words come first, at once. What surrounds them (the sources, the next
  // step, the follow-up questions, the reading aloud for a screen reader) follows one picture later, once for
  // however many changes arrived in between. The card says data-done="true" only when all of it is there.
  let restDue = false;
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
    const id = (turn && turn.id) || (partial && partial.id) || "";
    answer.dataset.kind = (turn && turn.kind) || "answer";
    answer.dataset.engine = (turn && turn.engine) || "";
    if (!done || answer.dataset.turn !== id) answer.dataset.done = "false";
    answer.dataset.turn = id;
    const turnLang = (turn && turn.lang) || ctx.lang();
    words.lang = turnLang;
    lead.lang = turnLang;

    const leadText = turn && turn.lead ? String(turn.lead) : "";
    lead.hidden = !leadText;
    if (lead.textContent !== leadText) lead.textContent = leadText;
    const titleText = turn && turn.title ? String(turn.title) : "";
    heading.hidden = !titleText;
    heading.lang = turnLang;
    if (heading.textContent !== titleText) heading.textContent = titleText;
    if (words.textContent !== text) words.textContent = text || "";
    paintCorrection(done && turn && turn.rumour ? turn : null, turnLang);

    if (first) { first = false; paintAnswerRest(); return; }
    if (restDue) return;
    restDue = true;
    afterPaint(() => { restDue = false; if (!gone) paintAnswerRest(); });
  }
  let first = true; // the screen's very first picture is painted whole

  // The first sentence of a text (the "fact again, in a few words").
  function firstSentence(text) {
    let clean = String(text || "").replace(/\s+/g, " ").trim();
    let match = /^.+?[.!؟?](?=\s|$)/.exec(clean);
    if (match && match[0].length < 26 && VERDICT_ONLY.test(match[0].trim()) && clean.length > match[0].length) {
      clean = clean.slice(match[0].length).trim();
      match = /^.+?[.!؟?](?=\s|$)/.exec(clean);
    }
    return match ? match[0] : clean;
  }
  let correctionFor = "";
  function paintCorrection(turn, turnLang) {
    const item = turn && turn.rumour && String(turn.rumour.fact || "").trim() ? turn.rumour : null;
    answer.classList.toggle("answer--rumour", !!item);
    words.hidden = !!item;
    correction.hidden = !item;
    if (!item) { correction.replaceChildren(); correctionFor = ""; return; }
    const key = turn.id + "|" + turnLang;
    if (correctionFor === key) return;
    correctionFor = key;
    const verdict = ["rumour", "partly", "fact"].includes(item.verdict) ? item.verdict : "rumour";
    correction.dataset.verdict = verdict;
    correction.lang = turnLang;
    const again = verdict !== "fact" ? firstSentence(item.fact) : "";
    correction.replaceChildren(...[
      el("p", { class: "rcard__label" }, icon("check"), el("span", { text: t("talk.rumour.fact") })),
      el("p", { class: "rcard__fact", dir: "auto", text: item.fact }),
      item.statement ? el("div", { class: "rcard__said", dataset: { verdict } },
        el("p", { class: "rcard__saidLabel" }, icon(verdict === "fact" ? "check" : "alert"), el("span", { text: t("talk.rumour.said." + verdict) })),
        el("p", { class: "rcard__statement", dir: "auto", text: item.statement })) : null,
      item.why ? el("h3", { class: "rcard__whyH", text: t("talk.rumour.why." + verdict) }) : null,
      item.why ? el("p", { class: "rcard__why", dir: "auto", text: item.why }) : null,
      again && again !== item.fact.trim() && item.why ? el("p", { class: "rcard__again", dir: "auto" }, el("b", { text: t("talk.rumour.again") }), " ", again) : null
    ].filter(Boolean)); // the browser would write a missing part as the word "null"
  }

  // The name of the first source of an answer, for the text that is shared.
  function sourceName(ids) {
    for (const id of ids || []) {
      const found = typeof ctx.findSource === "function" ? ctx.findSource(id) : null;
      if (found && (found.who || found.title)) return found.who || found.title;
    }
    return "";
  }
  function shareTurn(turn) {
    if (typeof ctx.share !== "function" || !turn) return;
    const source = sourceName(turn.sources);
    if (turn.rumour) {
      ctx.share({ kind: "rumour", id: turn.rumour.id, title: t("talk.rumour.fact"), rumour: turn.rumour, source });
      return;
    }
    const cardId = (turn.cardIds || [])[0] || "";
    const topicId = !cardId ? (turn.topicIds || [])[0] || "" : "";
    ctx.share({ kind: cardId ? "card" : topicId ? "topic" : "app", id: cardId || topicId, title: L(config.salma.name), text: turn.text || "", brief: true, source });
  }
  // Her colleague's field: a short line, and inside the merged app a button to his room. On her own she gives the line
  // that the subject is outside her field, with no button.
  function handoverRow(turn) {
    const given = turn && turn.handover;
    if (!given || turn.kind === "emergency" || turn.kind === "urgent") return null;
    const links = typeof ctx.appLinks === "function" ? ctx.appLinks() : null;
    const withButton = !!(links && links.omar && given.to === "omar");
    const line = withButton ? given.line : (given.alone || "");
    if (!String(line || "").trim()) return null;
    return el("div", { class: "handover", dataset: { to: given.to || "", button: String(withButton) } },
      el("p", { class: "handover__line", dir: "auto", text: line }),
      withButton ? el("a", { class: "btn handover__go", href: links.omar, dataset: { act: "handover" } }, icon("swap"), t("talk.handover.go")) : null);
  }
  function paintAnswerRest() {
    const turn = latest;
    const live = partial && (!turn || partial.id === turn.id || !turn.done);
    if (answer.hidden || (!turn && !live)) return;
    const done = !!(turn && turn.done) && !(live && partial.id !== (turn && turn.id));
    const leadText = turn && turn.lead ? String(turn.lead) : "";
    answer.dataset.done = String(done);

    const sources = done && turn ? (turn.sources || []) : [];
    const chips = chipsOf(sources);
    const count = (chips.dataset.all ? chips.dataset.all.split(" ").filter(Boolean).length : 0) || chips.querySelectorAll(".src").length;
    tabBtn.hidden = !count;
    tabCount.textContent = String(count);
    answer.classList.toggle("no-tab", !count);

    const parts = [];
    const notes = done ? notesFor(turn) : null;
    const step = done && turn.nextStep ? el("p", { class: "answer__step", dir: "auto" }, el("b", { text: t("talk.nextStep") }), stepParts(turn.nextStep)) : null;
    if (done && turn.rumour) {
      // a correction: one step, then the sources, then the review stamp
      if (step) parts.push(step);
      if (count) parts.push(chips);
      if (notes) parts.push(notes);
    } else {
      if (notes) parts.push(notes);
      if (count && turn.inferred) parts.push(el("p", { class: "answer__hint", text: t("talk.inferred") }));
      if (count) parts.push(chips);
      if (step) parts.push(step);
    }
    const hand = done ? handoverRow(turn) : null;
    // when she has no reviewed answer and the subject is her colleague's, the hand-over comes first and is not shared
    const handFirst = !!(hand && !turn.rumour && !(turn.cardIds || []).length && !(turn.topicIds || []).length);
    if (hand && handFirst) parts.unshift(hand);
    else if (hand) parts.push(hand);
    const helped = done ? helpfulRow(turn) : null;
    if (helped) parts.push(helped);
    // her answers can be shared (the first sentences and the name of the source); a correction leads with its fact
    if (done && turn && !handFirst && ["answer", "bridge"].includes(turn.kind) && (count || turn.rumour) && typeof ctx.share === "function") {
      parts.push(el("div", { class: "answer__share" },
        el("button", { class: "linkbtn answer__shareBtn", type: "button", dataset: { act: "share-answer" }, "aria-label": t("talk.shareAnswer"), onClick: () => shareTurn(turn) }, icon("share"), el("span", { text: t("talk.share") }))));
    }
    foot.replaceChildren(...parts);

    paintFollow(done ? turn : null);
    paintClarify(done ? turn : null);
    paintChips();

    if (done && turn.id !== announced) {
      announced = turn.id;
      // (her greeting is written again, word for word, when the conversation part arrives: it is read out once)
      const spoken = [leadText, turn.text].filter(Boolean).join(" ");
      if (screen.dataset.call !== "on" && !state.sound && spoken !== announcedText) ctx.announce(spoken);
      announcedText = spoken;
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
    const kind = item.videoId ? "video" : item.rumourId ? "rumour" : item.route ? "route" : "";
    return el("button", { class: "chip", type: "button", dir: "auto", dataset: { from: where, kind }, onClick: () => pick(item, where) },
      kind === "video" ? icon("play") : null, label);
  }
  function pick(item, where) {
    // a related film opens its own screen; a related rumour is answered as a correction
    if (item.videoId && typeof ctx.openVideo === "function") { ctx.openVideo(item.videoId); return; }
    if (item.rumourId) { ctx.ask({ rumourId: item.rumourId, text: item.label || item.text }); return; }
    if (item.route) { ctx.go(item.route); return; }
    if (item.topicId && where === "follow" && !item.text) { ctx.go("topic-" + item.topicId); return; }
    if (item.cardId) { ctx.ask({ cardId: item.cardId, text: item.text || item.label }); return; }
    if (item.topicId) { ctx.ask({ topicId: item.topicId, sectionKey: item.sectionKey, text: item.text || item.label }); return; }
    ctx.ask(item.text || item.label);
  }

  const keyOf = (item) => String((item && (item.cardId || item.topicId || item.videoId || item.rumourId || item.route || item.label || item.text)) || "");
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
    return [1, 2, 3, 4, 5].map((n) => ({ label: t("talk.starter." + n), text: t("talk.starter." + n) }));
  }
  // The opening row shows what she can talk about, not only vaccines: when the health library has topics and the
  // row holds none, two of them (pregnancy care first, then women's health) take the last places.
  const TOPIC_ORDER = { "": ["pregnancy", "gyn", "diseases", "medicines"], self: ["gyn", "pregnancy"], pregnant: ["pregnancy", "medicines"], child: ["children", "children", "diseases"], elder: ["diseases"] };
  function widen(list) {
    const topics = list.filter((item) => item.topicId);
    const cards = list.filter((item) => !item.topicId);
    const room = 5;
    // "My child" leans the row towards child care: two of its topics
    const want = (state.about || "") === "" || state.about === "child" ? 2 : 1;
    if (!topics.length) {
      const lang = ctx.lang();
      const all = (ctx.health && ctx.health.topics) || [];
      for (const group of TOPIC_ORDER[state.about || ""] || TOPIC_ORDER[""]) {
        if (topics.length >= want) break;
        const topic = all.find((item) => item.group === group && item.title && item.title[lang] && !topics.some((have) => have.topicId === item.id));
        if (topic) topics.push({ label: topic.title[lang], topicId: topic.id });
      }
    }
    const kept = topics.slice(0, 2);
    return cards.slice(0, room - kept.length).concat(kept);
  }
  // The row is painted once for however many changes of the conversation arrive in one go, after the words.
  let chipsDue = false;
  function chipsSoon() {
    if (chipsDue) return;
    chipsDue = true;
    afterPaint(() => { chipsDue = false; if (!gone) paintChips(); });
  }
  function paintChips() {
    // The knowledge is still on its way: the row keeps its place with three quiet outlines, so nothing jumps later.
    if (convo.loaded === false && convo.ready !== false && !(suggested && suggested.length)) {
      chipsGroup.hidden = false;
      chipsRow.setAttribute("aria-busy", "true");
      chipsRow.replaceChildren(...[0, 1, 2].map(() => el("span", { class: "chip chip--wait", "aria-hidden": "true" })));
      return;
    }
    chipsRow.removeAttribute("aria-busy");
    const shown = new Set(followList(latest).map(keyOf));
    let list = (suggested || []).filter((item) => !shown.has(keyOf(item)));
    let opening = asked === 0;
    if (!list.length) { list = starterChips().filter((item) => !shown.has(keyOf(item))); opening = true; }
    list = opening ? widen(list) : list.slice(0, 5);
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
      if (turn.title) box.appendChild(el("p", { class: "log__lead", text: turn.title, dir: "auto" }));
      if (turn.lead) box.appendChild(el("p", { class: "log__lead", text: turn.lead, dir: "auto" }));
      box.appendChild(el("p", { class: "log__text", text: turn.text || "", dir: "auto", lang: turn.lang || ctx.lang() }));
      const notes = notesFor(turn);
      if (notes) box.appendChild(notes);
      if (turn.nextStep) box.appendChild(el("p", { class: "answer__step", dir: "auto" }, el("b", { text: t("talk.nextStep") }), stepParts(turn.nextStep)));
      box.appendChild(chipsOf(turn.sources || []));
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
    // The conversation part words the notice itself when it can (it knows what is really sent, and where).
    const lines = request.lines && typeof request.lines === "object" ? request.lines : {};
    const own = Array.isArray(lines.points) ? lines.points.map((line) => String(line || "").trim()).filter(Boolean) : [];
    const points = own.length ? own : [t("consent.1"), t("consent.2"), t("consent.3"), t((inJordan ? "consent.4JO" : "consent.4") + (reviewPending("vaccines") ? ".pending" : ""))];
    opened = ctx.sheet({
      title: String(lines.title || "").trim() || t("consent.title"),
      name: "consent",
      body: el("ul", { class: "stack" }, points.map((line) => el("li", { text: line }))),
      actions: [
        el("button", { class: "btn btn--primary", type: "button", dataset: { act: "consent-yes" }, onClick: () => reply(true) }, String(lines.accept || "").trim() || t("consent.yes")),
        el("button", { class: "btn btn--ghost", type: "button", dataset: { act: "consent-no" }, onClick: () => reply(false) }, String(lines.decline || "").trim() || t("consent.no"))
      ],
      onClose: () => reply(false)
    });
  }

  /* ───────────── typing and speaking ───────────── */

  function beforeAsk() {
    hideClosing();
    settle();
    try { window.scrollTo({ top: 0, behavior: env.reducedMotion ? "auto" : "smooth" }); } catch (e) { window.scrollTo(0, 0); }
  }
  function send() {
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    sendBtn.disabled = true;
    beforeAsk();
    Promise.resolve().then(() => convo.ask(text, { via: "text" })).catch(() => {});
  }
  // Sending never depends on the form's own submit: a page shown inside a restricted frame (a preview, some app shells)
  // is not allowed to submit forms, and there the submit event never arrives. The key and the button send directly.
  form.addEventListener("submit", (event) => { event.preventDefault(); send(); });
  sendBtn.addEventListener("click", (event) => { event.preventDefault(); send(); });
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    send();
  });
  input.addEventListener("input", () => { sendBtn.disabled = !input.value.trim(); });
  micBtn.addEventListener("click", () => {
    // Called straight from the tap, with nothing awaited first: browsers allow the microphone only that way.
    if ((state.voice || "off") === "off") { hideClosing(); convo.startListening(); settle(); }
    else convo.stopListening();
  });

  /* ───────────── events from the conversation ───────────── */

  // A question was sent or heard: she nods to show that it reached her (once for each question).
  let nodAt = 0;
  function nod() {
    const now = Date.now();
    if (!avatar || typeof avatar.acknowledge !== "function" || now - nodAt < 1500) return;
    nodAt = now;
    afterPaint(() => { if (!gone && avatar) avatar.acknowledge(); });
  }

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
    if (!suggested) chipsSoon();
  }));
  offs.push(convo.on("turn", (turn) => {
    if (!turn) return;
    if (turn.role === "user") {
      lastUser = turn; asked++; partial = null; heard = null; emergency = null; clarify = null;
      hideClosing();
      settle(true);
      nod();
      paintEmergency(); paintAsked();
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
  offs.push(convo.on("heard", (said) => {
    heard = said && said.text ? { text: said.text, final: !!said.final } : null;
    if (heard && heard.final) nod();
    paintAsked();
  }));
  offs.push(convo.on("emergency", (alarm) => {
    emergency = alarm || null;
    if (emergency) settle();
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
  entering = entrancePlanned();
  paintAll();
  greetIfEmpty();
  // "drawn" settles once her figure is on the screen (or could not be made): the rest of the app is fetched after it.
  const drawn = loadAvatar().catch(() => {});

  return {
    drawn,
    figureFiles,
    show() {
      visible = true;
      endPeek(true);
      if (avatar && typeof avatar.resume === "function") { try { avatar.resume(); } catch (e) { /* she stays still */ } }
      resizeAvatar();
      if (presenceDue && !document.hidden) appear();
    },
    hide() {
      visible = false;
      window.clearTimeout(settleTimer);
      if (entering) settle();
      // (the character part takes her back to the drawn form and releases 3D while nobody can see her)
      if (avatar && typeof avatar.pause === "function") { try { avatar.pause(); } catch (e) { /* nothing to pause */ } }
    },
    // The conversation part says her greeting again in the new language by itself; this screen only redraws.
    onLang(lang) {
      aboutShown = null;
      suggested = null;
      state = convo.state || state;
      syncTurns();
      partial = null;
      clarify = null;
      paintAll();
      greetIfEmpty();
      return lang;
    },
    // Something outside changed what an answer may show (the campaign server answered, a sign-off arrived).
    refresh() {
      state = convo.state || state;
      paintAnswer();
    },
    reset() {
      latest = null; lastUser = null; partial = null; heard = null; emergency = null; clarify = null; suggested = null; asked = 0; announced = "";
      rated.clear();
      hideClosing();
      state = convo.state || state;
      aboutShown = null;
      paintAll();
      greetIfEmpty();
    },
    beforeAsk,
    gesture,
    moment,
    unmount() {
      gone = true;
      window.clearTimeout(settleTimer);
      for (const off of offs) { try { if (typeof off === "function") off(); } catch (e) { /* already gone */ } }
      try { convo.setAvatar(null); } catch (e) { /* nothing attached */ }
      if (avatar && typeof avatar.destroy === "function") { try { avatar.destroy(); } catch (e) { /* already gone */ } }
      avatar = null;
      root.replaceChildren();
    }
  };
}
