// What it does: turns a sentence into spoken audio through the speech service the owner has chosen, and keeps every
//   recording on disk so that the same sentence is paid for once only.
// What it costs: the speech service charges by the character, for new sentences only. A daily cap (VOICE_DAILY_CHARS)
//   bounds the spending; a sentence already recorded is served from the disk for free.
// Use: const voice = createVoice({ env, dir, database, limits }); if (voice.configured) await voice.speak(text, "ar")
//
// Nothing about any service is written in this file. The owner pastes one setting, VOICE_PROFILE, a JSON text:
//   { "url": "https://…/{voice}", "method": "POST",
//     "headers": { "<name of the key header>": "{key}", "Content-Type": "application/json" },
//     "body": { "text": "{text}", "…": "…" },
//     "voices": { "ar": "<voice id for Arabic>", "en": "<voice id for English>" },
//     "accept": "audio/mpeg" }
// The placeholders {text} {voice} {lang} {key} are filled in for each request ({key} from VOICE_API_KEY).
// Optional fields: "audioPath" (when the service replies with JSON holding the audio as base64, the dotted path to it),
//   "escape": "xml" (when "body" is a text in XML form), "langs": { "ar": "ar-JO", "en": "en-US" } (what {lang} becomes).

import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { readFile, writeFile, rename, readdir, stat, unlink, utimes } from "node:fs/promises";
import path from "node:path";

const int = (value, fallback, min, max) => {
  const n = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

function readProfile(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  try {
    const p = JSON.parse(text);
    if (!p || typeof p !== "object" || !/^https?:\/\//i.test(String(p.url || ""))) throw new Error("no url");
    if (!p.voices || typeof p.voices !== "object") p.voices = {};
    return p;
  } catch {
    console.warn("[settings] VOICE_PROFILE is not a usable JSON text; spoken answers stay off.");
    return null;
  }
}

const xmlEscape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

// Fills the placeholders in a text. `encode` adapts each value to the place it goes into (an address, an XML text …).
function fill(template, values, encode = (v) => v) {
  return String(template).replace(/\{(text|voice|lang|key)\}/g, (_, name) => encode(values[name] ?? "", name));
}

// The same for every text inside an object or a list (the JSON body of the request).
function fillDeep(value, values) {
  if (typeof value === "string") return fill(value, values);
  if (Array.isArray(value)) return value.map((v) => fillDeep(v, values));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = fillDeep(v, values);
    return out;
  }
  return value;
}

const dig = (obj, dotted) => String(dotted).split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

export function createVoice({ env = process.env, dir, database = null, limits = null, fetchImpl = globalThis.fetch } = {}) {
  const profile = readProfile(env.VOICE_PROFILE);
  const key = String(env.VOICE_API_KEY || "").trim();
  const timeoutMs = int(env.VOICE_TIMEOUT_MS, 20000, 1000, 120000);
  const cacheMb = int(env.VOICE_CACHE_MB, 300, 1, 100000);
  const type = (profile && typeof profile.accept === "string" && /^audio\/[\w.+-]+$/.test(profile.accept) && profile.accept) || "audio/mpeg";
  const configured = Boolean(profile);
  const folder = dir ? path.join(dir, "speech") : null;
  if (configured && folder) mkdirSync(folder, { recursive: true });
  const pending = new Map(); // fingerprint -> the request in flight, so two visitors never pay for the same sentence
  let writes = 0;

  const voiceFor = (lang) => String((profile && profile.voices && profile.voices[lang]) || "");

  function fingerprint(text, lang) {
    return createHash("sha256")
      .update([text, lang, voiceFor(lang), profile ? profile.url : ""].join("\u0000"))
      .digest("hex")
      .slice(0, 40);
  }

  async function request(text, lang) {
    const values = {
      text,
      voice: voiceFor(lang),
      lang: (profile.langs && profile.langs[lang]) || lang,
      key
    };
    const url = fill(profile.url, values, (v, name) => (name === "key" || name === "voice" || name === "lang" || name === "text" ? encodeURIComponent(v) : v));
    const headers = {};
    for (const [name, value] of Object.entries(profile.headers || {})) headers[name] = fill(value, values);
    if (!Object.keys(headers).some((h) => h.toLowerCase() === "accept")) headers.Accept = profile.audioPath ? "application/json" : type;
    const method = String(profile.method || "POST").toUpperCase();
    let body;
    if (method !== "GET" && profile.body != null) {
      if (typeof profile.body === "string") {
        const encode = profile.escape === "xml" ? (v, name) => (name === "text" ? xmlEscape(v) : v) : (v) => v;
        body = fill(profile.body, values, encode);
      } else {
        body = JSON.stringify(fillDeep(profile.body, values));
        if (!Object.keys(headers).some((h) => h.toLowerCase() === "content-type")) headers["Content-Type"] = "application/json";
      }
    }
    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, { method, headers, body, signal: control.signal });
      if (!res.ok) {
        const e = new Error("The speech service answered with status " + res.status + ".");
        e.code = res.status === 429 ? "busy" : "http_" + res.status;
        throw e;
      }
      let bytes;
      if (profile.audioPath) {
        const encoded = dig(await res.json(), profile.audioPath);
        bytes = Buffer.from(String(encoded || ""), "base64");
      } else {
        bytes = Buffer.from(await res.arrayBuffer());
      }
      if (bytes.length < 64) {
        const e = new Error("The speech service sent no audio.");
        e.code = "empty";
        throw e;
      }
      return bytes;
    } catch (err) {
      if (err && err.name === "AbortError") {
        const e = new Error("The speech service took too long.");
        e.code = "timeout";
        throw e;
      }
      if (err && !err.code) err.code = "network";
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // When the folder grows past its cap, the recordings unused for the longest time are removed.
  async function prune() {
    if (!folder) return;
    try {
      const names = (await readdir(folder)).filter((n) => n.endsWith(".audio"));
      const files = [];
      let total = 0;
      for (const name of names) {
        const s = await stat(path.join(folder, name));
        files.push({ name, size: s.size, used: s.mtimeMs });
        total += s.size;
      }
      const cap = cacheMb * 1024 * 1024;
      if (total <= cap) return;
      files.sort((a, b) => a.used - b.used);
      for (const f of files) {
        if (total <= cap * 0.9) break;
        await unlink(path.join(folder, f.name)).catch(() => {});
        total -= f.size;
      }
    } catch {
      /* the cache is a convenience; a failed clean-up never stops a request */
    }
  }

  // -> { bytes, type, cached } ; throws an error with .code ("not_configured", "limit", "busy", "timeout", …)
  async function speak(text, lang) {
    if (!configured) {
      const e = new Error("The speech service is not set up.");
      e.code = "not_configured";
      throw e;
    }
    const fp = fingerprint(text, lang);
    const file = folder ? path.join(folder, fp + ".audio") : null;
    if (file) {
      try {
        const bytes = await readFile(file);
        const t = new Date();
        utimes(file, t, t).catch(() => {});
        database?.bump("voice_cache_hits", 1);
        return { bytes, type, cached: true };
      } catch {
        /* not recorded yet */
      }
    }
    if (pending.has(fp)) return pending.get(fp);
    if (limits && !limits.voiceBudget(text.length)) {
      const e = new Error("Today's allowance for new speech is used up.");
      e.code = "limit";
      throw e;
    }
    const job = (async () => {
      database?.bump("voice_calls", 1);
      database?.bump("voice_chars", text.length);
      const bytes = await request(text, lang);
      if (file) {
        const tmp = file + "." + process.pid + ".tmp";
        try {
          await writeFile(tmp, bytes);
          await rename(tmp, file);
          if (++writes % 40 === 0) prune();
        } catch {
          await unlink(tmp).catch(() => {});
        }
      }
      return { bytes, type, cached: false };
    })();
    pending.set(fp, job);
    try {
      return await job;
    } finally {
      pending.delete(fp);
    }
  }

  return { configured, type, speak, fingerprint };
}
