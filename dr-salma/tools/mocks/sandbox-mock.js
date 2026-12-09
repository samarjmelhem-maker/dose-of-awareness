// TEST ONLY. Never shipped: this file lives outside public/.
// What it does: stands in for the helper object of the preview frame, so that the checks can exercise the frame's
//   AI, voice and dictation without the frame. Import it, then pass
//   globalThis.__salmaMock.sandbox.env to createConversation as part of env.
// Settings, changed at any time through globalThis.__salmaMock.sandbox:
//   offer: { sample, tts, dictation }   false = that ability resolves to nothing (the app must hide it)
//   useDelay                            milliseconds before an ability arrives
//   reply                               the object the AI returns, or a function (input) => object | text
//   delay, stream                       milliseconds before the answer; stream = send the text in pieces first
//   hang                                milliseconds to stall after the first piece (for the timeout checks)
//   fail: { sample, tts, dictation }    a code to reject with: "not_granted", "rate_limited", "busy"
//   calls                               everything that was asked: [{ ability, input, options }]
//   say(text)                           pretends the person dictated a sentence
(function () {
  const M = (globalThis.__salmaMock = globalThis.__salmaMock || {});
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const reject = (code) => Promise.reject(Object.assign(new Error(code), { code }));

  const S = (M.sandbox = {
    offer: { sample: true, tts: true, dictation: true },
    useDelay: 0,
    reply: { reply: "To the best of my verified information, this is a test answer.", source_ids: [], card_ids: [], follow_up: "" },
    delay: 0,
    hang: 0,
    stream: true,
    fail: { sample: null, tts: null, dictation: null },
    calls: [],
    spoken: [],
    say: () => {},
    reset() {
      S.calls.length = 0;
      S.spoken.length = 0;
      S.fail = { sample: null, tts: null, dictation: null };
      S.delay = 0;
      S.hang = 0;
    }
  });

  /* the AI */
  async function sample(input, options = {}) {
    S.calls.push({ ability: "sample", input, options });
    if (S.fail.sample) return reject(S.fail.sample);
    const aborted = () => options.signal && options.signal.aborted;
    if (S.delay) await wait(S.delay);
    if (aborted()) return Promise.reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
    const value = typeof S.reply === "function" ? S.reply(input) : S.reply;
    const text = typeof value === "string" ? value : JSON.stringify(value);
    if (S.stream && options.onText) {
      const half = Math.ceil(text.length / 2);
      options.onText({ text: text.slice(0, half) });
      await wait(S.hang || 5);
      if (aborted()) return Promise.reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
      options.onText({ text });
    }
    return { text, truncated: false };
  }
  sample.json = async (input, options) => JSON.parse((await sample(input, options)).text);

  /* the voice */
  const tts = (() => {
    let onState = () => {};
    let onPosition = () => {};
    let run = 0;
    return {
      onState: (fn) => (onState = fn),
      onPosition: (fn) => (onPosition = fn),
      async speak(text, options = {}) {
        S.calls.push({ ability: "tts", input: text, options });
        if (S.fail.tts) return reject(S.fail.tts);
        if (String(text).length > 2000) return reject("too_long");
        const mine = ++run;
        S.spoken.push({ text, language: options.language });
        onState({ state: "speaking" });
        const total = Math.min(400, 40 + String(text).length * 2);
        for (let ms = 0; ms < total && mine === run; ms += 40) {
          onPosition({ ms, line: 0 });
          await wait(40);
        }
        if (mine === run) onState({ state: "idle", reason: "ended" });
      },
      stop() {
        run++;
        onState({ state: "idle", reason: "stopped" });
      }
    };
  })();

  /* the dictation */
  const dictation = (() => {
    let onPartial = () => {};
    let onFinal = () => {};
    let onState = () => {};
    let on = false;
    S.say = (text) => {
      if (!on) return false;
      const t = String(text);
      onPartial({ text: t.slice(0, Math.ceil(t.length / 2)) });
      onPartial({ text: t });
      on = false;
      onFinal({ text: t });
      onState({ state: "idle", reason: "final" });
      return true;
    };
    return {
      onPartial: (fn) => (onPartial = fn),
      onFinal: (fn) => (onFinal = fn),
      onState: (fn) => (onState = fn),
      start() {
        S.calls.push({ ability: "dictation", input: "start" });
        if (S.fail.dictation) return reject(S.fail.dictation);
        on = true;
        onState({ state: "listening" });
        return Promise.resolve();
      },
      async stop() {
        S.calls.push({ ability: "dictation", input: "stop" });
        on = false;
        onState({ state: "idle", reason: "stopped" });
      }
    };
  })();

  const abilities = { sample, tts, dictation };
  const host = {
    async use(name) {
      if (S.useDelay) await wait(S.useDelay);
      return S.offer[name] ? abilities[name] || null : null;
    }
  };

  // Hand S.env to createConversation: the engine takes env.frame in place of the frame's own helper.
  S.env = { frame: host };
  // In a page (added before the app loads): place(name) puts the stand-in where the frame puts its helper.
  // The name comes from FRAME_HELPER in the engine file.
  S.place = (name) => { if (typeof window !== "undefined" && name) window[name] = host; };
})();
