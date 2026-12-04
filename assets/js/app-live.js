/* A Dose of Awareness: the live conversation with Dr Omar.
   This file is the line between the Dr Omar page and the voice service (see "live" in config.js). It opens a spoken
   conversation or a written one, passes on what is said, and reports back what Dr Omar answers. It draws nothing itself.
   Nothing is sent before the visitor agrees to the notice on the Dr Omar page. Without agreement, or when the service
   cannot be reached, the page answers from the reviewed lines kept on the device. */
(function () {
  "use strict";
  var DW = window.DW, C = DW.config, A = DW.app, V = C.live || {};
  var sdkP = null, voice = null, starting = false, gen = 0, H = {}, meter = null, route = "";
  var chat = null, chatP = null, chatLang = "", chatGen = 0, noted = false, job = null, hist = [], mem = "";

  /* Who may see the live conversation, and whether this browser can hold one. */
  function allowed() { return !!(V.voice || V.chat) && (V.on === true || (V.on === "review" && !!(A.previewOn || A.review))); }
  function online() { return /^(https?|capacitor|ionic):$/.test(location.protocol) && !A.framed && navigator.onLine !== false && typeof window.WebSocket === "function" && typeof window.Promise === "function"; }
  function canChat() { return allowed() && !!V.chat && online(); }
  function canVoice() { return allowed() && !!V.voice && online() && window.isSecureContext !== false && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }

  /* The visitor's answer to the notice: "1" agreed, "0" declined, "" not asked yet. Kept for this browser tab only. */
  function consent() { try { return window.sessionStorage.getItem("dw-live-ok") || mem; } catch (e) { return mem; } }
  function setConsent(v) { mem = v ? "1" : "0"; try { window.sessionStorage.setItem("dw-live-ok", mem); } catch (e) {} }

  function base() { return V.sdk || "assets/vendor/elevenlabs/"; }
  function url(f) { try { return new URL(base() + f, document.baseURI).href; } catch (e) { return base() + f; } }
  /* The service's browser library is part of this site and is fetched only when a live conversation is wanted. */
  function loadSDK() {
    if (window.ElevenLabsClient) return Promise.resolve(window.ElevenLabsClient);
    if (sdkP) return sdkP;
    sdkP = new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = base() + "client.js"; s.async = true;
      s.onload = function () { if (window.ElevenLabsClient) ok(window.ElevenLabsClient); else { sdkP = null; no(new Error("library")); } };
      s.onerror = function () { sdkP = null; no(new Error("library")); };
      document.head.appendChild(s);
    });
    return sdkP;
  }

  /* What Dr Omar said, as it is shown: without the stage directions meant for the voice, and without list or heading marks. */
  function clean(t) {
    t = String(t == null ? "" : t);
    try { if (window.ElevenLabsClient && window.ElevenLabsClient.stripAudioTags) t = window.ElevenLabsClient.stripAudioTags(t); } catch (e) {}
    return t.replace(/\[[a-z][a-z '\-]{1,28}\]/gi, " ").replace(/\*\*|__|`/g, "").replace(/^[ \t]*#{1,6}[ \t]*/gm, "").replace(/^[ \t]*[*\-•][ \t]+/gm, "• ")
      .replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n").trim();
  }
  /* The last few turns, so that a new connection can be told what was already said. */
  function remember(who, text) { text = String(text || "").replace(/\s+/g, " ").trim(); if (!text) return; hist.push({ who: who, text: text.slice(0, 280) }); if (hist.length > 8) hist = hist.slice(-8); }
  function recap() {
    if (!hist.length) return "";
    return "Page note: this conversation began earlier on the same page. What was said so far, oldest first. " + hist.map(function (h) { return (h.who === "user" ? "The person: " : "Dr Omar: ") + h.text; }).join(" ") + " Carry on from here without greeting again.";
  }
  function denied(e) { var n = (e && e.name) || "", m = String((e && e.message) || e || ""); return n === "NotAllowedError" || n === "SecurityError" || n === "NotFoundError" || /permission|denied|not allowed|requested device not found/i.test(m); }
  function why(e) { var n = (e && e.name) || ""; return n === "NotFoundError" ? "nomic" : denied(e) ? "denied" : (e && e.message) === "library" ? "library" : "connect"; }

  /* ------------------------------- the spoken conversation ------------------------------- */
  function endMeter() { clearInterval(meter); meter = null; }
  function startVoice(lang, hooks) {
    if (voice || starting) return Promise.resolve(false);
    if (!canVoice()) return Promise.reject(Object.assign(new Error("unavailable"), { kind: "unavailable" }));
    starting = true; H = hooks || {};
    var mine = ++gen, live = function () { return mine === gen; }, greeted = false;
    stopChat();
    var opts = function (type) {
      return {
        agentId: V.voice, connectionType: type, useWakeLock: true,
        overrides: { agent: { language: lang === "ar" ? "ar" : "en" } },
        workletPaths: { rawAudioProcessor: url("rawAudioProcessor.js"), audioConcatProcessor: url("audioConcatProcessor.js") },
        libsampleratePath: url("libsamplerate.worklet.js"),
        /* the line is known to this file before the page is told it is open, so that the page's first note can be sent */
        onConversationCreated: function (c) { if (live()) { voice = c; route = type; } },
        onConnect: function (p) { if (!live()) return; starting = false; if (H.onConnect) H.onConnect(p && p.conversationId); },
        onStatusChange: function (p) { if (live() && H.onStatus) H.onStatus(p && p.status); },
        onModeChange: function (p) { if (live() && H.onMode) H.onMode(p && p.mode); },
        onInterruption: function () { if (live() && H.onInterrupt) H.onInterrupt(); },
        onAgentResponseCorrection: function (p) { if (live() && H.onCorrect && p) H.onCorrect(clean(p.corrected_agent_response)); },
        onError: function (m) { if (live() && H.onError) H.onError(String(m || "")); },
        onMessage: function (m) {
          if (!live() || !m || !m.message) return;
          var agent = m.role === "agent" || m.source === "ai", text = agent ? clean(m.message) : String(m.message).replace(/\s+/g, " ").trim();
          if (!text) return;
          remember(agent ? "agent" : "user", text);
          if (agent) { if (H.onAgent) H.onAgent(text, !greeted); greeted = true; } else if (H.onUser) H.onUser(text);
        },
        onDisconnect: function (d) {
          if (!live()) return;
          var was = !!voice && !starting; voice = null; endMeter();
          if (was) { gen++; if (H.onEnd) H.onEnd((d && d.reason) || "agent", d); }
        }
      };
    };
    return loadSDK().then(function (SDK) {
      return SDK.Conversation.startSession(opts("webrtc")).catch(function (e) {
        if (!live() || denied(e)) throw e;
        /* some networks block the fast route: try once more over the plain one */
        return SDK.Conversation.startSession(opts("websocket"));
      });
    }).then(function (c) {
      if (!live()) { try { c.endSession(); } catch (e) {} return false; }
      voice = c; starting = false;
      var note = recap(); if (note) { try { c.sendContextualUpdate(note); } catch (e) {} }
      endMeter(); meter = setInterval(function () { var v = 0; if (!voice) return; try { v = voice.getOutputVolume() || 0; } catch (e) {} if (H.onLevel) H.onLevel(v); }, 90);
      return true;
    }, function (e) {
      if (live()) { starting = false; voice = null; endMeter(); }
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { kind: why(e) });
    });
  }
  function stopVoice() {
    var c = voice; gen++; voice = null; starting = false; endMeter();
    if (c) { try { var p = c.endSession(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  }
  function say(text) { if (!voice) return false; try { voice.sendUserMessage(String(text)); remember("user", text); return true; } catch (e) { return false; } }
  function muteMic(off) { if (voice) { try { voice.setMicMuted(!!off); } catch (e) {} } }
  function sound(on) { if (voice) { try { voice.setVolume({ volume: on ? 1 : 0 }); } catch (e) {} } }

  /* ------------------------------- the written conversation ------------------------------- */
  function openChat(lang) {
    lang = lang === "ar" ? "ar" : "en";
    if (chat && chatLang === lang) { var open = true; try { open = chat.isOpen(); } catch (e) {} if (open) return Promise.resolve(chat); chat = null; }
    if (chatP && chatLang === lang) return chatP;
    hangChat(); chatLang = lang; noted = false;
    var mine = ++chatGen, live = function () { return mine === chatGen; };
    chatP = loadSDK().then(function (SDK) {
      return SDK.Conversation.startSession({
        agentId: V.chat, textOnly: true, connectionType: "websocket",
        overrides: { agent: { language: lang }, conversation: { textOnly: true } },
        onConversationCreated: function (c) { if (live()) chat = c; },
        onAgentChatResponsePart: function (p) { if (live()) part(p); },
        onMessage: function (m) { if (live() && m && (m.role === "agent" || m.source === "ai")) done(m.message); },
        onDisconnect: function () { if (!live()) return; chat = null; chatP = null; fail("closed"); },
        onError: function () {}
      });
    }).then(function (c) {
      if (!live()) { try { c.endSession(); } catch (e) {} throw new Error("stale"); }
      chat = c;
      var note = recap(); if (note) { try { c.sendContextualUpdate(note); } catch (e) {} }
      return c;
    }, function (e) { if (live()) { chat = null; chatP = null; } throw e; });
    return chatP;
  }
  /* Closes the written line. A question that is waiting for its answer is left to the line that follows. */
  function hangChat() {
    var c = chat; chatGen++; chat = null; chatP = null;
    if (c) { try { var p = c.endSession(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  }
  function stopChat() { hangChat(); fail("closed"); }
  function arm(ms) { if (!job) return; clearTimeout(job.t); job.t = setTimeout(function () { fail("slow"); }, ms); }
  function part(p) {
    if (!job || !p) return;
    if (p.type === "start") job.buf = "";
    if (p.text) { job.buf += p.text; arm(20000); if (job.h.onPart) job.h.onPart(clean(job.buf)); }
    if (p.type === "stop") { clearTimeout(job.s); job.s = setTimeout(function () { if (job && job.buf) done(job.buf); }, 700); }
  }
  function done(text) {
    if (!job) return;
    var j = job, out = clean(text || j.buf); job = null; clearTimeout(j.t); clearTimeout(j.s);
    if (!out) { j.no(Object.assign(new Error("empty"), { kind: "empty" })); return; }
    remember("user", j.q); remember("agent", out); j.ok(out);
  }
  function fail(kind) { if (!job) return; var j = job; job = null; clearTimeout(j.t); clearTimeout(j.s); j.no(Object.assign(new Error(kind), { kind: kind })); }
  /* One typed question. onPart receives the answer as it is being written. The promise gives the finished answer. */
  function ask(text, lang, hooks) {
    return new Promise(function (ok, no) {
      if (!canChat()) { no(Object.assign(new Error("unavailable"), { kind: "unavailable" })); return; }
      if (job) { no(Object.assign(new Error("busy"), { kind: "busy" })); return; }
      job = { q: String(text), h: hooks || {}, ok: ok, no: no, buf: "", t: 0, s: 0 };
      arm(10000);
      openChat(lang).then(function (c) {
        if (!job || job.q !== String(text)) return;
        try {
          if (job.h.note && !noted) { noted = true; c.sendContextualUpdate("Page note: " + job.h.note); }
          c.sendUserMessage(String(text));
        } catch (e) { fail("connect"); }
      }, function () { fail("connect"); });
    });
  }
  /* Something the page showed without asking the service, so that Dr Omar knows about it. */
  function tell(text) {
    var c = voice || chat; text = "Page note: " + String(text || "");
    if (c) { try { c.sendContextualUpdate(text); } catch (e) {} }
  }
  function reset() { stopVoice(); stopChat(); hist = []; }

  DW.live = {
    allowed: allowed, canVoice: canVoice, canChat: canChat, consent: consent, setConsent: setConsent, preload: function () { if (allowed() && online()) loadSDK().catch(function () {}); },
    startVoice: startVoice, stopVoice: stopVoice, inCall: function () { return !!voice; }, route: function () { return route; }, starting: function () { return starting; }, say: say, muteMic: muteMic, sound: sound,
    ask: ask, busy: function () { return !!job; }, stopChat: stopChat, tell: tell, remember: remember, reset: reset, clean: clean
  };
})();
