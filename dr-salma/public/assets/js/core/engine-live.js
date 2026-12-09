// What it does: is the line between the app and the voice service (see "live" in config.js). It opens a spoken
//   conversation or a written one, passes on what is said, and reports back what Dr Salma answers. It draws nothing.
// What it costs: this is the only part of the app that may cost money. It is off when "on" is false, when the two ids
//   are empty, inside a frame, offline, or when the person has not agreed to the notice. The service's library is
//   fetched only when a live conversation actually starts.
// Use: createLiveEngine({ config, env, tools }) gives allowed(), canVoice(), canChat(), startVoice(), stopVoice(),
//   say(), tell(), ask(), outputFrequency(), outputLevel(), reset().
//   tools.onSources / tools.onUrgency are called when the AI asks the page to show sources or to flag urgency.

// The service's browser library: its folder (overridden by config.live.sdk), its file, and the entry object it carries.
const LIB = { path: "assets/vendor/voice/", file: "client.js", mark: "Conversation" };

const fail = (kind, e) => Object.assign(e instanceof Error ? e : new Error(String(e || kind)), { kind });

export function createLiveEngine({ config = {}, env = {}, tools = {} }) {
  const V = config.live || {};
  const root = typeof window !== "undefined" ? window : null;

  let libP = null;
  let lib = env.voiceLib || null;
  let voice = null;
  let starting = false;
  let gen = 0;
  let H = {};
  let route = "";
  let chat = null;
  let chatP = null;
  let chatLang = "";
  let chatGen = 0;
  let noted = "";
  let job = null;
  let hist = [];

  /* --------------------------- who may use the live conversation, and can this browser hold one --------------------------- */

  function reviewer() {
    if (env.review !== undefined) return !!env.review;
    if (!V.reviewCode || !root) return false;
    try {
      return new URLSearchParams(root.location.search).get("review") === String(V.reviewCode);
    } catch {
      return false;
    }
  }
  function allowed() {
    return !!(V.voice || V.chat) && (V.on === true || (V.on === "review" && reviewer()));
  }
  function online() {
    if (env.inFrame === true || env.online === false) return false;
    if (env.voiceLib) return true; // a library handed in directly (the checks) needs no page
    if (!root) return false;
    return /^(https?|capacitor|ionic):$/.test(root.location.protocol) && root.navigator.onLine !== false && typeof root.WebSocket === "function";
  }
  function canChat() {
    return allowed() && !!V.chat && online();
  }
  function canVoice() {
    if (!(allowed() && !!V.voice && online())) return false;
    if (env.microphone !== undefined) return !!env.microphone;
    return !!root && root.isSecureContext !== false && !!(root.navigator.mediaDevices && root.navigator.mediaDevices.getUserMedia);
  }

  /* ------------------------------------------------- the service's library ------------------------------------------------- */

  const base = () => V.sdk || LIB.path;
  function url(file) {
    try {
      return new URL(base() + file, document.baseURI).href;
    } catch {
      return base() + file;
    }
  }
  function findLib() {
    if (!root) return null;
    // The one line that finds the library: the page's own plain value that carries the library's entry object.
    return Object.getOwnPropertyNames(root).map((k) => (Object.getOwnPropertyDescriptor(root, k) || {}).value).find((v) => v && typeof v === "object" && v[LIB.mark] && typeof v[LIB.mark].startSession === "function") || null;
  }
  // The library is part of the app's own files and is fetched only when a live conversation is wanted.
  function loadLib() {
    if (lib) return Promise.resolve(lib);
    if (libP) return libP;
    libP = new Promise((ok, no) => {
      lib = findLib();
      if (lib) return ok(lib);
      if (typeof document === "undefined") return no(new Error("library"));
      const s = document.createElement("script");
      s.src = url(LIB.file);
      s.async = true;
      s.onload = () => {
        lib = findLib();
        if (lib) ok(lib);
        else no(new Error("library"));
      };
      s.onerror = () => no(new Error("library"));
      document.head.appendChild(s);
    }).catch((e) => {
      libP = null;
      throw e;
    });
    return libP;
  }

  // What Dr Salma said, as it is shown: without the stage directions meant for the voice and without list or heading marks.
  function clean(text) {
    let t = String(text == null ? "" : text);
    try {
      if (lib && typeof lib.stripAudioTags === "function") t = lib.stripAudioTags(t);
    } catch {
      /* keep the text as it came */
    }
    return t
      .replace(/\[[a-z][a-z '-]{1,28}\]/gi, " ")
      .replace(/\*\*|__|`/g, "")
      .replace(/^[ \t]*#{1,6}[ \t]*/gm, "")
      .replace(/^[ \t]*[*•-][ \t]+/gm, "")
      .replace(/[ \t]+/g, " ")
      .replace(/ ?\n ?/g, "\n")
      .replace(/\n{2,}/g, "\n")
      .trim();
  }

  // The last few turns, so that a new connection can be told what was already said.
  function remember(who, text) {
    const t = String(text || "").replace(/\s+/g, " ").trim();
    if (!t) return;
    hist.push({ who, text: t.slice(0, 280) });
    if (hist.length > 8) hist = hist.slice(-8);
  }
  function recap() {
    if (!hist.length) return "";
    return (
      "Page note: this conversation began earlier on the same page. What was said so far, oldest first. " +
      hist.map((h) => (h.who === "user" ? "The person: " : "Dr Salma: ") + h.text).join(" ") +
      " Carry on from here without greeting again."
    );
  }

  function denied(e) {
    const n = (e && e.name) || "";
    const m = String((e && e.message) || e || "");
    return n === "NotAllowedError" || n === "SecurityError" || n === "NotFoundError" || /permission|denied|not allowed|requested device not found/i.test(m);
  }
  function why(e) {
    const n = (e && e.name) || "";
    return n === "NotFoundError" ? "nomic" : denied(e) ? "denied" : (e && e.message) === "library" ? "library" : "connect";
  }

  // What the AI may ask the page to do. The answers go back to the AI as short words.
  function clientTools() {
    const list = (v) => (Array.isArray(v) ? v.map((x) => String(x)) : typeof v === "string" && v ? v.split(/[\s,;]+/) : []);
    return {
      show_sources: (p = {}) => {
        try {
          tools.onSources?.({ source_ids: list(p.source_ids), card_ids: list(p.card_ids) });
        } catch {
          /* the answer is still shown */
        }
        return "shown";
      },
      flag_urgency: (p = {}) => {
        try {
          tools.onUrgency?.({ level: String(p.level || "") });
        } catch {
          /* the device check already ran */
        }
        return "noted";
      }
    };
  }

  /* -------------------------------------------------- the spoken conversation -------------------------------------------------- */

  // hooks: onConnect, onStatus, onMode, onInterrupt, onCorrect, onError, onAgent(text, first), onUser(text), onEnd(reason)
  function startVoice(lang, hooks = {}) {
    if (voice || starting) return Promise.resolve(false);
    if (!canVoice()) return Promise.reject(fail("unavailable"));
    starting = true;
    H = hooks;
    const mine = ++gen;
    const live = () => mine === gen;
    let greeted = false;
    stopChat();
    const opts = (type) => ({
      agentId: V.voice,
      connectionType: type,
      useWakeLock: true,
      overrides: { agent: { language: lang === "ar" ? "ar" : "en" } },
      workletPaths: { rawAudioProcessor: url("rawAudioProcessor.js"), audioConcatProcessor: url("audioConcatProcessor.js") },
      libsampleratePath: url("libsamplerate.worklet.js"),
      clientTools: clientTools(),
      // the line is known here before the page is told it is open, so that the page's first note can be sent
      onConversationCreated: (c) => {
        if (live()) {
          voice = c;
          route = type;
        }
      },
      onConnect: (p) => {
        if (!live()) return;
        starting = false;
        H.onConnect?.(p && p.conversationId);
      },
      onStatusChange: (p) => live() && H.onStatus?.(p && p.status),
      onModeChange: (p) => live() && H.onMode?.(p && p.mode),
      onInterruption: () => live() && H.onInterrupt?.(),
      onAgentResponseCorrection: (p) => live() && p && H.onCorrect?.(clean(p.corrected_agent_response)),
      onError: (m) => live() && H.onError?.(String(m || "")),
      onMessage: (m) => {
        if (!live() || !m || !m.message) return;
        const agent = m.role === "agent" || m.source === "ai";
        const text = agent ? clean(m.message) : String(m.message).replace(/\s+/g, " ").trim();
        if (!text) return;
        remember(agent ? "agent" : "user", text);
        if (agent) {
          H.onAgent?.(text, !greeted);
          greeted = true;
        } else H.onUser?.(text);
      },
      onDisconnect: (d) => {
        if (!live()) return;
        const was = !!voice && !starting;
        voice = null;
        if (was) {
          gen++;
          H.onEnd?.((d && d.reason) || "agent");
        }
      }
    });
    return loadLib()
      .then((L) =>
        L[LIB.mark].startSession(opts("webrtc")).catch((e) => {
          if (!live() || denied(e)) throw e;
          // some networks block the fast route: try once more over the plain one
          return L[LIB.mark].startSession(opts("websocket"));
        })
      )
      .then(
        (c) => {
          if (!live()) {
            try {
              c.endSession();
            } catch {
              /* already closed */
            }
            return false;
          }
          voice = c;
          starting = false;
          const note = recap();
          if (note) {
            try {
              c.sendContextualUpdate(note);
            } catch {
              /* the conversation goes on without the recap */
            }
          }
          return true;
        },
        (e) => {
          if (live()) {
            starting = false;
            voice = null;
          }
          throw fail(why(e), e);
        }
      );
  }

  function stopVoice() {
    const c = voice;
    gen++;
    voice = null;
    starting = false;
    if (c) {
      try {
        const p = c.endSession();
        if (p && p.catch) p.catch(() => {});
      } catch {
        /* already closed */
      }
    }
  }

  // A typed question during a spoken conversation: it is answered aloud.
  function say(text) {
    if (!voice) return false;
    try {
      voice.sendUserMessage(String(text));
      remember("user", text);
      return true;
    } catch {
      return false;
    }
  }
  function muteMic(off) {
    try {
      voice?.setMicMuted(!!off);
    } catch {
      /* no line open */
    }
  }
  function sound(on) {
    try {
      voice?.setVolume({ volume: on ? 1 : 0 });
    } catch {
      /* no line open */
    }
  }

  // For the mouth: the spectrum of what is being played, or null when the library cannot give it.
  function outputFrequency() {
    if (!voice || typeof voice.getOutputByteFrequencyData !== "function") return null;
    try {
      const d = voice.getOutputByteFrequencyData();
      return d && d.length ? d : null;
    } catch {
      return null;
    }
  }
  const hasFrequency = () => !!voice && typeof voice.getOutputByteFrequencyData === "function";
  // For the mouth when no spectrum is offered: the loudness from 0 to 1.
  function outputLevel() {
    if (!voice) return 0;
    try {
      return voice.getOutputVolume() || 0;
    } catch {
      return 0;
    }
  }

  /* -------------------------------------------------- the written conversation -------------------------------------------------- */

  function openChat(lang) {
    const l = lang === "ar" ? "ar" : "en";
    if (chat && chatLang === l) {
      let open = true;
      try {
        if (typeof chat.isOpen === "function") open = chat.isOpen();
      } catch {
        open = true;
      }
      if (open) return Promise.resolve(chat);
      chat = null;
    }
    if (chatP && chatLang === l) return chatP;
    hangChat();
    chatLang = l;
    noted = "";
    const mine = ++chatGen;
    const live = () => mine === chatGen;
    chatP = loadLib()
      .then((L) =>
        L[LIB.mark].startSession({
          agentId: V.chat,
          textOnly: true,
          connectionType: "websocket",
          overrides: { agent: { language: l }, conversation: { textOnly: true } },
          clientTools: clientTools(),
          onConversationCreated: (c) => {
            if (live()) chat = c;
          },
          onAgentChatResponsePart: (p) => live() && part(p),
          onMessage: (m) => live() && m && (m.role === "agent" || m.source === "ai") && done(m.message),
          onDisconnect: () => {
            if (!live()) return;
            chat = null;
            chatP = null;
            drop("closed");
          },
          onError: () => {}
        })
      )
      .then(
        (c) => {
          if (!live()) {
            try {
              c.endSession();
            } catch {
              /* already closed */
            }
            throw new Error("stale");
          }
          chat = c;
          const note = recap();
          if (note) {
            try {
              c.sendContextualUpdate(note);
            } catch {
              /* the conversation goes on without the recap */
            }
          }
          return c;
        },
        (e) => {
          if (live()) {
            chat = null;
            chatP = null;
          }
          throw e;
        }
      );
    return chatP;
  }
  // Closes the written line. A question that is waiting for its answer is left to the line that follows.
  function hangChat() {
    const c = chat;
    chatGen++;
    chat = null;
    chatP = null;
    if (c) {
      try {
        const p = c.endSession();
        if (p && p.catch) p.catch(() => {});
      } catch {
        /* already closed */
      }
    }
  }
  function stopChat() {
    hangChat();
    drop("closed");
  }
  function part(p) {
    if (!job || !p) return;
    if (p.type === "start") job.buf = "";
    if (p.text) {
      job.buf += p.text;
      job.h.onPart?.(clean(job.buf));
    }
    if (p.type === "stop") {
      clearTimeout(job.s);
      job.s = setTimeout(() => job && job.buf && done(job.buf), 700);
    }
  }
  function done(text) {
    if (!job) return;
    const j = job;
    const out = clean(text || j.buf);
    job = null;
    clearTimeout(j.s);
    j.off?.();
    if (!out) return j.no(fail("empty"));
    remember("user", j.q);
    remember("agent", out);
    j.ok({ text: out });
  }
  function drop(kind) {
    if (!job) return;
    const j = job;
    job = null;
    clearTimeout(j.s);
    j.off?.();
    j.no(fail(kind));
  }

  // One typed question. onPart receives the answer as it is being written; the promise gives { text }.
  // The caller keeps the clock (first words, whole answer) and stops the wait through "signal".
  function ask(text, lang, { onPart, note, signal } = {}) {
    return new Promise((ok, no) => {
      if (!canChat()) return no(fail("unavailable"));
      if (job) return no(fail("busy"));
      const q = String(text);
      const mine = (job = { q, h: { onPart }, ok, no, buf: "", s: 0, off: null });
      if (signal) {
        const onAbort = () => job === mine && drop("aborted");
        if (signal.aborted) return onAbort();
        signal.addEventListener("abort", onAbort, { once: true });
        mine.off = () => signal.removeEventListener("abort", onAbort);
      }
      openChat(lang).then(
        (c) => {
          if (job !== mine) return;
          try {
            if (note && note !== noted) {
              noted = note;
              c.sendContextualUpdate("Page note: " + note);
            }
            c.sendUserMessage(q);
          } catch {
            drop("connect");
          }
        },
        () => job === mine && drop("connect")
      );
    });
  }

  // Something the page showed without asking the service, so that Dr Salma knows about it.
  function tell(text) {
    const c = voice || chat;
    if (!c || !text) return false;
    try {
      c.sendContextualUpdate("Page note: " + String(text));
      return true;
    } catch {
      return false;
    }
  }

  function reset() {
    stopVoice();
    stopChat();
    hist = [];
  }

  return {
    allowed,
    canVoice,
    canChat,
    startVoice,
    stopVoice,
    inCall: () => !!voice,
    starting: () => starting,
    route: () => route,
    say,
    muteMic,
    sound,
    outputFrequency,
    hasFrequency,
    outputLevel,
    ask,
    busy: () => !!job,
    stopChat,
    tell,
    remember,
    reset,
    clean
  };
}
