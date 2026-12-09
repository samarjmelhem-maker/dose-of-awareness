// The bench page of the 2D form: buttons for every state, gesture, expression
// and mouth shape, a text box that moves the mouth from written text, and a
// few checks (reduced motion, pause, picture, head box). Test page only.

import { createFlat, MOUTH_SHAPES } from "./index.js";
import { VISEMES, emptyWeights, textTimeline, sampleTimeline, pickGesture } from "../lipsync.js";

const stage = document.getElementById("stage");
const panel = document.getElementById("panel");
const status = document.getElementById("status");
const query = new URLSearchParams(location.search);

let form = null;
let reduced = query.get("reduced") === "1";
let lang = query.get("lang") === "en" ? "en" : "ar";

function make() {
  if (form) form.destroy();
  form = createFlat(stage, { lang, reducedMotion: reduced, backdrop: query.get("bare") === "1" ? false : true });
  window.salmaLab.form = form;
}

const say = (t) => {
  status.textContent = t;
};

function el(tag, attrs, text) {
  const n = document.createElement(tag);
  if (attrs) for (const k of Object.keys(attrs)) n.setAttribute(k, attrs[k]);
  if (text !== undefined) n.textContent = text;
  return n;
}

function group(title) {
  const fs = el("fieldset", { class: "lab-group" });
  fs.appendChild(el("legend", null, title));
  const row = el("div", { class: "lab-row" });
  fs.appendChild(row);
  panel.appendChild(fs);
  return row;
}

function button(row, label, fn, id) {
  const b = el("button", { type: "button", class: "lab-btn" }, label);
  if (id) b.id = id;
  b.addEventListener("click", () => fn(b));
  row.appendChild(b);
  return b;
}

// ---- holding one mouth shape, or speaking a text
let hold = null;
let line = null;
function stopMouth() {
  hold = null;
  line = null;
}
function frame() {
  requestAnimationFrame(frame);
  if (!form) return;
  if (hold) {
    form.setMouth(hold);
  } else if (line) {
    const ms = performance.now() - line.t0;
    const out = line.out;
    const e = sampleTimeline(line.tl, ms, out);
    form.setMouth(out);
    form.setEnergy(e);
    if (ms > line.tl.duration + 150) {
      line = null;
      form.setMouth(emptyWeights());
      form.setEnergy(0);
      form.setState("idle");
      say("");
    }
  }
}

// Holds the mouth on one lip-sync shape (name from VISEMES) until released.
function holdViseme(name) {
  line = null;
  const w = emptyWeights();
  w[name] = 1;
  hold = name === "rest" ? null : w;
  if (!hold) form.setMouth(emptyWeights());
}

function speak(text, textLang) {
  hold = null;
  const tl = textTimeline(text, textLang);
  line = { tl, t0: performance.now(), out: emptyWeights() };
  form.setState("speaking");
  form.gesture(pickGesture(text));
  say("speaking: " + Math.round(tl.duration) + " ms, " + tl.segments.length + " shapes");
}

window.salmaLab = { form: null, holdViseme, stopMouth, speak, shapes: MOUTH_SHAPES, visemes: VISEMES, setSize };

function setSize(px) {
  stage.setAttribute("data-size", String(px));
  if (form) form.resize();
}

make();
frame();

const states = group("State");
for (const s of ["idle", "listening", "thinking", "speaking", "concerned"]) button(states, s, () => form.setState(s), "st-" + s);

const gestures = group("Gesture");
for (const g of ["wave", "nod", "shake", "explain", "point", "count", "heart", "stop", "tilt", "celebrate"]) button(gestures, g, () => form.gesture(g), "g-" + g);
button(gestures, "entrance", () => form.entrance().then(() => say("entrance finished")), "g-entrance");

const exprs = group("Expression");
for (const e of ["neutral", "smile", "warm", "serious", "surprised"]) button(exprs, e, () => form.setExpression(e), "ex-" + e);

const mouths = group("Mouth shape (lip-sync weights)");
for (const v of VISEMES) button(mouths, v, () => holdViseme(v), "m-" + v);
button(mouths, "half open (aa 0.5)", () => {
  line = null;
  const w = emptyWeights();
  w.aa = 0.5;
  hold = w;
});

const drawn = group("Drawn mouth shapes (shown directly, until the next change)");
for (const name of MOUTH_SHAPES) {
  button(drawn, name, () => {
    stopMouth();
    form.setMouth(emptyWeights());
    form.el.setAttribute("data-m", name);
  }, "d-" + name);
}

const talk = group("Speak a text (mouth from the letters)");
const box = el("input", { type: "text", class: "lab-text", dir: "auto", "aria-label": "Text to speak", value: "أهلاً بكِ، أنا د. سلمى. كيف أساعدكِ اليوم؟" });
talk.appendChild(box);
button(talk, "speak", () => speak(box.value, /[؀-ۿ]/.test(box.value) ? "ar" : "en"), "speak");
button(talk, "English line", () => {
  box.value = "Hello, I am Dr Salma. The flu vaccine is safe in pregnancy.";
  speak(box.value, "en");
});
button(talk, "stop", () => {
  stopMouth();
  form.setMouth(emptyWeights());
  form.setEnergy(0);
  form.setState("idle");
});

const gaze = group("Gaze");
for (const [label, x, y] of [["left", -1, 0], ["right", 1, 0], ["up", 0, -1], ["down", 0, 1], ["centre", 0, 0]]) button(gaze, label, () => form.lookAt(x, y));
let follow = false;
button(gaze, "follow the pointer", (b) => {
  follow = !follow;
  b.setAttribute("aria-pressed", String(follow));
  if (!follow) form.lookAt(0, 0);
});
window.addEventListener("pointermove", (ev) => {
  if (!follow || !form) return;
  const r = stage.getBoundingClientRect();
  form.lookAt(((ev.clientX - r.left) / r.width) * 2 - 1, ((ev.clientY - r.top) / r.height) * 2 - 1);
});

const misc = group("Size, motion, checks");
for (const px of [120, 200, 390, 640]) button(misc, px + " px", () => setSize(px));
button(misc, "reduced motion", (b) => {
  reduced = !reduced;
  b.setAttribute("aria-pressed", String(reduced));
  make();
}).setAttribute("aria-pressed", String(reduced));
button(misc, "language", () => {
  lang = lang === "ar" ? "en" : "ar";
  make();
  say("label: " + form.el.querySelector("svg").getAttribute("aria-label"));
});
let paused = false;
button(misc, "pause", (b) => {
  paused = !paused;
  b.setAttribute("aria-pressed", String(paused));
  if (paused) form.pause();
  else form.resume();
});
button(misc, "head box", () => {
  const h = form.headBox();
  say("head box: x " + h.x.toFixed(3) + ", y " + h.y.toFixed(3) + ", w " + h.w.toFixed(3) + ", h " + h.h.toFixed(3));
});
const shot = el("img", { class: "lab-shot", alt: "Picture taken from the figure", hidden: "" });
button(misc, "picture", () => {
  const url = form.snapshot();
  if (!url) return say("no picture");
  shot.src = url;
  shot.hidden = false;
  say("picture: " + url.length + " characters");
});
panel.appendChild(shot);
