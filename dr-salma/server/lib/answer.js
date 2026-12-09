// What it does: answers one question on the server, in the same order the app uses on the phone.
//   1. Danger signs first. An emergency or urgent reply is fixed text and never reaches the AI.
//   2. One clarifying question when the wording has two meanings.
//   3. A reviewed answer, word for word, when one clearly fits. Free and instant.
//   4. Otherwise a written answer from the AI, built ONLY from the reviewed answers, topics and paragraphs found for
//      this question. The reply is checked: unknown source ids are dropped, a number that the material does not
//      contain or a reply that strays is refused.
//   5. When there is no AI, no budget left, or the reply was refused: the "to the best of my verified information"
//      answer with the closest reviewed questions and the Ministry of Health's directory.
// What it costs: steps 1, 2, 3 and 5 cost nothing. Step 4 is one paid request, unless the same question was already
//   answered (the answer cache), and it stops for the day at AI_DAILY_LIMIT.
// Use: const answer = createAnswerer({ kb, health, modules, database, ai, limits, config, env });
//      const result = await answer(payload, { visitor });

import { createHash } from "node:crypto";

const uniq = (list) => [...new Set((list || []).filter(Boolean))];
const pick = (lang) => (lang === "en" ? "en" : "ar");
const ABOUT = new Set(["self", "pregnant", "child", "elder", ""]);
const COUNTRY = new Set(["JO", "OTHER", ""]);

// Polite lines for the three refusals a visitor can meet. They carry no medical content.
export const SERVER_LINES = {
  too_long: {
    ar: "الرسالة طويلة شوي. الأفضل اختصار السؤال بجملتين أو ثلاث، وأنا بجاوب عليه.",
    en: "That is a long message. Please put your question in two or three short sentences, and I will answer it."
  },
  rate: {
    ar: "وصلتني أسئلة كثيرة بوقت قصير. لحظة صغيرة، وبعدها نكمّل.",
    en: "Many questions arrived in a short time. Give me a moment, then we can carry on."
  },
  empty: {
    ar: "ما وصلني سؤال. ممكن كتابته من جديد؟",
    en: "No question reached me. Could you write it again?"
  }
};

// Phone numbers, e-mail addresses and long digit runs are removed before a question is ever stored.
export function scrub(text, max = 600) {
  return String(text || "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[removed]")
    .replace(/(?:\+|00)?[\d٠-٩][\d٠-٩\s().-]{6,}[\d٠-٩]/g, "[removed]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function createAnswerer({ kb, health, modules, database, ai, limits, config = {}, env = process.env }) {
  const { safety, retrieval, text: textTools, persona, grounding } = modules;
  const healthData = health && Array.isArray(health.topics) ? health : { groups: [], topics: [], sources: {} };
  const index = retrieval.createIndex(kb, healthData);
  const cards = new Map((kb.cards || []).map((c) => [c.id, c]));
  const topics = new Map((healthData.topics || []).map((t) => [t.id, t]));
  const sourceIndex = { ...(kb.sources || {}), ...(healthData.sources || {}) };
  const knownSource = (id) => Boolean(sourceIndex[id]);
  const edition = [kb.meta?.edition || "", healthData.topics.length, grounding.PROMPT_VERSION, ai.configured ? String(env.AI_MODEL || "") : ""].join("|");
  const logUnanswered = String(env.LOG_UNANSWERED || "").trim().toLowerCase() === "on";
  const cacheDays = Math.max(1, Number.parseInt(env.AI_CACHE_DAYS || "30", 10) || 30);
  const healthPending = () => (config.review?.health || "pending") !== "reviewed";
  const maxInput = limits.limits.maxInput;

  try {
    database.cachePurge(edition, cacheDays);
  } catch {
    /* the cache is a convenience */
  }

  const chipOf = (card, l) => (card?.chip && card.chip[l]) || "";
  const mentionsJordan = (card) => /\bJordan/i.test(card?.en || "") || /الأردن/.test(card?.ar || "");

  function search(text, l, opts = {}) {
    try {
      return retrieval.search(index, text, { lang: l, limit: 6, ...opts }) || [];
    } catch {
      return [];
    }
  }

  function related(card, l, max = 3) {
    const out = [];
    const seen = new Set([card.id]);
    const add = (c) => {
      const label = chipOf(c, l);
      if (!c || seen.has(c.id) || !label || out.length >= max) return;
      seen.add(c.id);
      out.push({ label, cardId: c.id });
    };
    const query = chipOf(card, l) || card.title || "";
    for (const r of search(query, l, card.module ? { module: card.module } : {})) if (r.card) add(r.card);
    if (card.module) for (const c of cards.values()) if (c.module === card.module) add(c);
    return out;
  }

  const topicPending = (id) => healthPending() && database.reviewMap()[id]?.status !== "approved";

  const base = (over) => ({
    kind: "answer",
    reply: "",
    lead: "",
    source_ids: [],
    card_ids: [],
    topic_ids: [],
    follow_up: [],
    pending: false,
    engine: "reviewed",
    next_step: null,
    ...over
  });

  // A reviewed answer, word for word.
  function fromCard(card, l, country) {
    const note = mentionsJordan(card) ? persona.jordanNote(l, country) : "";
    return base({
      reply: card[l] || card[l === "ar" ? "en" : "ar"] || "",
      source_ids: uniq(card.sources).filter(knownSource),
      card_ids: [card.id],
      follow_up: related(card, l),
      next_step: note || persona.nextStep(l, card.module || "default"),
      ask_country: Boolean(note) && !country,
      urgency: card.urgency || "routine"
    });
  }

  // A health-library answer: the summary, then up to four points of the best-matching section, word for word.
  function fromTopic(topic, sectionKey, l) {
    const list = topic.sections || [];
    const section = list.find((s) => s.key === sectionKey) || list.find((s) => s.key === "what") || list[0] || null;
    const points = (section?.points || []).slice(0, 4);
    const lines = [topic.summary?.[l] || ""];
    if (section?.title?.[l]) lines.push(section.title[l]);
    for (const p of points) lines.push(p[l] || "");
    const srcs = uniq(points.flatMap((p) => p.src || []));
    const title = topic.title?.[l] || topic.id;
    return base({
      reply: lines.filter(Boolean).join("\n"),
      source_ids: (srcs.length ? srcs : uniq((topic.sources || []).map((s) => (typeof s === "string" ? s : s.id)))).filter(knownSource),
      topic_ids: [topic.id],
      section_key: section?.key || null,
      pending: topicPending(topic.id),
      follow_up: [{ label: `${persona.TOPIC_LABEL[l]}: ${title}`, topicId: topic.id, route: "#topic-" + topic.id }],
      next_step: persona.nextStep(l, "topic")
    });
  }

  // The "to the best of my verified information" answer with the closest reviewed questions.
  function bridge(text, l, country) {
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
    return base({
      kind: "bridge",
      engine: "bridge",
      reply: b.text,
      source_ids: (b.sources || []).filter(knownSource),
      follow_up: followUps,
      next_step: persona.nextStep(l, "bridge")
    });
  }

  function leadFor(text, l, about) {
    try {
      return persona.leadIn(text, l, about) || "";
    } catch {
      return "";
    }
  }

  const fingerprint = (...parts) => createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 40);

  // Keeps a trace of a question that could not be answered from the reviewed text.
  // The words themselves are kept only when the owner switched LOG_UNANSWERED on.
  function noteGap(question, l, result, how) {
    try {
      const near = (result.follow_up || []).map((f) => f.cardId || f.topicId).filter(Boolean).join(" ");
      if (logUnanswered) {
        const clean = scrub(question, maxInput);
        database.addGap({ fp: fingerprint("q", l, textTools.normalize(clean, l)), lang: l, question: clean, near, engine: how });
      } else {
        database.addGap({ fp: fingerprint("near", l, near || "none", how), lang: l, question: "", near, engine: how });
      }
    } catch {
      /* counting must never break an answer */
    }
  }

  function count(result, l) {
    try {
      database.countAnswer(l, result.engine, result.kind);
    } catch {
      /* counting must never break an answer */
    }
    return result;
  }

  // Was this reviewed text already given earlier in the conversation?
  function alreadySaid(replyText, history) {
    const head = String(replyText || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (head.length < 20) return false;
    return history.some((h) => h.role !== "user" && String(h.text || "").replace(/\s+/g, " ").includes(head));
  }

  async function generate({ question, query, l, country, about, history, visitor }) {
    const found = search(query, l);
    const cardHits = found.filter((r) => r.card).slice(0, 4);
    const topicHits = found.filter((r) => r.topic).slice(0, 2);
    let passages = [];
    try {
      passages = retrieval.passages(index, query, { lang: l, limit: 6 }) || [];
    } catch {
      passages = [];
    }
    const prompt = grounding.buildPrompt({
      question,
      lang: l,
      country,
      about,
      history,
      cards: cardHits,
      topics: topicHits,
      passages,
      sources: sourceIndex,
      edition: kb.meta?.evidenceChecked || kb.meta?.edition || "",
      pendingTopics: healthPending()
    });

    limits.aiSpend(visitor);
    let raw;
    try {
      raw = (await ai.complete({ system: prompt.system, user: prompt.user })).text;
    } catch (err) {
      database.bump("ai_failures", 1);
      return { failed: err?.code || "error" };
    }

    const parsed = grounding.parseAnswer(raw, { kb, health: healthData, lang: l, allowed: prompt.allowed });
    if (!parsed.ok) {
      database.bump("ai_failures", 1);
      return { failed: "strayed:" + parsed.reason };
    }
    const grounded = grounding.checkGrounded({
      reply: parsed.reply,
      material: prompt.material,
      question,
      history,
      extra: country === "JO" ? [911] : []
    });
    if (!grounded.ok) {
      database.bump("ai_failures", 1);
      return { failed: "strayed:number" };
    }

    let sources = parsed.source_ids;
    if (!sources.length && (cardHits.length || topicHits.length || passages.length)) {
      try {
        sources = (retrieval.inferSources(index, query, parsed.reply) || []).filter(knownSource);
      } catch {
        sources = [];
      }
      if (!sources.length && parsed.card_ids.length) sources = uniq(parsed.card_ids.flatMap((id) => cards.get(id)?.sources || [])).filter(knownSource);
    }

    const opening = persona.BRIDGE_OPENING?.[l] || "";
    const isBridge = Boolean(opening) && parsed.reply.startsWith(opening.replace(/[،,]\s*$/, ""));
    const labels = new Set();
    const followUps = [];
    for (const q of parsed.follow_up) {
      if (labels.has(q)) continue;
      labels.add(q);
      followUps.push({ label: q, text: q });
    }
    const usedTopics = parsed.topic_ids;
    const healthSource = sources.some((id) => healthData.sources && healthData.sources[id]);
    return {
      result: base({
        kind: isBridge ? "bridge" : "answer",
        engine: "generated",
        reply: parsed.reply,
        source_ids: sources,
        card_ids: parsed.card_ids,
        topic_ids: usedTopics,
        follow_up: followUps,
        pending: usedTopics.some(topicPending) || (healthSource && healthPending() && !usedTopics.length),
        next_step: null
      })
    };
  }

  // payload: { text, lang, country, about, history, cardId?, topicId?, sectionKey?, clarified? }
  // -> { status, body }
  return async function answer(payload, { visitor = "" } = {}) {
    const p = payload && typeof payload === "object" ? payload : {};
    const raw = typeof p.text === "string" ? p.text.replace(/\s+/g, " ").trim() : "";
    const l = p.lang === "ar" || p.lang === "en" ? p.lang : textTools.detectLang(raw || "", "ar");
    const country = COUNTRY.has(p.country) ? p.country : "";
    const about = ABOUT.has(p.about) ? p.about : "";
    const history = (Array.isArray(p.history) ? p.history : [])
      .filter((h) => h && typeof h.text === "string" && h.text.trim())
      .slice(-6)
      .map((h) => ({ role: h.role === "user" ? "user" : "salma", text: h.text.replace(/\s+/g, " ").trim().slice(0, 600) }));

    if (raw.length > maxInput) return { status: 413, body: { error: "too_long", reply: SERVER_LINES.too_long[l], max: maxInput } };

    // A question button: the reviewed answer it stands for, word for word.
    if (typeof p.cardId === "string" && cards.has(p.cardId)) {
      return { status: 200, body: count(fromCard(cards.get(p.cardId), l, country), l) };
    }
    if (typeof p.topicId === "string" && topics.has(p.topicId)) {
      return { status: 200, body: count(fromTopic(topics.get(p.topicId), typeof p.sectionKey === "string" ? p.sectionKey : "", l), l) };
    }
    if (!raw) return { status: 400, body: { error: "empty", reply: SERVER_LINES.empty[l] } };

    // 1. Danger signs. Decided on the person's own words only, never on earlier turns.
    const assessment = safety.assess(raw, { lang: l, country });
    if (assessment && (assessment.level === "emergency" || assessment.level === "urgent")) {
      const r = safety.emergencyReply(assessment, { lang: l, country });
      const body = base({
        kind: assessment.level,
        reply: r.text,
        // The safety check carries its own sources (the app resolves them through the same file), so none is dropped here.
        source_ids: uniq(r.sources),
        card_ids: uniq(assessment.cardIds).filter((id) => cards.has(id)),
        pending: Boolean(r.pending),
        rule: assessment.rule || null
      });
      if (r.number) body.number = r.number;
      return { status: 200, body: count(body, l) };
    }

    // 2. A short follow-up is read together with the question it continues.
    const follow = grounding.resolveFollowUp(raw, history, l);
    const query = follow.query;

    // 3. One clarifying question when the wording has two meanings.
    if (!follow.elliptical && !p.clarified) {
      const c = retrieval.clarify(raw, l);
      if (c) {
        return {
          status: 200,
          body: count(base({ kind: "clarify", reply: c.question, clarify: { question: c.question, options: c.options } }), l)
        };
      }
    }

    // 4. A reviewed answer when one clearly fits.
    let hit = null;
    try {
      hit = retrieval.best(index, query, { lang: l });
    } catch {
      hit = null;
    }
    const aiMode = config.ai?.mode || "smart";
    const aiFirst = aiMode === "always";
    const lead = leadFor(raw, l, about);
    let reviewed = null;
    if (hit && hit.confident) {
      reviewed = hit.type === "topic" || (!hit.card && hit.topic) ? fromTopic(hit.topic, hit.section?.key || "", l) : fromCard(hit.card, l, country);
      // A follow-up must bring something new: the answer just given is not repeated.
      if (follow.elliptical && alreadySaid(reviewed.reply, history)) reviewed = null;
    }
    const canGenerate = ai.configured && aiMode !== "off";
    if (reviewed && !(aiFirst && canGenerate)) {
      reviewed.lead = lead;
      return { status: 200, body: count(reviewed, l) };
    }

    // 5. A written answer from the AI, grounded in the reviewed material only.
    let why = canGenerate ? "" : "no_ai";
    if (canGenerate) {
      // The store is keyed by the question and by what was just said, so an answer shaped by one conversation
      // is never served into a different one. A first question (no earlier turns) is shared by everyone.
      const lastUser = history.filter((h) => h.role === "user").slice(-1)[0]?.text || "";
      const lastSalma = history.filter((h) => h.role !== "user").slice(-1)[0]?.text || "";
      const context = history.length ? fingerprint(textTools.normalize(lastUser, l), lastSalma.slice(0, 120)) : "";
      const fp = fingerprint("a", textTools.normalize(query, l), l, country, about, edition, context);
      const cached = database.cacheGet(fp);
      if (cached) {
        database.bump("cache_hits", 1);
        const body = { ...cached, cached: true };
        if (body.kind === "bridge") noteGap(raw, l, body, "generated");
        return { status: 200, body: count(body, l) };
      }
      if (!limits.aiBudget(visitor)) {
        database.bump("over_limit", 1);
        why = "limit";
      } else {
        const g = await generate({ question: raw, query, l, country, about, history, visitor });
        if (g.result) {
          database.cachePut(fp, edition, l, g.result);
          if (g.result.kind === "bridge") noteGap(raw, l, g.result, "generated");
          return { status: 200, body: count(g.result, l) };
        }
        why = g.failed;
      }
    }

    // 6. No AI, no budget, or a refused reply: the reviewed answer if there was one, else the bridge.
    if (reviewed) {
      reviewed.lead = lead;
      return { status: 200, body: count(reviewed, l) };
    }
    const b = bridge(query, l, country);
    b.lead = lead;
    if (why === "limit") b.notice = "limit";
    noteGap(raw, l, b, why === "no_ai" ? "bridge" : "bridge:" + String(why).split(":")[0]);
    return { status: 200, body: count(b, l) };
  };
}
