// What it does: runs every conversation with Dr Salma, whether the question is typed, tapped or spoken.
//   The order is always the same: danger signs are checked on the device first; an unclear phrase gets one short
//   question back; a reviewed answer that fits is given from the device; only when none fits is the AI asked (when one
//   is available and allowed: the campaign's own server first, then the preview frame's AI, then the live written
//   assistant); otherwise she gives the closest verified information and says who can confirm the rest.
//   A thread is kept for the session, in memory only: who the talk is about, the child's age or the stage of the
//   pregnancy, the place of care, what the talk is on and what was already said. Follow-ups ("why?", "more detail",
//   "and at 9 months?") are read against it, and "clear conversation" starts a new one.
// What it costs: nothing on the device. An AI answer or a newly spoken sentence may cost on the server or in the live
//   conversation (see "api", "live" and "ai" in config.js); question buttons and danger signs never use either.
// Use: const convo = createConversation({ kb, health, videos, config, env }); convo.on("turn", fn); convo.ask("…", { via: "text" }).
//   convo.ask(label, { rumourId }) answers one rumour-or-fact item as a correction; convo.setVideos(videos) hands over
//   the list of films when it has loaded (a related reviewed film is then offered under an answer).
//   A question in Dr Omar's field (travel, Hajj and Umrah, adult and student vaccines, the campaign's seasons) still
//   gets her answer, and its turn carries handover: { to: "omar", line, alone } (never on an emergency or urgent turn).
//   The page only listens to the events and calls the functions below; this file owns Dr Salma's movements while she talks.

import * as realSafety from "./safety.js";
import * as realRetrieval from "./retrieval.js";
import { detectLang, normalize } from "./text.js";
import { store as realStore, tabStore as realTabStore } from "./store.js";
import * as persona from "./persona.js";
import { resolveFollowUp } from "./grounding.js";
import { createDeviceEngine, createThread, splitForSpeech } from "./engine-device.js";
import { createServerEngine } from "./engine-server.js";
import { createLiveEngine } from "./engine-live.js";
import { createArtifactEngine } from "./engine-artifact.js";

const uniq = (list) => [...new Set((list || []).filter(Boolean))];
const fail = (kind) => Object.assign(new Error(kind), { kind });
const ECHO_MS = 20000; // a typed line sent into a call comes back from the service: it is not shown twice
const ABOUTS = ["self", "pregnant", "child", "elder", ""];

export function createConversation({ kb, health = null, videos = null, config = {}, env = {} } = {}) {
  /* ---------------------------------------------- what this device offers ---------------------------------------------- */

  const root = typeof window !== "undefined" ? window : null;
  const safety = env.safety || realSafety;
  const retrieval = env.retrieval || realRetrieval;
  const store = env.store || realStore;
  const tabStore = env.tabStore || realTabStore;
  const inFrame = env.inFrame !== undefined ? !!env.inFrame : (() => {
    if (!root) return false;
    try {
      return root.self !== root.top;
    } catch {
      return true;
    }
  })();
  let online = env.online !== undefined ? !!env.online : !root || root.navigator.onLine !== false;
  const E = { ...env, inFrame };

  // The search index is built a slice at a time in the background where the retrieval module offers it, so that
  // the page stays free while it is made. A question that comes before the end finishes the build first.
  let index = null;
  let indexSteps = null;
  let indexTimer = 0;
  try {
    if (typeof retrieval.createIndexSteps === "function" && env.lazyIndex !== false) {
      indexSteps = retrieval.createIndexSteps(kb, health || undefined);
      index = indexSteps.index;
    } else index = retrieval.createIndex(kb, health || undefined);
  } catch {
    indexSteps = null;
    try {
      index = retrieval.createIndex(kb, health || undefined);
    } catch {
      index = null;
    }
  }
  function buildIndex() {
    indexTimer = 0;
    if (!indexSteps) return;
    let finished = true;
    try {
      finished = indexSteps.step(6);
    } catch {
      finished = true;
    }
    if (finished) indexSteps = null;
    else indexTimer = setTimeout(buildIndex, 0);
  }
  if (indexSteps && !indexSteps.done()) indexTimer = setTimeout(buildIndex, 0);
  else indexSteps = null;

  const handlers = new Map();
  function emit(event, payload) {
    for (const fn of [...(handlers.get(event) || [])]) {
      try {
        fn(payload);
      } catch {
        /* a listener's mistake must not stop the conversation */
      }
    }
  }

  const device = createDeviceEngine({ kb, health, index, retrieval, config, env: E });
  if (videos) safe(() => device.setVideos(videos));
  const live = createLiveEngine({ config, env: E, tools: { onSources: toolSources, onUrgency: toolUrgency } });
  const artifact = createArtifactEngine({ kb, health, index, retrieval, config, env: E, onChange: () => refresh() });
  // The campaign's own server, when the app is served by one. Asked once whether it is there and what it offers.
  // (the server part is told through a flag whether this is the preview frame, where no server can be reached)
  const server = env.server !== undefined ? env.server : safeMake(() => createServerEngine({ config, env: { ...E, preview: !!artifact.available } }));
  let serverHas = { ok: false, ai: false, voice: false };
  let signedOff = {}; // the specialists' sign-off by card or topic id, read from the server
  function safeMake(fn) {
    try {
      return fn();
    } catch {
      return null;
    }
  }

  // "ai.mode" governs the routes that may cost the owner money (the campaign server's AI, the live written assistant).
  const aiMode = () => (["smart", "always", "off"].includes(config.ai?.mode) ? config.ai.mode : "smart");
  // The preview frame's own AI costs the owner nothing: it may be used when the frame offers it, unless ai.preview is false.
  const previewAI = () => config.ai?.preview !== false && artifact.canAsk();
  const reviewOf = (what) => (config.review?.[what] === "reviewed" ? "reviewed" : "pending");
  const approved = (ids) => ids.length > 0 && ids.every((id) => signedOff?.[id]?.status === "approved");
  const FIRST_MS = Number(config.ai?.firstTextMs) > 0 ? Number(config.ai.firstTextMs) : 10000; // to the first words
  const TOTAL_MS = Number(config.ai?.totalMs) > 0 ? Number(config.ai.totalMs) : 20000; // for the whole answer
  const knownSource = (id) => !!(kb?.sources?.[id] || health?.sources?.[id]);
  const healthPending = (ids) => (config.review?.health || "pending") !== "reviewed" && (ids || []).some((id) => !!health?.sources?.[id] && !kb?.sources?.[id]);

  /* ------------------------------------------------------- state ------------------------------------------------------- */

  const startLang = config.lang === "en" ? "en" : "ar";
  const savedVisit = store.get("visit", null);
  let S = Object.freeze({
    lang: startLang,
    country: ["JO", "OTHER", ""].includes(store.get("country", null)) ? store.get("country", "") : config.country || "",
    about: ABOUTS.includes(store.get("about", "")) ? store.get("about", "") : "",
    sound: store.get("sound", true) !== false,
    turns: [],
    busy: false,
    engine: "device",
    voice: "off",
    can: { ai: false, listen: false, speak: false, liveVoice: false, openOwnPage: false },
    consent: { live: [true, false].includes(tabStore.get("consent.live", null)) ? tabStore.get("consent.live", null) : null },
    visit: {
      questions: Array.isArray(savedVisit?.questions) ? savedVisit.questions.slice(0, 20) : [],
      steps: Array.isArray(savedVisit?.steps) ? savedVisit.steps.slice(0, 12) : []
    },
    sessionMs: 0
  });

  // The thread of the conversation: who it is about, the child's age, what the talk is on, what was said.
  // Memory only. "Clear conversation" starts a new one.
  let thread = createThread();
  thread.about = S.about;
  let avatar = null;
  let gen = 0; // grows with every new question: an answer that arrives for an older one is dropped
  let talk = 0; // the same for speech
  let seq = 0;
  let inflight = 0;
  let touched = false; // a tap has happened: sound may play
  let dead = false;
  let speaking = null;
  let mouthTimer = 0;
  let pendingClarify = null;
  let consentWait = null;
  let dictating = null;
  let speechOff = false;
  const open = new Map(); // answers being written: turn id → { prepared, stop }
  let echoes = [];
  let stash = { sources: [], cardIds: [] };
  let lastLive = { id: null, at: 0 };
  let lastUserAt = 0;
  let lastUserText = "";
  let call = { on: false, start: 0, tick: 0, timers: [], exchanged: false };

  function set(patch) {
    S = Object.freeze({ ...S, ...patch });
    emit("state", S);
  }

  function browserSpeech() {
    if (speechOff) return null;
    if (env.speech !== undefined) return env.speech || null;
    if (!root || inFrame) return null;
    return root.SpeechRecognition || root.webkitSpeechRecognition || null;
  }

  // Works out again what is possible right now (AI, listening, speaking) and tells the page when it changed.
  function refresh() {
    if (dead) return;
    const mode = aiMode();
    const agreed = S.consent.live !== false; // "No thanks, answer from this device" also keeps the server's AI away
    const liveChat = mode !== "off" && online && agreed && live.canChat();
    const liveVoice = online && agreed && live.canVoice();
    const serverAI = mode !== "off" && online && agreed && serverHas.ai;
    const frameAI = online && previewAI();
    const can = {
      ai: serverAI || frameAI || liveChat,
      listen: liveVoice || artifact.can.dictation || !!browserSpeech(),
      speak: artifact.can.tts || device.hasClips() || device.canDeviceVoice() || liveVoice || (online && agreed && serverHas.voice),
      liveVoice,
      openOwnPage: false
    };
    can.openOwnPage = inFrame && !can.listen && !!config.siteUrl;
    const engine = live.inCall() ? "live" : serverAI ? "server" : frameAI ? "artifact" : liveChat ? "live" : "device";
    const same = engine === S.engine && Object.keys(can).every((k) => can[k] === S.can[k]);
    if (!same) set({ can, engine });
  }

  /* ------------------------------------------------------ Dr Salma ------------------------------------------------------ */

  // Every call to the character goes through here: the conversation works the same with no character at all.
  const av = {
    state: (s) => safe(() => avatar?.setState(s)),
    gesture: (g) => safe(() => avatar?.gesture(g)),
    face: (x) => safe(() => avatar?.setExpression(x)),
    auto: (text, lang) => safe(() => avatar?.autoGesture(text, lang)),
    mouthText: (text, lang, opts) => safe(() => avatar?.speak?.fromText(text, lang, opts)),
    mouthFrequency: (fn, opts) => safe(() => avatar?.speak?.fromFrequency(fn, opts)),
    mouthLevel: (fn) => safe(() => avatar?.speak?.fromLevel(fn)),
    quiet: () => safe(() => avatar?.speak?.stop())
  };
  function safe(fn) {
    try {
      return fn();
    } catch {
      return undefined;
    }
  }

  // A first tap lets sound play on phones that need it.
  function touch() {
    touched = true;
    safe(() => device.unlock());
  }

  /* ------------------------------------------------------- turns ------------------------------------------------------- */

  function addTurn(t) {
    const turn = Object.freeze({
      id: "t" + ++seq,
      role: "salma",
      text: "",
      lead: "",
      lang: S.lang,
      at: Date.now(),
      via: "text",
      kind: null,
      engine: null,
      cardIds: [],
      topicIds: [],
      sources: [],
      pending: false,
      done: true,
      followUps: [],
      nextStep: null,
      ...t
    });
    set({ turns: [...S.turns, turn] });
    emit("turn", turn);
    return turn;
  }

  function updateTurn(id, patch) {
    const i = S.turns.findIndex((t) => t.id === id);
    if (i < 0) return null;
    const turn = Object.freeze({ ...S.turns[i], ...patch });
    const turns = S.turns.slice();
    turns[i] = turn;
    set({ turns });
    emit("turn", turn);
    return turn;
  }

  function saveVisit(visit) {
    set({ visit });
    store.set("visit", visit);
  }
  function noteQuestion(q) {
    if (!q || S.visit.questions.includes(q)) return;
    saveVisit({ ...S.visit, questions: [...S.visit.questions, q].slice(-20) });
  }
  function noteStep(step) {
    if (!step || S.visit.steps.includes(step)) return;
    saveVisit({ ...S.visit, steps: [...S.visit.steps, step].slice(-12) });
  }

  function busy(delta) {
    inflight = Math.max(0, inflight + delta);
    if (S.busy !== inflight > 0) set({ busy: inflight > 0 });
  }

  /* ------------------------------------------------------- speech ------------------------------------------------------- */

  function stopSpeech() {
    talk++;
    clearTimeout(mouthTimer);
    if (speaking) safe(() => speaking.stop());
    speaking = null;
    safe(() => artifact.stopSpeaking());
    safe(() => device.stop());
    av.quiet();
    if (S.voice === "speaking" && !live.inCall()) set({ voice: "off" });
  }

  // Plays what the server spoke, part after part; the next part is fetched while the current one plays.
  function serverVoice(firstBlob, parts, lang, mine) {
    if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return null;
    let stopped = false;
    let current = null;
    const playOne = (blob, text) => {
      const url = URL.createObjectURL(blob);
      current = device.play(url);
      if (!current) {
        URL.revokeObjectURL(url);
        return Promise.resolve(false);
      }
      if (current.frequency) av.mouthFrequency(current.frequency, { sampleRate: current.sampleRate, fftSize: current.fftSize });
      else av.mouthText(text, lang, { clock: current.clock });
      return current.ended.then((ok) => (URL.revokeObjectURL(url), ok));
    };
    const ended = (async () => {
      let blob = firstBlob;
      for (let i = 0; i < parts.length; i++) {
        if (stopped || mine !== talk || !blob) return i > 0 && !stopped;
        const next = i + 1 < parts.length ? Promise.resolve(server.speak(parts[i + 1], lang)).catch(() => null) : null;
        const played = await playOne(blob, parts[i]);
        if (!played) return false;
        blob = next ? await next : null;
      }
      return true;
    })();
    return { ended, stop: () => ((stopped = true), current && current.stop()) };
  }

  // Shows a turn as speech: a current recording, else the server's voice, else the frame's voice, else the phone's
  // voice when the settings allow it; otherwise the words stay as captions while she mouths them.
  async function speakTurn(turn, { clipId = null, rest = "idle" } = {}) {
    stopSpeech();
    if (live.inCall()) return; // the live voice is the one speaking
    const mine = talk;
    const lang = turn.lang;
    const full = (turn.lead ? turn.lead + " " : "") + turn.text;
    let handle = null;
    if (S.sound && touched) {
      if (clipId) {
        const src = await device.clipFor(clipId, lang, turn.text).catch(() => null);
        if (mine !== talk) return;
        if (src) {
          handle = device.play(src);
          if (handle) {
            if (handle.frequency) av.mouthFrequency(handle.frequency, { sampleRate: handle.sampleRate, fftSize: handle.fftSize });
            else av.mouthText(turn.text, lang, { clock: handle.clock });
          }
        }
      }
      if (!handle && online && serverHas.voice && S.consent.live !== false) {
        // the lead-in and the reviewed text are asked for separately, so a reviewed sentence is paid for once
        const parts = [turn.lead, ...splitForSpeech(turn.text, 880)].filter(Boolean);
        const first = await Promise.resolve(server.speak(parts[0], lang)).catch(() => null);
        if (mine !== talk) return;
        if (first) handle = serverVoice(first, parts, lang, mine);
      }
      if (!handle && artifact.can.tts) {
        handle = artifact.speak(full, lang, { onSegment: (part, clock) => mine === talk && av.mouthText(part, lang, { clock }) });
      }
      if (!handle && device.canDeviceVoice()) {
        handle = device.deviceVoice(full, lang);
        if (handle) av.mouthText(full, lang, { clock: handle.clock });
      }
    }
    av.state("speaking");
    if (handle) {
      speaking = handle;
      set({ voice: "speaking" });
      const played = await handle.ended;
      if (mine !== talk) return;
      speaking = null;
      set({ voice: "off" });
      if (played) {
        av.quiet();
        av.state(rest);
        return;
      }
      // the sound could not play: the words are mouthed instead
    }
    av.mouthText(full, lang, {});
    const ms = Math.min(40000, Math.max(1200, full.length * (lang === "ar" ? 75 : 62)));
    mouthTimer = setTimeout(() => {
      if (mine !== talk) return;
      av.quiet();
      av.state(rest);
    }, ms);
  }

  /* --------------------------------------------- the notice before the live service --------------------------------------------- */

  function consent(kind, granted) {
    if (kind !== "live") return;
    const value = !!granted;
    tabStore.set("consent.live", value); // remembered for this tab only
    set({ consent: { live: value } });
    refresh();
    const w = consentWait;
    consentWait = null;
    if (w) for (const fn of w.then) safe(() => fn(value)); // called at once, still inside the tap
  }

  // Shows the notice once and calls back with the person's choice. Nothing is sent before that.
  function askConsent(fn) {
    if (S.consent.live !== null) return fn(S.consent.live);
    if (consentWait) return void consentWait.then.push(fn);
    consentWait = { then: [fn] };
    touch();
    emit("consent", {
      kind: "live",
      lines: persona.consentLines(S.lang, S.country, reviewOf("vaccines")),
      accept: () => consent("live", true),
      decline: () => consent("live", false)
    });
  }

  /* --------------------------------------------- notes for the live conversation --------------------------------------------- */

  function contextNote() {
    const where = S.country === "JO" ? "The person has said that care is received in Jordan." : S.country === "OTHER" ? "The person has said that care is received in a country other than Jordan." : "The person has not said where care is received.";
    const who = { self: "The question is about the person herself or himself.", pregnant: "The person has said the question is about her own pregnancy.", child: "The person has said the question is about a child.", elder: "The person has said the question is about an older relative." }[S.about] || "";
    const greeted = S.turns.some((t) => t.kind === "greeting") ? "Your greeting is already on the screen: do not greet again." : "";
    return [where, who, "The person is looking at the Talk screen.", greeted].filter(Boolean).join(" ");
  }

  /* ----------------------------------------------------- emergencies ----------------------------------------------------- */

  function assess(text, lang) {
    try {
      return safety.assess(text, { lang, country: S.country }) || null;
    } catch {
      return null;
    }
  }
  const isAlarm = (a) => !!a && (a.level === "emergency" || a.level === "urgent");

  // The red notice, written on the device. No AI is asked for this turn.
  function alarm(assessment, lang, via) {
    let reply = null;
    try {
      reply = safety.emergencyReply(assessment, { lang, country: S.country });
    } catch {
      reply = null;
    }
    if (!reply || !reply.text) return null;
    const level = assessment.level;
    const turn = addTurn({
      text: reply.text,
      lang,
      via,
      kind: level,
      engine: null,
      number: reply.number || null,
      cardIds: uniq(assessment.cardIds),
      sources: uniq(reply.sources),
      pending: !!reply.pending || healthPending(reply.sources)
    });
    emit("emergency", { level, reply, assessment });
    emit("suggest", []);
    av.face("serious");
    av.state("concerned");
    av.gesture("stop");
    live.tell(`An emergency notice is already on the screen. The person's message may describe ${level === "emergency" ? "an emergency" : "something urgent"} happening now. The page shows: ${reply.text}`);
    speakTurn(turn, { rest: "concerned" });
    return turn;
  }

  /* ------------------------------------------------------ answering ------------------------------------------------------ */

  // Completes Dr Salma's turn: text, sources, next step, buttons, movement and speech.
  function deliver(turnId, ans, { engine, lang, via, lead = "", speak = true, clipId = null, handover = null }) {
    const sources = uniq(ans.sources).filter(knownSource);
    // the buttons under the answer: its own, then a related rumour correction and a related reviewed film
    const about = thread.about || S.about;
    const followUps = (device.smart && safe(() => device.followUps(ans, lang, thread, about))) || ans.followUps || [];
    const patch = {
      text: ans.text,
      lead,
      lang,
      via,
      kind: ans.kind || "answer",
      engine,
      cardIds: uniq(ans.cardIds),
      topicIds: uniq(ans.topicIds),
      sources,
      pending: (!!ans.pending || healthPending(sources)) && !approved(uniq(ans.topicIds)),
      // the vaccine answers: under review until the specialists sign (review.vaccines), or until this card is signed off on the server
      awaiting: reviewOf("vaccines") !== "reviewed" && uniq(ans.cardIds).length > 0 && !approved(uniq(ans.cardIds)),
      done: true,
      followUps,
      nextStep: ans.nextStep || null,
      ...(ans.rumour ? { rumour: { ...ans.rumour } } : {}),
      ...(handover ? { handover: { ...handover } } : {}),
      ...(ans.title ? { title: String(ans.title) } : {}),
      ...(ans.arDraft ? { arDraft: true } : {}),
      ...(ans.small ? { small: ans.small } : {})
    };
    const turn = turnId ? updateTurn(turnId, patch) : addTurn(patch);
    if (!turn) return null;
    open.delete(turn.id);
    if (device.smart) {
      // the thread takes note of what was shown, whoever wrote it
      const ids = uniq(ans.cardIds);
      const tids = uniq(ans.topicIds);
      const noted = ans.units ? ans : { units: ids.map((id) => "card:" + id), last: ids[0] ? { type: "card", id: ids[0] } : tids[0] ? { type: "topic", id: tids[0], sectionKey: null } : null, nextStep: ans.nextStep };
      device.remember(thread, { ...noted, lead });
    }
    if (turn.nextStep) noteStep(turn.nextStep);
    emit("suggest", turn.followUps);
    if (ans.askCountry) emit("notice", { code: "country", text: turn.nextStep || "" });
    if (speak) {
      av.face(ans.kind === "bridge" ? "warm" : "smile");
      av.auto((lead ? lead + " " : "") + turn.text, lang);
      speakTurn(turn, { clipId });
    }
    return turn;
  }

  // A newer question has come: any answer still being written is closed with its reviewed device answer, silently.
  function supersede() {
    for (const [id, o] of [...open]) {
      safe(() => o.stop());
      deliver(id, o.prepared, { engine: "device", lang: o.lang, via: o.via, lead: o.lead, speak: false, handover: o.handover });
    }
    open.clear();
  }

  // The AIs that may write this answer, in order: the campaign's server, the preview frame, the live written assistant.
  // With ai.mode "off" only the preview frame's own AI remains (it costs the owner nothing), and only where it is offered.
  function aiRoutes() {
    if (!online) return [];
    const paid = aiMode() !== "off";
    const agreed = S.consent.live !== false;
    const list = [];
    if (paid && agreed && serverHas.ai && server) list.push("server");
    if (previewAI()) list.push("artifact");
    if (paid && agreed && live.canChat()) list.push("live");
    return list;
  }

  const recent = () => S.turns.filter((t) => t.done && t.text).slice(-7, -1).map((t) => ({ role: t.role === "user" ? "user" : "salma", text: t.text }));

  // What the server sent, as an answer for the page. A reply the server could not ground is left to the next AI.
  function fromServer(r) {
    if (!r) throw fail("failed");
    if (r.error) throw fail("limit");
    if (r.kind === "emergency" || r.kind === "urgent") return { alarm: r };
    if (r.kind === "clarify" || (r.engine !== "generated" && r.engine !== "reviewed") || !String(r.reply || "").trim()) throw fail("bridge");
    const list = (v) => (Array.isArray(v) ? v : []);
    return {
      kind: r.kind === "bridge" ? "bridge" : "answer",
      text: String(r.reply).trim(),
      lead: typeof r.lead === "string" ? r.lead : "",
      sources: list(r.source_ids),
      cardIds: list(r.card_ids).filter((id) => !!device.card(id)),
      topicIds: list(r.topic_ids).filter((id) => !!device.topic(id)),
      followUps: list(r.follow_up).map((f) => (typeof f === "string" ? { label: f, text: f } : f)).filter((f) => f && f.label).slice(0, 4),
      nextStep: typeof r.next_step === "string" && r.next_step ? r.next_step : null,
      pending: !!r.pending
    };
  }

  // One question for one AI, with the clock: first words within 10 seconds, the whole answer within 20.
  // (The server sends its answer in one piece, so only the second clock applies to it.)
  function runAI(route, q, query, lang, turnId, mine, slot, left) {
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    let started = route === "server";
    return new Promise((ok, no) => {
      const stop = (kind) => {
        clearTimeout(t1);
        clearTimeout(t2);
        safe(() => ctrl?.abort());
        no(fail(kind));
      };
      const t1 = setTimeout(() => !started && stop("slow"), Math.min(FIRST_MS, left));
      const t2 = setTimeout(() => stop("slow"), left);
      slot.stop = () => stop("superseded");
      const onPart = (text) => {
        started = true;
        if (mine === gen && text) emit("partial", { id: turnId, text });
      };
      stash = { sources: [], cardIds: [] };
      const p =
        route === "server"
          ? Promise.resolve(server.ask({ text: q, lang, country: S.country || thread.country || "", about: thread.about || S.about, history: recent(), clarified: true }, { signal: ctrl?.signal })).then(fromServer)
          : route === "live"
            ? live.ask(q, lang, { onPart, note: contextNote(), signal: ctrl?.signal })
            : artifact.ask({ text: q, query, lang, country: S.country || thread.country || "", about: thread.about || S.about, history: recent(), signal: ctrl?.signal, onPart });
      p.then(
        (r) => {
          clearTimeout(t1);
          clearTimeout(t2);
          ok(r);
        },
        (e) => {
          clearTimeout(t1);
          clearTimeout(t2);
          no(e);
        }
      );
    });
  }

  // Turns what the live written assistant sent into an answer with checked sources.
  function fromLive(r, q, prepared) {
    const text = String(r?.text || "").trim();
    if (!text) throw fail("empty");
    const cardIds = uniq(stash.cardIds).filter((id) => !!device.card(id));
    let sources = uniq(stash.sources).filter(knownSource);
    stash = { sources: [], cardIds: [] };
    if (!sources.length) sources = uniq(cardIds.flatMap((id) => device.card(id).sources || []));
    if (!sources.length) sources = infer(q, text);
    const bridgeLike = text.startsWith(persona.BRIDGE_OPENING.en) || text.startsWith(persona.BRIDGE_OPENING.ar);
    if (!sources.length && bridgeLike) sources = prepared.kind === "bridge" ? prepared.sources : [];
    return { kind: bridgeLike ? "bridge" : "answer", text, sources, cardIds, topicIds: [], followUps: cardIds.length ? device.related(device.card(cardIds[0]), detectLang(text, S.lang), 2) : prepared.followUps, nextStep: null, pending: false };
  }

  function infer(question, answer) {
    try {
      return uniq(retrieval.inferSources(index, question, answer) || []).filter(knownSource);
    } catch {
      return [];
    }
  }

  // The line about Dr Omar for a question in his field, or null. A small rule on the device, in both languages.
  function handoverFor(q, lang) {
    const scope = typeof retrieval.outsideScope === "function" ? safe(() => retrieval.outsideScope(q, lang)) : null;
    return scope ? safe(() => persona.handover("omar", lang)) || null : null;
  }

  // The whole path for one question: safety → clarify → reviewed answer → AI → closest verified information.
  async function ask(text, opts = {}) {
    if (dead) return null;
    const via = ["text", "chip", "voice"].includes(opts.via) ? opts.via : "text";
    const card = opts.cardId ? device.card(opts.cardId) : null;
    const topic = !card && opts.topicId ? device.topic(opts.topicId) : null;
    const rumour = !card && !topic && opts.rumourId ? safe(() => device.rumour(opts.rumourId)) || null : null;
    const button = !!(card || topic || rumour); // one of the app's own question buttons
    let q = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    if (!q && card) q = card.chip?.[S.lang] || card.title || "";
    if (!q && topic) q = topic.title?.[S.lang] || "";
    if (!q && rumour) q = persona.rumourChip(S.lang, rumour.statement?.[S.lang] || "");
    if (!q) return null;
    if (via !== "voice") touch();
    const lang = button ? S.lang : detectLang(q, S.lang);

    const mine = ++gen;
    supersede();
    stopSpeech();
    if (!opts.clarified) pendingClarify = null;
    const shown = opts.label || q;
    const smart = !!device.smart;
    addTurn({ role: "user", text: shown, lang, via });
    // a greeting or a thank-you is not a question to keep for the visit
    if (!(smart && !button && safe(() => persona.smallTalk(q, lang)))) noteQuestion(shown);
    lastUserAt = Date.now();
    lastUserText = q;

    // 1. Danger signs, decided on the device before anything else. The app's own buttons are not the person's words.
    if (!button) {
      const a = assess(q, lang);
      if (isAlarm(a)) {
        const t = alarm(a, lang, via);
        if (t) return t;
      }
    }

    // During a spoken conversation a typed question is answered aloud by the live voice.
    if (live.inCall() && !button) {
      echoes.push({ text: normalize(q, lang), at: Date.now() });
      if (live.say(q)) {
        call.exchanged = true;
        set({ voice: "thinking" });
        av.state("thinking");
        return S.turns[S.turns.length - 1];
      }
    }

    // What the person's own words say about who the talk is about, the child's age and the place of care is kept
    // in the thread. A choice made on the page (setAbout, setCountry) always comes first.
    if (smart && !button) {
      safe(() => device.listen(thread, q, lang));
      const said = S.country ? "" : safe(() => safety.countryFromText(q));
      if (said === "JO" || said === "OTHER") thread.country = said;
    }
    const country = S.country || thread.country || "";
    const about = smart ? thread.about || S.about : S.about;

    // A short follow-up ("and in pregnancy?", "why?", "more detail") is read with the thread of the conversation:
    // the answer the talk is on, or, with a reduced retrieval module, the question it continues.
    let composed = null;
    let follow = { elliptical: false, query: q };
    if (smart) {
      const canAsk = !button && aiRoutes().length > 0;
      composed = safe(() => device.compose({ text: q, lang, country, about, thread, cardId: card?.id, topicId: topic?.id, rumourId: rumour?.id, sectionKey: opts.sectionKey, canAsk, noClose: !!opts.noClose }));
      if (composed) follow = { elliptical: ["follow", "small", "exact"].includes(composed.through), query: composed.through === "follow" ? `${device.subject(thread, lang)} ${q}`.trim() : q };
    }
    if (!composed && !button) {
      const earlier = S.turns.slice(0, -1).filter((t) => t.role === "user").map((t) => ({ role: "user", text: t.text }));
      follow = safe(() => resolveFollowUp(q, earlier, lang)) || follow;
    }
    const query = follow.query || q;
    const askBack = (c) => {
      pendingClarify = { text: q, options: c.options, via, lang };
      const followUps = c.options.map((o) => ({ label: o.label, value: o.value }));
      const turn = addTurn({ text: c.question, lang, via, kind: "clarify", engine: "device", followUps });
      emit("clarify", { question: c.question, options: c.options });
      emit("suggest", followUps);
      av.gesture("tilt");
      speakTurn(turn, {});
      return turn;
    };

    // 2. A phrase with two meanings gets one short question back.
    if (!button && !opts.clarified && !follow.elliptical) {
      let c = null;
      try {
        c = retrieval.clarify(q, lang);
      } catch {
        c = null;
      }
      if (c && c.question && Array.isArray(c.options) && c.options.length) return askBack(c);
    }
    // A vaccine subject of Dr Omar's: her answer is still given, with one line about him (danger signs never get here).
    const handover = button ? null : handoverFor(q, lang);
    // The age decides the childhood visit, and two reviewed answers may fit almost equally well: one short question
    // settles either. (With an AI route open, two close answers go to the AI instead. A question in Dr Omar's field is
    // not asked back: her closest information and the line about him serve it better.)
    if (composed && composed.clarify && !opts.clarified && (composed.through === "ask-age" || (!aiRoutes().length && !handover))) {
      if (composed.through === "ask-age") thread.awaiting = "age";
      return askBack(composed.clarify);
    }

    // 3. The reviewed answer from the device is always prepared; it is also what takes the AI's place if the AI fails.
    let prepared = composed || device.answer({ text: query, lang, country, cardId: card?.id, topicId: topic?.id, rumourId: rumour?.id, sectionKey: opts.sectionKey });
    // A short question that reads like a follow-up but has its own reviewed answer ("Do I need these vaccines?")
    // is answered as it was asked, when joining it to the earlier question finds nothing sure.
    if (!composed && follow.elliptical && !prepared.confident) {
      const alone = safe(() => device.answer({ text: q, lang, country, sectionKey: opts.sectionKey }));
      if (alone && alone.confident) prepared = alone;
    }
    const lead = composed ? composed.lead || "" : persona.leadIn(q, lang, S.about);
    const mode = aiMode();
    const wantAI = !button && (mode === "always" || !prepared.confident) && !(composed && composed.through === "small");
    const fromDevice = () => {
      const t = deliver(null, prepared, { engine: "device", lang, via, lead, clipId: prepared.clipId, handover });
      if (live.inCall() && t) live.tell(`The page has just shown this reviewed answer in writing, for the question "${q}": ${prepared.text.slice(0, 600)} Do not repeat it in full; offer to explain any part of it.`);
      return t;
    };
    const routes = wantAI ? aiRoutes() : [];
    if (!routes.length) return fromDevice();

    busy(1);
    av.state("thinking");
    // The answer has its place on the screen from now on; a newer question closes it with the reviewed device answer.
    const holder = addTurn({ text: "", lang, via, kind: "answer", engine: null, done: false });
    const slot = { prepared, lang, via, lead, handover, stop: () => {} };
    open.set(holder.id, slot);
    const current = () => S.turns.find((t) => t.id === holder.id) || null;
    const onDevice = () => {
      const t = deliver(holder.id, prepared, { engine: "device", lang, via, lead, clipId: prepared.clipId, handover });
      if (live.inCall() && t) live.tell(`The page has just shown this reviewed answer in writing, for the question "${q}": ${prepared.text.slice(0, 600)}`);
      return t;
    };
    try {
      let deadline = Date.now() + TOTAL_MS;
      let lastKind = "";
      for (const route of routes) {
        if (route === "live") {
          // the notice comes first; the wait for the person's choice does not count against the clock
          const waited = Date.now();
          const yes = await new Promise((ok) => askConsent(ok));
          if (mine !== gen || dead) return current();
          if (!yes) continue;
          deadline += Date.now() - waited;
        }
        const left = deadline - Date.now();
        if (left < Math.min(1000, TOTAL_MS / 4)) break; // too little time left for another AI
        updateTurn(holder.id, { engine: route });
        try {
          const r = await runAI(route, q, query, lang, holder.id, mine, slot, left);
          if (mine !== gen || dead) return current(); // a late answer never lands on a newer question
          if (r.alarm) {
            // the server saw a danger sign the device did not: its notice is shown as the device's would be
            open.delete(holder.id);
            const reply = { text: r.alarm.reply, number: r.alarm.number || null, sources: r.alarm.source_ids || [] };
            const t = updateTurn(holder.id, { text: reply.text, kind: r.alarm.kind, engine: null, number: reply.number, sources: uniq(reply.sources), cardIds: uniq(r.alarm.card_ids), pending: !!r.alarm.pending, done: true });
            emit("emergency", { level: r.alarm.kind, reply, assessment: { level: r.alarm.kind, rule: r.alarm.rule || null, tense: "present", lang, cardIds: uniq(r.alarm.card_ids), matched: [] } });
            emit("suggest", []);
            av.face("serious");
            av.state("concerned");
            av.gesture("stop");
            speakTurn(t, { rest: "concerned" });
            return t;
          }
          let ans = r;
          if (route === "live") ans = fromLive(r, q, prepared);
          else if (!ans.followUps?.length) {
            const first = ans.cardIds?.length ? device.card(ans.cardIds[0]) : null;
            ans = { ...ans, followUps: first ? device.related(first, lang, 2) : [] };
          }
          return deliver(holder.id, { nextStep: null, ...ans }, { engine: route, lang: detectLang(ans.text, lang), via, lead: route === "server" ? ans.lead || "" : "", handover });
        } catch (e) {
          if (mine !== gen || dead) return current();
          lastKind = e?.kind || "failed";
          refresh();
        }
      }
      const code = lastKind === "limit" ? "limit" : lastKind === "slow" ? "slow" : !online ? "offline" : "";
      if (code) emit("notice", { code, text: persona.notice(code, lang) });
      return onDevice();
    } finally {
      busy(-1);
    }
  }

  // An answer taken from the childhood visits table or from the "what each vaccine protects against" table.
  function scheduled(label, item, lang, via, opt = {}) {
    ++gen;
    supersede();
    stopSpeech();
    addTurn({ role: "user", text: label, lang, via });
    noteQuestion(label);
    lastUserAt = Date.now();
    lastUserText = label;
    const where = S.country || thread.country || "";
    // an age given in reply to "how old is the child?" gets the whole visit answer: the row, what to bring, the caution
    const whole = opt.composed && device.smart ? safe(() => device.scheduled({ visitId: opt.visitId, vaccineId: opt.vaccineId, lang, country: where, thread })) : null;
    if (whole) return deliver(null, whole, { engine: "device", lang, via });
    const note = persona.jordanNote(lang, where);
    const ids = uniq(item.cardIds).filter((id) => !!device.card(id));
    const followUps = ids.map((id) => ({ label: device.card(id).chip?.[lang] || "", cardId: id })).filter((f) => f.label).slice(0, 3);
    const ans = {
      kind: "answer",
      text: item.text?.[lang] || "",
      cardIds: [],
      topicIds: [],
      sources: item.sources || [],
      followUps,
      nextStep: note || persona.nextStep(lang, "children"),
      askCountry: !!note && !where,
      units: [(opt.vaccineId && !opt.visitId ? "vaccine:" : "visit:") + item.id],
      last: { type: opt.vaccineId && !opt.visitId ? "vaccine" : "visit", id: item.id }
    };
    const turn = deliver(null, ans, { engine: "device", lang, via });
    // the Arabic of these two tables is a first translation that still awaits review: the page labels it
    return turn && item.arDraft && lang === "ar" ? updateTurn(turn.id, { arDraft: true, title: item.age?.[lang] || item.name?.[lang] || "" }) : turn;
  }

  // The person tapped one of the options of the clarifying question (its value, its label or the option itself).
  function answerClarify(value) {
    const p = pendingClarify;
    if (!p) return Promise.resolve(null);
    const opt = p.options.find((o) => o === value || o.value === value || o.label === value) || { label: String(value), value: String(value) };
    pendingClarify = null;
    touch();
    const lang = p.lang === "en" || p.lang === "ar" ? p.lang : S.lang; // the language the question was asked in
    // "something else": neither of the two close answers was meant, so the closest verified information follows
    if (opt.other) return ask(p.text, { via: "chip", clarified: true, noClose: true });
    if (opt.cardId && device.card(opt.cardId)) return ask(opt.label, { via: "chip", cardId: opt.cardId });
    if (device.card(opt.value)) return ask(opt.label, { via: "chip", cardId: opt.value });
    if (device.topic(opt.value)) return ask(opt.label, { via: "chip", topicId: opt.value });
    const item = opt.visitId ? (kb?.schedule?.visits || []).find((v) => v.id === opt.visitId) : opt.vaccineId ? (kb?.schedule?.vaccines || []).find((v) => v.id === opt.vaccineId) : null;
    if (item && item.text?.[lang]) return Promise.resolve(scheduled(opt.label, item, lang, "chip", opt));
    // otherwise the option carries the question put more exactly
    return ask(opt.value || `${p.text} ${opt.label}`, { via: "chip", clarified: true, label: opt.label });
  }

  // Dr Salma reads a given reviewed passage (a journey stop, the explanation of a rumour). No AI is asked.
  async function explain({ title = "", text = "", sources = [], lang } = {}) {
    if (dead || !String(text).trim()) return null;
    touch();
    gen++;
    supersede();
    const l = lang === "en" || lang === "ar" ? lang : S.lang;
    const srcs = uniq(sources).filter(knownSource);
    const turn = addTurn({
      text: String(text),
      title: String(title || ""),
      lang: l,
      via: "chip",
      kind: "explain",
      engine: "device",
      sources: srcs,
      pending: healthPending(srcs),
      nextStep: persona.nextStep(l, "default")
    });
    emit("suggest", []);
    av.auto(turn.text, l);
    speakTurn(turn, {});
    live.tell(`The page has just shown this reviewed passage in writing${title ? ` ("${title}")` : ""}: ${turn.text.slice(0, 600)}`);
    return turn;
  }

  function greet() {
    if (dead) return null;
    const had = S.turns.find((t) => t.kind === "greeting");
    if (had) return had;
    const followUps = device.starters(S.lang, S.about);
    const turn = addTurn({ text: persona.greeting(S.lang, S.about, reviewOf("vaccines")), lang: S.lang, via: "text", kind: "greeting", engine: "device", followUps });
    emit("suggest", followUps);
    av.face("smile");
    av.auto(turn.text, S.lang);
    speakTurn(turn, {}); // aloud only when sound is on and a tap has happened; captions otherwise
    return turn;
  }

  /* ---------------------------------------------- the live spoken conversation ---------------------------------------------- */

  // The AI asked the page to show sources: they go on the answer it belongs to.
  function toolSources({ source_ids = [], card_ids = [] } = {}) {
    const cardIds = uniq(card_ids).filter((id) => !!device.card(id));
    const sources = uniq([...uniq(source_ids).filter(knownSource), ...cardIds.flatMap((id) => device.card(id).sources || [])]);
    if (!sources.length && !cardIds.length) return;
    const recent = lastLive.id && Date.now() - lastLive.at < 15000 && lastUserAt <= lastLive.at && !live.busy();
    if (recent) {
      const t = S.turns.find((x) => x.id === lastLive.id);
      if (t) return void updateTurn(t.id, { sources: uniq([...sources, ...(t.inferred ? [] : t.sources)]), cardIds: uniq([...t.cardIds, ...cardIds]), inferred: false });
    }
    stash = { sources: uniq([...stash.sources, ...sources]), cardIds: uniq([...stash.cardIds, ...cardIds]) };
  }

  // The AI flagged urgency for something the device check did not catch: the device notice is shown all the same.
  function toolUrgency({ level } = {}) {
    if (level !== "emergency" && level !== "urgent") return;
    const last = S.turns[S.turns.length - 1];
    if (last && (last.kind === "emergency" || last.kind === "urgent") && Date.now() - last.at < 30000) return;
    alarm({ level, rule: null, tense: "present", lang: S.lang, cardIds: [], matched: [] }, S.lang, "voice");
  }

  function liveAgent(text, first) {
    // The service opens a call with her greeting; when the greeting is already on the screen it is not shown twice.
    if (first && !call.exchanged && S.turns.some((t) => t.kind === "greeting")) return;
    const lang = detectLang(text, S.lang);
    const cardIds = uniq(stash.cardIds);
    let sources = uniq(stash.sources);
    stash = { sources: [], cardIds: [] };
    const inferred = !sources.length;
    if (inferred) sources = infer(lastUserText, text);
    const bridgeLike = text.startsWith(persona.BRIDGE_OPENING.en) || text.startsWith(persona.BRIDGE_OPENING.ar);
    const turn = addTurn({ text, lang, via: "voice", kind: first ? "greeting" : bridgeLike ? "bridge" : "answer", engine: "live", sources, cardIds, inferred });
    lastLive = { id: turn.id, at: Date.now() };
    call.exchanged = true;
    emit("partial", { id: turn.id, text });
    av.auto(text, lang);
  }

  function liveUser(text) {
    const lang = detectLang(text, S.lang);
    const key = normalize(text, lang);
    const now = Date.now();
    echoes = echoes.filter((e) => now - e.at < ECHO_MS);
    const i = echoes.findIndex((e) => e.text === key);
    if (i >= 0) return void echoes.splice(i, 1); // typed on the page a moment ago: already shown
    emit("heard", { text, final: true });
    addTurn({ role: "user", text, lang, via: "voice" });
    noteQuestion(text);
    lastUserAt = now;
    lastUserText = text;
    call.exchanged = true;
    const a = assess(text, lang);
    if (isAlarm(a)) alarm(a, lang, "voice"); // danger signs are shown from the device even during a call
  }

  function liveMode(mode) {
    if (!call.on) return;
    if (mode === "speaking") {
      set({ voice: "speaking" });
      av.state("speaking");
      if (live.hasFrequency()) av.mouthFrequency(() => live.outputFrequency(), {});
      else av.mouthLevel(() => live.outputLevel());
    } else {
      set({ voice: "listening" });
      av.quiet();
      av.state("listening");
    }
  }

  function startCall() {
    if (call.on || S.voice === "connecting") return;
    stopSpeech();
    gen++;
    supersede();
    set({ voice: "connecting", sessionMs: 0 });
    av.state("thinking");
    const lang = S.lang;
    const connected = () => {
      if (call.on || dead) return;
      call = { on: true, start: Date.now(), tick: 0, timers: [], exchanged: false };
      set({ voice: "listening" });
      refresh();
      av.state("listening");
      live.sound(S.sound);
      live.tell(contextNote());
      const nudge = Math.max(1, Number(config.salma?.session?.nudge) || 5) * 60000;
      const end = Math.max(nudge + 60000, (Number(config.salma?.session?.end) || 7) * 60000);
      call.tick = setInterval(() => call.on && set({ sessionMs: Date.now() - call.start }), 1000);
      call.timers.push(
        setTimeout(() => {
          emit("notice", { code: "session-ending", text: persona.notice("session-ending", S.lang) });
          live.tell("The conversation is close to its time limit. Offer the summary on the \"My visit\" page and begin to close.");
        }, nudge),
        setTimeout(() => live.tell("About one minute is left. Close now, in this order: a recap in one or two sentences, one step for today, a sentence saying that the summary with the sources is on the \"My visit\" page, and a warm goodbye."), end - 60000),
        setTimeout(() => endCall("time"), end + 20000) // the call is cut 20 seconds after the end time
      );
        };
    live
      .startVoice(lang, {
        onConnect: connected,
        onMode: liveMode,
        onAgent: liveAgent,
        onUser: liveUser,
        onCorrect: (text) => lastLive.id && text && updateTurn(lastLive.id, { text }),
        onInterrupt: () => av.quiet(),
        onEnd: () => endCall("service")
      })
      .then((ok) => {
        if (ok) connected();
        else if (!call.on && S.voice === "connecting") set({ voice: "off" });
      })
      .catch((e) => {
        if (dead) return;
        set({ voice: "off" });
        av.state("idle");
        const code = { denied: "mic-denied", nomic: "no-mic", library: "voice-library", connect: "voice-connect", unavailable: "voice-connect" }[e?.kind] || "voice-connect";
        emit("notice", { code, text: persona.notice(code, S.lang) });
        refresh();
      });
  }

  function endCall(reason) {
    const was = call.on;
    clearInterval(call.tick);
    for (const t of call.timers) clearTimeout(t);
    const exchanged = call.exchanged;
    call = { on: false, start: 0, tick: 0, timers: [], exchanged: false };
    live.stopVoice();
    av.quiet();
    av.state("idle");
    if (S.voice !== "off") set({ voice: "off" });
    refresh();
    if (!was || reason === "silent" || dead) return;
    emit("notice", { code: "session-ended", text: persona.notice("session-ended", S.lang) });
    if (!exchanged) return;
    // every session closes with the way to the summary
    const followUps = [{ label: persona.VISIT_LABEL[S.lang], route: "#visit" }];
    addTurn({ text: persona.closing(S.lang), lang: S.lang, via: "voice", kind: "answer", engine: "device", followUps });
    emit("suggest", followUps);
  }

  /* ------------------------------------------------------ listening ------------------------------------------------------ */

  // The frame's dictation, started straight from the tap.
  function frameDictation() {
    const ok = artifact.listenStart({
      onPartial: (text) => emit("heard", { text, final: false }),
      onFinal: (text) => {
        emit("heard", { text, final: true });
        dictating = null;
        if (S.voice === "listening") set({ voice: "off" });
        av.state("idle");
        if (text.trim()) ask(text, { via: "voice" });
        else emit("notice", { code: "not-heard", text: persona.notice("not-heard", S.lang) });
      },
      onState: (state) => {
        if (state === "idle" && dictating === "frame") {
          dictating = null;
          if (S.voice === "listening") set({ voice: "off" });
        }
      },
      onError: (kind) => {
        dictating = null;
        if (S.voice === "listening") set({ voice: "off" });
        av.state("idle");
        if (kind === "denied") emit("notice", { code: "mic-denied", text: persona.notice("mic-denied", S.lang) });
        refresh();
      }
    });
    if (!ok) return false;
    dictating = "frame";
    set({ voice: "listening" });
    av.state("listening");
    return true;
  }

  // Of the versions the browser heard, the one the reviewed answers match best.
  function bestHeard(list, lang) {
    let best = list[0] || "";
    let top = -1;
    for (const t of list) {
      let score = 0;
      try {
        score = Number(retrieval.best(index, t, { lang })?.score) || 0;
      } catch {
        score = 0;
      }
      if (score > top) {
        top = score;
        best = t;
      }
    }
    return best;
  }

  // The browser's own speech recognition: free, and used only when nothing else can listen.
  function browserDictation(step = 0) {
    const SR = browserSpeech();
    if (!SR) return false;
    const lang = S.lang;
    const chain = lang === "ar" ? ["ar-JO", "ar-SA", "ar"] : ["en-US"];
    if (step === 0 && !store.get("dictationNoted", false)) {
      store.set("dictationNoted", true); // said once, plainly
      emit("notice", { code: "dictation-privacy", text: persona.notice("dictation-privacy", lang) });
    }
    let rec;
    let finalText = "";
    let interim = "";
    let moved = false;
    let failed = false;
    try {
      rec = new SR();
      rec.lang = chain[step];
      rec.maxAlternatives = 5;
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (ev) => {
        const results = ev?.results || [];
        for (let i = ev.resultIndex || 0; i < results.length; i++) {
          const r = results[i];
          const alts = [];
          for (let k = 0; k < (r.length || 0); k++) if (r[k]?.transcript) alts.push(String(r[k].transcript).trim());
          if (!alts.length) continue;
          if (r.isFinal) finalText = (finalText + " " + bestHeard(alts, lang)).trim();
          else interim = alts[0];
        }
        emit("heard", { text: finalText || interim, final: false });
      };
      rec.onerror = (ev) => {
        const err = ev?.error || "";
        if (err === "language-not-supported" && step + 1 < chain.length) {
          moved = true;
          browserDictation(step + 1);
        } else if (err === "not-allowed" || err === "service-not-allowed") {
          failed = true;
          speechOff = true; // refused: the microphone button is not offered again in this visit
          emit("notice", { code: "mic-denied", text: persona.notice("mic-denied", lang) });
        } else if (err === "audio-capture") {
          failed = true;
          emit("notice", { code: "no-mic", text: persona.notice("no-mic", lang) });
        }
      };
      rec.onend = () => {
        if (moved || dictating !== rec) return;
        dictating = null;
        if (S.voice === "listening") set({ voice: "off" });
        av.state("idle");
        const heard = (finalText || interim).trim();
        if (heard) {
          emit("heard", { text: heard, final: true });
          ask(heard, { via: "voice" });
        } else if (!failed) emit("notice", { code: "not-heard", text: persona.notice("not-heard", lang) });
        refresh();
      };
      dictating = rec;
      rec.start();
    } catch {
      dictating = null;
      return false;
    }
    set({ voice: "listening" });
    av.state("listening");
    return true;
  }

  function dictate() {
    if (artifact.can.dictation && frameDictation()) return true;
    if (browserDictation()) return true;
    if (inFrame && config.siteUrl) emit("notice", { code: "own-page", text: persona.notice("own-page", S.lang), url: config.siteUrl });
    return false;
  }

  // Called straight from the tap on the microphone: the live voice when possible, else dictation, else nothing.
  function startListening() {
    if (dead) return;
    touch();
    if (S.voice === "connecting" || S.voice === "listening" || call.on) return;
    stopSpeech();
    if (online && live.canVoice() && S.consent.live !== false) return void askConsent((yes) => (yes ? startCall() : dictate()));
    dictate();
  }

  function stopListening() {
    if (call.on || S.voice === "connecting") return void endCall("user");
    if (dictating === "frame") return void artifact.listenStop();
    if (dictating) safe(() => dictating.stop());
  }

  /* ------------------------------------------------------ settings ------------------------------------------------------ */

  function setAvatar(a) {
    avatar = a || null;
    if (!avatar) return;
    av.state(call.on ? (S.voice === "speaking" ? "speaking" : "listening") : "idle");
  }

  function setLang(lang) {
    const l = lang === "en" ? "en" : "ar";
    if (l === S.lang) return;
    const inCall = call.on || S.voice === "connecting";
    if (inCall) endCall("silent"); // a call is held in one language: it ends, and the microphone starts a new one
    live.stopChat();
    stopSpeech();
    pendingClarify = null;
    // Only her greeting so far: it is said again in the new language. A conversation under way keeps its turns.
    const onlyGreeting = S.turns.length > 0 && S.turns.every((t) => t.role === "salma" && t.kind === "greeting");
    set(onlyGreeting ? { lang: l, turns: [] } : { lang: l });
    if (inCall) emit("notice", { code: "lang-changed", text: persona.notice("lang-changed", l) });
    emit("suggest", device.starters(l, S.about));
    if (onlyGreeting) greet();
  }

  function setCountry(country) {
    const c = country === "JO" || country === "OTHER" ? country : "";
    if (c === S.country) return;
    store.set("country", c);
    thread.country = "";
    set({ country: c });
    live.tell(contextNote());
  }

  function setAbout(about) {
    const a = ABOUTS.includes(about) ? about : "";
    if (a === S.about) return;
    store.set("about", a);
    thread.about = a;
    set({ about: a });
    emit("suggest", device.starters(S.lang, a));
    live.tell(contextNote());
  }

  // The list of films, when the page has loaded it (the module of videos.js or its items).
  function setVideos(list) {
    safe(() => device.setVideos(list));
  }

  function setSound(on) {
    const v = !!on;
    if (v) touch();
    store.set("sound", v);
    if (v !== S.sound) set({ sound: v });
    live.sound(v);
    if (!v) stopSpeech();
  }

  function clear() {
    gen++;
    for (const o of open.values()) safe(() => o.stop());
    open.clear();
    stopSpeech();
    if (call.on || S.voice === "connecting") endCall("silent");
    if (dictating) stopListening();
    live.reset();
    pendingClarify = null;
    consentWait = null;
    echoes = [];
    stash = { sources: [], cardIds: [] };
    lastLive = { id: null, at: 0 };
    lastUserText = "";
    thread = createThread();
    // Every trace of the conversation kept on this device goes: the questions, "My visit" notes and ticks, the game
    // score, who the questions were about. The marks of the device itself stay: the language, the place of care, the
    // chosen form of Dr Salma, that she has been met already, and that this device is a slow one.
    const keep = ["lang", "avatarMode", "met", "avatarSlow", "country"].map((key) => [key, store.get(key, null)]);
    if (typeof store.clearAll === "function") safe(() => store.clearAll());
    for (const key of ["visit", "visitChecks", "about", "myths", "mythsSeen", "learnTab", "journeyTrack", "sound", "dictationNoted"]) store.remove(key);
    for (const [key, value] of keep) if (value !== null && value !== undefined) store.set(key, value);
    tabStore.remove("consent.live");
    set({ turns: [], visit: { questions: [], steps: [] }, about: "", sound: true, consent: { live: null }, busy: inflight > 0, voice: "off", sessionMs: 0 });
    refresh();
    av.face("neutral");
    av.state("idle");
    emit("suggest", device.starters(S.lang, ""));
    emit("notice", { code: "cleared", text: persona.notice("cleared", S.lang) });
  }

  /* ---------------------------------------------------- start and end ---------------------------------------------------- */

  const onOnline = () => {
    online = true;
    refresh();
  };
  const onOffline = () => {
    online = false;
    refresh();
    emit("notice", { code: "offline", text: persona.notice("offline", S.lang) });
  };
  if (root && env.online === undefined) {
    root.addEventListener("online", onOnline);
    root.addEventListener("offline", onOffline);
  }

  function destroy() {
    if (dead) return;
    gen++;
    for (const o of open.values()) safe(() => o.stop());
    open.clear();
    stopSpeech();
    if (call.on || S.voice === "connecting") endCall("silent");
    if (dictating) stopListening();
    live.reset();
    dead = true;
    if (indexTimer) clearTimeout(indexTimer);
    indexSteps = null;
    avatar = null;
    handlers.clear();
    if (root && env.online === undefined) {
      root.removeEventListener("online", onOnline);
      root.removeEventListener("offline", onOffline);
    }
  }

  refresh();
  device.loadClips().then(refresh, () => {});
  if (server && typeof server.probe === "function") {
    Promise.resolve(safe(() => server.probe()))
      .then((has) => {
        if (dead || !has) return;
        serverHas = { ok: !!has.ok, ai: !!has.ai, voice: !!has.voice };
        refresh();
        if (serverHas.ok && typeof server.review === "function") {
          return Promise.resolve(server.review()).then((map) => {
            signedOff = map && typeof map === "object" ? map : {};
            emit("review", signedOff); // the page takes the "awaiting review" stamp off what the specialists signed
          });
        }
      })
      .catch(() => {});
  }

  return {
    on(event, handler) {
      if (typeof handler !== "function") return () => {};
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event).add(handler);
      return () => handlers.get(event)?.delete(handler);
    },
    setAvatar,
    setLang,
    setCountry,
    setAbout,
    setVideos,
    setSound,
    greet,
    ask,
    answerClarify,
    explain,
    startListening,
    stopListening,
    stopSpeaking: stopSpeech,
    consent,
    clear,
    destroy,
    unlock: touch,
    server, // for the page's own use: anonymous counts, feedback, the sign-off list (null when there is no server)
    suggestions: () => device.starters(S.lang, S.about),
    // what the conversation has established so far: { about, age, pregnancy, country, last, said, turns }
    thread: () => ({ ...device.snapshot(thread), country: S.country || thread.country || "" }),
    // the specialists' sign-off read from the server: { "<card or topic id>": { status, reviewer, at } } ({} with no server)
    signedOff: () => signedOff,
    get state() {
      return S;
    }
  };
}
