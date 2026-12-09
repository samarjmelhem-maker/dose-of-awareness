// What it does: the browser's side of the campaign server. It finds out, once per session, whether a server is there
//   and what it offers, then asks it for a written answer or for spoken audio, sends the anonymous counts and the
//   feedback a person chose to send, and reads the specialists' sign-off.
// What it costs: nothing here. On the server, a written AI answer or a newly spoken sentence may cost; the server
//   holds the limits. Reviewed answers, danger signs and counts are free.
// Use: const server = createServerEngine({ config }); const { ok, ai, voice } = await server.probe();
//      const answer = await server.ask({ text, lang, country, about, history });     // null when it did not work
//      const audio = await server.speak(text, lang);                                // a Blob, or null
// Where the server is (config.api.base):
//   "auto"            "api/" beside the page, and only when the server itself says it is there: the small file
//                     assets/js/server-flag.js says "false" on a plain file host and "true" when the campaign server
//                     serves it. A static copy therefore never sends a request that fails.
//   "https://…"       a full address, for a static copy or a phone app that uses a server somewhere else
//   ""                no server: every call returns quietly with nothing
// Every failure is silent: the app then answers from the phone as it always can.
// env (all optional, for the conversation and for the checks): { fetch, location, storage, preview, inFrame, serverHere }
//   preview: true     the conversation says that this is the preview frame, where requests to other addresses are
//                     blocked: nothing is called at all.
//   serverHere        overrides the flag file (used by the checks).

import { serverHere as flagFile } from "../server-flag.js";

const PROBE_MS = 4000;
const ASK_MS = 20000;
const SPEAK_MS = 20000;
const SESSION_KEY = "drsalma.api";

export function createServerEngine({ config = {}, env = {} } = {}) {
  const g = typeof globalThis !== "undefined" ? globalThis : {};
  const fetchImpl = env.fetch || (typeof g.fetch === "function" ? g.fetch.bind(g) : null);
  const loc = env.location || g.location || null;
  const session = env.storage !== undefined ? env.storage : safeSession();

  function safeSession() {
    try {
      return g.sessionStorage || null;
    } catch {
      return null;
    }
  }

  // A frame that cannot reach its own server: the preview frame, or a framed page with no web address of its own.
  // A page framed by the institution's site (?embed=1) has its own address and may call its server as usual.
  function blockedFrame() {
    if (env.preview === true) return true;
    let framed = false;
    if (typeof env.inFrame === "boolean") framed = env.inFrame;
    else {
      try {
        framed = g.self !== g.top;
      } catch {
        framed = true;
      }
    }
    if (!framed) return false;
    const origin = loc && loc.origin;
    return !origin || origin === "null" || !/^https?:$/.test((loc && loc.protocol) || "");
  }

  // The address that ends in "/api/", or "" when there is no server to talk to.
  function resolveBase() {
    const setting = config.api && typeof config.api.base === "string" ? config.api.base.trim() : "auto";
    if (!setting || !fetchImpl) return "";
    if (blockedFrame()) return "";
    const full = (address) => address.replace(/\/+$/, "") + "/api/";
    if (/^https?:\/\//i.test(setting)) return full(setting);
    if (setting !== "auto") return "";
    // "auto": only when the campaign server itself serves these pages (it then answers the flag file with "true").
    const here = typeof env.serverHere === "boolean" ? env.serverHere : flagFile === true;
    if (!here) return "";
    const protocol = (loc && loc.protocol) || "";
    if (!/^https?:$/.test(protocol)) return "";
    try {
      return new URL("api/", (g.document && g.document.baseURI) || loc.href).href;
    } catch {
      return "";
    }
  }

  const base = resolveBase();
  const OFF = Object.freeze({ ok: false, ai: false, voice: false });
  let probing = null;
  let found = null;
  let reviewing = null;

  // One request with a time limit, joined to the caller's own signal.
  async function call(path, { method = "GET", body, ms, signal, raw = false } = {}) {
    if (!base || !fetchImpl) return null;
    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), ms);
    const onAbort = () => control.abort();
    if (signal) {
      if (signal.aborted) control.abort();
      else signal.addEventListener("abort", onAbort, { once: true });
    }
    try {
      const init = { method, signal: control.signal, credentials: "omit", cache: "no-store" };
      if (body !== undefined) {
        // Sent as plain text on purpose: a page on another address then needs no extra round trip.
        init.headers = { "Content-Type": "text/plain;charset=UTF-8" };
        init.body = JSON.stringify(body);
      }
      const res = await fetchImpl(base + path, init);
      return raw ? res : { res, data: await res.json().catch(() => null) };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onAbort);
    }
  }

  // Is a server there, and what does it offer? Asked once per session.
  function probe() {
    if (found) return Promise.resolve(found);
    if (probing) return probing;
    if (!base) {
      found = OFF;
      return Promise.resolve(found);
    }
    try {
      const kept = session && JSON.parse(session.getItem(SESSION_KEY) || "null");
      if (kept && kept.base === base && Date.now() - kept.at < 30 * 60000) {
        found = { ok: !!kept.ok, ai: !!kept.ai, voice: !!kept.voice, edition: kept.edition || "", storage: kept.storage || "" };
        return Promise.resolve(found);
      }
    } catch {
      /* no session storage here */
    }
    probing = call("health", { ms: PROBE_MS }).then((out) => {
      const d = out && out.res.ok && out.data && out.data.ok === true ? out.data : null;
      found = d ? { ok: true, ai: !!d.ai, voice: !!d.voice, edition: d.edition || "", storage: d.storage || "" } : OFF;
      try {
        if (session) session.setItem(SESSION_KEY, JSON.stringify({ ...found, base, at: Date.now() }));
      } catch {
        /* the answer is simply asked again next time */
      }
      probing = null;
      return found;
    });
    return probing;
  }

  // -> the server's reply ({ kind, reply, lead, source_ids, card_ids, topic_ids, follow_up, pending, engine, … }),
  //    or { error, reply } when the server refused politely (too long, too many), or null when it could not be reached.
  async function ask(payload, { signal } = {}) {
    const state = await probe();
    if (!state.ok) return null;
    const p = payload || {};
    const body = {
      text: String(p.text || "").slice(0, 2000),
      lang: p.lang === "en" ? "en" : "ar",
      country: p.country || "",
      about: p.about || "",
      history: (Array.isArray(p.history) ? p.history : []).slice(-6).map((h) => ({ role: h.role === "user" ? "user" : "salma", text: String(h.text || "").slice(0, 600) }))
    };
    if (p.cardId) body.cardId = p.cardId;
    if (p.topicId) body.topicId = p.topicId;
    if (p.sectionKey) body.sectionKey = p.sectionKey;
    if (p.clarified) body.clarified = true;
    const out = await call("ask", { method: "POST", body, ms: ASK_MS, signal });
    if (!out || !out.data || typeof out.data !== "object") return null;
    if (out.res.ok && typeof out.data.reply === "string" && out.data.kind) return out.data;
    if (out.data.error && typeof out.data.reply === "string") return { error: out.data.error, reply: out.data.reply };
    return null;
  }

  // Spoken audio for a sentence, or null (no speech on the server, a limit reached, no connection).
  async function speak(text, lang, { signal } = {}) {
    const state = await probe();
    if (!state.ok || !state.voice) return null;
    const sentence = String(text || "").replace(/\s+/g, " ").trim();
    if (!sentence || sentence.length > 900) return null;
    const res = await call("speak", { method: "POST", body: { text: sentence, lang: lang === "en" ? "en" : "ar" }, ms: SPEAK_MS, signal, raw: true });
    if (!res || !res.ok || !/^audio\//i.test(res.headers.get("content-type") || "")) return null;
    try {
      const blob = await res.blob();
      return blob && blob.size > 64 ? blob : null;
    } catch {
      return null;
    }
  }

  // An anonymous count: a name, the language and the screen. Nothing about the person. Never waits, never fails loudly.
  function event(name, data = {}) {
    if (!base) return;
    probe().then((state) => {
      if (!state.ok) return;
      call("event", { method: "POST", body: { name: String(name || ""), lang: data.lang || "", route: String(data.route || "").replace(/^#/, "") }, ms: PROBE_MS });
    });
  }

  // Feedback the person chose to send: { helpful, question, engine, card_ids, note?, lang? } -> true when it arrived.
  async function feedback(data = {}) {
    const state = await probe();
    if (!state.ok) return false;
    const out = await call("feedback", {
      method: "POST",
      ms: PROBE_MS * 2,
      body: {
        helpful: data.helpful === true,
        question: String(data.question || "").slice(0, 600),
        engine: String(data.engine || ""),
        card_ids: Array.isArray(data.card_ids) ? data.card_ids.slice(0, 8) : [],
        note: String(data.note || "").slice(0, 500),
        lang: data.lang === "en" ? "en" : data.lang === "ar" ? "ar" : ""
      }
    });
    return Boolean(out && out.res.ok);
  }

  // The specialists' sign-off: { "<card or topic id>": { status, reviewer, at } }. Empty when there is no server.
  function review() {
    if (reviewing) return reviewing;
    reviewing = probe().then(async (state) => {
      if (!state.ok) return {};
      const out = await call("review", { ms: PROBE_MS });
      return out && out.res.ok && out.data && typeof out.data === "object" ? out.data : {};
    });
    return reviewing;
  }

  return { base, probe, ask, speak, event, feedback, review };
}
