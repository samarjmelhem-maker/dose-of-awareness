// The 2D drawn form of a character (Dr Salma or Dr Omar). It is an SVG figure: a bust in a
// circle, layered groups, poses chosen by class names and data attributes in the style
// sheet avatar.css, with many mouth shapes, blinking, gaze, brows, head moves, breathing,
// swaying hair and hand poses.
//
// createFlat(container, { character, look, reducedMotion, lang, backdrop }) -> Form
// The style sheet assets/css/avatar.css must be linked by the page.

import { lookOf } from "../look.js";
import { getCharacter } from "../characters/index.js";
import { buildFigure, VIEW } from "./figure.js";
import { createMouthPicker, MOUTH_SHAPES } from "./mouths.js";

const STATES = ["idle", "listening", "thinking", "speaking", "concerned"];
const EXPRESSIONS = ["neutral", "smile", "warm", "serious", "surprised"];
// How long each gesture is shown, in milliseconds.
const GESTURES = {
  wave: 2400, nod: 900, shake: 1300, explain: 2800, point: 3000, heart: 2800, count: 3600, stop: 3200, tilt: 1700, celebrate: 2400,
  // small habits: settling the stethoscope, a glance at the badge, a shift of weight,
  // a touch of her hair or of his tie, a small smile
  steth: 2600, badge: 2200, shift: 2800, tuck: 2500, tie: 2700, smile: 2600,
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const now = () => (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());

export { MOUTH_SHAPES };

export function createFlat(container, opts = {}) {
  const who = getCharacter(opts.character);
  const look = lookOf(who, opts.look);
  const lang = opts.lang === "en" ? "en" : "ar";
  let reduced;
  if (opts.reducedMotion === undefined || opts.reducedMotion === null) {
    try {
      reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {
      reduced = false;
    }
  } else reduced = !!opts.reducedMotion;

  const el = document.createElement("div");
  el.className = "s-fig" + (reduced ? " s-reduced" : "") + (opts.backdrop === false ? " s-fig--bare" : "");
  el.setAttribute("data-character", who.id);
  const { svg, headBox: HEAD_BOX } = buildFigure({ look, label: who.label[lang], character: who });
  const hasWarm = !!svg.querySelector(".s-m-warm");
  el.appendChild(svg);
  container.appendChild(el);

  let state = "idle";
  let expression = "neutral";
  let gestureName = "";
  let entering = false;
  let paused = false;
  let dead = false;
  let speechShape = "rest";
  let energy = 0;
  let lastEnergy = 0;
  let lastMouthCall = 0;
  const look2 = { x: 0, y: 0 }; // where she was asked to look
  const drift = { x: 0, y: 0 }; // small movements of the eyes on their own
  const picker = createMouthPicker();

  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!dead) fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const cancel = (id) => {
    if (id) {
      clearTimeout(id);
      timers.delete(id);
    }
  };
  let blinkTimer = 0;
  let eyeTimer = 0;
  let nodTimer = 0;
  let gestureTimer = 0;
  let mouthTimer = 0;

  const setVar = (name, value) => el.style.setProperty(name, String(value));
  const attr = (name, value) => {
    if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };

  // ------------------------------------------------------------ mouth
  function restShape() {
    if (state === "concerned" || expression === "serious") return "flat";
    if (entering || gestureName === "wave" || gestureName === "celebrate") return "grin";
    if (expression === "smile" || gestureName === "smile" || gestureName === "tuck") return "smile";
    if (expression === "surprised") return "uw";
    // a character drawn with its own warm smile shows it; otherwise the resting mouth serves
    if (expression === "warm" && hasWarm) return "warm";
    return "rest";
  }
  function showMouth() {
    attr("data-m", speechShape !== "rest" ? speechShape : restShape());
  }
  function mouthWatch() {
    mouthTimer = 0;
    if (speechShape === "rest") return;
    if (now() - lastMouthCall > 280) {
      picker.reset();
      speechShape = "rest";
      showMouth();
    } else mouthTimer = later(mouthWatch, 200);
  }
  function setMouth(weights) {
    if (dead) return;
    const t = now();
    lastMouthCall = t;
    const shape = picker.pick(weights, t);
    if (shape !== speechShape) {
      speechShape = shape;
      showMouth();
    }
    if (speechShape !== "rest" && !mouthTimer && !paused) mouthTimer = later(mouthWatch, 200);
  }
  function setEnergy(v) {
    if (dead) return;
    const target = reduced ? 0 : clamp(+v || 0, 0, 1);
    energy += (target - energy) * (target > energy ? 0.5 : 0.22);
    if (energy < 0.004) energy = 0;
    const shown = Math.round(energy * 50) / 50;
    if (shown !== lastEnergy) {
      lastEnergy = shown;
      setVar("--s-e", shown);
    }
  }

  // ------------------------------------------------------------ eyes
  let pointTo = "up"; // where the answer she points at is: "down" = the card under her
  function showGaze() {
    // the drawing is turned over (see figure.js), so left and right are swapped inside it
    let x = -look2.x * 4.4 + drift.x;
    let y = look2.y * 3 + drift.y;
    if (state === "thinking") {
      // up and to the viewer's right, as in her 3D form
      x -= 4.2;
      y -= 3.4;
    }
    // a habit sends her eyes to what her attention is on
    if (gestureName === "steth" || gestureName === "tie") y += 3.2;
    else if (gestureName === "badge") {
      x += 3.6;
      y += 3;
    }
    // the answer card is below her: while her finger is raised her eyes and head go down to it
    const toCard = gestureName === "point" && pointTo === "down";
    if (toCard) y += 3.2;
    setVar("--s-gx", clamp(x, -5.4, 5.4).toFixed(2));
    setVar("--s-gy", clamp(y, -4, 3.2).toFixed(2));
    setVar("--s-lx", reduced ? 0 : (-look2.x).toFixed(2));
    setVar("--s-ly", reduced ? 0 : clamp(look2.y + (toCard ? 0.7 : 0), -1, 1).toFixed(2));
  }
  function setPointTo(where) {
    pointTo = where === "down" ? "down" : "up";
    showGaze();
  }
  function lookAt(x, y) {
    look2.x = clamp(+x || 0, -1, 1);
    look2.y = clamp(+y || 0, -1, 1);
    showGaze();
  }
  function blink(again) {
    blinkTimer = 0;
    if (paused || dead) return;
    attr("data-lid", "1");
    later(() => attr("data-lid", "2"), 45);
    later(() => attr("data-lid", "1"), 125);
    later(() => {
      attr("data-lid", "0");
      if (again === false || (!again && Math.random() < 0.16)) blinkTimer = later(() => blink(true), 150);
      else blinkTimer = later(blink, 2300 + Math.random() * 3300);
    }, 180);
  }
  // a blink right now (twice in a row when asked), for a reaction
  function blinkNow(twice) {
    if (dead || paused) return;
    cancel(blinkTimer);
    blink(!twice);
  }
  function wander() {
    eyeTimer = 0;
    if (paused || dead || reduced) return;
    const calm = state === "listening" || state === "concerned";
    if (drift.x || drift.y || calm) {
      drift.x = 0;
      drift.y = 0;
      eyeTimer = later(wander, 1700 + Math.random() * 2600);
    } else {
      // while thinking the eyes stay up and to one side, so they wander less
      const wide = state === "thinking" ? 0.7 : 1;
      drift.x = (Math.random() * 2 - 1) * 2 * wide;
      drift.y = (Math.random() * 2 - 1) * 1.1;
      eyeTimer = later(wander, 320 + Math.random() * 700);
    }
    showGaze();
  }
  function listeningNod() {
    nodTimer = 0;
    if (paused || dead || reduced || state !== "listening") return;
    if (!gestureName) gesture("nod");
    nodTimer = later(listeningNod, 3600 + Math.random() * 2600);
  }

  // ------------------------------------------------------------ interface
  function setState(s) {
    if (dead || !STATES.includes(s)) return;
    const was = state;
    state = s;
    attr("data-state", s);
    cancel(nodTimer);
    nodTimer = 0;
    if (s === "listening" && !reduced) nodTimer = later(listeningNod, 2200 + Math.random() * 1200);
    if (s === "concerned" && was !== "concerned") gesture("stop");
    if (s !== "speaking" && speechShape !== "rest" && now() - lastMouthCall > 120) {
      picker.reset();
      speechShape = "rest";
    }
    if (s !== "speaking") setEnergy(0);
    drift.x = 0;
    drift.y = 0;
    showGaze();
    showMouth();
  }

  function clearGesture() {
    cancel(gestureTimer);
    gestureTimer = 0;
    gestureName = "";
    el.removeAttribute("data-g");
    showMouth();
    showGaze();
  }
  function gesture(name) {
    if (dead || !Object.prototype.hasOwnProperty.call(GESTURES, name)) return;
    // a habit that belongs to the other character (her hair, his tie) is not played
    if ((name === "tuck" && who.build.hair !== "long") || (name === "tie" && who.build.chest !== "tie")) return;
    if (reduced) return; // with reduced motion she only blinks, speaks and breathes
    cancel(gestureTimer);
    el.removeAttribute("data-g");
    void el.offsetWidth; // start the movement again even when it is the same one
    gestureName = name;
    el.setAttribute("data-g", name);
    showMouth();
    showGaze();
    gestureTimer = later(clearGesture, GESTURES[name]);
  }

  function setExpression(name) {
    if (dead || !EXPRESSIONS.includes(name)) return;
    expression = name;
    attr("data-expr", name);
    showMouth();
  }

  function entrance() {
    if (dead) return Promise.resolve();
    return new Promise((resolve) => {
      entering = true;
      el.removeAttribute("data-enter");
      void el.offsetWidth;
      el.setAttribute("data-enter", "1");
      showMouth();
      if (reduced) {
        later(() => {
          entering = false;
          el.removeAttribute("data-enter");
          showMouth();
          resolve();
        }, 500);
        return;
      }
      later(() => gesture("wave"), 520);
      later(() => {
        entering = false;
        el.removeAttribute("data-enter");
        showMouth();
        resolve();
      }, 520 + GESTURES.wave + 150);
    });
  }

  function resize() {
    if (dead) return;
    const r = el.getBoundingClientRect();
    const size = Math.min(r.width, r.height * (VIEW.w / VIEW.h));
    attr("data-size", size && size < 150 ? "s" : size < 300 ? "m" : "l");
  }

  function pause() {
    if (paused || dead) return;
    paused = true;
    el.classList.add("s-paused");
    cancel(blinkTimer);
    cancel(eyeTimer);
    cancel(nodTimer);
    blinkTimer = eyeTimer = nodTimer = 0;
  }
  function resume() {
    if (!paused || dead) return;
    paused = false;
    el.classList.remove("s-paused");
    start();
  }
  function start() {
    cancel(blinkTimer);
    cancel(eyeTimer);
    blinkTimer = later(blink, 1200 + Math.random() * 2000);
    if (!reduced) eyeTimer = later(wander, 1500 + Math.random() * 1500);
    if (state === "listening" && !reduced && !nodTimer) nodTimer = later(listeningNod, 2500);
  }

  function destroy() {
    if (dead) return;
    dead = true;
    for (const id of timers) clearTimeout(id);
    timers.clear();
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  // A still picture of the figure as it looks now (an SVG image as a data URL).
  // The poses come from the style sheet, so the values in force are copied
  // onto the copy before it is written out.
  function snapshot() {
    if (dead) return null;
    try {
      const copy = svg.cloneNode(true);
      const from = svg.querySelectorAll("*");
      const to = copy.querySelectorAll("*");
      for (let i = 0; i < from.length; i++) {
        const cs = getComputedStyle(from[i]);
        // the picture always shows her with open eyes
        if (from[i].classList.contains("s-lash")) continue;
        if (cs.display === "none" || from[i].classList.contains("s-lid")) {
          to[i].setAttribute("display", "none");
          continue;
        }
        if (cs.opacity !== "1" && !from[i].hasAttribute("opacity")) to[i].setAttribute("opacity", cs.opacity);
        if (cs.transform && cs.transform !== "none" && !from[i].hasAttribute("transform")) {
          // fold the pivot of the movement into the copied value
          const o = cs.transformOrigin.split(" ").map(parseFloat);
          let ox = o[0] || 0;
          let oy = o[1] || 0;
          if (cs.transformBox === "fill-box" && from[i].getBBox) {
            const bb = from[i].getBBox();
            ox += bb.x;
            oy += bb.y;
          }
          to[i].setAttribute("transform", `translate(${ox} ${oy}) ${cs.transform} translate(${-ox} ${-oy})`);
        }
        const tag = from[i].tagName.toLowerCase();
        if (tag === "text") to[i].setAttribute("font-family", cs.fontFamily);
      }
      copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      copy.setAttribute("width", String(VIEW.w));
      copy.setAttribute("height", String(VIEW.h));
      copy.removeAttribute("class");
      const xml = new XMLSerializer().serializeToString(copy);
      return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    } catch {
      return null;
    }
  }

  // Where the head is, as fractions of the container.
  function headBox() {
    const box = container.getBoundingClientRect();
    const fig = svg.getBoundingClientRect();
    if (!box.width || !box.height || !fig.width || !fig.height) {
      return { x: HEAD_BOX.x / VIEW.w, y: HEAD_BOX.y / VIEW.h, w: HEAD_BOX.w / VIEW.w, h: HEAD_BOX.h / VIEW.h };
    }
    // the drawing is fitted inside its box and centred
    const scale = Math.min(fig.width / VIEW.w, fig.height / VIEW.h);
    const left = fig.left + (fig.width - VIEW.w * scale) / 2 - box.left;
    const top = fig.top + (fig.height - VIEW.h * scale) / 2 - box.top;
    return {
      x: (left + HEAD_BOX.x * scale) / box.width,
      y: (top + HEAD_BOX.y * scale) / box.height,
      w: (HEAD_BOX.w * scale) / box.width,
      h: (HEAD_BOX.h * scale) / box.height,
    };
  }

  attr("data-state", state);
  attr("data-expr", expression);
  attr("data-lid", "0");
  showMouth();
  showGaze();
  setVar("--s-e", 0);
  resize();
  start();

  return {
    el,
    setState,
    gesture,
    setExpression,
    lookAt,
    setMouth,
    setEnergy,
    blink: blinkNow,
    setPointTo,
    entrance,
    resize,
    pause,
    resume,
    destroy,
    snapshot,
    headBox,
  };
}
