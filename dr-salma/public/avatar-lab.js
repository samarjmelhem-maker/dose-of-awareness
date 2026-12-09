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
// A test tone in place of a voice: a buzzing note whose colour sweeps from dark (rounded
// vowels) through open and bright ones, then a hiss (as in "s"), while its loudness pulses
// like syllables. Her mouth is driven from the live spectrum of this sound.
function sweep(audible) {
  stopSound();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return say("This browser has no sound engine; the test tone cannot run.");
  const ctx = new AC();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.5;
  const t = ctx.currentTime;
  // the buzz and its colour
  const buzz = ctx.createOscillator();
  buzz.type = "sawtooth";
  buzz.frequency.value = 125;
  const colour = ctx.createBiquadFilter();
  colour.type = "bandpass";
  colour.Q.value = 5;
  colour.frequency.setValueAtTime(230, t);
  colour.frequency.setValueAtTime(230, t + 1.2);
  colour.frequency.exponentialRampToValueAtTime(820, t + 1.7);
  colour.frequency.setValueAtTime(820, t + 2.7);
  colour.frequency.exponentialRampToValueAtTime(2500, t + 3.2);
  colour.frequency.setValueAtTime(2500, t + 4.2);
  colour.frequency.exponentialRampToValueAtTime(500, t + 5.9);
  // while the tone is dark everything above it is cut away, as with rounded lips
  const lips = ctx.createBiquadFilter();
  lips.type = "lowpass";
  lips.Q.value = 0.7;
  lips.frequency.setValueAtTime(300, t);
  lips.frequency.setValueAtTime(300, t + 1.2);
  lips.frequency.exponentialRampToValueAtTime(12000, t + 1.7);
  const lips2 = ctx.createBiquadFilter();
  lips2.type = "lowpass";
  lips2.frequency.setValueAtTime(300, t);
  lips2.frequency.setValueAtTime(300, t + 1.2);
  lips2.frequency.exponentialRampToValueAtTime(12000, t + 1.7);
  const voiced = ctx.createGain();
  voiced.gain.setValueAtTime(1, t);
  voiced.gain.setValueAtTime(1, t + 4.2);
  voiced.gain.linearRampToValueAtTime(0, t + 4.35);
  voiced.gain.setValueAtTime(0, t + 5.3);
  voiced.gain.linearRampToValueAtTime(1, t + 5.45);
  // the hiss
  const noise = ctx.createBufferSource();
  const samples = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const fill = samples.getChannelData(0);
  for (let i = 0; i < fill.length; i++) fill[i] = Math.random() * 2 - 1;
  noise.buffer = samples;
  noise.loop = true;
  const sharp = ctx.createBiquadFilter();
  sharp.type = "highpass";
  sharp.frequency.value = 4800;
  const hiss = ctx.createGain();
  hiss.gain.setValueAtTime(0, t);
  hiss.gain.setValueAtTime(0, t + 4.25);
  hiss.gain.linearRampToValueAtTime(0.5, t + 4.4);
  hiss.gain.setValueAtTime(0.5, t + 5.25);
  hiss.gain.linearRampToValueAtTime(0, t + 5.4);
  // syllables
  const syllables = ctx.createGain();
  syllables.gain.value = 0.6;
  const pulse = ctx.createOscillator();
  pulse.frequency.value = 3.4;
  const depth = ctx.createGain();
  depth.gain.value = 0.5;
  pulse.connect(depth).connect(syllables.gain);
  const out = ctx.createGain();
  out.gain.value = audible ? 0.06 : 0;
  buzz.connect(colour).connect(lips).connect(lips2).connect(voiced).connect(syllables);
  noise.connect(sharp).connect(hiss).connect(syllables);
  syllables.connect(analyser);
  analyser.connect(out).connect(ctx.destination);
  buzz.start();
  noise.start();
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
  lab.level = null;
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
