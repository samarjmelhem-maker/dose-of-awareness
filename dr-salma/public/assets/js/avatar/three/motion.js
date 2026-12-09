// What makes her alive: breathing, weight shifts, eye movements, blinking, expressions, the
// blending of mouth shapes, and the gestures of head, arms and hands.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { VISEMES } from "../lipsync.js";
import { clamp, lerp, smooth, damp, noise1, easeOut, easeInOut, makeRng } from "./util.js";
import { blendMouth, MOUTH_KEYS } from "./face-paint.js";
import { HAND_SHAPES } from "./arms.js";

const JAW = MOUTH_KEYS.indexOf("jaw");
const TAU = Math.PI * 2;

// Faces. smile/grin/serious shape the mouth; the rest shape the eyes and brows.
const EXPRESSIONS = {
  neutral: { smile: 0.55, grin: 0, serious: 0, squint: 0.12, wide: 0, brow: 0, inner: 0, open: 0 },
  smile: { smile: 1, grin: 0.75, serious: 0, squint: 0.42, wide: 0, brow: 0.12, inner: 0, open: 0 },
  warm: { smile: 0.82, grin: 0, serious: 0, squint: 0.3, wide: 0, brow: 0.08, inner: 0.2, open: 0 },
  serious: { smile: 0, grin: 0, serious: 0.8, squint: 0.1, wide: 0, brow: -0.3, inner: -0.25, open: 0 },
  surprised: { smile: 0.1, grin: 0, serious: 0, squint: 0, wide: 1, brow: 1, inner: 0.25, open: 0.5 },
};
const EXPR_KEYS = ["smile", "grin", "serious", "squint", "wide", "brow", "inner", "open"];

// Hand poses are written for her right arm (x < 0) and mirrored for the left.
// p = wrist, f = where the fingers point, n = where the palm faces, e = elbow hint.
// At rest her hands lie one over the other in front of her waist, elbows softly bent.
const REST = {
  R: { p: [-0.052, 1.04, 0.126], f: [1, -0.4, 0.06], n: [0.05, 0.3, -1], e: [-0.8, -0.2, -0.6], shape: "rest" },
  L: { p: [-0.056, 1.02, 0.106], f: [1, -0.34, -0.04], n: [0.05, 0.25, -1], e: [-0.8, -0.2, -0.6], shape: "under" },
};

const GESTURES = {
  wave: {
    dur: 2.3,
    rise: 0.45,
    R: (t) => ({
      p: [-0.262 + 0.012 * Math.sin(t * 13), 1.47, 0.19],
      f: [-0.12 + 0.36 * Math.sin(t * 13), 1, 0.02],
      n: [0.1, 0, 1],
      e: [-0.35, -1, 0.35],
      shape: "open",
    }),
    head: (t, k) => ({ roll: -0.05 * k, pitch: 0.02 * k }),
    expr: { smile: 0.5, grin: 0.5, squint: 0.2 },
  },
  explain: {
    dur: 2.4,
    rise: 0.5,
    R: (t) => ({ p: [-0.19, 1.2 + 0.012 * Math.sin(t * 5.2), 0.2], f: [-0.4, 0.22, 1], n: [0.3, 1, 0.05], e: [-0.6, -0.6, -0.7], shape: "soft" }),
    L: (t) => ({ p: [-0.18, 1.165 + 0.01 * Math.sin(t * 5.2 + 1), 0.19], f: [-0.3, 0.12, 1], n: [0.4, 1, 0.1], e: [-0.6, -0.6, -0.7], shape: "soft" }),
    head: (t, k) => ({ pitch: 0.03 * k * Math.sin(t * 5.2), roll: 0.03 * k }),
  },
  point: {
    dur: 2.0,
    rise: 0.4,
    R: (t) => ({ p: [-0.212, 1.39, 0.16 + 0.018 * Math.sin(t * 7)], f: [0.06, 1, 0.14], n: [0.8, 0, 0.6], e: [-0.4, -1, 0.2], shape: "point" }),
    head: (t, k) => ({ pitch: 0.035 * k, roll: -0.03 * k }),
  },
  // pointing at what is shown under her (the answer card): the hand and a glance go down
  pointDown: {
    dur: 2.3,
    rise: 0.45,
    R: (t) => ({ p: [-0.15, 1.2 - 0.014 * Math.abs(Math.sin(t * 5.5)), 0.27], f: [0.22, -0.8, 0.55], n: [0.1, -0.55, -0.85], e: [-0.8, -0.3, -0.5], shape: "point" }),
    head: (t, k) => ({ pitch: 0.1 * k, roll: -0.025 * k }),
    gaze: (t, k) => ({ y: -0.55 * k * (t < 1.5 ? 1 : 0.3) }),
  },
  heart: {
    dur: 2.5,
    rise: 0.55,
    R: () => ({ p: [-0.07, 1.268, 0.166], f: [0.9, 0.36, -0.04], n: [-0.05, 0.1, -1], e: [-0.6, -1, 0.15], shape: "soft" }),
    head: (t, k) => ({ roll: 0.07 * k, pitch: 0.03 * k }),
    expr: { smile: 0.4, squint: 0.25, inner: 0.25 },
  },
  count: {
    dur: 2.9,
    rise: 0.4,
    R: (t) => ({
      p: [-0.232, 1.43, 0.15 + 0.012 * Math.sin(t * 6.5)],
      f: [0.02, 1, 0.08],
      n: [0.2, 0, 1],
      e: [-0.4, -1, 0.25],
      shape: t < 1.0 ? "point" : t < 1.75 ? "two" : "three",
    }),
    head: (t, k) => ({ pitch: 0.025 * k * Math.sin(t * 6.5) }),
  },
  stop: {
    dur: 2.2,
    rise: 0.35,
    R: () => ({ p: [-0.158, 1.395, 0.3], f: [0.0, 1, 0.1], n: [0.05, 0.05, 1], e: [-0.6, -1, 0.1], shape: "flat" }),
    head: (t, k) => ({ pitch: 0.03 * k }),
    expr: { smile: -0.4, serious: 0.4 },
  },
  celebrate: {
    dur: 2.3,
    rise: 0.4,
    // a delighted little clap in front of the chest
    R: (t) => ({ p: [-0.02 - 0.03 * Math.abs(Math.sin(t * 8.5)), 1.295, 0.2], f: [-0.04, 0.85, 0.5], n: [1, 0, 0.05], e: [-0.7, -1, 0], shape: "flat" }),
    L: (t) => ({ p: [-0.02 - 0.03 * Math.abs(Math.sin(t * 8.5)), 1.29, 0.205], f: [-0.04, 0.85, 0.5], n: [1, 0, 0.05], e: [-0.7, -1, 0], shape: "flat" }),
    head: (t, k) => ({ pitch: -0.03 * k, roll: 0.05 * k * Math.sin(t * 4.2) }),
    expr: { smile: 0.6, grin: 1, squint: 0.4, brow: 0.3 },
  },
  // ---- small habits of a person who is simply standing there
  // her hand goes to the stethoscope and settles it
  steth: {
    dur: 2.9,
    rise: 0.6,
    R: (t) => ({ p: [-0.088, 1.262 + 0.01 * Math.sin(t * 4.4), 0.168], f: [0.62, 0.72, -0.05], n: [-0.1, 0.2, -1], e: [-0.75, -0.8, -0.1], shape: "pinch" }),
    head: (t, k) => ({ pitch: 0.085 * k, yaw: -0.05 * k, roll: -0.02 * k }),
    gaze: (t, k) => ({ x: -0.2 * k, y: -0.6 * k }),
    piece: (t, k) => 0.16 * k * Math.sin(t * 4.4),
  },
  // a glance down at her badge
  badge: {
    dur: 2.2,
    rise: 0.5,
    head: (t, k) => ({ pitch: 0.13 * k, yaw: -0.13 * k, roll: -0.03 * k }),
    gaze: (t, k) => ({ x: -0.45 * k, y: -0.75 * k }),
    expr: { smile: 0.15 },
  },
  // she tucks her hair behind her ear
  tuck: {
    dur: 2.7,
    rise: 0.6,
    R: (t) => ({ p: [-0.158, 1.566 + 0.012 * Math.sin(t * 3.3), 0.062 - 0.022 * smooth(0.7, 1.6, t)], f: [0.3, 1, -0.16], n: [0.95, 0, 0.3], e: [-0.3, -1, 0.75], shape: "soft" }),
    head: (t, k) => ({ roll: 0.05 * k, yaw: 0.05 * k, pitch: 0.02 * k }),
    gaze: (t, k) => ({ x: 0.15 * k, y: -0.15 * k }),
    expr: { smile: 0.25, squint: 0.1 },
  },
  // his hand goes up to the knot of his tie and straightens it, with a glance down
  tie: {
    dur: 2.7,
    rise: 0.6,
    R: (t) => ({ p: [-0.041, 1.357 + 0.007 * Math.sin(t * 4.6), 0.142], f: [0.45, 0.88, -0.18], n: [-0.15, 0.2, -1], e: [-0.75, -0.8, -0.1], shape: "pinch" }),
    head: (t, k) => ({ pitch: 0.1 * k, yaw: -0.03 * k }),
    gaze: (t, k) => ({ x: -0.05 * k, y: -0.65 * k }),
    expr: { smile: 0.1 },
  },
  // a small smile for the viewer
  smile: { dur: 2.8, rise: 0.6, head: (t, k) => ({ roll: 0.04 * k, pitch: 0.015 * k }), expr: { smile: 0.45, grin: 0.25, squint: 0.3, brow: 0.12 } },
  // she shifts her weight to the other foot (the shift stays; see "weight" below)
  shift: { dur: 2.6, rise: 0.9, head: (t, k) => ({ roll: 0.018 * Math.sin(Math.PI * clamp(t / 2.6)) }) },
  nod: { dur: 1.15, rise: 0.2, head: (t, k) => ({ pitch: 0.12 * k * Math.sin(t * TAU * 1.75) }) },
  shake: { dur: 1.3, rise: 0.2, head: (t, k) => ({ yaw: 0.17 * k * Math.sin(t * TAU * 1.9) }), expr: { smile: -0.25 } },
  tilt: { dur: 1.8, rise: 0.45, head: (t, k) => ({ roll: 0.15 * k, yaw: -0.04 * k }), expr: { brow: 0.3, inner: 0.2 } },
};
export const GESTURE_NAMES = Object.keys(GESTURES);
export const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);
export const STATE_NAMES = ["idle", "listening", "thinking", "speaking", "concerned"];

function makeArmState(side) {
  const mx = (a) => new THREE.Vector3(a[0] * -side, a[1], a[2]);
  const rest = side < 0 ? REST.R : REST.L;
  return {
    side,
    p: mx(rest.p),
    f: mx(rest.f).normalize(),
    n: mx(rest.n).normalize(),
    e: mx(rest.e),
    tp: new THREE.Vector3(),
    tf: new THREE.Vector3(),
    tn: new THREE.Vector3(),
    te: new THREE.Vector3(),
    shape: "relaxed",
  };
}

export function createMotion(ch, { reducedMotion = false } = {}) {
  const shared = ch.shared;
  const rnd = makeRng(20261209);
  let state = "idle";
  let exprName = "neutral";
  const expr = { ...EXPRESSIONS.neutral };
  let time = 0;
  // head
  const head = { yaw: 0, pitch: 0, roll: 0 };
  const look = { x: 0, y: 0 };
  const lookT = { x: 0, y: 0 };
  // eyes
  const gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 1.2 };
  const blink = { next: 1.6, t: -1, dbl: false };
  const brows = { l: 0, r: 0, inner: 0 };
  let squint = 0;
  let wide = 0;
  // mouth
  const target = {};
  const cur = {};
  for (const v of VISEMES) target[v] = cur[v] = 0;
  let mouthAge = 9;
  let talk = 0;
  const mouth = new Float32Array(MOUTH_KEYS.length);
  let energy = 0;
  let energyT = 0;
  let beat = 0;
  // body
  let turn = 0;
  let turnT = 0;
  const enter = { on: false, t: 0, done: null };
  let nodNext = 3.5;
  let listenNod = -1;
  let lean = 0; // she leans in while she listens
  let weight = 0; // which foot carries her: -1..1
  let weightT = 0.35;
  let pointTo = "up";
  const gazeAdd = { x: 0, y: 0 };
  // gestures
  let gest = null;
  let hold = false;
  const arms = { R: makeArmState(-1), L: makeArmState(1) };
  const v = new THREE.Vector3();
  const faceState = { blinkL: 0, blinkR: 0, gazeX: 0, gazeY: 0, squint: 0, wide: 0, browL: 0, browR: 0, browInner: 0 };
  const mouthExpr = { smile: 0, grin: 0, serious: 0 };

  function setState(s) {
    if (!STATE_NAMES.includes(s) || s === state) return;
    const was = state;
    state = s;
    if (s === "concerned") gesture("stop", true);
    else if (was === "concerned" && gest && gest.name === "stop") releaseHold();
    if (s === "listening") nodNext = time + 2.2 + rnd() * 2;
  }
  function releaseHold() {
    if (gest && hold) {
      hold = false;
      gest.t = Math.max(gest.t, gest.def.dur - 0.55);
    }
  }
  function gesture(name, keep = false) {
    if (name === "point" && pointTo === "down") name = "pointDown";
    const def = GESTURES[name];
    if (!def) return;
    if (name === "shift") weightT = weightT > 0 ? -0.5 - 0.5 * rnd() : 0.5 + 0.5 * rnd();
    gest = { name, def, t: 0 };
    hold = keep;
  }
  // a blink right now (twice in a row when asked)
  function blinkNow(twice) {
    blink.t = 0;
    blink.dbl = !!twice;
  }
  function setPointTo(where) {
    pointTo = where === "down" ? "down" : "up";
  }
  function setExpression(name) {
    if (EXPRESSIONS[name]) exprName = name;
  }
  function setMouth(w) {
    mouthAge = 0;
    let sum = 0;
    for (const k of VISEMES) {
      const x = w && w[k] > 0 ? Math.min(w[k], 1) : 0;
      target[k] = x;
      if (k !== "rest") sum += x;
    }
    talk = Math.max(talk, Math.min(sum, 1));
  }
  function setEnergy(x) {
    energyT = clamp(+x || 0);
  }
  function lookAt(x, y) {
    lookT.x = clamp(+x || 0, -1, 1);
    lookT.y = clamp(+y || 0, -1, 1);
  }
  function setTurn(a) {
    turnT = a;
  }
  // for pictures: no blinking and no wandering of the eyes
  let still = false;
  function setStill(on) {
    still = !!on;
  }
  function entrance() {
    return new Promise((resolve) => {
      if (enter.done) enter.done();
      enter.on = true;
      enter.t = 0;
      enter.done = resolve;
      setExpression("smile");
      if (!reducedMotion) {
        turn = -0.95;
        turnT = 0;
        head.yaw = 0.3;
      }
    });
  }

  function armTarget(A, dt) {
    const side = A.side;
    const key = side < 0 ? "R" : "L";
    const mxs = -side; // poses are written for the right arm
    // rest, with a little life (the two hands lie together, so they move as one)
    const R0 = REST[key];
    A.tp.set(R0.p[0] * mxs, R0.p[1], R0.p[2]);
    A.tf.set(R0.f[0] * mxs, R0.f[1], R0.f[2]);
    A.tn.set(R0.n[0] * mxs, R0.n[1], R0.n[2]);
    A.te.set(R0.e[0] * mxs, R0.e[1], R0.e[2]);
    let shape = R0.shape;
    if (!reducedMotion) {
      A.tp.x += 0.003 * noise1(time * 0.31, 5);
      A.tp.y += 0.003 * noise1(time * 0.27, 7) + 0.0016 * Math.sin((time * TAU) / 4.4);
      A.tp.z += 0.004 * noise1(time * 0.23, 9) + 0.003 * Math.sin((time * TAU) / 4.4);
    }
    if (gest && gest.def[key] && !reducedMotion) {
      const d = gest.def;
      const t = gest.t;
      const k = easeInOut(clamp(t / d.rise)) * (hold ? 1 : easeInOut(clamp((d.dur - t) / 0.55)));
      const pose = d[key](t);
      // swing the hand out and forward on the way, so that it does not pass through the coat
      const arc = Math.sin(Math.PI * k);
      v.set(pose.p[0] * mxs, pose.p[1], pose.p[2]);
      A.tp.lerp(v, k);
      A.tp.x += mxs * -0.035 * arc;
      A.tp.z += 0.07 * arc;
      v.set(pose.f[0] * mxs, pose.f[1], pose.f[2]).normalize();
      A.tf.normalize().lerp(v, k);
      if (k > 0.02 && k < 0.98) A.tf.z += 0.5 * arc;
      v.set(pose.n[0] * mxs, pose.n[1], pose.n[2]).normalize();
      A.tn.normalize().lerp(v, k);
      v.set(pose.e[0] * mxs, pose.e[1], pose.e[2]);
      A.te.lerp(v, k);
      if (k > 0.35) shape = pose.shape;
    }
    const r = 1 - Math.exp(-13 * dt);
    A.p.lerp(A.tp, r);
    A.f.lerp(A.tf, r).normalize();
    A.n.lerp(A.tn, r).normalize();
    A.e.lerp(A.te, r);
    A.shape = shape;
  }

  function update(dt) {
    time += dt;
    const calm = reducedMotion;
    // ---- gesture clock
    let gk = 0;
    let gh = null;
    if (gest) {
      gest.t += dt;
      if (hold) gest.t = Math.min(gest.t, gest.def.dur * 0.5);
      if (gest.t >= gest.def.dur) gest = null;
      else {
        gk = easeInOut(clamp(gest.t / gest.def.rise)) * (hold ? 1 : easeInOut(clamp((gest.def.dur - gest.t) / 0.45)));
        if (gest.def.head && !calm) gh = gest.def.head(gest.t, gk);
      }
    }
    // where a gesture sends her eyes, and what it does to the stethoscope
    let ggx = 0;
    let ggy = 0;
    let pieceTurn = 0;
    if (gest && !calm) {
      if (gest.def.gaze) {
        const g = gest.def.gaze(gest.t, gk);
        ggx = g.x || 0;
        ggy = g.y || 0;
      }
      if (gest.def.piece) pieceTurn = gest.def.piece(gest.t, gk);
    }
    gazeAdd.x = damp(gazeAdd.x, ggx, 9, dt);
    gazeAdd.y = damp(gazeAdd.y, ggy, 9, dt);
    if (ch.stethPiece) ch.stethPiece.rotation.z = pieceTurn;
    // ---- expression
    const E = EXPRESSIONS[state === "concerned" ? "serious" : exprName];
    const ge = gest && gest.def.expr ? gest.def.expr : null;
    for (const k of EXPR_KEYS) {
      let goal = E[k];
      if (ge && ge[k] !== undefined) goal = clamp(goal + ge[k] * gk, -1, 1);
      expr[k] = damp(expr[k], goal, 7, dt);
    }
    // ---- sound energy: beats of head and brows
    energy = damp(energy, energyT, energyT > energy ? 22 : 7, dt);
    beat = damp(beat, Math.max(0, energyT - energy) * 3, 14, dt);
    // ---- mouth
    mouthAge += dt;
    if (mouthAge > 0.14) for (const k of VISEMES) target[k] = 0;
    let active = 0;
    for (const k of VISEMES) {
      cur[k] = damp(cur[k], target[k], target[k] > cur[k] ? 30 : 19, dt);
      if (cur[k] < 0.002) cur[k] = 0;
      if (k !== "rest") active += cur[k];
    }
    talk = damp(talk, 0, 3, dt);
    if (expr.open > 0.01 && active < 0.3) cur.oo = Math.max(cur.oo, expr.open * 0.55 * (1 - active));
    mouthExpr.smile = Math.max(expr.smile, 0) * (1 - 0.35 * clamp(talk));
    mouthExpr.grin = expr.grin * (1 - clamp(active * 1.5));
    mouthExpr.serious = expr.serious;
    blendMouth(cur, mouthExpr, mouth);
    shared.uJaw.value = mouth[JAW];
    // ---- eyes
    // the eyes go first, the head follows
    look.x = damp(look.x, lookT.x, calm ? 9 : 4.2, dt);
    look.y = damp(look.y, lookT.y, calm ? 9 : 4.2, dt);
    if (still) {
      gaze.tx = gaze.ty = 0;
      blink.t = -1;
      blink.next = time + 1;
    }
    if (time > gaze.next && !still) {
      const wander = state === "thinking" ? 0.1 : state === "listening" ? 0.05 : 0.11;
      gaze.tx = (rnd() * 2 - 1) * wander;
      gaze.ty = (rnd() * 2 - 1) * wander * 0.6;
      if (rnd() < 0.45) gaze.tx = gaze.ty = 0;
      gaze.next = time + (calm ? 2.5 : 0.7) + rnd() * 2.2;
    }
    let gx = gaze.tx + lookT.x * 0.8 + gazeAdd.x;
    let gy = gaze.ty + lookT.y * 0.62 + gazeAdd.y;
    if (state === "thinking") {
      gx += 0.62;
      gy += 0.6;
    }
    gaze.x = damp(gaze.x, gx, 16, dt);
    gaze.y = damp(gaze.y, gy, 16, dt);
    if (blink.t < 0 && time > blink.next) {
      blink.t = 0;
      blink.dbl = rnd() < 0.16;
    }
    let bl = 0;
    if (blink.t >= 0) {
      blink.t += dt;
      const u = blink.t;
      bl = u < 0.07 ? u / 0.07 : u < 0.1 ? 1 : 1 - easeOut(clamp((u - 0.1) / 0.14));
      if (u > 0.26) {
        blink.t = -1;
        blink.next = time + (blink.dbl ? 0.12 : 2.2 + rnd() * 3.6);
        blink.dbl = false;
      }
    }
    // ---- brows
    let browGoal = expr.brow + beat * 0.5 + energy * 0.12;
    let innerGoal = expr.inner;
    if (state === "listening") browGoal += 0.3;
    if (state === "thinking") {
      browGoal += 0.2;
      innerGoal += 0.15;
    }
    if (state === "concerned") innerGoal = 0.55;
    brows.l = damp(brows.l, browGoal + (state === "thinking" ? 0.25 : 0), 10, dt);
    brows.r = damp(brows.r, browGoal, 10, dt);
    brows.inner = damp(brows.inner, innerGoal, 8, dt);
    squint = damp(squint, expr.squint + 0.25 * mouthExpr.grin, 9, dt);
    wide = damp(wide, expr.wide + (state === "listening" ? 0.12 : 0), 9, dt);
    // ---- head
    let yaw = calm ? 0 : look.x * 0.24;
    let pitch = calm ? 0 : -look.y * 0.14;
    let roll = calm ? 0 : look.x * 0.025;
    lean = damp(lean, !calm && state === "listening" ? 1 : 0, 3, dt);
    weight = damp(weight, calm ? 0 : weightT, 1.5, dt);
    if (!calm) {
      const amp = state === "speaking" ? 1.5 : 1;
      yaw += 0.03 * amp * noise1(time * 0.34, 11);
      pitch += 0.018 * amp * noise1(time * 0.41, 12) + 0.006 * Math.sin((time * TAU) / 4.4);
      roll += 0.016 * amp * noise1(time * 0.29, 13);
      roll -= 0.022 * weight;
      if (state === "listening") {
        roll += 0.095;
        pitch += 0.04;
        yaw -= 0.03;
        if (listenNod < 0 && time > nodNext) listenNod = 0;
        if (listenNod >= 0) {
          listenNod += dt;
          pitch += 0.06 * Math.sin(listenNod * TAU * 1.6) * smooth(0, 0.15, listenNod) * smooth(1.0, 0.7, listenNod);
          if (listenNod > 1) {
            listenNod = -1;
            nodNext = time + 2.8 + rnd() * 3;
          }
        }
      } else if (state === "thinking") {
        yaw += 0.13;
        pitch -= 0.075;
        roll -= 0.05;
      } else if (state === "speaking") {
        pitch += 0.05 * beat + 0.02 * energy * Math.sin(time * 6.3);
        yaw += 0.012 * Math.sin(time * 2.1);
      } else if (state === "concerned") {
        pitch += 0.035;
      }
      if (gh) {
        yaw += gh.yaw || 0;
        pitch += gh.pitch || 0;
        roll += gh.roll || 0;
      }
    }
    // ---- body turn and the entrance
    let rise = 0;
    let slide = 0;
    if (enter.on) {
      enter.t += dt;
      const T = calm ? 0.7 : 3.1;
      if (!calm) {
        const u = easeOut(clamp(enter.t / 1.25));
        rise = -0.16 * (1 - u);
        slide = -0.1 * (1 - u);
        // the head arrives a little before the shoulders
        yaw += 0.3 * (1 - easeOut(clamp(enter.t / 0.9))) * 1;
        if (enter.wave !== true && enter.t > 0.95) {
          enter.wave = true;
          gesture("wave");
        }
      }
      if (enter.t >= T) {
        enter.on = false;
        enter.wave = false;
        const done = enter.done;
        enter.done = null;
        if (exprName === "smile") setExpression("warm");
        if (done) done();
      }
    }
    turn = damp(turn, turnT, 3.2, dt);
    head.yaw = damp(head.yaw, yaw, 9, dt);
    head.pitch = damp(head.pitch, pitch, 9, dt);
    head.roll = damp(head.roll, roll, 9, dt);
    ch.setHead(head.yaw, head.pitch, head.roll);
    // the eyes keep to the viewer while the head and body turn
    const comp = clamp(-(head.yaw + turn * 0.9) * 1.6, -0.8, 0.8);
    faceState.gazeX = clamp(gaze.x + comp, -1, 1);
    faceState.gazeY = clamp(gaze.y + head.pitch * 1.2, -1, 1);
    faceState.smile = clamp(Math.max(expr.smile - 0.55, 0) * 2.2 + mouthExpr.grin * 0.4);
    faceState.blinkL = faceState.blinkR = bl;
    faceState.squint = squint;
    faceState.wide = wide;
    faceState.browL = brows.l;
    faceState.browR = brows.r;
    faceState.browInner = brows.inner;
    if (ch.face.paint(faceState, mouth, false)) ch.faceTex.needsUpdate = true;
    // ---- breathing, weight
    const br = Math.sin((time * TAU) / (calm ? 6.5 : 4.4));
    ch.upper.position.y = (calm ? 0.0012 : 0.0022) * br;
    ch.torso.scale.z = 1 + (calm ? 0.006 : 0.011) * br;
    // leaning in brings her a little closer and lower; a shift of weight moves the hips
    ch.root.position.set(slide + (calm ? 0 : 0.005 * noise1(time * 0.12, 2)) + 0.012 * weight, rise - 0.006 * lean, 0.05 * lean);
    ch.root.rotation.set(0.03 * lean, turn + (calm ? 0 : 0.028 * noise1(time * 0.1, 3)) + 0.02 * weight, (calm ? 0 : 0.011 * noise1(time * 0.14, 1)) - 0.016 * weight);
    // the long hair lags behind every movement of the head, and breathes a little
    const sw = shared.uSway.value;
    const sx = calm ? 0 : -head.roll * 0.035 - (yaw - head.yaw) * 0.05 + 0.0022 * Math.sin(time * 1.25) + 0.0016 * noise1(time * 0.7, 21);
    const sz = calm ? 0 : head.pitch * 0.03 + 0.0018 * Math.sin(time * 0.95 + 1) + 0.002 * br;
    sw.set(damp(sw.x, sx, 4, dt), 0, damp(sw.z, sz, 4, dt));
    // ---- arms and hands
    for (const key of ["R", "L"]) {
      const A = arms[key];
      armTarget(A, dt);
      const arm = key === "R" ? ch.armR : ch.armL;
      arm.solve(A.p, A.f, A.n, A.e);
      arm.hand.ease(HAND_SHAPES[A.shape] || HAND_SHAPES.relaxed, 1 - Math.exp(-12 * dt));
    }
  }

  return {
    update,
    setState,
    gesture: (name) => gesture(name, false),
    setExpression,
    setMouth,
    setEnergy,
    lookAt,
    entrance,
    blink: blinkNow,
    setPointTo,
    setTurn,
    setStill,
    get gesturing() {
      return gest ? gest.name : "";
    },
    // for the checks: where her eyes and head are right now
    get pose() {
      return { gazeX: faceState.gazeX, gazeY: faceState.gazeY, yaw: head.yaw, pitch: head.pitch, roll: head.roll, lean, weight, gesture: gest ? gest.name : "" };
    },
    get state() {
      return state;
    },
    get entering() {
      return enter.on;
    },
    get enterTime() {
      return enter.t;
    },
    // settle at once (used after a rebuild and by the bench)
    settle(seconds = 2) {
      for (let i = 0; i < seconds * 30; i++) update(1 / 30);
    },
  };
}
