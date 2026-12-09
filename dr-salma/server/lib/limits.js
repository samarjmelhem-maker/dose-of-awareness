// What it does: keeps the service fair and its running cost bounded.
//   1. Rate buckets: how many requests one visitor may send in a short time. They live in memory only and are keyed by
//      a salted fingerprint of the network address. The salt is random, changes at every start and once a day, and is
//      never written anywhere, so no address is stored and none can be worked back.
//   2. The daily budget of generated answers and of newly spoken characters, kept in the database.
// What it costs: nothing.

import { createHash, randomBytes } from "node:crypto";

const int = (value, fallback, min = 0, max = 1e9) => {
  const n = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function readLimits(env = process.env) {
  return {
    askPerMinute: int(env.RATE_ASK_PER_MIN, 12, 1),
    speakPerMinute: int(env.RATE_SPEAK_PER_MIN, 20, 1),
    eventPerMinute: int(env.RATE_EVENT_PER_MIN, 60, 1),
    feedbackPerMinute: int(env.RATE_FEEDBACK_PER_MIN, 6, 1),
    loginPerQuarterHour: int(env.RATE_LOGIN_PER_15_MIN, 5, 1),
    submitPerQuarterHour: int(env.RATE_SUBMIT_PER_15_MIN, 6, 1),
    codeFailuresPerHour: int(env.RATE_CODE_FAILURES_PER_HOUR, 8, 1),
    aiDaily: int(env.AI_DAILY_LIMIT, 500, 0),
    aiPerVisitorDaily: int(env.AI_VISITOR_DAILY_LIMIT, 40, 0),
    voiceDailyChars: int(env.VOICE_DAILY_CHARS, 20000, 0),
    maxInput: 600,
    maxSpeech: 900
  };
}

export function createLimits({ env = process.env, database } = {}) {
  const limits = readLimits(env);
  let salt = randomBytes(32);
  let saltDay = database ? database.today() : "";
  const buckets = new Map(); // "<bucket>:<visitor>" -> { n, resetAt }

  function rotate() {
    const day = database ? database.today() : new Date().toISOString().slice(0, 10);
    if (day !== saltDay) {
      salt = randomBytes(32);
      saltDay = day;
      buckets.clear();
    }
  }

  // A short fingerprint of the visitor for this process and this day only. Never stored, never logged.
  function visitor(address) {
    rotate();
    return createHash("sha256").update(salt).update(String(address || "unknown")).digest("base64url").slice(0, 22);
  }

  // true = the request may go on. false = the visitor has used this bucket up for now.
  function allow(who, bucket, max, windowMs) {
    const key = bucket + ":" + who;
    const t = Date.now();
    let b = buckets.get(key);
    if (!b || b.resetAt <= t) {
      b = { n: 0, resetAt: t + windowMs };
      buckets.set(key, b);
    }
    if (b.n >= max) return false;
    b.n += 1;
    return true;
  }

  function retryAfter(who, bucket) {
    const b = buckets.get(bucket + ":" + who);
    return b ? Math.max(1, Math.ceil((b.resetAt - Date.now()) / 1000)) : 1;
  }

  // Old buckets are swept so the memory stays small.
  const sweep = setInterval(() => {
    const t = Date.now();
    for (const [key, b] of buckets) if (b.resetAt <= t) buckets.delete(key);
  }, 60000);
  sweep.unref?.();

  const MINUTE = 60000;
  const DAY = 86400000;

  return {
    limits,
    visitor,
    retryAfter,
    ask: (who) => allow(who, "ask", limits.askPerMinute, MINUTE),
    speak: (who) => allow(who, "speak", limits.speakPerMinute, MINUTE),
    event: (who) => allow(who, "event", limits.eventPerMinute, MINUTE),
    feedback: (who) => allow(who, "feedback", limits.feedbackPerMinute, MINUTE),
    login: (who) => allow(who, "login", limits.loginPerQuarterHour, 15 * MINUTE),
    submit: (who) => allow(who, "submit", limits.submitPerQuarterHour, 15 * MINUTE),
    // Wrong PINs for one contributor code, from any address: after too many the code rests for an hour.
    codeFailure: (code) => allow("code:" + code, "codefail", limits.codeFailuresPerHour, 60 * MINUTE),
    codeResting(code) {
      const b = buckets.get("codefail:code:" + code);
      return !!(b && b.resetAt > Date.now() && b.n >= limits.codeFailuresPerHour);
    },

    // May one more generated answer be paid for? Checks the whole day's budget, then this visitor's share.
    aiBudget(who) {
      if (!database) return true;
      if (limits.aiDaily <= 0) return false;
      if (database.usage().ai_calls >= limits.aiDaily) return false;
      if (who && limits.aiPerVisitorDaily > 0) {
        const b = buckets.get("ai:" + who);
        if (b && b.resetAt > Date.now() && b.n >= limits.aiPerVisitorDaily) return false;
      }
      return true;
    },
    aiSpend(who) {
      if (database) database.bump("ai_calls", 1);
      if (who && limits.aiPerVisitorDaily > 0) allow(who, "ai", limits.aiPerVisitorDaily, DAY);
    },

    // May `chars` new characters be sent to the speech service today?
    voiceBudget(chars) {
      if (!database) return true;
      return database.usage().voice_chars + chars <= limits.voiceDailyChars;
    },

    stop() {
      clearInterval(sweep);
      buckets.clear();
    }
  };
}
