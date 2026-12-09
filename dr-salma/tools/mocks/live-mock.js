// TEST ONLY. Never shipped: this file lives outside public/.
// What it does: stands in for the voice service's browser library, so that the checks can hold a "live" spoken or
//   written conversation with no service, no microphone and no cost. It works as a page script (add it before the
//   app loads: the app finds it the same way it finds the real library) and in Node (import it, then pass
//   env.voiceLib = globalThis.__salmaMock.live.lib to createConversation).
//   In a page the app must also be given a config whose live part is on and has two ids, or it never asks for it.
// Settings, changed at any time through globalThis.__salmaMock.live:
//   reply            (text, session) => { text, source_ids?, card_ids?, urgency? } or a text: what Dr Salma answers
//   delay            milliseconds before the answer
//   failFast         true = the fast route fails, so the app must fall back to the plain one
//   failAll          true = no route connects;  deny: true = the microphone is refused
//   silent           true = a written question gets no answer at all (for the timeout checks)
//   greeting         the first spoken line of a voice session ("" = none)
//   sessions         every session that was opened: { options, notes, sent, ended, route, textOnly }
//   hear(text)       pretends the person said a sentence in the open voice session
//   speakLine(text)  makes the voice session say a line (mode "speaking", the message, mode "listening")
//   hangUp(reason)   ends the open voice session from the service's side
(function () {
  const M = (globalThis.__salmaMock = globalThis.__salmaMock || {});
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

  const L = (M.live = {
    reply: (text) => ({ text: "Live answer to: " + text, source_ids: [], card_ids: [] }),
    delay: 0,
    failFast: false,
    failAll: false,
    deny: false,
    silent: false,
    greeting: "",
    sessions: [],
    voice: null,
    reset() {
      L.sessions.length = 0;
      L.voice = null;
      L.delay = 0;
      L.failFast = L.failAll = L.deny = L.silent = false;
      L.greeting = "";
    }
  });

  function answerFor(text, session) {
    const v = typeof L.reply === "function" ? L.reply(text, session) : L.reply;
    return typeof v === "string" ? { text: v } : v || { text: "" };
  }

  async function runTools(options, a) {
    const tools = options.clientTools || {};
    if ((a.source_ids || a.card_ids) && tools.show_sources) await tools.show_sources({ source_ids: a.source_ids || [], card_ids: a.card_ids || [] });
    if (a.urgency && tools.flag_urgency) await tools.flag_urgency({ level: a.urgency });
  }

  async function startSession(options = {}) {
    const textOnly = !!options.textOnly;
    const route = options.connectionType || "";
    if (!textOnly && L.deny) throw Object.assign(new Error("Permission denied"), { name: "NotAllowedError" });
    if (L.failAll || (!textOnly && L.failFast && route === "webrtc")) throw new Error("could not connect");
    await wait(1);

    const record = { options, notes: [], sent: [], ended: false, route, textOnly, speaking: false };
    L.sessions.push(record);
    let open = true;

    async function speak(a) {
      if (!open || !a.text) return;
      await runTools(options, a);
      record.speaking = true;
      options.onModeChange && options.onModeChange({ mode: "speaking" });
      options.onMessage && options.onMessage({ role: "agent", source: "ai", message: a.text });
      await wait(20);
      record.speaking = false;
      if (open) options.onModeChange && options.onModeChange({ mode: "listening" });
    }

    async function write(a) {
      if (!open || !a.text) return;
      await runTools(options, a);
      const part = options.onAgentChatResponsePart;
      if (part) {
        const half = Math.ceil(a.text.length / 2);
        part({ type: "start", text: "" });
        part({ type: "delta", text: a.text.slice(0, half) });
        part({ type: "delta", text: a.text.slice(half) });
        part({ type: "stop", text: "" });
      }
      options.onMessage && options.onMessage({ role: "agent", source: "ai", message: a.text });
    }

    const session = {
      isOpen: () => open,
      getId: () => "mock-" + L.sessions.length,
      sendContextualUpdate: (text) => record.notes.push(String(text)),
      sendUserActivity() {},
      setMicMuted() {},
      setVolume: (v) => (record.volume = v && v.volume),
      getInputVolume: () => 0,
      getOutputVolume: () => (record.speaking ? 0.6 : 0),
      getOutputByteFrequencyData() {
        const data = new Uint8Array(64);
        if (record.speaking) for (let i = 2; i < 40; i++) data[i] = 90 + ((i * 37) % 120);
        return data;
      },
      sendUserMessage(text) {
        record.sent.push(String(text));
        if (L.silent) return;
        (async () => {
          if (L.delay) await wait(L.delay);
          const a = answerFor(String(text), record);
          if (textOnly) return write(a);
          // a spoken session repeats the typed line back as the person's message, then answers aloud
          options.onMessage && options.onMessage({ role: "user", source: "user", message: String(text) });
          return speak(a);
        })();
      },
      async endSession() {
        if (!open) return;
        open = false;
        record.ended = true;
        if (L.voice === api) L.voice = null;
        options.onDisconnect && options.onDisconnect({ reason: "user" });
      }
    };

    const api = {
      record,
      async hear(text) {
        if (!open) return;
        options.onMessage && options.onMessage({ role: "user", source: "user", message: String(text) });
        if (L.delay) await wait(L.delay);
        await speak(answerFor(String(text), record));
      },
      speakLine: (text) => speak({ text: String(text) }),
      hangUp(reason = "agent") {
        if (!open) return;
        open = false;
        record.ended = true;
        L.voice = null;
        options.onDisconnect && options.onDisconnect({ reason });
      }
    };

    options.onConversationCreated && options.onConversationCreated(session);
    options.onStatusChange && options.onStatusChange({ status: "connected" });
    options.onConnect && options.onConnect({ conversationId: session.getId() });
    if (!textOnly) {
      L.voice = api;
      options.onModeChange && options.onModeChange({ mode: "listening" });
      if (L.greeting) setTimeout(() => speak({ text: L.greeting }), 2);
    }
    return session;
  }

  L.hear = (text) => (L.voice ? L.voice.hear(text) : Promise.resolve());
  L.speakLine = (text) => (L.voice ? L.voice.speakLine(text) : Promise.resolve());
  L.hangUp = (reason) => L.voice && L.voice.hangUp(reason);

  // The same shape as the real library: an entry object with startSession, and a helper that removes stage directions.
  L.lib = { Conversation: { startSession }, stripAudioTags: (t) => String(t).replace(/\[[a-z][a-z '-]{1,28}\]/gi, " ") };
  if (typeof window !== "undefined") window.SalmaMockVoiceLibrary = L.lib;
})();
