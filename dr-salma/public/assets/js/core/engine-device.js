// What it does: answers on the device itself, from the reviewed answers and the health library, word for word,
//   with their sources. It also plays a recorded answer when a current recording exists.
// What it costs: nothing. It works offline and sends nothing anywhere.
// Use: createDeviceEngine({ kb, health, index, retrieval, config, env }) gives
//   answer(), bridge(), related(), starters(), clipFor(), play(), unlock(), stop().
// A recording is played only when its fingerprint equals the fingerprint of the exact text on the screen,
//   so the sound can never say something different from the reviewed words.

import * as persona from "./persona.js";

// FNV-1a, 32 bits, over the UTF-16 units of the exact text, as 8 hex digits.
// The recording tool computes the same value; a changed text stops playing until it is recorded again.
export function fingerprint(text) {
  const s = String(text == null ? "" : text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ("0000000" + h.toString(16)).slice(-8);
}

// Cuts a long text into parts of at most `max` characters, at the end of a sentence where it can.
export function splitForSpeech(text, max) {
  const out = [];
  let rest = String(text || "").trim();
  while (rest.length > max) {
    const part = rest.slice(0, max);
    const cut = Math.max(part.lastIndexOf("\n"), part.lastIndexOf(". "), part.lastIndexOf("؟ "), part.lastIndexOf("? "), part.lastIndexOf("! "), part.lastIndexOf("، "));
    const at = cut > max * 0.4 ? cut + 1 : max;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) out.push(rest);
  return out;
}

const uniq = (list) => [...new Set((list || []).filter(Boolean))];
const pick = (lang) => (lang === "en" ? "en" : "ar");
const SILENCE = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";

export function createDeviceEngine({ kb, health = null, index = null, retrieval = null, config = {}, env = {} }) {
  const cards = new Map((kb?.cards || []).map((c) => [c.id, c]));
  const topics = new Map((health?.topics || []).map((t) => [t.id, t]));
  const pendingHealth = () => (config.review?.health || "pending") !== "reviewed";

  /* ------------------------------------------- reviewed answers ------------------------------------------- */

  const chipOf = (card, lang) => (card?.chip && card.chip[pick(lang)]) || "";
  const mentionsJordan = (card) => /\bJordan/i.test(card?.en || "") || /الأردن/.test(card?.ar || "");

  function search(text, lang, opts = {}) {
    if (!retrieval?.search || !index || !text) return [];
    try {
      return retrieval.search(index, text, { lang: pick(lang), limit: 6, ...opts }) || [];
    } catch {
      return [];
    }
  }

  // Up to three related question buttons for a reviewed answer.
  function related(card, lang, max = 3) {
    const out = [];
    const seen = new Set([card.id]);
    const add = (c) => {
      const label = chipOf(c, lang);
      if (!c || seen.has(c.id) || !label || out.length >= max) return;
      seen.add(c.id);
      out.push({ label, cardId: c.id });
    };
    const query = chipOf(card, lang) || card.title || "";
    for (const r of search(query, lang, card.module ? { module: card.module } : {})) if (r.card) add(r.card);
    if (card.module) for (const c of cards.values()) if (c.module === card.module) add(c);
    return out;
  }

  function fromCard(card, lang, country) {
    const l = pick(lang);
    const text = card[l] || card[l === "ar" ? "en" : "ar"] || "";
    const note = mentionsJordan(card) ? persona.jordanNote(l, country) : "";
    return {
      kind: "answer",
      text,
      cardIds: [card.id],
      topicIds: [],
      sources: uniq(card.sources),
      pending: false,
      followUps: related(card, l),
      nextStep: note || persona.nextStep(l, card.module || "default"),
      askCountry: !!note && !country,
      clipId: card.id,
      urgency: card.urgency || "routine"
    };
  }

  function sectionOf(topic, key) {
    const list = topic.sections || [];
    return list.find((s) => s.key === key) || list.find((s) => s.key === "what") || list[0] || null;
  }

  // A health-library answer: the summary, then up to four points of the best-matching section, word for word.
  function fromTopic(topic, sectionKey, lang) {
    const l = pick(lang);
    const section = sectionOf(topic, sectionKey);
    const points = (section?.points || []).slice(0, 4);
    const lines = [topic.summary?.[l] || ""];
    if (section?.title?.[l]) lines.push(section.title[l]);
    for (const p of points) lines.push(p[l] || "");
    const srcs = uniq(points.flatMap((p) => p.src || []));
    const title = topic.title?.[l] || topic.id;
    return {
      kind: "answer",
      text: lines.filter(Boolean).join("\n"),
      cardIds: [],
      topicIds: [topic.id],
      sectionKey: section?.key || null,
      sources: srcs.length ? srcs : uniq((topic.sources || []).map((s) => (typeof s === "string" ? s : s.id))),
      pending: pendingHealth(),
      followUps: [{ label: `${persona.TOPIC_LABEL[l]}: ${title}`, topicId: topic.id, route: "#topic-" + topic.id }],
      nextStep: persona.nextStep(l, "topic"),
      askCountry: false,
      clipId: null,
      urgency: "routine"
    };
  }

  // The "to the best of my verified information" answer with the closest reviewed questions.
  function bridge({ text, lang, country = "" }) {
    const l = pick(lang);
    const followUps = [];
    const seen = new Set();
    for (const r of search(text, l)) {
      if (followUps.length >= 3) break;
      if (r.card && chipOf(r.card, l) && !seen.has(r.card.id)) {
        seen.add(r.card.id);
        followUps.push({ label: chipOf(r.card, l), cardId: r.card.id });
      } else if (r.topic && r.topic.title?.[l] && !seen.has(r.topic.id)) {
        seen.add(r.topic.id);
        followUps.push({ label: r.topic.title[l], topicId: r.topic.id });
      }
    }
    const b = persona.bridge(l, country, followUps.length > 0);
    return {
      kind: "bridge",
      text: b.text,
      cardIds: [],
      topicIds: [],
      sources: b.sources.filter((id) => !kb?.sources || kb.sources[id]),
      pending: false,
      followUps,
      nextStep: persona.nextStep(l, "bridge"),
      askCountry: false,
      clipId: null,
      urgency: "routine"
    };
  }

  // The best match for a question: { type, card?, topic?, section?, score, confident } or null.
  function match(text, lang) {
    if (!retrieval?.best || !index) return null;
    let hit = null;
    try {
      hit = retrieval.best(index, text, { lang: pick(lang) });
    } catch {
      hit = null;
    }
    if (!hit || (!hit.card && !hit.topic)) return null;
    return { type: hit.type || (hit.card ? "card" : "topic"), ...hit };
  }

  // The device answer for a question, a question button (cardId) or a library topic (topicId).
  // Returns the answer and whether it is a confident reviewed answer.
  function answer({ text = "", lang, country = "", cardId, topicId, sectionKey, hit } = {}) {
    if (cardId && cards.has(cardId)) return { ...fromCard(cards.get(cardId), lang, country), confident: true };
    if (topicId && topics.has(topicId)) return { ...fromTopic(topics.get(topicId), sectionKey, lang), confident: true };
    const m = hit === undefined ? match(text, lang) : hit;
    if (m && m.confident) {
      if (m.card) return { ...fromCard(m.card, lang, country), confident: true };
      if (m.topic) {
        const key = sectionKey || (typeof m.section === "string" ? m.section : m.section?.key);
        return { ...fromTopic(m.topic, key, lang), confident: true };
      }
    }
    return { ...bridge({ text, lang, country }), confident: false };
  }

  // Opening question buttons, fitted to who the question is about. Never required, never stored with a name.
  const MODULES_FOR = {
    self: ["winter", "cancer", "access", "after"],
    pregnant: ["pregnancy", "after", "access"],
    child: ["children", "after", "access"],
    elder: ["winter", "access", "after"],
    "": ["winter", "pregnancy", "children", "cancer", "after", "access"]
  };
  const GROUPS_FOR = { self: ["gyn"], pregnant: ["pregnancy", "medicines"], child: ["diseases"], elder: ["diseases"], "": [] };

  function starters(lang, about = "", max = 5) {
    const l = pick(lang);
    const order = MODULES_FOR[about] || MODULES_FOR[""];
    const byModule = order.map((m) => [...cards.values()].filter((c) => c.module === m && chipOf(c, l)));
    const out = [];
    // one from each module in turn, so that the row is varied
    for (let round = 0; out.length < max && round < 6; round++) {
      let added = false;
      for (const list of byModule) {
        if (out.length >= max) break;
        if (list[round]) {
          out.push({ label: chipOf(list[round], l), cardId: list[round].id });
          added = true;
        }
      }
      if (!added) break;
    }
    const groups = GROUPS_FOR[about] || [];
    for (const t of topics.values()) {
      if (out.length >= max + 1) break;
      if (groups.includes(t.group) && t.title?.[l]) out.push({ label: t.title[l], topicId: t.id });
    }
    return out;
  }

  /* ------------------------------------------- recorded answers ------------------------------------------- */

  let clipsP = null;
  let clipsBase = "";
  let clipsCount = 0;
  let clipsKnown = false;

  function loadClips() {
    if (clipsP) return clipsP;
    if (env.clips && typeof env.clips === "object") {
      clipsP = Promise.resolve(env.clips);
    } else if (config.salma?.clips && typeof fetch === "function" && typeof document !== "undefined") {
      let url = config.salma.clips;
      try {
        url = new URL(config.salma.clips, document.baseURI).href;
        clipsBase = url;
      } catch {
        /* keep the plain path */
      }
      clipsP = fetch(url, { cache: "no-cache" })
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}));
    } else {
      clipsP = Promise.resolve({});
    }
    clipsP = clipsP.then((c) => {
      const table = c && typeof c === "object" ? c : {};
      clipsKnown = true;
      clipsCount = ["ar", "en"].reduce((n, l) => n + (table[l] && typeof table[l] === "object" ? Object.keys(table[l]).length : 0), 0);
      return table;
    });
    return clipsP;
  }

  function resolveSrc(src) {
    if (typeof document === "undefined") return src;
    try {
      // "assets/…" is read from the app's folder; a bare file name is read from the folder of the list itself
      const base = /^(assets\/|\/|[a-z]+:)/i.test(src) ? document.baseURI : clipsBase || document.baseURI;
      return new URL(src, base).href;
    } catch {
      return src;
    }
  }

  // The address of a current recording for this answer, or null. Current = same fingerprint as the exact text.
  async function clipFor(id, lang, text) {
    if (!id) return null;
    const table = await loadClips();
    const entry = table?.[pick(lang)]?.[id];
    if (!entry || typeof entry !== "object" || !entry.src || !entry.h) return null;
    if (String(entry.h).toLowerCase() !== fingerprint(text)) return null;
    return resolveSrc(String(entry.src));
  }

  /* ------------------------------------------------ sound ------------------------------------------------ */

  let ctx = env.audio || null;
  let el = null;
  let node = null;
  let analyser = null;
  let bins = null;
  let unlocked = false;
  let playing = null;

  function audioContext() {
    if (ctx) return ctx;
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function element() {
    if (el || typeof Audio !== "function") return el;
    el = new Audio();
    el.preload = "auto";
    return el;
  }

  // Called from the first tap: some phones play sound only after a tap has started one.
  // Nothing is prepared unless there is something to play (a recording or the phone's own voice).
  function unlock() {
    if (unlocked) return;
    if (!clipsKnown) {
      loadClips(); // the list is not read yet: the next tap unlocks
      return;
    }
    unlocked = true;
    if (!clipsCount) return;
    try {
      const a = element();
      if (a) {
        a.src = SILENCE;
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      }
      const c = audioContext();
      if (c && c.state === "suspended" && c.resume) c.resume().catch(() => {});
    } catch {
      /* sound stays off; captions carry the answer */
    }
  }

  // Plays a recording. Gives { frequency(), sampleRate, fftSize, clock(), ended, stop() }; ended resolves true when it played to the end.
  function play(src) {
    stop();
    const a = element();
    if (!a) return null;
    const c = audioContext();
    try {
      if (c && !node) {
        node = c.createMediaElementSource(a);
        analyser = c.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.5;
        node.connect(analyser);
        analyser.connect(c.destination);
        bins = new Uint8Array(analyser.frequencyBinCount);
      }
      if (c && c.state === "suspended" && c.resume) c.resume().catch(() => {});
    } catch {
      analyser = null;
    }
    let settle;
    const ended = new Promise((ok) => (settle = ok));
    const handle = {
      frequency: analyser ? () => (analyser.getByteFrequencyData(bins), bins) : null,
      sampleRate: c?.sampleRate || 48000,
      fftSize: analyser?.fftSize || 0,
      clock: () => (a.currentTime || 0) * 1000,
      ended,
      stop() {
        if (playing !== handle) return;
        playing = null;
        try {
          a.pause();
        } catch {
          /* already stopped */
        }
        a.onended = a.onerror = null;
        settle(false);
      }
    };
    playing = handle;
    a.onended = () => {
      if (playing === handle) playing = null;
      settle(true);
    };
    a.onerror = () => {
      if (playing === handle) playing = null;
      settle(false);
    };
    a.src = src;
    try {
      const p = a.play();
      if (p && p.catch) p.catch(() => a.onerror && a.onerror());
    } catch {
      a.onerror && a.onerror();
    }
    return handle;
  }

  // The phone's own voice: off unless the settings turn it on.
  function canDeviceVoice() {
    return config.salma?.deviceVoice === true && typeof globalThis.speechSynthesis === "object" && typeof globalThis.SpeechSynthesisUtterance === "function";
  }

  function deviceVoice(text, lang) {
    if (!canDeviceVoice()) return null;
    stop();
    let settle;
    const ended = new Promise((ok) => (settle = ok));
    const started = Date.now();
    const u = new globalThis.SpeechSynthesisUtterance(String(text));
    u.lang = pick(lang) === "ar" ? "ar-SA" : "en-US";
    u.rate = 0.95;
    const handle = {
      frequency: null,
      clock: () => Date.now() - started,
      ended,
      stop() {
        if (playing !== handle) return;
        playing = null;
        try {
          globalThis.speechSynthesis.cancel();
        } catch {
          /* nothing to cancel */
        }
        settle(false);
      }
    };
    u.onend = () => {
      if (playing === handle) playing = null;
      settle(true);
    };
    u.onerror = () => {
      if (playing === handle) playing = null;
      settle(false);
    };
    playing = handle;
    try {
      globalThis.speechSynthesis.cancel();
      globalThis.speechSynthesis.speak(u);
    } catch {
      playing = null;
      settle(false);
    }
    return handle;
  }

  function stop() {
    if (playing) playing.stop();
  }

  return {
    answer,
    match,
    bridge,
    related,
    starters,
    card: (id) => cards.get(id) || null,
    topic: (id) => topics.get(id) || null,
    loadClips,
    clipFor,
    hasClips: () => clipsCount > 0,
    canDeviceVoice,
    unlock,
    play,
    deviceVoice,
    stop,
    audio: () => ctx
  };
}
