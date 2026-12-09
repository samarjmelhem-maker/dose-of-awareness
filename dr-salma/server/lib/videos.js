// What it does: keeps the videos that the campaign's doctors and the supervisor send as links, and the contributor
//   codes that allow them to send one.
//   A contributor is given a code and a six-digit PIN by the supervisor in the logbook. The PIN is shown once and kept
//   only as a salted, slow fingerprint. A sent video waits as "pending" until the supervisor approves it; only approved
//   videos are listed to the app (GET /api/videos), in the same item shape as kb/authored/videos.json.
// What it keeps: the link, the title, the speaker's name and role, the language, and which contributor code sent it.
//   Never the sender's network address, device or anything else about the visit.
// What it costs: nothing. No file is uploaded; a video stays on its own video site.

import { randomBytes, randomInt, scryptSync, timingSafeEqual, createHash } from "node:crypto";

// The video sites a link may point to. Kept in step with tools/build-videos.mjs (the checks compare the two lists).
export const HOSTS = [
  "youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com",
  "instagram.com", "www.instagram.com",
  "facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch",
  "tiktok.com", "www.tiktok.com", "vm.tiktok.com",
  "x.com", "twitter.com",
  "vimeo.com", "player.vimeo.com",
];
// The sites whose player may be shown inside the page when embedding is switched on.
export const EMBEDDABLE = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com", "vimeo.com", "player.vimeo.com"];
export const BY = ["supervisor", "doctor"];
export const SHELVES = ["children", "pregnancy", "medicines", "gyn", "diseases", "vaccines", ""];
export const STATUSES = ["pending", "approved", "hidden"];
const LANGS = ["ar", "en", "both"];

// The same rule as linkProblem in tools/build-videos.mjs.
export function linkProblem(url, hosts = HOSTS) {
  let parsed;
  try { parsed = new URL(url); } catch { return "the link is not a full address"; }
  if (parsed.protocol !== "https:") return "the link must start with https://";
  if (parsed.username || parsed.password) return "the link must not carry a user name";
  if (!hosts.includes(parsed.hostname.toLowerCase())) return `links to ${parsed.hostname} are not on the list of allowed sites`;
  return "";
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS contributors (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL DEFAULT '',
  by TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  last_used TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contributor TEXT NOT NULL DEFAULT '',
  by TEXT NOT NULL,
  url TEXT NOT NULL,
  title_ar TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  summary_ar TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  speaker_ar TEXT NOT NULL DEFAULT '',
  speaker_en TEXT NOT NULL DEFAULT '',
  role_ar TEXT NOT NULL DEFAULT '',
  role_en TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL,
  minutes REAL NOT NULL DEFAULT 0,
  shelf TEXT NOT NULL DEFAULT '',
  topics TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;

// Codes avoid letters and digits that are easy to confuse (0 and O, 1 and I and L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const showCode = (code) => code.slice(0, 4) + "-" + code.slice(4);
const cleanCode = (value) => String(value || "").toUpperCase().replace(/[\s-]+/g, "");
const newPin = () => String(randomInt(0, 1000000)).padStart(6, "0");
const fingerprint = (pin, salt) => scryptSync(String(pin), Buffer.from(salt, "hex"), 32);
const sameText = (a, b) => timingSafeEqual(createHash("sha256").update(String(a)).digest(), createHash("sha256").update(String(b)).digest());

// A text a person typed: one line, no control characters, a length limit. A text that starts like a spreadsheet
// formula is refused, so that no cell of a later copy can run.
export const FORMULA = /^[=+\-@\t\r]/;
function line(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

// A text given either as one string (in the video's language) or as { ar, en }.
function pair(value, lang, max) {
  if (value && typeof value === "object" && !Array.isArray(value)) return { ar: line(value.ar, max), en: line(value.en, max) };
  const one = line(value, max);
  if (!one) return { ar: "", en: "" };
  if (lang === "en") return { ar: "", en: one };
  if (lang === "ar") return { ar: one, en: "" };
  return /[؀-ۿ]/.test(one) ? { ar: one, en: "" } : { ar: "", en: one };
}

// Reads and checks the fields of a video, from a contributor or from the supervisor's edit.
// Returns { fields } or { error, field?, reason? }.
export function readVideo(body, { hosts = HOSTS, partial = false, topicIds = new Set() } = {}) {
  const b = body && typeof body === "object" ? body : {};
  const out = {};
  const missing = [];
  const lang = typeof b.lang === "string" ? b.lang.trim() : "";
  if (lang || !partial) {
    if (!LANGS.includes(lang)) missing.push("lang");
    else out.lang = lang;
  }
  const speaker = b.speaker && typeof b.speaker === "object" ? b.speaker : {};
  const texts = {
    title: pair(b.title, lang, 120),
    summary: pair(b.summary, lang, 400),
    speaker: pair(speaker.name !== undefined ? speaker.name : b.speakerName, lang, 80),
    role: pair(speaker.role !== undefined ? speaker.role : b.speakerRole, lang, 100)
  };
  const given = {
    title: b.title !== undefined,
    summary: b.summary !== undefined,
    speaker: speaker.name !== undefined || b.speakerName !== undefined,
    role: speaker.role !== undefined || b.speakerRole !== undefined
  };
  for (const key of ["title", "speaker", "role"]) {
    const t = texts[key];
    if (!partial || given[key]) {
      if ((t.ar + t.en).length < 2) missing.push(key);
    }
  }
  let url = "";
  if (!partial || b.url !== undefined) {
    url = typeof b.url === "string" ? b.url.trim() : "";
    if (!url) missing.push("url");
  }
  if (missing.length) return { error: "missing", fields: missing };

  for (const key of Object.keys(texts)) {
    for (const l of ["ar", "en"]) {
      if (FORMULA.test(texts[key][l])) return { error: "formula", field: key };
    }
  }
  if (url) {
    if (url.length > 500) return { error: "link", reason: "the link is too long" };
    const problem = linkProblem(url, hosts);
    if (problem) return { error: "link", reason: problem };
    out.url = url;
  }
  for (const key of Object.keys(texts)) {
    if (!partial || given[key]) {
      out[key + "_ar"] = texts[key].ar;
      out[key + "_en"] = texts[key].en;
    }
  }
  if (b.minutes !== undefined && b.minutes !== "" && b.minutes !== null) {
    const m = Number(b.minutes);
    if (!(Number.isFinite(m) && m > 0 && m < 240)) return { error: "minutes" };
    out.minutes = Math.round(m * 100) / 100;
  }
  if (b.shelf !== undefined) {
    if (!SHELVES.includes(b.shelf)) return { error: "shelf" };
    out.shelf = b.shelf;
  }
  if (b.topics !== undefined) {
    const list = (Array.isArray(b.topics) ? b.topics : String(b.topics).split(/[\s,]+/)).map((s) => String(s).trim()).filter(Boolean);
    if (list.some((id) => !topicIds.has(id))) return { error: "topics" };
    out.topics = list.slice(0, 6).join(" ");
  }
  return { fields: out };
}

export function createVideoStore({ database, hosts = HOSTS, topicIds = new Set() }) {
  const db = database.db;
  db.exec(SCHEMA);
  const q = {
    contributors: db.prepare("SELECT code, label, by, pin_salt, pin_hash, active, created_at, last_used FROM contributors ORDER BY created_at DESC"),
    contributorAdd: db.prepare("INSERT INTO contributors (code, label, by, pin_salt, pin_hash, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)"),
    contributorPin: db.prepare("UPDATE contributors SET pin_salt = ?, pin_hash = ? WHERE code = ?"),
    contributorActive: db.prepare("UPDATE contributors SET active = ? WHERE code = ?"),
    contributorUsed: db.prepare("UPDATE contributors SET last_used = ? WHERE code = ?"),
    contributorDelete: db.prepare("DELETE FROM contributors WHERE code = ?"),
    contributorCounts: db.prepare("SELECT contributor, COUNT(*) AS n FROM videos GROUP BY contributor"),
    videoAdd: db.prepare(`INSERT INTO videos (contributor, by, url, title_ar, title_en, summary_ar, summary_en, speaker_ar, speaker_en, role_ar, role_en, lang, minutes, shelf, topics, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', 'pending', ?, ?)`),
    videoGet: db.prepare("SELECT * FROM videos WHERE id = ?"),
    videoAll: db.prepare("SELECT * FROM videos ORDER BY id DESC LIMIT ?"),
    videoApproved: db.prepare("SELECT * FROM videos WHERE status = 'approved' ORDER BY id DESC LIMIT 200"),
    videoStatus: db.prepare("UPDATE videos SET status = ?, updated_at = ? WHERE id = ?"),
    videoDelete: db.prepare("DELETE FROM videos WHERE id = ?"),
    videoCounts: db.prepare("SELECT status, COUNT(*) AS n FROM videos GROUP BY status")
  };
  const EDITABLE = new Set(["url", "title_ar", "title_en", "summary_ar", "summary_en", "speaker_ar", "speaker_en", "role_ar", "role_en", "lang", "minutes", "shelf", "topics"]);
  const now = () => new Date().toISOString();
  // A fixed salt for the stand-in check when a code is unknown, so that an unknown code costs the same time.
  const decoy = { pin_salt: randomBytes(16).toString("hex"), pin_hash: randomBytes(32).toString("hex") };

  function setPin(code) {
    const pin = newPin();
    const salt = randomBytes(16).toString("hex");
    q.contributorPin.run(salt, fingerprint(pin, salt).toString("hex"), code);
    return pin;
  }

  function publicContributor(row, counts = {}) {
    return { code: showCode(row.code), label: row.label, by: row.by, active: row.active === 1, created_at: row.created_at, last_used: row.last_used, videos: counts[row.code] || 0 };
  }

  // A video as the app reads it: the item shape of kb/authored/videos.json.
  function asItem(row) {
    const both = (ar, en) => ({ ar: ar || en, en: en || ar });
    const topics = row.topics ? row.topics.split(" ").filter(Boolean) : [];
    return {
      id: "v-s-" + row.id,
      title: both(row.title_ar, row.title_en),
      summary: both(row.summary_ar, row.summary_en),
      by: row.by,
      speaker: { name: both(row.speaker_ar, row.speaker_en), role: both(row.role_ar, row.role_en) },
      lang: row.lang,
      date: String(row.created_at).slice(0, 10),
      minutes: row.minutes || 0,
      source: { kind: "link", url: row.url, poster: "" },
      shelf: row.shelf || "",
      topics,
      cards: [],
      reviewed: true
    };
  }

  return {
    hosts,

    addContributor({ label, by }) {
      const name = line(label, 80);
      if (name.length < 2) return { error: "label" };
      if (FORMULA.test(name)) return { error: "formula", field: "label" };
      if (!BY.includes(by)) return { error: "by" };
      let code = newCode();
      const taken = new Set(q.contributors.all().map((r) => r.code));
      while (taken.has(code)) code = newCode();
      const salt = randomBytes(16).toString("hex");
      q.contributorAdd.run(code, name, by, salt, randomBytes(32).toString("hex"), now());
      const pin = setPin(code);
      const row = q.contributors.all().find((r) => r.code === code);
      return { contributor: publicContributor(row), pin };
    },
    find(code) {
      const c = cleanCode(code);
      return q.contributors.all().find((r) => r.code === c) || null;
    },
    newPin(code) {
      const row = this.find(code);
      if (!row) return null;
      return setPin(row.code);
    },
    setActive(code, active) {
      const row = this.find(code);
      if (!row) return false;
      q.contributorActive.run(active ? 1 : 0, row.code);
      return true;
    },
    deleteContributor(code) {
      const row = this.find(code);
      if (!row) return false;
      return q.contributorDelete.run(row.code).changes > 0;
    },
    contributors() {
      const counts = {};
      for (const r of q.contributorCounts.all()) counts[r.contributor] = r.n;
      return q.contributors.all().map((r) => publicContributor(r, counts));
    },

    // The code is compared with every stored code, and the PIN's fingerprint with the stored one, in constant time.
    // An unknown code still costs one fingerprint, so the answer time tells nothing.
    check(code, pin) {
      const given = cleanCode(code);
      let match = null;
      for (const row of q.contributors.all()) if (sameText(row.code, given) && !match) match = row;
      const target = match || decoy;
      const pinText = /^\d{6}$/.test(String(pin || "")) ? String(pin) : "x";
      const ok = timingSafeEqual(fingerprint(pinText, target.pin_salt), Buffer.from(target.pin_hash, "hex"));
      if (!match || !ok || match.active !== 1 || pinText === "x") return null;
      return match;
    },

    submit(contributor, fields) {
      const t = now();
      q.contributorUsed.run(t, contributor.code);
      const info = q.videoAdd.run(contributor.code, contributor.by, fields.url, fields.title_ar, fields.title_en, fields.summary_ar || "", fields.summary_en || "", fields.speaker_ar, fields.speaker_en, fields.role_ar, fields.role_en, fields.lang, fields.minutes || 0, t, t);
      return Number(info.lastInsertRowid);
    },

    get(id) {
      return q.videoGet.get(Number(id)) || null;
    },
    all(limit = 500) {
      return q.videoAll.all(limit).map((row) => ({ ...row, contributor: row.contributor ? showCode(row.contributor) : "" }));
    },
    approvedItems() {
      return q.videoApproved.all().map(asItem);
    },
    counts() {
      const out = { pending: 0, approved: 0, hidden: 0 };
      for (const r of q.videoCounts.all()) out[r.status] = r.n;
      return out;
    },
    setStatus(id, status) {
      if (!STATUSES.includes(status)) return false;
      return q.videoStatus.run(status, now(), Number(id)).changes > 0;
    },
    edit(id, body) {
      const row = this.get(id);
      if (!row) return { error: "not_found" };
      const read = readVideo(body, { hosts, partial: true, topicIds });
      if (read.error) return read;
      const keys = Object.keys(read.fields).filter((k) => EDITABLE.has(k));
      if (!keys.length) return { error: "missing", fields: [] };
      const next = { ...row, ...read.fields };
      for (const key of ["title", "speaker", "role"]) {
        if ((next[key + "_ar"] + next[key + "_en"]).length < 2) return { error: "missing", fields: [key] };
      }
      const sets = keys.map((k) => `${k} = ?`).join(", ");
      db.prepare(`UPDATE videos SET ${sets}, updated_at = ? WHERE id = ?`).run(...keys.map((k) => read.fields[k]), now(), row.id);
      return { video: this.get(row.id) };
    },
    remove(id) {
      return q.videoDelete.run(Number(id)).changes > 0;
    },
    asItem
  };
}
