// What it does: answers on the device itself, from the reviewed answers and the health library, word for word,
//   with their sources. It also plays a recorded answer when a current recording exists.
// What it costs: nothing. It works offline and sends nothing anywhere.
// Use: createDeviceEngine({ kb, health, index, retrieval, config, env }) gives
//   answer(), bridge(), related(), starters(), clipFor(), play(), unlock(), stop(), and, for a whole conversation,
//   compose() with a thread from createThread(): listen() reads who the talk is about, remember() notes what was said.
//   A rumour-or-fact item is answered as a correction (the fact first, the rumour labelled, why, the fact again,
//   one step); followUps() adds the related film and the related rumours to the buttons under an answer.
// A recording is played only when its fingerprint equals the fingerprint of the exact text on the screen,
//   so the sound can never say something different from the reviewed words.

import * as persona from "./persona.js";
import { normalizeAr, normalizeEn, readAge, readPregnancy, sentences } from "./text.js";
import { resolveFollowUp, followIntent } from "./grounding.js";
import { rumours as listRumours } from "./retrieval.js";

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

// What one conversation has established so far: who it is about, the child's age or the stage of the pregnancy,
// what the talk is on, and what has already been said. It lives in memory only; "clear conversation" drops it.
export function createThread() {
  return { about: "", age: null, pregnancy: null, last: null, said: new Set(), lead: "", step: "", small: "", awaiting: "", turns: 0 };
}

const SILENCE = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";

export function createDeviceEngine({ kb, health = null, index = null, retrieval = null, config = {}, env = {} }) {
  const cards = new Map((kb?.cards || []).map((c) => [c.id, c]));
  const topics = new Map((health?.topics || []).map((t) => [t.id, t]));
  // every rumour-or-fact item by id: the sets of health.rumours and the older vaccine statements of kb.mythfact
  const rumourItems = new Map(listRumours(kb, health).map((r) => [r.id, r]));
  const pendingHealth = () => (config.review?.health || "pending") !== "reviewed";
  // the reviewed films, handed over by the page when its list has loaded (see setVideos)
  let films = [];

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
  // The closest reviewed questions and topics. When the talk is about a child, the child-care topics come first.
  function nearest(text, l, max = 3, about = "") {
    const found = search(text, l);
    const ordered = about === "child" ? [...found.filter((r) => r.topic?.group === "children"), ...found.filter((r) => r.topic?.group !== "children")] : found;
    const out = [];
    const seen = new Set();
    for (const r of ordered) {
      if (out.length >= max) break;
      if (r.card && chipOf(r.card, l) && !seen.has(r.card.id)) {
        seen.add(r.card.id);
        out.push({ label: chipOf(r.card, l), cardId: r.card.id });
      } else if (r.topic && r.topic.title?.[l] && !seen.has(r.topic.id)) {
        seen.add(r.topic.id);
        out.push({ label: r.topic.title[l], topicId: r.topic.id });
      }
    }
    return out;
  }

  function bridge({ text, lang, country = "", about = "" }) {
    const l = pick(lang);
    const followUps = nearest(text, l, 3, about);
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
  function answer({ text = "", lang, country = "", cardId, topicId, rumourId, sectionKey, hit } = {}) {
    if (cardId && cards.has(cardId)) return { ...fromCard(cards.get(cardId), lang, country), confident: true };
    if (rumourId && rumourItems.has(rumourId)) return { ...correctionAnswer(rumourItems.get(rumourId), lang, country, createThread()), confident: true };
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
  const GROUPS_FOR = { self: ["gyn"], pregnant: ["pregnancy", "medicines"], child: ["children", "diseases"], elder: ["diseases"], "": [] };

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
    // "My child": caring for the child comes first. A child-care topic and a vaccine question take turns.
    const care = about === "child" ? [...topics.values()].filter((t) => t.group === "children" && t.title?.[l]).slice(0, 3) : [];
    if (care.length) {
      const mixed = [];
      for (let i = 0; i < Math.max(care.length, out.length) && mixed.length < max + 1; i++) {
        if (care[i]) mixed.push({ label: care[i].title[l], topicId: care[i].id });
        if (out[i] && mixed.length < max + 1) mixed.push(out[i]);
      }
      return mixed;
    }
    const groups = GROUPS_FOR[about] || [];
    for (const t of topics.values()) {
      if (out.length >= max + 1) break;
      if (groups.includes(t.group) && t.title?.[l]) out.push({ label: t.title[l], topicId: t.id });
    }
    return out;
  }

  /* ------------------------------------------- composed answers ------------------------------------------- */

  // Everything below composes an answer for one turn of a conversation, on the device and without any network call.
  // The reviewed sentences are shown word for word; only their order, the short connecting phrases (persona.js) and
  // the choice of what to show are decided here. Every part keeps its own sources.

  // The composer needs the full retrieval module; a reduced one (as in some checks) keeps the plain answers above.
  const smart = !!index && ["subjectTerms", "closest", "visitsForAge", "terms"].every((name) => typeof retrieval?.[name] === "function");

  const schedule = kb?.schedule || {};
  const visits = schedule.visits || [];
  const vaccines = schedule.vaccines || [];
  const known = (id) => !kb?.sources || !!kb.sources[id] || !!health?.sources?.[id];
  const flat = (text, l) => (l === "ar" ? normalizeAr(text) : normalizeEn(text).replace(/'/g, "")).replace(/[.]+/g, " ").replace(/\s+/g, " ").trim();
  const safeList = (fn) => {
    try {
      return fn() || [];
    } catch {
      return [];
    }
  };
  const termsOf = (text, l) => safeList(() => retrieval.terms(index, text, l));
  const subjectOfText = (text, l) => safeList(() => retrieval.subjectTerms(index, text, l));
  const namedIdeas = (text, l) => subjectOfText(text, l).filter((term) => term.startsWith("zz"));
  const unitOf = (r) => (r.card ? "card:" + r.card.id : "topic:" + r.topic.id);
  const sameDoc = (a, b) => !!a && !!b && ((a.card && b.card && a.card.id === b.card.id) || (a.topic && b.topic && a.topic.id === b.topic.id));

  /* who the talk is about, read gently from the person's own words */

  const WHO = {
    en: {
      child: /\b(my|our|the|a) (son|daughter|baby|child|kid|toddler|newborn|infant|little (one|boy|girl)|boy|girl|twins)\b|\b(months?|weeks?|days?) old\b|\b(my|our) (kids|children|babies|sons|daughters)\b/,
      elder: /\b(my|our) (mother|mum|mom|father|dad|grandmother|grandma|granny|grandfather|grandpa|grandparents?|parents?|mother in law|father in law|aunt|uncle)\b|\b(elderly|older adults?|older people|old age)\b/,
      pregnant: /\b(i am|im|i m|ive been|i have been|while i am|while im|now that im) (\w+ ){0,3}pregnant\b|\bmy pregnancy\b|\b(weeks|months) pregnant\b|\b(i am|im) expecting\b|\bmy (first|second|third) trimester\b/
    },
    ar: {
      child: /(^| )(ابني|بنتي|ابنتي|طفلي|طفلتي|ولدي|اولادي|اطفالي|ابننا|بنتنا|مولودي|مولودتي|البيبي|رضيعي|رضيعتي|حفيدي|حفيدتي|صغيري|صغيرتي)( |$)/,
      elder: /(^| )(امي|ابوي|والدتي|والدي|جدتي|جدي|ستي|حماتي|حماي|تيتا)( |$)|كبار السن|كبير في السن|كبيره في السن/,
      pregnant: /(^| )(انا |وانا |اني |صرت |كوني )?حامل( |$)|(^| )(حملي|بحملي)( |$)|حامل (في|ب)(ال)?(شهر|اسبوع)/
    }
  };
  const CHILD_YEARS = 19;
  const ELDER_YEARS = 60;

  // Notes what a message says about who the talk is about, the child's age and the stage of a pregnancy.
  // The latest clear signal wins; a choice made on the page (setAbout) is written into the thread by the conversation.
  function listen(thread, text, lang) {
    if (!thread || !text) return thread;
    const l = pick(lang);
    const s = flat(text, l);
    const age = readAge(text, l);
    const stage = readPregnancy(text, l);
    let about = "";
    if (WHO[l].child.test(s)) about = "child";
    else if (WHO[l].elder.test(s)) about = "elder";
    else if (stage || WHO[l].pregnant.test(s)) about = "pregnant";
    if (age) {
      const years = age.months / 12;
      if (years < CHILD_YEARS && about !== "elder") {
        thread.age = { months: age.months, kind: age.kind };
        about = "child";
      } else if (years >= ELDER_YEARS && !about) about = "elder";
    }
    if (stage) thread.pregnancy = stage;
    if (about) thread.about = about;
    return thread;
  }

  // What the thread has kept, as plain data (for the page or a check).
  function snapshot(thread) {
    const t = thread || createThread();
    return { about: t.about, age: t.age ? { ...t.age } : null, pregnancy: t.pregnancy ? { ...t.pregnancy } : null, last: t.last ? { ...t.last } : null, said: [...t.said], turns: t.turns };
  }

  // Records an answer that was shown: what was said, what the talk is now on, and the lead and step just used.
  function remember(thread, ans) {
    if (!thread || !ans) return thread;
    for (const unit of ans.units || []) thread.said.add(unit);
    if (ans.last) thread.last = { ...ans.last };
    if (ans.age) {
      thread.age = { ...ans.age };
      thread.about = "child";
    }
    thread.lead = ans.lead || "";
    if (ans.nextStep) thread.step = ans.nextStep;
    thread.small = ans.small && ans.small !== "limit" ? ans.text : "";
    thread.awaiting = ans.awaiting || "";
    thread.turns += 1;
    return thread;
  }

  /* which reviewed answers speak to which person */

  const ANGLE = { pregnant: { en: "pregnancy", ar: "الحمل" }, child: { en: "child", ar: "طفل" }, elder: { en: "older adult", ar: "كبار السن" } };
  const tagsOf = (card) => card?.topics || [];
  function covers(card, about) {
    const tags = tagsOf(card);
    if (about === "pregnant") return card.module === "pregnancy" || tags.includes("pregnancy") || tags.includes("breastfeeding");
    if (about === "child") return card.module === "children" || tags.includes("newborn") || tags.includes("school");
    if (about === "elder") return tags.includes("older-adults");
    return true;
  }
  // False when an answer is written for one kind of person and the talk is about another.
  function fitsPerson(card, about) {
    if (!ANGLE[about]) return true;
    const own = ["pregnant", "child", "elder"].filter((who) => who === "pregnant" ? card.module === "pregnancy" || tagsOf(card).includes("pregnancy") : who === "child" ? card.module === "children" : tagsOf(card).includes("older-adults"));
    return !own.length || own.includes(about);
  }
  // Tags that name a manner of asking, not a subject: two answers that share only these are not about the same thing.
  const BROAD = new Set(["safety", "rumour", "effectiveness", "schedule", "access", "family", "records", "together", "reporting", "side-effects", "pregnancy", "newborn", "older-adults", "school", "chronic"]);
  const sharedSubject = (a, b) => tagsOf(a).some((tag) => !BROAD.has(tag) && tagsOf(b).includes(tag));

  // A reviewed answer on the same subject that speaks to the person the talk is about, when there is one.
  function angleCard(card, about, l, t) {
    if (!ANGLE[about] || covers(card, about)) return null;
    for (const r of search(chipOf(card, l) + " " + ANGLE[about][l], l, { limit: 8 })) {
      if (!r.card || r.card.id === card.id || t.said.has("card:" + r.card.id)) continue;
      if (covers(r.card, about) && sharedSubject(card, r.card) && r.strong >= 1) return r.card;
    }
    return null;
  }

  // The next reviewed answer worth giving after `card`: same subject first, then the closest questions.
  function nextCard(card, l, t, skip = []) {
    const out = [];
    const seen = new Set([card.id, ...skip]);
    const add = (c) => {
      if (!c || seen.has(c.id) || t.said.has("card:" + c.id) || !chipOf(c, l)) return;
      // an answer written for someone else (a pregnancy, an older adult) is not offered as "more" on this one
      if (!fitsPerson(c, t.about) && fitsPerson(card, t.about)) return;
      seen.add(c.id);
      out.push(c);
    };
    const found = search(chipOf(card, l) || card.title || "", l, { limit: 8 }).filter((r) => r.card).map((r) => r.card);
    for (const c of found) if (sharedSubject(card, c)) add(c);
    for (const c of cards.values()) if (sharedSubject(card, c)) add(c);
    for (const c of found) if (c.module === card.module) add(c);
    return out;
  }

  // The health topic that goes deepest into a reviewed answer's subject, when one clearly does.
  // group: only a topic of that shelf of the library (the child-care shelf when the talk is about a child).
  function topicFor(card, l, group = "") {
    for (const r of search(chipOf(card, l) || "", l, { limit: 6 })) if (r.topic && r.strong >= 1 && r.coverage >= 0.5 && r.topic.title?.[l] && (!group || r.topic.group === group)) return r.topic;
    return null;
  }
  const fullTopicChip = (topic, l) => ({ label: `${persona.TOPIC_LABEL[l]}: ${topic.title?.[l] || topic.id}`, topicId: topic.id, route: "#topic-" + topic.id });

  const moreChip = (l) => ({ label: persona.CHIPS.more[l], text: persona.CHIPS.more[l] });
  const journeyChip = (l) => ({ label: persona.CHIPS.journey[l], route: "#journey" });
  const cardChip = (card, l) => ({ label: chipOf(card, l), cardId: card.id });

  // The step that closes an answer. An answer about Jordan's programme asks where care is received, once: when
  // that was the previous step and no place has been given, an ordinary step follows instead.
  function stepFor(key, l, country, t, jordan) {
    let note = jordan ? persona.jordanNote(l, country) : "";
    if (note && !country && note === t.step) note = "";
    return { nextStep: note || persona.nextStep(l, key, t.step), askCountry: !!note && !country };
  }

  // A reviewed answer with the buttons that keep the talk going: more detail, a related question, the full topic.
  function cardAnswer(card, l, country, t) {
    const base = fromCard(card, l, country);
    const a = { ...base, units: ["card:" + card.id], last: { type: "card", id: card.id } };
    if (!smart) return a;
    const said = { said: new Set([...t.said, "card:" + card.id]), about: t.about };
    const next = nextCard(card, l, said);
    const chips = [];
    if (next.length) chips.push(moreChip(l));
    for (const c of next.slice(1, 3)) chips.push(cardChip(c, l));
    if (chips.length < 2 && next.length === 1) for (const f of base.followUps) if (f.cardId !== next[0].id && chips.length < 3) chips.push(f);
    // an answer about a child, or a talk about a child, leans towards the child-care shelf when a topic there fits
    const care = card.module === "children" || t.about === "child" ? topicFor(card, l, "children") : null;
    const topic = card.module === "children" ? null : care || topicFor(card, l);
    if (card.module === "children") {
      if (care) {
        chips.length = Math.min(chips.length, 2);
        chips.push(fullTopicChip(care, l));
      }
      chips.push(journeyChip(l));
    } else if (topic) chips.push(fullTopicChip(topic, l));
    a.followUps = chips.length ? chips.slice(0, 4) : base.followUps;
    Object.assign(a, stepFor(card.module || "default", l, country, t, mentionsJordan(card)));
    return a;
  }

  // Two answers in one turn, joined by a short phrase. Both keep their sources.
  function join(first, second, key, l) {
    const phrase = persona.link(key, l, "", first.text);
    const chips = [];
    const seen = new Set();
    for (const f of [...(first.followUps || []).slice(0, 2), ...(second.followUps || []), ...(first.followUps || []).slice(2)]) {
      const id = f.cardId || f.topicId || f.route || f.label;
      if (seen.has(id) || (f.cardId && [...first.cardIds, ...second.cardIds].includes(f.cardId))) continue;
      seen.add(id);
      chips.push(f);
    }
    return {
      ...first,
      text: first.text + "\n\n" + phrase + "\n" + second.text,
      cardIds: uniq([...first.cardIds, ...second.cardIds]),
      topicIds: uniq([...first.topicIds, ...second.topicIds]),
      sources: uniq([...first.sources, ...second.sources]),
      pending: !!(first.pending || second.pending),
      arDraft: !!(first.arDraft || second.arDraft),
      followUps: chips.slice(0, 4),
      units: [...(first.units || []), ...(second.units || [])],
      clipId: null
    };
  }

  /* rumour corrections */

  const say = (pair, l) => String((pair && pair[l]) || "").trim();
  const rumourChip = (item, l) => ({ label: persona.rumourChip(l, say(item.statement, l)), rumourId: item.id });

  // The correction of one rumour-or-fact item, in the campaign's order: the fact first; then the rumour, labelled
  // as a rumour; then why it is wrong; then the fact again in a few words; then one step. Every sentence is the
  // item's own; persona.js gives only the framing words. A statement that is true is confirmed as a fact, and one
  // that is partly true says what holds and what does not.
  // An older vaccine statement has no text of its own: the reviewed answer it is tied to is its correction, whole.
  function correctionAnswer(item, lang, country, t, given = null) {
    const l = pick(lang);
    const card = item.cardId ? cards.get(item.cardId) : null;
    const topic = item.topicId ? topics.get(item.topicId) : null;
    const statement = say(item.statement, l);
    if (item.fromCard && card) {
      const base = given || cardAnswer(card, l, country, t);
      // a sentence that belongs to the answer alone (a question back to the reader) is left out of the correction;
      // the fact again in one plain sentence closes it, when the statement has one
      let fact = base.text;
      for (const cut of (item.trim && item.trim[l]) || []) fact = fact.split(cut).join("");
      fact = fact.replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
      const brief = say(item.brief, l);
      return {
        ...base,
        text: persona.correction(item.verdict, l, { statement, fact, brief }),
        rumour: { id: item.id, group: item.group, verdict: item.verdict, statement, fact, why: "", step: "" },
        clipId: null,
        units: [...(base.units || []), "rumour:" + item.id]
      };
    }
    const fact = say(item.fact, l);
    const why = say(item.why, l);
    const step = say(item.step, l);
    const chips = [];
    if (card && chipOf(card, l)) chips.push(cardChip(card, l));
    // one more correction on the same subject, when there is one that was not given yet
    const sameSubject = (other) => (item.topicId ? other.topicId === item.topicId : other.group === item.group);
    const other = [...rumourItems.values()].find((r) => r.id !== item.id && !r.fromCard && sameSubject(r) && !t.said.has("rumour:" + r.id) && say(r.statement, l));
    if (other) chips.push(rumourChip(other, l));
    if (topic) chips.push(fullTopicChip(topic, l));
    return {
      kind: "answer",
      text: persona.correction(item.verdict, l, { statement, fact, why, brief: sentences(fact)[0] || fact }),
      rumour: { id: item.id, group: item.group, verdict: item.verdict, statement, fact, why, step },
      cardIds: [],
      topicIds: [],
      linked: { cardIds: card ? [card.id] : [], topicIds: topic ? [topic.id] : [] },
      sources: uniq(item.src).filter(known),
      pending: !!item.pending,
      followUps: chips,
      nextStep: step ? `${persona.STEP_OPENING[l]} ${step}` : persona.nextStep(l, "default", t.step),
      askCountry: false,
      clipId: null,
      urgency: "routine",
      units: ["rumour:" + item.id],
      last: topic ? { type: "topic", id: topic.id, sectionKey: null } : card ? { type: "card", id: card.id } : null
    };
  }

  // The rumour-or-fact item a typed sentence states ("is it true that…", «سمعت أن…», or the claim itself), when it
  // fits clearly better than any reviewed answer or topic. A reviewed vaccine answer that fits equally well wins.
  function rumourMatch(text, l) {
    if (!rumourItems.size || !retrieval?.best || !index) return null;
    let hit = null;
    try {
      hit = retrieval.best(index, text, { lang: l, rumours: true });
    } catch {
      hit = null;
    }
    return hit && hit.type === "rumour" && hit.rumour && hit.confident && rumourItems.has(hit.rumour.id) ? hit : null;
  }

  // The older vaccine statement a question states, when its reviewed answer is the one being given.
  function statedAbout(card, text, l) {
    if (!rumourItems.size || !retrieval?.search || !index) return null;
    let found = [];
    try {
      found = retrieval.search(index, text, { lang: l, rumours: true, limit: 8 }) || [];
    } catch {
      found = [];
    }
    const hit = found.find((r) => r.type === "rumour" && r.rumour?.fromCard && r.rumour.cardId === card.id);
    return hit ? hit.rumour : null;
  }

  /* related films and rumours under an answer */

  // The page hands over its list of films when it has loaded: the module of videos.js or its items.
  function setVideos(list) {
    const items = Array.isArray(list) ? list : Array.isArray(list?.items) ? list.items : [];
    films = items.filter((v) => v && v.id && v.reviewed === true);
  }
  function filmFor(cardIds, topicIds, l) {
    const fits = films.filter((v) => (v.cards || []).some((id) => cardIds.includes(id)) || (v.topics || []).some((id) => topicIds.includes(id)));
    return fits.find((v) => v.lang === l || v.lang === "both") || fits[0] || null;
  }

  // The buttons under an answer: its own, then the related rumour-or-fact items (those tied to the topic or the
  // answer just given) and at most one related reviewed film. Never more than four in all.
  function followUps(ans, lang, t = null, about = "") {
    const l = pick(lang);
    const base = (ans?.followUps || []).slice();
    if (!ans || ans.small || ans.kind === "bridge") return base;
    const cardIds = uniq(ans.linked?.cardIds || ans.cardIds);
    const topicIds = uniq(ans.linked?.topicIds || ans.topicIds);
    if (!cardIds.length && !topicIds.length) return base;
    const said = t?.said || new Set();
    const extras = [];
    if (!ans.rumour) {
      for (const item of rumourItems.values()) {
        if (extras.length >= 2) break;
        if (item.fromCard || said.has("rumour:" + item.id) || !say(item.statement, l)) continue;
        const ofTopic = !!item.topicId && topicIds.includes(item.topicId);
        const ofCard = !!item.cardId && cardIds.includes(item.cardId) && !extras.length;
        if (ofTopic || ofCard) extras.push(rumourChip(item, l));
      }
    }
    const film = filmFor(cardIds, topicIds, l);
    if (film) {
      extras.length = Math.min(extras.length, 1);
      extras.push({ label: l === "ar" && about === "pregnant" ? persona.CHIPS.video.arFeminine : persona.CHIPS.video[l], videoId: film.id });
    }
    if (!extras.length) return base;
    // room is made from the middle: the first button ("more detail") and the last (the full topic) stay
    const room = 4 - extras.length;
    while (base.length > room && base.length > 1) base.splice(base.length - 2, 1);
    return [...base.slice(0, room), ...extras];
  }

  /* health topics */

  const pointUnit = (topic, section, i) => `topic:${topic.id}#${section.key}#${i}`;
  const unsaidPoints = (topic, section, t) => (section?.points || []).map((p, i) => ({ p, i })).filter(({ i }) => !t.said.has(pointUnit(topic, section, i)));

  function topicChips(topic, section, l, t, shown) {
    const chips = [];
    const after = { said: new Set([...t.said, ...shown]) };
    const left = (topic.sections || []).some((s) => unsaidPoints(topic, s, after).length > 0);
    if (left) chips.push(moreChip(l));
    const other = (topic.sections || []).find((s) => s.key !== section?.key && s.title?.[l] && unsaidPoints(topic, s, after).length === (s.points || []).length);
    if (other) chips.push({ label: other.title[l], topicId: topic.id, sectionKey: other.key, text: other.title[l] });
    chips.push({ label: `${persona.TOPIC_LABEL[l]}: ${topic.title?.[l] || topic.id}`, topicId: topic.id, route: "#topic-" + topic.id });
    return chips;
  }

  function topicLines(topic, section, picked, l, t, { summary = true, heading = true } = {}) {
    const lines = [];
    if (summary && !t.said.has("topic:" + topic.id) && topic.summary?.[l]) lines.push(topic.summary[l]);
    if (heading && section?.title?.[l]) lines.push(section.title[l]);
    for (const { p } of picked) lines.push(p[l] || "");
    const srcs = uniq(picked.flatMap(({ p }) => p.src || []));
    const units = ["topic:" + topic.id, ...picked.map(({ i }) => pointUnit(topic, section, i))];
    return {
      kind: "answer",
      text: lines.filter(Boolean).join("\n"),
      cardIds: [],
      topicIds: [topic.id],
      sectionKey: section?.key || null,
      sources: srcs.length ? srcs : uniq((topic.sources || []).map((s) => (typeof s === "string" ? s : s.id))),
      pending: pendingHealth(),
      followUps: topicChips(topic, section, l, t, units),
      nextStep: persona.nextStep(l, "topic", t.step),
      askCountry: false,
      clipId: null,
      urgency: "routine",
      units,
      last: { type: "topic", id: topic.id, sectionKey: section?.key || null }
    };
  }

  // The part of a topic a question asks for, read from a few plain words ("symptoms", "medicines", "when to see a doctor").
  const SECTION_WORDS = {
    signs: { en: /\b(signs?|symptoms?|look like|feel like)\b/, ar: /(اعراض|علامات|اعراضه|اعراضها|علاماته|علاماتها)/ },
    medicines: { en: /\b(medicines?|medications?|drugs?|treatments?|pills?|tablets?|painkillers?)\b/, ar: /(دواء|الدوا|ادويه|علاج|حبوب|مسكن|مسكنات)/ },
    care: { en: /\b(helps?|at home|home care|relief|ease|look after)\b/, ar: /(يساعد|بيساعد|في البيت|بالبيت|تخفيف|اخفف|العنايه)/ },
    doctor: { en: /\b(see (a|the|my) doctor|get checked|go to the (doctor|clinic)|when to (see|go|call))\b/, ar: /(اراجع|مراجعه الطبيب|اروح عالدكتور|اروح للدكتور|متي اذهب|ازور الطبيب)/ },
    urgent: { en: /\b(urgent|emergency|danger signs?|dangerous)\b/, ar: /(طواري|طوارئ|علامات الخطر|خطيره|عاجل)/ },
    risk: { en: /\b(at risk|complications?|who gets)\b/, ar: /(مضاعفات|الاكثر عرضه|عرضه)/ },
    prevent: { en: /\b(prevent\w*|avoid\w*)\b/, ar: /(وقايه|الوقايه|اتجنب|تجنب)/ },
    spread: { en: /\b(spreads?|contagious|catch it|pass(es)? on)\b/, ar: /(ينتقل|تنتقل|معدي|معديه|العدوي)/ },
    vaccine: { en: /\b(vaccin\w*|shots?|jabs?)\b/, ar: /(مطعوم|مطاعيم|لقاح|تطعيم)/ }
  };
  function askedSection(topic, text, l) {
    const s = flat(text, l);
    for (const [key, words] of Object.entries(SECTION_WORDS)) {
      if (!words[l].test(s)) continue;
      const section = (topic.sections || []).find((x) => x.key === key);
      if (section) return section;
    }
    return null;
  }

  // A health-library answer to a typed question: the two or three points of the section that speak to it.
  function topicAnswer(topic, section, text, l, t) {
    const s = section && section.points ? section : sectionOf(topic, typeof section === "string" ? section : section?.key);
    const query = new Set(termsOf(text, l));
    const all = (s?.points || []).map((p, i) => {
      let score = 0;
      for (const term of new Set(termsOf(p[l] || "", l))) if (query.has(term)) score += term.startsWith("zz") ? 1 : 1.5;
      return { p, i, score };
    });
    let picked = all.filter((x) => x.score > 0 && !t.said.has(pointUnit(topic, s, x.i))).sort((a, b) => b.score - a.score).slice(0, 3);
    if (picked.length < 2) picked = unsaidPoints(topic, s, t).slice(0, 3);
    if (!picked.length) picked = all.slice(0, 3);
    picked.sort((a, b) => a.i - b.i);
    return topicLines(topic, s, picked, l, t);
  }

  // A library button: the summary, then the section's first four points, and the thread takes note of it.
  function topicButton(topic, sectionKey, l, t) {
    const section = sectionOf(topic, sectionKey);
    const first = (section?.points || []).slice(0, 4).map((p, i) => ({ p, i }));
    // the summary is given once in a conversation; a later button of the same topic goes straight to its section
    if (smart && first.length) return topicLines(topic, section, first, l, t);
    const base = fromTopic(topic, sectionKey, l);
    return { ...base, units: ["topic:" + topic.id, ...first.map(({ i }) => pointUnit(topic, section, i))], last: { type: "topic", id: topic.id, sectionKey: section?.key || null } };
  }

  /* the childhood visits and the vaccines they list */

  const visitById = (id) => visits.find((v) => v.id === id) || null;
  const vaccineById = (id) => vaccines.find((v) => v.id === id) || null;
  const draftAr = (item, l) => l === "ar" && !!(item?.arDraft || schedule.arDraft);
  const SAME_AS_BEFORE = /\bsame (antigens|vaccines)\b/i;
  const earlierVisit = (v) => visits[visits.indexOf(v) - 1] || null;
  const laterVisit = (v) => visits[visits.indexOf(v) + 1] || null;

  // The vaccines a visit lists, read from the table's own English wording. A sentence about a later appointment is
  // not counted, and a visit that repeats the one before it takes that one's list.
  const NAMED_IN = { bcg: /\bBCG\b/, polio: /\b(IPV|OPV)\b|polio/i, dtp: /diphtheria|tetanus|pertussis/i, hib: /\bHib\b/, hepatitis: /hepatitis/i, rota: /rotavirus/i, mmr: /\bMMR\b|measles/i, pcv: /\bPCV\b|pneumococcal/i, varicella: /varicella|chickenpox/i };
  function vaccinesAt(visit) {
    let text = sentences(visit.text?.en || "").filter((s) => !/\blater\b/i.test(s)).join(" ");
    if (SAME_AS_BEFORE.test(text) && earlierVisit(visit)) text += " " + (earlierVisit(visit).text?.en || "");
    return vaccines.filter((v) => NAMED_IN[v.id] && NAMED_IN[v.id].test(text));
  }

  const NAMED = {
    en: { bcg: /\bbcg\b|tuberculosis|\btb\b/, polio: /polio|\bipv\b|\bopv\b/, dtp: /diphtheria|tetanus|pertussis|whooping|\bdtp\b|\bdtap\b|\btdap\b/, hib: /\bhib\b|haemophilus/, hepatitis: /hepatitis/, rota: /rota/, mmr: /\bmmr\b|measles|mumps|rubella/, pcv: /\bpcv\b|pneumococc/, varicella: /varicella|chicken ?pox/ },
    ar: { bcg: /السل|bcg/, polio: /شلل/, dtp: /دفتيريا|خناق|كزاز|ديكي/, hib: /مستدميه|hib/, hepatitis: /التهاب الكبد|الكبد الوبايي/, rota: /روتا/, mmr: /حصبه|نكاف|mmr|الثلاثي الفيروسي/, pcv: /مكورات|pcv/, varicella: /جدري/ }
  };
  function vaccineNamed(text, l) {
    const s = flat(text, l);
    return vaccines.find((v) => NAMED[l][v.id] && NAMED[l][v.id].test(s)) || null;
  }

  function caveat(l) {
    const full = schedule.caution?.[l] || "";
    const want = l === "ar" ? /مورخ|المرجع/ : /\bdated\b|\bgovern/;
    const kept = sentences(full).filter((s) => want.test(l === "ar" ? normalizeAr(s) : s));
    return kept.length ? kept.join(" ") : full;
  }
  const bringItem = () => (kb?.visit?.groups || []).flatMap((g) => g.items || []).find((item) => item.id === "bring-record") || null;

  function visitText(v, l) {
    const lines = [v.text?.[l] || ""];
    const before = earlierVisit(v);
    if (SAME_AS_BEFORE.test(v.text?.en || "") && before) lines.push(persona.visitLine("before", l, before.age?.[l]), before.text?.[l] || "");
    return lines;
  }

  // The answer for an age: the visit given at that age, or the latest visit already due and the one that follows,
  // then what to bring and the table's own caution.
  function visitAnswer(around, l, country, t) {
    const { at = null, last = null, next = null } = around || {};
    const shown = at ? [at] : [last, next].filter(Boolean);
    if (!shown.length) return null;
    const lines = [];
    if (at) lines.push(...visitText(at, l));
    else {
      if (last) lines.push(persona.visitLine("last", l, last.age?.[l]), ...visitText(last, l));
      if (next) lines.push(persona.visitLine("next", l, next.age?.[l]), ...visitText(next, l));
    }
    const bring = bringItem();
    if (bring?.[l]) lines.push(persona.link("bring", l) + " " + bring[l]);
    const note = caveat(l);
    if (note) lines.push(note);
    const main = at || last || next;
    const related = uniq(shown.flatMap((v) => v.cardIds || [])).map((id) => cards.get(id)).filter((c) => c && chipOf(c, l) && !t.said.has("card:" + c.id));
    return {
      kind: "answer",
      title: persona.visitLine("title", l, shown.map((v) => v.age?.[l]).join(l === "ar" ? "، ثم " : ", then ")),
      text: lines.filter(Boolean).join("\n"),
      cardIds: [],
      topicIds: [],
      sources: uniq([...shown.flatMap((v) => v.sources || []), ...(schedule.caution?.sources || []), ...(bring?.sources || [])]).filter(known),
      pending: false,
      arDraft: shown.some((v) => draftAr(v, l)),
      followUps: [{ label: persona.CHIPS.protects[l], text: persona.CHIPS.protects[l] }, ...related.slice(0, 2).map((c) => cardChip(c, l)), journeyChip(l)],
      ...stepFor("visit", l, country, t, true),
      clipId: null,
      urgency: "routine",
      units: shown.map((v) => "visit:" + v.id),
      last: { type: "visit", id: main.id, also: shown.filter((v) => v !== main).map((v) => v.id) }
    };
  }

  // The first sentences of a vaccine's entry, up to about two lines.
  function opening(text) {
    const out = [];
    let size = 0;
    for (const s of sentences(text)) {
      if (out.length && size + s.length > 200) break;
      out.push(s);
      size += s.length;
    }
    return out.join(" ");
  }

  // What the vaccines of a visit protect against, each line in the table's own words.
  function protectsAnswer(ids, l, country, t) {
    const shown = ids.map(visitById).filter(Boolean);
    const list = uniq(shown.flatMap((v) => vaccinesAt(v)));
    if (!list.length) return null;
    const lines = [persona.link("protects", l)];
    for (const v of list) lines.push(`${v.name?.[l] || ""}: ${opening(v.text?.[l] || "")}`);
    return {
      kind: "answer",
      title: persona.visitLine("title", l, shown.map((v) => v.age?.[l]).join(l === "ar" ? "، ثم " : ", then ")),
      text: lines.join("\n"),
      cardIds: [],
      topicIds: [],
      sources: uniq(list.flatMap((v) => v.sources || [])).filter(known),
      pending: false,
      arDraft: list.some((v) => draftAr(v, l)),
      followUps: [moreChip(l), journeyChip(l)],
      ...stepFor("children", l, country, t, false),
      clipId: null,
      urgency: "routine",
      units: shown.map((v) => "protects:" + v.id),
      last: null
    };
  }

  function cautionAnswer(visit, l, country, t) {
    const text = schedule.caution?.[l] || "";
    if (!text) return null;
    const related = (visit.cardIds || []).map((id) => cards.get(id)).filter((c) => c && chipOf(c, l) && !t.said.has("card:" + c.id));
    return {
      kind: "answer",
      text,
      cardIds: [],
      topicIds: [],
      sources: uniq(schedule.caution.sources || []).filter(known),
      pending: false,
      arDraft: draftAr(schedule.caution, l),
      followUps: [...related.slice(0, 2).map((c) => cardChip(c, l)), journeyChip(l)],
      ...stepFor("visit", l, country, t, false),
      clipId: null,
      urgency: "routine",
      units: ["caution:" + visit.id],
      last: null
    };
  }

  // One vaccine from the "what each vaccine protects against" table.
  function vaccineAnswer(v, l, country, t) {
    const related = (v.cardIds || []).map((id) => cards.get(id)).filter((c) => c && chipOf(c, l));
    const listed = visits.some((visit) => vaccinesAt(visit).includes(v));
    return {
      kind: "answer",
      title: v.name?.[l] || "",
      text: v.text?.[l] || "",
      cardIds: [],
      topicIds: [],
      sources: uniq(v.sources || []).filter(known),
      pending: false,
      arDraft: draftAr(v, l),
      followUps: [...(listed ? [{ label: persona.CHIPS.when[l], text: persona.CHIPS.when[l] }] : []), ...related.slice(0, 2).map((c) => cardChip(c, l)), journeyChip(l)],
      ...stepFor("children", l, country, t, false),
      clipId: null,
      urgency: "routine",
      units: ["vaccine:" + v.id],
      last: { type: "vaccine", id: v.id }
    };
  }

  // The visits of Jordan's table that list a vaccine, with the table's caution.
  function listedAnswer(v, l, country, t) {
    const at = visits.filter((visit) => vaccinesAt(visit).includes(v));
    if (!at.length) return null;
    const lines = [persona.link("listed", l), at.map((visit) => visit.age?.[l]).join(l === "ar" ? "، " : ", ") + ".", caveat(l)];
    return {
      kind: "answer",
      title: v.name?.[l] || "",
      text: lines.filter(Boolean).join("\n"),
      cardIds: [],
      topicIds: [],
      sources: uniq([...at.flatMap((visit) => visit.sources || []), ...(schedule.caution?.sources || [])]).filter(known),
      pending: false,
      arDraft: at.some((visit) => draftAr(visit, l)),
      followUps: [journeyChip(l)],
      ...stepFor("visit", l, country, t, true),
      clipId: null,
      urgency: "routine",
      units: ["listed:" + v.id],
      last: { type: "vaccine", id: v.id }
    };
  }

  // The schedule vaccine a reviewed answer is about, when the table links the two.
  const vaccineOfCard = (card) => vaccines.find((v) => (v.cardIds || []).includes(card.id)) || null;

  // The first reviewed answer of a life stage that has not been given yet, with the others as buttons.
  function stageAnswer(id, l, country, t) {
    const stage = (schedule.lifeStages || []).find((s) => s.id === id);
    const list = (stage?.cardIds || []).map((cid) => cards.get(cid)).filter((c) => c && chipOf(c, l));
    const first = list.find((c) => !t.said.has("card:" + c.id));
    if (!first) return null;
    const a = cardAnswer(first, l, country, t);
    return { ...a, title: stage.title?.[l] || "", followUps: [...list.filter((c) => c !== first).slice(0, 3).map((c) => cardChip(c, l)), moreChip(l)].slice(0, 4) };
  }

  /* small talk and the things Dr Salma does not do */

  function smallAnswer(kind, text, l, t, about) {
    const opens = ["greeting", "salam", "how", "who", "can", "real", "tech"].includes(kind);
    return {
      kind: "answer",
      small: kind,
      text: persona.smallReply(kind, l, t.small, text),
      cardIds: [],
      topicIds: [],
      sources: [],
      pending: false,
      followUps: opens ? starters(l, about, 4).slice(0, 4) : kind === "bye" ? [{ label: persona.VISIT_LABEL[l], route: "#visit" }] : [],
      nextStep: null,
      askCountry: false,
      clipId: null,
      urgency: "routine",
      units: [],
      last: null
    };
  }

  const nearChips = (text, l, max = 3, about = "") => nearest(text, l, max, about);

  // A request for a diagnosis, a personal dose or a treatment decision: what she cannot do, what she can, and where to go.
  function limitAnswer(kind, text, l, country, t) {
    const r = persona.limitReply(kind, l, country, false);
    return {
      kind: "answer",
      small: "limit",
      text: r.text,
      cardIds: [],
      topicIds: [],
      sources: uniq(r.sources).filter(known),
      pending: false,
      followUps: nearChips(text, l, 3, t.about),
      nextStep: persona.nextStep(l, "limit", t.step),
      askCountry: false,
      clipId: null,
      urgency: "routine",
      units: [],
      last: null
    };
  }

  function bridgeAnswer(text, l, country, t) {
    const b = bridge({ text, lang: l, country, about: t.about });
    return { ...b, nextStep: persona.nextStep(l, "bridge", t.step), units: [], last: null };
  }

  // Said when more was asked and everything reviewed on the point has been given.
  function noMoreAnswer(l, country, t, sources, chips) {
    return {
      kind: "bridge",
      text: persona.noMore(l),
      cardIds: [],
      topicIds: [],
      sources: uniq(sources).filter(known),
      pending: false,
      followUps: (chips || []).slice(0, 3),
      nextStep: persona.nextStep(l, "bridge", t.step),
      askCountry: false,
      clipId: null,
      urgency: "routine",
      units: [],
      last: null
    };
  }

  /* follow-ups that lean on the thread */

  const BROAD_SUBJECT = { ar: "مطاعيم الأطفال", en: "childhood vaccines" };
  function subjectOf(last, l) {
    if (!last) return "";
    if (last.type === "card") return chipOf(cards.get(last.id), l) || "";
    if (last.type === "topic") return topics.get(last.id)?.title?.[l] || "";
    if (last.type === "vaccine") return vaccineById(last.id)?.name?.[l] || "";
    return BROAD_SUBJECT[l];
  }

  const LINK_WORD = /^(و?هل|طيب|كمان|ايضا|وماذا|ماذا|about|what|also|and)$/;
  // The reviewed answer that continues the thread: it must stay on the subject, say something the message asks
  // for, and not repeat what was already given.
  function followSearch(subject, text, l, t, skip = []) {
    const named = namedIdeas(subject, l);
    const base = new Set(named.length ? named : subjectOfText(subject, l));
    const own = (term) => !LINK_WORD.test(term);
    const asked = new Set(subjectOfText(text, l).filter(own));
    const any = new Set(termsOf(text, l).filter(own));
    const need = asked.size ? asked : any;
    const onTopic = t.last?.type === "topic";
    // on a vaccine thread a reviewed vaccine answer is tried before a health topic
    const found = search(subject + " " + text, l, { limit: 8 });
    const ordered = onTopic ? found : [...found.filter((r) => r.card), ...found.filter((r) => !r.card)];
    for (const r of ordered) {
      if (r.strong < 1 || r.coverage < 0.3) continue;
      if (skip.includes(unitOf(r))) continue;
      if (r.card && t.said.has("card:" + r.card.id)) continue;
      if (r.topic && r.section && !unsaidPoints(r.topic, r.section, t).length) continue;
      const hits = new Set(r.hits);
      const kept = [...base].filter((term) => hits.has(term)).length;
      // a health topic takes over a thread only when it covers the whole subject of that thread
      if (base.size && kept < (r.topic && !onTopic ? base.size : Math.ceil(base.size / 2))) continue;
      if (need.size && ![...need].some((term) => hits.has(term))) continue;
      return r;
    }
    return null;
  }

  const answerOf = (r, text, l, country, t) => (r.card ? cardAnswer(r.card, l, country, t) : topicAnswer(r.topic, r.section, text, l, t));

  // "More detail" on whatever the talk is on.
  function moreAnswer(t, l, country) {
    const last = t.last;
    if (!last) return null;
    if (last.type === "topic") {
      const topic = topics.get(last.id);
      if (!topic) return null;
      const order = [sectionOf(topic, last.sectionKey), ...(topic.sections || [])].filter(Boolean);
      for (const section of order) {
        const left = unsaidPoints(topic, section, t);
        if (left.length) return topicLines(topic, section, left.slice(0, 3), l, t, { summary: false });
      }
      const srcs = (topic.sources || []).map((s) => (typeof s === "string" ? s : s.id));
      return noMoreAnswer(l, country, t, srcs, [{ label: `${persona.TOPIC_LABEL[l]}: ${topic.title?.[l] || topic.id}`, topicId: topic.id, route: "#topic-" + topic.id }]);
    }
    if (last.type === "visit") {
      const visit = visitById(last.id);
      if (!visit) return null;
      const ids = [last.id, ...(last.also || [])];
      if (!t.said.has("protects:" + last.id)) {
        const a = protectsAnswer(ids, l, country, t);
        if (a) return a;
      }
      if (!t.said.has("caution:" + last.id)) {
        const a = cautionAnswer(visit, l, country, t);
        if (a) return a;
      }
      const card = (visit.cardIds || []).map((id) => cards.get(id)).find((c) => c && !t.said.has("card:" + c.id));
      if (card) return { ...cardAnswer(card, l, country, t), lead: persona.link("related", l, t.lead, card.id), last: null };
      return noMoreAnswer(l, country, t, visit.sources, [journeyChip(l)]);
    }
    if (last.type === "vaccine") {
      const v = vaccineById(last.id);
      if (!v) return null;
      if (!t.said.has("vaccine:" + v.id)) return vaccineAnswer(v, l, country, t);
      const card = (v.cardIds || []).map((id) => cards.get(id)).find((c) => c && !t.said.has("card:" + c.id));
      if (card) return { ...cardAnswer(card, l, country, t), lead: persona.link("related", l, t.lead, card.id), last: null };
      if (!t.said.has("listed:" + v.id)) {
        const a = listedAnswer(v, l, country, t);
        if (a) return a;
      }
      return noMoreAnswer(l, country, t, v.sources, [journeyChip(l)]);
    }
    const card = cards.get(last.id);
    if (!card) return null;
    const next = nextCard(card, l, t);
    // the thread stays on the answer the person asked about, so that "more" walks through its neighbours in turn
    if (next.length) return { ...cardAnswer(next[0], l, country, t), lead: persona.link("related", l, t.lead, next[0].id), last: null };
    const topic = topicFor(card, l);
    return noMoreAnswer(l, country, t, card.sources, topic ? [{ label: `${persona.TOPIC_LABEL[l]}: ${topic.title[l]}`, topicId: topic.id, route: "#topic-" + topic.id }] : related(card, l, 2));
  }

  // After a visit answer, "is it safe?" and "any side effects?" are about childhood vaccines in general.
  const VISIT_ASK = { safe: { tag: "safety", modules: ["children"] }, side: { tag: "side-effects", modules: ["after", "children"] } };

  function followUp(t, text, l, country) {
    if (!t.last) return null;
    const subject = subjectOf(t.last, l);
    const f = resolveFollowUp(text, [], l, { subject });
    const last = t.last;
    if (!f.elliptical) {
      // a question that names no subject of its own and asks for a part of the topic the talk is on
      const topic = last.type === "topic" ? topics.get(last.id) : null;
      const section = topic && !namedIdeas(text, l).length ? askedSection(topic, text, l) : null;
      return section && unsaidPoints(topic, section, t).length ? topicAnswer(topic, section, text, l, t) : null;
    }
    if (f.intent === "more") return moreAnswer(t, l, country);
    if (last.type === "visit") {
      const visit = visitById(last.id);
      if (visit && f.intent === "protect") return protectsAnswer([last.id, ...(last.also || [])], l, country, t) || moreAnswer(t, l, country);
      if (visit && f.intent === "when") {
        const next = laterVisit(visit);
        if (next) return visitAnswer({ at: next }, l, country, t);
      }
    }
    if (last.type === "visit" && VISIT_ASK[f.intent]) {
      const { tag, modules } = VISIT_ASK[f.intent];
      const fits = [...cards.values()].filter((c) => tagsOf(c).includes(tag) && modules.includes(c.module) && !c.rumour && !t.said.has("card:" + c.id));
      fits.sort((x, y) => tagsOf(x).length - tagsOf(y).length);
      if (fits.length) return { ...cardAnswer(fits[0], l, country, t), last: null };
    }
    const vaccine = last.type === "vaccine" ? vaccineById(last.id) : last.type === "card" ? vaccineOfCard(cards.get(last.id)) : null;
    if (vaccine && f.intent === "when") {
      const a = !t.said.has("listed:" + vaccine.id) && listedAnswer(vaccine, l, country, t);
      if (a) return last.type === "card" ? { ...a, last: null } : a;
    }
    if (vaccine && f.intent === "protect" && !t.said.has("vaccine:" + vaccine.id)) {
      const a = vaccineAnswer(vaccine, l, country, t);
      return last.type === "card" ? { ...a, last: null } : a;
    }
    if (last.type === "topic" && topics.get(last.id)) {
      const topic = topics.get(last.id);
      const section = askedSection(topic, text, l);
      if (section && unsaidPoints(topic, section, t).length) return topicAnswer(topic, section, text, l, t);
    }
    // a bare "why?" asks for nothing new: it is answered from what lies closest to the answer just given
    const fresh = termsOf(text, l).filter((term) => !LINK_WORD.test(term));
    const hit = fresh.length ? followSearch(subject, text, l, t) : null;
    if (hit) return answerOf(hit, subject + " " + text, l, country, t);
    // nothing new fits: a bare "why?" or "is it safe?" is answered from what lies closest to the thread
    if (["why", "safe", "side"].includes(f.intent) || !fresh.length) return moreAnswer(t, l, country);
    // anything else that leans on the thread and has no reviewed answer gets the honest bridge, with the
    // closest questions on the same subject
    return bridgeAnswer(subject + " " + text, l, country, t);
  }

  /* the visits by age, and the vaccines of a life stage */

  const SCHEDULE_WORD = {
    en: /\b(vaccin\w*|shots?|jabs?|immuni[sz]ations?|schedule|due|visit|doses?|injections?)\b/,
    ar: /(مطعوم|مطاعيم|لقاح|لقاحات|تطعيم|تطعيمات|طعم|طعوم|جدول|زياره|جرعه|جرعات|ابره|ابر)/
  };
  const WHICH = {
    en: /\b(which|what) (vaccines?|vaccinations?|shots?|jabs?|immuni[sz]ations?)\b|\bvaccin\w* schedule\b|\bschedule of vaccin\w*\b|\b(need|needs|due for) (any |some )?(vaccines?|vaccinations?|shots?|jabs?)\b|\bwhat(s| is) (due|next)\b/,
    ar: /(ما|شو|اي|ايش|ماهي) (هي )?(ال)?(مطاعيم|لقاحات|تطعيمات|طعوم)|(مطاعيم|لقاحات|تطعيمات)(ه|ها|ي|هم)? (ال)?(مطلوبه|لازمه|مستحقه|جايه|قادمه)|جدول (ال)?(مطاعيم|تطعيم|لقاحات)|شو (مطاعيم|مطاعيمه|مطاعيمها|لازم ياخذ|لازم تاخذ)/
  };

  function scheduleAnswer(text, l, country, t, whole, about) {
    const s = flat(text, l);
    const ideas = namedIdeas(text, l);
    const topical = ideas.filter((term) => term !== "zzschool");
    const age = readAge(text, l);
    const young = age && age.months / 12 < CHILD_YEARS ? age : null;
    const onSchedule = SCHEDULE_WORD[l].test(s) || t.last?.type === "visit" || t.awaiting === "age";
    if (young && onSchedule && !topical.length) return visitAnswer(retrieval.visitsForAge(kb, young.months), l, country, t);
    if (t.awaiting === "age" && !topical.length) {
      const bare = readAge(l === "ar" ? "عمره " + text : "my child is " + text + " old", l);
      if (bare && bare.months / 12 < CHILD_YEARS) return { ...visitAnswer(retrieval.visitsForAge(kb, bare.months), l, country, t), age: { months: bare.months, kind: bare.kind } };
    }
    if (!WHICH[l].test(s)) return null;
    const others = topical.filter((term) => term !== "zzpregnant");
    if (others.length) return null;
    const elder = WHO[l].elder.test(s) || (age && age.months / 12 >= ELDER_YEARS);
    const pregnant = topical.includes("zzpregnant") || WHO[l].pregnant.test(s);
    const child = WHO[l].child.test(s) || /\b(baby|child|kid|toddler|newborn|infant)\b|(طفل|رضيع|مولود|اطفال)/.test(s);
    // the person named in the message decides; who the talk has been about so far only when nothing surer fits
    if (!elder && !pregnant && !child && whole && whole.confident) return null;
    const who = elder ? "elder" : pregnant ? "pregnant" : child ? "child" : about;
    if (who === "elder") return stageAnswer("later-life", l, country, t);
    if (who === "pregnant") return stageAnswer("pregnancy", l, country, t);
    if (who !== "child") return null;
    if (t.age) return visitAnswer(retrieval.visitsForAge(kb, t.age.months), l, country, t);
    // the age decides the visit: one short question, with the visits themselves as the options
    return {
      ...bridgeAnswer(text, l, country, t),
      awaiting: "age",
      clarify: { question: persona.ageQuestion(l), options: visits.filter((v) => v.age?.[l]).map((v) => ({ label: v.age[l], value: v.age[l], visitId: v.id, composed: true })) }
    };
  }

  /* two questions in one message */

  const SPLIT = {
    en: /\s*[,;]\s*(?:and|also|plus)\s+(?=\S)|\s+and also\s+|[?.!]\s+(?:and\s+|also\s+)?(?=\S)/i,
    ar: /\s*[،؛,]\s*(?:و(?=\S)|كمان\s+|وكمان\s+|وأيضًا\s+)|[؟?.!]\s+(?:و(?=\S)|كمان\s+)?(?=\S)/
  };
  function twoParts(text, l, country, t) {
    const bits = String(text).split(SPLIT[l]).map((b) => (b || "").trim()).filter(Boolean);
    if (bits.length !== 2 || bits.some((b) => b.split(/\s+/).length < 2 || !termsOf(b, l).length)) return null;
    const first = match(bits[0], l);
    if (!first || !first.confident) return null;
    // a second part that names no vaccine of its own ("and can I take it while breastfeeding?") continues the first
    const subject = first.card ? chipOf(first.card, l) : first.topic?.title?.[l] || "";
    const leans = !termsOf(bits[1], l).includes("zzvaccine") || (l === "en" && /\b(it|this|that|they|them|these|those)\b/i.test(bits[1]));
    const own = match(bits[1], l);
    const alone = own && own.confident && !sameDoc(first, own) ? own : null;
    const onward = () => followSearch(subject, bits[1], l, t, [unitOf(first)]);
    const second = leans ? onward() || alone : alone || onward();
    if (!second || sameDoc(first, second)) return null;
    return join(answerOf(first, bits[0], l, country, t), answerOf(second, bits[1], l, country, t), "second", l);
  }

  /* the manner: a lead only when it is called for, never the same one twice in a row */

  const SENSITIVE = new Set(["infertility", "miscarriage", "preterm", "death", "cancer"]);
  function leadFor(text, l, t, card, about) {
    const felt = persona.leadIn(text, l, about, t.lead);
    if (felt) return felt;
    if (card?.rumour && persona.soundsLikeHearsay(text, l)) return persona.rumourLead(l, t.lead, text);
    const ideas = safeList(() => retrieval.concepts(index, text, l)).map((c) => c.id);
    if (ideas.some((id) => SENSITIVE.has(id))) return persona.sensitiveLead(l, t.lead, text);
    return "";
  }

  const VACCINE_WORD = { en: /\b(vaccin\w*|shots?|jabs?|drops)\b/, ar: /(مطعوم|مطاعيم|لقاح|تطعيم|طعم|نقط)/ };
  const WHAT_IS = {
    en: /\bwhat (is|are|does)\b|\btell me about\b|\bexplain\b|\bwhat(s| is) .* for\b/,
    ar: /(^| )(ما|شو|ايش|ماهو|ماهي) (هو |هي )?|احكيلي عن|اشرحيلي|عرفيني|شو يعني|ماذا يعني/
  };

  // The answer for one message. Nothing is recorded here: the conversation calls remember() when the answer is shown.
  //   thread: createThread() kept by the conversation; about: who the talk is about (thread first, then the page's choice)
  //   canAsk: an AI route is open, so two close candidates go to it and no clarifying question is asked
  // The result is an answer as above, plus: through (how it was reached), confident, lead, and, when one short
  // question should be asked first, clarify { question, options }.
  function compose({ text = "", lang, country = "", thread = null, about = "", cardId, topicId, rumourId, sectionKey, canAsk = false, noClose = false } = {}) {
    const l = pick(lang);
    const t = thread || createThread();
    const who = t.about || about || "";
    const done = (a, through) => ({ ...a, through, confident: a.confident !== undefined ? a.confident : a.kind !== "bridge", lead: a.lead || "" });

    if (cardId && cards.has(cardId)) return done(cardAnswer(cards.get(cardId), l, country, t), "button");
    if (topicId && topics.has(topicId)) return done(topicButton(topics.get(topicId), sectionKey, l, t), "button");
    if (rumourId && rumourItems.has(rumourId)) return done(correctionAnswer(rumourItems.get(rumourId), l, country, t), "button");
    if (!smart) {
      const a = answer({ text, lang: l, country, sectionKey });
      const last = a.cardIds?.[0] ? { type: "card", id: a.cardIds[0] } : a.topicIds?.[0] ? { type: "topic", id: a.topicIds[0], sectionKey: a.sectionKey || null } : null;
      return done({ ...a, units: last ? [last.type + ":" + last.id] : [], last }, "plain");
    }

    const small = persona.smallTalk(text, l);
    if (small) return done(smallAnswer(small, text, l, t, who), "small");

    // the question is, word for word, one of the app's own question buttons
    const whole = match(text, l);
    if (whole && whole.card && whole.score >= 1000) return done({ ...cardAnswer(whole.card, l, country, t), lead: leadFor(text, l, t, whole.card, who) }, "exact");

    // a typed rumour ("is it true that…", «هل صحيح أن…», «سمعت أن…», or the claim itself) is answered as a correction
    const limit = persona.limitOf(text, l);
    let heard = t.awaiting !== "age" ? rumourMatch(text, l) : null;
    // a plain question in two parts ("is the flu vaccine safe in pregnancy, and can I take it while breastfeeding?")
    // asks two things and gets both answers, below; one correction would answer only half of it
    if (heard && !(retrieval.hearsay && retrieval.hearsay(text, l)) && String(text).split(SPLIT[l]).filter((b) => b.trim()).length === 2 && twoParts(text, l, country, createThread())) heard = null;
    if (heard && !limit) {
      const ownCard = heard.rumour.fromCard ? cards.get(heard.rumour.cardId) : null;
      return done({ ...correctionAnswer(heard.rumour, l, country, t), lead: leadFor(text, l, t, ownCard, who) }, "rumour");
    }
    // a decision for one person put as the claim ("should I stop my tablets now I'm pregnant?"): the decision stays with
    // the clinician, and the correction follows as the general information, when the question is near the claim itself
    if (heard && heard.close && limit !== "dose") return done({ ...correctionAnswer(heard.rumour, l, country, t), lead: persona.limitReply(limit, l, country, true).lead }, "rumour");

    const byAge = readAge(text, l) || t.awaiting === "age" ? scheduleAnswer(text, l, country, t, whole, who) : null;
    if (byAge && !byAge.clarify) return done(byAge, "visit");

    const follow = followUp(t, text, l, country);
    if (follow) return done(follow, "follow");

    const planned = scheduleAnswer(text, l, country, t, whole, who);
    if (planned) return done({ ...planned, confident: !planned.clarify }, planned.clarify ? "ask-age" : "visit");

    // "what is the BCG vaccine?": the vaccine's own entry says it best
    const named = vaccineNamed(text, l);
    const aboutVaccine = named && !limit && (VACCINE_WORD[l].test(flat(text, l)) || /\b(bcg|ipv|opv|hib|mmr|pcv|dtp|dtap|tdap)\b/i.test(text));
    const asksWhat = followIntent(text, l).intent === "protect" || (WHAT_IS[l].test(flat(text, l)) && subjectOfText(text, l).length <= 1);
    if (aboutVaccine && asksWhat) return done(vaccineAnswer(named, l, country, t), "vaccine");

    // a question that leaves the person out ("is the flu vaccine safe?") is read with who the talk is about
    let m = whole;
    if ((!m || !m.confident) && ANGLE[who]) {
      const biased = match(text + " " + ANGLE[who][l], l);
      if (biased && biased.confident && biased.card && covers(biased.card, who)) m = biased;
    }

    const two = twoParts(text, l, country, t);
    if (two) return done({ ...two, lead: leadFor(text, l, t, null, who) }, "two");

    if (m && m.confident) {
      let a = m.card ? cardAnswer(m.card, l, country, t) : topicAnswer(m.topic, askedSection(m.topic, text, l) || m.section, text, l, t);
      let joined = false;
      if (m.card && who) {
        const extra = angleCard(m.card, who, l, t);
        if (extra) {
          a = join(a, cardAnswer(extra, l, country, t), who, l);
          joined = true;
        }
      }
      // the question states one of the older vaccine statements: its reviewed answer is given as the correction
      const stated = m.card && !joined && !limit ? statedAbout(m.card, text, l) : null;
      if (stated) a = correctionAnswer(stated, l, country, t, a);
      if (!limit) return done({ ...a, lead: leadFor(text, l, t, m.card, who) }, "match");
      // After the kind line, general information follows only when it clearly belongs to the question: a reviewed
      // answer on the very medicine or situation asked about, or, for "do I have …?", the health topic on that illness.
      const close = m.coverage >= 0.8 && (limit === "diagnosis" ? !!m.topic : !!m.card && subjectOfText(text, l).length >= 2);
      if (close) return done({ ...a, lead: persona.limitReply(limit, l, country, true).lead, nextStep: persona.nextStep(l, "limit", t.step), askCountry: false }, "match");
      return done(limitAnswer(limit, text, l, country, t), "limit");
    }

    if (named && !limit && (asksWhat || WHAT_IS[l].test(flat(text, l)) || termsOf(text, l).length <= 2)) return done(vaccineAnswer(named, l, country, t), "vaccine");
    if (limit) return done(limitAnswer(limit, text, l, country, t), "limit");

    const b = bridgeAnswer(text, l, country, t);
    if (!noClose && !canAsk) {
      const near = safeList(() => {
        const c = retrieval.closest(index, text, { lang: l });
        return c ? [c.first, c.second] : [];
      });
      const options = near
        .map((r) => (r.card && chipOf(r.card, l) ? { label: chipOf(r.card, l), value: chipOf(r.card, l), cardId: r.card.id } : r.topic?.title?.[l] ? { label: r.topic.title[l], value: r.topic.id } : null))
        .filter(Boolean);
      if (options.length === 2) return done({ ...b, clarify: { question: persona.closeQuestion(l), options: [...options, { label: persona.CHIPS.other[l], value: persona.CHIPS.other[l], other: true }] } }, "close");
    }
    return done(b, "bridge");
  }

  // An answer for a row of the visits table or of the vaccines table, chosen by its id (a clarifying option).
  function scheduled({ visitId, vaccineId, lang, country = "", thread = null } = {}) {
    const l = pick(lang);
    const t = thread || createThread();
    const visit = visitId ? visitById(visitId) : null;
    if (visit) return visitAnswer({ at: visit }, l, country, t);
    const v = vaccineId ? vaccineById(vaccineId) : null;
    return v ? vaccineAnswer(v, l, country, t) : null;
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
    compose,
    scheduled,
    followUps,
    setVideos,
    rumour: (id) => rumourItems.get(id) || null,
    listen,
    remember,
    snapshot,
    subject: (thread, lang) => subjectOf(thread?.last, pick(lang)),
    smart,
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
