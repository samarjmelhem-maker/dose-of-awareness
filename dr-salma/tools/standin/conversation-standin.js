// TEST ONLY. A tiny stand-in for assets/js/core/conversation.js, used by tools/test-ui.mjs while the real
// conversation part is not on disk. It is never shipped and never placed under public/.
// It follows the same seam (events, state, turn fields) with the simplest possible behaviour:
// a few danger phrases, an answer taken word for word from a card, and a neutral line when nothing matches.

const DANGER = [/can'?t breathe|cannot breathe|trouble breathing/i, /مش قادر(?:ة)? (?:ا|أ)تنفس|ضيق نفس|نفسي مقطوع/];
const NOT = [/\bno\b|\bnot\b|\bnever\b|didn'?t|had no/i, /(?:^|\s)(?:ما|لا|لم|مش صار)\s/];
const PAST_OK = /مش قادر/;

export function createConversation({ kb, config }) {
  const handlers = new Map();
  let seq = 0;
  let state = {
    lang: "ar", country: "", about: "", sound: false, turns: [], busy: false, engine: "device", voice: "off",
    can: { ai: false, listen: false, speak: false, liveVoice: false }, consent: { live: null },
    visit: { questions: [], steps: [] }, sessionMs: 0
  };
  const emit = (name, payload) => { for (const fn of handlers.get(name) || []) fn(payload); };
  const set = (patch) => { state = Object.assign({}, state, patch); emit("state", state); };
  const push = (turn) => { set({ turns: state.turns.concat([turn]) }); emit("turn", turn); return turn; };
  const make = (role, text, more) => Object.assign({ id: "t" + (++seq), role, text, lang: state.lang, at: Date.now(), via: "text", kind: "answer", engine: role === "salma" ? "device" : null, cardIds: [], sources: [], done: true, followUps: [], nextStep: null, lead: "", topicIds: [], pending: false }, more);

  function danger(text) {
    const hit = DANGER.some((rule) => rule.test(text));
    if (!hit) return false;
    if (PAST_OK.test(text) && !/^ما\s|(?:^|\s)لا\s/.test(text)) return true;
    return !NOT.some((rule) => rule.test(text));
  }
  function find(text, cardId) {
    if (cardId) return kb.cards.find((card) => card.id === cardId) || null;
    const words = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 3);
    let best = null, bestScore = 0;
    for (const card of kb.cards) {
      const hay = (card.title + " " + card.en + " " + card.ar).toLowerCase();
      const score = words.filter((word) => hay.includes(word)).length;
      if (score > bestScore) { best = card; bestScore = score; }
    }
    return bestScore >= 2 ? best : null;
  }

  // Test switches, typed as a question that starts with two slashes. They let the screen's own parts be checked alone.
  function command(name) {
    if (name === "can") { set({ can: { ai: true, listen: true, speak: true, liveVoice: true } }); return null; }
    if (name === "call") { set({ can: { ai: true, listen: true, speak: true, liveVoice: true }, engine: "live", voice: "listening", sessionMs: 4.2 * 60000 }); return null; }
    if (name === "endcall") { set({ voice: "off", engine: "device", sessionMs: 7 * 60000 }); return null; }
    if (name === "heard") { emit("heard", { text: "is the flu vaccine safe", final: false }); return null; }
    if (name === "notice") { emit("notice", { code: "offline", text: "" }); return null; }
    if (name === "consent") {
      emit("consent", { kind: "live", accept: () => set({ consent: { live: true } }), decline: () => set({ consent: { live: false } }) });
      return null;
    }
    if (name === "clarify") {
      push(make("user", "allergy", {}));
      const ask = { question: "Which allergy do you mean?", options: [{ label: "Egg allergy", value: "egg" }, { label: "A reaction to an earlier dose", value: "dose" }] };
      const turn = push(make("salma", ask.question, { kind: "clarify" }));
      emit("clarify", ask);
      return turn;
    }
    if (name === "pending") {
      push(make("user", "topic question", {}));
      const id = "t" + (++seq);
      emit("partial", { id, text: "A reviewed passage is being" });
      emit("partial", { id, text: "A reviewed passage is being written out." });
      const first = kb.cards[0];
      return push(Object.assign(make("salma", "A reviewed passage is being written out.", {
        lead: "Your worry makes sense.", pending: true, topicIds: ["demo"], sources: first.sources.slice(),
        nextStep: "Your step for today: ask at the antenatal clinic.",
        followUps: [{ label: "Open the full topic", topicId: "demo" }, { label: "In simpler words", text: "In simpler words" }, { label: "My visit", route: "visit" }]
      }), { id }));
    }
    if (name === "urgent") {
      push(make("user", "urgent", {}));
      const reply = { text: "Contact the maternity unit or your doctor now.", number: null, sources: Object.keys(kb.sources).slice(0, 1) };
      emit("emergency", { level: "urgent", reply, assessment: { level: "urgent", tense: "present" } });
      return push(make("salma", reply.text, { kind: "urgent", engine: null }));
    }
    return null;
  }

  const convo = {
    get state() { return state; },
    on(name, fn) { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(fn); return () => handlers.get(name).delete(fn); },
    setAvatar() {},
    setLang(lang) { set({ lang }); },
    setCountry(country) { set({ country }); },
    setAbout(about) { set({ about }); },
    setSound(sound) { set({ sound }); },
    greet() {
      const text = state.lang === "ar"
        ? "أهلًا وسهلًا! أنا د. سلمى، أعمل بالذكاء الاصطناعي، وأقدّم نصائح تعليمية. عن أي مطعوم نتحدّث اليوم؟"
        : "Hello! I'm Dr Salma. I work with artificial intelligence and give educational advice. Which vaccine would you like to talk about?";
      push(make("salma", text, { kind: "greeting" }));
    },
    async ask(text, how = {}) {
      if (text.startsWith("//")) return command(text.slice(2).trim());
      push(make("user", text, { via: how.via || "text" }));
      if (danger(text)) {
        const inJordan = state.country === "JO";
        const reply = { text: state.lang === "ar" ? "هذه علامة خطر. اطلب المساعدة الطبية الطارئة الآن." : "This is a danger sign. Get emergency medical help now.", number: inJordan ? "911" : null, sources: [] };
        emit("emergency", { level: "emergency", reply, assessment: { level: "emergency", tense: "present" } });
        return push(make("salma", reply.text, { kind: "emergency", engine: null }));
      }
      set({ busy: true });
      await new Promise((resolve) => setTimeout(resolve, 30));
      const card = find(text, how.cardId);
      set({ busy: false });
      if (card) {
        const turn = push(make("salma", card[state.lang] || card.en, { cardIds: [card.id], sources: card.sources.slice() }));
        emit("suggest", kb.cards.slice(0, 3).map((item) => ({ label: (item.chip && item.chip[state.lang]) || item.title, cardId: item.id })));
        return turn;
      }
      const line = state.lang === "ar" ? "بحسب أفضل ما لديّ من معلومات موثّقة، يمكن للمركز الصحي أن يؤكّد لك ذلك." : "To the best of my verified information, your health centre can confirm this for you.";
      return push(make("salma", line, { kind: "bridge", sources: ["J06"].filter((id) => kb.sources[id]) }));
    },
    answerClarify() {},
    async explain({ text, sources }) { return push(make("salma", text, { kind: "explain", sources: sources || [] })); },
    startListening() { if (state.can.listen) set({ voice: "listening" }); },
    stopListening() { set({ voice: "off" }); },
    stopSpeaking() {},
    consent() {},
    clear() { set({ turns: [], visit: { questions: [], steps: [] } }); },
    destroy() { handlers.clear(); }
  };
  void config;
  return convo;
}
