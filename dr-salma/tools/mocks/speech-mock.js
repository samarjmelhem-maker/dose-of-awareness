// TEST ONLY. Never shipped: this file lives outside public/.
// What it does: stands in for the browser's own speech recognition, so that the checks can "dictate" a question.
//   In a page: add it before the app loads (it takes the place of the browser's recogniser).
//   In Node: import it, then pass env.speech = globalThis.__salmaMock.speech.Recognition to createConversation.
// Settings, through globalThis.__salmaMock.speech:
//   unsupported      the list of language tags the "browser" refuses, for example ["ar-JO"]
//   error            an error name to raise on start: "not-allowed", "audio-capture", "no-speech"
//   tried            every language tag that was tried, in order
//   say(alternatives) pretends the person spoke; alternatives is a list of what the browser thinks it heard
(function () {
  const M = (globalThis.__salmaMock = globalThis.__salmaMock || {});
  const P = (M.speech = {
    unsupported: [],
    error: "",
    tried: [],
    active: null,
    reset() {
      P.unsupported = [];
      P.error = "";
      P.tried.length = 0;
      P.active = null;
    },
    say(alternatives) {
      const rec = P.active;
      if (!rec) return false;
      const list = [].concat(alternatives).map((t) => ({ transcript: String(t), confidence: 0.5 }));
      const interim = Object.assign([list[0]], { isFinal: false });
      rec.onresult && rec.onresult({ resultIndex: 0, results: [interim] });
      const final = Object.assign(list.slice(), { isFinal: true });
      rec.onresult && rec.onresult({ resultIndex: 0, results: [final] });
      P.active = null;
      rec.onend && rec.onend({});
      return true;
    }
  });

  class Recognition {
    constructor() {
      this.lang = "";
      this.maxAlternatives = 1;
      this.interimResults = false;
      this.continuous = false;
      this.onresult = this.onerror = this.onend = this.onstart = null;
    }
    start() {
      P.tried.push(this.lang);
      const refuse = P.unsupported.includes(this.lang) ? "language-not-supported" : P.error;
      if (refuse) {
        setTimeout(() => {
          this.onerror && this.onerror({ error: refuse });
          this.onend && this.onend({});
        }, 1);
        return;
      }
      P.active = this;
      this.onstart && this.onstart({});
    }
    stop() {
      if (P.active === this) P.active = null;
      this.onend && this.onend({});
    }
    abort() {
      this.stop();
    }
  }

  P.Recognition = Recognition;
  if (typeof window !== "undefined") {
    window.SpeechRecognition = Recognition;
    window.webkitSpeechRecognition = Recognition;
  }
})();
