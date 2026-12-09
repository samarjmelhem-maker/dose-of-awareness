// Dr Salma, the character. One object drives her two forms: the 3D figure (folder three/) and
// the drawn 2D figure (folder flat/). The forms only draw; this file decides which one shows,
// moves her mouth from sound or text, picks gestures, cross-fades between the forms and rests
// her when nobody can see her.
//
//   const avatar = await createAvatar(container, { lang, reducedMotion, quality, mode, look, modelUrl });
//   mode: "auto" (3D when the browser can draw it, else 2D) | "3d" | "2d"
//
// The 3D library is fetched only when the 3D form is first needed, so a page that stays in 2D
// never downloads it.

import { mergeLook } from "./look.js";
import { createFlat } from "./flat/index.js";
import { VISEMES, emptyWeights, textTimeline, sampleTimeline, createSpectrumReader, spectrumToVisemes, pickGesture } from "./lipsync.js";

const STATES = ["idle", "listening", "thinking", "speaking", "concerned"];
const GESTURES = ["wave", "nod", "shake", "explain", "point", "heart", "count", "stop", "tilt", "celebrate"];
const EXPRESSIONS = ["neutral", "smile", "warm", "serious", "surprised"];

const FADE_MS = 820;
const FADE_CALM_MS = 260;
// Mouth shapes used in turn when only the loudness of the voice is known.
const LEVEL_SHAPES = ["aa", "e", "oo", "ee", "aa", "l", "e", "uw", "aa", "s", "ee", "oo", "e", "mbp"];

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

// Adds the style sheet of the drawn form once, found beside this file whatever folder the app
// is served from. Resolves when the sheet is in force (or after a short wait).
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
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
    setTimeout(resolve, 4000);
  });
  return sheetReady;
}

function makeLayer(name) {
  const el = document.createElement("div");
  el.className = "s-layer s-layer--" + name;
  Object.assign(el.style, { position: "absolute", top: "0", right: "0", bottom: "0", left: "0", transformOrigin: "0 0", visibility: "hidden", opacity: "0" });
  return el;
}

export async function createAvatar(container, options = {}) {
  if (!container) throw new Error("createAvatar needs a container element");
  const lang = options.lang === "en" ? "en" : "ar";
  const look = mergeLook(options.look);
  const quality = options.quality === "low" || options.quality === "high" ? options.quality : "auto";
  const wanted = options.mode === "3d" || options.mode === "2d" ? options.mode : "auto";
  let reduced = options.reducedMotion;
  if (reduced === undefined || reduced === null) {
    try {
      reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      reduced = false;
    }
  }
  reduced = !!reduced;

  const root = document.createElement("div");
  root.className = "s-avatar";
  Object.assign(root.style, { position: "absolute", top: "0", right: "0", bottom: "0", left: "0", overflow: "hidden", background: "transparent" });
  const layers = { "3d": makeLayer("3d"), "2d": makeLayer("2d") };
  root.appendChild(layers["3d"]);
  root.appendChild(layers["2d"]);
  container.appendChild(root);

  const forms = { "3d": null, "2d": null };
  let webgl = canDraw3d();
  let mode = "2d";
  let alive = true;
  let fading = null; // { from, to } while a cross-fade runs
  let queue = Promise.resolve();
  const listeners = new Set();

  // what she was last asked to be; a form that is made or shown later is brought up to date
  const now = { state: "idle", expression: "neutral", lookX: 0, lookY: 0 };

  // ------------------------------------------------------------ the two forms
  async function makeThree() {
    if (forms["3d"]) return forms["3d"];
    if (!webgl) return null;
    try {
      const mod = await import("./three/index.js");
      if (!alive) return null;
      const form = await mod.createThree(layers["3d"], { look, quality, reducedMotion: reduced, lang, modelUrl: options.modelUrl || "" });
      if (!alive) {
        form.destroy();
        return null;
      }
      form.pause();
      forms["3d"] = form;
      return form;
    } catch (e) {
      webgl = false;
      return null;
    }
  }
  function makeFlat() {
    if (forms["2d"]) return forms["2d"];
    const form = createFlat(layers["2d"], { look, reducedMotion: reduced, lang });
    form.pause();
    forms["2d"] = form;
    return form;
  }

  function bring(form, name) {
    form.setExpression(now.expression);
    form.setState(now.state);
    aim(form, name);
  }
  // x: -1 is the viewer's left, 1 the right; y: 1 is up, -1 is down. The drawn form counts y downwards.
  function aim(form, name) {
    if (name === "2d") form.lookAt(now.lookX, -now.lookY);
    else form.lookAt(now.lookX, now.lookY);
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
    each((form) => (should ? form.resume() : form.pause()));
    if (should) startSpeech();
    else stopLoop();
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
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function startSpeech() {
    if (!driver || raf || !running) return;
    lastFrame = clock();
    raf = requestAnimationFrame(frame);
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
      rest();
      return;
    }
    feed(level);
    raf = requestAnimationFrame(frame);
  }
  function drive(fn) {
    driver = fn;
    startSpeech();
  }

  const speak = {
    // fn() gives the loudness of her voice, 0..1; the mouth opens with it and varies its shape.
    fromLevel(fn) {
      if (typeof fn !== "function") return;
      let env = 0;
      let peak = 0.25;
      let phase = Math.random() * LEVEL_SHAPES.length;
      drive((t, dt) => {
        const raw = clamp(+fn() || 0, 0, 1);
        peak = Math.max(peak * Math.exp(-dt * 0.3), raw, 0.12);
        const v = clamp(raw / (peak * 0.9), 0, 1);
        env += (v - env) * (1 - Math.exp(-dt * (v > env ? 30 : 11)));
        for (const k of VISEMES) weights[k] = 0;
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
    fromFrequency(fn, opts = {}) {
      if (typeof fn !== "function") return;
      const reader = createSpectrumReader({ sampleRate: opts.sampleRate || 48000, fftSize: opts.fftSize || 0 });
      for (const k of VISEMES) weights[k] = 0;
      let energy = 0;
      drive((t, dt) => {
        const st = reader.read(fn(), dt);
        spectrumToVisemes(st, target);
        const up = 1 - Math.exp(-dt * 34);
        const down = 1 - Math.exp(-dt * 15);
        for (const k of VISEMES) weights[k] += (target[k] - weights[k]) * (target[k] > weights[k] ? up : down);
        energy += (st.energy - energy) * (st.energy > energy ? up : down);
        return energy < 0.01 ? 0 : energy;
      });
    },
    // Mouths a written sentence at a speaking pace. opts.clock() gives the milliseconds already
    // spoken when a voice is playing, so the mouth follows the sound.
    fromText(text, textLang, opts = {}) {
      const tl = textTimeline(text, textLang || lang, opts.rate || 1);
      const read = typeof opts.clock === "function" ? opts.clock : null;
      const t0 = clock();
      let lastMs = -1;
      let lastMove = t0;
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
            ms = tl.duration > 400 && c >= tl.duration ? c % tl.duration : c;
          }
        } else if (ms > tl.duration + 120) return -1;
        return sampleTimeline(tl, ms, weights) || 0;
      });
      return { duration: tl.duration };
    },
    // Holds one blend of mouth shapes (weights keyed by the shape names) until stop() is called.
    hold(shape) {
      const held = emptyWeights();
      if (typeof shape === "string") held[shape] = 1;
      else for (const k of VISEMES) held[k] = clamp(+(shape && shape[k]) || 0, 0, 1);
      drive(() => {
        for (const k of VISEMES) weights[k] = held[k];
        return 0;
      });
    },
    stop() {
      driver = null;
      stopLoop();
      rest();
    },
  };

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

  function emit() {
    for (const fn of listeners) {
      try {
        fn(mode);
      } catch (e) {
        /* a listener must not stop the switch */
      }
    }
  }

  async function switchTo(next, animate, lengthMs) {
    if (!alive || next === mode) return mode;
    const fromName = mode;
    const from = forms[fromName];
    const to = next === "3d" ? await makeThree() : makeFlat();
    if (!alive || !to) return mode;
    bring(to, next);
    if (running) to.resume();
    to.resize();
    showLayer(next, 0);
    const boxFrom = headOf(from);
    const boxTo = headOf(to);
    const calm = reduced || !animate;
    fading = { from, to, fromName, toName: next };
    if (animate) {
      await new Promise((resolve) => {
        const length = lengthMs > 0 ? lengthMs : calm ? FADE_CALM_MS : FADE_MS;
        const t0 = clock();
        let id = 0;
        let ended = false;
        const paint = (p) => {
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
          cancelAnimationFrame(id);
          clearTimeout(timer);
          resolve();
        };
        const step = () => {
          const p = clamp((clock() - t0) / length, 0, 1);
          paint(p);
          if (p >= 1) end();
          else id = requestAnimationFrame(step);
        };
        // a hidden page gets no frames: the switch still ends on time
        const timer = setTimeout(end, length + 200);
        paint(0);
        id = requestAnimationFrame(step);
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
    emit();
    return mode;
  }

  function setMode(next, opts = {}) {
    const want = next === "3d" ? "3d" : "2d";
    const animate = opts.animate !== false;
    queue = queue.then(() => switchTo(want, animate, +opts.duration || 0)).catch(() => mode);
    return queue;
  }

  // ------------------------------------------------------------ start
  await addStyleSheet();
  let first = null;
  if (wanted !== "2d") {
    first = await makeThree();
    if (first) mode = "3d";
  }
  if (!first) {
    first = makeFlat();
    mode = "2d";
  }
  if (!alive) return null;
  bring(first, mode);
  showLayer(mode, 1);
  onScreen = true;
  running = false;
  applyRun();

  // ------------------------------------------------------------ the interface
  const avatar = {
    get isWebGL() {
      return webgl;
    },
    get mode() {
      return mode;
    },
    setMode,
    onMode(fn) {
      if (typeof fn !== "function") return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    setState(s) {
      if (!alive || !STATES.includes(s)) return;
      now.state = s;
      each((form) => form.setState(s));
    },
    gesture(name) {
      if (!alive || !GESTURES.includes(name)) return;
      each((form) => form.gesture(name));
    },
    setExpression(name) {
      if (!alive || !EXPRESSIONS.includes(name)) return;
      now.expression = name;
      each((form) => form.setExpression(name));
    },
    speak,
    // Picks the gesture that fits a sentence (a greeting waves, a rumour shakes the head, …).
    autoGesture(text) {
      if (!alive) return "";
      const name = pickGesture(text);
      avatar.gesture(name);
      return name;
    },
    lookAt(x, y) {
      if (!alive) return;
      now.lookX = clamp(+x || 0, -1, 1);
      now.lookY = clamp(+y || 0, -1, 1);
      each(aim);
    },
    // Her first appearance: she eases in, turns to the viewer, smiles and waves.
    entrance() {
      if (!alive || !forms[mode]) return Promise.resolve();
      return Promise.resolve(forms[mode].entrance()).catch(() => {});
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
      stopLoop();
      if (fading && fading.end) fading.end();
      document.removeEventListener("visibilitychange", onVisibility);
      if (watcher) watcher.disconnect();
      listeners.clear();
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
