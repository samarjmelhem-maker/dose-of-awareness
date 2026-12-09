// Checks the conversation core without a browser.
// Run with: node tools/test-core.mjs
// What it checks: the order of every conversation (danger signs first, then the clarifying question, then the reviewed
// answer from the device, then the AI, then the closest verified information), the caring opening line, the notice
// before the live service, the clocks, late answers, clearing, recorded-answer fingerprints, listening and speaking.
// Part 1 uses small stand-ins for the knowledge, the search and the danger-sign check, so every step is exact.
// Part 2 runs the same conversation over the real knowledge base, search and danger-sign check.

import { existsSync } from "node:fs";

const core = new URL("../public/assets/js/core/", import.meta.url);

await import("./mocks/sandbox-mock.js");
await import("./mocks/live-mock.js");
await import("./mocks/speech-mock.js");
const MOCK = globalThis.__salmaMock;

const { createConversation } = await import(new URL("conversation.js", core));
const { createDeviceEngine, fingerprint } = await import(new URL("engine-device.js", core));
const { createLiveEngine } = await import(new URL("engine-live.js", core));
const { plain } = await import(new URL("engine-artifact.js", core));
const persona = await import(new URL("persona.js", core));
const safetyModule = await import(new URL("safety.js", core));

/* ------------------------------------------------- a tiny test bench ------------------------------------------------- */

let passed = 0;
const failures = [];
const queue = [];
const test = (name, fn) => queue.push({ name, fn });
function ok(cond, message) {
  if (!cond) throw new Error(message || "expected a true value");
}
function eq(a, b, message) {
  const x = JSON.stringify(a);
  const y = JSON.stringify(b);
  if (x !== y) throw new Error(`${message || "not equal"}\n      got:      ${x}\n      expected: ${y}`);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* --------------------------------------------- stand-ins used in part 1 --------------------------------------------- */

const src = (id) => ({ id, title: "Source " + id, url: "https://example.org/" + id, jurisdiction: "GLOBAL", kind: "who-guidance" });
const card = (id, module, en, ar, chipEn, chipAr, sources) => ({ id, doc: "01", title: chipEn, en, ar, sources, module, topics: [], urgency: "routine", chip: { en: chipEn, ar: chipAr }, keywords: { en: [], ar: [] }, rumour: false });
const fakeKb = {
  sources: { S1: src("S1"), S2: src("S2"), S3: src("S3"), J06: src("J06") },
  cards: [
    card("C1", "winter", "Card one, word for word.", "البطاقة الأولى حرفيًّا.", "Why a flu vaccine every year?", "ليش مطعوم الإنفلونزا كل سنة؟", ["S1", "S2"]),
    card("C2", "winter", "Card two, word for word.", "البطاقة الثانية حرفيًّا.", "Who needs the pneumococcal vaccine?", "مين بحتاج مطعوم المكورات الرئوية؟", ["S2"]),
    card("C3", "children", "In Jordan's national programme this is the visit. Card three.", "في البرنامج الوطني في الأردن هذه هي الزيارة. البطاقة الثالثة.", "What happens at the one-year visit?", "شو بصير بزيارة عمر السنة؟", ["S3"]),
    card("C4", "pregnancy", "Card four, word for word.", "البطاقة الرابعة حرفيًّا.", "Which vaccines in pregnancy?", "أي مطاعيم بالحمل؟", ["S1"])
  ],
  schedule: {
    visits: [{ id: "m12", age: { en: "12 months", ar: "عمر 12 شهرًا" }, text: { en: "The twelve-month visit, word for word.", ar: "زيارة عمر 12 شهرًا حرفيًّا." }, sources: ["S3"], arDraft: true, cardIds: ["C3"] }],
    vaccines: []
  }
};
const point = (n) => ({ en: `Point ${n} in English.`, ar: `النقطة ${n} بالعربية.`, src: [n % 2 ? "H-T1" : "H-T2"] });
const fakeHealth = {
  groups: [{ id: "pregnancy", title: { en: "Pregnancy care", ar: "رعاية الحمل" } }],
  topics: [
    {
      id: "test-topic",
      group: "pregnancy",
      title: { en: "Test topic", ar: "موضوع تجريبي" },
      summary: { en: "The summary in simple words.", ar: "الخلاصة بكلمات بسيطة." },
      sections: [
        { key: "what", title: { en: "What it is", ar: "ما هو" }, points: [point(1), point(2)] },
        { key: "care", title: { en: "Care", ar: "العناية" }, points: [point(3), point(4), point(5), point(6), point(7)] },
        { key: "doctor", title: { en: "When to see a doctor", ar: "متى تُراجَع الطبيبة" }, points: [point(8), point(9)] }
      ],
      sources: [{ id: "H-T1" }, { id: "H-T2" }]
    }
  ],
  sources: { "H-T1": { id: "H-T1", title: "Health source 1", url: "https://example.org/h1" }, "H-T2": { id: "H-T2", title: "Health source 2", url: "https://example.org/h2" } }
};

const C = Object.fromEntries(fakeKb.cards.map((c) => [c.id, c]));
const hit = (id, confident = true, score = 10) => ({ type: "card", card: C[id], score, coverage: 1, confident, hits: [] });
// The search stand-in: exact sentences only, so that each check decides what the search "finds".
const BEST = {
  "Why a flu vaccine every year?": hit("C1"),
  "ليش مطعوم الإنفلونزا كل سنة؟": hit("C1"),
  "I'm so worried, why a flu vaccine every year?": hit("C1"),
  "أنا قلقانة، ليش مطعوم الإنفلونزا كل سنة؟": hit("C1"),
  "What happens at the one-year visit?": hit("C3"),
  "pneumococcal who": hit("C2", true, 7),
  "tell me about the test topic care": { type: "topic", topic: fakeHealth.topics[0], section: fakeHealth.topics[0].sections[1], score: 9, coverage: 1, confident: true, hits: [] },
  "Why a flu vaccine every year? and in pregnancy?": hit("C4"),
  "something nobody reviewed": hit("C2", false, 2)
};
const fakeRetrieval = {
  createIndex: (kb, health) => ({ kb, health }),
  best: (index, text) => BEST[text] || null,
  search: (index, text, { limit = 5, module } = {}) => fakeKb.cards.filter((c) => !module || c.module === module).slice(0, limit).map((c) => ({ type: "card", card: c, score: 1, coverage: 0.2, hits: [] })),
  clarify: (text, lang) =>
    /^(the year vaccine|مطعوم السنة)$/.test(text)
      ? {
          kind: "year",
          question: lang === "ar" ? "تقصد مطعوم الطفل على عمر سنة، أم مطعوم الإنفلونزا الموسمي؟" : "Do you mean the child's vaccines at one year of age, or the seasonal flu vaccine?",
          options: [
            { label: lang === "ar" ? "مطعوم الطفل على عمر سنة" : "The child's vaccines at one year", value: "child at one year", visitId: "m12" },
            { label: lang === "ar" ? "مطعوم الإنفلونزا الموسمي" : "The seasonal flu vaccine", value: "Why a flu vaccine every year?", cardId: "C1" },
            { label: "Something else", value: "something nobody reviewed" }
          ]
        }
      : null,
  passages: () => [{ id: "P1", text: "A reviewed passage.", sources: ["S1"] }],
  inferSources: () => ["S2", "NOT-A-SOURCE"]
};
const fakeSafety = {
  assess: (text, { lang }) => {
    const level = /EMERGENCY|طوارئ الآن/.test(text) ? "emergency" : /URGENT/.test(text) ? "urgent" : "routine";
    return { level, rule: level === "routine" ? null : "test", tense: "present", lang, cardIds: level === "routine" ? [] : ["C1"], matched: [] };
  },
  emergencyReply: (a, { lang, country }) => ({ text: lang === "ar" ? "الاتصال بالطوارئ الآن." : "Get emergency help now.", number: country === "JO" ? "911" : null, sources: ["S1"] })
};

function memoryStore() {
  const m = new Map();
  return { get: (k, f = null) => (m.has(k) ? JSON.parse(m.get(k)) : f), set: (k, v) => (m.set(k, JSON.stringify(v)), true), remove: (k) => m.delete(k), clearAll: () => m.clear(), map: m };
}
function fakeAvatar() {
  const log = [];
  const rec = (name) => (...args) => void log.push([name, ...args]);
  return { log, isWebGL: false, setState: rec("state"), gesture: rec("gesture"), setExpression: rec("face"), autoGesture: rec("auto"), lookAt() {}, speak: { fromText: rec("fromText"), fromFrequency: rec("fromFrequency"), fromLevel: rec("fromLevel"), stop: rec("quiet") } };
}

const baseConfig = { lang: "en", ai: { mode: "smart" }, live: { on: false, voice: "", chat: "", sdk: "assets/vendor/voice/" }, salma: { session: { nudge: 5, end: 7 }, deviceVoice: false, clips: "" }, review: { health: "pending" }, country: "", siteUrl: "https://example.org/dr-salma" };
const liveOn = { on: true, reviewCode: "code", voice: "voice-id", chat: "chat-id", sdk: "assets/vendor/voice/" };
const made = [];

// One conversation over the stand-ins. sandbox: the frame's helper is present. live: the live library is present.
async function make({ config = {}, env = {}, sandbox = false, live = false, kb = fakeKb, health = fakeHealth, videos = null, doubles = true } = {}) {
  MOCK.sandbox.reset();
  MOCK.sandbox.offer = { sample: true, tts: true, dictation: true };
  MOCK.sandbox.stream = true;
  MOCK.live.reset();
  MOCK.speech.reset();
  const store = memoryStore();
  const tabStore = memoryStore();
  const cfg = { ...baseConfig, ...config, live: { ...baseConfig.live, ...(live ? liveOn : {}), ...(config.live || {}) } };
  const e = { store, tabStore, online: true, inFrame: false, speech: null, clips: {}, ...(doubles ? { server: null } : {}), ...(doubles ? { safety: fakeSafety, retrieval: fakeRetrieval } : {}), ...(sandbox ? MOCK.sandbox.env : { ...Object.fromEntries(Object.keys(MOCK.sandbox.env).map((k) => [k, null])) }), ...(live ? { voiceLib: MOCK.live.lib, microphone: true } : {}), ...env };
  const convo = createConversation({ kb, health, videos, config: cfg, env: e });
  const events = [];
  for (const name of ["turn", "partial", "heard", "emergency", "clarify", "consent", "suggest", "notice"]) convo.on(name, (p) => events.push([name, p]));
  const avatar = fakeAvatar();
  convo.setAvatar(avatar);
  made.push(convo);
  await wait(8); // the frame's abilities arrive a moment later
  const of = (name) => events.filter((x) => x[0] === name).map((x) => x[1]);
  return { convo, events, of, avatar, store, tabStore, sampleCalls: () => MOCK.sandbox.calls.filter((c) => c.ability === "sample") };
}
const salma = (convo) => convo.state.turns.filter((t) => t.role === "salma");
const FILES_WORDS = /\b(file|files|document|documents|knowledge base)\b|ملف|مستند|وثائق|وثيقة/i;

/* ================================================ Part 1: exact steps ================================================ */

test("fingerprint: FNV-1a 32-bit hex over the UTF-16 units of the exact text", () => {
  eq(fingerprint(""), "811c9dc5");
  eq(fingerprint("a"), "e40c292c");
  eq(fingerprint("foobar"), "bf9cf968");
  eq(fingerprint("hello"), "4f9f2cab");
  // an independent calculation for Arabic text
  const slow = (s) => {
    let h = 0x811c9dc5n;
    for (let i = 0; i < s.length; i++) h = ((h ^ BigInt(s.charCodeAt(i))) * 0x01000193n) & 0xffffffffn;
    return h.toString(16).padStart(8, "0");
  };
  const ar = "المطعوم الذي يُعطى بالحقن لا يسبّب الإنفلونزا.";
  eq(fingerprint(ar), slow(ar));
  eq(fingerprint("مطعوم"), slow("مطعوم"));
  ok(fingerprint("a ") !== fingerprint("a"), "the exact text counts, spaces included");
  ok(/^[0-9a-f]{8}$/.test(fingerprint(ar)));
});

test("an emergency phrase shows the device notice and calls no engine", async () => {
  const t = await make({ sandbox: true, live: true });
  t.convo.consent("live", true);
  const turn = await t.convo.ask("EMERGENCY my tongue is swelling", { via: "text" });
  eq(turn.kind, "emergency");
  eq(turn.engine, null);
  eq(turn.text, "Get emergency help now.");
  eq(turn.number, null, "no 911 unless the country is known to be Jordan");
  eq(turn.sources, ["S1"]);
  eq(turn.lead, "", "no opening line before an emergency notice");
  eq(t.sampleCalls().length, 0, "the frame's AI was not asked");
  eq(MOCK.live.sessions.length, 0, "the live service was not contacted");
  eq(t.of("emergency").length, 1);
  eq(t.of("emergency")[0].level, "emergency");
  ok(t.avatar.log.some((x) => x[0] === "state" && x[1] === "concerned"), "she turns concerned");
  ok(t.avatar.log.some((x) => x[0] === "gesture" && x[1] === "stop"), "she raises the stop hand");
  t.convo.setCountry("JO");
  const again = await t.convo.ask("EMERGENCY again");
  eq(again.number, "911");
  const urgent = await t.convo.ask("URGENT baby with fever");
  eq(urgent.kind, "urgent");
  eq(t.sampleCalls().length, 0);
});

test("a confident question is answered from the device, word for word, with its sources", async () => {
  const t = await make({ sandbox: true });
  const turn = await t.convo.ask("Why a flu vaccine every year?", { via: "text" });
  eq(turn.kind, "answer");
  eq(turn.engine, "device");
  eq(turn.text, C.C1.en);
  eq(turn.sources, ["S1", "S2"]);
  eq(turn.cardIds, ["C1"]);
  eq(turn.done, true);
  eq(turn.pending, false);
  ok(turn.nextStep && turn.nextStep.startsWith(persona.STEP_OPENING.en), "one step the person can take");
  ok(turn.followUps.length > 0 && turn.followUps.every((f) => f.label && f.cardId && f.cardId !== "C1"), "related question buttons");
  eq(t.sampleCalls().length, 0, "free and instant: the AI was not asked");
  ok(t.avatar.log.some((x) => x[0] === "auto"), "a fitting gesture");
  eq(t.of("suggest").pop(), turn.followUps);
  // Arabic
  t.convo.setLang("ar");
  const ar = await t.convo.ask("ليش مطعوم الإنفلونزا كل سنة؟");
  eq(ar.text, C.C1.ar);
  eq(ar.lang, "ar");
  // a question button: always from the device
  const chip = await t.convo.ask("", { via: "chip", cardId: "C2" });
  eq(chip.text, C.C2.ar);
  eq(chip.sources, ["S2"]);
  eq(t.convo.state.turns.at(-2).text, C.C2.chip.ar, "the button's own wording is shown as the question");
  eq(t.sampleCalls().length, 0);
});

test("an unknown question goes to the AI in smart mode, tied to passages, with checked ids", async () => {
  const t = await make({ sandbox: true });
  eq(t.convo.state.can.ai, true);
  eq(t.convo.state.engine, "artifact");
  MOCK.sandbox.reply = { focus: "never shown", reply: "Of course. **This** is what the reviewed passage says [S1].", source_ids: ["S1", "ZZ9"], card_ids: ["C2", "NOPE"], topic_ids: [], follow_up: ["What should I ask next?"] };
  const turn = await t.convo.ask("something nobody reviewed");
  eq(turn.engine, "artifact");
  eq(turn.kind, "answer");
  eq(turn.text, "Of course. This is what the reviewed passage says.");
  eq(turn.sources, ["S1"], "unknown source ids are dropped");
  eq(turn.cardIds, ["C2"], "unknown card ids are dropped");
  eq(turn.followUps[0], { label: "What should I ask next?", text: "What should I ask next?" });
  eq(turn.lead, "");
  eq(turn.done, true);
  ok(!JSON.stringify(turn).includes("never shown"), "the AI's private note is never shown");
  ok(t.of("partial").length > 0, "the answer is shown as it is written");
  ok(t.of("partial").every((p) => p.id === turn.id && !p.text.includes("never shown")));
  eq(t.sampleCalls().length, 1);
  const sent = t.sampleCalls()[0].input;
  ok(typeof sent === "string" && sent.includes("To the best of my verified information,") && sent.includes("بحسب أفضل ما لديّ من معلومات موثّقة،"), "the wording rule is sent");
  ok(/Never mention files, documents/.test(sent), "the rule about files and documents is sent");
  ok(/You are an AI/.test(sent) && /Never assume the country from the language/.test(sent) && /No diagnosis/.test(sent), "identity, country and no-diagnosis rules are sent");
  ok(/PERSON: language English; has not said where she or he receives care/.test(sent), "what the person said about country travels, and nothing is assumed");
  ok(sent.includes("A reviewed passage.") && sent.includes("[reviewed answer C1]"), "passages and reviewed answers travel with the question");
  ok(sent.includes("QUESTION:\nsomething nobody reviewed"), "the person's message is the question");
  ok(/"reply"/.test(sent) && /"source_ids"/.test(sent) && /"card_ids"/.test(sent) && /"follow_up"/.test(sent), "the JSON shape is demanded");
  eq(t.sampleCalls()[0].options.modelTier, "default");

  // no usable ids from the AI: the sources are worked out from the knowledge
  MOCK.sandbox.reply = { reply: "A plain reply without ids.", source_ids: ["NOPE"], card_ids: [], follow_up: [] };
  const second = await t.convo.ask("something nobody reviewed");
  eq(second.engine, "artifact");
  eq(second.sources, ["S2"]);

  // what the person said about herself and her country travels with the question
  t.convo.setCountry("JO");
  t.convo.setAbout("child");
  await t.convo.ask("something nobody reviewed");
  ok(/receives care in Jordan; asking about her or his child/.test(t.sampleCalls().at(-1).input));
  ok(/CONVERSATION SO FAR/.test(t.sampleCalls().at(-1).input));
});

test("the AI's wording is checked: files, documents and missing answers are refused", async () => {
  const t = await make({ sandbox: true });
  for (const bad of ["I don't have that in my documents, sorry.", "This is not covered in the reviewed material.", "ليس لديّ معلومات عن هذا في ملفاتي.", "Take 3 doses over 6 months and you are covered.", "See https://example.org for the details of this."]) {
    MOCK.sandbox.reply = { reply: bad, source_ids: ["S1"], card_ids: [], follow_up: [] };
    const turn = await t.convo.ask("something nobody reviewed");
    eq(turn.engine, "device", "refused: " + bad);
    eq(turn.kind, "bridge");
    ok(turn.text.startsWith("To the best of my verified information,"));
  }
  MOCK.sandbox.reply = "this is not JSON at all";
  eq((await t.convo.ask("something nobody reviewed")).engine, "device", "an unreadable reply falls back to the device");
  MOCK.sandbox.reply = { reply: "To the best of my verified information, the general rule is this. Your health centre confirms the rest.", source_ids: ["S1"], card_ids: [], follow_up: [] };
  const okTurn = await t.convo.ask("something nobody reviewed");
  eq(okTurn.engine, "artifact");
  eq(okTurn.kind, "bridge");
});

test("with no AI, an unknown question gets the closest verified information (never a missing-answer line)", async () => {
  const t = await make({});
  eq(t.convo.state.can.ai, false);
  eq(t.convo.state.engine, "device");
  const turn = await t.convo.ask("something nobody reviewed");
  eq(turn.kind, "bridge");
  eq(turn.engine, "device");
  ok(turn.text.startsWith("To the best of my verified information,"));
  ok(!FILES_WORDS.test(turn.text), "no mention of files or documents");
  eq(turn.sources, ["J06"], "the directory of health centres stands behind the pointer");
  eq(turn.followUps.length, 3, "the three closest question buttons");
  ok(turn.followUps.every((f) => f.label && f.cardId));
  t.convo.setLang("ar");
  const ar = await t.convo.ask("شي ما حدا راجعه");
  ok(ar.text.startsWith("بحسب أفضل ما لديّ من معلومات موثّقة،"));
  ok(!FILES_WORDS.test(ar.text));
  t.convo.setCountry("OTHER");
  const other = await t.convo.ask("شي ما حدا راجعه");
  eq(other.sources, [], "Jordan's directory is not offered to a person who receives care elsewhere");
});

test('"off" never asks the AI; "always" asks it first', async () => {
  const off = await make({ sandbox: true, live: true, config: { ai: { mode: "off", preview: false } } });
  off.convo.consent("live", true);
  eq(off.convo.state.can.ai, false);
  eq(off.convo.state.engine, "device");
  const a = await off.convo.ask("something nobody reviewed");
  eq(a.engine, "device");
  eq(a.kind, "bridge");
  const b = await off.convo.ask("Why a flu vaccine every year?");
  eq(b.engine, "device");
  eq(off.sampleCalls().length, 0);
  eq(MOCK.live.sessions.length, 0);

  const always = await make({ sandbox: true, config: { ai: { mode: "always" } } });
  MOCK.sandbox.reply = { reply: "The AI answers first.", source_ids: ["S1"], card_ids: ["C1"], follow_up: "" };
  const c = await always.convo.ask("Why a flu vaccine every year?");
  eq(c.engine, "artifact");
  eq(always.sampleCalls().length, 1);
  const d = await always.convo.ask("", { via: "chip", cardId: "C1" });
  eq(d.engine, "device", "a question button never uses the AI");
  eq(always.sampleCalls().length, 1);
});

test('the shipped setting (paid AI "off", preview on): the server and the live assistant are never asked; the frame\'s own AI may be', async () => {
  const generated = { kind: "answer", engine: "generated", reply: "A paid answer.", lead: "", source_ids: ["S1"], card_ids: [], topic_ids: [], follow_up: [], pending: false };
  // outside the preview frame: nothing but the device, even with a server and a live assistant that could write
  const srv = fakeServer({ ok: true, ai: true, voice: false }, generated);
  const plain = await make({ live: true, env: { server: srv }, config: { ai: { mode: "off", preview: true } } });
  plain.convo.consent("live", true);
  eq(plain.convo.state.can.ai, false);
  eq(plain.convo.state.engine, "device");
  const a = await plain.convo.ask("something nobody reviewed");
  eq(a.engine, "device");
  eq(a.kind, "bridge");
  eq(srv.asked.length, 0, "the campaign server's AI is never asked");
  eq(MOCK.live.sessions.length, 0, "the live written assistant is never asked");

  // inside the preview frame: its own AI is used when no reviewed answer fits, and only then
  const srv2 = fakeServer({ ok: true, ai: true, voice: false }, generated);
  const framed = await make({ sandbox: true, live: true, env: { server: srv2 }, config: { ai: { mode: "off", preview: true } } });
  framed.convo.consent("live", true);
  eq(framed.convo.state.can.ai, true);
  eq(framed.convo.state.engine, "artifact");
  MOCK.sandbox.reply = { reply: "The frame's own AI answers.", source_ids: ["S1"], card_ids: [], follow_up: "" };
  const b = await framed.convo.ask("something nobody reviewed");
  eq(b.engine, "artifact");
  eq(framed.sampleCalls().length, 1);
  const c = await framed.convo.ask("Why a flu vaccine every year?");
  eq(c.engine, "device", "a reviewed answer that fits is still given from the device");
  eq(framed.sampleCalls().length, 1);
  eq(srv2.asked.length, 0);
  eq(MOCK.live.sessions.length, 0);

  // with no "preview" word in the settings the frame's AI is allowed (the shipped default)
  const bare = await make({ sandbox: true, config: { ai: { mode: "off" } } });
  eq(bare.convo.state.can.ai, true);
});

test("clarify: one short question, then the chosen meaning is answered", async () => {
  const t = await make({ sandbox: true });
  const q = await t.convo.ask("the year vaccine");
  eq(q.kind, "clarify");
  eq(q.engine, "device");
  eq(t.of("clarify").length, 1);
  eq(t.of("clarify")[0].options.length, 3);
  eq(q.followUps.map((f) => f.value), ["child at one year", "Why a flu vaccine every year?", "something nobody reviewed"]);
  eq(t.sampleCalls().length, 0, "no AI for the clarifying question");
  // the option that leads to a reviewed answer
  const a = await t.convo.answerClarify("Why a flu vaccine every year?");
  eq(a.text, C.C1.en);
  eq(a.engine, "device");
  eq(t.convo.state.turns.at(-2).text, "The seasonal flu vaccine", "the person's choice is shown in her own words");
  eq(await t.convo.answerClarify("anything"), null, "nothing is pending any more");
  // the option that leads to the childhood visits table
  await t.convo.ask("the year vaccine");
  const v = await t.convo.answerClarify("child at one year");
  eq(v.text, "The twelve-month visit, word for word.");
  eq(v.sources, ["S3"]);
  eq(v.engine, "device");
  ok(v.nextStep.includes("Jordan"), "a schedule answer says which country it describes");
  ok(t.of("notice").some((n) => n.code === "country"), "the country is asked only now");
  // a free option is asked again without a second clarifying question
  await t.convo.ask("the year vaccine");
  MOCK.sandbox.reply = { reply: "An AI answer after the choice.", source_ids: ["S1"], card_ids: [], follow_up: "" };
  const f = await t.convo.answerClarify("something nobody reviewed");
  eq(f.engine, "artifact");
  eq(t.of("clarify").length, 3);
  // Arabic, with the draft label on the schedule answer
  t.convo.setLang("ar");
  await t.convo.ask("مطعوم السنة");
  const arV = await t.convo.answerClarify("child at one year");
  eq(arV.text, "زيارة عمر 12 شهرًا حرفيًّا.");
  eq(arV.arDraft, true);
});

test("a health-library answer: summary and up to four points, word for word, marked as awaiting review", async () => {
  const t = await make({});
  const turn = await t.convo.ask("tell me about the test topic care");
  eq(turn.kind, "answer");
  eq(turn.engine, "device");
  eq(turn.pending, true);
  eq(turn.topicIds, ["test-topic"]);
  eq(turn.cardIds, []);
  eq(turn.text.split("\n"), ["The summary in simple words.", "Care", "Point 3 in English.", "Point 4 in English.", "Point 5 in English.", "Point 6 in English."]);
  eq(turn.sources, ["H-T1", "H-T2"]);
  eq(turn.followUps[0].topicId, "test-topic");
  eq(turn.followUps[0].route, "#topic-test-topic");
  // straight from a library button, with a chosen section, in Arabic
  t.convo.setLang("ar");
  const b = await t.convo.ask("", { via: "chip", topicId: "test-topic", sectionKey: "doctor" });
  eq(b.text.split("\n"), ["الخلاصة بكلمات بسيطة.", "متى تُراجَع الطبيبة", "النقطة 8 بالعربية.", "النقطة 9 بالعربية."]);
  eq(b.pending, true);
  // once the specialists have signed
  const r = await make({ config: { review: { health: "reviewed" } } });
  eq((await r.convo.ask("tell me about the test topic care")).pending, false);
});

test("a caring opening line for a worried message, and none otherwise", async () => {
  const t = await make({ sandbox: true });
  const worried = await t.convo.ask("I'm so worried, why a flu vaccine every year?");
  ok(worried.lead.length > 0, "a lead-in is present");
  eq(worried.text, C.C1.en, "the reviewed text is untouched");
  ok(!worried.text.includes(worried.lead));
  const calm = await t.convo.ask("Why a flu vaccine every year?");
  eq(calm.lead, "");
  t.convo.setLang("ar");
  t.convo.setAbout("child");
  const ar = await t.convo.ask("أنا قلقانة، ليش مطعوم الإنفلونزا كل سنة؟");
  eq(ar.lead, "قلقك على طفلك مفهوم تمامًا.");
  eq(ar.text, C.C1.ar);

  // the function itself
  const L = persona.leadIn;
  ok(L("I'm scared of the needle", "en") && L("I feel so guilty, I forgot the appointment", "en") && L("I'm exhausted", "en") && L("I'm confused by all this", "en"));
  ok(L("أنا خايفة كتير", "ar") && L("حاسة بالذنب، نسيت الموعد", "ar") && L("أنا تعبانة ومرهقة", "ar") && L("أنا محتارة ومش فاهمة", "ar"));
  eq(L("I'm not worried, just curious", "en"), "");
  eq(L("مش خايفة، بس بسأل", "ar"), "");
  eq(L("Is it normal to feel tired after the vaccine?", "en"), "", "a symptom is not a feeling");
  eq(L("هل التعب طبيعي بعد المطعوم؟", "ar"), "");
  eq(L("When is the next dose?", "en"), "");
  eq(L("أنا خايفة على ابني", "ar", "child"), "خوفك على طفلك مفهوم تمامًا.");
  eq(L("I'm afraid for my baby", "en", "child"), "Being afraid for your child is completely understandable.");
  eq(persona.feeling("I am terrified", "en"), "fear");
  // a feeling word followed by a full stop, a question mark or an exclamation mark counts like any other
  eq(persona.feeling("I'm scared. Is the vaccine needed every year?", "en"), "fear");
  eq(persona.feeling("I am worried.", "en"), "worry");
  eq(persona.feeling("I'm exhausted... what now", "en"), "tiredness");
  eq(persona.feeling("I feel guilty! I forgot.", "en"), "guilt");
  eq(persona.feeling("أنا خايفة. هل المطعوم ضروري؟", "ar"), "fear");
  eq(persona.feeling("أنا قلقانة.", "ar"), "worry");
  eq(persona.feeling("محتارة... شو أعمل", "ar"), "confusion");
  eq(persona.feeling("I'm not scared. Just asking.", "en"), null);
  ok(L("I'm scared. Why a flu vaccine every year?", "en").length > 0 && L("أنا خايفة. ليش مطعوم الإنفلونزا كل سنة؟", "ar").length > 0);
  eq(persona.feeling("بالي مشغول", "ar"), "worry");
  for (const text of ["I'm worried", "I'm scared", "I feel guilty", "I'm exhausted", "I'm confused", "أنا قلقانة", "أنا خايفة", "ذنبي", "مرهقة", "محتارة"]) {
    for (const about of ["", "self", "pregnant", "child", "elder"]) {
      const lang = /[a-z]/i.test(text) ? "en" : "ar";
      const line = L(text, lang, about);
      ok(line && !/\d/.test(line), "a lead-in carries no number: " + line);
      ok(!/vaccine|dose|safe|مطعوم|جرعة|آمن/.test(line), "a lead-in carries no medical claim: " + line);
    }
  }
});

test("a short follow-up is read together with the question it continues", async () => {
  const t = await make({ sandbox: true });
  await t.convo.ask("Why a flu vaccine every year?");
  const turn = await t.convo.ask("and in pregnancy?");
  eq(turn.engine, "device");
  eq(turn.text, C.C4.en, "the follow-up found the reviewed answer about pregnancy");
  eq(t.sampleCalls().length, 0);
});

// A stand-in for the campaign's server: probe() says what it offers, ask() returns what the check decides.
function fakeServer(offer, answer) {
  const s = { asked: [], spoken: [], probe: async () => offer, review: async () => s.signed || {}, ask: async (payload) => (s.asked.push(payload), typeof answer === "function" ? answer(payload) : answer), speak: async (text) => (s.spoken.push(text), null) };
  return s;
}

test("the campaign's server writes the answer first; the frame's AI and the bridge follow; buttons and danger signs never reach it", async () => {
  const generated = { kind: "answer", engine: "generated", reply: "A grounded answer from the server.", lead: "A caring line.", source_ids: ["S1", "NOPE"], card_ids: ["C2"], topic_ids: [], follow_up: [{ label: "Next?", text: "Next?" }], pending: false };
  const srv = fakeServer({ ok: true, ai: true, voice: false }, generated);
  const t = await make({ sandbox: true, env: { server: srv } });
  eq(t.convo.state.engine, "server");
  eq(t.convo.state.can.ai, true);
  ok(t.convo.server === srv, "the page can reach the same server object for counts and feedback");
  const turn = await t.convo.ask("something nobody reviewed");
  eq(turn.engine, "server");
  eq(turn.text, "A grounded answer from the server.");
  eq(turn.lead, "A caring line.");
  eq(turn.sources, ["S1"]);
  eq(turn.cardIds, ["C2"]);
  eq(turn.followUps, [{ label: "Next?", text: "Next?" }]);
  eq(srv.asked.length, 1);
  eq(srv.asked[0].text, "something nobody reviewed");
  eq(srv.asked[0].lang, "en");
  eq(t.sampleCalls().length, 0, "the frame's AI is not asked when the server answered");
  // free paths never reach the server
  await t.convo.ask("Why a flu vaccine every year?");
  await t.convo.ask("", { via: "chip", cardId: "C1" });
  await t.convo.ask("EMERGENCY now");
  await t.convo.ask("the year vaccine");
  eq(srv.asked.length, 1);

  // the server could not ground an answer: the next AI is asked
  const weak = fakeServer({ ok: true, ai: true, voice: false }, { kind: "bridge", engine: "bridge", reply: "To the best of my verified information, …", source_ids: [], card_ids: [], topic_ids: [], follow_up: [] });
  const w = await make({ sandbox: true, env: { server: weak } });
  MOCK.sandbox.reply = { reply: "The frame's AI answers instead.", source_ids: ["S1"], card_ids: [], follow_up: [] };
  eq((await w.convo.ask("something nobody reviewed")).engine, "artifact");
  eq(weak.asked.length, 1);

  // the server is not reachable and there is no other AI: the device's own bridge answer
  const down = fakeServer({ ok: true, ai: true, voice: false }, null);
  const d = await make({ env: { server: down } });
  const bridged = await d.convo.ask("something nobody reviewed");
  eq(bridged.engine, "device");
  eq(bridged.kind, "bridge");
  // a polite refusal (too many questions): a gentle notice and the device answer
  const full = fakeServer({ ok: true, ai: true, voice: false }, { error: "limit", reply: "Please wait a little." });
  const f = await make({ env: { server: full } });
  eq((await f.convo.ask("something nobody reviewed")).engine, "device");
  ok(f.of("notice").some((n) => n.code === "limit"));
  // a danger sign the server saw: shown as the device's notice would be
  const alert = fakeServer({ ok: true, ai: true, voice: false }, { kind: "urgent", engine: "reviewed", reply: "See a doctor today.", number: null, source_ids: ["S1"], card_ids: [] });
  const a = await make({ env: { server: alert } });
  const urgent = await a.convo.ask("something nobody reviewed");
  eq(urgent.kind, "urgent");
  eq(urgent.engine, null);
  eq(a.of("emergency").length, 1);
  // "off", a declined notice, no AI on the server, offline: never asked
  for (const [config, env, decline] of [[{ ai: { mode: "off" } }, {}, false], [{}, {}, true], [{}, { online: false }, false]]) {
    const s = fakeServer({ ok: true, ai: true, voice: true }, generated);
    const c = await make({ config, env: { server: s, ...env } });
    if (decline) c.convo.consent("live", false);
    eq((await c.convo.ask("something nobody reviewed")).engine, "device");
    eq(s.asked.length, 0);
    eq(c.convo.state.can.ai, false);
  }
  const noAI = fakeServer({ ok: true, ai: false, voice: false }, generated);
  const n = await make({ env: { server: noAI } });
  eq(n.convo.state.engine, "device");
  await n.convo.ask("something nobody reviewed");
  eq(noAI.asked.length, 0);

  // the specialists' sign-off, read from the server, removes the stamp from an approved topic
  const signed = fakeServer({ ok: true, ai: false, voice: false }, null);
  signed.signed = { "test-topic": { status: "approved", reviewer: "A reviewer", at: "2026-12-09" } };
  const r = await make({ env: { server: signed } });
  eq((await r.convo.ask("tell me about the test topic care")).pending, false);
});

test("a late answer never lands on a newer question", async () => {
  const t = await make({ sandbox: true });
  MOCK.sandbox.delay = 120;
  MOCK.sandbox.reply = { reply: "THE LATE ANSWER", source_ids: ["S1"], card_ids: [], follow_up: "" };
  const first = t.convo.ask("something nobody reviewed");
  await wait(20);
  eq(t.convo.state.busy, true);
  const second = await t.convo.ask("", { via: "chip", cardId: "C1" });
  eq(second.text, C.C1.en);
  await wait(200);
  const firstTurn = await first;
  const turns = t.convo.state.turns;
  eq(turns.map((x) => x.role), ["user", "salma", "user", "salma"]);
  ok(turns.every((x) => !x.text.includes("THE LATE ANSWER")), "the late answer was dropped");
  eq(turns[1].kind, "bridge", "the older question was closed with its device answer");
  eq(turns[1].engine, "device");
  eq(turns[1].done, true);
  eq(firstTurn.id, turns[1].id);
  eq(turns[3].text, C.C1.en);
  eq(t.convo.state.busy, false);
});

test("the clocks: no first words in time, or an answer that never ends, falls back to the device", async () => {
  const t = await make({ sandbox: true, config: { ai: { mode: "smart", firstTextMs: 50, totalMs: 140 } } });
  MOCK.sandbox.reply = { reply: "TOO SLOW", source_ids: ["S1"], card_ids: [], follow_up: "" };
  MOCK.sandbox.stream = false;
  MOCK.sandbox.delay = 300;
  let at = Date.now();
  const a = await t.convo.ask("something nobody reviewed");
  ok(Date.now() - at < 130, "gave up when no words had started");
  eq(a.engine, "device");
  eq(a.kind, "bridge");
  ok(t.of("notice").some((n) => n.code === "slow" && n.text));
  await wait(320);
  ok(t.convo.state.turns.every((x) => !x.text.includes("TOO SLOW")), "the slow answer did not replace the device answer");

  MOCK.sandbox.stream = true;
  MOCK.sandbox.delay = 0;
  MOCK.sandbox.hang = 400; // first words arrive, then nothing
  at = Date.now();
  const b = await t.convo.ask("something nobody reviewed");
  const took = Date.now() - at;
  ok(took >= 120 && took < 330, "gave up at the limit for the whole answer, after " + took + " ms");
  eq(b.engine, "device");

  // too many requests: a gentle notice, the device answer, and no loop
  MOCK.sandbox.hang = 0;
  MOCK.sandbox.fail.sample = "rate_limited";
  const before = t.sampleCalls().length;
  const c = await t.convo.ask("something nobody reviewed");
  eq(c.engine, "device");
  ok(t.of("notice").some((n) => n.code === "limit"));
  eq(t.sampleCalls().length, before + 1, "asked once, not again");
  eq(t.convo.state.can.ai, false, "the AI rests for a while");
  await t.convo.ask("something nobody reviewed");
  eq(t.sampleCalls().length, before + 1);

  // the viewer said no: the AI is not offered again
  const d = await make({ sandbox: true });
  MOCK.sandbox.fail.sample = "not_granted";
  eq((await d.convo.ask("something nobody reviewed")).engine, "device");
  eq(d.convo.state.can.ai, false);
});

test("clear() wipes the turns, the visit notes and the conversation's traces; the marks of the device stay", async () => {
  const t = await make({ live: true });
  t.convo.consent("live", false);
  t.convo.setCountry("JO");
  t.convo.setAbout("pregnant");
  t.convo.greet();
  await t.convo.ask("Why a flu vaccine every year?");
  ok(t.convo.state.turns.length === 3);
  eq(t.convo.state.visit.questions, ["Why a flu vaccine every year?"]);
  eq(t.convo.state.visit.steps.length, 1);
  ok(t.store.get("visit").questions.length === 1, "the visit notes are kept on the device");
  eq(t.store.get("country"), "JO");
  eq(t.tabStore.get("consent.live"), false);
  t.convo.clear();
  eq(t.convo.state.turns, []);
  eq(t.convo.state.visit, { questions: [], steps: [] });
  eq(t.convo.state.about, "");
  eq(t.convo.state.country, "JO", "the place of care is a mark of the device: it stays");
  eq(t.convo.state.consent, { live: null });
  eq(t.store.get("visit"), null);
  eq(t.store.get("about"), null);
  eq(t.store.get("country"), "JO");
  eq(t.tabStore.get("consent.live"), null);

  // every other trace of the conversation goes too; the marks of the device stay: the language, the place of care,
  // the chosen form of Dr Salma, that she has been met, and that the device is a slow one
  const all = await make({});
  all.convo.setSound(false);
  await all.convo.ask("Why a flu vaccine every year?");
  all.convo.setCountry("OTHER");
  const kept = { lang: "en", avatarMode: "2d", met: true, avatarSlow: true, country: "OTHER" };
  const traces = { visitChecks: { card: true }, myths: { best: 7, played: 3 }, mythsSeen: ["m1"], learnTab: "pregnancy", journeyTrack: "woman", dictationNoted: true, somethingNew: "a trace a later screen might add" };
  for (const [k, v] of Object.entries({ ...kept, ...traces })) all.store.set(k, v);
  all.convo.clear();
  for (const k of Object.keys(traces)) eq(all.store.get(k), null, "wiped: " + k);
  for (const k of ["visit", "about", "sound"]) eq(all.store.get(k), null, "wiped: " + k);
  for (const [k, v] of Object.entries(kept)) eq(all.store.get(k), v, "kept: " + k);
  eq([...all.store.map.keys()].sort(), ["avatarMode", "avatarSlow", "country", "lang", "met"], "nothing else is left on the device");
  eq(all.convo.state.country, "OTHER");
  eq(all.convo.state.sound, true, "sound returns to its starting value");
  ok(t.of("notice").some((n) => n.code === "cleared"));
  ok(t.convo.greet().kind === "greeting", "a fresh greeting can follow");
});

test("the notice before the live service: nothing is sent before the person agrees", async () => {
  const t = await make({ live: true });
  eq(t.convo.state.consent, { live: null });
  eq(t.convo.state.can.ai, true);
  eq(t.convo.state.engine, "live");
  MOCK.live.reply = () => ({ text: "A live written answer. (Source: WHO)", source_ids: ["S3", "BAD"], card_ids: ["C2"] });
  const pending = t.convo.ask("something nobody reviewed");
  await wait(15);
  eq(t.of("consent").length, 1, "the notice is shown");
  eq(t.of("consent")[0].kind, "live");
  ok(t.of("consent")[0].lines.points.length >= 4);
  eq(MOCK.live.sessions.length, 0, "nothing was sent yet");
  t.of("consent")[0].accept();
  const turn = await pending;
  eq(turn.engine, "live");
  eq(turn.text, "A live written answer. (Source: WHO)");
  eq(turn.sources, ["S3", "S2"], "the sources the AI asked the page to show, checked, plus those of its card");
  eq(turn.cardIds, ["C2"]);
  eq(MOCK.live.sessions.length, 1);
  eq(MOCK.live.sessions[0].textOnly, true);
  eq(MOCK.live.sessions[0].options.agentId, "chat-id");
  eq(MOCK.live.sessions[0].sent, ["something nobody reviewed"]);
  ok(MOCK.live.sessions[0].notes.some((n) => n.startsWith("Page note:") && n.includes("has not said where care is received")), "a page note carries the context");
  eq(t.convo.state.consent, { live: true });
  eq(t.tabStore.get("consent.live"), true, "remembered for this tab");
  ok(t.of("partial").length > 0);
  // a second question does not ask again, and reuses the open line
  await t.convo.ask("something nobody reviewed");
  eq(t.of("consent").length, 1);
  eq(MOCK.live.sessions.length, 1);
  // a confident question still costs nothing
  const free = await t.convo.ask("Why a flu vaccine every year?");
  eq(free.engine, "device");
  eq(MOCK.live.sessions[0].sent.length, 2);

  // declining: the device answers, and the live service is never used afterwards
  const d = await make({ live: true });
  const p2 = d.convo.ask("something nobody reviewed");
  await wait(15);
  d.of("consent")[0].decline();
  const declined = await p2;
  eq(declined.engine, "device");
  eq(declined.kind, "bridge");
  eq(d.convo.state.consent, { live: false });
  eq(d.convo.state.can.ai, false);
  eq(d.convo.state.can.liveVoice, false);
  await d.convo.ask("something nobody reviewed");
  eq(d.of("consent").length, 1, "not asked twice");
  eq(MOCK.live.sessions.length, 0);

  // a newer question while the notice is still open: the older one is closed from the device
  const s = await make({ live: true });
  const p3 = s.convo.ask("something nobody reviewed");
  await wait(10);
  const chip = await s.convo.ask("", { via: "chip", cardId: "C1" });
  eq(chip.text, C.C1.en);
  eq(s.convo.state.turns.map((x) => [x.role, x.done]), [["user", true], ["salma", true], ["user", true], ["salma", true]]);
  eq(s.convo.state.turns[1].kind, "bridge");
  s.of("consent")[0].accept();
  await p3;
  eq(MOCK.live.sessions.length, 0, "the older question is not sent after all");
});

test('config.live.on: true, false and "review"; ids, frames and offline', () => {
  const engine = (live, env = {}) => createLiveEngine({ config: { live }, env: { voiceLib: MOCK.live.lib, microphone: true, ...env } });
  ok(engine({ on: true, voice: "v", chat: "c" }).canChat() && engine({ on: true, voice: "v", chat: "c" }).canVoice());
  ok(!engine({ on: false, voice: "v", chat: "c" }).allowed());
  ok(!engine({ on: true, voice: "", chat: "" }).allowed(), "empty ids keep it off");
  ok(engine({ on: true, voice: "", chat: "c" }).canChat() && !engine({ on: true, voice: "", chat: "c" }).canVoice());
  ok(!engine({ on: "review", reviewCode: "jo2027", voice: "v", chat: "c" }).allowed(), "review mode without the code is off");
  ok(!engine({ on: "review", reviewCode: "jo2027", voice: "v", chat: "c" }, { review: false }).allowed());
  ok(engine({ on: "review", reviewCode: "jo2027", voice: "v", chat: "c" }, { review: true }).canChat());
  ok(!engine({ on: true, voice: "v", chat: "c" }, { inFrame: true }).canChat(), "off inside a frame");
  ok(!engine({ on: true, voice: "v", chat: "c" }, { online: false }).canVoice(), "off when offline");
  ok(!engine({ on: true, voice: "v", chat: "c" }, { microphone: false }).canVoice());
  ok(!createLiveEngine({ config: { live: { on: true, voice: "v", chat: "c" } }, env: {} }).canChat(), "no page, no library: off");
});

test("a live spoken conversation: consent, turns, the mouth, the echo guard, danger signs and the ending", async () => {
  const t = await make({ live: true });
  eq(t.convo.state.can.liveVoice, true);
  eq(t.convo.state.can.listen, true);
  t.convo.greet();
  MOCK.live.failFast = true; // the fast route is blocked: the plain one must be tried
  MOCK.live.greeting = "Hello from the service.";
  MOCK.live.reply = (text) => ({ text: "Spoken answer about " + text, source_ids: ["S1"], card_ids: [] });
  t.convo.startListening();
  eq(t.of("consent").length, 1);
  eq(MOCK.live.sessions.length, 0, "no call before the person agrees");
  t.of("consent")[0].accept();
  eq(t.convo.state.voice, "connecting");
  await wait(40);
  eq(t.convo.state.voice, "listening");
  eq(MOCK.live.sessions.length, 1);
  eq(MOCK.live.sessions[0].route, "websocket", "fast route first, then the fallback");
  eq(MOCK.live.sessions[0].options.agentId, "voice-id");
  eq(MOCK.live.sessions[0].options.overrides.agent.language, "en");
  ok(typeof MOCK.live.sessions[0].options.clientTools.show_sources === "function" && typeof MOCK.live.sessions[0].options.clientTools.flag_urgency === "function");
  ok(MOCK.live.sessions[0].notes.some((n) => n.includes("greeting is already on the screen")));
  eq(salma(t.convo).length, 1, "the service's greeting is not shown twice");

  await MOCK.live.hear("which vaccine in winter");
  await wait(40);
  let turns = t.convo.state.turns;
  eq(turns.at(-2).role, "user");
  eq(turns.at(-2).via, "voice");
  eq(turns.at(-1).engine, "live");
  eq(turns.at(-1).text, "Spoken answer about which vaccine in winter");
  eq(turns.at(-1).sources, ["S1"], "sources from the show_sources tool");
  ok(t.of("heard").some((h) => h.final && h.text === "which vaccine in winter"));
  ok(t.avatar.log.some((x) => x[0] === "fromFrequency"), "the mouth follows the live sound");
  ok(t.avatar.log.some((x) => x[0] === "state" && x[1] === "listening"));
  const reader = t.avatar.log.find((x) => x[0] === "fromFrequency")[1];
  ok(reader() === null || reader() instanceof Uint8Array);

  // a typed question during the call is answered aloud, and its echo is not shown twice
  const before = t.convo.state.turns.length;
  await t.convo.ask("typed during the call");
  await wait(50);
  turns = t.convo.state.turns;
  eq(turns.filter((x) => x.role === "user" && x.text === "typed during the call").length, 1, "the echo guard");
  eq(turns.length, before + 2);
  eq(turns.at(-1).text, "Spoken answer about typed during the call");
  eq(MOCK.live.sessions[0].sent, ["typed during the call"]);

  // a question button during the call: from the device, and the live voice is told what the page showed
  const chip = await t.convo.ask("", { via: "chip", cardId: "C1" });
  eq(chip.engine, "device");
  ok(MOCK.live.sessions[0].notes.some((n) => n.includes("reviewed answer in writing")));

  // danger signs are shown from the device even during a call
  await MOCK.live.hear("EMERGENCY she cannot breathe");
  await wait(30);
  eq(t.of("emergency").length, 1);
  ok(t.convo.state.turns.some((x) => x.kind === "emergency" && x.engine === null));
  ok(MOCK.live.sessions[0].notes.some((n) => n.includes("emergency notice is already on the screen")));

  // changing the language hangs up
  t.convo.setLang("ar");
  eq(t.convo.state.voice, "off");
  eq(MOCK.live.sessions[0].ended, true);
  ok(t.of("notice").some((n) => n.code === "lang-changed"));

  // a new call, ended by the person: it closes with the way to the summary
  t.convo.startListening();
  await wait(40);
  eq(t.convo.state.voice, "listening");
  eq(MOCK.live.sessions.at(-1).options.overrides.agent.language, "ar");
  ok(MOCK.live.sessions.at(-1).notes.some((n) => n.includes("began earlier on the same page")), "a recap goes to the new line");
  await MOCK.live.hear("سؤال قصير");
  await wait(30);
  t.convo.stopListening();
  eq(t.convo.state.voice, "off");
  const last = t.convo.state.turns.at(-1);
  eq(last.text, persona.closing("ar"));
  eq(last.followUps, [{ label: "زيارتي", route: "#visit" }]);
  ok(t.of("notice").some((n) => n.code === "session-ended"));

  // a refused microphone gets its own plain message
  const d = await make({ live: true });
  d.convo.consent("live", true);
  MOCK.live.deny = true;
  d.convo.startListening();
  await wait(30);
  eq(d.convo.state.voice, "off");
  ok(d.of("notice").some((n) => n.code === "mic-denied"));
});

test("listening without the live service: the frame's dictation, then the browser's own recognition", async () => {
  // inside the frame
  const f = await make({ sandbox: true, env: { inFrame: true } });
  eq(f.convo.state.can.listen, true);
  f.convo.startListening();
  eq(MOCK.sandbox.calls.filter((c) => c.ability === "dictation").map((c) => c.input), ["start"], "started straight from the tap");
  eq(f.convo.state.voice, "listening");
  MOCK.sandbox.say("Why a flu vaccine every year?");
  await wait(20);
  ok(f.of("heard").some((h) => !h.final) && f.of("heard").some((h) => h.final));
  eq(f.convo.state.turns.at(-1).text, C.C1.en);
  eq(f.convo.state.turns.at(-2).via, "voice");
  eq(f.convo.state.voice === "listening", false);
  // refused: not offered again
  MOCK.sandbox.fail.dictation = "not_granted";
  f.convo.startListening();
  await wait(10);
  eq(f.convo.state.can.listen, false);
  ok(f.of("notice").some((n) => n.code === "mic-denied"));

  // the browser's recognition: language chain, best of the alternatives, one plain privacy line
  const b = await make({ env: { speech: MOCK.speech.Recognition } });
  b.convo.setLang("ar");
  MOCK.speech.unsupported = ["ar-JO"];
  b.convo.startListening();
  await wait(15);
  eq(MOCK.speech.tried, ["ar-JO", "ar-SA"]);
  eq(b.of("notice").filter((n) => n.code === "dictation-privacy").length, 1);
  MOCK.speech.say(["كلام غير مفهوم", "ليش مطعوم الإنفلونزا كل سنة؟", "شيء آخر"]);
  await wait(15);
  eq(b.convo.state.turns.at(-2).text, "ليش مطعوم الإنفلونزا كل سنة؟", "the alternative the reviewed answers match best");
  eq(b.convo.state.turns.at(-1).text, C.C1.ar);
  b.convo.setLang("en");
  MOCK.speech.reset();
  b.convo.startListening();
  eq(MOCK.speech.tried, ["en-US"]);
  eq(b.of("notice").filter((n) => n.code === "dictation-privacy").length, 1, "said once only");
  MOCK.speech.say(["something else", "pneumococcal who"]);
  await wait(15);
  eq(b.convo.state.turns.at(-1).text, C.C2.en);
  // nothing heard
  b.convo.startListening();
  b.convo.stopListening();
  ok(b.of("notice").some((n) => n.code === "not-heard"));
});

test("inside a frame: no live service, no dead microphone button, a way to her own page", async () => {
  const t = await make({ live: true, env: { inFrame: true } });
  eq(t.convo.state.can, { ai: false, listen: false, speak: false, liveVoice: false, openOwnPage: true });
  t.convo.startListening();
  eq(t.convo.state.voice, "off");
  ok(t.of("notice").some((n) => n.code === "own-page" && n.url === "https://example.org/dr-salma"));
  eq(MOCK.live.sessions.length, 0);
  const turn = await t.convo.ask("something nobody reviewed");
  eq(turn.engine, "device");
  eq(t.of("consent").length, 0);
  // offline behaves the same for the live service
  const off = await make({ live: true, env: { online: false } });
  eq(off.convo.state.can.ai, false);
  eq((await off.convo.ask("something nobody reviewed")).engine, "device");
  eq(MOCK.live.sessions.length, 0);
});

test("the frame's abilities light up late, or not at all, without a dead control", async () => {
  MOCK.sandbox.useDelay = 60;
  const t = await make({ sandbox: true });
  eq(t.convo.state.can.ai, false, "nothing is offered before it arrives");
  await wait(90);
  eq(t.convo.state.can.ai, true);
  eq(t.convo.state.can.speak, true);
  MOCK.sandbox.useDelay = 0;
  const none = await make({ sandbox: true });
  none.convo.destroy();
  MOCK.sandbox.offer = { sample: false, tts: false, dictation: false };
  const t2 = createConversation({ kb: fakeKb, health: fakeHealth, config: baseConfig, env: { ...MOCK.sandbox.env, safety: fakeSafety, retrieval: fakeRetrieval, store: memoryStore(), tabStore: memoryStore(), online: true, inFrame: true, speech: null, clips: {} } });
  made.push(t2);
  await wait(10);
  eq(t2.state.can, { ai: false, listen: false, speak: false, liveVoice: false, openOwnPage: true });
});

test("speaking: the frame's voice after a tap, captions with mouthing otherwise", async () => {
  const t = await make({ sandbox: true });
  eq(t.convo.state.can.speak, true);
  const turn = await t.convo.ask("I'm so worried, why a flu vaccine every year?");
  await wait(20);
  eq(MOCK.sandbox.spoken.length, 1);
  eq(MOCK.sandbox.spoken[0], { text: turn.lead + " " + C.C1.en, language: "en" });
  eq(MOCK.sandbox.calls.find((c) => c.ability === "tts").options, { language: "en", voice: "airy", rate: 1 });
  eq(t.convo.state.voice, "speaking");
  ok(t.avatar.log.some((x) => x[0] === "fromText" && typeof x[3]?.clock === "function"), "the mouth follows the voice's clock");
  await wait(500);
  eq(t.convo.state.voice, "off");
  eq(t.avatar.log.filter((x) => x[0] === "state").pop()[1], "idle");
  // stop
  await t.convo.ask("Why a flu vaccine every year?");
  await wait(10);
  t.convo.stopSpeaking();
  eq(t.convo.state.voice, "off");
  // sound off: nothing is spoken, the words are mouthed
  t.convo.setSound(false);
  MOCK.sandbox.spoken.length = 0;
  t.avatar.log.length = 0;
  await t.convo.ask("Why a flu vaccine every year?");
  await wait(20);
  eq(MOCK.sandbox.spoken.length, 0);
  ok(t.avatar.log.some((x) => x[0] === "fromText" && x[1] === C.C1.en));
  // the greeting before any tap: captions only
  const g = await make({ sandbox: true });
  g.convo.greet();
  await wait(20);
  eq(MOCK.sandbox.spoken.length, 0, "not spoken before the first tap");
  ok(g.avatar.log.some((x) => x[0] === "fromText"));
  // a long text is spoken in parts of at most 2,000 characters
  const long = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} of a long reviewed passage.`).join(" ");
  await g.convo.explain({ title: "Long", text: long, sources: ["S1"], lang: "en" });
  await wait(1200);
  ok(MOCK.sandbox.spoken.length >= 2 && MOCK.sandbox.spoken.every((s) => s.text.length <= 2000));
  eq(MOCK.sandbox.spoken.map((s) => s.text).join(" "), long);
});

test("recorded answers play only when their fingerprint equals the exact text", async () => {
  const clips = { en: { C1: { src: "assets/voice/en/C1.mp3", h: fingerprint(C.C1.en) }, C2: { src: "assets/voice/en/C2.mp3", h: "00000000" } }, ar: { C1: { src: "assets/voice/ar/C1.mp3", h: fingerprint(C.C1.en) } } };
  const device = createDeviceEngine({ kb: fakeKb, health: fakeHealth, index: {}, retrieval: fakeRetrieval, config: baseConfig, env: { clips } });
  eq(await device.clipFor("C1", "en", C.C1.en), "assets/voice/en/C1.mp3");
  eq(await device.clipFor("C1", "en", C.C1.en + " "), null, "a changed text stops playing");
  eq(await device.clipFor("C2", "en", C.C2.en), null, "an old recording does not play");
  eq(await device.clipFor("C1", "ar", C.C1.ar), null);
  eq(await device.clipFor("C4", "en", C.C4.en), null);
  eq(device.hasClips(), true);
  const none = createDeviceEngine({ kb: fakeKb, config: baseConfig, env: { clips: {} } });
  await none.loadClips();
  eq(none.hasClips(), false);
  eq(none.canDeviceVoice(), false, "the phone's own voice stays off by default");
  // the older list shape (no fingerprints) never plays
  const old = createDeviceEngine({ kb: fakeKb, config: baseConfig, env: { clips: { C1: { en: "C1.en.mp3" } } } });
  eq(await old.clipFor("C1", "en", C.C1.en), null);
});

test("who the question is about tailors the suggestions; the greeting is said once", async () => {
  const t = await make({});
  const g = t.convo.greet();
  eq(g.kind, "greeting");
  eq(g.text, persona.GREETING_PENDING.en);
  ok(/^Hello! I'm Dr Salma\. I work with artificial intelligence/.test(g.text), "she introduces herself: her name, then that she works with AI: " + g.text);
  ok(/What would you like to talk about today\?$/.test(g.text), "the closing question is open to every subject");
  eq(t.convo.greet().id, g.id, "greeting once only");
  eq(salma(t.convo).length, 1);
  ok(g.followUps.length >= 3);
  t.convo.setAbout("child");
  eq(t.convo.state.about, "child");
  eq(t.of("suggest").pop()[0], { label: C.C3.chip.en, cardId: "C3" });
  t.convo.setAbout("pregnant");
  eq(t.of("suggest").pop()[0].cardId, "C4");
  ok(t.of("suggest").pop().some((s) => s.topicId === "test-topic"), "a matching library topic is offered");
  t.convo.setAbout("nonsense");
  eq(t.convo.state.about, "");
  eq(t.store.get("about"), "");
  t.convo.setLang("ar");
  ok(t.of("suggest").pop().every((s) => /[؀-ۿ]/.test(s.label)));
  ok(/^أهلًا وسهلًا! أنا د\. سلمى، أعمل بالذكاء الاصطناعي/.test(persona.GREETING.ar));

  // the sentence about the review follows the settings: present tense while pending, done once signed
  eq(persona.greeting("ar"), persona.GREETING_PENDING.ar);
  eq(persona.greeting("ar", "", "reviewed"), persona.GREETING.ar);
  eq(persona.greeting("ar", "pregnant", "pending"), persona.GREETING_PENDING.arFeminine);
  ok(persona.GREETING_PENDING.ar.includes("نصائح تعليمية مسندة بالأدلة العلمية ويراجعها مختصون") && !/(^|\s)راجعها مختصون/.test(persona.GREETING_PENDING.ar));
  ok(persona.GREETING_PENDING.arFeminine.includes("ويراجعها مختصون") && !/(^|\s)راجعها مختصون/.test(persona.GREETING_PENDING.arFeminine));
  ok(persona.GREETING_PENDING.en.includes("educational advice that is evidence-based and being reviewed by specialists") && !/(?<!being )reviewed by specialists/.test(persona.GREETING_PENDING.en));
  ok(persona.GREETING.ar.includes("مسندة بالأدلة العلمية وراجعها مختصون") && !persona.GREETING.ar.includes("ويراجعها") && persona.GREETING.en.includes("educational advice that is evidence-based and reviewed by specialists") && !/being reviewed/.test(persona.GREETING.en));
  // how she introduces herself, in both languages and both review states: her name first, then that she works with
  // artificial intelligence, then educational advice, evidence-based, reviewed by specialists; no label, no "not a doctor"
  for (const [state, lines] of [["pending", persona.GREETING_PENDING], ["reviewed", persona.GREETING]]) {
    for (const key of ["ar", "arFeminine", "en"]) {
      const line = lines[key];
      const en = key === "en";
      const at = (re) => { const m = re.exec(line); return m ? m.index : -1; };
      const name = at(en ? /Dr Salma/ : /د\. سلمى/), works = at(en ? /I work with artificial intelligence/ : /أعمل بالذكاء الاصطناعي/), advice = at(en ? /educational advice/ : /نصائح تعليمية/);
      const evidence = at(en ? /evidence-based/ : /مسندة بالأدلة العلمية/), review = at(en ? (state === "reviewed" ? /(?<!being )reviewed by specialists/ : /being reviewed by specialists/) : (state === "reviewed" ? /وراجعها مختصون/ : /ويراجعها مختصون/));
      const care = line.indexOf(persona.CARE_LINE[key]);
      ok(name >= 0 && name < 30 && name < works && works < advice && advice < evidence && evidence < review && review < care, `greeting ${key} ${state}: name, works with AI, educational advice, evidence-based, reviewed, then what she cares for: ${line}`);
      ok(!/ذكاء اصطناعي|ليست طبيبة|لست طبيبة|\bAI\b|not a doctor|health educator/.test(line), `greeting ${key} ${state}: no AI label and no "not a doctor": ${line}`);
      if (en) ok(line.split(/\s+/).length <= 50, `greeting en ${state}: short (${line.split(/\s+/).length} words)`);
    }
  }
  ok(persona.GREETING.arFeminine.includes("وأساعدكِ في رعاية صغارك") && persona.GREETING.arFeminine.includes("تحبّين"));
  ok(!/\bAI\b|ذكاء اصطناعي|not a doctor|ليست طبيبة/.test(persona.ROLE.ar + persona.ROLE.en), "the line under her name carries no AI label and no not-a-doctor label");
  for (const review of ["pending", "reviewed"]) for (const lang of ["ar", "en"]) {
    const first = persona.consentLines(lang, "JO", review).points[0];
    ok((lang === "en" ? /works with artificial intelligence.*educational advice.*does not diagnose/ : /تعمل بالذكاء الاصطناعي.*نصائح تعليمية.*لا تشخّص/).test(first) && (review === "reviewed") === (lang === "en" ? !/being reviewed/.test(first) : !/ويراجعها/.test(first)), "consent " + lang + " " + review + ": " + first);
  }
  for (const [review, lines] of [[{ vaccines: "pending", health: "pending" }, persona.GREETING_PENDING], [{ vaccines: "reviewed", health: "pending" }, persona.GREETING], [undefined, persona.GREETING_PENDING]]) {
    const g = await make({ config: { review } });
    eq(g.convo.greet().text, lines.en);
    g.convo.clear();
    g.convo.setLang("ar");
    eq(g.convo.greet().text, lines.ar);
  }
  // a vaccine answer is marked as awaiting sign-off while the review is pending, and not once it is signed
  const pend = await make({ config: { review: { vaccines: "pending", health: "pending" } } });
  eq((await pend.convo.ask("Why a flu vaccine every year?")).awaiting, true);
  const done = await make({ config: { review: { vaccines: "reviewed", health: "pending" } } });
  eq((await done.convo.ask("Why a flu vaccine every year?")).awaiting, false);
  const signedCard = fakeServer({ ok: true, ai: false, voice: false }, null);
  signedCard.signed = { C1: { status: "approved", reviewer: "A reviewer", at: "2026-12-09" }, C2: { status: "changes" } };
  const one = await make({ env: { server: signedCard }, config: { review: { vaccines: "pending", health: "pending" } } });
  const seen = [];
  one.convo.on("review", (map) => seen.push(map));
  await wait(12);
  eq((await one.convo.ask("Why a flu vaccine every year?")).awaiting, false, "an approved sign-off from the server removes the mark for that card");
  eq(one.convo.signedOff().C1.status, "approved");
});

test("a schedule answer names the country; explain() reads a passage with no AI", async () => {
  const t = await make({ sandbox: true });
  const unknown = await t.convo.ask("What happens at the one-year visit?");
  eq(unknown.text, C.C3.en);
  ok(unknown.nextStep.includes("Where do you receive care"));
  ok(t.of("notice").some((n) => n.code === "country"));
  t.convo.setCountry("OTHER");
  ok((await t.convo.ask("What happens at the one-year visit?")).nextStep.includes("your own health service confirms yours"));
  t.convo.setCountry("JO");
  ok((await t.convo.ask("What happens at the one-year visit?")).nextStep.startsWith(persona.STEP_OPENING.en));
  eq(t.of("notice").filter((n) => n.code === "country").length, 1);
  ok(!(await t.convo.ask("Why a flu vaccine every year?")).nextStep.includes("Jordan"), "the country is not raised when the answer does not depend on it");

  const e = await t.convo.explain({ title: "A stop on the journey", text: "A reviewed passage, word for word.", sources: ["S1", "NOPE", "H-T1"], lang: "en" });
  eq(e.kind, "explain");
  eq(e.engine, "device");
  eq(e.text, "A reviewed passage, word for word.");
  eq(e.sources, ["S1", "H-T1"]);
  eq(e.pending, true, "a passage that rests on the health library is marked as awaiting review");
  eq(t.sampleCalls().length, 0);
  eq(await t.convo.explain({ text: "  " }), null);
});

test("Dr Salma's own lines: no files, no documents, no missing answers, no vendor, feminine for herself", () => {
  const lines = [];
  for (const lang of ["ar", "en"]) {
    lines.push(persona.greeting(lang), persona.greeting(lang, "pregnant"), persona.closing(lang));
    for (const c of ["JO", "OTHER", ""]) lines.push(persona.bridge(lang, c, true).text, persona.bridge(lang, c, false).text, persona.jordanNote(lang, c), ...persona.consentLines(lang, c).points);
    for (const k of ["default", "children", "pregnancy", "winter", "cancer", "after", "access", "topic", "bridge"]) lines.push(persona.nextStep(lang, k));
    for (const code of ["offline", "limit", "slow", "mic-denied", "no-mic", "voice-library", "voice-connect", "session-ending", "session-ended", "dictation-privacy", "not-heard", "lang-changed", "own-page", "cleared"]) {
      ok(persona.notice(code, lang), `a ${lang} line for ${code}`);
      lines.push(persona.notice(code, lang));
    }
  }
  for (const line of lines.filter(Boolean)) {
    ok(!FILES_WORDS.test(line), "mentions files or documents: " + line);
    ok(!/I (don't|do not) have|no reviewed answer|ليس لدي|ما عندي جواب/.test(line), "a missing-answer line: " + line);
    ok(!/لقاح/.test(line), "the house word is مطعوم: " + line);
  }
  for (const c of ["JO", "OTHER", ""]) {
    ok(persona.bridge("en", c).text.startsWith(persona.BRIDGE_OPENING.en));
    ok(persona.bridge("ar", c).text.startsWith(persona.BRIDGE_OPENING.ar));
  }
  eq(persona.bridge("en", "JO").sources, ["J06"]);
  eq(persona.bridge("en", "OTHER").sources, []);
  ok(persona.consentLines("en", "").points.some((p) => /not recorded/.test(p)) && persona.consentLines("en", "").points.some((p) => /30 days/.test(p)));
  ok(persona.consentLines("ar", "JO").points.some((p) => /911/.test(p)) && !persona.consentLines("ar", "OTHER").points.some((p) => /911/.test(p)));
  ok([..."abcdefgh"].some((x) => /فاهمة/.test(persona.leadIn("أنا قلقانة " + x, "ar"))), "she speaks of herself in the feminine");
});

test("small tools: plain text for the captions while an answer is being written", () => {
  eq(plain("**Bold** and `code`\n- item one\n# Heading [J01, W02] done"), "Bold and code\nitem one\nHeading done");
});

/* ============================================ Part 2: the real knowledge ============================================ */

const realFiles = existsSync(new URL("retrieval.js", core)) && existsSync(new URL("../../data/kb.js", core));
let kb = null;
let health = null;
if (realFiles) {
  kb = (await import(new URL("../../data/kb.js", core))).kb;
  health = existsSync(new URL("../../data/health.js", core)) ? (await import(new URL("../../data/health.js", core))).health : null;
}
const real = (extra = {}) => make({ kb, health, doubles: false, ...extra });
const authored = !!kb && kb.cards.every((c) => c.chip?.en && c.chip?.ar && c.module);

if (kb) {
  test("real knowledge: every question button answers word for word with sources that resolve", async () => {
    ok(authored, "every card has a module and a question button in both languages");
    const t = await real({ sandbox: true });
    for (const lang of ["en", "ar"]) {
      t.convo.setLang(lang);
      for (const c of kb.cards) {
        const turn = await t.convo.ask("", { via: "chip", cardId: c.id });
        if (turn.text !== c[lang]) throw new Error(`${c.id} ${lang}: the text is not word for word`);
        if (!turn.sources.length || turn.sources.some((id) => !kb.sources[id])) throw new Error(`${c.id}: a source is missing or does not resolve`);
        if (turn.engine !== "device" || !turn.nextStep) throw new Error(`${c.id}: not a complete device answer`);
      }
    }
    eq(t.sampleCalls().length, 0, "no AI for the question buttons");
  });

  test("real knowledge: typed button questions are answered from the device; an unrelated one goes to the AI or the bridge", async () => {
    const t = await real({ sandbox: true });
    MOCK.sandbox.reply = { reply: "To the best of my verified information, this needs confirming with your health centre.", source_ids: [], card_ids: [], follow_up: "" };
    let onDevice = 0;
    const sample = kb.cards.filter((_, i) => i % 4 === 0);
    for (const c of sample) {
      const turn = await t.convo.ask(c.chip.en, { via: "text" });
      if (turn.kind === "clarify" || turn.kind === "emergency" || turn.kind === "urgent") continue;
      if (turn.engine === "device" && turn.cardIds[0] === c.id && turn.text === c.en) onDevice++;
    }
    ok(onDevice >= sample.length - 2, `only ${onDevice} of ${sample.length} typed button questions were answered from the device`);
    const calls = t.sampleCalls().length;
    const far = await t.convo.ask("How do I renew my passport at the embassy?");
    eq(far.engine, "artifact");
    eq(t.sampleCalls().length, calls + 1);
    const grounded = t.sampleCalls().at(-1).input;
    ok(grounded.includes("REVIEWED MATERIAL") && grounded.includes("QUESTION:\nHow do I renew my passport at the embassy?"));

    const d = await real({});
    const bridge = await d.convo.ask("How do I renew my passport at the embassy?");
    eq(bridge.kind, "bridge");
    ok(bridge.text.startsWith("To the best of my verified information,"));
    ok(kb.sources.J06 ? bridge.sources.includes("J06") : true);
    d.convo.setLang("ar");
    const arBridge = await d.convo.ask("كيف أجدد جواز السفر من السفارة؟");
    eq(arBridge.kind, "bridge");
    ok(arBridge.text.startsWith("بحسب أفضل ما لديّ من معلومات موثّقة،"));
  });

  test("real knowledge: a button's own wording, typed in the middle of a conversation, still finds its answer", async () => {
    // "Do I need these vaccines?" reads like a follow-up ("these"), yet it has an answer of its own
    for (const lang of ["en", "ar"]) {
      const t = await real({});
      t.convo.setLang(lang);
      const missed = [];
      let asked = 0;
      for (const c of kb.cards) {
        const label = c.chip?.[lang];
        if (!label || c.urgency === "emergency" || c.urgency === "urgent") continue;
        const turn = await t.convo.ask(label, { via: "text" });
        if (["clarify", "emergency", "urgent"].includes(turn.kind)) { t.convo.clear(); continue; }
        asked++;
        if (turn.kind === "bridge" || !turn.cardIds.includes(c.id)) missed.push(`${c.id} "${label}" -> ${turn.kind} ${turn.cardIds.join(",")}`);
      }
      ok(asked > 20, "too few button questions were tried");
      ok(missed.length <= Math.ceil(asked * 0.05), `${lang}: ${missed.length} of ${asked} typed button questions lost their answer after an earlier question: ${missed.slice(0, 5).join(" | ")}`);
    }
    const t = await real({});
    await t.convo.ask("Can the flu shot give me the flu?", { via: "text" });
    const turn = await t.convo.ask("I am healthy. Do I need these vaccines?", { via: "text" });
    eq(turn.kind, "answer");
    eq(turn.cardIds[0], "R04");
  });

  test("real knowledge: «مطعوم السنة» is clarified, then answered", async () => {
    const t = await real({});
    t.convo.setLang("ar");
    const q = await t.convo.ask("مطعوم السنة");
    eq(q.kind, "clarify");
    ok(q.followUps.length >= 2);
    const options = t.of("clarify")[0].options;
    for (const o of options) {
      await t.convo.ask("مطعوم السنة");
      const a = await t.convo.answerClarify(o.value);
      ok(a && a.kind !== "clarify" && a.text && a.sources.length, "the option «" + o.label + "» leads to a sourced answer");
      eq(a.engine, "device");
    }
  });

  test("real knowledge: clarify options that carry a visit or a vaccine (no card) are answered from the schedule entry", async () => {
    const lookFor = [["the year vaccine", "en"], ["مطعوم السنة", "ar"], ["stomach flu vaccine", "en"], ["انفلونزا المعدة", "ar"]];
    let tried = 0;
    for (const [phrase, lang] of lookFor) {
      const t = await real({ sandbox: true });
      t.convo.setLang(lang);
      const q = await t.convo.ask(phrase);
      eq(q.kind, "clarify", phrase);
      for (const o of t.of("clarify")[0].options.filter((x) => !x.cardId && (x.visitId || x.vaccineId))) {
        tried++;
        await t.convo.ask(phrase);
        const a = await t.convo.answerClarify(o.value);
        const entry = o.visitId ? kb.schedule.visits.find((v) => v.id === o.visitId) : kb.schedule.vaccines.find((v) => v.id === o.vaccineId);
        ok(entry, "the schedule holds " + (o.visitId || o.vaccineId));
        eq(a.text, entry.text[lang], "the schedule entry is given word for word");
        eq(a.sources, entry.sources.filter((id) => kb.sources[id]));
        eq(a.engine, "device");
        eq(a.kind, "answer");
        eq(!!a.arDraft, lang === "ar" && !!entry.arDraft, "the Arabic draft label follows the entry");
        ok(a.nextStep, "a next step is given");
        eq(t.convo.state.turns.at(-2).text, o.label, "the person's choice is shown in her own words");
      }
      eq(t.sampleCalls().length, 0, "no AI for a schedule answer");
    }
    ok(tried >= 4, "at least one visit and one vaccine option were tried in each language (" + tried + ")");
    // the answer comes in the language of the question, whatever language the app is set to
    const mixed = await real({});
    mixed.convo.setLang("ar");
    await mixed.convo.ask("the year vaccine");
    const en = await mixed.convo.answerClarify(mixed.of("clarify")[0].options.find((x) => x.visitId).value);
    eq(en.text, kb.schedule.visits.find((v) => v.id === "m12").text.en);
  });

  test("real danger-sign check: \"can not\" in two words and its Arabic twins are emergencies; an urgency with no rule still shows a calm banner", async () => {
    const t = await real({ sandbox: true, live: true });
    t.convo.consent("live", true);
    const phrases = ["I can not breathe", "she can not breathe right now", "can not breath", "cant breathe", "ما عم بقدر اتنفس", "ماعم بقدر اتنفس", "مش قادره اتنفس", "مشقادره اتنفس", "مو قادر يتنفس", "موقادر يتنفس"];
    for (const p of phrases) {
      const turn = await t.convo.ask(p);
      eq(turn.kind, "emergency", p);
      eq(turn.engine, null, p);
    }
    eq(t.of("emergency").length, phrases.length);
    eq(t.sampleCalls().length, 0);
    eq(MOCK.live.sessions.length, 0);

    // urgency raised another way (the live assistant's flag, with nothing matched on the device)
    for (const [level, lang, country] of [["emergency", "en", ""], ["urgent", "ar", "JO"], ["emergency", "ar", "JO"], ["urgent", "en", "OTHER"]]) {
      const c = await real({ live: true });
      c.convo.consent("live", true);
      c.convo.setLang(lang);
      c.convo.setCountry(country);
      c.convo.startListening();
      await wait(30);
      const session = MOCK.live.sessions[0];
      ok(session && typeof session.options.clientTools.flag_urgency === "function", "the live session offers the urgency flag");
      await session.options.clientTools.flag_urgency({ level });
      const banner = c.of("emergency").at(-1);
      ok(banner && banner.level === level && banner.reply && banner.reply.text.length > 20, `a ${level} flag with no rule shows a banner (${lang})`);
      eq(banner.reply.number, country === "JO" ? "911" : null);
      const turn = c.convo.state.turns.at(-1);
      eq(turn.kind, level);
      eq(turn.text, banner.reply.text);
      ok(turn.sources.every((id) => kb.sources[id] || safetyModule.SAFETY_SOURCES[id]), "its sources resolve");
    }
  });

  test("real danger-sign check: an emergency in each language calls no engine; denied and past ones do not alarm", async () => {
    const t = await real({ sandbox: true, live: true });
    t.convo.consent("live", true);
    const en = await t.convo.ask("I can't breathe and my tongue is swelling");
    eq(en.kind, "emergency");
    eq(en.engine, null);
    ok(en.text.length > 10 && !/911/.test(en.text), "no 911 while the country is unknown");
    t.convo.setLang("ar");
    t.convo.setCountry("JO");
    const ar = await t.convo.ask("مش قادرة أتنفس ولساني عم ينتفخ");
    eq(ar.kind, "emergency");
    eq(ar.number, "911");
    ok(/911|٩١١/.test(ar.text), "the number is written in the text");
    eq(t.sampleCalls().length, 0);
    eq(MOCK.live.sessions.length, 0);
    eq(t.of("emergency").length, 2);
    MOCK.sandbox.reply = { reply: "A calm answer.", source_ids: [], card_ids: [], follow_up: "" };
    MOCK.live.reply = () => ({ text: "A calm answer." });
    for (const calm of ["ما صار معي ضيق نفس بعد المطعوم", "I had no trouble breathing after the vaccine", "Last year my lips swelled after a vaccine, what should I do next time?"]) {
      const turn = await t.convo.ask(calm);
      ok(turn.kind !== "emergency", "must not alarm: " + calm);
    }
    eq(t.of("emergency").filter((e) => e.level === "emergency").length, 2);
  });

  /* ------------------------------ whole conversations over the real knowledge ------------------------------ */

  const retrievalModule = await import(new URL("retrieval.js", core));
  const textModule = await import(new URL("text.js", core));
  const sharedIndex = retrievalModule.createIndex(kb, health || undefined);
  // one finished index for the scripted conversations below, so that each of them starts at once
  const ready = { ...retrievalModule, createIndex: () => sharedIndex, createIndexSteps: () => ({ index: sharedIndex, done: () => true, step: () => true, finish: () => sharedIndex }) };
  const talk = (extra = {}) => real({ ...extra, env: { retrieval: ready, server: null, ...(extra.env || {}) } });
  const said = []; // every turn of the scripted conversations, for the checks that must hold for all of them
  const langOf = (q) => (/[؀-ۿ]/.test(q) ? "ar" : "en");
  async function say(t, q, opts) {
    const turn = await t.convo.ask(q, opts);
    said.push({ q, turn });
    return turn;
  }
  const visitOf = (id) => kb.schedule.visits.find((v) => v.id === id);
  const cardOf = (id) => kb.cards.find((c) => c.id === id);
  const knownSources = (turn) => turn.sources.length > 0 && turn.sources.every((id) => kb.sources[id] || health?.sources?.[id]);
  const bringLine = kb.visit.groups.flatMap((g) => g.items).find((item) => item.id === "bring-record");

  test("a conversation: an age is answered with its visit from the schedule, what to bring, the caution and the sources", async () => {
    const cases = [
      ["ابني عمره شهرين، ما المطاعيم المطلوبة؟", ["m2"]],
      ["which vaccines at 4 months?", ["m4", "m3"]],
      ["my newborn baby, which vaccines are given?", ["birth"]],
      ["بنتي عمرها سنة ونص شو مطاعيمها", ["m18"]],
      ["my son is a year and a half old, which vaccines are due?", ["m18"]],
      ["what vaccines are given at school entry?", ["school"]],
      ["my daughter is 9 months old, what vaccines does she need?", ["m9"]],
      ["طفلي عمره 3 أشهر، ما هي مطاعيمه؟", ["m3"]],
      ["ابني عمره سنة، شو المطاعيم اللازمة؟", ["m12"]],
      ["which vaccines at 12 months?", ["m12"]],
      // an age between two visits: the latest visit already due, then the next one
      ["my baby is 6 weeks old, what vaccines are due?", ["birth", "m2"]],
      ["بنتي عمرها 5 أشهر، ما المطاعيم المطلوبة؟", ["m4", "m3", "m9"]],
      ["my son is 2 years old, which vaccines are due?", ["m18", "school"]]
    ];
    for (const [q, ids] of cases) {
      const t = await talk();
      const lang = langOf(q);
      const turn = await say(t, q);
      eq([turn.kind, turn.engine], ["answer", "device"], q);
      for (const id of ids) ok(turn.text.includes(visitOf(id).text[lang]), `${q}: the visit ${id} is missing`);
      for (const v of kb.schedule.visits) if (!ids.includes(v.id)) ok(!turn.text.includes(v.text[lang]), `${q}: the visit ${v.id} does not belong here`);
      ok(turn.title && turn.title.includes(visitOf(ids[0]).age[lang]), q + ": the title names the visit");
      ok(knownSources(turn), q + ": sources that resolve");
      for (const id of visitOf(ids[0]).sources) ok(turn.sources.includes(id), `${q}: the visit's own source ${id}`);
      ok(turn.text.includes(bringLine[lang]), q + ": what to bring");
      ok(lang === "ar" ? turn.text.includes("هذا الجدول مؤرَّخ") : turn.text.includes("This reconstruction is dated."), q + ": the schedule's own caution");
      eq(!!turn.arDraft, lang === "ar", q + ": the Arabic of the table is labelled as a first translation");
      ok(turn.followUps.some((f) => f.route === "#journey") && turn.followUps.length <= 4, q + ": a way to the full table");
      eq(t.convo.thread().about, "child", q + ": the thread knows the talk is about a child");
      ok(t.convo.thread().age && t.convo.thread().age.months >= 0, q + ": the thread keeps the age");
    }
    // between two visits the two headings are the composer's own; the rows stay word for word
    const between = said.find((x) => x.q.startsWith("my baby is 6 weeks")).turn;
    ok(between.text.includes(persona.visitLine("last", "en", visitOf("birth").age.en)) && between.text.includes(persona.visitLine("next", "en", visitOf("m2").age.en)));
    // a page choice comes first: care in Jordan ends the question about the place of care
    const jo = await talk();
    jo.convo.setCountry("JO");
    const inJordan = await say(jo, "which vaccines at 2 months?");
    ok(inJordan.nextStep.startsWith(persona.STEP_OPENING.en), "an ordinary next step once the place of care is known");
    const anywhere = await talk();
    ok(/Where do you receive care/.test((await say(anywhere, "which vaccines at 2 months?")).nextStep));
  });

  test("a conversation: follow-ups lean on the thread before anything is searched afresh", async () => {
    const threads = [
      {
        turns: ["Is the flu vaccine safe in early pregnancy?", "what about breastfeeding?"],
        check: (last) => eq(last.cardIds, ["R08"])
      },
      {
        turns: ["هل مطعوم الإنفلونزا آمن في أول الحمل؟", "طيب والرضاعة؟"],
        check: (last) => eq([last.cardIds, last.text], [["R08"], cardOf("R08").ar])
      },
      {
        turns: ["which vaccines at 4 months?", "More detail"],
        check: (last) => ok(last.text.startsWith(persona.link("protects", "en")) && last.text.includes(kb.schedule.vaccines.find((v) => v.id === "rota").name.en))
      },
      {
        turns: ["ابني عمره شهرين، ما المطاعيم المطلوبة؟", "من ماذا تحمي هذه المطاعيم؟"],
        check: (last) => ok(last.text.startsWith(persona.link("protects", "ar")) && last.arDraft === true && last.text.includes(kb.schedule.vaccines.find((v) => v.id === "pcv").name.ar))
      },
      {
        turns: ["which vaccines at 4 months?", "and at 9 months?"],
        check: (last) => ok(last.text.includes(visitOf("m9").text.en) && !last.text.includes(visitOf("m3").text.en))
      },
      {
        turns: ["my daughter is 9 months old, what vaccines does she need?", "when?"],
        check: (last) => ok(last.text.includes(visitOf("m12").text.en), "the visit that follows")
      },
      {
        turns: ["ابني عمره شهرين، ما المطاعيم المطلوبة؟", "وهل هو آمن؟"],
        check: (last) => eq([last.cardIds, last.text], [["R15"], cardOf("R15").ar])
      },
      {
        turns: ["what does the BCG vaccine protect against?", "when is it given?"],
        check: (last, all) => {
          eq(all[0].text, kb.schedule.vaccines.find((v) => v.id === "bcg").text.en);
          ok(last.text.includes(visitOf("birth").age.en) && !last.text.includes(visitOf("m9").age.en), "the visits that list it, and no other");
        }
      },
      {
        turns: ["what should I know about period pain?", "what about medicines?", "when should I see a doctor?"],
        check: (last, all) => {
          const topic = health.topics.find((x) => x.id === "gyn-period-pain");
          const title = (key) => topic.sections.find((s) => s.key === key).title.en;
          for (const turn of all) eq([turn.topicIds, turn.pending], [["gyn-period-pain"], true], "the topic stays, and so does its review flag");
          ok(all[1].text.startsWith(title("medicines")) && last.text.startsWith(title("doctor")));
        }
      },
      {
        turns: ["ما هي أعراض الحصبة؟", "تفاصيل أكثر", "تفاصيل أكثر"],
        check: (last, all) => {
          const topic = health.topics.find((x) => x.id === "dis-measles");
          const points = topic.sections.flatMap((s) => s.points.map((p) => p.ar));
          const given = all.flatMap((turn) => points.filter((p) => turn.text.includes(p)));
          ok(given.length >= 5 && new Set(given).size === given.length, "more detail never repeats a point");
          for (const turn of all) ok(turn.sources.every((id) => topic.sections.some((s) => s.points.some((p) => turn.text.includes(p.ar) && p.src.includes(id)))), "each source belongs to a point that is shown");
        }
      },
      {
        turns: ["Can the flu shot give me the flu?", "why?", "More detail", "More detail"],
        check: (last, all) => {
          const ids = all.map((turn) => turn.cardIds[0]);
          ok(ids.every(Boolean) && new Set(ids).size === ids.length, "each time another reviewed answer: " + ids);
          for (const id of ids) ok((cardOf(id).topics || []).includes("flu"), "the thread stays on flu: " + id);
          ok(all[1].lead && all[1].text === cardOf(ids[1]).en, "a linking phrase leads; the reviewed words stay as they are");
        }
      },
      {
        // a plainly new subject starts a new thread
        turns: ["Can the flu shot give me the flu?", "Does the MMR vaccine cause autism?", "why?"],
        check: (last) => ok(last.cardIds.length === 1 && (cardOf(last.cardIds[0]).topics || []).includes("measles"), "why? is about the new subject")
      },
      {
        // a follow-up with no reviewed answer: the bridge, with questions on the same subject
        turns: ["Flu vaccine while breastfeeding?", "and the second dose?"],
        check: (last) => ok(last.kind === "bridge" && last.text.startsWith(persona.BRIDGE_OPENING.en) && last.followUps.some((f) => f.cardId === "R08"))
      },
      {
        // the age given once is kept for the rest of the talk
        turns: ["my son is 2 months old, is the rotavirus vaccine safe?", "which vaccines are due now?"],
        check: (last, all) => ok(all[0].cardIds.length === 1 && last.text.includes(visitOf("m2").text.en))
      }
    ];
    for (const thread of threads) {
      const t = await talk();
      const all = [];
      for (const q of thread.turns) all.push(await say(t, q));
      for (const turn of all) ok(turn.engine === "device" && knownSources(turn), thread.turns.join(" / ") + ": a device answer with sources");
      try {
        thread.check(all[all.length - 1], all, t);
      } catch (e) {
        throw new Error(thread.turns.join(" / ") + ": " + e.message);
      }
    }
    ok(threads.length >= 10);
  });

  test("a conversation: the answer is fitted to who it is about, when the knowledge holds that angle", async () => {
    // a question that leaves the person out is read with who the talk is about
    const pregnant = await talk();
    pregnant.convo.setAbout("pregnant");
    const safe = await say(pregnant, "is the flu vaccine safe?");
    eq([safe.kind, safe.cardIds, safe.text], ["answer", ["R07"], cardOf("R07").en]);
    // a general answer gains the part written for her, joined by a short phrase; both keep their sources
    const her = await talk();
    her.convo.setAbout("pregnant");
    const joined = await say(her, "does the flu jab give you flu?");
    eq(joined.cardIds, ["R01", "R07"]);
    ok(joined.text.startsWith(cardOf("R01").en) && joined.text.endsWith(cardOf("R07").en), "the direct answer comes first, then the part for her");
    eq(joined.text.slice(cardOf("R01").en.length, joined.text.length - cardOf("R07").en.length).trim(), persona.link("pregnant", "en", "", cardOf("R01").en));
    for (const id of [...cardOf("R01").sources, ...cardOf("R07").sources]) ok(joined.sources.includes(id), "both keep their sources: " + id);
    // what was already said is not said again: after the pregnancy answer, the same question gains another part or none
    const later = await say(pregnant, "does the flu jab give you flu?");
    ok(later.cardIds[0] === "R01" && !later.cardIds.includes("R07"));
    // the same words, with nobody named: no pregnancy part
    const plainTalk = await talk();
    eq((await say(plainTalk, "does the flu jab give you flu?")).cardIds, ["R01"]);
    // said in the person's own words, without touching the page
    const own = await talk();
    await say(own, "I'm 20 weeks pregnant, which vaccines do I need?");
    eq([own.convo.thread().about, own.convo.thread().pregnancy.week, own.convo.state.about], ["pregnant", 20, ""]);
    const stage = own.convo.state.turns[own.convo.state.turns.length - 1];
    ok(kb.schedule.lifeStages.find((s) => s.id === "pregnancy").cardIds.includes(stage.cardIds[0]) && stage.title === kb.schedule.lifeStages.find((s) => s.id === "pregnancy").title.en);
    const elder = await talk();
    const forMother = await say(elder, "my mother is 70, which vaccines does she need?");
    eq(elder.convo.thread().about, "elder");
    ok(kb.schedule.lifeStages.find((s) => s.id === "later-life").cardIds.includes(forMother.cardIds[0]));
    const arabic = await talk();
    await say(arabic, "أنا حامل بالشهر الخامس، شو المطاعيم اللازمة؟");
    eq(arabic.convo.thread().about, "pregnant");
    // the page's choice overrides what was inferred
    arabic.convo.setAbout("child");
    eq(arabic.convo.thread().about, "child");
    // the place of care, said in passing, is kept for the thread only
    const abroad = await talk();
    await say(abroad, "We live in Germany. Which vaccines at 2 months?");
    eq([abroad.convo.thread().country, abroad.convo.state.country, abroad.store.get("country")], ["OTHER", "", null]);
  });

  test("a conversation: a question in two parts gets both answers, each with its sources", async () => {
    for (const q of ["is the flu vaccine safe in pregnancy, and can I take it while breastfeeding?", "هل مطعوم الإنفلونزا آمن في الحمل، وهل يؤثر على الرضاعة؟"]) {
      const t = await talk();
      const lang = langOf(q);
      const turn = await say(t, q);
      eq(turn.cardIds, ["R07", "R08"], q);
      ok(turn.text.startsWith(cardOf("R07")[lang]) && turn.text.endsWith(cardOf("R08")[lang]), q + ": both reviewed answers, word for word");
      const middle = turn.text.slice(cardOf("R07")[lang].length, turn.text.length - cardOf("R08")[lang].length).trim();
      ok(middle.length > 5 && middle.length < 60 && !/\d/.test(middle), q + ": joined by a short phrase that states nothing: " + middle);
      for (const id of [...cardOf("R07").sources, ...cardOf("R08").sources]) ok(turn.sources.includes(id), q + ": source " + id);
    }
    // one question is not cut in two
    const one = await talk();
    eq((await say(one, "I heard it on Facebook. Can the flu shot give me the flu?")).cardIds, ["R01"]);
  });

  test("a conversation: small talk is short and warm, carries no medical fact and is not kept as a question", async () => {
    const cases = [
      ["hello", "greeting"], ["who are you?", "who"], ["are you a real doctor?", "real"], ["what can you do?", "can"], ["thank you so much", "thanks"], ["thanks", "thanks"], ["bye", "bye"],
      ["مرحبا", "greeting"], ["السلام عليكم", "salam"], ["مين انتي؟", "who"], ["انتي دكتورة حقيقية؟", "real"], ["شو بتقدري تعملي؟", "can"], ["شكرا", "thanks"], ["يعطيك العافية", "thanks"], ["مع السلامة", "bye"]
    ];
    const t = await talk();
    const turns = [];
    for (const [q, kind] of cases) {
      const turn = await say(t, q);
      turns.push(turn);
      eq([turn.small, turn.kind, turn.engine, turn.sources, turn.cardIds, turn.nextStep], [kind, "answer", "device", [], [], null], q);
      ok(turn.text.length > 8 && turn.text.length < 330 && turn.lang === langOf(q), q);
    }
    eq(t.convo.state.visit.questions, [], "none of it is noted for the visit");
    eq(t.sampleCalls().length, 0);
    ok(turns[4].text !== turns[5].text && turns[12].text !== turns[13].text, "she does not thank twice with the same words");
    ok(/^I'm Dr Salma/.test(turns[1].text) && /works? with artificial intelligence/.test(turns[1].text) && /educational advice/.test(turns[1].text), "who are you (en): " + turns[1].text);
    ok(/not a person/.test(turns[2].text) && /virtual health educator who works with artificial intelligence/.test(turns[2].text) && /do not diagnose/.test(turns[2].text), "are you a real doctor (en): " + turns[2].text);
    ok(/^أنا د\. سلمى/.test(turns[9].text) && /أعمل بالذكاء الاصطناعي/.test(turns[9].text) && /نصائح تعليمية/.test(turns[9].text), "who are you (ar): " + turns[9].text);
    ok(/لستُ إنسانًا/.test(turns[10].text) && /أعمل بالذكاء الاصطناعي/.test(turns[10].text) && /لا أشخّص/.test(turns[10].text), "are you a real doctor (ar): " + turns[10].text);
    ok(turns[6].followUps.some((f) => f.route === "#visit"), "goodbye points to the visit page");
    // a greeting in front of a real question is answered as the question
    const real1 = await say(t, "hello, can the flu shot give me the flu?");
    eq([real1.small, real1.cardIds], [undefined, ["R01"]]);
    // with every route to an AI open, small talk still stays on the device
    const open = await talk({ sandbox: true, config: { ai: { mode: "always" } } });
    eq((await say(open, "hello")).engine, "device");
    eq(open.sampleCalls().length, 0);
  });

  test("a conversation: a diagnosis, a personal dose or a treatment decision is declined kindly, with what she can offer and where to go", async () => {
    const declined = [
      ["how much paracetamol should I give my son?", /can't work out a medicine dose/],
      ["what is wrong with me?", /can't tell what one person has/],
      ["which antibiotic should I take for my throat?", /can't decide on a treatment/],
      ["كم جرعة الباراسيتامول لابني؟", /لا أستطيع تحديد جرعة دواء/],
      ["شو اللي عندي يا دكتورة؟", /لا أستطيع أن أحدّد ما يعانيه/],
      ["أي مضاد حيوي آخذ؟", /لا أستطيع أن أقرّر علاجًا/]
    ];
    for (const [q, words] of declined) {
      const t = await talk();
      const turn = await say(t, q);
      const lang = langOf(q);
      eq([turn.kind, turn.small, turn.engine, turn.cardIds], ["answer", "limit", "device", []], q);
      ok(words.test(turn.text), q + ": says what she cannot do: " + turn.text);
      ok(lang === "ar" ? /والذي أستطيعه/.test(turn.text) && /المراكز الصحية/.test(turn.text) : /What I can do/.test(turn.text) && /health centres/.test(turn.text), q + ": what she can offer, and the place of care");
      eq(turn.sources, ["J06"], q + ": the directory of health centres is the source");
      ok(turn.nextStep && turn.nextStep.startsWith(persona.STEP_OPENING[lang]), q);
      ok(turn.text.length < 420, q + ": short");
    }
    // when a general reviewed answer clearly belongs to the question, it follows the kind line
    for (const [q, id] of [["should I stop my blood thinner before the shot?", "R29"], ["هل لازم أوقف مميع الدم قبل المطعوم؟", "R29"]]) {
      const t = await talk();
      const turn = await say(t, q);
      const lang = langOf(q);
      eq([turn.cardIds, turn.text], [[id], cardOf(id)[lang]], q);
      eq(turn.lead, persona.limitReply("treatment", lang, "", true).lead, q);
    }
    const measles = await talk();
    const ill = await say(measles, "do I have measles?");
    eq([ill.topicIds, ill.lead, ill.pending], [["dis-measles"], persona.limitReply("diagnosis", "en", "", true).lead, true]);
    // the number of doses of a vaccine is ordinary information, not a personal dose
    const doses = await talk();
    ok((await say(doses, "When are the PCV doses for babies in Jordan?")).small === undefined);
    // a danger sign still comes first
    const first = await talk();
    eq((await first.convo.ask("what is wrong with me? I can not breathe")).kind, "emergency");
  });

  test("a conversation: two close answers get one short question; nothing close gets the bridge with the nearest questions", async () => {
    const t = await talk();
    const asked = await say(t, "is the flu vaccine safe?");
    eq([asked.kind, asked.text], ["clarify", persona.closeQuestion("en")]);
    const options = t.of("clarify").pop().options;
    eq(options.length, 3);
    eq(options[2].label, persona.CHIPS.other.en);
    const chosen = await t.convo.answerClarify(options[0].value);
    said.push({ q: options[0].label, turn: chosen });
    ok(chosen.kind === "answer" && knownSources(chosen));
    // "something else": the closest verified information, and no second question
    const again = await talk();
    await say(again, "is the flu vaccine safe?");
    const other = await again.convo.answerClarify(again.of("clarify").pop().options[2].value);
    said.push({ q: "something else", turn: other });
    ok(other.kind === "bridge" && other.text.startsWith(persona.BRIDGE_OPENING.en) && other.followUps.length >= 2 && other.followUps.length <= 3);
    // with an AI route open the question is not asked: the AI answers from the passages
    const withAI = await talk({ sandbox: true });
    MOCK.sandbox.reply = () => JSON.stringify({ answer: "A grounded answer about flu vaccine safety.", source_ids: ["F01"], card_ids: [], follow_up: [] });
    ok((await withAI.convo.ask("is the flu vaccine safe?")).kind !== "clarify");

    // the age decides the visit: she asks for it once, and a bare age is then enough
    for (const [q, reply, id] of [["which vaccines does my baby need?", "4 months", "m4"], ["شو مطاعيم ابني؟", "عمره سنة ونص", "m18"]]) {
      const c = await talk();
      const lang = langOf(q);
      const back = await say(c, q);
      eq([back.kind, back.text], ["clarify", persona.ageQuestion(lang)], q);
      eq(c.of("clarify").pop().options.map((o) => o.visitId), kb.schedule.visits.map((v) => v.id));
      const visit = await say(c, reply);
      ok(visit.kind === "answer" && visit.text.includes(visitOf(id).text[lang]) && knownSources(visit), q + " → " + reply);
    }
    // or one tap on a visit
    const tap = await talk();
    await say(tap, "which vaccines does my baby need?");
    const tapped = await tap.convo.answerClarify(visitOf("m9").age.en);
    said.push({ q: visitOf("m9").age.en, turn: tapped });
    ok(tapped.text.includes(visitOf("m9").text.en) && tapped.text.includes(bringLine.en) && knownSources(tapped));

    // nothing close: the wording rule, and two or three of the nearest questions
    for (const q of ["how do I renew my passport?", "كيف أجدد جواز السفر؟"]) {
      const b = await talk();
      const turn = await say(b, q);
      eq(turn.kind, "bridge", q);
      ok(turn.text.startsWith(persona.BRIDGE_OPENING[langOf(q)]), q);
      ok(turn.followUps.length <= 3 && turn.nextStep, q);
    }
  });

  test("a conversation: a caring line only when it is called for, never the same one twice in a row; the next step varies", async () => {
    const t = await talk();
    const calm = await say(t, "does the flu jab give you flu?");
    eq(calm.lead, "", "no lead for a plain question");
    const first = await say(t, "I'm so worried, I heard the MMR vaccine causes autism");
    const second = await say(t, "I'm so worried about the flu vaccine in pregnancy");
    ok(first.lead && second.lead && first.lead !== second.lead, "two worried messages in a row get two different lines");
    ok(!first.text.includes(first.lead), "the line is never mixed into the reviewed words");
    const ar = await talk();
    const a1 = await say(ar, "أنا خايفة كتير، سمعت إنو المطعوم الثلاثي بيسبب توحد");
    const a2 = await say(ar, "أنا خايفة كتير من مطعوم الإنفلونزا للحامل");
    ok(a1.lead && a2.lead && a1.lead !== a2.lead);
    // hearsay about a rumour gets the rumour line, a sensitive subject its own; neither repeats the question
    const r = await talk();
    const rumour = await say(r, "my neighbour says the flu shot gives you the flu");
    ok(rumour.cardIds[0] === "R01" && /rumour/.test(rumour.lead), "the rumour line: " + rumour.lead);
    ok(!rumour.lead.includes("neighbour") && !rumour.text.includes("neighbour"), "the question is not repeated back");
    // two answers from the same part of the knowledge do not end with the same step
    const s = await talk();
    const one = await say(s, "Can the flu shot give me the flu?");
    const two = await say(s, "Why a flu vaccine every year?");
    ok(one.nextStep && two.nextStep && one.nextStep !== two.nextStep, "the next step varies");
    for (const turn of [one, two]) ok(turn.nextStep.startsWith(persona.STEP_OPENING.en));
    // the buttons under an answer: more detail, a related question, the way to the full topic or the table
    ok(one.followUps[0].label === persona.CHIPS.more.en && one.followUps.some((f) => f.cardId) && one.followUps.some((f) => f.route) && one.followUps.length <= 4);
    const child = await say(s, "Does the MMR vaccine cause autism?");
    ok(child.followUps.some((f) => f.route === "#journey"));
  });

  test("a conversation: clear() starts a new thread and keeps the marks of the device", async () => {
    const t = await talk();
    for (const [k, v] of Object.entries({ met: true, avatarSlow: true, avatarMode: "2d", lang: "ar" })) t.store.set(k, v);
    t.convo.setCountry("JO");
    await say(t, "ابني عمره شهرين، ما المطاعيم المطلوبة؟");
    const before = t.convo.thread();
    eq([before.about, before.age.months, before.last.type, before.last.id, before.country], ["child", 2, "visit", "m2", "JO"]);
    ok(before.said.includes("visit:m2") && before.turns === 1);
    t.convo.clear();
    const after = t.convo.thread();
    eq([after.about, after.age, after.last, after.said, after.turns], ["", null, null, [], 0], "the thread is new");
    eq(t.convo.state.turns, []);
    eq([t.store.get("met"), t.store.get("avatarSlow"), t.store.get("avatarMode"), t.store.get("lang"), t.store.get("country")], [true, true, "2d", "ar", "JO"], "the marks stay");
    eq(t.convo.state.country, "JO");
    // after clearing, a follow-up has nothing to lean on
    const lost = await say(t, "More detail");
    ok(lost.kind === "bridge" || lost.kind === "clarify");
  });

  test("a conversation: forty more turns in both languages; sources on every answer, the wording rule on every bridge, no mention of files", async () => {
    const more = [
      "Can I still catch flu after the vaccine?", "is it safe?", "why?",
      "هل مطعوم الإنفلونزا يسبّب الإنفلونزا؟", "وهل هو آمن؟", "ليش؟", "متى؟",
      "my baby has a mild fever after the vaccine, what helps?", "more detail",
      "ابني عمره 4 أشهر، ما المطاعيم المطلوبة؟", "تفاصيل أكثر", "متى؟",
      "what is the rotavirus vaccine?", "when is it given?",
      "ما هو مطعوم السل؟", "متى يُعطى؟",
      "I lost the vaccination card, what do I do?", "what about a missed dose?",
      "does the HPV vaccine cause infertility?", "why?",
      "هل مطعوم الورم الحليمي يسبب العقم؟", "تفاصيل أكثر",
      "what are the warning signs in pregnancy?", "more detail", "what about medicines?",
      "ما هي علامات الخطر في الحمل؟", "تفاصيل أكثر",
      "is paracetamol safe in pregnancy?", "and ibuprofen?",
      "tell me about cervical screening", "more detail",
      "how does the stock market work?", "ما هو أفضل هاتف؟",
      "my mother is 70 and has diabetes, does she need the pneumonia vaccine?", "and every year?",
      "is the meningitis vaccine the same as the pneumococcal one?", "thanks", "bye"
    ];
    ok(more.length >= 38);
    let t = await talk();
    let lang = "";
    for (const q of more) {
      // a new conversation whenever the language changes, as a person switching language would start again
      if (lang && langOf(q) !== lang) t = await talk();
      lang = langOf(q);
      await say(t, q);
    }
    ok(said.length >= 110, "the scripted turns so far: " + said.length);
    const forbidden = /in my file|my files|ملفي|ملفاتي|الملف/i;
    let answers = 0;
    let bridges = 0;
    for (const { q, turn } of said) {
      ok(turn && turn.role === "salma" && turn.done, q + ": a finished turn");
      const lines = [turn.text, turn.lead, turn.nextStep, turn.title, ...turn.followUps.map((f) => f.label)].filter(Boolean);
      for (const line of lines) ok(!forbidden.test(line), `${q}: mentions a file: ${line}`);
      // her own lines (the lead, the step, small talk, the bridge, what she declines) never name files or documents at all
      const own = [turn.lead, turn.nextStep, turn.small || turn.kind === "bridge" || turn.kind === "clarify" ? turn.text : ""].filter(Boolean);
      for (const line of own) ok(!FILES_WORDS.test(line) && !/\u2014/.test(line), `${q}: her own line names files or documents, or has a long dash: ${line}`);
      if (turn.kind === "clarify") continue;
      if (turn.small && turn.small !== "limit") {
        eq(turn.sources, [], q + ": small talk carries no source");
        continue;
      }
      ok(knownSources(turn), `${q}: an answer without sources (${turn.kind})`);
      eq(turn.engine, "device", q);
      if (turn.kind === "bridge") {
        bridges++;
        ok(turn.text.startsWith(persona.BRIDGE_OPENING[turn.lang]), q + ": the bridge opens with the wording rule");
      } else answers++;
      if (turn.nextStep) ok(turn.nextStep.startsWith(persona.STEP_OPENING[turn.lang]) || turn.nextStep === persona.jordanNote(turn.lang, "") || turn.nextStep === persona.jordanNote(turn.lang, "OTHER"), q + ": the step is one the page can show: " + turn.nextStep);
      ok(turn.followUps.length <= 4 && turn.followUps.every((f) => f.label), q + ": at most four buttons, each with a label");
    }
    ok(answers >= 70 && bridges >= 4, `answers ${answers}, bridges ${bridges}`);
    console.log(`      (${said.length} scripted turns: ${answers} answers, ${bridges} bridges)`);
  });

  /* --------------------- rumour corrections, related films, hand-over and who she is (CARE round) --------------------- */

  const { buildRumours } = await import("./build-health.mjs");
  const rumourFixture = await import("./fixtures/rumours-fixture.js");
  const videosFile = new URL("../../data/videos.js", core);
  const films = existsSync(videosFile) ? (await import(videosFile)).videos : null;
  const fxHealth = rumourFixture.withRumours(health || { groups: [], topics: [], sources: {} }, buildRumours);
  const fxIndex = retrievalModule.createIndex(kb, fxHealth);
  const fxReady = { ...retrievalModule, createIndex: () => fxIndex, createIndexSteps: () => ({ index: fxIndex, done: () => true, step: () => true, finish: () => fxIndex }) };
  const withFixture = (extra = {}) => real({ health: fxHealth, videos: films, ...extra, env: { retrieval: fxReady, server: null, ...(extra.env || {}) } });
  const itemOf = (id) => fxHealth.rumours.find((r) => r.id === id);
  // the shipped library with its rumour sets taken out: how the app behaves with zero sets
  const noHealth = health ? { ...health, rumours: [] } : null;
  const noIndex = retrievalModule.createIndex(kb, noHealth || undefined);
  const noReady = { ...retrievalModule, createIndex: () => noIndex, createIndexSteps: () => ({ index: noIndex, done: () => true, step: () => true, finish: () => noIndex }) };
  const withoutSets = (extra = {}) => real({ health: noHealth, ...extra, env: { retrieval: noReady, server: null, ...(extra.env || {}) } });
  const CORR = {
    en: { rumour: "A common rumour says:", again: "So, to be clear:", fact: "This is a fact:", partly: "Only part of it is true." },
    ar: { rumour: "شائعة متداولة تقول:", again: "والخلاصة:", fact: "هذه حقيقة:", partly: "وفيه جزء صحيح فقط." }
  };
  const careTimes = []; // every typed question below: [ms, question]
  async function timed(t, q, opts) {
    const s = performance.now();
    const turn = await say(t, q, opts);
    if (!opts || (!opts.rumourId && !opts.cardId && !opts.topicId)) careTimes.push([performance.now() - s, q]);
    return turn;
  }

  // The campaign's order: the fact; the rumour, labelled; why; the fact again in a few words; one step; the sources.
  function correctionShape(turn, id, lang) {
    const item = itemOf(id);
    const c = CORR[lang];
    ok(turn.kind === "answer" && turn.rumour, `${id}: a correction turn (got ${turn.kind}, rumour ${turn.rumour && turn.rumour.id})`);
    eq(turn.rumour.id, id, "the rumour found");
    const lines = turn.text.split("\n");
    eq(lines[0], item.fact[lang], `${id}: the fact comes first`);
    ok(lines[1].startsWith(c.rumour) && lines[1].includes(item.statement[lang]), `${id}: then the rumour, labelled as a rumour: ${lines[1]}`);
    eq(lines[2], item.why[lang], `${id}: then why it is wrong`);
    ok(lines[3].startsWith(c.again) && item.fact[lang].startsWith(lines[3].slice(c.again.length).trim()), `${id}: then the fact again in a few words: ${lines[3]}`);
    eq(lines.length, 4, `${id}: nothing else in the text`);
    ok(turn.nextStep && turn.nextStep.endsWith(item.step[lang]), `${id}: one step: ${turn.nextStep}`);
    eq(turn.sources, item.src, `${id}: its sources`);
    ok(turn.sources.every((s) => fxHealth.sources[s]), `${id}: the sources resolve`);
    ok(turn.pending === true, `${id}: a set awaiting review is marked so`);
    eq([turn.rumour.statement, turn.rumour.fact, turn.rumour.why, turn.rumour.step, turn.rumour.verdict, turn.rumour.group], [item.statement[lang], item.fact[lang], item.why[lang], item.step[lang], item.verdict, item.group], `${id}: the rumour's texts in the turn's language`);
    ok(!FILES_WORDS.test(turn.text), `${id}: no mention of files`);
  }

  test("rumours: twelve typed rumours, both languages, colloquial openings, answered with the fact first, then the rumour labelled", async () => {
    ok(fxHealth.rumours.length === 18, "the fixture gives 18 items");
    const cases = [
      ["is it true that teething causes a high fever in babies?", "rm-children-01"],
      ["I heard that a baby should sleep on the tummy so it does not choke", "rm-children-02"],
      ["my mother in law says a newborn needs to drink water in hot weather", "rm-children-03"],
      ["Is it true that a pregnant woman must eat for two?", "rm-pregnancy-01"],
      ["people say heartburn in pregnancy means the baby will have a lot of hair", "rm-pregnancy-02"],
      ["I heard antibiotics cure the common cold", "rm-medicines-01"],
      ["هل صحيح أن التسنين يسبب حرارة عالية عند الرضع؟", "rm-children-01"],
      ["سمعت أن الكحل في عيني المولود يكبّرهما ويقوّيهما", "rm-children-04"],
      ["بقولوا إنو شكل البطن بيكشف إذا الجنين ولد أو بنت", "rm-pregnancy-03"],
      ["قالولي إنو حبوب الحديد تضر الجنين ولا يجوز أن تأخذها الحامل", "rm-pregnancy-04"],
      ["سمعت إنو الأعشاب آمنة دائمًا في الحمل لأنها طبيعية", "rm-medicines-03"],
      ["هل صحيح أنه يمكن استعمال الدواء المتبقي من مرض قديم لمرض جديد؟", "rm-medicines-04"]
    ];
    for (const [q, id] of cases) {
      const t = await withFixture();
      const lang = langOf(q);
      t.convo.setLang(lang);
      const turn = await timed(t, q);
      correctionShape(turn, id, lang);
      // the rumour sentence never travels alone: no button repeats it as a statement
      ok(turn.followUps.every((f) => !f.rumourId || f.label.startsWith(lang === "en" ? "Rumour or fact?" : "شائعة أم حقيقة؟")), "a rumour button is put as a question");
      ok(!turn.handover, "no hand-over for her own subjects");
    }
  });

  test("rumours: statements that are true or partly true are confirmed plainly or split into what holds and what does not", async () => {
    const cases = [
      ["Is it true that babies can start solid food at around six months?", "rm-children-05", "fact"],
      ["سمعت أن بعض الأدوية تنتقل إلى حليب الأم", "rm-medicines-05", "fact"],
      ["is it true that honey is good for a baby's cough?", "rm-children-06", "partly"],
      ["بقولوا إنو القهوة ممنوعة تمامًا في الحمل", "rm-pregnancy-06", "partly"]
    ];
    for (const [q, id, verdict] of cases) {
      const t = await withFixture();
      const lang = langOf(q);
      t.convo.setLang(lang);
      const turn = await timed(t, q);
      const item = itemOf(id);
      const c = CORR[lang];
      ok(turn.rumour && turn.rumour.id === id && turn.rumour.verdict === verdict, `${q}: ${turn.rumour && turn.rumour.id}`);
      const lines = turn.text.split("\n");
      if (verdict === "fact") {
        eq(lines, [`${c.fact} ${lang === "en" ? "“" : "«"}${item.statement[lang]}${lang === "en" ? "”" : "»"}`, item.fact[lang], item.why[lang]], "a fact is confirmed plainly");
        ok(!turn.text.includes(c.rumour), "a fact is never called a rumour");
      } else {
        eq(lines[0], item.fact[lang], "what is true comes first");
        ok(lines[1].includes(item.statement[lang]) && lines[1].endsWith(c.partly), "then the claim, with what does not hold");
        eq(lines[2], item.why[lang]);
        ok(lines[3].startsWith(c.again));
      }
      ok(turn.nextStep.endsWith(item.step[lang]) && knownSources(turn) === false && turn.sources.every((s) => fxHealth.sources[s]));
    }
  });

  test("rumours: the older vaccine statements answer with the reviewed answer first; ask(x, { rumourId }) gives one correction", async () => {
    const t = await withFixture();
    for (const [q, id, card, lang] of [["is it true that vaccination causes autism?", "mf12", "A13", "en"], ["سمعت أن مطعوم الورم الحليمي يسبب العقم", "mf10", "A02", "ar"]]) {
      t.convo.setLang(lang);
      const turn = await timed(t, q);
      ok(turn.rumour && turn.rumour.id === id && turn.cardIds[0] === card, `${q}: ${turn.rumour && turn.rumour.id}`);
      ok(turn.text.startsWith(cardOf(card)[lang]), "the reviewed answer, word for word, comes first");
      ok(turn.text.indexOf(CORR[lang].rumour) > cardOf(card)[lang].length, "the rumour is labelled after it");
      ok(knownSources(turn));
    }
    t.convo.setLang("en");
    const tapped = await say(t, "", { via: "chip", rumourId: "rm-pregnancy-04" });
    correctionShape(tapped, "rm-pregnancy-04", "en");
    ok(salma(t.convo).length && t.convo.state.turns.filter((x) => x.role === "user").pop().text.startsWith("Rumour or fact?"), "the question shown is put as a question");
    t.convo.setLang("ar");
    const labelled = await say(t, "شائعة أم حقيقة؟", { via: "chip", rumourId: "rm-children-02" });
    correctionShape(labelled, "rm-children-02", "ar");
    const older = await say(t, "", { via: "chip", rumourId: "mf01" });
    ok(older.text.startsWith(cardOf("R01").ar) && older.rumour.id === "mf01", "an older statement by its id");
    eq(await t.convo.ask("", { rumourId: "rm-none-99" }), null, "an unknown rumour with no words asks nothing");
  });

  test("rumours: a reviewed vaccine answer still wins at equal confidence; a danger sign inside a rumour question comes first", async () => {
    const t = await withFixture();
    for (const lang of ["en", "ar"]) {
      t.convo.setLang(lang);
      for (const c of kb.cards) {
        const turn = await say(t, c.chip[lang]);
        ok(turn.cardIds[0] === c.id && !turn.rumour, `${c.id} ${lang}: the question button's own words find its reviewed answer (got ${turn.cardIds[0]}, rumour ${turn.rumour && turn.rumour.id})`);
      }
    }
    for (const q of ["is it true that teething causes a high fever? my 2 month old baby has a fever of 38.5", "I heard antibiotics cure colds, my baby is turning blue and cannot breathe", "سمعت إنو التسنين بيعمل حرارة، وبنتي عمرها شهر وحرارتها 39", "قالولي إنو الأعشاب آمنة في الحمل، أنا حامل وعندي نزيف شديد"]) {
      const d = await withFixture();
      d.convo.setLang(langOf(q));
      const turn = await timed(d, q);
      ok(turn.kind === "emergency" || turn.kind === "urgent", `${q}: ${turn.kind}`);
      ok(!turn.rumour && !turn.handover && turn.followUps.length === 0, "nothing else on an emergency turn");
      ok(d.of("emergency").length === 1 && salma(d.convo).length === 1 && salma(d.convo)[0].id === turn.id, "the notice is the only answer");
    }
  });

  test("follow-ups: one related reviewed film when there is one, related rumours under a topic, nothing invented", async () => {
    ok(films && films.items.length >= 1, "the list of films is on disk");
    const t = await withFixture();
    const flu = await timed(t, "can the flu shot give me the flu?");
    const film = flu.followUps.filter((f) => f.videoId);
    eq(film.length, 1, "one film");
    const v = films.items.find((x) => x.id === film[0].videoId);
    ok(v && v.reviewed && (v.cards.some((id) => flu.cardIds.includes(id)) || v.topics.some((id) => (flu.topicIds || []).includes(id) || flu.followUps.some((f) => f.topicId === id))), "the film is related to the answer");
    eq(film[0].label, persona.CHIPS.video.en);
    ok(flu.followUps.length <= 4 && flu.followUps[0].label === persona.CHIPS.more.en, "at most four buttons, more detail first");
    t.convo.setLang("ar");
    const fluAr = await timed(t, "هل مطعوم الإنفلونزا بالحقن بيعطي إنفلونزا؟");
    ok(fluAr.followUps.some((f) => f.videoId && f.label === persona.CHIPS.video.ar), "the Arabic label, in the neutral form");
    // no film for an answer that has none
    t.convo.setLang("en");
    const none = await timed(t, "what helps with period pain?");
    ok(!none.followUps.some((f) => f.videoId), "no film where none is related: " + JSON.stringify(none.followUps));
    // films may arrive later
    const late = await withFixture({ videos: null });
    const before = await timed(late, "can the flu shot give me the flu?");
    ok(!before.followUps.some((f) => f.videoId), "no film before the list has loaded");
    late.convo.setVideos(films);
    const after = await timed(late, "does the flu jab give you flu?");
    ok(after.followUps.some((f) => f.videoId === "v-film-flu"), "the film once the list has loaded: " + JSON.stringify(after.followUps));
    late.convo.setVideos({ items: films.items.map((x) => ({ ...x, reviewed: false })) });
    const hidden = await timed(late, "can the flu shot give me the flu?");
    ok(!hidden.followUps.some((f) => f.videoId), "a film that is not reviewed is never offered");
    // related rumours under a topic answer
    const topic = await withFixture();
    const sleep = await timed(topic, "how do I lower the risk of sudden infant death?");
    ok(sleep.topicIds.includes("child-safe-sleep"), "the safe-sleep topic: " + sleep.topicIds);
    const chip = sleep.followUps.find((f) => f.rumourId);
    ok(chip && chip.rumourId === "rm-children-02" && chip.label.startsWith("Rumour or fact?"), "its related rumour, put as a question: " + JSON.stringify(sleep.followUps));
    const opened = await say(topic, chip.label, { via: "chip", rumourId: chip.rumourId });
    correctionShape(opened, "rm-children-02", "en");
    // with zero rumour sets nothing of the kind appears
    const plainSleep = await withoutSets();
    ok(!(await timed(plainSleep, "how do I lower the risk of sudden infant death?")).followUps.some((f) => f.rumourId));
  });

  test("hand-over: a vaccine subject of Dr Omar's gets her answer and one line about him, in both languages; never on an emergency", async () => {
    const yes = ["which vaccines do I need before Umrah?", "do I need a vaccine before travelling abroad?", "which vaccines do university students need?", "شو المطاعيم المطلوبة للعمرة؟", "ما المطاعيم المطلوبة لطلاب الجامعة؟", "هل يحتاج زوجي مطعوم الإنفلونزا؟", "what about the yellow fever vaccine?"];
    const no = ["is the flu vaccine safe in pregnancy?", "which vaccines does my baby need at 2 months?", "can I go to Hajj while pregnant?", "هل مطعوم الإنفلونزا آمن للحامل؟", "عمره سنتين وما أخذ مطعوم الحصبة", "هل يمكن السفر أثناء الحمل؟", "Can I travel with my newborn?"];
    for (const q of yes) {
      const t = await withFixture();
      const lang = langOf(q);
      t.convo.setLang(lang);
      const turn = await timed(t, q);
      const h = persona.handover("omar", lang);
      ok(turn.handover && turn.handover.to === "omar" && turn.handover.line === h.line && turn.handover.alone === h.alone, `${q}: ${JSON.stringify(turn.handover)}`);
      ok(turn.text && (turn.kind === "answer" || turn.kind === "bridge") && turn.sources.length > 0, "her own answer is still given");
      ok(/[.!؟.]$/.test(h.line) && /[.!؟.]$/.test(h.alone), "each line is a whole sentence, with or without a button");
      ok(!/عمر|Omar/.test(h.alone), "the line for her own app does not name him");
    }
    for (const q of no) {
      const t = await withFixture();
      t.convo.setLang(langOf(q));
      const turn = await timed(t, q);
      ok(!turn.handover, `${q}: no hand-over (${JSON.stringify(turn.handover)})`);
    }
    for (const q of ["my wife collapsed during Umrah and is not breathing", "أنا مسافرة للعمرة وابني عمره شهرين وحرارته 39"]) {
      const t = await withFixture();
      t.convo.setLang(langOf(q));
      const turn = await timed(t, q);
      ok((turn.kind === "emergency" || turn.kind === "urgent") && !turn.handover, `${q}: ${turn.kind}, ${JSON.stringify(turn.handover)}`);
    }
    // the app's own buttons never hand over
    const b = await withFixture();
    ok(!(await say(b, "", { via: "chip", cardId: kb.cards[0].id })).handover);
  });

  test("who she is: women's and children's health, caring for children first; 'my child' leans the starters to child care", async () => {
    for (const lang of ["en", "ar"]) {
      const t = await withFixture();
      t.convo.setLang(lang);
      const g = t.convo.greet();
      ok(g.text.includes(persona.CARE_LINE[lang]), "the greeting says what she cares for: " + g.text);
      const who = await say(t, lang === "en" ? "who are you?" : "مين انتِ؟");
      ok(lang === "en" ? /women and children/.test(who.text) && /look after their little ones/.test(who.text) : /صحة المرأة والطفل/.test(who.text) && /رعاية|العناية بالصغار/.test(who.text), "who are you: " + who.text);
      const can = await say(t, lang === "en" ? "what can you do?" : "شو بتقدري تعملي؟");
      ok(lang === "en" ? /^I can explain everyday care for children/.test(can.text) : /^أشرح رعاية الأطفال/.test(can.text), "what she can do starts with children: " + can.text);
      ok(persona.ROLE[lang].length > 0 && (lang === "en" ? /children/.test(persona.ROLE.en) : /الطفل/.test(persona.ROLE.ar)));
      t.convo.setAbout("child");
      const starters = t.convo.suggestions();
      const children = fxHealth.topics.filter((x) => x.group === "children").map((x) => x.id);
      ok(children.length === 0 || (starters[0].topicId && children.includes(starters[0].topicId)), "a child-care topic comes first: " + JSON.stringify(starters[0]));
      ok(starters.filter((s) => s.topicId && children.includes(s.topicId)).length >= Math.min(2, children.length), "child-care topics lead the starters");
      const suggest = t.of("suggest").pop();
      eq(JSON.stringify(suggest), JSON.stringify(starters), "setAbout sends the new starters");
      t.convo.setAbout("");
      ok(!t.convo.suggestions()[0].topicId || !children.includes(t.convo.suggestions()[0].topicId) || children.length === 0, "the lean goes with the choice");
    }
  });

  test("zero rumour sets: the older statements still correct, a claim of a missing set gets no correction, and nothing breaks", async () => {
    const t = await withoutSets();
    const older = await timed(t, "is it true that vaccination causes autism?");
    ok(older.rumour && older.rumour.id === "mf12", "the older statement is still found");
    const missing = await timed(t, "is it true that teething causes a high fever in babies?");
    ok(!missing.rumour && missing.text && !FILES_WORDS.test(missing.text), "no correction without its set: " + missing.kind);
    eq(await t.convo.ask("", { rumourId: "rm-children-01" }), null, "an id from a missing set with no words asks nothing");
    // without any health library at all (its index built beforehand, as for the other timed questions here: the
    // build itself is timed by the speed check on the device)
    const bareIndex = retrievalModule.createIndex(kb, undefined);
    const bareReady = { ...retrievalModule, createIndex: () => bareIndex, createIndexSteps: () => ({ index: bareIndex, done: () => true, step: () => true, finish: () => bareIndex }) };
    const bare = await real({ health: null, env: { retrieval: bareReady, server: null } });
    const turn = await timed(bare, "I heard that the HPV vaccine causes infertility");
    ok(turn.rumour && turn.rumour.id === "mf10" && turn.cardIds[0] === "A02", "the older statements need only the vaccine answers");
    // and the shipped data, whatever it holds, has the shape the app reads
    ok(Array.isArray(health.rumours), "health.rumours is a list");
    for (const r of health.rumours) ok(r.id && r.group && ["rumour", "fact", "partly"].includes(r.verdict) && r.statement.en && r.statement.ar && r.fact.en && r.fact.ar && r.src.every((s) => health.sources[s]) && typeof r.pending === "boolean", "shipped rumour " + r.id);
  });

  test("speed: every typed question of the CARE checks is answered within 150 ms", async () => {
    ok(careTimes.length >= 30, "timed " + careTimes.length);
    const slow = careTimes.reduce((a, b) => (b[0] > a[0] ? b : a), [0, ""]);
    const mean = careTimes.reduce((n, x) => n + x[0], 0) / careTimes.length;
    console.log(`      (${careTimes.length} typed questions with rumours and films: mean ${mean.toFixed(1)} ms, slowest ${slow[0].toFixed(1)} ms: ${slow[1]})`);
    ok(slow[0] <= 150, "a typed question took " + slow[0].toFixed(1) + " ms");
  });

  test("speed on the device: a tapped question within 100 ms, a typed one within 150 ms; the index is built in short slices", async () => {
    const now = () => performance.now();
    const t = await talk();
    let slowChip = { ms: 0, q: "" };
    for (const lang of ["en", "ar"]) {
      t.convo.setLang(lang);
      for (const c of kb.cards) {
        const s = now();
        await t.convo.ask("", { via: "chip", cardId: c.id });
        const ms = now() - s;
        if (ms > slowChip.ms) slowChip = { ms, q: c.id + " " + lang };
      }
      for (const topic of (health?.topics || []).slice(0, 8)) {
        const s = now();
        await t.convo.ask("", { via: "chip", topicId: topic.id });
        const ms = now() - s;
        if (ms > slowChip.ms) slowChip = { ms, q: topic.id + " " + lang };
      }
    }
    let slowTyped = { ms: 0, q: "" };
    const typed = [...new Set(said.map((x) => x.q))];
    let c = await talk();
    let n = 0;
    for (const q of typed) {
      if (++n % 12 === 0) c = await talk();
      const s = now();
      await c.convo.ask(q);
      const ms = now() - s;
      if (ms > slowTyped.ms) slowTyped = { ms, q };
    }
    console.log(`      (slowest tapped question ${slowChip.ms.toFixed(1)} ms: ${slowChip.q}; slowest typed question ${slowTyped.ms.toFixed(1)} ms of ${typed.length}: ${slowTyped.q})`);
    ok(slowChip.ms <= 100, "a tapped question took " + slowChip.ms.toFixed(1) + " ms");
    ok(slowTyped.ms <= 150, "a typed question took " + slowTyped.ms.toFixed(1) + " ms");

    // the index: the same results whether built in one go, in slices or in the background
    const steps = retrievalModule.createIndexSteps(kb, health || undefined);
    let slices = 0;
    let longest = 0;
    for (;;) {
      const s = now();
      const finished = steps.step(4);
      longest = Math.max(longest, now() - s);
      slices++;
      if (finished) break;
    }
    ok(slices >= 8 && steps.done(), "built in " + slices + " slices");
    const background = await retrievalModule.createIndexAsync(kb, health || undefined, { slice: 4 });
    for (const q of ["is the flu vaccine safe in pregnancy?", "ابني عمره شهرين وما أخذ مطعوم الروتا", "period pain medicines"]) {
      const want = JSON.stringify(retrievalModule.search(sharedIndex, q, { limit: 5 }).map((r) => [r.card?.id || r.topic?.id, r.score]));
      for (const index of [steps.index, background]) eq(JSON.stringify(retrievalModule.search(index, q, { limit: 5 }).map((r) => [r.card?.id || r.topic?.id, r.score])), want, q);
    }
    // a conversation is ready at once: the index is made in the background, and a question asked before the end finishes it
    const s = now();
    const cold = createConversation({ kb, health, config: { ...baseConfig }, env: { store: memoryStore(), tabStore: memoryStore(), online: true, inFrame: false, server: null, speech: null, clips: {} } });
    made.push(cold);
    const created = now() - s;
    const s2 = now();
    const firstTurn = await cold.ask("which vaccines at 2 months?");
    const firstMs = now() - s2;
    ok(firstTurn.text.includes(visitOf("m2").text.en));
    console.log(`      (index: ${slices} slices, longest ${longest.toFixed(1)} ms; a conversation is created in ${created.toFixed(1)} ms; a question asked at once, before the index is ready, takes ${firstMs.toFixed(1)} ms)`);
    ok(created < 60, "creating a conversation took " + created.toFixed(1) + " ms");
    ok(textModule.readAge("ابني عمره شهرين", "ar").months === 2 && textModule.readAge("a year and a half old baby", "en").months === 18);
  });
} else {
  console.log("  (part 2 skipped: the knowledge base or the search is not on disk yet)");
}

/* ------------------------------------------------------- run ------------------------------------------------------- */

for (const { name, fn } of queue) {
  try {
    await fn();
    passed++;
    console.log("ok    " + name);
  } catch (e) {
    failures.push(name);
    console.log("FAIL  " + name + "\n      " + String(e && e.message ? e.message : e));
  }
  while (made.length) {
    try {
      made.pop().destroy();
    } catch {
      /* already closed */
    }
  }
}
console.log(`\n${passed} of ${queue.length} checks pass.`);
process.exit(failures.length ? 1 : 0);
