// What it does: inside the preview frame only, lets Dr Salma write an answer with the frame's AI, speak it with the
//   frame's voice and listen through the frame's dictation. Everywhere else this file stays asleep.
// What it costs: nothing for the campaign; the frame asks the viewer before the first use.
// Use: createArtifactEngine({ kb, health, index, retrieval, config, env, onChange }) gives
//   can (what is lit up), ask(), speak(), stopSpeaking(), listenStart(), listenStop().
// Every AI answer is written under the one reviewed instruction (core/grounding.js), tied to the reviewed answers
//   and passages sent with the question, must come back as { reply, source_ids, card_ids, topic_ids, follow_up },
//   and is checked: unknown ids are dropped, forbidden wording and numbers the material does not contain are refused.
// This is the only file that touches the frame's helper object.

import { detectLang } from "./text.js";
import { BRIDGE_OPENING } from "./persona.js";
import { buildPrompt, parseAnswer, checkGrounded } from "./grounding.js";
import { splitForSpeech } from "./engine-device.js";

const uniq = (list) => [...new Set((list || []).filter(Boolean))];
const fail = (kind) => Object.assign(new Error(kind), { kind });
const SPEAK_LIMIT = 1900; // the frame's voice takes up to 2,000 characters at a time

// Removes list marks, emphasis marks, bracketed codes and web addresses: the reply is plain speech.
export function plain(text) {
  return String(text == null ? "" : text)
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/\[[A-Z][A-Z0-9-]{1,30}(?:[\s,;]+[A-Z][A-Z0-9-]{1,30})*\]/g, " ")
    .replace(/\*\*|__|`/g, "")
    .replace(/^[ \t]*#{1,6}[ \t]*/gm, "")
    .replace(/^[ \t]*[*•-][ \t]+/gm, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .replace(/ ([،,.؟?!])/g, "$1")
    .trim();
}

// While the answer is still being written: the part of "reply" that has arrived so far.
function replySoFar(text) {
  const m = /"reply"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(String(text || ""));
  if (!m) return "";
  try {
    return JSON.parse('"' + m[1].replace(/\\$/, "") + '"');
  } catch {
    return m[1].replace(/\\n/g, "\n").replace(/\\"/g, '"');
  }
}

// The name under which the preview frame offers its helper. This line is the only place in the project that knows it.
export const FRAME_HELPER = "claude";

export function createArtifactEngine({ kb, health = null, index = null, retrieval = null, config = {}, env = {}, onChange = () => {} }) {
  // The frame's helper object (present only inside the preview frame; it carries a single function, "use").
  // The checks hand a stand-in as env.frame.
  const host = env.frame !== undefined ? env.frame : typeof window !== "undefined" ? window[FRAME_HELPER] : null;
  const available = !!host && typeof host.use === "function";

  const can = { sample: false, tts: false, dictation: false };
  let sample = null;
  let tts = null;
  let dictation = null;
  let restUntil = 0; // after "too many requests": wait before the next try
  const cards = new Map((kb?.cards || []).map((c) => [c.id, c]));
  const knownSource = (id) => !!(kb?.sources?.[id] || health?.sources?.[id]);
  const healthSource = (id) => !!health?.sources?.[id] && !kb?.sources?.[id];

  function light(name, value) {
    if (can[name] === value) return;
    can[name] = value;
    try {
      onChange({ ...can });
    } catch {
      /* the page decides what to do with it */
    }
  }

  // The frame may answer late or not at all: the page is drawn first and each ability lights up when it arrives.
  function acquire(name, done) {
    if (!available) return;
    let p;
    try {
      p = Promise.resolve(host.use(name));
    } catch {
      return;
    }
    p.then((v) => v && done(v)).catch(() => {});
  }

  /* ------------------------------------------------ the frame's voice ------------------------------------------------ */

  let ttsState = "idle";
  let ttsWaiters = [];
  let position = { ms: 0, at: 0 };
  let speaking = null;

  acquire("tts", (t) => {
    if (typeof t.speak !== "function") return;
    tts = t;
    try {
      t.onState?.(({ state } = {}) => {
        ttsState = state || "idle";
        if (ttsState === "speaking") position = { ms: 0, at: Date.now() };
        const w = ttsWaiters;
        ttsWaiters = [];
        for (const f of w) f(ttsState);
      });
      t.onPosition?.(({ ms } = {}) => {
        if (typeof ms === "number") position = { ms, at: Date.now() };
      });
    } catch {
      /* speaking still works without the progress events */
    }
    light("tts", true);
  });

  const untilIdle = () => new Promise((ok) => (ttsState === "speaking" ? ttsWaiters.push(function wait(s) { s === "speaking" ? ttsWaiters.push(wait) : ok(); }) : ok()));

  // Speaks a text. Gives { ended, stop(), clock() }; onSegment(part, clock) is called as each part starts.
  function speak(text, lang, { onSegment } = {}) {
    if (!tts) return null;
    stopSpeaking();
    const parts = splitForSpeech(text, SPEAK_LIMIT);
    const clock = () => (ttsState === "speaking" ? position.ms + (Date.now() - position.at) : position.ms);
    const handle = { stopped: false, clock, ended: null, stop: () => stopSpeaking(handle) };
    speaking = handle;
    handle.ended = (async () => {
      for (const part of parts) {
        if (handle.stopped) return false;
        position = { ms: 0, at: Date.now() };
        try {
          onSegment?.(part, clock);
        } catch {
          /* captions carry the answer */
        }
        try {
          await tts.speak(part, { language: lang === "en" ? "en" : "ar", voice: "airy", rate: 1 });
        } catch (e) {
          const code = e?.code || "";
          if (code === "not_granted") {
            tts = null;
            light("tts", false);
          }
          if (speaking === handle) speaking = null;
          return false;
        }
        await untilIdle();
      }
      if (speaking === handle) speaking = null;
      return !handle.stopped;
    })();
    return handle;
  }

  function stopSpeaking(only) {
    const h = speaking;
    if (!h || (only && only !== h)) return;
    h.stopped = true;
    speaking = null;
    try {
      const p = tts?.stop?.();
      if (p && p.catch) p.catch(() => {});
    } catch {
      /* already silent */
    }
    const w = ttsWaiters;
    ttsWaiters = [];
    ttsState = "idle";
    for (const f of w) f("idle");
  }

  /* ---------------------------------------------- the frame's dictation ---------------------------------------------- */

  let ears = null; // the hooks of the person listening now

  acquire("dictation", (d) => {
    if (typeof d.start !== "function") return;
    dictation = d;
    try {
      d.onPartial?.(({ text } = {}) => ears?.onPartial?.(String(text || "")));
      d.onFinal?.(({ text } = {}) => ears?.onFinal?.(String(text || "")));
      d.onState?.(({ state, reason } = {}) => ears?.onState?.(state || "idle", reason || ""));
    } catch {
      /* dictation still starts and stops */
    }
    light("dictation", true);
  });

  // Called straight from the click: nothing is awaited before the frame's dictation starts.
  function listenStart(hooks = {}) {
    if (!dictation) return false;
    ears = hooks;
    try {
      const p = dictation.start();
      if (p && p.catch) {
        p.catch((e) => {
          if ((e?.code || "") === "not_granted") {
            dictation = null; // the viewer said no: the microphone is not offered again
            light("dictation", false);
            hooks.onError?.("denied");
          } else hooks.onError?.("failed");
        });
      }
      return true;
    } catch {
      hooks.onError?.("failed");
      return false;
    }
  }

  function listenStop() {
    if (!dictation) return;
    try {
      const p = dictation.stop?.();
      if (p && p.catch) p.catch(() => {});
    } catch {
      /* already stopped */
    }
  }

  /* -------------------------------------------------- the frame's AI -------------------------------------------------- */

  acquire("sample", (s) => {
    if (typeof s !== "function") return;
    sample = s;
    light("sample", true);
  });

  const canAsk = () => !!sample && Date.now() >= restUntil;
  const allSources = { ...(kb?.sources || {}), ...(health?.sources || {}) };
  const pendingHealth = () => (config.review?.health || "pending") !== "reviewed";

  function find(query, lang) {
    let hits = [];
    let passages = [];
    try {
      hits = (retrieval?.search && index && retrieval.search(index, query, { lang, limit: 6 })) || [];
    } catch {
      hits = [];
    }
    try {
      passages = (retrieval?.passages && index && retrieval.passages(index, query, { lang, limit: 6 })) || [];
    } catch {
      passages = [];
    }
    return { cards: hits.filter((h) => h.card).slice(0, 4), topics: hits.filter((h) => h.topic).slice(0, 2), passages };
  }

  // One question for the frame's AI. query: the question joined to the one it continues, for the search.
  // Resolves { kind, text, sources, cardIds, topicIds, followUps, pending }.
  // Rejects with kind "unavailable", "denied", "limit", "empty", "wording", "number" or "failed"; the caller then
  // answers from the device.
  async function ask({ text, query, lang, country = "", about = "", history = [], signal, onPart } = {}) {
    if (!sample) throw fail("unavailable");
    if (Date.now() < restUntil) throw fail("limit");
    const l = detectLang(text, lang === "en" ? "en" : "ar");
    const found = find(query || text, l);
    const past = history.map((t) => ({ role: t.role === "user" ? "user" : "salma", text: String(t.text || "") }));
    const prompt = buildPrompt({
      question: text,
      lang: l,
      country,
      about,
      history: past,
      cards: found.cards,
      topics: found.topics,
      passages: found.passages,
      sources: allSources,
      edition: kb?.meta?.evidenceChecked || kb?.meta?.edition || "",
      pendingTopics: pendingHealth()
    });
    // The frame's AI remembers nothing and takes one message: the instruction and the material travel every time.
    const input = prompt.system + "\n\n" + prompt.user;

    let raw;
    try {
      const out = await sample(input, {
        modelTier: "default",
        signal,
        onText: (p) => {
          const soFar = plain(replySoFar(p?.text));
          if (soFar && onPart) onPart(soFar);
        }
      });
      raw = out && typeof out === "object" ? out.text : out;
    } catch (e) {
      const code = e?.code || "";
      if (code === "not_granted") {
        sample = null; // the viewer said no: the AI is not offered again
        light("sample", false);
        throw fail("denied");
      }
      if (code === "rate_limited") {
        restUntil = Date.now() + 60000;
        throw fail("limit");
      }
      throw fail(e?.name === "AbortError" ? "aborted" : "failed");
    }

    const parsed = parseAnswer(raw, { kb, health, lang: l, allowed: prompt.allowed });
    if (!parsed.ok) throw fail(parsed.reason === "wording" ? "wording" : "empty");
    const grounded = checkGrounded({ reply: parsed.reply, material: prompt.material, question: text, history: past, extra: country === "JO" ? [911] : [] });
    if (!grounded.ok) throw fail("number");

    const cardIds = parsed.card_ids.filter((id) => cards.has(id));
    let sources = parsed.source_ids.filter(knownSource);
    if (!sources.length && retrieval?.inferSources && index && (found.cards.length || found.topics.length || found.passages.length)) {
      try {
        sources = uniq(retrieval.inferSources(index, query || text, parsed.reply) || []).filter(knownSource);
      } catch {
        sources = [];
      }
    }
    if (!sources.length && cardIds.length) sources = uniq(cardIds.flatMap((id) => cards.get(id).sources || [])).filter(knownSource);
    const opening = BRIDGE_OPENING[l].replace(/[،,]\s*$/, "");
    return {
      kind: parsed.reply.startsWith(opening) ? "bridge" : "answer",
      text: parsed.reply,
      sources,
      cardIds,
      topicIds: parsed.topic_ids,
      followUps: parsed.follow_up.map((q) => ({ label: q, text: q })),
      pending: pendingHealth() && (parsed.topic_ids.length > 0 || sources.some(healthSource))
    };
  }

  return {
    available,
    can,
    canAsk,
    ask,
    speak,
    stopSpeaking: () => stopSpeaking(),
    listenStart,
    listenStop
  };
}
