// The character of the app: Dr Salma, or her colleague Dr Omar (option character). One object
// drives the two forms of a character: the 3D figure (folder three/) and the drawn 2D figure
// (folder flat/). The forms only draw; this file decides which one shows, moves the mouth from
// sound or text, picks gestures, cross-fades between the forms, makes the character answer the
// person in front of her or him (the eyes follow the finger, a tap brings a reaction), gives
// small habits while waiting, and rests the figure when nobody can see it. The comments below
// say "she"; everything holds for both characters, who share this one code path.
//
//   const avatar = await createAvatar(container, {
//     character: "salma" | "omar",    // who is shown (default "salma"); see characters/
//     lang, reducedMotion, quality, look,
//     label,                          // name of the control that makes her react (page language)
//     policy: { first: "3d" | "2d",   // how she first appears
//               then: "3d" | "2d",    // what she settles into
//               backTo2dMs: 20000,    // 3D returns to 2D after this long without interaction (0 = never)
//               moments: true,        // 3D may come back briefly for a big moment
//               allow3d: true,        // false = "2D on this device" (remembered by the page)
//               preload: undefined,   // prepare 3D in the background (default: only when first is "3d")
//               waitMs: 6000 },       // how long the entrance waits for 3D before she greets in 2D
//     choice: "3d" | "2d" | null,     // what the person chose on an earlier visit
//     interactive: true, habits: true, pointTo: "up" | "down",
//   });
//
// The drawn figure is on the stage at once in every case. The 3D library is fetched and the 3D
// figure is put together afterwards, in the background and in short turns, and only when the
// policy and the device call for it: a page that stays in 2D never downloads it.
//
// Without a policy the older option mode: "auto" | "3d" | "2d" still works: the promise then
// resolves when the asked form is showing.

import { lookOf } from "./look.js";
import { getCharacter } from "./characters/index.js";
import { createFlat } from "./flat/index.js";
import { VISEMES, emptyWeights, textTimeline, sampleTimeline, createSpectrumReader, spectrumToVisemes, pickGesture } from "./lipsync.js";

const STATES = ["idle", "listening", "thinking", "speaking", "concerned"];
// every small habit that some character has; each character names its own in its description
const HABITS = ["steth", "badge", "shift", "tuck", "tie", "smile"];
const GESTURES = ["wave", "nod", "shake", "explain", "point", "heart", "count", "stop", "tilt", "celebrate", ...HABITS];
const EXPRESSIONS = ["neutral", "smile", "warm", "serious", "surprised"];
const REACTIONS = ["wave", "nod", "tilt", "blink", "heart"];
// reactions that leave her hands free, for when she is speaking or thinking
const QUIET_REACTIONS = ["nod", "tilt", "blink"];
// The big moments: the gesture, her face, and how long 3D stays for it (ms).
const MOMENTS = {
  celebrate: { gesture: "celebrate", expression: "smile", hold: 3400 },
  farewell: { gesture: "wave", expression: "warm", hold: 3400 },
  welcome: { gesture: "wave", expression: "smile", hold: 3400 },
};
const FADE_MS = 820;
const FADE_CALM_MS = 260;
// Mouth shapes used in turn when only the loudness of the voice is known.
const LEVEL_SHAPES = ["aa", "e", "oo", "ee", "aa", "l", "e", "uw", "aa", "s", "ee", "oo", "e", "mbp"];
// How the drawing speed of the 3D form is judged (milliseconds between two pictures).
const SLOW_MS = 26; // slower than about 38 pictures a second is poor
const SLOW_CAPPED_MS = 50; // when held at 30 a second, slower than 20 is poor
const QUALITY_LEVELS = ["full", "ratio", "fps30", "2d"];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clock = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

function canDraw3d() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

// What is known about this device, for the decision whether 3D is offered by itself.
function readDevice(reduced, over) {
  const nav = typeof navigator !== "undefined" ? navigator : {};
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection || null;
  let saveData = !!(conn && conn.saveData);
  try {
    if (!saveData && window.matchMedia && window.matchMedia("(prefers-reduced-data: reduce)").matches) saveData = true;
  } catch (e) {
    /* not known */
  }
  const d = {
    webgl: canDraw3d(),
    saveData,
    slowNetwork: !!(conn && /(^|-)2g$/.test(String(conn.effectiveType || ""))),
    memory: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null, // gigabytes, when the browser tells
    cores: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null,
    reducedMotion: reduced,
  };
  if (over && typeof over === "object") Object.assign(d, over);
  d.reason = !d.webgl
    ? "no-webgl"
    : d.reducedMotion
      ? "reduced-motion"
      : d.saveData
        ? "data-saver"
        : d.slowNetwork
          ? "slow-network"
          : d.memory !== null && d.memory < 2
            ? "low-memory"
            : d.cores !== null && d.cores < 4
              ? "few-cores"
              : "";
  d.capable = !d.reason;
  return d;
}

// Adds the style sheet of the drawn form once, found beside this file whatever folder the app
// is served from. Resolves when the sheet is in force (or after a short wait). A page that links
// assets/css/avatar.css itself has it in force already, and she shows without any wait.
let sheetReady = null;
function addStyleSheet() {
  if (sheetReady) return sheetReady;
  const href = new URL("../../css/avatar.css", import.meta.url).href;
  let link = null;
  for (const l of document.querySelectorAll('link[rel~="stylesheet"]')) {
    if (l.href === href || l.href.split("?")[0] === href) link = l;
  }
  if (link && link.sheet) return (sheetReady = Promise.resolve());
  if (!link) {
    link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.setAttribute("data-s-avatar", "");
    document.head.appendChild(link);
  }
  sheetReady = new Promise((resolve) => {
    let timer = 0;
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    link.addEventListener("load", done, { once: true });
    link.addEventListener("error", done, { once: true });
    timer = setTimeout(done, 4000);
  });
  return sheetReady;
}

function makeLayer(name) {
  const el = document.createElement("div");
  el.className = "s-layer s-layer--" + name;
  Object.assign(el.style, { position: "absolute", top: "0", right: "0", bottom: "0", left: "0", transformOrigin: "0 0", visibility: "hidden", opacity: "0" });
  return el;
}

function readPolicy(options) {
  const p = options.policy && typeof options.policy === "object" ? options.policy : null;
  if (!p) {
    // the older option: one fixed form, chosen by the page
    const three = options.mode !== "2d";
    return { first: three ? "3d" : "2d", then: three ? "3d" : "2d", backTo2dMs: 0, moments: false, allow3d: true, preload: false, waitMs: 6000, given: false };
  }
  const back = +p.backTo2dMs;
  const wait = +p.waitMs;
  return {
    first: p.first === "2d" ? "2d" : "3d",
    then: p.then === "3d" ? "3d" : "2d",
    backTo2dMs: Number.isFinite(back) && back >= 0 ? back : 20000,
    moments: p.moments !== false,
    allow3d: p.allow3d !== false,
    preload: p.preload === undefined ? p.first !== "2d" : !!p.preload,
    waitMs: Number.isFinite(wait) && wait >= 0 ? wait : 6000,
    given: true,
  };
}

export async function createAvatar(container, options = {}) {
  if (!container) throw new Error("createAvatar needs a container element");
  const born = clock();
  const lang = options.lang === "en" ? "en" : "ar";
  const who = getCharacter(options.character);
  const look = lookOf(who, options.look);
  const habits = who.habits.filter((h) => HABITS.includes(h));
  const quality = options.quality === "low" || options.quality === "high" ? options.quality : "auto";
  let reduced = options.reducedMotion;
  if (reduced === undefined || reduced === null) {
    try {
      reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      reduced = false;
    }
  }
  reduced = !!reduced;
  const pol = readPolicy(options);
  const device = readDevice(reduced, options.device);
  const interactive = options.interactive !== false;
  const habitsOn = options.habits !== false && !reduced;
  // the measured drawing speed lowers the quality by itself, unless a fixed quality was asked
  const adaptive = options.adaptive === undefined ? quality === "auto" : !!options.adaptive;
  const probe = typeof options.frameProbe === "function" ? options.frameProbe : null;

  const root = document.createElement("div");
  root.className = "s-avatar";
  root.setAttribute("data-character", who.id);
  Object.assign(root.style, { position: "absolute", top: "0", right: "0", bottom: "0", left: "0", overflow: "hidden", background: "transparent" });
  const layers = { "3d": makeLayer("3d"), "2d": makeLayer("2d") };
  root.appendChild(layers["3d"]);
  root.appendChild(layers["2d"]);

  const forms = { "3d": null, "2d": null };
  let webgl = device.webgl;
  let mode = "2d";
  let alive = true;
  let fading = null; // { from, to } while a cross-fade runs
  let queue = Promise.resolve();
  const modeListeners = new Set();
  const qualityListeners = new Set();
  const reactListeners = new Set();
  // the person's own choice of form: it wins over the policy until it is given back ("auto")
  let choice = options.choice === "3d" || options.choice === "2d" ? options.choice : pol.given ? null : pol.first === "3d" ? "3d" : null;
  let pointTo = options.pointTo === "down" ? "down" : "up";

  // what she was last asked to be; a form that is made or shown later is brought up to date
  const now = { state: "idle", expression: "neutral", lookX: 0, lookY: 0 };

  // every timer of this file, so that nothing is left behind
  const timers = new Set();
  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      if (alive) fn();
    }, ms);
    timers.add(id);
    return id;
  }
  function cancel(id) {
    if (id) {
      clearTimeout(id);
      timers.delete(id);
    }
    return 0;
  }
  const wait = (ms) => new Promise((resolve) => later(resolve, ms));
  const frames = new Set();
  function nextFrame(fn) {
    const id = requestAnimationFrame((t) => {
      frames.delete(id);
      if (alive) fn(t);
    });
    frames.add(id);
    return id;
  }
  function dropFrame(id) {
    if (id) {
      cancelAnimationFrame(id);
      frames.delete(id);
    }
    return 0;
  }

  // ------------------------------------------------------------ the two forms
  let threeMaking = null;
  function makeThree() {
    if (forms["3d"]) return Promise.resolve(forms["3d"]);
    if (!webgl || !alive) return Promise.resolve(null);
    if (threeMaking) return threeMaking;
    threeMaking = (async () => {
      try {
        const mod = await import("./three/index.js");
        if (!alive) return null;
        const form = await mod.createThree(layers["3d"], {
          character: who,
          look,
          quality,
          reducedMotion: reduced,
          lang,
          modelUrl: options.modelUrl || "",
          onFrame: frameTime,
          onLost: contextLost,
        });
        if (!alive) {
          form.destroy();
          return null;
        }
        form.pause();
        if (form.setPointTo) form.setPointTo(pointTo);
        if (governor.step > 0) applyQuality(form);
        forms["3d"] = form;
        return form;
      } catch (e) {
        if (alive) {
          webgl = false;
          tellQuality({ step: 3, reason: "unavailable", frameMs: 0, fellBack: false });
        }
        return null;
      } finally {
        threeMaking = null;
      }
    })();
    return threeMaking;
  }
  function makeFlat() {
    if (forms["2d"]) return forms["2d"];
    const form = createFlat(layers["2d"], { character: who, look, reducedMotion: reduced, lang });
    form.pause();
    form.setPointTo(pointTo);
    forms["2d"] = form;
    return form;
  }

  function bring(form, name) {
    form.setExpression(flashed || now.expression);
    form.setState(now.state);
    aim(form, name);
  }
  // x: -1 is the viewer's left, 1 the right; y: 1 is up, -1 is down. The drawn form counts y downwards.
  const ptr = { x: 0, y: 0, on: false };
  function aim(form, name) {
    const x = ptr.on ? ptr.x : now.lookX;
    const y = ptr.on ? ptr.y : now.lookY;
    if (name === "2d") form.lookAt(x, -y);
    else form.lookAt(x, y);
  }
  function showLayer(name, opacity) {
    const s = layers[name].style;
    s.visibility = "visible";
    s.opacity = String(opacity);
  }
  function hideLayer(name) {
    const s = layers[name].style;
    s.visibility = "hidden";
    s.opacity = "0";
    s.transform = "";
  }
  // every form that can be seen right now (two during a cross-fade)
  function each(fn) {
    if (fading) {
      fn(fading.from, fading.fromName);
      fn(fading.to, fading.toName);
    } else if (forms[mode]) fn(forms[mode], mode);
  }

  // Is 3D offered by the policy itself (entrance, moments)? The person's own choice of 3D needs
  // only a browser that can draw it.
  const autoThree = () => webgl && device.capable && pol.allow3d && !governor.fell && choice !== "2d";
  // Does the policy take her back to the drawn form by itself?
  const returns = () => pol.given && pol.then === "2d" && choice !== "3d";

  // ------------------------------------------------------------ resting when unseen
  let userPaused = false;
  let onScreen = true;
  let running = false;
  const seen = () => !userPaused && onScreen && !document.hidden;
  function applyRun() {
    if (!alive) return;
    const should = seen();
    if (should === running) return;
    running = should;
    if (should) {
      each((form) => form.resume());
      startSpeech();
      planHabit();
      if (mode === "3d") armBack(pol.backTo2dMs);
    } else {
      stopLoop();
      habitTimer = cancel(habitTimer);
      backTimer = cancel(backTimer);
      lookTimer = cancel(lookTimer);
      ptr.on = false;
      if (mode === "3d" && !fading && returns()) {
        // nobody sees her: she goes back to the light form at once, and 3D gives its memory back
        setModeBy("2d", { animate: false, by: "hidden" });
      } else each((form, name) => (name === "3d" ? form.pause({ release: true }) : form.pause()));
    }
  }
  const onVisibility = () => applyRun();
  document.addEventListener("visibilitychange", onVisibility);
  let watcher = null;
  if (typeof IntersectionObserver !== "undefined") {
    watcher = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      applyRun();
    });
    watcher.observe(root);
  }

  // ------------------------------------------------------------ speech (mouth shapes)
  const weights = emptyWeights();
  const target = emptyWeights();
  let driver = null;
  let raf = 0;
  let lastFrame = 0;
  let lastGestureAt = -1e9;
  let lastHandAt = -1e9;
  // gestures that wait for their moment in the sentence being spoken: [{ at: ms, name }]
  let cues = null;
  let quietFor = 0; // how long her voice has been silent (ms), for speech that comes as sound only

  function feed(level) {
    each((form) => {
      form.setMouth(weights);
      form.setEnergy(level);
    });
  }
  function rest() {
    for (const v of VISEMES) weights[v] = 0;
    feed(0);
  }
  function stopLoop() {
    raf = dropFrame(raf);
  }
  function startSpeech() {
    if (!driver || raf || !running) return;
    lastFrame = clock();
    raf = nextFrame(frame);
  }
  function frame() {
    raf = 0;
    if (!alive || !driver || !running) return;
    const t = clock();
    const dt = clamp((t - lastFrame) / 1000, 0.001, 0.1);
    lastFrame = t;
    let level = -1;
    try {
      level = driver(t, dt);
    } catch (e) {
      level = -1;
    }
    if (level < 0) {
      driver = null;
      cues = null;
      rest();
      planHabit();
      return;
    }
    feed(level);
    raf = nextFrame(frame);
  }
  function drive(fn) {
    driver = fn;
    quietFor = 0;
    startSpeech();
  }

  // The starts of the phrases of a sentence, with the gesture that fits each: her hands move
  // when a new thought begins, not all the time.
  const CUE_GAP_MS = 2300; // a gesture is given the time to end before the next begins
  function phraseCues(text, duration) {
    const s = String(text || "");
    if (!s.trim() || reduced) return null;
    const out = [];
    const re = /[^.!?؟،,;؛:\n]+[.!?؟،,;؛:\n]*/g;
    let m;
    let lastAt = -1e9;
    let lastName = "";
    while ((m = re.exec(s))) {
      const phrase = m[0].trim();
      if (phrase.length < 12) continue;
      const at = (m.index / s.length) * duration;
      let name = pickGesture(phrase);
      // a danger sign is never left out: the raised hand takes the place of a gesture just begun
      if (name === "stop" && lastName !== "stop" && at - lastAt < CUE_GAP_MS) {
        if (at - lastAt < 1500 && out.length) out.pop();
        out.push({ at, name });
        lastAt = at;
        lastName = name;
        continue;
      }
      if (at - lastAt < CUE_GAP_MS) continue;
      // the open hand is the plain gesture of explaining: not for every phrase in a row
      if (name === "explain" && lastName === "explain") name = "";
      if (name === "tilt" || name === "wave") name = at > 0 ? "" : name;
      if (!name) {
        lastName = "";
        continue;
      }
      out.push({ at, name });
      lastAt = at;
      lastName = name;
    }
    return out.length ? out : null;
  }
  function playCues(ms) {
    if (!cues || !cues.length || ms < cues[0].at) return;
    const cue = cues.shift();
    // the page may have asked for the gesture of this sentence itself a moment ago
    if (clock() - lastGestureAt < 500 && cue.at < 300) return;
    if (ms - cue.at < 900) doGesture(cue.name);
  }
  // Speech that comes as sound only: a phrase begins when her voice returns after a pause.
  function soundPhrase(level, dt, ms) {
    if (cues) {
      playCues(ms);
      return;
    }
    if (level < 0.05) {
      quietFor += dt * 1000;
      return;
    }
    const started = quietFor > 340;
    quietFor = 0;
    if (!started || reduced || now.state !== "speaking") return;
    const t = clock();
    if (t - lastHandAt < 4200) return;
    lastHandAt = t;
    doGesture("explain");
  }

  const speak = {
    // fn() gives the loudness of her voice, 0..1; the mouth opens with it and varies its shape.
    // opts.text (with opts.clock() in ms, when known) lets her hands follow the sentence.
    fromLevel(fn, opts = {}) {
      if (typeof fn !== "function") return;
      let env = 0;
      let peak = 0.25;
      let phase = Math.random() * LEVEL_SHAPES.length;
      const t0 = clock();
      cues = opts.text && opts.gestures !== false ? phraseCues(opts.text, textTimeline(opts.text, opts.lang || lang, 1).duration) : null;
      const read = typeof opts.clock === "function" ? opts.clock : null;
      drive((t, dt) => {
        const raw = clamp(+fn() || 0, 0, 1);
        peak = Math.max(peak * Math.exp(-dt * 0.3), raw, 0.12);
        const v = clamp(raw / (peak * 0.9), 0, 1);
        env += (v - env) * (1 - Math.exp(-dt * (v > env ? 30 : 11)));
        for (const k of VISEMES) weights[k] = 0;
        if (opts.gestures !== false) soundPhrase(env, dt, read ? +read() || 0 : t - t0);
        if (env < 0.06 || raw < 0.015) {
          weights.rest = 1;
          return 0;
        }
        phase += dt * (4.6 + env * 3.4);
        const i = Math.floor(phase) % LEVEL_SHAPES.length;
        const f = phase - Math.floor(phase);
        const blend = clamp((f - 0.6) / 0.4, 0, 1);
        const open = clamp(env * 1.25, 0, 1);
        weights[LEVEL_SHAPES[i]] += open * (1 - blend);
        weights[LEVEL_SHAPES[(i + 1) % LEVEL_SHAPES.length]] += open * blend;
        return env;
      });
    },
    // fn() gives the live spectrum of her voice (bytes, as an audio analyser gives them) or null.
    // opts.text (with opts.clock() in ms, when known) lets her hands follow the sentence.
    fromFrequency(fn, opts = {}) {
      if (typeof fn !== "function") return;
      const reader = createSpectrumReader({ sampleRate: opts.sampleRate || 48000, fftSize: opts.fftSize || 0 });
      for (const k of VISEMES) weights[k] = 0;
      let energy = 0;
      const t0 = clock();
      cues = opts.text && opts.gestures !== false ? phraseCues(opts.text, textTimeline(opts.text, opts.lang || lang, 1).duration) : null;
      const read = typeof opts.clock === "function" ? opts.clock : null;
      drive((t, dt) => {
        const st = reader.read(fn(), dt);
        spectrumToVisemes(st, target);
        const up = 1 - Math.exp(-dt * 34);
        const down = 1 - Math.exp(-dt * 15);
        for (const k of VISEMES) weights[k] += (target[k] - weights[k]) * (target[k] > weights[k] ? up : down);
        energy += (st.energy - energy) * (st.energy > energy ? up : down);
        if (opts.gestures !== false) soundPhrase(energy, dt, read ? +read() || 0 : t - t0);
        return energy < 0.01 ? 0 : energy;
      });
    },
    // Mouths a written sentence at a speaking pace. opts.clock() gives the milliseconds already
    // spoken when a voice is playing, so the mouth follows the sound. Her hands gesture at the
    // starts of its phrases (opts.gestures: false turns that off).
    fromText(text, textLang, opts = {}) {
      const tl = textTimeline(text, textLang || lang, opts.rate || 1);
      const read = typeof opts.clock === "function" ? opts.clock : null;
      const t0 = clock();
      let lastMs = -1;
      let lastMove = t0;
      cues = opts.gestures !== false ? phraseCues(text, tl.duration) : null;
      drive((t) => {
        let ms = t - t0;
        if (read) {
          const c = +read();
          if (Number.isFinite(c)) {
            if (c !== lastMs) {
              lastMs = c;
              lastMove = t;
            }
            // a voice that stands still (paused, or not started yet) keeps her mouth closed
            if (t - lastMove > 260) {
              for (const k of VISEMES) weights[k] = 0;
              weights.rest = 1;
              return 0;
            }
            // a voice that runs longer than the estimate keeps her mouth moving until it is stopped
            if (tl.duration > 400 && c >= tl.duration) {
              cues = null;
              ms = c % tl.duration;
            } else ms = c;
          }
        } else if (ms > tl.duration + 120) return -1;
        playCues(ms);
        return sampleTimeline(tl, ms, weights) || 0;
      });
      return { duration: tl.duration };
    },
    // Holds one blend of mouth shapes (weights keyed by the shape names) until stop() is called.
    hold(shape) {
      const held = emptyWeights();
      if (typeof shape === "string") held[shape] = 1;
      else for (const k of VISEMES) held[k] = clamp(+(shape && shape[k]) || 0, 0, 1);
      cues = null;
      drive(() => {
        for (const k of VISEMES) weights[k] = held[k];
        return 0;
      });
    },
    stop() {
      driver = null;
      cues = null;
      stopLoop();
      rest();
      planHabit();
    },
  };

  // ------------------------------------------------------------ gestures, faces, habits
  function doGesture(name) {
    if (!alive || !GESTURES.includes(name)) return;
    // a habit of the other character (her hair, his tie) is not played
    if (HABITS.includes(name) && !habits.includes(name)) return;
    lastGestureAt = clock();
    each((form) => form.gesture(name));
  }
  // A face for a moment (a reaction), then the face the page asked for comes back.
  let flashed = "";
  let flashTimer = 0;
  function flash(name, ms, then) {
    flashTimer = cancel(flashTimer);
    flashed = name;
    each((form) => form.setExpression(name));
    flashTimer = later(() => {
      flashTimer = 0;
      flashed = "";
      if (then) flash(then.name, then.ms);
      else each((form) => form.setExpression(now.expression));
    }, ms);
  }

  // Small habits while she waits: one every 8 to 20 seconds, never the same twice running.
  let habitTimer = 0;
  let lastHabit = "";
  function planHabit() {
    habitTimer = cancel(habitTimer);
    if (!alive || !habitsOn || !running) return;
    habitTimer = later(habitDue, 8000 + Math.random() * 12000);
  }
  // By herself: only when nothing else is going on.
  function habitDue() {
    habitTimer = 0;
    if (!alive || !habitsOn || !running) return;
    const busy = now.state !== "idle" || driver || fading || entering || clock() - lastGestureAt < 3500 || clock() - lastTouch < 2500;
    if (busy) habitTimer = later(habitDue, 3000 + Math.random() * 3000);
    else habit();
  }
  // Plays one habit now: the named one, or one that is not the one before. Returns its name.
  function habit(name) {
    if (!alive || !habitsOn || !running) return "";
    const asked = typeof name === "string" && habits.includes(name);
    let pick = asked ? name : "";
    while (!pick || (!asked && pick === lastHabit)) pick = habits[Math.floor(Math.random() * habits.length)];
    lastHabit = pick;
    doGesture(pick);
    planHabit();
    return pick;
  }

  // ------------------------------------------------------------ the person in front of her
  let lastTouch = -1e9;
  let backTimer = 0;
  let momentRun = 0;
  // 3D goes back to the drawn form after a while without interaction.
  function armBack(ms) {
    backTimer = cancel(backTimer);
    if (!alive || !(ms > 0) || !returns()) return;
    backTimer = later(() => {
      backTimer = 0;
      if (mode !== "3d" || fading || !returns()) return;
      // not in the middle of a sentence or of her entrance
      if (driver || entering) armBack(1200);
      else setModeBy("2d", { by: "idle" });
    }, ms);
  }
  // The person did something with her: 3D stays a while longer.
  function touched() {
    lastTouch = clock();
    if (mode === "3d" || (fading && fading.toName === "3d")) armBack(pol.backTo2dMs);
  }

  // Her eyes and head follow the finger or the pointer; a moment after it stops she looks back
  // at the viewer.
  let lookFrame = 0;
  let lookTimer = 0;
  let px = 0;
  let py = 0;
  let pKind = "mouse";
  function onPointer(e) {
    if (!alive || !running || reduced) return;
    px = e.clientX;
    py = e.clientY;
    pKind = e.pointerType || "mouse";
    if (!lookFrame) lookFrame = nextFrame(followPointer);
  }
  function followPointer() {
    lookFrame = 0;
    const box = root.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const inside = px >= box.left && px <= box.right && py >= box.top && py <= box.bottom;
    // measured from her eyes; the pull fades out smoothly toward its limits
    const x = (px - (box.left + box.width / 2)) / (box.width * 0.7);
    const y = -(py - (box.top + box.height * 0.36)) / (box.height * 0.7);
    ptr.x = Math.tanh(x) * 0.92;
    ptr.y = Math.tanh(y) * 0.8;
    ptr.on = true;
    each(aim);
    if (inside) touched();
    lookTimer = cancel(lookTimer);
    lookTimer = later(lookBack, pKind === "mouse" ? 2600 : 1500);
  }
  function lookBack() {
    lookTimer = 0;
    ptr.on = false;
    each(aim);
  }

  // A tap or click on her (or the Enter or Space key on her control): she reacts, and never in
  // the same way twice in a row.
  let lastReaction = "";
  let taps = 0;
  function react(name) {
    if (!alive) return "";
    touched();
    // while she holds up her hand for a danger sign, a tap does not make light of it
    if (now.state === "concerned") return "";
    let pick = "";
    if (reduced) pick = "smile";
    else if (typeof name === "string" && REACTIONS.includes(name)) pick = name;
    else {
      const quiet = now.state === "speaking" || now.state === "thinking" || !!driver;
      const pool = quiet ? QUIET_REACTIONS : REACTIONS;
      // the first tap is answered with a smile and a wave, the second with a nod
      if (!quiet && taps === 0) pick = "wave";
      else if (!quiet && taps === 1 && lastReaction !== "nod") pick = "nod";
      else do pick = pool[Math.floor(Math.random() * pool.length)];
      while (pick === lastReaction);
    }
    taps++;
    lastReaction = pick;
    if (pick === "smile") flash("smile", 1800);
    else if (pick === "wave") {
      flash("smile", 2400);
      doGesture("wave");
    } else if (pick === "nod") {
      flash("warm", 1700);
      doGesture("nod");
    } else if (pick === "tilt") {
      flash("warm", 2300);
      doGesture("tilt");
    } else if (pick === "heart") {
      flash("warm", 2900);
      doGesture("heart");
    } else if (pick === "blink") {
      // a small surprise: wide eyes, two quick blinks, then a smile
      flash("surprised", 620, { name: "smile", ms: 1500 });
      lastGestureAt = clock();
      each((form) => form.blink && form.blink(true));
    }
    planHabit();
    for (const fn of reactListeners) {
      try {
        fn(pick);
      } catch (e) {
        /* a listener must not stop her */
      }
    }
    return pick;
  }

  // The control that makes her react: a real button over her, so that the keyboard and assistive
  // tools reach her the same way a finger does.
  let control = null;
  const onTap = (e) => {
    e.preventDefault();
    react();
  };
  const onFocus = () => touched();
  if (interactive) {
    control = document.createElement("button");
    control.type = "button";
    control.className = "s-avatar-tap";
    control.setAttribute("aria-label", String(options.label || who.control[lang]));
    control.addEventListener("click", onTap);
    control.addEventListener("focus", onFocus);
    root.appendChild(control);
    // the button carries her name; the drawings under it are not announced a second time
    layers["3d"].setAttribute("aria-hidden", "true");
    layers["2d"].setAttribute("aria-hidden", "true");
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
  }

  // ------------------------------------------------------------ how well the device keeps up
  const governor = { step: 0, fell: false, sum: 0, list: [] };
  function applyQuality(form) {
    if (!form || !form.setQuality) return;
    const dpr = window.devicePixelRatio || 1;
    form.setQuality({ ratio: governor.step >= 1 ? Math.max(0.8, Math.min(dpr, 2) * 0.62) : 2, fps: governor.step >= 2 ? 30 : 0 });
  }
  function tellQuality(info) {
    const report = { level: QUALITY_LEVELS[info.step], step: info.step, reason: info.reason, frameMs: Math.round(info.frameMs || 0), fellBack: !!info.fellBack };
    lastQuality = report;
    for (const fn of qualityListeners) {
      try {
        fn(report);
      } catch (e) {
        /* a listener must not stop her */
      }
    }
  }
  let lastQuality = { level: "full", step: 0, reason: "", frameMs: 0, fellBack: false };
  // Called by the 3D form with the time between two pictures.
  function frameTime(ms) {
    if (probe) ms = +probe(ms) || ms;
    if (!alive || !adaptive || mode !== "3d" || fading || governor.step >= 3) return;
    // already judged too slow, and kept in 3D by the person's own choice
    if (governor.fell && choice === "3d") return;
    if (ms > 1500) return; // the whole page stood still (another tab, a dialog): not her drawing
    governor.list.push(ms);
    governor.sum += ms;
    if (governor.list.length < 8 || (governor.sum < 900 && governor.list.length < 48)) return;
    // the mean of this stretch, without its few worst pictures (a hiccup is not a slow device)
    const sorted = governor.list.slice().sort((a, b) => a - b);
    const keep = sorted.slice(0, Math.max(1, Math.ceil(sorted.length * 0.9)));
    const mean = keep.reduce((a, b) => a + b, 0) / keep.length;
    governor.list.length = 0;
    governor.sum = 0;
    if (mean <= (governor.step >= 2 ? SLOW_CAPPED_MS : SLOW_MS)) return;
    if (governor.step < 2) {
      governor.step++;
      applyQuality(forms["3d"]);
      tellQuality({ step: governor.step, reason: "slow-frames", frameMs: mean, fellBack: false });
      return;
    }
    // even the lightest 3D is too much for this device
    governor.fell = true;
    const person = choice === "3d";
    tellQuality({ step: 3, reason: "slow-frames", frameMs: mean, fellBack: !person });
    // the person's own choice of 3D is kept; by herself she returns to the drawn form
    if (!person) {
      governor.step = 3;
      setModeBy("2d", { by: "quality" });
    }
  }
  function contextLost() {
    if (!alive || mode !== "3d") return;
    tellQuality({ step: 3, reason: "context-lost", frameMs: 0, fellBack: true });
    setModeBy("2d", { by: "quality", animate: false });
  }

  // ------------------------------------------------------------ switching form
  function headOf(form) {
    try {
      const b = form.headBox();
      if (b && b.w > 0.01 && b.h > 0.01) return b;
    } catch (e) {
      /* fall through */
    }
    return { x: 0.3, y: 0.1, w: 0.4, h: 0.5 };
  }
  // Moves and scales a layer so that the head it shows (box "own") lands on the box "at".
  function place(name, own, at) {
    const w = root.clientWidth || 1;
    const h = root.clientHeight || 1;
    // one scale for both directions, from the mean of the two sizes in pixels
    const s = Math.sqrt(((at.w * w) / (own.w * w)) * ((at.h * h) / (own.h * h)));
    const tx = (at.x + at.w / 2) * w - (own.x + own.w / 2) * w * s;
    const ty = (at.y + at.h / 2) * h - (own.y + own.h / 2) * h * s;
    layers[name].style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;
  }

  function emit(by) {
    for (const fn of modeListeners) {
      try {
        fn(mode, { by });
      } catch (e) {
        /* a listener must not stop the switch */
      }
    }
  }

  // o: { animate, duration, by, entrance } ; entrance = the 3D form comes in with her entrance
  async function switchTo(next, o) {
    if (!alive || next === mode) return mode;
    const animate = o.animate !== false && seen();
    const fromName = mode;
    const from = forms[fromName];
    const to = next === "3d" ? await makeThree() : makeFlat();
    if (!alive || !to) return mode;
    if (o.guard && !o.guard()) return mode;
    bring(to, next);
    to.resize();
    if (running) to.resume();
    showLayer(next, 0);
    const calm = reduced || !animate;
    fading = { from, to, fromName, toName: next };
    if (o.entrance && next === "3d" && running) entranceStep = Promise.resolve(to.entrance()).catch(() => {});
    if (animate) {
      const boxFrom = headOf(from);
      const boxTo = headOf(to);
      await new Promise((resolve) => {
        const length = o.duration > 0 ? o.duration : calm ? FADE_CALM_MS : FADE_MS;
        const t0 = clock();
        let id = 0;
        let ended = false;
        const paint = (p) => {
          if (o.entrance) {
            // she walks in by herself: the drawn form only makes room
            layers[next].style.opacity = "1";
            layers[fromName].style.opacity = String(clamp(1 - p / 0.6, 0, 1));
            return;
          }
          const k = ease(p);
          if (!calm) {
            const at = {
              x: lerp(boxFrom.x, boxTo.x, k),
              y: lerp(boxFrom.y, boxTo.y, k),
              w: Math.exp(lerp(Math.log(boxFrom.w), Math.log(boxTo.w), k)),
              h: Math.exp(lerp(Math.log(boxFrom.h), Math.log(boxTo.h), k)),
            };
            place(fromName, boxFrom, at);
            place(next, boxTo, at);
          }
          // the new form is fully there before the old one has gone, so she never looks thin
          layers[next].style.opacity = String(clamp(p / 0.62, 0, 1));
          layers[fromName].style.opacity = String(clamp((1 - p) / 0.5, 0, 1));
        };
        const end = () => {
          if (ended) return;
          ended = true;
          dropFrame(id);
          cancel(timer);
          resolve();
        };
        const step = () => {
          const p = clamp((clock() - t0) / length, 0, 1);
          paint(p);
          if (p >= 1) end();
          else id = nextFrame(step);
        };
        // a hidden page gets no frames: the switch still ends on time
        const timer = later(end, length + 200);
        paint(0);
        id = nextFrame(step);
        fading.end = end;
      });
    }
    fading = null;
    if (!alive) return mode;
    hideLayer(fromName);
    layers[next].style.transform = "";
    showLayer(next, 1);
    // the form that left rests; the 3D one also gives back the memory it held for drawing
    if (fromName === "3d") from.pause({ release: true });
    else from.pause();
    mode = next;
    to.resize();
    governor.list.length = 0;
    governor.sum = 0;
    if (mode === "3d") armBack(o.hold > 0 ? o.hold : pol.backTo2dMs);
    else backTimer = cancel(backTimer);
    emit(o.by || "page");
    // the page may have been hidden while she changed
    if (!seen() && running) applyRun();
    else if (!running) {
      if (mode === "3d" && returns()) setModeBy("2d", { animate: false, by: "hidden" });
      else to.pause(mode === "3d" ? { release: true } : undefined);
    }
    return mode;
  }

  function setModeBy(next, o = {}) {
    queue = queue.then(() => switchTo(next, o)).catch(() => mode);
    return queue;
  }

  // The switch of the page. With the person's own choice (the default) the form stays until she
  // or he chooses again; "auto" gives the choice back to the policy.
  function setMode(next, opts = {}) {
    const person = opts.person !== false;
    let want = next === "3d" ? "3d" : "2d";
    if (next === "auto") {
      choice = null;
      want = pol.then === "3d" && autoThree() ? "3d" : "2d";
    } else if (person) {
      choice = want;
      // a new try in 3D starts from the lightest quality that was reached
      if (want === "3d" && governor.fell) {
        governor.fell = false;
        governor.step = Math.min(governor.step, 2);
      }
    }
    momentRun++;
    settled = true;
    backTimer = cancel(backTimer);
    const before = mode;
    const own = person && next !== "auto";
    return setModeBy(want, { animate: opts.animate !== false, duration: +opts.duration || 0, by: own ? "person" : opts.by || "page" }).then((m) => {
      if (!alive || !own) return m;
      // 3D was chosen but cannot be shown here: the choice is not kept
      if (want === "3d" && m !== "3d" && choice === "3d") choice = null;
      // the choice is reported also when she already showed that form
      if (m === before) emit("person");
      return m;
    });
  }

  // ------------------------------------------------------------ first appearance, settling, moments
  let entering = false;
  let entranceRun = 0;
  let entranceStep = null;
  let settled = false;

  // Her first appearance. By the policy she comes in as the 3D figure (it eases in, turns to the
  // viewer, smiles and waves) when the device is capable and the figure is ready in time; else
  // the drawn form greets. Resolves with the form that greeted.
  async function entrance() {
    if (!alive) return mode;
    const run = ++entranceRun;
    entering = true;
    settled = false;
    const current = () => alive && run === entranceRun && !settled;
    try {
      const wants = mode === "3d" || (choice === "3d" && webgl) || (pol.first === "3d" && autoThree());
      if (wants && mode !== "3d" && !reduced) {
        // the drawn form keeps the stage while the 3D figure is prepared
        await Promise.race([makeThree(), wait(pol.waitMs)]);
        if (current() && forms["3d"] && seen()) {
          entranceStep = null;
          await setModeBy("3d", { by: "entrance", entrance: true, duration: 700, guard: current });
          if (mode === "3d" && entranceStep) await Promise.race([entranceStep, wait(5200), leftThree()]);
          return mode;
        }
      }
      if (!current()) return mode;
      const form = forms[mode];
      if (!form) return mode;
      if (mode === "2d" && clock() - born > 900 && !reduced) {
        // she has been standing there for a while: only the greeting, not a second arrival
        flash("smile", 2600);
        doGesture("wave");
        await wait(2500);
      } else await Promise.race([Promise.resolve(form.entrance()).catch(() => {}), wait(5200)]);
      return mode;
    } finally {
      if (run === entranceRun) entering = false;
      if (alive && mode === "3d") armBack(pol.backTo2dMs);
      planHabit();
    }
  }
  // resolves when she is no longer in 3D (the device did not keep up, or the page was hidden)
  function leftThree() {
    return new Promise((resolve) => {
      const off = onModeInner((m) => {
        if (m !== "3d") {
          off();
          resolve();
        }
      });
    });
  }
  function onModeInner(fn) {
    modeListeners.add(fn);
    return () => modeListeners.delete(fn);
  }

  // After the entrance and the greeting: she takes the form the policy names for every day.
  function settle() {
    if (!alive) return Promise.resolve(mode);
    settled = true;
    if (choice) return queue.then(() => mode);
    return queue.then(() => {
      if (!alive) return mode;
      if (pol.then === "2d" && mode === "3d") return setModeBy("2d", { by: "settle" });
      if (pol.then === "3d" && mode === "2d" && autoThree() && seen()) return setModeBy("3d", { by: "settle" });
      return mode;
    });
  }

  // A big moment ("celebrate", "farewell", "welcome"): 3D comes back briefly when the device is
  // capable and the policy allows it, else the same gesture plays in the drawn form. Resolves with
  // { mode, gesture } as soon as the gesture has started.
  async function moment(name) {
    const m = MOMENTS[name];
    if (!alive || !m) return { mode, gesture: "" };
    if (reduced) {
      // no gesture with reduced motion: only her face answers
      flash(m.expression, 2200);
      return { mode, gesture: "" };
    }
    const run = ++momentRun;
    const play = () => {
      flash(m.expression, m.hold - 400);
      doGesture(m.gesture);
      return { mode, gesture: m.gesture };
    };
    if (mode === "3d" && !fading) return play();
    const may = pol.moments && autoThree() && choice !== "2d" && seen();
    if (may && forms["3d"]) {
      await setModeBy("3d", { by: "moment", duration: 420, hold: m.hold, guard: () => run === momentRun });
      if (!alive) return { mode, gesture: "" };
      return play();
    }
    // not ready (or not wanted) in 3D: the drawn form plays it now; 3D is prepared for the next one
    if (may) prepareThree();
    return play();
  }

  // Fetches the 3D library and puts the 3D figure together in the background, without showing it.
  let prepared = false;
  function prepareThree() {
    if (prepared || !alive || !webgl) return;
    prepared = true;
    let done = false;
    const once = () => {
      if (done || !alive) return;
      done = true;
      idleId = 0;
      if (!forms["3d"]) makeThree();
    };
    // not before the first pictures of the page; then when the browser has a quiet moment
    nextFrame(() =>
      nextFrame(() => {
        if (done) return;
        if (typeof requestIdleCallback === "function") idleId = requestIdleCallback(once, { timeout: 900 });
        else later(once, 80);
      })
    );
    // a page that gets no pictures (hidden) still prepares her, later
    later(once, 1800);
  }
  let idleId = 0;

  // ------------------------------------------------------------ start
  // The drawn form is made at once; it shows as soon as its style sheet is in force.
  const first = makeFlat();
  bring(first, "2d");
  container.appendChild(root);
  await addStyleSheet();
  if (!alive) return null;
  showLayer("2d", 1);
  first.resize();
  onScreen = true;
  running = false;
  applyRun();
  if (!pol.given) {
    // the older way: the promise resolves when the asked form is showing
    if (pol.first === "3d") await setModeBy("3d", { animate: false, by: "start" });
    if (!alive) return null;
  } else if (choice === "3d" && webgl) {
    // the person chose 3D on an earlier visit: it comes as soon as it is ready
    setModeBy("3d", { by: "person" });
  } else if (autoThree() && pol.preload) prepareThree();
  planHabit();

  // ------------------------------------------------------------ the interface
  const avatar = {
    // who is shown: "salma" or "omar"
    get character() {
      return who.id;
    },
    // the small habits of this character, by name
    get habits() {
      return habits.slice();
    },
    get isWebGL() {
      return webgl;
    },
    get mode() {
      return mode;
    },
    // the person's own choice of form ("3d" | "2d"), or null while the policy decides
    get choice() {
      return choice;
    },
    // true when the policy may show 3D by itself on this device
    get capable() {
      return autoThree();
    },
    // what was found out about the device: { webgl, saveData, memory, cores, reducedMotion, reason, capable }
    get device() {
      return { ...device, webgl };
    },
    // the last report about the drawing speed: { level, step, reason, frameMs, fellBack }
    get quality() {
      return lastQuality;
    },
    // the button over her that makes her react (null when interactive is false)
    get control() {
      return control;
    },
    setLabel(text) {
      if (control && text) control.setAttribute("aria-label", String(text));
    },
    setMode,
    // fn(mode, { by }): by is "person" (her or his own choice: worth remembering), "entrance",
    // "settle", "idle", "hidden", "moment", "quality", "start" or "page"
    onMode(fn) {
      if (typeof fn !== "function") return () => {};
      modeListeners.add(fn);
      return () => modeListeners.delete(fn);
    },
    // fn({ level: "full" | "ratio" | "fps30" | "2d", step, reason, frameMs, fellBack })
    onQuality(fn) {
      if (typeof fn !== "function") return () => {};
      qualityListeners.add(fn);
      return () => qualityListeners.delete(fn);
    },
    // fn(name) after each reaction to a tap ("wave", "nod", "tilt", "blink", "heart" or "smile")
    onReact(fn) {
      if (typeof fn !== "function") return () => {};
      reactListeners.add(fn);
      return () => reactListeners.delete(fn);
    },
    setState(s) {
      if (!alive || !STATES.includes(s)) return;
      now.state = s;
      each((form) => form.setState(s));
    },
    gesture(name) {
      doGesture(name);
    },
    setExpression(name) {
      if (!alive || !EXPRESSIONS.includes(name)) return;
      now.expression = name;
      if (!flashed) each((form) => form.setExpression(name));
    },
    speak,
    // Picks the gesture that fits a sentence (a greeting waves, a rumour shakes the head, …).
    autoGesture(text) {
      if (!alive) return "";
      const name = pickGesture(text);
      doGesture(name);
      return name;
    },
    // A question has arrived: she nods to show that she heard it.
    acknowledge() {
      if (!alive) return;
      if (reduced) {
        flash("warm", 1200);
        return;
      }
      if (now.expression === "neutral") flash("warm", 1500);
      doGesture("nod");
    },
    // She reacts as to a tap; name is optional ("wave", "nod", "tilt", "blink", "heart").
    react,
    // One of the small habits now (see avatar.habits for the names); they come by themselves too.
    habit,
    // Where "point" points: "up" (a raised finger) or "down" (toward what is shown under her).
    setPointTo(where) {
      pointTo = where === "down" ? "down" : "up";
      for (const name of ["3d", "2d"]) if (forms[name] && forms[name].setPointTo) forms[name].setPointTo(pointTo);
    },
    lookAt(x, y) {
      if (!alive) return;
      now.lookX = clamp(+x || 0, -1, 1);
      now.lookY = clamp(+y || 0, -1, 1);
      each(aim);
    },
    entrance,
    settle,
    moment,
    // Prepares the 3D figure in the background (for a moment that is expected soon).
    prepare3d() {
      if (autoThree() || choice === "3d") prepareThree();
    },
    resize() {
      if (!alive) return;
      each((form) => form.resize());
    },
    pause() {
      userPaused = true;
      applyRun();
    },
    resume() {
      userPaused = false;
      applyRun();
    },
    // A still picture of her as she looks now (a data URL), or null.
    snapshot() {
      if (!alive || !forms[mode]) return null;
      try {
        return forms[mode].snapshot() || null;
      } catch (e) {
        return null;
      }
    },
    // Where her head is on the stage, as fractions of the container.
    headBox() {
      return forms[mode] ? headOf(forms[mode]) : null;
    },
    // For the test bench only: the form object itself ("3d" or "2d"), or null when it was never made.
    form(name) {
      return forms[name] || null;
    },
    destroy() {
      if (!alive) return;
      alive = false;
      driver = null;
      cues = null;
      if (fading && fading.end) fading.end();
      for (const id of timers) clearTimeout(id);
      timers.clear();
      for (const id of frames) cancelAnimationFrame(id);
      frames.clear();
      if (idleId && typeof cancelIdleCallback === "function") cancelIdleCallback(idleId);
      document.removeEventListener("visibilitychange", onVisibility);
      if (watcher) watcher.disconnect();
      if (control) {
        control.removeEventListener("click", onTap);
        control.removeEventListener("focus", onFocus);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("pointerdown", onPointer);
      }
      modeListeners.clear();
      qualityListeners.clear();
      reactListeners.clear();
      for (const name of ["3d", "2d"]) {
        if (forms[name]) {
          try {
            forms[name].destroy();
          } catch (e) {
            /* already gone */
          }
          forms[name] = null;
        }
      }
      if (root.parentNode) root.parentNode.removeChild(root);
    },
  };
  return avatar;
}
