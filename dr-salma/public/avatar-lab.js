// The bench of the character: one page that drives createAvatar() the way the app does, with a
// button for every state, gesture, expression and mouth shape, the switch between her 3D and
// 2D forms, speech from text and speech from a test tone.
//
// Options in the address: ?mode=auto|3d|2d  &pair=1 (3D and 2D side by side)
//   &size=phone|dock|face  &lang=ar|en  &calm=1 (reduced motion)  &quality=low|high  &enter=1

import { createAvatar } from "./assets/js/avatar/index.js";
import { VISEMES } from "./assets/js/avatar/lipsync.js";

const STATES = ["idle", "listening", "thinking", "speaking", "concerned"];
const GESTURES = ["wave", "nod", "shake", "explain", "point", "heart", "count", "stop", "tilt", "celebrate"];
const EXPRESSIONS = ["neutral", "smile", "warm", "serious", "surprised"];
const LINES = {
  ar: "أهلًا وسهلًا بكِ. كيف يمكن المساعدة اليوم؟",
  en: "Hello and welcome. How can Dr Salma help today?",
};

const params = new URLSearchParams(location.search);
const stages = document.getElementById("stages");
const note = document.getElementById("note");
const pair = params.get("pair") === "1";
if (pair) stages.setAttribute("data-pair", "");
if (params.get("size")) stages.setAttribute("data-size", params.get("size"));

const lab = { avatars: [], ready: false, error: null, tone: null, all, say, sweep, stopSound };
window.__lab = lab;

function all(fn) {
  return lab.avatars.map((a) => fn(a));
}
function say(text) {
  note.textContent = text;
}

function buttons(rowId, names, onPick, { toggle = false, first = -1 } = {}) {
  const row = document.getElementById(rowId);
  const made = [];
  names.forEach((name, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "lab-btn";
    b.textContent = name;
    b.dataset.name = name;
    if (toggle) b.setAttribute("aria-pressed", String(i === first));
    b.addEventListener("click", () => {
      if (toggle) for (const o of made) o.setAttribute("aria-pressed", String(o === b));
      onPick(name, b);
    });
    row.appendChild(b);
    made.push(b);
  });
  return made;
}
function press(made, name) {
  for (const b of made) b.setAttribute("aria-pressed", String(b.dataset.name === name));
}

// ---------------------------------------------------------------- speech from sound
// A test tone in place of a voice: a buzzing note whose colour sweeps from dark to bright and
// whose loudness pulses like syllables. Her mouth is driven from its live spectrum.
function sweep(audible) {
  stopSound();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return say("This browser has no sound engine; the test tone cannot run.");
  const ctx = new AC();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.55;
  const buzz = ctx.createOscillator();
  buzz.type = "sawtooth";
  buzz.frequency.value = 190;
  const colour = ctx.createBiquadFilter();
  colour.type = "bandpass";
  colour.Q.value = 2.2;
  const t = ctx.currentTime;
  colour.frequency.setValueAtTime(320, t);
  colour.frequency.exponentialRampToValueAtTime(900, t + 1.6);
  colour.frequency.exponentialRampToValueAtTime(2600, t + 3.4);
  colour.frequency.exponentialRampToValueAtTime(6500, t + 5);
  colour.frequency.exponentialRampToValueAtTime(420, t + 7);
  const syllables = ctx.createGain();
  syllables.gain.value = 0.55;
  const pulse = ctx.createOscillator();
  pulse.frequency.value = 3.6;
  const depth = ctx.createGain();
  depth.gain.value = 0.55;
  pulse.connect(depth).connect(syllables.gain);
  const out = ctx.createGain();
  out.gain.value = audible ? 0.06 : 0;
  buzz.connect(colour).connect(syllables).connect(analyser);
  analyser.connect(out).connect(ctx.destination);
  buzz.start();
  pulse.start();
  const data = new Uint8Array(analyser.frequencyBinCount);
  const read = () => {
    analyser.getByteFrequencyData(data);
    return data;
  };
  all((a) => {
    a.setState("speaking");
    a.speak.fromFrequency(read, { sampleRate: ctx.sampleRate, fftSize: analyser.fftSize });
  });
  const timer = setTimeout(stopSound, 7200);
  lab.tone = { ctx, timer, analyser };
  say(audible ? "Test tone playing…" : "Silent test tone running…");
}
function stopSound() {
  if (lab.level) {
    lab.level = null;
  }
  if (lab.tone) {
    clearTimeout(lab.tone.timer);
    try {
      lab.tone.ctx.close();
    } catch (e) {
      /* already closed */
    }
    lab.tone = null;
  }
  all((a) => {
    a.speak.stop();
    a.setState("idle");
  });
}
// Loudness only: a made-up loudness curve with pauses, to try the simplest driver.
function loudness() {
  stopSound();
  const t0 = performance.now();
  lab.level = () => {
    const t = (performance.now() - t0) / 1000;
    const phrase = Math.sin(t * 1.1) > -0.5 ? 1 : 0;
    return phrase * (0.45 + 0.4 * Math.sin(t * 9)) * (0.6 + 0.4 * Math.sin(t * 2.3));
  };
  all((a) => {
    a.setState("speaking");
    a.speak.fromLevel(() => (lab.level ? lab.level() : 0));
  });
  setTimeout(() => lab.level && stopSound(), 7000);
  say("Mouth driven by loudness only…");
}

// ---------------------------------------------------------------- start
async function makeStage(mode) {
  const el = document.createElement("div");
  el.className = "lab-stage";
  stages.appendChild(el);
  const avatar = await createAvatar(el, {
    lang: params.get("lang") === "en" ? "en" : "ar",
    reducedMotion: params.get("calm") === "1" ? true : undefined,
    quality: params.get("quality") || "auto",
    mode,
  });
  lab.avatars.push(avatar);
  return avatar;
}

async function start() {
  try {
    if (pair) {
      await makeStage("3d");
      await makeStage("2d");
    } else await makeStage(params.get("mode") || "auto");
    const main = lab.avatars[0];

    const modes = buttons("row-mode", ["3d", "2d"], (n) => {
      say("Switching to " + n + "…");
      main.setMode(n).then((now) => say("Showing the " + now + " form." + (now !== n ? " The 3D form is not available in this browser." : "")));
    }, { toggle: true, first: main.mode === "3d" ? 0 : 1 });
    main.onMode((m) => press(modes, m));
    if (pair || !main.isWebGL) for (const b of modes) b.disabled = true;

    buttons("row-entrance", ["entrance"], () => {
      say("Her first appearance…");
      Promise.all(all((a) => a.entrance())).then(() => say("Entrance finished."));
    });
    buttons("row-states", STATES, (n) => all((a) => a.setState(n)), { toggle: true, first: 0 });
    buttons("row-gestures", GESTURES, (n) => all((a) => a.gesture(n)));
    buttons("row-expressions", EXPRESSIONS, (n) => all((a) => a.setExpression(n)), { toggle: true, first: 0 });
    buttons("row-mouth", VISEMES, (n) => all((a) => (n === "rest" ? a.speak.stop() : a.speak.hold(n))), { toggle: true, first: 0 });

    const box = document.getElementById("say-text");
    box.value = LINES.ar;
    const speakText = (langOf) => {
      const text = box.value.trim() || LINES[langOf];
      all((a) => {
        a.setState("speaking");
        const picked = a.autoGesture(text, langOf);
        const run = a.speak.fromText(text, langOf, {});
        clearTimeout(lab.sayTimer);
        lab.sayTimer = setTimeout(() => a.setState("idle"), run.duration + 300);
        say("Mouthing the text (" + Math.round(run.duration / 100) / 10 + " s), gesture: " + picked);
      });
    };
    buttons("row-say", ["Say as Arabic", "Say as English", "Arabic sample", "English sample", "Stop"], (n) => {
      if (n === "Arabic sample") box.value = LINES.ar;
      else if (n === "English sample") box.value = LINES.en;
      else if (n === "Stop") stopSound();
      else speakText(n === "Say as Arabic" ? "ar" : "en");
    });
    buttons("row-sound", ["Test tone (silent)", "Test tone (audible)", "Loudness only", "Stop"], (n) => {
      if (n === "Stop") stopSound();
      else if (n === "Loudness only") loudness();
      else sweep(n === "Test tone (audible)");
    });
    buttons("row-view", ["look ahead", "look left", "look right", "look up", "look down", "pause", "resume"], (n) => {
      if (n === "pause") all((a) => a.pause());
      else if (n === "resume") all((a) => a.resume());
      else {
        const at = { "look ahead": [0, 0], "look left": [-1, 0], "look right": [1, 0], "look up": [0, 1], "look down": [0, -1] }[n];
        all((a) => a.lookAt(at[0], at[1]));
      }
    });
    buttons("row-size", ["roomy", "phone", "dock", "face"], (n) => {
      if (n === "roomy") stages.removeAttribute("data-size");
      else stages.setAttribute("data-size", n);
      requestAnimationFrame(() => all((a) => a.resize()));
    }, { toggle: true, first: ["phone", "dock", "face"].indexOf(params.get("size")) + 1 });
    buttons("row-shot", ["Take a still picture"], () => {
      const url = main.snapshot();
      const img = document.getElementById("shot");
      if (url) {
        img.src = url;
        img.hidden = false;
        say("Still picture taken (" + (url.startsWith("data:image/png") ? "PNG" : "SVG") + ").");
      } else say("No still picture is available right now.");
    });

    lab.ready = true;
    say("Ready. Showing the " + main.mode + " form" + (main.isWebGL ? "." : "; the 3D form is not available in this browser."));
    if (params.get("enter") === "1") all((a) => a.entrance());
  } catch (e) {
    lab.error = String((e && e.message) || e);
    say("The bench could not start: " + lab.error);
  }
}
start();
