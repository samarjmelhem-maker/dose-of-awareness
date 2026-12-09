// Dr Salma: the server.
// What it does: serves the app (the folder public/), answers questions through /api/ask with the same reviewed
//   knowledge and the same safety check the app uses on the phone, speaks answers through /api/speak, keeps anonymous
//   counts, and gives the supervisor a logbook at /admin with the specialists' review sign-off.
// What it costs: the server itself is small (one process, one database file). Only two things can cost money, and both
//   stay off until their settings are filled in: written AI answers (AI_*) and spoken answers (VOICE_*).
// Use: npm start            (settings come from the host's variables; every one is explained in .env.example)
//
// The app keeps working without this server (as plain pages, inside the phone apps): the server adds to it.

import express from "express";
import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, createReadStream } from "node:fs";
import { unlink, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { openDatabase, dayOf } from "./lib/db.js";
import { createLimits } from "./lib/limits.js";
import { createAI } from "./lib/ai.js";
import { createVoice } from "./lib/voice.js";
import { createAnswerer, SERVER_LINES, scrub } from "./lib/answer.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(HERE, "..");
const COOKIE = "salma_admin";
const SESSION_HOURS = 8;

/* ------------------------------------------- loading the shared modules ------------------------------------------- */

// The safety check, the search, the wording and the data are the very files the browser loads.
export async function loadShared(root = APP_ROOT) {
  const at = (rel) => pathToFileURL(path.join(root, "public", "assets", rel)).href;
  const need = async (rel, what) => {
    try {
      return await import(at(rel));
    } catch (err) {
      throw new Error(`The server could not load ${what} (public/assets/${rel}): ${err.message}`);
    }
  };
  const [safety, retrieval, text, persona, grounding, kbFile] = await Promise.all([
    need("js/core/safety.js", "the safety check"),
    need("js/core/retrieval.js", "the search over the reviewed answers"),
    need("js/core/text.js", "the text helpers"),
    need("js/core/persona.js", "Dr Salma's own words"),
    need("js/core/grounding.js", "the grounding rules"),
    need("data/kb.js", "the reviewed knowledge")
  ]);
  let health = { groups: [], topics: [], sources: {} };
  if (existsSync(path.join(root, "public", "assets", "data", "health.js"))) {
    health = (await need("data/health.js", "the health library")).health || health;
  }
  let config = {};
  if (existsSync(path.join(root, "public", "assets", "js", "config.js"))) {
    config = (await need("js/config.js", "the settings file")).config || {};
  }
  return { modules: { safety, retrieval, text, persona, grounding }, kb: kbFile.kb, health, config };
}

/* --------------------------------------------------- helpers --------------------------------------------------- */

const list = (value) =>
  String(value || "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

function originOf(address) {
  try {
    return new URL(address).origin;
  } catch {
    return "";
  }
}

// Keeps a spreadsheet from running a cell as a formula, and quotes every cell.
export function csvCell(value) {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
export function toCsv(columns, rows) {
  const lines = [columns.map(csvCell).join(",")];
  for (const row of rows) lines.push(columns.map((c) => csvCell(row[c])).join(","));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

const sameBytes = (a, b) => {
  const x = createHash("sha256").update(String(a)).digest();
  const y = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(x, y);
};

function readCookie(req, name) {
  const header = String(req.headers.cookie || "");
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return "";
}

/* --------------------------------------------------- the app --------------------------------------------------- */

// Builds the whole server. Everything it needs can be handed in, which is how the checks run it.
export async function createApp({ env = process.env, appRoot = APP_ROOT, shared = null, fetchImpl = globalThis.fetch } = {}) {
  const { modules, kb, health, config } = shared || (await loadShared(appRoot));
  const database = openDatabase({ env, appRoot });
  const limits = createLimits({ env, database });
  const ai = createAI(env, { fetchImpl });
  const voice = createVoice({ env, dir: database.dir, database, limits, fetchImpl });
  const answer = createAnswerer({ kb, health, modules, database, ai, limits, config, env });

  const adminPassword = String(env.ADMIN_PASSWORD || "");
  const adminOpen = adminPassword.length > 0;
  const signingKey = () => createHmac("sha256", database.secret("cookie_key")).update(adminPassword).digest();
  const publicDir = path.join(appRoot, "public");
  const adminDir = path.join(appRoot, "admin");
  const cardIds = new Set((kb.cards || []).map((c) => c.id));
  const topicIds = new Set((health.topics || []).map((t) => t.id));

  const allowOrigins = new Set(
    ["capacitor://localhost", "https://localhost", "http://localhost", originOf(config.campaignUrl || ""), originOf(config.siteUrl || ""), ...list(env.ALLOW_ORIGINS)].filter(Boolean)
  );
  const frameAncestors = list(env.FRAME_ANCESTORS).length ? list(env.FRAME_ANCESTORS).join(" ") : "'self' https://*.ju.edu.jo";
  const connectExtra = list(env.CONNECT_SRC);
  const csp = [
    "default-src 'self'",
    "script-src 'self'" + (connectExtra.length ? " blob: 'wasm-unsafe-eval'" : ""),
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "connect-src 'self'" + (connectExtra.length ? " " + connectExtra.join(" ") : ""),
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors " + frameAncestors
  ].join("; ");

  const app = express();
  app.disable("x-powered-by");
  app.set("etag", "weak");
  // Behind a host's front door the visitor's address arrives in a header. It is used for the rate buckets only.
  const hops = String(env.TRUST_PROXY ?? "1").trim();
  app.set("trust proxy", /^\d+$/.test(hops) ? Number(hops) : hops === "true");

  /* ---- headers on every reply ---- */
  app.use((req, res, next) => {
    res.set({
      "Content-Security-Policy": csp,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      "Permissions-Policy": "microphone=(self), camera=(), geolocation=(), payment=()",
      "Cross-Origin-Opener-Policy": "same-origin"
    });
    next();
  });

  /* ---- the public API may be called from the static copy and from the phone apps ---- */
  const isAdminPath = (p) => p.startsWith("/api/admin") || p.startsWith("/admin");
  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/admin")) return next();
    const origin = String(req.headers.origin || "");
    if (origin && allowOrigins.has(origin)) {
      res.set({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" });
      res.vary("Origin");
    }
    if (req.method === "OPTIONS") return res.status(204).end();
    next();
  });

  // Bodies are small JSON texts. "text/plain" is accepted too, so a page on another address needs no extra round trip.
  app.use(["/api", "/admin/login", "/admin/logout"], express.json({ limit: "24kb", type: ["application/json", "text/plain"], strict: true }));

  const sameSite = (req) => {
    const origin = String(req.headers.origin || "");
    if (!origin) return true;
    try {
      return new URL(origin).host === req.get("host");
    } catch {
      return false;
    }
  };
  // A write from a page on an address that is neither this one nor on the list is refused.
  const knownCaller = (req, res, next) => {
    const origin = String(req.headers.origin || "");
    if (!origin || sameSite(req) || allowOrigins.has(origin)) return next();
    res.status(403).json({ error: "origin" });
  };
  const who = (req) => limits.visitor(req.ip || req.socket?.remoteAddress || "");
  const langOf = (body) => (body && body.lang === "en" ? "en" : "ar");
  const tooMany = (req, res, bucket, lang) => {
    res.set("Retry-After", String(limits.retryAfter(who(req), bucket)));
    res.status(429).json({ error: "rate", reply: SERVER_LINES.rate[lang] });
  };

  /* ---------------------------------------------- public routes ---------------------------------------------- */

  app.get("/api/health", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({
      ok: true,
      edition: kb.meta?.edition || "",
      ai: ai.configured && (config.ai?.mode || "smart") !== "off",
      voice: voice.configured,
      storage: database.storage
    });
  });

  app.post("/api/ask", knownCaller, async (req, res, next) => {
    try {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const visitor = who(req);
      if (!limits.ask(visitor)) return tooMany(req, res, "ask", langOf(body));
      const out = await answer(body, { visitor });
      res.set("Cache-Control", "no-store");
      res.status(out.status).json(out.body);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/speak", knownCaller, async (req, res, next) => {
    try {
      if (!voice.configured) return res.status(404).json({ voice: false });
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const lang = langOf(body);
      const text = typeof body.text === "string" ? body.text.replace(/\s+/g, " ").trim() : "";
      if (!text) return res.status(400).json({ voice: true, error: "empty" });
      if (text.length > limits.limits.maxSpeech) return res.status(413).json({ voice: true, error: "too_long", max: limits.limits.maxSpeech });
      if (!limits.speak(who(req))) return tooMany(req, res, "speak", lang);
      try {
        const { bytes, type, cached } = await voice.speak(text, lang);
        res.set({ "Content-Type": type, "Cache-Control": "private, max-age=86400", "X-Speech-Cache": cached ? "hit" : "new" });
        res.send(bytes);
      } catch (err) {
        const code = err?.code || "error";
        res.status(code === "limit" || code === "busy" ? 429 : 502).json({ voice: true, error: code });
      }
    } catch (err) {
      next(err);
    }
  });

  // Anonymous counts: a name, a language, a screen. Nothing about the person.
  const EVENT_NAME = /^[a-z][a-z0-9_.-]{0,39}$/;
  const ROUTE_NAME = /^[a-z][a-z0-9-]{0,59}$/;
  app.post("/api/event", knownCaller, (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const name = typeof body.name === "string" ? body.name.trim().toLowerCase() : "";
    if (!EVENT_NAME.test(name)) return res.status(400).json({ ok: false });
    if (!limits.event(who(req))) return res.status(429).json({ ok: false });
    const lang = body.lang === "ar" || body.lang === "en" ? body.lang : "";
    const route = typeof body.route === "string" && ROUTE_NAME.test(body.route.replace(/^#/, "")) ? body.route.replace(/^#/, "") : "";
    database.countEvent(name, lang, route);
    res.status(202).json({ ok: true });
  });

  // Feedback the person chose to send. The question travels with it only because she pressed the button.
  app.post("/api/feedback", knownCaller, (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (typeof body.helpful !== "boolean") return res.status(400).json({ ok: false });
    if (!limits.feedback(who(req))) return tooMany(req, res, "feedback", langOf(body));
    const ids = (Array.isArray(body.card_ids) ? body.card_ids : [])
      .filter((id) => typeof id === "string" && (cardIds.has(id) || topicIds.has(id)))
      .slice(0, 8);
    database.addFeedback({
      lang: body.lang === "ar" || body.lang === "en" ? body.lang : "",
      helpful: body.helpful,
      question: scrub(body.question, 600),
      engine: ["reviewed", "generated", "bridge", "device", "live", "artifact"].includes(body.engine) ? body.engine : "",
      cardIds: ids.join(" "),
      note: scrub(body.note, 500)
    });
    res.status(201).json({ ok: true });
  });

  // Which answers and topics the specialists have signed off. The app removes the "awaiting review" stamp from those.
  app.get("/api/review", (req, res) => {
    const out = {};
    for (const r of Object.values(database.reviewMap())) out[r.id] = { status: r.status, reviewer: r.reviewer, at: r.at };
    res.set("Cache-Control", "public, max-age=60");
    res.json(out);
  });

  // For the Android app made from the live address: the proof that the app and the site belong together.
  app.get("/.well-known/assetlinks.json", (req, res) => {
    const prints = list(env.ANDROID_SHA256);
    if (!prints.length) return res.status(404).json([]);
    let pkg = String(env.ANDROID_PACKAGE || "").trim();
    if (!pkg) {
      try {
        pkg = JSON.parse(readFileSync(path.join(appRoot, "capacitor.config.json"), "utf8")).appId || "";
      } catch {
        pkg = "";
      }
    }
    res.json([{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: prints } }]);
  });

  /* ------------------------------------------------ the supervisor ------------------------------------------------ */

  function sign(expires) {
    return createHmac("sha256", signingKey()).update(String(expires)).digest("base64url");
  }
  function signedIn(req) {
    if (!adminOpen) return false;
    const value = readCookie(req, COOKIE);
    const dot = value.indexOf(".");
    if (dot < 1) return false;
    const expires = value.slice(0, dot);
    if (!/^\d{10,16}$/.test(expires) || Number(expires) < Date.now()) return false;
    return sameBytes(value.slice(dot + 1), sign(expires));
  }
  function setCookie(req, res, value, maxAge) {
    const secure = req.secure || String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https";
    res.append("Set-Cookie", `${COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`);
  }
  const supervisor = (req, res, next) => {
    res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
    if (!adminOpen) return res.status(503).json({ closed: true, error: "The logbook is closed until ADMIN_PASSWORD is set." });
    if (req.method !== "GET" && !sameSite(req)) return res.status(403).json({ error: "origin" });
    if (!signedIn(req)) return res.status(401).json({ error: "sign-in" });
    next();
  };

  app.post("/admin/login", (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!adminOpen) return res.status(503).json({ ok: false, closed: true });
    if (!sameSite(req)) return res.status(403).json({ ok: false });
    if (!limits.login(who(req))) {
      res.set("Retry-After", String(limits.retryAfter(who(req), "login")));
      return res.status(429).json({ ok: false, error: "rate" });
    }
    const given = req.body && typeof req.body.password === "string" ? req.body.password : "";
    if (!given || !sameBytes(given, adminPassword)) return res.status(401).json({ ok: false });
    const expires = Date.now() + SESSION_HOURS * 3600000;
    setCookie(req, res, `${expires}.${sign(expires)}`, SESSION_HOURS * 3600);
    res.json({ ok: true, hours: SESSION_HOURS });
  });

  app.post("/admin/logout", (req, res) => {
    setCookie(req, res, "", 0);
    res.set("Cache-Control", "no-store");
    res.json({ ok: true });
  });

  app.get("/api/admin/state", (req, res) => {
    res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
    res.json({ open: adminOpen, signedIn: signedIn(req) });
  });

  function reviewItems() {
    const map = database.reviewMap();
    const row = (id, type, title, group) => ({
      id,
      type,
      title,
      group,
      status: map[id]?.status || "pending",
      reviewer: map[id]?.reviewer || "",
      note: map[id]?.note || "",
      at: map[id]?.at || ""
    });
    return [
      ...(kb.cards || []).map((c) => row(c.id, "card", c.chip?.en || c.title || c.id, c.module || "")),
      ...(health.topics || []).map((t) => row(t.id, "topic", t.title?.en || t.id, t.group || ""))
    ];
  }

  function dailyRows(days) {
    const since = dayOf(env, new Date(Date.now() - (days - 1) * 86400000));
    const rows = new Map();
    const at = (day) => {
      if (!rows.has(day)) {
        rows.set(day, { day, visits: 0, questions: 0, reviewed: 0, generated: 0, bridge: 0, emergency: 0, urgent: 0, clarify: 0, ar: 0, en: 0, ai_calls: 0, ai_failures: 0, cache_hits: 0, over_limit: 0, voice_chars: 0, voice_cache_hits: 0 });
      }
      return rows.get(day);
    };
    for (let i = 0; i < days; i++) at(dayOf(env, new Date(Date.now() - i * 86400000)));
    for (const a of database.answersSince(since)) {
      const r = at(a.day);
      r.questions += a.n;
      if (a.kind === "emergency" || a.kind === "urgent" || a.kind === "clarify") r[a.kind] += a.n;
      else if (a.engine === "generated") r.generated += a.n;
      else if (a.engine === "bridge") r.bridge += a.n;
      else r.reviewed += a.n;
      if (a.lang === "ar" || a.lang === "en") r[a.lang] += a.n;
    }
    const names = new Map();
    const routes = new Map();
    for (const e of database.eventsSince(since)) {
      if (e.name === "open") at(e.day).visits += e.n;
      names.set(e.name, (names.get(e.name) || 0) + e.n);
      if (e.route) routes.set(e.route, (routes.get(e.route) || 0) + e.n);
    }
    for (const u of database.usageSince(since)) {
      const r = at(u.day);
      for (const k of ["ai_calls", "ai_failures", "cache_hits", "over_limit", "voice_chars", "voice_cache_hits"]) r[k] = u[k];
    }
    const sorted = [...rows.values()].sort((a, b) => (a.day < b.day ? 1 : -1));
    const top = (m) => [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 30);
    return { days: sorted, events: top(names), routes: top(routes) };
  }

  app.get("/api/admin/summary", supervisor, (req, res) => {
    const days = Math.min(120, Math.max(7, Number.parseInt(req.query.days, 10) || 30));
    const today = database.usage();
    const daily = dailyRows(days);
    const items = reviewItems();
    res.json({
      today: database.today(),
      edition: kb.meta?.edition || "",
      evidenceChecked: kb.meta?.evidenceChecked || "",
      storage: database.storage,
      ai: { on: ai.configured, mode: config.ai?.mode || "smart", callsToday: today.ai_calls, failuresToday: today.ai_failures, cacheHitsToday: today.cache_hits, overLimitToday: today.over_limit, dailyLimit: limits.limits.aiDaily, cached: database.cacheCount() },
      voice: { on: voice.configured, charsToday: today.voice_chars, dailyChars: limits.limits.voiceDailyChars, callsToday: today.voice_calls, cacheHitsToday: today.voice_cache_hits },
      logUnanswered: String(env.LOG_UNANSWERED || "").trim().toLowerCase() === "on",
      healthReview: config.review?.health || "pending",
      ...daily,
      feedback: { ...database.feedbackTotals(), items: database.listFeedback(200) },
      gaps: database.listGaps(200),
      review: {
        items,
        counts: items.reduce((acc, r) => ((acc[r.status] = (acc[r.status] || 0) + 1), acc), { approved: 0, changes: 0, pending: 0 }),
        history: database.reviewHistory(60)
      }
    });
  });

  app.post("/api/admin/review", supervisor, (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const type = cardIds.has(id) ? "card" : topicIds.has(id) ? "topic" : "";
    if (!type) return res.status(400).json({ ok: false, error: "Unknown answer or topic." });
    if (!["approved", "changes", "pending"].includes(body.status)) return res.status(400).json({ ok: false, error: "Status must be approved, changes or pending." });
    const reviewer = String(body.reviewer || "").replace(/\s+/g, " ").trim().slice(0, 80);
    const note = String(body.note || "").replace(/[\u0000-\u0008\u000b-\u001f]+/g, " ").trim().slice(0, 1000);
    if (body.status !== "pending" && reviewer.length < 2) return res.status(400).json({ ok: false, error: "The reviewer's name is needed for a sign-off." });
    res.json({ ok: true, review: database.setReview({ id, type, status: body.status, reviewer, note }) });
  });

  app.post("/api/admin/delete", supervisor, (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    let done = false;
    if (body.kind === "feedback") done = database.deleteFeedback(Number(body.id));
    else if (body.kind === "gap") done = database.deleteGap(String(body.id || ""));
    res.status(done ? 200 : 404).json({ ok: done });
  });

  // After the knowledge or a sign-off changes, the stored AI answers can be emptied so that none outlives a correction.
  app.post("/api/admin/cache/clear", supervisor, (req, res) => {
    database.cacheClear();
    res.json({ ok: true });
  });

  const EXPORTS = {
    "daily.csv": () => {
      const cols = ["day", "visits", "questions", "reviewed", "generated", "bridge", "emergency", "urgent", "clarify", "ar", "en", "ai_calls", "ai_failures", "cache_hits", "over_limit", "voice_chars", "voice_cache_hits"];
      return toCsv(cols, dailyRows(120).days);
    },
    "events.csv": () => toCsv(["day", "name", "lang", "route", "n"], database.eventsSince("0000-00-00")),
    "feedback.csv": () => toCsv(["id", "at", "lang", "helpful", "question", "engine", "card_ids", "note"], database.listFeedback(100000)),
    "unanswered.csv": () => toCsv(["first_at", "last_at", "lang", "n", "question", "near", "engine"], database.listGaps(100000)),
    "review.csv": () => toCsv(["id", "type", "group", "title", "status", "reviewer", "note", "at"], reviewItems()),
    "review-history.csv": () => toCsv(["n", "id", "status", "reviewer", "note", "at"], database.reviewHistory(100000))
  };
  app.get("/api/admin/export/:name", supervisor, (req, res) => {
    const make = EXPORTS[req.params.name];
    if (!make) return res.status(404).json({ error: "No such export." });
    res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="dr-salma-${req.params.name}"` });
    res.send(make());
  });

  // The whole database in one file: the backup.
  app.get("/api/admin/backup", supervisor, async (req, res, next) => {
    let folder = "";
    try {
      folder = await mkdtemp(path.join(tmpdir(), "salma-backup-"));
      const file = database.snapshot(path.join(folder, "backup.sqlite"));
      res.set({ "Content-Type": "application/vnd.sqlite3", "Content-Disposition": `attachment; filename="dr-salma-backup-${database.today()}.sqlite"` });
      const stream = createReadStream(file);
      const clean = () => unlink(file).catch(() => {}).then(() => rm(folder, { recursive: true, force: true }).catch(() => {}));
      stream.on("close", clean);
      stream.on("error", (err) => {
        clean();
        next(err);
      });
      stream.pipe(res);
    } catch (err) {
      if (folder) rm(folder, { recursive: true, force: true }).catch(() => {});
      next(err);
    }
  });

  /* ------------------------------------------------- the pages ------------------------------------------------- */

  app.use(
    "/admin",
    (req, res, next) => {
      res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });
      next();
    },
    express.static(adminDir, { index: "index.html", redirect: true })
  );

  // The app asks this small file whether a server is beside its pages. The copy on disk says "false" (a plain file
  // host); this server answers the same address itself and says "true", so only pages served from here call the API.
  app.get("/assets/js/server-flag.js", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.type("text/javascript; charset=utf-8").send("// Answered by the campaign server: it is here.\nexport const serverHere = true;\n");
  });

  const FRESH = /\.(html|js|mjs|css|json|webmanifest)$/i;
  app.use(
    express.static(publicDir, {
      index: "index.html",
      setHeaders(res, file) {
        // Pages, code and data are always checked for a newer copy, so a visitor never mixes old and new files.
        if (FRESH.test(file)) res.setHeader("Cache-Control", "no-cache");
        else res.setHeader("Cache-Control", "public, max-age=604800");
      }
    })
  );

  /* -------------------------------------------- not found, and errors -------------------------------------------- */

  app.use((req, res) => {
    if (req.path.startsWith("/api/") || isAdminPath(req.path)) return res.status(404).json({ error: "not_found" });
    res.status(404).type("text/plain; charset=utf-8").send("This page does not exist. The app is at the main address.");
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err && (err.type === "entity.too.large" ? 413 : err.type === "entity.parse.failed" || err.status === 400 ? 400 : 0);
    if (status === 413) return res.status(413).json({ error: "too_long", reply: SERVER_LINES.too_long.ar + " " + SERVER_LINES.too_long.en });
    if (status === 400) return res.status(400).json({ error: "bad_request" });
    console.error("[server] " + (err && err.message ? err.message : "unexpected error"));
    if (res.headersSent) return res.end();
    res.status(500).json({ error: "server" });
  });

  const close = () => {
    limits.stop();
    database.close();
  };
  return { app, database, limits, ai, voice, close, info: { storage: database.storage, ai: ai.configured, voice: voice.configured, adminOpen, dir: database.dir } };
}

/* --------------------------------------------------- start --------------------------------------------------- */

export async function start({ env = process.env } = {}) {
  const built = await createApp({ env });
  const port = Number.parseInt(env.PORT || "3000", 10) || 3000;
  const host = String(env.HOST || "0.0.0.0");
  const server = built.app.listen(port, host, () => {
    const { info } = built;
    console.log(`Dr Salma is running on port ${port}.`);
    console.log(`  Written AI answers: ${info.ai ? "on" : "off (reviewed answers only)"}`);
    console.log(`  Spoken answers: ${info.voice ? "on" : "off"}`);
    console.log(`  Supervisor's logbook: ${info.adminOpen ? "open at /admin" : "closed (ADMIN_PASSWORD is not set)"}`);
    console.log(`  Storage: ${info.storage}${info.storage === "temporary" ? " (attach a volume or set DATA_DIR to keep the data across deploys)" : ""}`);
  });
  const stop = () => {
    server.close(() => {
      built.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 4000).unref();
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  return { server, ...built };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  start().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
