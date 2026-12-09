// What it does: sends one instruction and one question to the AI service the owner has chosen, and returns its text.
//   Nothing about any service is written here: the address, the key, the model name and the request style all come
//   from the settings of the host (see .env.example).
// What it costs: one paid request per call. The answer pipeline calls it only when no reviewed answer fits, and never
//   for danger signs. With no key set, the server answers from the reviewed text only.
// Use: const ai = createAI(process.env); if (ai.configured) { const { text } = await ai.complete({ system, user }); }
//
// Two request styles are understood (AI_API_STYLE):
//   "chat"      body { model, messages: [{ role, content }], max_tokens, temperature }
//               key sent as "Authorization: Bearer <key>"; the reply is read at choices[0].message.content
//   "messages"  body { model, system, messages, max_tokens, temperature }
//               key sent in the header named by AI_KEY_HEADER (default x-api-key); the reply is read at content[0].text

const int = (value, fallback, min, max) => {
  const n = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

function jsonSetting(value, name) {
  const raw = String(value || "").trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch {
    /* reported below */
  }
  console.warn(`[settings] ${name} is not a JSON object and was ignored.`);
  return {};
}

// The text of the reply, whichever of the two shapes the service used.
function readReply(data, style) {
  if (!data || typeof data !== "object") return "";
  const fromParts = (parts) =>
    Array.isArray(parts)
      ? parts.map((p) => (typeof p === "string" ? p : p && typeof p.text === "string" ? p.text : "")).join("")
      : "";
  if (style === "messages") {
    return fromParts(data.content) || "";
  }
  const message = data.choices && data.choices[0] && data.choices[0].message;
  if (!message) return "";
  return typeof message.content === "string" ? message.content : fromParts(message.content);
}

export function createAI(env = process.env, { fetchImpl = globalThis.fetch } = {}) {
  const url = String(env.AI_API_URL || "").trim();
  const key = String(env.AI_API_KEY || "").trim();
  const model = String(env.AI_MODEL || "").trim();
  const style = String(env.AI_API_STYLE || "chat").trim().toLowerCase() === "messages" ? "messages" : "chat";
  const keyHeader = String(env.AI_KEY_HEADER || "x-api-key").trim() || "x-api-key";
  const extraHeaders = jsonSetting(env.AI_HEADERS, "AI_HEADERS");
  const extraBody = jsonSetting(env.AI_BODY_EXTRA, "AI_BODY_EXTRA");
  const timeoutMs = int(env.AI_TIMEOUT_MS, 20000, 1000, 120000);
  const maxTokens = int(env.AI_MAX_TOKENS, 450, 64, 4000);
  const temperature = 0.2;
  const configured = Boolean(/^https?:\/\//i.test(url) && key && model);

  async function complete({ system, user, maxTokens: cap } = {}) {
    if (!configured) {
      const e = new Error("The AI service is not set up.");
      e.code = "not_configured";
      throw e;
    }
    const limit = Math.min(cap || maxTokens, maxTokens);
    const headers = { "Content-Type": "application/json", Accept: "application/json", ...extraHeaders };
    let body;
    if (style === "messages") {
      headers[keyHeader] = key;
      body = { model, system, messages: [{ role: "user", content: user }], max_tokens: limit, temperature, ...extraBody };
    } else {
      headers.Authorization = "Bearer " + key;
      body = {
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ],
        max_tokens: limit,
        temperature,
        ...extraBody
      };
    }

    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, { method: "POST", headers, body: JSON.stringify(body), signal: control.signal });
      if (!res.ok) {
        const e = new Error("The AI service answered with status " + res.status + ".");
        e.code = res.status === 429 ? "busy" : "http_" + res.status;
        throw e;
      }
      const data = await res.json();
      const text = readReply(data, style);
      if (!text.trim()) {
        const e = new Error("The AI service sent an empty reply.");
        e.code = "empty";
        throw e;
      }
      return { text };
    } catch (err) {
      if (err && err.name === "AbortError") {
        const e = new Error("The AI service took too long.");
        e.code = "timeout";
        throw e;
      }
      if (err && !err.code) err.code = "network";
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  return { configured, style, maxTokens, timeoutMs, complete };
}
