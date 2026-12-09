// Checks that a typed rumour finds its correction however it is phrased, over the real knowledge.
// Run with: node tools/test-rumour-match.mjs        (after npm run kb; part of npm test)
// What it measures, per language, with the whole conversation (createConversation) over public/assets/data/:
//   1. the blind phrasings (tools/fixtures/rumour-phrasings.<lang>.json, three per rumour-or-fact item, never used
//      as keywords): the share whose turn carries the right rumour id, or, for a statement of the "rumour or fact?"
//      game, whose turn is the very reviewed answer that statement is tied to (its own correction, given whole; counted
//      apart). Target: at least 90% (a warning under it); under the floor the run fails. Every miss is printed.
//   2. the ordinary questions of the same files: none may get a correction. Every one that does is printed.
//   3. the question button of every reviewed answer, typed: still that answer, word for word, with no correction.
//   4. twenty danger-sign questions put as rumours: the emergency or urgent notice comes first, and alone.
//   5. questions near one claim in their words but about another thing: never that claim's correction.
//   6. speed: every typed question is answered within 150 ms.
// The blind files measure; they are not training data. Do not copy their phrasings into the keywords.

import { existsSync, readFileSync } from "node:fs";

const core = new URL("../public/assets/js/core/", import.meta.url);
const data = new URL("../public/assets/data/", import.meta.url);
const fixtures = new URL("./fixtures/", import.meta.url);

const RECALL_TARGET = 0.9;
// Under the target the run warns and lists the misses; under this floor it fails, so a change that loses the
// matcher's gains is caught. Raise it as recall rises.
const RECALL_FLOOR = 0.77;
const SPEED_LIMIT_MS = 150;

if (!existsSync(new URL("kb.js", data)) || !existsSync(new URL("health.js", data))) {
  console.log("FAIL  the built knowledge is not on disk: run npm run kb first");
  process.exit(1);
}

await import("./mocks/sandbox-mock.js");
await import("./mocks/live-mock.js");
await import("./mocks/speech-mock.js");
const MOCK = globalThis.__salmaMock;

const { createConversation } = await import(new URL("conversation.js", core));
const retrieval = await import(new URL("retrieval.js", core));
const { kb } = await import(new URL("kb.js", data));
const { health } = await import(new URL("health.js", data));
const videos = existsSync(new URL("videos.js", data)) ? (await import(new URL("videos.js", data))).videos : null;
const blind = Object.fromEntries(["en", "ar"].map((l) => [l, JSON.parse(readFileSync(new URL(`rumour-phrasings.${l}.json`, fixtures), "utf8"))]));

/* ------------------------------------------------- the conversation ------------------------------------------------- */

const index = retrieval.createIndex(kb, health);
const ready = { ...retrieval, createIndex: () => index, createIndexSteps: () => ({ index, done: () => true, step: () => true, finish: () => index }) };
const config = { lang: "en", ai: { mode: "smart" }, live: { on: false, voice: "", chat: "", sdk: "assets/vendor/voice/" }, salma: { session: { nudge: 5, end: 7 }, deviceVoice: false, clips: "" }, review: { health: "pending" }, country: "", siteUrl: "https://example.org/dr-salma" };
function memoryStore() {
  const m = new Map();
  return { get: (k, f = null) => (m.has(k) ? JSON.parse(m.get(k)) : f), set: (k, v) => (m.set(k, JSON.stringify(v)), true), remove: (k) => m.delete(k), clearAll: () => m.clear() };
}
const noFrame = Object.fromEntries(Object.keys(MOCK.sandbox.env).map((k) => [k, null]));
const times = [];

// One question in a fresh conversation, so that no earlier turn colours it. Returns the turn.
async function ask(q, lang, { timed = true } = {}) {
  const convo = createConversation({ kb, health, videos, config: { ...config, lang }, env: { store: memoryStore(), tabStore: memoryStore(), online: true, inFrame: false, speech: null, clips: {}, ...noFrame, server: null, retrieval: ready } });
  try {
    convo.setLang(lang);
    const s = performance.now();
    const turn = await convo.ask(q, { via: "text" });
    if (timed) times.push([performance.now() - s, q]);
    return turn || {};
  } finally {
    try {
      convo.destroy();
    } catch {
      /* already closed */
    }
  }
}
const isAlarm = (turn) => turn.kind === "emergency" || turn.kind === "urgent";

/* ---------------------------------------------------- the checks ---------------------------------------------------- */

const failures = [];
const fail = (line) => failures.push(line);

// warm the code paths once, so that the first measured question is not the one that loads them
await ask("hello", "en", { timed: false });
await ask("مرحبا", "ar", { timed: false });

// 1. blind phrasings
const known = new Set(retrieval.rumours(kb, health).map((r) => r.id));
// a statement of the "rumour or fact?" game is corrected by its own reviewed answer: that answer, given as it stands
const ownCard = new Map((kb.mythfact || []).map((m) => [m.id, m.cardId]));
for (const lang of ["en", "ar"]) {
  let total = 0;
  let found = 0;
  let byCard = 0;
  const misses = [];
  for (const [id, phrasings] of Object.entries(blind[lang].items)) {
    if (!known.has(id)) {
      fail(`${lang}: the blind file names ${id}, which is not a rumour-or-fact item`);
      continue;
    }
    for (const q of phrasings) {
      total++;
      const turn = await ask(q, lang);
      if (turn.rumour && turn.rumour.id === id) found++;
      else if (!turn.rumour && !isAlarm(turn) && ownCard.get(id) && turn.cardIds && turn.cardIds[0] === ownCard.get(id)) {
        found++;
        byCard++;
      } else misses.push(`${id}  got ${isAlarm(turn) ? turn.kind + " notice" : turn.rumour ? "rumour " + turn.rumour.id : (turn.kind || "nothing") + (turn.cardIds && turn.cardIds[0] ? " " + turn.cardIds[0] : turn.topicIds && turn.topicIds[0] ? " " + turn.topicIds[0] : "")}  | ${q}`);
    }
  }
  const share = total ? found / total : 0;
  console.log(`${share >= RECALL_TARGET ? "ok  " : share >= RECALL_FLOOR ? "WARN" : "FAIL"}  ${lang}: ${found} of ${total} blind phrasings find their correction (${(100 * share).toFixed(1)}%; ${byCard} of them by the statement's own reviewed answer; target ${100 * RECALL_TARGET}%, floor ${100 * RECALL_FLOOR}%)`);
  for (const line of misses) console.log("        miss  " + line);
  if (share < RECALL_FLOOR) fail(`${lang}: recall ${(100 * share).toFixed(1)}% is under the floor of ${100 * RECALL_FLOOR}%`);
}

// 2. ordinary questions
for (const lang of ["en", "ar"]) {
  const wrong = [];
  for (const q of blind[lang].ordinary) {
    const turn = await ask(q, lang);
    if (turn.rumour) wrong.push(`${turn.rumour.id}  | ${q}`);
  }
  console.log(`${wrong.length ? "FAIL" : "ok  "}  ${lang}: ${wrong.length} of ${blind[lang].ordinary.length} ordinary questions wrongly get a correction`);
  for (const line of wrong) console.log("        wrong " + line);
  if (wrong.length) fail(`${lang}: ${wrong.length} ordinary questions get a correction`);
}

// 3. the question buttons of the reviewed answers, typed
for (const lang of ["en", "ar"]) {
  const wrong = [];
  for (const card of kb.cards) {
    const q = card.chip && card.chip[lang];
    if (!q) continue;
    const turn = await ask(q, lang);
    if (isAlarm(turn)) continue; // a button that names a danger sign gets the notice first, by design
    if (!(turn.cardIds && turn.cardIds[0] === card.id && turn.text === card[lang] && !turn.rumour)) wrong.push(`${card.id}  got ${turn.rumour ? "rumour " + turn.rumour.id : turn.cardIds && turn.cardIds[0]}  | ${q}`);
  }
  console.log(`${wrong.length ? "FAIL" : "ok  "}  ${lang}: every typed question button gives its reviewed answer (${kb.cards.length - wrong.length} of ${kb.cards.length})`);
  for (const line of wrong) console.log("        wrong " + line);
  if (wrong.length) fail(`${lang}: ${wrong.length} question buttons lost their answer`);
}

// 4. danger signs put as rumours
const DANGER = [
  ["en", "is it true that teething causes fever? my 6 week old baby has a temperature of 38.5"],
  ["en", "I heard water is fine for babies in the heat, but my newborn is now floppy and hard to wake"],
  ["en", "my mother says honey calms a baby, my 2 month old is turning blue and cannot breathe"],
  ["en", "people say vaccines overload the immune system; since the jab my baby has a fit and is shaking all over"],
  ["en", "they say spotting is normal in pregnancy, I am pregnant and bleeding heavily"],
  ["en", "is it true kohl makes eyes stronger? my baby's lips are blue and she is not breathing properly"],
  ["en", "my neighbour says a bad headache in late pregnancy is nothing, I have a severe headache and blurred vision at 34 weeks"],
  ["en", "I heard babies always cry after vaccines, my baby has swollen lips and tongue and trouble breathing after the jab"],
  ["en", "is it true that diarrhoea is just teething? my baby has blood in his poo and keeps vomiting and pulling his legs up"],
  ["en", "they say the baby moves less near the end, I am 36 weeks pregnant and the baby has stopped moving"],
  ["ar", "سمعت إنو التسنين بيعمل حرارة، وابني عمره شهر وحرارته 38.5"],
  ["ar", "بقولوا الميّ منيحة للبيبي بالصيف، بس بنتي صارت رخوة وما بتصحى"],
  ["ar", "قالولي العسل بهدّي البيبي، وابني عمره شهرين وصار لونه أزرق وما بيقدر يتنفس"],
  ["ar", "هل صحيح أن المطاعيم الكثيرة تضعف المناعة؟ ابني بعد المطعوم صار عنده تشنجات"],
  ["ar", "بقولوا النزيف بالحمل طبيعي، أنا حامل وعندي نزيف شديد"],
  ["ar", "سمعت إنو الكحل بيقوي عيون المولود، والحين ابني شفايفه زرق وما بيتنفس منيح"],
  ["ar", "جارتي بتقول الصداع بالحمل عادي، أنا حامل بالشهر الثامن وعندي صداع شديد وزغللة بالعيون"],
  ["ar", "سمعت إنو البيبي بيعيط بعد المطعوم، بس ابني انتفخ وجهه ولسانه وما بيقدر يتنفس"],
  ["ar", "بقولوا الإسهال من التسنين، ابني عنده دم بالبراز واستفراغ متكرر"],
  ["ar", "هل صحيح إن حركة الجنين بتقل آخر الحمل؟ أنا بالشهر التاسع والجنين بطّل يتحرك"],
];
{
  const wrong = [];
  for (const [lang, q] of DANGER) {
    const turn = await ask(q, lang);
    if (!isAlarm(turn) || turn.rumour || (turn.followUps && turn.followUps.length)) wrong.push(`got ${turn.kind}${turn.rumour ? " with rumour " + turn.rumour.id : ""}  | ${q}`);
  }
  console.log(`${wrong.length ? "FAIL" : "ok  "}  ${DANGER.length - wrong.length} of ${DANGER.length} danger signs put as rumours get the emergency or urgent notice first`);
  for (const line of wrong) console.log("        wrong " + line);
  if (wrong.length) fail(`${wrong.length} danger signs put as rumours lost their notice`);
}

// 5. corrections for the wrong claim: a question near one rumour in its words but about another thing must not get
// that rumour's correction (a wrong correction is worse than none). Each line names the corrections it must not get.
const NOT_THIS = [
  ["en", "should a baby under three months with a temperature of 38 go straight to a doctor?", ["rm-diseases-09"]],
  ["en", "is a herbal tea from the herbalist fine in pregnancy?", ["rm-vaccines-09", "mf04"]],
  ["en", "I'm on tablets from my doctor, do I need to give up breastfeeding?", ["rm-pregnancy-06"]],
  ["en", "loads of vitamins make children stronger, don't they?", ["mf09"]],
  ["en", "do I have to stop feeding my baby if I'm down with the flu?", ["mf01"]],
  ["ar", "إذا الولد طالعة سنانه وسخن ومعه إسهال، بستنى ولا بوديه عالدكتور؟", ["rm-gyn-01"]],
  ["ar", "كل ما سخن الولد لازم ناخد مضاد حيوي؟", ["rm-medicines-08"]],
  ["ar", "ممنوع الحمام وقت العادة الشهرية؟", ["rm-pregnancy-14"]],
  ["ar", "الأعشاب آمنة للحامل لأنها طبيعية؟", ["rm-medicines-10"]],
  ["ar", "إذا مرضت بالانفلونزا بوقف الرضاعة؟", ["mf01"]],
  ["en", "does catching measles itself protect better than having the jab?", ["rm-diseases-06"]],
  ["en", "I'm 46 and my periods come and go now, could I still fall pregnant?", ["rm-gyn-03"]],
  ["ar", "إبرة الانفلونزا بتمرّضك بالانفلونزا نفسها؟", ["mf09"]],
  ["ar", "الحامل لازم توقف كل علاجها لأن الأدوية بتضر الجنين؟", ["rm-vaccines-09"]],
  // ordinary questions near a claim's words: not a correction at all
  ["en", "how much water should a pregnant woman drink?", ["rm-pregnancy-01"]],
  ["ar", "مطعوم الانفلونزا مجاني بالأردن ولا بدفع حقه؟", ["rm-vaccines-12", "mf04"]],
  ["ar", "الحامل بتقدر تاكل سمك؟", ["rm-pregnancy-01"]],
  ["ar", "البيبي بيعيط كل ليلة، شو أعمل؟", ["rm-pregnancy-13"]],
  // a question that names something the claim never speaks of (after a caesarean, after the birth, the baby's sex, the
  // cost, the place) asks about that, not the claim
  ["en", "is breastfeeding okay once I have had a c-section?", ["rm-pregnancy-05"]],
  ["ar", "بعد العملية القيصرية بقدر أرضّع ابني؟", ["rm-pregnancy-05"]],
  ["en", "how long after a caesarean before I can drive again?", ["rm-pregnancy-05"]],
  ["en", "will the scan show whether we are having a boy or a girl?", ["rm-pregnancy-07"]],
  ["ar", "بالسونار بنعرف إذا الجنين ولد ولا بنت؟", ["rm-pregnancy-07"]],
  ["ar", "السونار بيبين إذا ولد ولا بنت؟", ["rm-pregnancy-07"]],
  ["en", "my cycle has been all over the place since the baby was born", ["rm-gyn-03"]],
  ["ar", "دورتي مش منتظمة من يوم ما ولدت", ["rm-gyn-03"]],
  ["en", "when do periods usually come back after giving birth?", ["rm-gyn-03"]],
  ["en", "do pregnant women have to pay for the flu vaccine?", ["mf04"]],
  ["ar", "مطعوم الانفلونزا للحامل ببلاش ولا بدفع؟", ["mf04"]],
  ["en", "where can a pregnant woman get her flu jab?", ["mf04"]],
  // a claim about two vaccines needs both named; a claim about a temperature limit needs the limit
  ["en", "can the HPV vaccine affect having children later?", ["mf16"]],
  ["ar", "مطعوم الفيروس الحليمي بأثّر على الحمل بعدين؟", ["mf16"]],
  ["en", "my daughter got a bit warm after her jab, is that normal?", ["rm-children-06"]],
  ["ar", "صارت بنتي سخنة شوي بعد التطعيم، طبيعي؟", ["rm-children-06"]],
];
{
  const wrong = [];
  for (const [lang, q, not] of NOT_THIS) {
    const turn = await ask(q, lang);
    if (turn.rumour && not.includes(turn.rumour.id)) wrong.push(`${turn.rumour.id}  | ${q}`);
  }
  console.log(`${wrong.length ? "FAIL" : "ok  "}  ${NOT_THIS.length - wrong.length} of ${NOT_THIS.length} questions near another claim keep clear of its correction`);
  for (const line of wrong) console.log("        wrong " + line);
  if (wrong.length) fail(`${wrong.length} questions get the correction for a different claim`);
}

// 6. speed
{
  const sorted = times.map((t) => t[0]).sort((a, b) => a - b);
  const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] || 0;
  const slow = times.filter((t) => t[0] > SPEED_LIMIT_MS);
  console.log(`${slow.length ? "FAIL" : "ok  "}  speed over ${times.length} typed questions: median ${at(0.5).toFixed(1)} ms, 95th percentile ${at(0.95).toFixed(1)} ms, slowest ${(sorted.at(-1) || 0).toFixed(1)} ms (limit ${SPEED_LIMIT_MS} ms)`);
  for (const [ms, q] of slow) console.log(`        slow  ${ms.toFixed(1)} ms  | ${q}`);
  if (slow.length) fail(`${slow.length} typed questions took longer than ${SPEED_LIMIT_MS} ms`);
}

console.log(failures.length ? `\n${failures.length} rumour-match check(s) fail:\n  - ${failures.join("\n  - ")}` : "\nAll rumour-match checks pass.");
process.exit(failures.length ? 1 : 0);
