// What it does: opens the app's small database (one file) and holds every question the server asks of it.
//   The engine is the one built into Node 22, so nothing extra is installed on the host.
// What it keeps: anonymous daily counts (shares too: what was shared and through which channel), the answer cache, the daily budget counters, feedback a person chose to send,
//   the list of questions that could not be answered, and the specialists' review sign-off.
// The videos that contributors send, and their codes, are kept by videos.js in the same file.
// What it never keeps: a network address, a name, a phone number, or the text of an ordinary question.
// Where the file lives: the folder named by RAILWAY_VOLUME_MOUNT_PATH, else DATA_DIR, else ./data beside the app.

import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  day TEXT NOT NULL,
  name TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT '',
  route TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, name, lang, route)
);
CREATE TABLE IF NOT EXISTS shares (
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  channel TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT '',
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, channel, lang)
);
CREATE TABLE IF NOT EXISTS answers (
  day TEXT NOT NULL,
  lang TEXT NOT NULL,
  engine TEXT NOT NULL,
  kind TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, lang, engine, kind)
);
CREATE TABLE IF NOT EXISTS usage (
  day TEXT PRIMARY KEY,
  ai_calls INTEGER NOT NULL DEFAULT 0,
  ai_failures INTEGER NOT NULL DEFAULT 0,
  cache_hits INTEGER NOT NULL DEFAULT 0,
  over_limit INTEGER NOT NULL DEFAULT 0,
  voice_calls INTEGER NOT NULL DEFAULT 0,
  voice_chars INTEGER NOT NULL DEFAULT 0,
  voice_cache_hits INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS cache (
  fp TEXT PRIMARY KEY,
  edition TEXT NOT NULL,
  lang TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT '',
  helpful INTEGER NOT NULL,
  question TEXT NOT NULL DEFAULT '',
  engine TEXT NOT NULL DEFAULT '',
  card_ids TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS gaps (
  fp TEXT PRIMARY KEY,
  first_at TEXT NOT NULL,
  last_at TEXT NOT NULL,
  lang TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  question TEXT NOT NULL DEFAULT '',
  near TEXT NOT NULL DEFAULT '',
  engine TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS review (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  reviewer TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS review_log (
  n INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL,
  status TEXT NOT NULL,
  reviewer TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL
);
`;

// The folder for the database and the speech cache, and whether it survives a new deploy.
export function dataFolder(env = process.env, appRoot = process.cwd()) {
  const volume = String(env.RAILWAY_VOLUME_MOUNT_PATH || "").trim();
  const named = String(env.DATA_DIR || "").trim();
  if (volume) return { dir: path.resolve(volume), storage: "persistent" };
  if (named) return { dir: path.resolve(named), storage: "persistent" };
  return { dir: path.resolve(appRoot, "data"), storage: "temporary" };
}

// Today's date (or the date of a given moment) as YYYY-MM-DD, in the time zone of the audience.
export function dayOf(env = process.env, when = new Date()) {
  const zone = String(env.TZ_NAME || "Asia/Amman");
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(when);
  } catch {
    return when.toISOString().slice(0, 10);
  }
}

export function openDatabase({ env = process.env, appRoot = process.cwd() } = {}) {
  const { dir, storage } = dataFolder(env, appRoot);
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "dr-salma.sqlite");
  const fresh = !existsSync(file);
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 3000;");
  db.exec(SCHEMA);

  const q = {
    metaGet: db.prepare("SELECT value FROM meta WHERE key = ?"),
    metaSet: db.prepare("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"),
    event: db.prepare("INSERT INTO events (day, name, lang, route, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT(day, name, lang, route) DO UPDATE SET n = n + 1"),
    eventRows: db.prepare("SELECT COUNT(*) AS c FROM events WHERE day = ?"),
    eventHas: db.prepare("SELECT 1 AS x FROM events WHERE day = ? AND name = ? AND lang = ? AND route = ?"),
    share: db.prepare("INSERT INTO shares (day, kind, channel, lang, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT(day, kind, channel, lang) DO UPDATE SET n = n + 1"),
    sharesSince: db.prepare("SELECT day, kind, channel, lang, n FROM shares WHERE day >= ? ORDER BY day DESC, n DESC"),
    answer: db.prepare("INSERT INTO answers (day, lang, engine, kind, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT(day, lang, engine, kind) DO UPDATE SET n = n + 1"),
    usageRow: db.prepare("INSERT INTO usage (day) VALUES (?) ON CONFLICT(day) DO NOTHING"),
    usageGet: db.prepare("SELECT * FROM usage WHERE day = ?"),
    cacheGet: db.prepare("SELECT payload, created_at FROM cache WHERE fp = ?"),
    cacheHit: db.prepare("UPDATE cache SET hits = hits + 1 WHERE fp = ?"),
    cachePut: db.prepare("INSERT INTO cache (fp, edition, lang, payload, created_at, hits) VALUES (?, ?, ?, ?, ?, 0) ON CONFLICT(fp) DO UPDATE SET payload = excluded.payload, created_at = excluded.created_at, edition = excluded.edition"),
    cachePurgeOld: db.prepare("DELETE FROM cache WHERE created_at < ? OR edition <> ?"),
    cacheCount: db.prepare("SELECT COUNT(*) AS c FROM cache"),
    cacheClear: db.prepare("DELETE FROM cache"),
    feedbackAdd: db.prepare("INSERT INTO feedback (at, lang, helpful, question, engine, card_ids, note) VALUES (?, ?, ?, ?, ?, ?, ?)"),
    feedbackList: db.prepare("SELECT id, at, lang, helpful, question, engine, card_ids, note FROM feedback ORDER BY id DESC LIMIT ?"),
    feedbackTotals: db.prepare("SELECT SUM(helpful = 1) AS yes, SUM(helpful = 0) AS no FROM feedback"),
    feedbackDelete: db.prepare("DELETE FROM feedback WHERE id = ?"),
    gapAdd: db.prepare("INSERT INTO gaps (fp, first_at, last_at, lang, n, question, near, engine) VALUES (?, ?, ?, ?, 1, ?, ?, ?) ON CONFLICT(fp) DO UPDATE SET n = n + 1, last_at = excluded.last_at"),
    gapList: db.prepare("SELECT fp, first_at, last_at, lang, n, question, near, engine FROM gaps ORDER BY last_at DESC LIMIT ?"),
    gapDelete: db.prepare("DELETE FROM gaps WHERE fp = ?"),
    reviewAll: db.prepare("SELECT id, type, status, reviewer, note, at FROM review"),
    reviewSet: db.prepare("INSERT INTO review (id, type, status, reviewer, note, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET type = excluded.type, status = excluded.status, reviewer = excluded.reviewer, note = excluded.note, at = excluded.at"),
    reviewLog: db.prepare("INSERT INTO review_log (id, status, reviewer, note, at) VALUES (?, ?, ?, ?, ?)"),
    reviewLogAll: db.prepare("SELECT n, id, status, reviewer, note, at FROM review_log ORDER BY n DESC LIMIT ?"),
    eventsSince: db.prepare("SELECT day, name, lang, route, n FROM events WHERE day >= ? ORDER BY day DESC, n DESC"),
    answersSince: db.prepare("SELECT day, lang, engine, kind, n FROM answers WHERE day >= ? ORDER BY day DESC"),
    usageSince: db.prepare("SELECT * FROM usage WHERE day >= ? ORDER BY day DESC")
  };

  const USAGE_COLUMNS = new Set(["ai_calls", "ai_failures", "cache_hits", "over_limit", "voice_calls", "voice_chars", "voice_cache_hits"]);
  const bumps = {};
  for (const col of USAGE_COLUMNS) bumps[col] = db.prepare(`UPDATE usage SET ${col} = ${col} + ? WHERE day = ?`);

  const today = () => dayOf(env);
  const now = () => new Date().toISOString();

  const api = {
    db,
    dir,
    file,
    storage,
    fresh,
    today,

    // A long random value kept beside the data; used to sign the supervisor's cookie.
    secret(name) {
      const row = q.metaGet.get(name);
      if (row) return row.value;
      const value = randomBytes(32).toString("hex");
      q.metaSet.run(name, value);
      return value;
    },

    // Anonymous daily counts. At most `maxRows` different rows a day, so the table cannot be flooded.
    countEvent(name, lang, route, maxRows = 400) {
      const day = today();
      if (!q.eventHas.get(day, name, lang, route) && q.eventRows.get(day).c >= maxRows) return false;
      q.event.run(day, name, lang, route);
      return true;
    },
    // A share: what was shared (a video, a correction, a topic...) and through which channel. Nothing else.
    countShare(kind, channel, lang) {
      q.share.run(today(), kind, channel, lang);
    },
    sharesSince(day) {
      return q.sharesSince.all(day);
    },
    countAnswer(lang, engine, kind) {
      q.answer.run(today(), lang, engine, kind);
    },

    usage(day = today()) {
      q.usageRow.run(day);
      return q.usageGet.get(day);
    },
    bump(column, by = 1) {
      if (!USAGE_COLUMNS.has(column)) return;
      const day = today();
      q.usageRow.run(day);
      bumps[column].run(by, day);
    },

    cacheGet(fp) {
      const row = q.cacheGet.get(fp);
      if (!row) return null;
      try {
        const value = JSON.parse(row.payload);
        q.cacheHit.run(fp);
        return value;
      } catch {
        return null;
      }
    },
    cachePut(fp, edition, lang, payload) {
      q.cachePut.run(fp, edition, lang, JSON.stringify(payload), now());
    },
    cachePurge(edition, days) {
      const before = new Date(Date.now() - days * 86400000).toISOString();
      q.cachePurgeOld.run(before, edition);
    },
    cacheCount() {
      return q.cacheCount.get().c;
    },
    cacheClear() {
      q.cacheClear.run();
    },

    addFeedback({ lang, helpful, question, engine, cardIds, note }) {
      q.feedbackAdd.run(now(), lang, helpful ? 1 : 0, question, engine, cardIds, note);
    },
    listFeedback(limit = 200) {
      return q.feedbackList.all(limit);
    },
    feedbackTotals() {
      const row = q.feedbackTotals.get();
      return { yes: Number(row.yes || 0), no: Number(row.no || 0) };
    },
    deleteFeedback(id) {
      return q.feedbackDelete.run(id).changes > 0;
    },

    addGap({ fp, lang, question, near, engine }) {
      const at = now();
      q.gapAdd.run(fp, at, at, lang, question, near, engine);
    },
    listGaps(limit = 200) {
      return q.gapList.all(limit);
    },
    deleteGap(fp) {
      return q.gapDelete.run(fp).changes > 0;
    },

    reviewMap() {
      const out = {};
      for (const r of q.reviewAll.all()) out[r.id] = r;
      return out;
    },
    setReview({ id, type, status, reviewer, note }) {
      const at = now();
      q.reviewSet.run(id, type, status, reviewer, note, at);
      q.reviewLog.run(id, status, reviewer, note, at);
      return { id, type, status, reviewer, note, at };
    },
    reviewHistory(limit = 500) {
      return q.reviewLogAll.all(limit);
    },

    eventsSince(day) {
      return q.eventsSince.all(day);
    },
    answersSince(day) {
      return q.answersSince.all(day);
    },
    usageSince(day) {
      return q.usageSince.all(day);
    },

    // A clean copy of the whole database in one file (the backup the supervisor downloads).
    snapshot(target) {
      db.exec(`VACUUM INTO '${String(target).replace(/'/g, "''")}'`);
      return target;
    },

    close() {
      try {
        db.close();
      } catch {
        /* already closed */
      }
    }
  };
  return api;
}
