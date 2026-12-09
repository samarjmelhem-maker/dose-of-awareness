// Bench for the 3D form of Dr Salma: one button for every state, gesture, expression and
// mouth shape, her first appearance, and a short spoken line driven from text.

import { createThree } from "./index.js";
import { STATE_NAMES, GESTURE_NAMES, EXPRESSION_NAMES } from "./motion.js";
import { VISEMES, emptyWeights, textTimeline, sampleTimeline } from "../lipsync.js";
import { LOOK } from "../look.js";

const params = new URLSearchParams(location.search);
const stage = document.getElementById("stage");
const note = document.getElementById("note");
if (params.get("phone")) stage.classList.add("is-phone");

const lab = { form: null, ready: false, error: null, hold: null, holdMouth, sayLine };
window.__lab = lab;

function addButtons(rowId, names, onPick, toggle) {
  const row = document.getElementById(rowId);
  const made = [];
  for (const name of names) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.dataset.name = name;
    if (toggle) b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      if (toggle) for (const o of made) o.setAttribute("aria-pressed", o === b ? "true" : "false");
      onPick(name);
      note.textContent = rowId.replace("row-", "") + ": " + name;
    });
    row.appendChild(b);
    made.push(b);
  }
  return made;
}

// Keeps one mouth shape held (the form expects fresh weights on every frame while she speaks).
function holdMouth(name) {
  lab.speech = null;
  if (!name || name === "rest") {
    lab.hold = null;
    return;
  }
  const w = emptyWeights();
  w[name] = 1;
  lab.hold = w;
}

function sayLine(text, lang) {
  lab.hold = null;
  lab.speech = { tl: textTimeline(text, lang, 1), t0: performance.now(), w: emptyWeights() };
  lab.form.setState("speaking");
}

function tick() {
  requestAnimationFrame(tick);
  const f = lab.form;
  if (!f) return;
  if (lab.hold) f.setMouth(lab.hold);
  else if (lab.speech) {
    const s = lab.speech;
    const ms = performance.now() - s.t0;
    const level = sampleTimeline(s.tl, ms, s.w);
    f.setMouth(s.w);
    f.setEnergy(level || 0);
    if (ms > s.tl.duration + 200) {
      lab.speech = null;
      f.setEnergy(0);
      f.setState("idle");
    }
  }
}

async function start() {
  try {
    const form = await createThree(stage, {
      look: LOOK,
      quality: params.get("quality") || "auto",
      reducedMotion: params.get("calm") === "1",
      lang: params.get("lang") || "ar",
    });
    lab.form = form;
    addButtons("row-entrance", ["entrance"], () => form.entrance());
    const states = addButtons("row-states", STATE_NAMES, (n) => form.setState(n), true);
    states[0].setAttribute("aria-pressed", "true");
    addButtons("row-gestures", GESTURE_NAMES, (n) => form.gesture(n));
    const ex = addButtons("row-expressions", EXPRESSION_NAMES, (n) => form.setExpression(n), true);
    ex[0].setAttribute("aria-pressed", "true");
    const mouths = addButtons("row-mouth", VISEMES, (n) => holdMouth(n), true);
    mouths[0].setAttribute("aria-pressed", "true");
    addButtons("row-speak", ["Arabic line", "English line"], (n) =>
      n === "Arabic line"
        ? sayLine("مرحبا، أنا الدكتورة سلمى. كيف أستطيع مساعدتك اليوم؟", "ar")
        : sayLine("Hello, I am Dr Salma. How can I help you today?", "en")
    );
    addButtons("row-view", ["front", "three-quarter", "look left", "look right", "pause", "resume"], (n) => {
      if (n === "front") form.turn(0), form.lookAt(0, 0);
      else if (n === "three-quarter") form.turn(0.55);
      else if (n === "look left") form.lookAt(-1, 0);
      else if (n === "look right") form.lookAt(1, 0);
      else if (n === "pause") form.pause();
      else form.resume();
    });
    tick();
    lab.ready = true;
    note.textContent = "Ready.";
    if (params.get("enter") === "1") form.entrance();
  } catch (e) {
    lab.error = String((e && e.message) || e);
    note.textContent = "3D is not available here: " + lab.error;
  }
}
start();
