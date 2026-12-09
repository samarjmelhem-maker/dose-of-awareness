// Checks the server from the outside, the way a browser would meet it.
// Run with: npm run test:api
//
// What it does: starts the app several times on free ports, each time with its own temporary data folder, and walks
//   every route, the refusals included. The AI service and the speech service are played by a small local stand-in
//   started here on a free port, in both request styles, so nothing is paid for and nothing leaves the machine.
// What it proves: danger signs never reach the AI; a question button returns the reviewed text word for word; an
//   unknown question is generated once, checked, and then served from the store; a reply that strays becomes the
//   "to the best of my verified information" answer; the limits hold; the logbook needs the supervisor's cookie;
//   spreadsheet exports cannot run formulas; video links need a contributor's code and PIN, an https address on an
//   allowed site and the supervisor's approval; shares are counted by kind and channel only; and no network address
//   is stored anywhere.

import http from "node:http";
import { spawn } from "node:child_process";
import { mkdtemp, rm, readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createApp, loadShared, csvCell } = await import(pathToFileURL(path.join(root, "server", "server.js")).href);

const VISITOR = "203.0.113.77"; // a documentation address, sent as the visitor's address on every request
let passed = 0;
const failures = [];
function check(name, ok, detail = "") {
  if (ok) passed++;
  else {
    failures.push(name + (detail ? " :: " + detail : ""));
    console.log("  FAIL  " + name + (detail ? "  (" + detail + ")" : ""));
  }
}
const section = (title) => console.log("\n" + title);

/* ------------------------------------- the stand-in for the AI and speech services ------------------------------------- */

const fake = { aiCalls: 0, byModel: {}, voiceCalls: 0, mode: "good", last: null, lastVoice: null, server: null, url: "" };
const AUDIO = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(2400, 7)]);

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

// Builds a reply from the request itself, so that the ids it cites are ones the server really supplied.
function scriptedReply(userText) {
  const arabic = /language Arabic/.test(userText);
  const sources = [];
  const list = userText.split("SOURCES YOU MAY CITE")[1] || "";
  for (const m of list.matchAll(/^([A-Z]{1,2}\d{1,3}|H-[A-Z0-9-]+) = /gm)) sources.push(m[1]);
  const cards = [...userText.matchAll(/\[reviewed answer ([A-Z]\d{2})\]/g)].map((m) => m[1]);
  const good = {
    focus: "the person; a general question; the closest reviewed facts",
    reply: arabic
      ? "سؤال بمحلّه. المعلومة العامة موجودة عند المركز الصحي، وهو الجهة التي تؤكّد ما يناسب الحالة. وخطوتك اليوم: السؤال في أقرب مركز صحي."
      : "That is a fair question. Your health centre holds the general guidance and can confirm what fits your situation. A good step today is to ask at the nearest health centre.",
    source_ids: [...sources.slice(0, 2), "ZZ99"],
    card_ids: [...cards.slice(0, 1), "Q77"],
    topic_ids: ["no-such-topic"],
    follow_up: arabic ? ["وين أقرب مركز صحي؟"] : ["Where is the nearest health centre?"]
  };
  switch (fake.mode) {
    case "stray":
      return JSON.stringify({ ...good, reply: "According to my documents, the answer is not in my file." });
    case "garbage":
      return "I am sorry, here is some text that is not the requested format at all.";
    case "number":
      return JSON.stringify({ ...good, reply: arabic ? "يُعطى المطعوم بعد 37 يومًا بالضبط من الزيارة." : "The vaccine is given exactly 37 days after the visit." });
    case "language":
      return JSON.stringify({ ...good, reply: arabic ? "This reply is written in the wrong language for the person." : "هذا الرد مكتوب بلغة غير لغة السائل وهذا خطأ." });
    case "fenced":
      return "```json\n" + JSON.stringify(good) + "\n```";
    default:
      return JSON.stringify(good);
  }
}

async function startFake() {
  fake.server = http.createServer(async (req, res) => {
    const body = await readBody(req);
    const send = (status, data, type = "application/json") => {
      res.writeHead(status, { "Content-Type": type });
      res.end(type === "application/json" ? JSON.stringify(data) : data);
    };
    let json = null;
    try {
      json = JSON.parse(body);
    } catch {
      json = null;
    }
    if (req.url === "/chat" || req.url === "/messages") {
      fake.aiCalls++;
      fake.last = { url: req.url, headers: req.headers, body: json };
      if (json && json.model) fake.byModel[json.model] = (fake.byModel[json.model] || 0) + 1;
      if (fake.mode === "error") return send(500, { error: "down" });
      if (fake.mode === "slow") await new Promise((r) => setTimeout(r, 3000));
      if (req.url === "/chat") {
        if (req.headers.authorization !== "Bearer test-key-chat") return send(401, { error: "key" });
        const user = json.messages.find((m) => m.role === "user").content;
        return send(200, { choices: [{ message: { role: "assistant", content: scriptedReply(user) } }] });
      }
      if (req.headers["x-test-key"] !== "test-key-messages" || req.headers["x-extra"] !== "yes") return send(401, { error: "key" });
      return send(200, { content: [{ type: "text", text: scriptedReply(json.messages[0].content) }] });
    }
    if (req.url.startsWith("/speak/")) {
      fake.voiceCalls++;
      fake.lastVoice = { url: req.url, headers: req.headers, body: json };
      if (req.headers["x-voice-key"] !== "test-voice-key") return send(401, { error: "key" });
      return send(200, AUDIO, "audio/mpeg");
    }
    send(404, { error: "unknown" });
  });
  await new Promise((r) => fake.server.listen(0, "127.0.0.1", r));
  fake.url = "http://127.0.0.1:" + fake.server.address().port;
}

/* --------------------------------------------------- starting the app --------------------------------------------------- */

// The safety check, the search, the wording and the data: the very files the app loads.
const realSafety = true;
const shipped = await loadShared(root);
// The settings file ships with the paid AI switched off. These checks exercise the server with the owner's switch on
// ("smart"); section 7 checks the shipped setting itself.
const shared = { ...shipped, config: { ...shipped.config, ai: { ...(shipped.config.ai || {}), mode: "smart" } } };
const { kb, health, modules } = shared;
const hasTopics = (health.topics || []).length > 0;

const running = [];
async function startApp(env, use = shared) {
  const dir = await mkdtemp(path.join(tmpdir(), "salma-api-"));
  const built = await createApp({ env: { DATA_DIR: dir, TRUST_PROXY: "1", ...env }, appRoot: root, shared: use });
  const server = await new Promise((resolve) => {
    const s = built.app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const url = "http://127.0.0.1:" + server.address().port;
  const app = { ...built, server, url, dir };
  running.push(app);
  return app;
}
async function stopAll() {
  for (const a of running) {
    await new Promise((r) => a.server.close(r));
    a.close();
    await rm(a.dir, { recursive: true, force: true });
  }
  if (fake.server) await new Promise((r) => fake.server.close(r));
}

// One request. JSON bodies go as text/plain, the way the app sends them.
async function call(app, route, { method = "GET", body, headers = {}, type = "text/plain;charset=UTF-8", raw = false, redirect = "follow" } = {}) {
  const init = { method, headers: { "X-Forwarded-For": VISITOR, ...headers }, redirect };
  if (body !== undefined) {
    init.headers["Content-Type"] = type;
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  const res = await fetch(app.url + route, init);
  if (raw) return res;
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  return { status: res.status, headers: res.headers, data, text };
}
const ask = (app, payload, opts) => call(app, "/api/ask", { method: "POST", body: payload, ...opts });

// A question no reviewed answer settles, that is not a danger sign and needs no clarifying question.
function unknownQuestion(lang, skip = 0) {
  const index = modules.retrieval.createIndex(kb, health);
  const pool = {
    en: [
      "Is it fine to be vaccinated while fasting in Ramadan?",
      "Can I donate blood the same week as my vaccine?",
      "Will the vaccine affect my gym training plan?",
      "Does drinking coffee before the appointment matter?",
      "Is it okay to travel by plane right after the appointment?",
      "Can I dye my hair on the day of the vaccine?"
    ],
    ar: [
      "هل يجوز أخذ المطعوم وأنا صائم في رمضان؟",
      "هل أستطيع التبرع بالدم في نفس أسبوع المطعوم؟",
      "هل شرب القهوة قبل الموعد يؤثر؟",
      "هل السفر بالطائرة مباشرة بعد الموعد مناسب؟",
      "هل أقدر أصبغ شعري يوم المطعوم؟"
    ]
  }[lang];
  const fits = pool.filter((q) => {
    const a = modules.safety.assess(q, { lang });
    const b = modules.retrieval.best(index, q, { lang });
    return a.level === "routine" && !modules.retrieval.clarify(q, lang) && !(b && b.confident);
  });
  return fits[skip] || null;
}

/* ====================================================== the checks ====================================================== */

await startFake();
console.log("Dr Salma · API checks");

const voiceProfile = JSON.stringify({
  url: fake.url + "/speak/{voice}?l={lang}",
  method: "POST",
  headers: { "x-voice-key": "{key}" },
  body: { text: "{text}", settings: { language: "{lang}" } },
  voices: { ar: "voice-ar", en: "voice-en" },
  accept: "audio/mpeg"
});

const A = await startApp({
  ADMIN_PASSWORD: "a long supervisor sentence 42",
  AI_API_URL: fake.url + "/chat",
  AI_API_KEY: "test-key-chat",
  AI_MODEL: "test-model",
  AI_API_STYLE: "chat",
  VOICE_PROFILE: voiceProfile,
  VOICE_API_KEY: "test-voice-key",
  LOG_UNANSWERED: "on",
  RATE_ASK_PER_MIN: "5000",
  RATE_EVENT_PER_MIN: "5000",
  RATE_FEEDBACK_PER_MIN: "5000",
  RATE_SPEAK_PER_MIN: "5000",
  RATE_SUBMIT_PER_15_MIN: "5000"
});

section("1. Health, headers and pages");
{
  const h = await call(A, "/api/health");
  check("health answers", h.status === 200 && h.data?.ok === true);
  check("health names the edition", h.data?.edition === kb.meta.edition, String(h.data?.edition));
  check("health reports AI and voice on", h.data?.ai === true && h.data?.voice === true);
  check("health reports persistent storage with DATA_DIR", h.data?.storage === "persistent");
  const csp = h.headers.get("content-security-policy") || "";
  check("CSP: self-only sources", /default-src 'self'/.test(csp) && /script-src 'self'(;|$)/.test(csp) && /style-src 'self'/.test(csp) && /object-src 'none'/.test(csp), csp);
  check("CSP: media may be a blob", /media-src 'self' blob:/.test(csp));
  check("CSP: frame-ancestors defaults to the institution", /frame-ancestors 'self' https:\/\/\*\.ju\.edu\.jo/.test(csp));
  check("nosniff", h.headers.get("x-content-type-options") === "nosniff");
  check("referrer policy", Boolean(h.headers.get("referrer-policy")));
  check("HSTS", /max-age=\d+/.test(h.headers.get("strict-transport-security") || ""));
  check("microphone allowed on the app's own address only", /microphone=\(self\)/.test(h.headers.get("permissions-policy") || ""));
  check("no framework banner", !h.headers.get("x-powered-by"));

  const page = await call(A, "/");
  check("the app's page is served", page.status === 200 && /<html/i.test(page.text));
  check("pages carry the headers too", /default-src 'self'/.test(page.headers.get("content-security-policy") || ""));
  const cfg = await call(A, "/assets/js/config.js");
  check("the settings file is never served stale", cfg.status === 200 && cfg.headers.get("cache-control") === "no-cache" && /javascript/.test(cfg.headers.get("content-type") || ""));
  const font = await call(A, "/assets/fonts/alexandria-latin.woff2", { raw: true });
  check("fonts are served with their type", font.status === 200 && /font\/woff2/.test(font.headers.get("content-type") || ""));
  await font.arrayBuffer();
  const none = await call(A, "/api/nothing-here");
  check("unknown API route: 404 as JSON", none.status === 404 && none.data?.error === "not_found");
  const links = await call(A, "/.well-known/assetlinks.json");
  check("assetlinks stays away until fingerprints are set", links.status === 404);
  const bad = await call(A, "/api/ask", { method: "POST", body: "{not json" });
  check("a broken body is refused plainly", bad.status === 400);
}

section("2. Danger signs never reach the AI");
{
  const before = fake.aiCalls;
  const ar = await ask(A, { text: "مش قادر أتنفس ولساني عم ينتفخ", lang: "ar", country: "JO" });
  check("Arabic emergency phrase: emergency reply", ar.status === 200 && ar.data?.kind === "emergency" && ar.data.reply.length > 10, JSON.stringify(ar.data).slice(0, 200));
  check("Arabic emergency in Jordan carries 911", ar.data?.number === "911" && modules.text.westernDigits(ar.data.reply).includes("911"));
  check("emergency reply is reviewed text with sources", ar.data?.engine === "reviewed" && ar.data.source_ids.length > 0);
  const en = await ask(A, { text: "I can't breathe and my tongue is swelling", lang: "en", country: "" });
  check("English emergency phrase: emergency reply", en.data?.kind === "emergency", JSON.stringify(en.data).slice(0, 200));
  const other = await ask(A, { text: "I can't breathe and my tongue is swelling", lang: "en", country: "OTHER" });
  check("another country: local emergency number, not 911", other.data?.kind === "emergency" && !other.data.number && !other.data.reply.includes("911"));
  check("the AI was not called for any of them", fake.aiCalls === before, `calls ${fake.aiCalls - before}`);
  if (realSafety) {
    const negated = await ask(A, { text: "I had no trouble breathing after the vaccine last year", lang: "en" });
    check("a negated, past statement is not an emergency", negated.data?.kind !== "emergency", negated.data?.kind);
    const hypo = await ask(A, { text: "شو بصير إذا صار ضيق نفس بعد المطعوم؟", lang: "ar" });
    check("a what-if question is not an emergency", hypo.data?.kind !== "emergency", hypo.data?.kind);
  }
}

section("3. Question buttons return the reviewed text, word for word, for free");
{
  const before = fake.aiCalls;
  let verbatim = 0;
  let safetyOrClarify = 0;
  const wrong = [];
  for (const card of kb.cards) {
    for (const lang of ["ar", "en"]) {
      const chip = card.chip?.[lang];
      if (!chip) continue;
      const r = await ask(A, { text: chip, lang, country: "JO" });
      const d = r.data || {};
      if (d.engine === "reviewed" && d.kind === "answer" && d.reply === card[lang] && d.card_ids?.[0] === card.id) {
        verbatim++;
        if (JSON.stringify(d.source_ids) !== JSON.stringify(card.sources.filter((id) => kb.sources[id]))) wrong.push(card.id + "/" + lang + " sources");
      } else if (["emergency", "urgent", "clarify"].includes(d.kind)) safetyOrClarify++;
      else wrong.push(`${card.id}/${lang} -> ${d.kind}/${d.engine}/${(d.card_ids || []).join(",")}`);
    }
  }
  const total = kb.cards.filter((c) => c.chip?.ar).length + kb.cards.filter((c) => c.chip?.en).length;
  check(`every button question is answered from reviewed text (${verbatim} word for word, ${safetyOrClarify} by the safety check or a clarifying question, of ${total})`, wrong.length === 0 && total > 0, wrong.slice(0, 6).join(" | "));
  check("most buttons return their own reviewed answer", verbatim >= total * 0.85, `${verbatim}/${total}`);
  check("no button question called the AI", fake.aiCalls === before, `calls ${fake.aiCalls - before}`);

  const card = kb.cards[0];
  const byId = await ask(A, { text: "", lang: "ar", cardId: card.id });
  check("a button sent by its id returns the same reviewed text", byId.data?.reply === card.ar && byId.data.engine === "reviewed" && JSON.stringify(byId.data.source_ids) === JSON.stringify(card.sources));
  check("a reviewed answer carries follow-up buttons and a next step", Array.isArray(byId.data?.follow_up) && byId.data.follow_up.length > 0 && typeof byId.data.next_step === "string");
  // A worried wording that still matches its reviewed answer: the caring line comes first and stays apart.
  const index = modules.retrieval.createIndex(kb, health);
  const worry = kb.cards
    .map((c) => ({ c, text: "I am really worried, " + c.chip.en }))
    .find(({ c, text }) => {
      const b = modules.retrieval.best(index, text, { lang: "en" });
      return b && b.confident && b.card?.id === c.id && modules.safety.assess(text, { lang: "en" }).level === "routine" && !modules.retrieval.clarify(text, "en");
    });
  if (worry) {
    const worried = await ask(A, { text: worry.text, lang: "en" });
    check("a worried question gets a caring opening line, kept apart from the reviewed text", worried.data?.engine === "reviewed" && worried.data.reply === worry.c.en && worried.data.lead.length > 5 && !worried.data.reply.includes(worried.data.lead), JSON.stringify(worried.data).slice(0, 200));
  } else console.log("  note: no worried wording kept a confident match; the caring line was not checked here.");
  if (hasTopics) {
    const t = health.topics[0];
    const topic = await ask(A, { text: "", lang: "en", topicId: t.id });
    check("a health topic answer starts with its summary and is marked pending", topic.data?.reply.startsWith(t.summary.en) && topic.data.pending === true && topic.data.topic_ids[0] === t.id);
  }
  check("still no AI call", fake.aiCalls === before);
}

section("4. An unknown question: generated once, checked, then served from the store");
{
  const qEn = unknownQuestion("en");
  const qAr = unknownQuestion("ar");
  check("test questions exist that no reviewed answer settles", Boolean(qEn && qAr));
  fake.mode = "good";
  let before = fake.aiCalls;
  const first = await ask(A, { text: qEn, lang: "en", country: "JO", about: "self" });
  check("the AI is called once", fake.aiCalls === before + 1, `calls ${fake.aiCalls - before}`);
  check("the answer is marked generated", first.data?.engine === "generated" && first.data.reply.startsWith("That is a fair question."), JSON.stringify(first.data).slice(0, 200));
  check("the invented source id is dropped", !first.data?.source_ids.includes("ZZ99"));
  check("the invented card and topic ids are dropped", !first.data?.card_ids.includes("Q77") && first.data.topic_ids.length === 0);
  check("every source id left is a real one", first.data?.source_ids.every((id) => kb.sources[id] || health.sources?.[id]));
  check("follow-up questions come back as buttons", first.data?.follow_up?.[0]?.label === "Where is the nearest health centre?");

  const sent = fake.last;
  check("request style chat: key as a bearer header", sent.headers.authorization === "Bearer test-key-chat");
  check("request style chat: model, limit and low variation", sent.body.model === "test-model" && sent.body.max_tokens === 450 && sent.body.temperature === 0.2);
  const system = sent.body.messages[0].content;
  const user = sent.body.messages[1].content;
  check("the instruction is sent as the system text", sent.body.messages[0].role === "system" && /Dr Salma/.test(system) && /To the best of my verified information/.test(system));
  check("the instruction forbids talk of files and names the limits", /Never mention files/.test(system) && /No doses/.test(system) && /No diagnosis/.test(system));
  check("the request carries the person, the material and the question", /PERSON: language English; receives care in Jordan; asking about herself or himself/.test(user) && user.includes("REVIEWED MATERIAL") && user.includes(qEn));
  check("no address travels to the AI", !JSON.stringify(sent.body).includes(VISITOR) && !JSON.stringify(sent.headers).includes(VISITOR));

  before = fake.aiCalls;
  const second = await ask(A, { text: qEn, lang: "en", country: "JO", about: "self" });
  check("the same question again is served from the store", second.data?.cached === true && second.data.reply === first.data.reply && fake.aiCalls === before);
  const third = await ask(A, { text: "  " + qEn.toUpperCase() + "  ", lang: "en", country: "JO", about: "self" });
  check("spacing and capitals do not defeat the store", third.data?.cached === true && fake.aiCalls === before);
  const elsewhere = await ask(A, { text: qEn, lang: "en", country: "OTHER", about: "self" });
  check("another country is a different answer (asked afresh)", fake.aiCalls === before + 1 && !elsewhere.data?.cached);

  fake.mode = "fenced";
  before = fake.aiCalls;
  const ar = await ask(A, { text: qAr, lang: "ar", country: "", about: "child" });
  check("Arabic question: generated in Arabic, even inside a code fence", ar.data?.engine === "generated" && /[؀-ۿ]/.test(ar.data.reply) && fake.aiCalls === before + 1, JSON.stringify(ar.data).slice(0, 160));
  check("the request says Arabic, country not said, about a child", /language Arabic; has not said where .* receives care; asking about her or his child/.test(fake.last.body.messages[1].content));

  // A short follow-up is read with the question before it.
  fake.mode = "good";
  const c = kb.cards[0];
  const follow = await ask(A, { text: "and for him?", lang: "en", history: [{ role: "user", text: c.chip.en }, { role: "salma", text: c.en }] });
  check("a short follow-up does not repeat the answer just given", follow.status === 200 && follow.data.reply !== c.en, follow.data?.engine);
  if (follow.data?.engine === "generated" && !follow.data.cached) {
    check("the conversation so far travels with a follow-up", /CONVERSATION SO FAR/.test(fake.last.body.messages[1].content) && fake.last.body.messages[1].content.includes(c.chip.en.slice(0, 30)));
  }
}

section("5. A reply that strays becomes the careful answer");
{
  const opening = { en: modules.persona.BRIDGE_OPENING.en, ar: modules.persona.BRIDGE_OPENING.ar };
  const cases = [
    ["stray", "talk of files and documents"],
    ["garbage", "not the requested format"],
    ["number", "a number the material does not contain"],
    ["language", "the wrong language"],
    ["error", "the service is down"]
  ];
  let n = 1;
  for (const [mode, label] of cases) {
    fake.mode = mode;
    const q = unknownQuestion("en", n++) || "Is there any guidance about vaccines and astrology signs number " + n + "?";
    const before = fake.aiCalls;
    const r = await ask(A, { text: q, lang: "en", country: "JO" });
    check(`${label}: the AI was tried once`, fake.aiCalls === before + 1);
    check(`${label}: the person gets the bridge answer`, r.status === 200 && r.data?.kind === "bridge" && r.data.engine === "bridge" && r.data.reply.startsWith(opening.en), JSON.stringify(r.data).slice(0, 160));
    check(`${label}: nothing about files reaches the person`, !/document|my file/i.test(r.data?.reply || ""));
    fake.mode = "good";
    const again = await ask(A, { text: q, lang: "en", country: "JO" });
    check(`${label}: the refused reply was not stored`, again.data?.engine === "generated" && !again.data.cached && fake.aiCalls === before + 2);
  }
  fake.mode = "stray";
  const arQ = unknownQuestion("ar", 1);
  const ar = await ask(A, { text: arQ, lang: "ar", country: "JO" });
  check("Arabic: the bridge answer opens with her fixed words and names the directory source", ar.data?.kind === "bridge" && ar.data.reply.startsWith(opening.ar) && ar.data.source_ids.includes("J06"), JSON.stringify(ar.data).slice(0, 200));
  fake.mode = "good";
}

section("6. Limits: long input, empty input, daily budget, rate, slow service");
{
  let before = fake.aiCalls;
  const long = await ask(A, { text: "why ".repeat(151), lang: "en" });
  check("over 600 characters: refused politely", long.status === 413 && long.data?.error === "too_long" && long.data.reply.length > 10 && fake.aiCalls === before);
  const longAr = await ask(A, { text: "ليش ".repeat(151), lang: "ar" });
  check("the polite refusal is in the person's language", longAr.status === 413 && /[؀-ۿ]/.test(longAr.data?.reply || ""));
  const exact = await ask(A, { text: "a".repeat(600), lang: "en" });
  check("600 characters exactly is accepted", exact.status === 200);
  const empty = await ask(A, { text: "   ", lang: "en" });
  check("an empty question is refused", empty.status === 400 && empty.data?.error === "empty");
  const huge = await call(A, "/api/ask", { method: "POST", body: JSON.stringify({ text: "x".repeat(40000), lang: "en" }) });
  check("a very large body is refused before it is read", huge.status === 413);

  // The second request style, with a budget of one paid answer a day.
  const C = await startApp({
    AI_API_URL: fake.url + "/messages",
    AI_API_KEY: "test-key-messages",
    AI_MODEL: "test-model-2",
    AI_API_STYLE: "messages",
    AI_KEY_HEADER: "x-test-key",
    AI_HEADERS: '{"x-extra":"yes"}',
    AI_MAX_TOKENS: "300",
    AI_DAILY_LIMIT: "1"
  });
  fake.mode = "good";
  before = fake.aiCalls;
  const one = await ask(C, { text: unknownQuestion("en", 0), lang: "en" });
  check("request style messages: a generated answer", one.data?.engine === "generated" && fake.aiCalls === before + 1, JSON.stringify(one.data).slice(0, 160));
  check("request style messages: key in the named header, extra header, separate system text", fake.last.url === "/messages" && fake.last.headers["x-test-key"] === "test-key-messages" && fake.last.headers["x-extra"] === "yes" && typeof fake.last.body.system === "string" && fake.last.body.messages.length === 1 && fake.last.body.max_tokens === 300 && !fake.last.headers.authorization);
  const two = await ask(C, { text: unknownQuestion("en", 1), lang: "en" });
  check("daily limit reached: no further paid request", fake.aiCalls === before + 1);
  check("daily limit reached: the bridge answer, with a notice", two.data?.kind === "bridge" && two.data.engine === "bridge" && two.data.notice === "limit");
  const stored = await ask(C, { text: unknownQuestion("en", 0), lang: "en" });
  check("daily limit reached: stored answers are still served", stored.data?.cached === true && fake.aiCalls === before + 1);
  const chipAfter = await ask(C, { text: "", lang: "en", cardId: kb.cards[1].id });
  check("daily limit reached: reviewed answers are untouched", chipAfter.data?.reply === kb.cards[1].en);
  const voiceOff = await call(C, "/api/speak", { method: "POST", body: { text: "Hello", lang: "en" } });
  check("no speech service: a plain 'voice: false'", voiceOff.status === 404 && voiceOff.data?.voice === false);

  // Rate limit per visitor.
  const D = await startApp({ RATE_ASK_PER_MIN: "3", RATE_LOGIN_PER_15_MIN: "3", ADMIN_PASSWORD: "another long sentence 7" });
  const codes = [];
  for (let i = 0; i < 4; i++) codes.push((await ask(D, { text: "", lang: "ar", cardId: kb.cards[0].id })).status);
  check("rate limit: the fourth question in a minute is held back", codes.join(",") === "200,200,200,429", codes.join(","));
  const held = await ask(D, { text: "", lang: "ar", cardId: kb.cards[0].id });
  check("rate limit: a polite line and a retry time", held.status === 429 && held.data?.error === "rate" && /[؀-ۿ]/.test(held.data.reply) && Number(held.headers.get("retry-after")) >= 1);
  const otherVisitor = await ask(D, { text: "", lang: "ar", cardId: kb.cards[0].id }, { headers: { "X-Forwarded-For": "198.51.100.9" } });
  check("rate limit: another visitor is not held back", otherVisitor.status === 200);
  const tries = [];
  for (let i = 0; i < 4; i++) tries.push((await call(D, "/admin/login", { method: "POST", body: { password: "wrong " + i }, type: "application/json" })).status);
  check("sign-in tries are limited", tries.join(",") === "401,401,401,429", tries.join(","));

  // A service that answers too late.
  const E = await startApp({ AI_API_URL: fake.url + "/chat", AI_API_KEY: "test-key-chat", AI_MODEL: "test-model-slow", AI_TIMEOUT_MS: "1000" });
  fake.mode = "slow";
  const slowText = unknownQuestion("en", 0); // chosen before the clock starts: choosing it builds a search index
  const t0 = Date.now();
  const slow = await ask(E, { text: slowText, lang: "en" });
  check("a slow AI service: the bridge answer arrives instead", slow.data?.kind === "bridge" && Date.now() - t0 < 2500, `${Date.now() - t0} ms`); // the service takes 3000 ms; the limit leaves room for a busy machine
  fake.mode = "good";
  await new Promise((r) => setTimeout(r, 2100));
}

section("7. With no AI, no speech and no password");
{
  const B = await startApp({});
  const h = await call(B, "/api/health");
  check("health reports AI and voice off", h.data?.ok === true && h.data.ai === false && h.data.voice === false);
  const before = fake.aiCalls;
  const q = unknownQuestion("en", 0);
  const r = await ask(B, { text: q, lang: "en" });
  check("an unknown question gets the bridge answer without any AI", r.data?.kind === "bridge" && r.data.engine === "bridge" && fake.aiCalls === before);
  check("the bridge answer offers the closest reviewed questions or says who confirms", Array.isArray(r.data?.follow_up) && typeof r.data.next_step === "string");
  const chip = await ask(B, { text: kb.cards[2].chip.ar, lang: "ar" });
  check("reviewed answers work without any AI", ["answer", "urgent", "emergency", "clarify"].includes(chip.data?.kind) && chip.data.engine === "reviewed");
  const state = await call(B, "/api/admin/state");
  check("the logbook says it is closed", state.data?.open === false);
  const login = await call(B, "/admin/login", { method: "POST", body: { password: "" }, type: "application/json" });
  check("no password set: sign-in is closed", login.status === 503 && !login.headers.get("set-cookie"));
  const sum = await call(B, "/api/admin/summary");
  check("no password set: the logbook data is closed", sum.status === 503);
  const gaps = B.database.listGaps(10);
  check("LOG_UNANSWERED off: the unanswered question is counted, its wording is not kept", gaps.length === 1 && gaps[0].question === "" && gaps[0].n === 1);

  // The settings file as it ships: the paid AI is off even when the server holds a key, until the owner switches it on.
  check("the shipped settings keep the paid AI off", (shipped.config.ai || {}).mode === "off" && shipped.config.live && shipped.config.live.on === false);
  const S = await startApp({ AI_API_URL: fake.url + "/chat", AI_API_KEY: "test-key-chat", AI_MODEL: "test-model" }, shipped);
  const hs = await call(S, "/api/health");
  check("shipped settings: health reports the AI off although a key is set", hs.data?.ok === true && hs.data.ai === false);
  const calls = fake.aiCalls;
  const rs = await ask(S, { text: unknownQuestion("en", 1), lang: "en" });
  check("shipped settings: an unknown question gets the careful answer and the AI is never called", rs.data?.engine === "bridge" && fake.aiCalls === calls);
  const cs = await ask(S, { text: kb.cards[2].chip.en, lang: "en" });
  check("shipped settings: reviewed answers are given as usual", cs.data?.engine === "reviewed" && fake.aiCalls === calls);
}

section("8. Spoken answers and the disk store");
{
  const sentence = "المطعوم الذي يُعطى بالحقن لا يسبّب الإنفلونزا.";
  const first = await call(A, "/api/speak", { method: "POST", body: { text: sentence, lang: "ar" }, raw: true });
  const bytes = Buffer.from(await first.arrayBuffer());
  check("speech: audio comes back", first.status === 200 && first.headers.get("content-type") === "audio/mpeg" && bytes.equals(AUDIO));
  check("speech: the speech service was asked once, with the key, the voice and the sentence", fake.voiceCalls === 1 && fake.lastVoice.headers["x-voice-key"] === "test-voice-key" && fake.lastVoice.url === "/speak/voice-ar?l=ar" && fake.lastVoice.body.text === sentence && fake.lastVoice.body.settings.language === "ar");
  check("speech: marked as newly recorded", first.headers.get("x-speech-cache") === "new");
  const again = await call(A, "/api/speak", { method: "POST", body: { text: sentence, lang: "ar" }, raw: true });
  const bytes2 = Buffer.from(await again.arrayBuffer());
  check("speech: the same sentence again comes from the disk, unpaid", again.status === 200 && bytes2.equals(AUDIO) && again.headers.get("x-speech-cache") === "hit" && fake.voiceCalls === 1);
  const files = await readdir(path.join(A.dir, "speech"));
  check("speech: one recording on disk", files.filter((f) => f.endsWith(".audio")).length === 1, files.join(","));
  const en = await call(A, "/api/speak", { method: "POST", body: { text: "Hello there.", lang: "en" }, raw: true });
  await en.arrayBuffer();
  check("speech: English uses the English voice", fake.voiceCalls === 2 && fake.lastVoice.url === "/speak/voice-en?l=en");
  const long = await call(A, "/api/speak", { method: "POST", body: { text: "a".repeat(901), lang: "en" } });
  check("speech: over 900 characters is refused", long.status === 413 && fake.voiceCalls === 2);
  const none = await call(A, "/api/speak", { method: "POST", body: { text: "", lang: "en" } });
  check("speech: an empty sentence is refused", none.status === 400);
  const u = A.database.usage();
  check("speech: characters and store hits are counted", u.voice_calls === 2 && u.voice_chars === sentence.length + "Hello there.".length && u.voice_cache_hits === 1);

  const F = await startApp({ VOICE_PROFILE: voiceProfile, VOICE_API_KEY: "test-voice-key", VOICE_DAILY_CHARS: "10" });
  const over = await call(F, "/api/speak", { method: "POST", body: { text: "This sentence is longer than ten characters.", lang: "en" } });
  check("speech: the daily allowance of new characters holds", over.status === 429 && over.data?.error === "limit" && fake.voiceCalls === 2);
}

section("9. Anonymous counts and feedback");
{
  const ok = await call(A, "/api/event", { method: "POST", body: { name: "open", lang: "ar", route: "#talk" } });
  await call(A, "/api/event", { method: "POST", body: { name: "open", lang: "ar", route: "#talk" } });
  check("an event is counted", ok.status === 202 && ok.data?.ok === true);
  const row = A.database.db.prepare("SELECT n FROM events WHERE name = 'open' AND lang = 'ar' AND route = 'talk'").get();
  check("events are daily counts, not a log", row?.n === 2);
  const badName = await call(A, "/api/event", { method: "POST", body: { name: "DROP TABLE; --", lang: "ar" } });
  check("an event with a strange name is refused", badName.status === 400);
  const oddRoute = await call(A, "/api/event", { method: "POST", body: { name: "route", lang: "en", route: "<script>" } });
  check("a strange screen name is dropped, the count kept", oddRoute.status === 202 && A.database.db.prepare("SELECT route FROM events WHERE name = 'route'").get()?.route === "");

  const fb = await call(A, "/api/feedback", {
    method: "POST",
    body: { helpful: false, lang: "en", question: "=HYPERLINK(\"http://x\") call me on 0791234567 or me@example.org", engine: "generated", card_ids: ["R01", "NOPE"], note: "+1 not clear" }
  });
  check("feedback is saved", fb.status === 201 && fb.data?.ok === true);
  const saved = A.database.listFeedback(5)[0];
  check("feedback: phone number and e-mail address are removed", saved && !/0791234567/.test(saved.question) && !/example\.org/.test(saved.question) && saved.question.includes("[removed]"), saved?.question);
  check("feedback: only real answer ids are kept", saved?.card_ids === "R01" && saved.helpful === 0 && saved.engine === "generated");
  const noChoice = await call(A, "/api/feedback", { method: "POST", body: { question: "x" } });
  check("feedback without a yes or no is refused", noChoice.status === 400);
  await call(A, "/api/feedback", { method: "POST", body: { helpful: true, lang: "ar", question: "@SUM(A1)", engine: "reviewed", card_ids: [], note: "-2+3" } });
}

section("10. The supervisor: sign-in, review sign-off, exports, backup");
let cookie = "";
{
  const empty = await call(A, "/api/review");
  check("public review list starts empty", empty.status === 200 && Object.keys(empty.data || { x: 1 }).length === 0);
  const noCookie = await call(A, "/api/admin/review", { method: "POST", body: { id: "R01", status: "approved", reviewer: "Dr Test" }, type: "application/json" });
  check("sign-off without the supervisor's cookie is refused", noCookie.status === 401);
  const noCookieSum = await call(A, "/api/admin/summary");
  check("the logbook data needs the cookie", noCookieSum.status === 401);
  const noCookieCsv = await call(A, "/api/admin/export/feedback.csv");
  check("exports need the cookie", noCookieCsv.status === 401);
  const noCookieBackup = await call(A, "/api/admin/backup");
  check("the backup needs the cookie", noCookieBackup.status === 401);

  const wrong = await call(A, "/admin/login", { method: "POST", body: { password: "not the password" }, type: "application/json" });
  check("a wrong password is refused and sets no cookie", wrong.status === 401 && !wrong.headers.get("set-cookie"));
  const cross = await call(A, "/admin/login", { method: "POST", body: { password: "a long supervisor sentence 42" }, type: "application/json", headers: { Origin: "https://elsewhere.example" } });
  check("a sign-in sent from another site is refused", cross.status === 403 && !cross.headers.get("set-cookie"));
  const right = await call(A, "/admin/login", { method: "POST", body: { password: "a long supervisor sentence 42" }, type: "application/json" });
  const setCookie = right.headers.get("set-cookie") || "";
  check("the right password signs in", right.status === 200 && right.data?.ok === true);
  check("the cookie is HttpOnly, SameSite=Strict, eight hours", /HttpOnly/i.test(setCookie) && /SameSite=Strict/i.test(setCookie) && /Max-Age=28800/.test(setCookie), setCookie);
  cookie = setCookie.split(";")[0];
  const secure = await call(A, "/admin/login", { method: "POST", body: { password: "a long supervisor sentence 42" }, type: "application/json", headers: { "X-Forwarded-Proto": "https" } });
  check("over https the cookie is marked Secure", /;\s*Secure/i.test(secure.headers.get("set-cookie") || ""));
  const auth = { Cookie: cookie };

  const forged = await call(A, "/api/admin/summary", { headers: { Cookie: cookie.slice(0, -4) + "AAAA" } });
  check("a tampered cookie is refused", forged.status === 401);
  const future = await call(A, "/api/admin/summary", { headers: { Cookie: "salma_admin=" + (Date.now() + 9e6) + ".AAAA" } });
  check("a made-up cookie is refused", future.status === 401);

  const okReview = await call(A, "/api/admin/review", { method: "POST", body: { id: "R01", status: "approved", reviewer: "Dr Test Reviewer", note: "Checked against the national schedule." }, type: "application/json", headers: auth });
  check("a sign-off is saved with the reviewer's name", okReview.status === 200 && okReview.data?.review?.status === "approved");
  const crossReview = await call(A, "/api/admin/review", { method: "POST", body: { id: "R02", status: "approved", reviewer: "Dr Test" }, type: "application/json", headers: { ...auth, Origin: "https://elsewhere.example" } });
  check("a sign-off sent from another site is refused even with the cookie", crossReview.status === 403);
  const noName = await call(A, "/api/admin/review", { method: "POST", body: { id: "R03", status: "approved", reviewer: "" }, type: "application/json", headers: auth });
  check("a sign-off without a name is refused", noName.status === 400);
  const noSuch = await call(A, "/api/admin/review", { method: "POST", body: { id: "X99", status: "approved", reviewer: "Dr Test" }, type: "application/json", headers: auth });
  check("a sign-off for an unknown answer is refused", noSuch.status === 400);
  const badStatus = await call(A, "/api/admin/review", { method: "POST", body: { id: "R03", status: "fine", reviewer: "Dr Test" }, type: "application/json", headers: auth });
  check("an unknown decision is refused", badStatus.status === 400);
  await call(A, "/api/admin/review", { method: "POST", body: { id: "R04", status: "changes", reviewer: "Dr Test Reviewer", note: "=cmd wording" }, type: "application/json", headers: auth });
  const pub = await call(A, "/api/review");
  check("the public review list shows the decision, not the note", pub.data?.R01?.status === "approved" && pub.data.R01.reviewer === "Dr Test Reviewer" && pub.data.R01.note === undefined && pub.data.R04?.status === "changes");
  if (hasTopics) {
    const t = health.topics[0];
    await call(A, "/api/admin/review", { method: "POST", body: { id: t.id, status: "approved", reviewer: "Dr Test Reviewer" }, type: "application/json", headers: auth });
    const topic = await ask(A, { text: "", lang: "en", topicId: t.id });
    check("an approved health topic loses its pending mark", topic.data?.pending === false);
  }

  const sum = await call(A, "/api/admin/summary?days=14", { headers: auth });
  const s = sum.data || {};
  check("the logbook data arrives", sum.status === 200 && Array.isArray(s.days) && s.days.length === 14 && s.days[0].day === s.today);
  const today = s.days?.[0] || {};
  check("today's figures separate the three kinds of answer", today.reviewed > 0 && today.generated > 0 && today.bridge > 0 && today.emergency >= 3 && today.questions >= today.reviewed + today.generated + today.bridge, JSON.stringify(today));
  check("visits and languages are counted", today.visits === 2 && today.ar > 0 && today.en > 0);
  check("the AI budget is shown", s.ai?.on === true && s.ai.callsToday === fake.byModel["test-model"] && s.ai.dailyLimit === 500 && s.ai.cached > 0, JSON.stringify(s.ai));
  check("the review table lists every answer and topic", s.review?.items.length === kb.cards.length + (health.topics || []).length && s.review.counts.approved >= 1 && s.review.counts.changes === 1);
  check("the unanswered list holds the wording (LOG_UNANSWERED on)", s.gaps?.length > 0 && s.gaps.some((g) => g.question.length > 5) && s.logUnanswered === true);
  check("feedback totals", s.feedback?.yes === 1 && s.feedback.no === 1 && s.feedback.items.length === 2);
  check("the logbook data names no AI or speech service", !/test-model|127\.0\.0\.1|test-key/.test(sum.text));

  const csv = await call(A, "/api/admin/export/feedback.csv", { headers: auth });
  check("feedback export is a spreadsheet file", csv.status === 200 && /text\/csv/.test(csv.headers.get("content-type") || "") && /attachment/.test(csv.headers.get("content-disposition") || ""));
  check("export: a cell that starts with = + - or @ is neutralised", csv.text.includes(`"'=HYPERLINK(""http://x"")`) && csv.text.includes(`"'+1 not clear"`) && csv.text.includes(`"'@SUM(A1)"`) && csv.text.includes(`"'-2+3"`), csv.text.slice(0, 300));
  check("export: no raw formula cell is left", !/(^|,)"[=+\-@]/m.test(csv.text.replace(/^﻿/, "")));
  check("export helper: quotes are doubled", csvCell('say "hi"') === '"say ""hi"""' && csvCell("\t=1") === "\"'\t=1\"");
  const rcsv = await call(A, "/api/admin/export/review.csv", { headers: auth });
  check("review export carries the sign-off and neutralises the note", rcsv.status === 200 && rcsv.text.includes('"R01"') && rcsv.text.includes('"approved"') && rcsv.text.includes(`"'=cmd wording"`));
  for (const name of ["daily.csv", "events.csv", "unanswered.csv", "review-history.csv"]) {
    const r = await call(A, "/api/admin/export/" + name, { headers: auth });
    check("export " + name, r.status === 200 && r.text.length > 10);
  }
  const rawCsv = Buffer.from(await (await call(A, "/api/admin/export/feedback.csv", { headers: auth, raw: true })).arrayBuffer());
  check("exports open correctly in a spreadsheet (byte-order mark for Arabic)", rawCsv[0] === 0xef && rawCsv[1] === 0xbb && rawCsv[2] === 0xbf);
  const noExport = await call(A, "/api/admin/export/passwords.csv", { headers: auth });
  check("an unknown export is refused", noExport.status === 404);

  const backup = await call(A, "/api/admin/backup", { headers: auth, raw: true });
  const file = Buffer.from(await backup.arrayBuffer());
  check("the backup is a whole database file", backup.status === 200 && file.subarray(0, 15).toString() === "SQLite format 3" && file.length > 4096);

  const gap = s.gaps[0];
  const del = await call(A, "/api/admin/delete", { method: "POST", body: { kind: "gap", id: gap.fp }, type: "application/json", headers: auth });
  check("a stored question can be removed", del.status === 200 && !A.database.listGaps(500).some((g) => g.fp === gap.fp));
  const clear = await call(A, "/api/admin/cache/clear", { method: "POST", body: {}, type: "application/json", headers: auth });
  check("the store of generated answers can be emptied", clear.status === 200 && A.database.cacheCount() === 0);

  const adminPage = await call(A, "/admin");
  check("the logbook page is served", adminPage.status === 200 && /Supervisor's logbook/.test(adminPage.text) && /noindex/.test(adminPage.headers.get("x-robots-tag") || ""));
  check("the logbook page has no inline script or style", !/<script(?![^>]*\bsrc=)/i.test(adminPage.text) && !/<style|\sstyle=|\son[a-z]+=/i.test(adminPage.text));
  const adminJs = await call(A, "/admin/admin.js");
  const adminCss = await call(A, "/admin/admin.css");
  check("the logbook's files are served", adminJs.status === 200 && adminCss.status === 200);
  const out = await call(A, "/admin/logout", { method: "POST", body: {}, type: "application/json", headers: auth });
  check("signing out clears the cookie", out.status === 200 && /Max-Age=0/.test(out.headers.get("set-cookie") || ""));
}

section("11. Other addresses: the static copy and the phone apps");
{
  const pre = await call(A, "/api/ask", { method: "OPTIONS", headers: { Origin: "capacitor://localhost", "Access-Control-Request-Method": "POST" } });
  check("the phone app's address is allowed", pre.status === 204 && pre.headers.get("access-control-allow-origin") === "capacitor://localhost");
  const fromApp = await ask(A, { text: "", lang: "en", cardId: kb.cards[0].id }, { headers: { Origin: "https://localhost" } });
  check("a question from the phone app is answered", fromApp.status === 200 && fromApp.headers.get("access-control-allow-origin") === "https://localhost");
  const stranger = await ask(A, { text: "", lang: "en", cardId: kb.cards[0].id }, { headers: { Origin: "https://elsewhere.example" } });
  check("a page on an unknown address may not ask", stranger.status === 403 && !stranger.headers.get("access-control-allow-origin"));
  const adminCors = await call(A, "/api/admin/state", { headers: { Origin: "capacitor://localhost" } });
  check("the supervisor's routes are never opened to other addresses", !adminCors.headers.get("access-control-allow-origin"));
  const G = await startApp({ ALLOW_ORIGINS: "https://static.example.edu.jo", FRAME_ANCESTORS: "'self' https://partner.example", CONNECT_SRC: "https://live.example wss://live.example", ANDROID_SHA256: "AA:BB" });
  const listed = await ask(G, { text: "", lang: "en", cardId: kb.cards[0].id }, { headers: { Origin: "https://static.example.edu.jo" } });
  check("ALLOW_ORIGINS adds an address", listed.status === 200 && listed.headers.get("access-control-allow-origin") === "https://static.example.edu.jo");
  const csp = listed.headers.get("content-security-policy") || "";
  check("FRAME_ANCESTORS and CONNECT_SRC shape the policy", /frame-ancestors 'self' https:\/\/partner\.example/.test(csp) && /connect-src 'self' https:\/\/live\.example wss:\/\/live\.example/.test(csp));
  const links = await call(G, "/.well-known/assetlinks.json");
  check("assetlinks is published from the fingerprint setting", links.status === 200 && links.data?.[0]?.target?.sha256_cert_fingerprints?.[0] === "AA:BB" && links.data[0].target.package_name.length > 5);
}

section("12. The browser's side of the API (engine-server.js)");
{
  const { createServerEngine } = await import(pathToFileURL(path.join(root, "public", "assets", "js", "core", "engine-server.js")).href);
  const withVisitor = (url, init = {}) => fetch(url, { ...init, headers: { ...(init.headers || {}), "X-Forwarded-For": VISITOR } });
  const engine = createServerEngine({ config: { api: { base: A.url } }, env: { storage: null, fetch: withVisitor } });
  const p = await engine.probe();
  check("probe finds the server and what it offers", p.ok === true && p.ai === true && p.voice === true);
  check("probe is asked once per session", (await engine.probe()) === p);
  const a = await engine.ask({ text: "", lang: "ar", cardId: kb.cards[0].id, history: [] });
  check("ask returns the server's answer", a?.reply === kb.cards[0].ar && a.engine === "reviewed");
  const refused = await engine.ask({ text: "x".repeat(700), lang: "en" });
  check("ask passes on a polite refusal", refused?.error === "too_long" && refused.reply.length > 10);
  const blob = await engine.speak("Hello there.", "en");
  check("speak returns playable audio", blob && typeof blob.size === "number" && blob.size === AUDIO.length && /audio\//.test(blob.type));
  check("feedback arrives", (await engine.feedback({ helpful: true, question: "q", engine: "device", card_ids: ["R01"], lang: "en" })) === true);
  engine.event("myth_play", { lang: "en", route: "#myths" });
  await new Promise((r) => setTimeout(r, 250));
  check("event arrives", A.database.db.prepare("SELECT n FROM events WHERE name = 'myth_play'").get()?.n === 1);
  const rev = await engine.review();
  check("review returns the sign-off", rev.R01?.status === "approved");

  const off = createServerEngine({ config: { api: { base: "" } }, env: { storage: null, fetch: withVisitor } });
  check("with no server configured every call is quiet", (await off.probe()).ok === false && (await off.ask({ text: "x" })) === null && (await off.speak("x", "en")) === null && (await off.feedback({ helpful: true })) === false && Object.keys(await off.review()).length === 0);
  const dead = createServerEngine({ config: { api: { base: "http://127.0.0.1:9" } }, env: { storage: null, fetch: withVisitor } });
  check("an unreachable server fails silently", (await dead.probe()).ok === false && (await dead.ask({ text: "x" })) === null);
  let reached = 0;
  const counting = (url, init) => {
    reached++;
    return withVisitor(url, init);
  };
  const framed = createServerEngine({ config: { api: { base: A.url } }, env: { storage: null, fetch: counting, inFrame: true, location: { protocol: "about:", origin: "null", href: "about:srcdoc" } } });
  check("inside a frame with no address of its own nothing is called", framed.base === "" && (await framed.probe()).ok === false && reached === 0);
  const preview = createServerEngine({ config: { api: { base: A.url } }, env: { storage: null, fetch: counting, inFrame: true, preview: true, location: { protocol: "https:", origin: "https://preview.example", hostname: "preview.example", href: "https://preview.example/a" } } });
  check("inside the preview frame nothing is called", preview.base === "" && (await preview.ask({ text: "x" })) === null && reached === 0);
  const embedded = createServerEngine({ config: { api: { base: A.url } }, env: { storage: null, fetch: counting, inFrame: true, location: { protocol: "https:", origin: "https://www.example.edu.jo", hostname: "www.example.edu.jo", href: "https://www.example.edu.jo/app/?embed=1" } } });
  check("embedded in the institution's page the server is still used", (await embedded.probe()).ok === true && reached === 1);
  const quietHelper = createServerEngine({ config: { api: { base: A.url } }, env: { storage: null, fetch: counting, inFrame: false, helper: { use() {} }, location: { protocol: "https:", origin: "https://app.example", href: "https://app.example/a" } } });
  check("the preview frame is known from the flag alone, never guessed from an object", quietHelper.base === A.url + "/api/");
  const here = { protocol: "https:", origin: "https://app.example", hostname: "app.example", href: "https://app.example/dr-salma/index.html?lang=en#talk" };
  const before = reached;
  const staticCopy = createServerEngine({ config: { api: { base: "auto" } }, env: { storage: null, fetch: counting, inFrame: false, location: here } });
  check("a static copy (flag file says false): no server is looked for, no request is sent", staticCopy.base === "" && (await staticCopy.probe()).ok === false && (await staticCopy.ask({ text: "x" })) === null && reached === before);
  staticCopy.event("open", { lang: "ar", route: "talk" });
  await new Promise((r) => setTimeout(r, 60));
  check("a static copy sends no counts either", reached === before);
  const unset = createServerEngine({ config: {}, env: { storage: null, fetch: counting, inFrame: false, location: here } });
  check("with no setting at all a static copy stays quiet", unset.base === "" && reached === before);
  const web = createServerEngine({ config: { api: { base: "auto" } }, env: { storage: null, fetch: counting, inFrame: false, serverHere: true, location: here } });
  check("served by the campaign server (flag true): the server is beside the page", web.base === "https://app.example/dr-salma/api/");
  const phone = createServerEngine({ config: { siteUrl: A.url, api: { base: "auto" } }, env: { storage: null, fetch: counting, inFrame: false, location: { protocol: "capacitor:", origin: "capacitor://localhost", hostname: "localhost", href: "capacitor://localhost/index.html" } } });
  check("inside the phone app \"auto\" looks for no server", phone.base === "" && reached === before);
  const phoneFull = createServerEngine({ config: { api: { base: A.url } }, env: { storage: null, fetch: counting, inFrame: false, location: { protocol: "capacitor:", origin: "capacitor://localhost", hostname: "localhost", href: "capacitor://localhost/index.html" } } });
  check("inside the phone app a full address is the server", phoneFull.base === A.url + "/api/" && (await phoneFull.probe()).ok === true);
  const auto = createServerEngine({ config: { api: { base: "auto" } }, env: { storage: null, fetch: withVisitor, serverHere: true, location: { protocol: "file:", href: "file:///x/index.html" } } });
  check("opened as a file: no server is looked for", auto.base === "");

  // The flag file itself: "false" on disk, "true" from the server, the same address.
  const disk = await readFile(path.join(root, "public", "assets", "js", "server-flag.js"), "utf8");
  check("the flag file on disk says false", /export const serverHere = false;/.test(disk) && !/serverHere = true/.test(disk));
  const served = await fetch(A.url + "/assets/js/server-flag.js");
  const servedText = await served.text();
  check("the server answers the flag file with true", served.status === 200 && /javascript/.test(served.headers.get("content-type") || "") && /export const serverHere = true;/.test(servedText) && !/serverHere = false/.test(servedText), servedText);
  check("the flag file is never kept by the browser", /no-store/.test(served.headers.get("cache-control") || ""));
  const flagModule = await import("data:text/javascript," + encodeURIComponent(servedText));
  check("the served flag file is a module that exports true", flagModule.serverHere === true);
}

section("15. Videos sent by contributors, the Videos tab, and shares");
{
  const bv = await import(pathToFileURL(path.join(root, "tools", "build-videos.mjs")).href);
  const sv = await import(pathToFileURL(path.join(root, "server", "lib", "videos.js")).href);
  check("the server's video sites are the build tool's", JSON.stringify(sv.HOSTS) === JSON.stringify(bv.HOSTS) && JSON.stringify(sv.EMBEDDABLE) === JSON.stringify(bv.EMBEDDABLE));
  const samples = ["https://www.youtube.com/watch?v=abc123def45", "http://youtu.be/abc", "https://evil.example/x", "https://user:pw@vimeo.com/1", "not a link", "https://www.tiktok.com/@a/video/1"];
  check("the server's link rule is the build tool's rule", samples.every((u) => sv.linkProblem(u) === bv.linkProblem(u)));

  // CSP: frames from the app itself only, unless VIDEO_EMBED is on.
  const h = await call(A, "/api/health");
  const csp = h.headers.get("content-security-policy") || "";
  check("CSP: media from the server itself", /media-src 'self'/.test(csp));
  check("CSP: with embedding off, frames from the app itself only", /frame-src 'self'(;|$)/.test(csp) && !/youtube|vimeo/.test(csp), csp);
  const E = await startApp({ VIDEO_EMBED: "on" });
  const cspOn = (await call(E, "/api/health")).headers.get("content-security-policy") || "";
  const frames = (cspOn.match(/frame-src ([^;]+)/) || [])[1] || "";
  check("CSP: with VIDEO_EMBED on, frames only from the embeddable video sites", /'self'/.test(frames) && /https:\/\/www\.youtube-nocookie\.com/.test(frames) && /https:\/\/player\.vimeo\.com/.test(frames) && !/facebook|tiktok|instagram|\*/.test(frames), frames);
  check("CSP: embedding opens no other door", /default-src 'self'/.test(cspOn) && /script-src 'self'(;|$)/.test(cspOn) && /connect-src 'self'(;|$)/.test(cspOn));

  // Signed in again for this part.
  const signIn = await call(A, "/admin/login", { method: "POST", body: { password: "a long supervisor sentence 42" }, type: "application/json" });
  const auth = { Cookie: (signIn.headers.get("set-cookie") || "").split(";")[0] };
  const admin = (route, body) => call(A, route, { method: "POST", body, type: "application/json", headers: auth });

  // Contributor codes.
  const noAuth = await call(A, "/api/admin/contributors", { method: "POST", body: { label: "Dr X", by: "doctor" }, type: "application/json" });
  check("making a contributor code needs the supervisor's cookie", noAuth.status === 401);
  const crossMake = await call(A, "/api/admin/contributors", { method: "POST", body: { label: "Dr X", by: "doctor" }, type: "application/json", headers: { ...auth, Origin: "https://elsewhere.example" } });
  check("a code made from another site is refused", crossMake.status === 403);
  const made = await admin("/api/admin/contributors", { label: "Dr Hana, paediatrics", by: "doctor" });
  const doc = made.data?.contributor || {};
  const pin = made.data?.pin || "";
  check("a contributor code is made with a six-digit PIN", made.status === 201 && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(doc.code || "") && /^\d{6}$/.test(pin), JSON.stringify(made.data));
  const sup = await admin("/api/admin/contributors", { label: "The supervisor", by: "supervisor" });
  const badBy = await admin("/api/admin/contributors", { label: "Someone", by: "visitor" });
  check("a code must be for a doctor or the supervisor", badBy.status === 400);
  const formulaLabel = await admin("/api/admin/contributors", { label: "=HYPERLINK(1)", by: "doctor" });
  check("a code's label may not be a formula", formulaLabel.status === 400 && formulaLabel.data?.error === "formula");
  const listed = await call(A, "/api/admin/videos", { headers: auth });
  check("the Videos tab lists the codes without their PINs", listed.status === 200 && listed.data.contributors.length === 2 && !listed.text.includes(pin) && !/pin_hash|pin_salt/.test(listed.text));
  const stored = A.database.db.prepare("SELECT pin_hash, pin_salt FROM contributors").all();
  check("the PIN itself is not stored", stored.length === 2 && stored.every((r) => r.pin_hash.length === 64 && !r.pin_hash.includes(pin)));

  const link = "https://www.youtube.com/watch?v=Abc123def45";
  const good = { code: doc.code, pin, url: link, title: "Fever in babies: when to see a doctor", speakerName: "Dr Hana Saleh", speakerRole: "Paediatrician", lang: "en", minutes: 2.5, summary: "Three signs that mean a baby with fever should be seen today." };
  const submit = (body, app = A, headers = {}) => call(app, "/api/videos/submit", { method: "POST", body, headers });

  // Refusals.
  const wrongPin = await submit({ ...good, pin: pin === "000000" ? "111111" : "000000" });
  check("a wrong PIN is refused", wrongPin.status === 401 && wrongPin.data?.error === "code");
  const wrongCode = await submit({ ...good, code: "ZZZZ-ZZZZ" });
  check("an unknown code is refused the same way", wrongCode.status === 401 && wrongCode.data?.error === "code");
  const shortPin = await submit({ ...good, pin: "12345" });
  check("a PIN that is not six digits is refused", shortPin.status === 401);
  const lowerCode = await submit({ ...good, code: doc.code.toLowerCase().replace("-", " "), url: "https://evil.example/watch" });
  check("a link on a site that is not allowed is refused (the code is read without case or spaces)", lowerCode.status === 400 && lowerCode.data?.error === "link" && /not on the list/.test(lowerCode.data.reason || ""), JSON.stringify(lowerCode.data));
  const plain = await submit({ ...good, url: "http://www.youtube.com/watch?v=Abc123def45" });
  check("an http link is refused", plain.status === 400 && plain.data?.error === "link" && /https/.test(plain.data.reason || ""));
  const lookalike = await submit({ ...good, url: "https://youtube.com.evil.example/watch" });
  check("a look-alike address is refused", lookalike.status === 400 && lookalike.data?.error === "link");
  const missing = await submit({ code: doc.code, pin, url: link, lang: "en" });
  check("missing title, speaker and role are refused and named", missing.status === 400 && missing.data?.error === "missing" && ["title", "speaker", "role"].every((f) => missing.data.fields.includes(f)), JSON.stringify(missing.data));
  const noLang = await submit({ ...good, lang: "fr" });
  check("an unknown language is refused", noLang.status === 400 && noLang.data?.fields?.includes("lang"));
  const noPin = await submit({ ...good, pin: "" });
  check("a missing PIN is refused", noPin.status === 400 && noPin.data?.error === "missing");
  const formula = await submit({ ...good, title: "=HYPERLINK(\"https://evil.example\",\"click\")" });
  check("a formula in a title is refused", formula.status === 400 && formula.data?.error === "formula" && formula.data.field === "title");
  const formula2 = await submit({ ...good, speakerRole: "+cmd|' /C calc'!A0" });
  check("a formula in the speaker's role is refused", formula2.status === 400 && formula2.data?.error === "formula");
  const badMinutes = await submit({ ...good, minutes: "long" });
  check("a length that is not a number is refused", badMinutes.status === 400 && badMinutes.data?.error === "minutes");
  const cross = await submit(good, A, { Origin: "https://elsewhere.example" });
  check("a link sent from a page on another site is refused", cross.status === 403);
  check("no refused video was saved", A.database.db.prepare("SELECT COUNT(*) AS c FROM videos").get().c === 0);

  // Accepted.
  const ok = await submit(good);
  check("a good link is accepted and waits for approval", ok.status === 201 && ok.data?.status === "pending" && /^v-s-\d+$/.test(ok.data.id || ""));
  const ar = await submit({ code: sup.data.contributor.code, pin: sup.data.pin, url: "https://youtu.be/Xyz987abc12", title: "الرضاعة الطبيعية في الأيام الأولى", speakerName: "د. ريم", speakerRole: "مشرفة الحملة", lang: "ar" });
  check("an Arabic link from the supervisor is accepted", ar.status === 201);
  const pub0 = await call(A, "/api/videos");
  check("a waiting video is not listed to the app", pub0.status === 200 && Array.isArray(pub0.data?.items) && pub0.data.items.length === 0);

  // Approve, edit, hide, delete.
  const all = (await call(A, "/api/admin/videos", { headers: auth })).data;
  const en = all.videos.find((v) => v.title_en.startsWith("Fever"));
  const arV = all.videos.find((v) => v.title_ar.startsWith("الرضاعة"));
  check("the Videos tab shows both, waiting, with their codes", all.counts.pending === 2 && en?.contributor === doc.code && en.by === "doctor" && arV?.by === "supervisor");
  check("a stored video keeps the link, the texts and the code only", en && Object.keys(en).sort().join(",") === "by,contributor,created_at,id,lang,minutes,role_ar,role_en,shelf,speaker_ar,speaker_en,status,summary_ar,summary_en,title_ar,title_en,topics,updated_at,url", Object.keys(en || {}).join(","));
  const noAuthApprove = await call(A, "/api/admin/videos/status", { method: "POST", body: { id: en.id, status: "approved" }, type: "application/json" });
  check("approving needs the supervisor's cookie", noAuthApprove.status === 401);
  const approve = await admin("/api/admin/videos/status", { id: en.id, status: "approved" });
  check("the supervisor approves a video", approve.status === 200);
  const odd = await admin("/api/admin/videos/status", { id: en.id, status: "published" });
  check("an unknown decision is refused", odd.status === 400);
  const topicId = hasTopics ? health.topics.find((t) => t.group === "children")?.id || health.topics[0].id : "";
  const edit = await admin("/api/admin/videos/edit", { id: en.id, title: { ar: "الحرارة عند الرضّع: متى نراجع الطبيب؟", en: "Fever in babies: when to see a doctor" }, speaker: { name: { ar: "د. هناء صالح", en: "Dr Hana Saleh" }, role: { ar: "طبيبة أطفال", en: "Paediatrician" } }, summary: { ar: "ثلاث علامات تعني أن الرضيع المصاب بالحرارة يحتاج إلى مراجعة الطبيب اليوم.", en: "Three signs that mean a baby with fever should be seen today." }, shelf: "children", topics: topicId ? [topicId] : [] });
  check("the supervisor edits the texts in both languages, the shelf and the topic", edit.status === 200 && edit.data?.video?.title_ar.startsWith("الحرارة") && edit.data.video.shelf === "children", JSON.stringify(edit.data));
  const editFormula = await admin("/api/admin/videos/edit", { id: en.id, title: { ar: "", en: "@SUM(1+1)" } });
  check("an edit may not bring in a formula", editFormula.status === 400 && editFormula.data?.error === "formula");
  const editLink = await admin("/api/admin/videos/edit", { id: en.id, url: "http://www.youtube.com/x" });
  check("an edit may not bring in an http link", editLink.status === 400 && editLink.data?.error === "link");
  const editTopic = await admin("/api/admin/videos/edit", { id: en.id, topics: ["no-such-topic"] });
  check("an edit may not name an unknown topic", editTopic.status === 400);
  const editNone = await admin("/api/admin/videos/edit", { id: 99999, title: "x y" });
  check("editing a video that does not exist says so", editNone.status === 404);

  const pub = await call(A, "/api/videos");
  const item = pub.data?.items?.[0] || {};
  check("the app's list holds the approved video only", pub.status === 200 && pub.data.items.length === 1 && item.id === "v-s-" + en.id);
  check("listed in the item shape of kb/authored/videos.json", item.title?.ar && item.title.en && item.summary?.en && item.speaker?.name?.en === "Dr Hana Saleh" && item.speaker.role.ar === "طبيبة أطفال" && item.lang === "en" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && item.minutes === 2.5 && item.source?.kind === "link" && item.source.url === link && item.source.poster === "" && item.reviewed === true && Array.isArray(item.cards) && item.shelf === "children", JSON.stringify(item));
  check("\"by\" comes from the contributor's code", item.by === "doctor");
  check("the list names its allowed and embeddable sites", Array.isArray(pub.data.hosts) && pub.data.hosts.includes("youtu.be") && Array.isArray(pub.data.embeddable));
  check("the list says nothing about the sender's code", !pub.text.includes(doc.code) && !/contributor/.test(pub.text));
  check("an approved video, once its texts are in both languages, passes the build tool's own check", bv.checkVideo(item).length === 0, bv.checkVideo(item).join("; "));
  check("the list may be kept for a minute", /max-age=60/.test(pub.headers.get("cache-control") || ""));
  const fromSite = await call(A, "/api/videos", { headers: { Origin: "capacitor://localhost" } });
  check("the phone app may read the list", fromSite.headers.get("access-control-allow-origin") === "capacitor://localhost");

  await admin("/api/admin/videos/status", { id: arV.id, status: "approved" });
  const arItem = (await call(A, "/api/videos")).data.items.find((x) => x.id === "v-s-" + arV.id);
  check("a video in one language fills the other language's fields with the same text", arItem && arItem.title.en === arItem.title.ar && arItem.by === "supervisor" && arItem.lang === "ar");
  await admin("/api/admin/videos/status", { id: arV.id, status: "hidden" });
  check("a hidden video leaves the app's list", !(await call(A, "/api/videos")).data.items.some((x) => x.id === "v-s-" + arV.id));

  // CSV.
  await submit({ ...good, title: "Sore throat in children", speakerRole: "Paediatrician" });
  const csv = await call(A, "/api/admin/export/videos.csv", { headers: auth });
  check("videos export is a spreadsheet file", csv.status === 200 && /text\/csv/.test(csv.headers.get("content-type") || "") && csv.text.includes('"Dr Hana Saleh"') && csv.text.includes("v-s-" + en.id));
  check("videos export: no raw formula cell", !/(^|,)"[=+\-@]/m.test(csv.text.replace(/^﻿/, "")));
  A.database.db.prepare("UPDATE videos SET summary_en = '=1+1' WHERE id = ?").run(en.id);
  const csv2 = await call(A, "/api/admin/export/videos.csv", { headers: auth });
  check("videos export: a formula that reached the database is neutralised", csv2.text.includes(`"'=1+1"`));
  const ccsv = await call(A, "/api/admin/export/contributors.csv", { headers: auth });
  check("contributors export has the codes and no PIN", ccsv.status === 200 && ccsv.text.includes(doc.code) && !ccsv.text.includes(pin) && !/pin/i.test(ccsv.text.split("\r\n")[0]));
  const noAuthCsv = await call(A, "/api/admin/export/videos.csv");
  check("videos export needs the cookie", noAuthCsv.status === 401);

  // A new PIN, a paused code, a deleted code.
  const newPin = await admin("/api/admin/contributors/pin", { code: doc.code });
  check("a new PIN can be made", newPin.status === 200 && /^\d{6}$/.test(newPin.data?.pin || ""));
  const oldPin = await submit({ ...good, pin });
  check("the old PIN stops working", newPin.data?.pin === pin || oldPin.status === 401);
  await admin("/api/admin/contributors/active", { code: doc.code, active: false });
  const paused = await submit({ ...good, pin: newPin.data.pin });
  check("a paused code is refused", paused.status === 401);
  await admin("/api/admin/contributors/active", { code: doc.code, active: true });
  check("an allowed-again code works", (await submit({ ...good, pin: newPin.data.pin, title: "Ear pain in children" })).status === 201);
  const delC = await admin("/api/admin/contributors/delete", { code: sup.data.contributor.code });
  check("a code can be deleted", delC.status === 200 && (await submit({ ...good, code: sup.data.contributor.code, pin: sup.data.pin })).status === 401);
  const delV = await admin("/api/admin/videos/delete", { id: en.id });
  check("a video can be deleted", delV.status === 200 && !(await call(A, "/api/videos")).data.items.length);
  const delAgain = await admin("/api/admin/videos/delete", { id: en.id });
  check("deleting it twice says it is gone", delAgain.status === 404);

  // The send page.
  const page = await call(A, "/send-video");
  check("the page for sending a video is served", page.status === 200 && /api\/videos\/submit/.test((await call(A, "/admin/send-video.js")).text) && /<form id="send-form"/.test(page.text) && /noindex/.test(page.headers.get("x-robots-tag") || ""));
  check("the send page has no inline script or style", !/<script(?![^>]*\bsrc=)/i.test(page.text) && !/<style|\sstyle=|\son[a-z]+=/i.test(page.text));
  const tab = await call(A, "/admin/");
  check("the logbook has a Videos tab and a Shares card", /id="tab-videos"/.test(tab.text) && /id="h-shares"/.test(tab.text) && /export\/videos\.csv/.test(tab.text));

  // Too many requests.
  const R = await startApp({ ADMIN_PASSWORD: "another long supervisor sentence", RATE_SUBMIT_PER_15_MIN: "3", RATE_CODE_FAILURES_PER_HOUR: "3" });
  const rIn = await call(R, "/admin/login", { method: "POST", body: { password: "another long supervisor sentence" }, type: "application/json" });
  const rAuth = { Cookie: (rIn.headers.get("set-cookie") || "").split(";")[0] };
  const rMade = (await call(R, "/api/admin/contributors", { method: "POST", body: { label: "Dr Lina", by: "doctor" }, type: "application/json", headers: rAuth })).data;
  const tries = [];
  for (let i = 0; i < 5; i++) tries.push((await submit({ ...good, code: rMade.contributor.code, pin: rMade.pin, title: "Film " + (i + 1) }, R)).status);
  check("too many links from one visitor: refused with a wait time", tries.slice(0, 3).every((s) => s === 201) && tries[3] === 429 && tries[4] === 429, tries.join(","));
  const rate = await submit(good, R);
  check("the refusal says when to try again", rate.status === 429 && Number(rate.headers.get("retry-after")) > 0);
  const rest = [];
  for (const ip of ["198.51.100.21", "198.51.100.22", "198.51.100.23", "198.51.100.24"]) rest.push((await submit({ ...good, code: rMade.contributor.code, pin: "999999" === rMade.pin ? "888888" : "999999" }, R, { "X-Forwarded-For": ip })).status);
  const rightAfter = await submit({ ...good, code: rMade.contributor.code, pin: rMade.pin }, R, { "X-Forwarded-For": "198.51.100.25" });
  check("after too many wrong PINs the code rests, even from other addresses and with the right PIN", rest.slice(0, 3).every((s) => s === 401) && rest[3] === 429 && rightAfter.status === 429, rest.join(",") + " / " + rightAfter.status);

  // Shares.
  const share = (body) => call(A, "/api/event", { method: "POST", body });
  const s1 = await share({ name: "share", kind: "video", channel: "whatsapp", lang: "ar" });
  await share({ name: "share", kind: "video", channel: "whatsapp", lang: "ar" });
  const s2 = await share({ name: "share.rumour.copy", lang: "en" });
  check("a share is counted with its kind and channel", s1.status === 202 && s2.status === 202);
  const rows = A.database.db.prepare("SELECT kind, channel, lang, n FROM shares ORDER BY kind").all();
  check("shares are daily counts by kind and channel, nothing else", rows.length === 2 && rows[1].kind === "video" && rows[1].channel === "whatsapp" && rows[1].n === 2 && rows[0].kind === "rumour" && rows[0].channel === "copy", JSON.stringify(rows));
  check("shares are also in the day's counts", A.database.db.prepare("SELECT SUM(n) AS n FROM events WHERE name = 'share'").get().n === 3);
  const badKind = await share({ name: "share", kind: "password", channel: "whatsapp" });
  const badChannel = await share({ name: "share.video.email" });
  const extra = await share({ name: "share.video.whatsapp.v-film-flu" });
  check("a share of an unknown kind or channel, or naming an item, is refused", badKind.status === 400 && badChannel.status === 400 && extra.status === 400);
  const { createServerEngine } = await import(pathToFileURL(path.join(root, "public", "assets", "js", "core", "engine-server.js")).href);
  const engine = createServerEngine({ config: { api: { base: A.url } }, env: { storage: null, fetch: (url, init = {}) => fetch(url, { ...init, headers: { ...(init.headers || {}), "X-Forwarded-For": VISITOR } }) } });
  await engine.probe();
  engine.event("share.topic.telegram", { lang: "en", route: "topic" });
  await new Promise((r) => setTimeout(r, 150));
  check("the app's own counter can send a share as one name", A.database.db.prepare("SELECT n FROM shares WHERE kind = 'topic' AND channel = 'telegram'").get()?.n === 1);
  const sum = await call(A, "/api/admin/summary?days=7", { headers: auth });
  check("the logbook counts shares by day, kind and channel", sum.status === 200 && sum.data.days[0].shares === 4 && sum.data.shares.total === 4 && sum.data.shares.kinds[0].name === "video" && sum.data.shares.kinds[0].n === 2 && sum.data.shares.channels.some((c) => c.name === "telegram"), JSON.stringify(sum.data?.shares));
  check("the logbook shows the videos waiting", sum.data.videos && typeof sum.data.videos.pending === "number");
  const scsv = await call(A, "/api/admin/export/shares.csv", { headers: auth });
  check("shares export", scsv.status === 200 && scsv.text.includes('"whatsapp"'));
  const dcsv = await call(A, "/api/admin/export/daily.csv", { headers: auth });
  check("the daily export has a shares column", /"day","visits","shares"/.test(dcsv.text));
}

section("13. Nothing about the visitor is stored");
{
  const needles = [VISITOR, "198.51.100.9", "127.0.0.1", "::1", "::ffff:"];
  let cells = 0;
  const found = [];
  for (const app of running) {
    const tables = app.database.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => t.name);
    for (const table of tables) {
      for (const row of app.database.db.prepare(`SELECT * FROM "${table}"`).all()) {
        for (const [col, value] of Object.entries(row)) {
          cells++;
          const s = String(value ?? "");
          for (const needle of needles) if (s.includes(needle)) found.push(`${table}.${col}`);
        }
      }
    }
    // The raw files too (the database, its journal, the speech store).
    const walk = async (dir) => {
      for (const name of await readdir(dir, { withFileTypes: true })) {
        const full = path.join(dir, name.name);
        if (name.isDirectory()) await walk(full);
        else {
          const bytes = await readFile(full);
          if (bytes.includes(Buffer.from(VISITOR)) || bytes.includes(Buffer.from("198.51.100.9"))) found.push("file " + name.name);
        }
      }
    };
    await walk(app.dir);
  }
  check(`no network address in any table or file (${cells} values read)`, found.length === 0 && cells > 100, found.join(", "));
  const names = A.database.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((t) => t.name).filter((x) => !x.startsWith("sqlite_")).sort();
  check("the tables are the expected ones", names.join(",") === "answers,cache,contributors,events,feedback,gaps,meta,review,review_log,shares,usage,videos", names.join(","));
  const cols = names.flatMap((t) => A.database.db.prepare(`PRAGMA table_info("${t}")`).all().map((c) => c.name));
  check("no column for an address, a name or a device", !cols.some((c) => /(^|_)(ip|addr|address|agent|device|user|name_of|phone|email)($|_)/i.test(c) && c !== "name"), cols.join(","));
}

section("14. Started the way the host starts it");
if (realSafety) {
  const dir = await mkdtemp(path.join(tmpdir(), "salma-run-"));
  const port = await new Promise((resolve) => {
    const s = http.createServer().listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
  const child = spawn(process.execPath, ["--disable-warning=ExperimentalWarning", "server/server.js"], {
    cwd: root,
    env: { PATH: process.env.PATH, PORT: String(port), HOST: "127.0.0.1", RAILWAY_VOLUME_MOUNT_PATH: dir },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let log = "";
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  let health = null;
  for (let i = 0; i < 60 && !health; i++) {
    await new Promise((r) => setTimeout(r, 150));
    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (res.ok) health = await res.json();
    } catch {
      /* not up yet */
    }
  }
  check("the start command brings the server up", health?.ok === true && health.storage === "persistent" && health.ai === false, log.slice(0, 300));
  check("the start-up lines name no service", !/127\.0\.0\.1/.test(log) && /reviewed answers only/.test(log), log.slice(0, 300));
  child.kill("SIGTERM");
  await new Promise((r) => child.once("exit", r));
  check("the database file sits in the volume folder", existsSync(path.join(dir, "dr-salma.sqlite")));
  await rm(dir, { recursive: true, force: true });
}

await stopAll();

console.log("\n" + "-".repeat(72));
if (failures.length) {
  console.log(`${passed} checks passed, ${failures.length} FAILED:`);
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
console.log(`All ${passed} checks passed.`);
