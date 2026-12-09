// The painted face of a character: eyes, lashes, brows, lips, teeth, tongue, and blush or a
// beard, are drawn on one canvas that is wrapped onto the front of the 3D head.
// Everything is drawn in "face units": x to the viewer's right, y up, origin at the centre of
// the skull; the eye line sits a little below the origin and the chin near y = -1.1.

import { clamp, lerp, rgba, bez, bezTan, mixHex } from "./util.js";

export const FACE = {
  x0: -0.9,
  x1: 0.9,
  y0: -1.2,
  y1: 0.96,
  eyeX: 0.37,
  eyeY: -0.125,
  eyeW: 0.48,
  noseY: -0.475,
  mouthY: -0.752,
};

export const PALETTE = {
  skin: "#e9bd9b",
  skinShade: "#c98c6c",
  skinLight: "#f3d2b8",
  hair: "#2e1b14",
  hairLight: "#7a4a30",
  lip: "#c9616d",
  lipDark: "#a84655",
  lipLight: "#dc8088",
  blush: "#ee8f88",
  brow: "#2d1b13",
  lash: "#1c100b",
  iris: "#6a3d1c",
  irisDark: "#2a160c",
  irisGlow: "#c98646",
  sclera: "#f7f2ed",
  mouthIn: "#4a1620",
  teeth: "#fffaf4",
  tongue: "#de7680",
};

// ---------------------------------------------------------------------------------------
// Mouth shapes. Each shape is a list of control values (all of them positions of the drawn
// control points, plus how much of the teeth and tongue shows). Shapes are blended value by
// value, so the lips glide from one to the next instead of popping.
//  hw   half width (corner x)          cy   corner height
//  pkx  cupid's-bow peak x             upk  peak height        udip  dip between the peaks
//  ui   lower edge of the upper lip    li   upper edge of the lower lip
//  lo   bottom of the lower lip        tT/tB teeth shown       tng/tngY tongue shown / raised
//  jaw  how far the chin drops (drives the 3D chin)
//  sm/gr the smile and the grin of the expression (set by blendMouth, read by a character's lips)
export const MOUTH_KEYS = ["hw", "cy", "pkx", "upk", "udip", "ui", "li", "lo", "tT", "tB", "tng", "tngY", "jaw", "full", "sm", "gr"];
const M = (o) => MOUTH_KEYS.map((k) => o[k] || 0);

export const MOUTH_SHAPES = {
  rest: M({ hw: 0.225, cy: 0.014, pkx: 0.064, upk: 0.083, udip: 0.061, ui: 0, li: 0, lo: -0.119, full: 1 }),
  mbp: M({ hw: 0.22, cy: 0.008, pkx: 0.063, upk: 0.07, udip: 0.052, ui: -0.002, li: -0.002, lo: -0.1, full: 0.8 }),
  fv: M({ hw: 0.202, cy: 0.006, pkx: 0.066, upk: 0.08, udip: 0.061, ui: 0.032, li: 0.008, lo: -0.086, tT: 1, jaw: 0.1, full: 0.8 }),
  aa: M({ hw: 0.195, cy: -0.004, pkx: 0.066, upk: 0.088, udip: 0.07, ui: 0.034, li: -0.132, lo: -0.238, tT: 0.75, tB: 0.2, tng: 0.85, jaw: 1, full: 1 }),
  e: M({ hw: 0.216, cy: 0.006, pkx: 0.068, upk: 0.08, udip: 0.062, ui: 0.03, li: -0.072, lo: -0.178, tT: 0.9, tB: 0.3, tng: 0.5, jaw: 0.55, full: 1 }),
  ee: M({ hw: 0.253, cy: 0.022, pkx: 0.072, upk: 0.07, udip: 0.054, ui: 0.03, li: -0.04, lo: -0.134, tT: 1, tB: 0.85, tng: 0.1, jaw: 0.25, full: 0.9 }),
  oo: M({ hw: 0.13, cy: 0.0, pkx: 0.056, upk: 0.092, udip: 0.076, ui: 0.038, li: -0.094, lo: -0.204, tT: 0.12, tng: 0.35, jaw: 0.65, full: 1.15 }),
  uw: M({ hw: 0.102, cy: 0.0, pkx: 0.05, upk: 0.09, udip: 0.075, ui: 0.02, li: -0.028, lo: -0.138, jaw: 0.3, full: 1.25 }),
  l: M({ hw: 0.204, cy: 0.008, pkx: 0.068, upk: 0.08, udip: 0.062, ui: 0.032, li: -0.084, lo: -0.186, tT: 0.9, tng: 1, tngY: 0.8, jaw: 0.5, full: 1 }),
  s: M({ hw: 0.232, cy: 0.014, pkx: 0.07, upk: 0.072, udip: 0.055, ui: 0.03, li: -0.032, lo: -0.126, tT: 1, tB: 1, jaw: 0.15, full: 0.9 }),
};
export const MOUTH_NAMES = Object.keys(MOUTH_SHAPES);
const IDX = Object.fromEntries(MOUTH_KEYS.map((k, i) => [k, i]));

// Blend the shapes by weight (weights need not add to one: the rest shape fills the gap),
// then add the expression: a smile lifts and widens the corners, "serious" lowers them.
export function blendMouth(weights, expr, out) {
  const n = MOUTH_KEYS.length;
  const res = out || new Float32Array(n);
  let sum = 0;
  for (const k in weights) if (k !== "rest") sum += Math.max(0, weights[k] || 0);
  const scale = sum > 1 ? 1 / sum : 1;
  const restW = Math.max(0, 1 - sum * scale);
  const R = MOUTH_SHAPES.rest;
  for (let i = 0; i < n; i++) res[i] = R[i] * restW;
  for (const k in weights) {
    if (k === "rest") continue;
    const w = Math.max(0, weights[k] || 0) * scale;
    if (w <= 0) continue;
    const V = MOUTH_SHAPES[k];
    if (!V) continue;
    for (let i = 0; i < n; i++) res[i] += V[i] * w;
  }
  const open = clamp((res[IDX.ui] - res[IDX.li]) / 0.12);
  const round = clamp((0.22 - res[IDX.hw]) / 0.09);
  const smile = (expr.smile || 0) * (1 - 0.45 * open) * (1 - 0.8 * round);
  const grin = (expr.grin || 0) * (1 - round);
  const serious = expr.serious || 0;
  res[IDX.hw] += 0.042 * smile - 0.012 * serious;
  res[IDX.cy] += 0.062 * smile - 0.026 * serious;
  res[IDX.ui] += 0.012 * smile;
  res[IDX.li] += 0.012 * smile;
  res[IDX.upk] -= 0.007 * smile;
  res[IDX.udip] -= 0.005 * smile;
  res[IDX.lo] += 0.008 * smile;
  res[IDX.sm] = smile;
  res[IDX.gr] = grin;
  if (grin > 0) {
    res[IDX.ui] += 0.022 * grin;
    res[IDX.li] -= 0.03 * grin;
    res[IDX.lo] -= 0.02 * grin;
    res[IDX.tT] = Math.max(res[IDX.tT], grin);
    res[IDX.hw] += 0.012 * grin;
  }
  return res;
}

// The four lip curves, left to right, as lists of cubic segments [p0, c1, c2, p3].
function lipCurves(m, ox, oy) {
  const hw = m[IDX.hw];
  const cy = m[IDX.cy];
  const pkx = m[IDX.pkx];
  const upk = m[IDX.upk];
  const udip = m[IDX.udip];
  const ui = m[IDX.ui];
  const li = m[IDX.li];
  const lo = m[IDX.lo];
  const tub = 0.007;
  const P = (x, y) => [ox + x, oy + y];
  const dx = hw - pkx;
  const dy = upk - cy;
  const CL = P(-hw, cy);
  const CR = P(hw, cy);
  const uo = [
    [CL, P(-hw + 0.36 * dx, cy + 0.66 * dy), P(-pkx - 0.34 * dx, upk + 0.004), P(-pkx, upk)],
    [P(-pkx, upk), P(-pkx * 0.52, upk - 0.001), P(-pkx * 0.3, udip), P(0, udip)],
    [P(0, udip), P(pkx * 0.3, udip), P(pkx * 0.52, upk - 0.001), P(pkx, upk)],
    [P(pkx, upk), P(pkx + 0.34 * dx, upk + 0.004), P(hw - 0.36 * dx, cy + 0.66 * dy), CR],
  ];
  const inner = (v) => {
    const k = cy + (v - cy) * 0.92;
    return [
      [CL, P(-hw * 0.64, k), P(-hw * 0.27, v - tub + 0.005), P(0, v - tub)],
      [P(0, v - tub), P(hw * 0.27, v - tub + 0.005), P(hw * 0.64, k), CR],
    ];
  };
  const lk = cy + (lo - cy) * 0.6;
  const loC = [
    [CL, P(-hw * 0.82, lk), P(-hw * 0.44, lo), P(0, lo)],
    [P(0, lo), P(hw * 0.44, lo), P(hw * 0.82, lk), CR],
  ];
  return { uo, ui: inner(ui), li: inner(li), lo: loC, CL, CR };
}
function trace(ctx, segs, move) {
  if (move) ctx.moveTo(segs[0][0][0], segs[0][0][1]);
  for (const s of segs) ctx.bezierCurveTo(s[1][0], s[1][1], s[2][0], s[2][1], s[3][0], s[3][1]);
}
function traceRev(ctx, segs, move) {
  const last = segs[segs.length - 1];
  if (move) ctx.moveTo(last[3][0], last[3][1]);
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    ctx.bezierCurveTo(s[2][0], s[2][1], s[1][0], s[1][1], s[0][0], s[0][1]);
  }
}

function blob(ctx, x, y, rx, ry, color, alpha, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.55, rgba(color, alpha * 0.5));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The face is redrawn while she speaks and handed to the 3D drawing each time, so both canvases
// stay in ordinary memory: the hand-over then costs the same on every device.
const CPU = { willReadFrequently: true };

const PART_X = -0.2; // where her hair parts, in face units

// hairline: optional list of [x, y] points (face units, from her right to her left) below
// which there is skin and above which there is hair; it is painted on the forehead so that
// the edge of the hair is soft.
// style: the parts that belong to a character (see build.js): liner (a lash line with a wing and
// separate lashes), blush, brows ("arched" or "straight") and beard (a short groomed beard).
// later: the unchanging part is painted by prepare(rest), in steps, instead of at once.
export function createFacePainter({ size = 1024, palette = {}, hairline = null, style = null, later = false } = {}) {
  const pal = { ...PALETTE, ...palette };
  const look = Object.assign({ liner: true, blush: true, brows: "arched", beard: false }, style || {});
  const canvas = document.createElement("canvas");
  const base = document.createElement("canvas");
  let ctx = null;
  let k = 1;
  let lastSig = "";

  function toFace(c) {
    c.setTransform(k, 0, 0, -k, -FACE.x0 * k, FACE.y1 * k);
  }

  // ---- the part that never changes: skin, blush and the soft painted modelling ----
  // It is painted in steps, so that a figure prepared in the background can pause between them.
  function baseSteps() {
    const c = base.getContext("2d", CPU);
    const steps = [
      () => {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = pal.skin;
        c.fillRect(0, 0, base.width, base.height);
        toFace(c);
        paintModelling(c);
      },
    ];
    if (look.beard) steps.push(paintBeardShape, textureStep(11, false), textureStep(13, true), () => paintBeardDetail(c), paintSmileStrip, finishSmileStrip);
    if (hairline) steps.push(() => paintHairline(c));
    return steps;
  }
  let pending = false;
  function paintBase() {
    for (const step of baseSteps()) step();
    pending = false;
  }
  // Paints the unchanging part in steps, with a pause (rest) after each.
  async function prepare(rest) {
    if (!pending) return;
    for (const step of baseSteps()) {
      step();
      if (rest) await rest(true);
    }
    pending = false;
  }

  function paintHairline(c) {
    const trace = () => {
      c.beginPath();
      c.moveTo(FACE.x0 - 0.1, hairline[0][1]);
      for (const q of hairline) c.lineTo(q[0], q[1]);
      c.lineTo(FACE.x1 + 0.1, hairline[hairline.length - 1][1]);
      c.lineTo(FACE.x1 + 0.1, FACE.y1 + 0.1);
      c.lineTo(FACE.x0 - 0.1, FACE.y1 + 0.1);
      c.closePath();
    };
    // the shade that the hair casts on the forehead and temples
    c.save();
    c.shadowColor = rgba(mixHex(pal.skinShade, "#7a3f30", 0.45), 0.55);
    c.shadowBlur = 0.085 * k;
    c.shadowOffsetY = 0.03 * k;
    c.fillStyle = pal.hair;
    trace();
    c.fill();
    c.restore();
    // a soft root line: the hair thins out into the skin
    c.save();
    c.shadowColor = rgba(pal.hair, 0.8);
    c.shadowBlur = 0.04 * k;
    c.fillStyle = pal.hair;
    trace();
    c.fill();
    c.restore();
    // fine hairs at the roots, combed the way the hair falls (always the same ones); short hair
    // brushed up and back has none falling onto the forehead
    if (look.beard) return;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    c.save();
    c.lineCap = "round";
    for (let i = 1; i < hairline.length; i++) {
      const a = hairline[i - 1];
      const b = hairline[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(2, Math.round(len / 0.012));
      for (let j = 0; j < n; j++) {
        const t = (j + rnd()) / n;
        const x = lerp(a[0], b[0], t);
        const y = lerp(a[1], b[1], t);
        // away from the parting on both sides, steeper toward the temples
        const away = x < PART_X ? -1 : 1;
        const reach = 0.022 + rnd() * 0.05;
        const lean = away * (0.012 + rnd() * 0.03);
        c.strokeStyle = rgba(rnd() < 0.3 ? pal.hairLight : pal.hair, 0.16 + rnd() * 0.3);
        c.lineWidth = 0.0035 + rnd() * 0.004;
        c.beginPath();
        c.moveTo(x - lean * 0.6, y + 0.02);
        c.quadraticCurveTo(x, y - reach * 0.4, x + lean, y - reach);
        c.stroke();
      }
    }
    c.restore();
  }

  function paintModelling(c) {
    const sh = mixHex(pal.skinShade, "#8a4a38", 0.35);
    const light = mixHex(pal.skinLight, "#fff6ea", 0.4);
    const { eyeX, eyeY, noseY, mouthY } = FACE;
    // a soft glow over the middle of the face
    blob(c, 0, noseY + 0.12, 0.78, 0.8, light, 0.3);
    // light on the forehead, the bridge and the chin
    blob(c, -0.04, eyeY + 0.5, 0.42, 0.24, light, 0.3);
    blob(c, 0, mouthY - 0.27, 0.11, 0.07, light, 0.22);
    for (const s of [-1, 1]) {
      // eye socket and a soft lid tone
      blob(c, s * (eyeX + 0.01), eyeY + 0.06, 0.33, 0.21, sh, 0.2);
      // (without the liner the lid tone is a plain skin shade, with no pink in it)
      const lid = look.liner ? "#9a5a50" : mixHex(pal.skinShade, "#5e3a2a", 0.3);
      blob(c, s * (eyeX + 0.03), eyeY + 0.15, 0.28, 0.09, lid, look.liner ? 0.26 : 0.2);
      blob(c, s * (eyeX + 0.13), eyeY + 0.11, 0.17, 0.075, look.liner ? "#8a4d48" : lid, look.liner ? 0.18 : 0.12);
      // under-eye softness
      blob(c, s * (eyeX - 0.02), eyeY - 0.12, 0.22, 0.05, sh, 0.08);
      // blush and the light on the cheekbone
      if (look.blush) {
        blob(c, s * 0.49, noseY + 0.05, 0.27, 0.17, pal.blush, 0.36, s * 0.25);
        blob(c, s * 0.45, noseY + 0.07, 0.14, 0.09, "#f28a86", 0.15);
      }
      if (look.blush) blob(c, s * 0.5, noseY + 0.2, 0.17, 0.05, light, 0.3, s * 0.2);
      else {
        // without blush: a smaller light on the cheekbone and a faint warm tone across it
        blob(c, s * 0.46, noseY + 0.22, 0.1, 0.045, light, 0.15, s * 0.2);
        blob(c, s * 0.5, noseY + 0.12, 0.26, 0.16, pal.skinShade, 0.06, s * 0.2);
      }
      // the soft shade under the cheekbone toward the jaw
      blob(c, s * 0.6, mouthY + 0.02, 0.15, 0.22, sh, s > 0 ? 0.22 : 0.15, s * -0.3);
      // the face turns away at its sides: more on the side away from the light
      blob(c, s * 0.9, noseY + 0.02, 0.22, 0.8, sh, s > 0 ? 0.34 : 0.2);
      // the line of the jaw, from under the ear to the chin
      blob(c, s * 0.66, mouthY - 0.2, 0.3, 0.13, sh, s > 0 ? 0.3 : 0.2, s * 0.62);
    }
    // under the chin, and the dip between the lower lip and the chin
    blob(c, 0.02, mouthY - 0.47, 0.6, 0.16, sh, 0.42);
    blob(c, 0, mouthY - 0.17, 0.15, 0.04, sh, 0.2);
    // the shade the nose casts on the side away from the light
    blob(c, 0.105, noseY + 0.0, 0.07, 0.1, sh, 0.2, 0.2);
    // nose: soft shades down the sides of the bridge, a light on the ridge and the tip
    c.save();
    c.lineCap = "round";
    c.shadowBlur = 0.06 * k;
    for (const s of [-1, 1]) {
      c.shadowColor = rgba(sh, s > 0 ? 0.6 : 0.26);
      c.strokeStyle = rgba(sh, s > 0 ? 0.1 : 0.03);
      c.lineWidth = 0.04;
      c.beginPath();
      c.moveTo(s * 0.13, eyeY + 0.1);
      c.bezierCurveTo(s * 0.07, eyeY - 0.02, s * 0.066, noseY + 0.22, s * 0.085, noseY + 0.09);
      c.stroke();
    }
    c.restore();
    blob(c, -0.006, noseY + 0.2, 0.026, 0.2, light, 0.36);
    blob(c, -0.012, noseY + 0.02, 0.04, 0.034, "#fff6ec", 0.44);
    // under the tip, the wings and the nostrils
    blob(c, 0, noseY - 0.09, 0.08, 0.024, sh, 0.36);
    for (const s of [-1, 1]) {
      blob(c, s * 0.044, noseY - 0.068, 0.022, 0.01, "#6e3328", 0.6, s * 0.4);
      c.save();
      c.lineCap = "round";
      c.strokeStyle = rgba(sh, 0.34);
      c.lineWidth = 0.007;
      c.beginPath();
      c.moveTo(s * 0.086, noseY - 0.008);
      c.bezierCurveTo(s * 0.104, noseY - 0.03, s * 0.1, noseY - 0.068, s * 0.076, noseY - 0.078);
      c.stroke();
      c.restore();
    }
    // philtrum
    blob(c, 0, mouthY + 0.115, 0.018, 0.04, sh, 0.12);
  }

  // A short groomed beard joined to a moustache (Dr Omar). It is painted once with the skin, so
  // that it moves with the jaw; the lips are painted over it every time, so every mouth shape
  // stays readable. Sideburns in front of the ears run down into a cheek line that curves up
  // over the cheek and down to the corners of the moustache, round the jaw and the chin. The
  // moustache is its own shape, with a thin gap of skin beside the corners of the mouth. Under
  // the lower lip the beard is only a little thinner, never bare.
  // The cheek line, on side s (-1 her right, 1 her left); lift raises its middle (a smile).
  const cheekCurve = (s, lift) => [
    [s * 0.705, -0.3],
    [s * 0.6, -0.33 + lift],
    [s * 0.42, -0.45 + lift],
    [s * 0.33, -0.69],
  ];
  const beardOutline = (lift) => (g) => {
    const { noseY } = FACE;
    const R = cheekCurve(-1, lift);
    const Lf = cheekCurve(1, lift);
    g.beginPath();
    g.moveTo(-0.8, 0.1);
    g.lineTo(-0.73, 0.1);
    // the sideburn narrows a little as it runs down in front of the ear
    g.bezierCurveTo(-0.71, -0.04, -0.715, -0.2, R[0][0], R[0][1]);
    g.bezierCurveTo(R[1][0], R[1][1], R[2][0], R[2][1], R[3][0], R[3][1]);
    // over the upper lip: the moustache, up to just under the nose
    g.bezierCurveTo(-0.26, -0.64, -0.13, noseY - 0.105, 0, noseY - 0.098);
    g.bezierCurveTo(0.13, noseY - 0.105, 0.26, -0.64, Lf[3][0], Lf[3][1]);
    g.bezierCurveTo(Lf[2][0], Lf[2][1], Lf[1][0], Lf[1][1], Lf[0][0], Lf[0][1]);
    g.bezierCurveTo(0.715, -0.2, 0.71, -0.04, 0.73, 0.1);
    g.lineTo(0.8, 0.1);
    g.lineTo(0.84, -0.2);
    g.lineTo(0.98, -0.4);
    g.lineTo(0.98, FACE.y0 - 0.1);
    g.lineTo(-0.98, FACE.y0 - 0.1);
    g.lineTo(-0.98, -0.4);
    g.lineTo(-0.84, -0.2);
    g.closePath();
  };
  // a shape with a soft edge: drawn far off the canvas so that only its blurred shadow lands
  const FAR = 6;
  function soft(g, path, color, blur) {
    g.save();
    g.translate(FAR, 0);
    g.shadowColor = color;
    g.shadowBlur = blur * k;
    g.shadowOffsetX = -FAR * k;
    g.fillStyle = color;
    path(g);
    g.fill();
    g.restore();
  }
  function beardTones() {
    const tone = mixHex(pal.hairMid || pal.hair, pal.hairLight, 0.75);
    return { tone, deep: mixHex(tone, pal.hair, 0.4), light: mixHex(tone, "#c8a084", 0.22) };
  }
  // short hairs in broken strokes over the whole beard, growing down and toward the chin
  function beardTexture(L, n, seed) {
    const { deep, light } = beardTones();
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    L.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = (rnd() * 2 - 1) * 0.86;
      const y = 0.1 - rnd() * 1.17;
      const toward = clamp(-x / 0.7, -1, 1);
      const len = 0.012 + rnd() * 0.018;
      const r = rnd();
      L.strokeStyle = r < 0.55 ? rgba(deep, 0.2 + rnd() * 0.2) : rgba(light, 0.14 + rnd() * 0.16);
      L.lineWidth = 0.004 + rnd() * 0.004;
      L.beginPath();
      L.moveTo(x, y);
      L.lineTo(x + toward * len * 0.5, y - len);
      L.stroke();
    }
  }
  // the edge along the cheek: a band of short flecks about 0.05 wide, thinning out upward
  function cheekFlecks(L, lift, seed) {
    const { tone, deep } = beardTones();
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    L.lineCap = "round";
    for (const s of [-1, 1]) {
      const C = cheekCurve(s, lift);
      for (let i = 0; i < 230; i++) {
        const t = rnd();
        const p = bez(C[0], C[1], C[2], C[3], t);
        const d = bezTan(C[0], C[1], C[2], C[3], t);
        const len0 = Math.hypot(d[0], d[1]) || 1;
        // the normal that points up and away from the beard
        let nx = -d[1] / len0;
        let ny = d[0] / len0;
        if (ny < 0) {
          nx = -nx;
          ny = -ny;
        }
        const off = (rnd() - 0.62) * 0.05;
        const x = p[0] + nx * off;
        const y = p[1] + ny * off;
        const out = clamp(off / 0.02);
        const len = 0.01 + rnd() * 0.014;
        L.strokeStyle = rgba(rnd() < 0.5 ? deep : tone, (0.5 + rnd() * 0.35) * (1 - 0.6 * out));
        L.lineWidth = 0.0045 + rnd() * 0.004;
        L.beginPath();
        L.moveTo(x, y + len * 0.5);
        L.lineTo(x - s * 0.004, y - len * 0.5);
        L.stroke();
      }
    }
  }

  let beardLayer = null;
  let smileStrip = null;
  function beardLayerCanvas() {
    const cv = document.createElement("canvas");
    cv.width = base.width;
    cv.height = base.height;
    const g = cv.getContext("2d");
    toFace(g);
    return cv;
  }
  // first part: the shape and its sides; then the texture
  function paintBeardShape() {
    const { tone } = beardTones();
    beardLayer = beardLayerCanvas();
    const L = beardLayer.getContext("2d");
    soft(L, beardOutline(0), tone, 0.009);
    // the cropped sides over the ears: a short fade from the hair into the sideburns
    for (const s of [-1, 1]) {
      soft(
        L,
        (g) => {
          g.beginPath();
          g.rect(s > 0 ? 0.76 : -1.0, -0.03, 0.24, 0.22);
        },
        rgba(tone, 0.5),
        0.03
      );
    }
  }
  const textureStep = (seed, flecks) => () => {
    const L = beardLayer.getContext("2d");
    L.save();
    beardOutline(0)(L);
    L.clip();
    beardTexture(L, 1000, seed);
    L.restore();
    if (flecks) cheekFlecks(L, 0, 23);
  };
  // second part: depth, the moustache, the gaps, and the layer laid on the skin
  function paintBeardDetail(c) {
    const { noseY, mouthY } = FACE;
    const { deep, light } = beardTones();
    const L = beardLayer.getContext("2d");
    L.save();
    beardOutline(0)(L);
    L.clip();
    // depth under the jaw and toward the sides, a soft light on the chin
    blob(L, 0, mouthY - 0.36, 0.7, 0.14, deep, 0.3);
    for (const s of [-1, 1]) blob(L, s * 0.7, mouthY - 0.05, 0.2, 0.4, deep, s > 0 ? 0.22 : 0.14);
    blob(L, -0.1, mouthY - 0.25, 0.16, 0.06, pal.hairLight, 0.14);
    L.restore();
    // the moustache: its own denser shape, lighter along its top edge
    const stache = (g) => {
      g.beginPath();
      g.moveTo(-0.3, -0.715);
      g.bezierCurveTo(-0.25, -0.645, -0.13, noseY - 0.11, 0, noseY - 0.103);
      g.bezierCurveTo(0.13, noseY - 0.11, 0.25, -0.645, 0.3, -0.715);
      g.bezierCurveTo(0.2, mouthY + 0.05, 0.1, mouthY + 0.07, 0, mouthY + 0.065);
      g.bezierCurveTo(-0.1, mouthY + 0.07, -0.2, mouthY + 0.05, -0.3, -0.715);
      g.closePath();
    };
    L.save();
    stache(L);
    L.shadowColor = rgba(deep, 0.5);
    L.shadowBlur = 0.01 * k;
    L.fillStyle = rgba(deep, 0.42);
    L.fill();
    L.restore();
    L.save();
    stache(L);
    L.clip();
    L.lineCap = "round";
    L.strokeStyle = rgba(light, 0.5);
    L.lineWidth = 0.03;
    L.shadowColor = rgba(light, 0.5);
    L.shadowBlur = 0.01 * k;
    L.beginPath();
    L.moveTo(-0.3, -0.7);
    L.bezierCurveTo(-0.25, -0.635, -0.13, noseY - 0.1, 0, noseY - 0.093);
    L.bezierCurveTo(0.13, noseY - 0.1, 0.25, -0.635, 0.3, -0.7);
    L.stroke();
    L.restore();
    blob(L, 0, noseY - 0.13, 0.014, 0.03, pal.hairLight, 0.3);
    L.save();
    L.globalCompositeOperation = "destination-out";
    // the sideburns are cropped short: they grow denser as they run down into the beard
    for (const s of [-1, 1]) {
      const g = L.createLinearGradient(0, 0.12, 0, -0.3);
      g.addColorStop(0, "rgba(0,0,0,0.5)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      L.fillStyle = g;
      L.fillRect(s > 0 ? 0.6 : -1.0, -0.3, 0.4, 0.42);
    }
    // a thin gap of skin between the moustache and the cheek, beside the corners of the mouth
    L.lineCap = "round";
    for (const s of [-1, 1]) {
      const gg = L.createLinearGradient(0, -0.66, 0, -0.8);
      gg.addColorStop(0, "rgba(0,0,0,0.75)");
      gg.addColorStop(0.6, "rgba(0,0,0,0.6)");
      gg.addColorStop(1, "rgba(0,0,0,0)");
      L.strokeStyle = gg;
      L.lineWidth = 0.016;
      L.shadowColor = "rgba(0,0,0,0.5)";
      L.shadowBlur = 0.008 * k;
      L.beginPath();
      L.moveTo(s * 0.33, -0.695);
      L.quadraticCurveTo(s * 0.315, -0.735, s * 0.29, -0.77);
      L.stroke();
    }
    L.shadowBlur = 0;
    // under the lower lip the beard is a little thinner: a narrow soft wedge, pointing down
    soft(
      L,
      (g) => {
        g.beginPath();
        g.moveTo(-0.07, mouthY - 0.02);
        g.quadraticCurveTo(0, mouthY - 0.005, 0.07, mouthY - 0.02);
        g.quadraticCurveTo(0.02, mouthY - 0.06, 0, mouthY - 0.11);
        g.quadraticCurveTo(-0.02, mouthY - 0.06, -0.07, mouthY - 0.02);
        g.closePath();
      },
      "rgba(0,0,0,0.3)",
      0.02
    );
    L.restore();
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(beardLayer, 0, 0);
    c.restore();
    beardLayer = null;
  }
  // the band of beard that a smile pushes up the cheeks: laid over the face in step with it
  function paintSmileStrip() {
    const { tone } = beardTones();
    smileStrip = beardLayerCanvas();
    const L = smileStrip.getContext("2d");
    const lift = 0.07;
    soft(L, beardOutline(lift), tone, 0.009);
  }
  function finishSmileStrip() {
    const lift = 0.07;
    const L = smileStrip.getContext("2d");
    L.save();
    beardOutline(lift)(L);
    L.clip();
    L.beginPath();
    for (const s of [-1, 1]) L.rect(s > 0 ? 0.3 : -0.75, -0.74, 0.45, 0.5);
    L.clip();
    beardTexture(L, 900, 31);
    L.restore();
    cheekFlecks(L, lift, 37);
    // only the band above the cheek line at rest is kept
    L.save();
    L.globalCompositeOperation = "destination-out";
    soft(L, beardOutline(-0.03), "rgba(0,0,0,1)", 0.02);
    L.restore();
  }
  // the rows of the face canvas that the smile band covers
  function stripRows() {
    const y0 = Math.max(0, Math.floor(k * (FACE.y1 - -0.2)));
    const y1 = Math.min(canvas.height, Math.ceil(k * (FACE.y1 - -0.76)));
    return [y0, y1 - y0];
  }

  function resize(n, later) {
    size = n;
    k = n / (FACE.x1 - FACE.x0);
    canvas.width = base.width = n;
    canvas.height = base.height = Math.round(k * (FACE.y1 - FACE.y0));
    ctx = canvas.getContext("2d", CPU);
    if (later) pending = true;
    else paintBase();
    lastSig = "";
  }

  // ---- eyes ----
  function drawEye(side, st) {
    const { eyeX, eyeY, eyeW: w } = FACE;
    const ex = side * eyeX;
    const blink = clamp(side < 0 ? st.blinkL : st.blinkR);
    const squint = clamp(st.squint || 0);
    const wide = st.wide || 0;
    const gx = clamp(st.gazeX || 0, -1, 1);
    const gy = clamp(st.gazeY || 0, -1, 1);
    const smile = clamp(st.smile || 0);
    const up = 0.136 * (1 + 0.2 * wide) + gy * 0.012 - squint * 0.012;
    // a real smile lifts the cheek and with it the lower lid
    const lo = 0.075 * (1 - 0.45 * squint - 0.3 * smile) * (1 + 0.1 * wide);
    const X = (lx, ly) => [ex + side * lx, eyeY + ly];
    const I = X(-0.5 * w, -0.012);
    const O = X(0.5 * w, 0.04);
    const closedY1 = -lo * 0.5;
    const closedY2 = -lo * 0.42;
    const U1 = X(-0.3 * w, lerp(up * 1.2, closedY1, blink));
    const U2 = X(0.15 * w, lerp(up * 1.44, closedY2, blink));
    const lowK = 1 - 0.22 * blink;
    const L1 = X(0.24 * w, -lo * 1.2 * lowK);
    const L2 = X(-0.22 * w, -lo * 1.32 * lowK);
    const open = 1 - blink;

    if (open > 0.04) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(I[0], I[1]);
      ctx.bezierCurveTo(U1[0], U1[1], U2[0], U2[1], O[0], O[1]);
      ctx.bezierCurveTo(L1[0], L1[1], L2[0], L2[1], I[0], I[1]);
      ctx.closePath();
      ctx.clip();
      // white of the eye with soft corners
      ctx.fillStyle = pal.sclera;
      ctx.fillRect(ex - 0.3, eyeY - 0.2, 0.6, 0.4);
      const g = ctx.createRadialGradient(ex, eyeY + 0.02, 0.1, ex, eyeY + 0.02, 0.27);
      g.addColorStop(0, "rgba(160,125,125,0)");
      g.addColorStop(1, "rgba(150,110,112,0.42)");
      ctx.fillStyle = g;
      ctx.fillRect(ex - 0.3, eyeY - 0.2, 0.6, 0.4);
      blob(ctx, I[0] + side * 0.012, I[1] + 0.004, 0.03, 0.022, "#dc8f8a", 0.55);
      // the wet rim of the lower lid
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(232,176,168,0.9)";
      ctx.lineWidth = 0.02;
      ctx.beginPath();
      ctx.moveTo(O[0], O[1]);
      ctx.bezierCurveTo(L1[0], L1[1], L2[0], L2[1], I[0], I[1]);
      ctx.stroke();
      ctx.restore();
      // iris
      const r = 0.125;
      const cx = ex + gx * 0.062;
      const cy = eyeY + 0.032 + gy * 0.032;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      const ig = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      ig.addColorStop(0, pal.irisDark);
      ig.addColorStop(0.5, mixHex(pal.irisDark, pal.iris, 0.55));
      ig.addColorStop(0.8, pal.iris);
      ig.addColorStop(0.93, mixHex(pal.irisDark, pal.iris, 0.3));
      ig.addColorStop(1, "#190d07");
      ctx.fillStyle = ig;
      ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      // lighter lower crescent
      const lg = ctx.createRadialGradient(cx + 0.012, cy - r * 0.62, 0, cx + 0.012, cy - r * 0.62, r * 0.9);
      lg.addColorStop(0, rgba(pal.irisGlow, 0.85));
      lg.addColorStop(0.6, rgba(pal.irisGlow, 0.25));
      lg.addColorStop(1, rgba(pal.irisGlow, 0));
      ctx.fillStyle = lg;
      ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      // fibres
      ctx.lineWidth = 0.0035;
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + 0.13;
        const light = i % 2 === 0;
        ctx.strokeStyle = light ? rgba(pal.irisGlow, 0.2) : "rgba(25,12,6,0.2)";
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.46, cy + Math.sin(a) * r * 0.46);
        ctx.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
        ctx.stroke();
      }
      // pupil
      ctx.fillStyle = pal.pupil || "#120906";
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.43, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // shadow of the upper lid over the eye
      const top = eyeY + up * 0.98 * open;
      const sg = ctx.createLinearGradient(0, top + 0.01, 0, top - 0.085);
      sg.addColorStop(0, "rgba(40,18,14,0.62)");
      sg.addColorStop(1, "rgba(40,18,14,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(ex - 0.3, eyeY - 0.2, 0.6, 0.4);
      // catchlights (same side on both eyes: the key light is up and to the viewer's left)
      ctx.fillStyle = "rgba(255,255,255,0.97)";
      ctx.beginPath();
      ctx.ellipse(cx - 0.038, cy + 0.045, 0.03, 0.034, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.arc(cx + 0.045, cy - 0.04, 0.0135, 0, Math.PI * 2);
      ctx.fill();
      // a soft window of light low in the iris, and a glint on the wet rim below it
      blob(ctx, cx + 0.03, cy - 0.07, 0.05, 0.03, "#ffe9d0", 0.3, 0.3);
      blob(ctx, cx - 0.01, eyeY - lo * 0.9 * lowK, 0.05, 0.008, "#ffffff", 0.55);
      ctx.restore();
    }

    // a soft tone on the upper lid, between the lashes and the crease
    {
      const lift0 = 0.04 * (0.55 + 0.45 * open);
      ctx.save();
      ctx.fillStyle = rgba("#a2604f", 0.2 + 0.1 * blink);
      ctx.shadowColor = rgba("#a2604f", 0.5);
      ctx.shadowBlur = 0.014 * k;
      ctx.beginPath();
      ctx.moveTo(I[0] + side * 0.03, I[1] + 0.012);
      ctx.bezierCurveTo(U1[0], U1[1], U2[0], U2[1], O[0], O[1]);
      ctx.lineTo(O[0] + side * 0.03, O[1] + lift0 * 0.8);
      ctx.bezierCurveTo(U2[0], U2[1] + lift0 + 0.01, U1[0] + side * 0.03, U1[1] + lift0 + 0.008, I[0] + side * 0.03, I[1] + 0.012);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // crease of the upper lid
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba("#8a4f3c", 0.55 * (0.45 + 0.55 * open));
    ctx.lineWidth = 0.0075;
    const lift = 0.036 * (0.55 + 0.45 * open);
    const c0 = bez(I, U1, U2, O, 0.14);
    ctx.beginPath();
    ctx.moveTo(c0[0], c0[1] + lift * 0.8);
    ctx.bezierCurveTo(U1[0] + side * 0.03, U1[1] + lift + 0.012, U2[0], U2[1] + lift + 0.014, O[0] + side * 0.035, O[1] + lift * 0.9);
    ctx.stroke();
    ctx.restore();

    if (!look.liner) {
      plainLashLine(side, I, U1, U2, O, open);
      afterLashes(side, I, O, L1, L2, open, lowK, smile);
      return;
    }
    // upper lash line with a small wing
    const tIn = 0.012;
    const tOut = 0.03 + 0.006 * open;
    const wing = X(0.5 * w + 0.04, 0.04 + 0.034 - 0.02 * blink);
    ctx.fillStyle = pal.lash;
    ctx.beginPath();
    ctx.moveTo(I[0] - side * 0.004, I[1] - 0.004);
    ctx.bezierCurveTo(U1[0], U1[1], U2[0], U2[1], O[0], O[1]);
    ctx.quadraticCurveTo(O[0] + side * 0.035, O[1] + 0.006, wing[0], wing[1]);
    ctx.quadraticCurveTo(O[0] + side * 0.02, O[1] + 0.034, U2[0] + side * 0.04, U2[1] + tOut * 0.62);
    ctx.bezierCurveTo(U2[0] - side * 0.03, U2[1] + tOut + 0.006, U1[0], U1[1] + tIn + 0.012, I[0] - side * 0.004, I[1] + 0.004);
    ctx.closePath();
    ctx.fill();
    // a few separate lashes toward the outer corner
    const lashAt = [0.5, 0.64, 0.77, 0.89];
    for (let i = 0; i < lashAt.length; i++) {
      const t = lashAt[i];
      const p = bez(I, U1, U2, O, t);
      const tg = bezTan(I, U1, U2, O, t);
      const nx = -tg[1] * side;
      const ny = tg[0] * side;
      const len = (0.03 + 0.018 * i) * (0.7 + 0.3 * open);
      const lean = 0.35 + 0.22 * i;
      const tip = [p[0] + (nx + tg[0] * lean) * len, p[1] + (ny + tg[1] * lean) * len + tOut * 0.5];
      const hwid = 0.008;
      ctx.beginPath();
      ctx.moveTo(p[0] - tg[0] * hwid, p[1] - tg[1] * hwid + tOut * 0.5);
      ctx.quadraticCurveTo(p[0] + nx * len * 0.5, p[1] + ny * len * 0.5 + tOut * 0.5, tip[0], tip[1]);
      ctx.quadraticCurveTo(p[0] + nx * len * 0.4 + tg[0] * hwid * 2, p[1] + ny * len * 0.4 + tOut * 0.5, p[0] + tg[0] * hwid * 1.6, p[1] + tg[1] * hwid + tOut * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    afterLashes(side, I, O, L1, L2, open, lowK, smile);
  }

  // A plain line of lashes along the upper lid, without a wing (Dr Omar).
  function plainLashLine(side, I, U1, U2, O, open) {
    const t = 0.018 + 0.006 * open;
    ctx.save();
    ctx.fillStyle = pal.lash;
    ctx.shadowColor = rgba(pal.lash, 0.4);
    ctx.shadowBlur = 0.008 * k;
    ctx.beginPath();
    ctx.moveTo(I[0] - side * 0.004, I[1] - 0.002);
    ctx.bezierCurveTo(U1[0], U1[1], U2[0], U2[1], O[0], O[1]);
    ctx.quadraticCurveTo(O[0] + side * 0.012, O[1] - 0.004, O[0] - side * 0.004, O[1] - 0.012);
    ctx.bezierCurveTo(U2[0] + side * 0.01, U2[1] + t * 0.9 - 0.002, U1[0], U1[1] + t * 0.6, I[0] - side * 0.004, I[1] + 0.004);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // The lower lid and the cheek below the eye (the same for every character).
  function afterLashes(side, I, O, L1, L2, open, lowK, smile) {
    const blush = look.blush;
    // lower lid: its edge all the way to the inner corner, darker lashes at the outer end
    if (open > 0.3) {
      ctx.save();
      ctx.lineCap = "round";
      const a = bez(O, L1, L2, I, 0.0);
      const d = bez(O, L1, L2, I, 0.62);
      const lid = ctx.createLinearGradient(O[0], 0, I[0], 0);
      const rim = blush ? 1 : 0.5;
      lid.addColorStop(0, rgba("#6e3c2e", 0.85 * open));
      lid.addColorStop(0.6, rgba("#8c5140", 0.7 * open * rim));
      lid.addColorStop(1, rgba("#a66f5c", 0.4 * open * rim));
      ctx.strokeStyle = lid;
      ctx.lineWidth = 0.0085;
      ctx.beginPath();
      ctx.moveTo(O[0], O[1]);
      ctx.bezierCurveTo(L1[0], L1[1], L2[0], L2[1], I[0], I[1]);
      ctx.stroke();
      const lg2 = ctx.createLinearGradient(a[0], 0, d[0], 0);
      lg2.addColorStop(0, rgba("#3a2018", 0.85 * open));
      lg2.addColorStop(1, rgba("#6b3f30", 0.0));
      ctx.strokeStyle = lg2;
      ctx.lineWidth = 0.0095;
      ctx.beginPath();
      ctx.moveTo(O[0], O[1]);
      ctx.bezierCurveTo(L1[0], L1[1], L2[0], L2[1], I[0], I[1]);
      ctx.stroke();
      ctx.restore();
      // the soft fullness under the lid; a smile lifts it into a small crease
      const mid = bez(O, L1, L2, I, 0.5);
      blob(ctx, mid[0], mid[1] - 0.04, 0.17, 0.026, "#fff2e4", (0.16 + 0.14 * smile) * (blush ? 1 : 0.5));
      // the lifted cheek leaves a soft shade right under the lid, fullest toward the outer corner
      if (smile > 0.03) blob(ctx, mid[0] + side * 0.05, mid[1] - 0.022, 0.15, 0.016, "#a2604f", 0.3 * smile, side * 0.08);
    }
    // a smile rounds the cheeks: more colour and a light on them
    if (smile > 0.03) {
      if (blush) blob(ctx, side * 0.47, FACE.noseY + 0.07, 0.24, 0.15, pal.blush, 0.2 * smile, side * 0.25);
      if (look.beard) {
        // his raised cheek is a small crescent of light right under the eye, not a round patch
        blob(ctx, side * 0.4, FACE.eyeY - 0.155, 0.12, 0.022, "#fff4e6", 0.15 * smile, side * 0.12);
      } else blob(ctx, side * 0.44, FACE.noseY + 0.16, 0.13, 0.06, "#fff4e6", 0.3 * smile, side * 0.2);
    }
  }

  // ---- brows ----
  function drawBrow(side, st) {
    const { eyeY } = FACE;
    const raise = (side < 0 ? st.browL : st.browR) || 0;
    const inner = st.browInner || 0;
    const straight = look.brows === "straight";
    const by = eyeY + (straight ? 0.25 : 0.262) + raise * 0.055;
    // his brows: straighter, thicker and a little longer
    const P0 = straight ? [side * 0.15, by - 0.006 + inner * 0.055] : [side * 0.162, by - 0.016 + inner * 0.055];
    const C1 = straight ? [side * 0.3, by + 0.034 + inner * 0.024 + raise * 0.01] : [side * 0.3, by + 0.056 + inner * 0.024 + raise * 0.01];
    const C2 = straight ? [side * 0.51, by + 0.062 + raise * 0.016] : [side * 0.51, by + 0.112 + raise * 0.016];
    const P3 = straight ? [side * 0.665, by + 0.008 - inner * 0.014] : [side * 0.645, by + 0.02 - inner * 0.014];
    const N = 18;
    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = bez(P0, C1, C2, P3, t);
      const tg = bezTan(P0, C1, C2, P3, t);
      const nx = -tg[1] * side;
      const ny = tg[0] * side;
      const body = straight
        ? lerp(0.1, 0.074, t) * (1 - Math.pow(clamp((t - 0.6) / 0.4), 1.5) * 0.75)
        : lerp(0.078, 0.054, t) * (1 - Math.pow(clamp((t - 0.52) / 0.48), 1.5) * 0.9);
      const start = 0.55 + 0.45 * Math.sin(clamp(t / 0.16) * Math.PI * 0.5);
      const th = body * start;
      topPts.push([p[0] + nx * th * 0.5, p[1] + ny * th * 0.5]);
      botPts.push([p[0] - nx * th * 0.5, p[1] - ny * th * 0.5]);
    }
    ctx.save();
    ctx.fillStyle = rgba(mixHex(pal.brow, pal.hairLight, 0.1), 0.92);
    ctx.shadowColor = rgba(pal.brow, 0.55);
    ctx.shadowBlur = 0.016 * k;
    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i <= N; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
    for (let i = N; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // a few fine hairs at the inner end
    ctx.save();
    ctx.strokeStyle = rgba(pal.brow, 0.5);
    ctx.lineWidth = 0.006;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const t = 0.01 + i * 0.035;
      const p = bez(P0, C1, C2, P3, t);
      ctx.beginPath();
      ctx.moveTo(p[0] - side * 0.004, p[1] - 0.016);
      ctx.lineTo(p[0] + side * (0.008 + i * 0.004), p[1] + 0.03);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- mouth ----
  function drawMouth(m) {
    const oy = FACE.mouthY;
    const cv = lipCurves(m, 0, oy);
    const hw = m[IDX.hw];
    const ui = m[IDX.ui];
    const li = m[IDX.li];
    const lo = m[IDX.lo];
    const upk = m[IDX.upk];
    const cyv = m[IDX.cy];
    const full = m[IDX.full] || 1;
    const gap = ui - li;
    // soft shadow under the lower lip (in the beard, a deeper beard tone) and at the corners
    if (look.beard) blob(ctx, 0, oy + lo - 0.026, hw * 0.6, 0.03, mixHex(pal.hair, pal.hairMid || pal.hair, 0.5), 0.3);
    else blob(ctx, 0, oy + lo - 0.032, hw * 0.66, 0.036, "#9a5240", 0.4);
    for (const s of [-1, 1]) blob(ctx, s * (hw + 0.012), oy + cyv + 0.004, 0.022, 0.018, "#8e4a3c", 0.34);

    if (gap > 0.004) {
      ctx.save();
      ctx.beginPath();
      trace(ctx, cv.ui, true);
      traceRev(ctx, cv.li, false);
      ctx.closePath();
      ctx.clip();
      const g = ctx.createLinearGradient(0, oy + ui, 0, oy + li);
      g.addColorStop(0, "#3a0f17");
      g.addColorStop(1, pal.mouthIn);
      ctx.fillStyle = g;
      ctx.fillRect(-hw - 0.02, oy + li - 0.05, 2 * hw + 0.04, gap + 0.1);
      // tongue
      const tng = m[IDX.tng];
      if (tng > 0.03) {
        const ty = oy + li + 0.012 + m[IDX.tngY] * Math.max(gap - 0.05, 0) + 0.035 * tng;
        const tg = ctx.createRadialGradient(0, ty - 0.03, 0.01, 0, ty - 0.05, hw * 0.7);
        tg.addColorStop(0, mixHex(pal.tongue, "#ffffff", 0.18));
        tg.addColorStop(1, mixHex(pal.tongue, "#7a2030", 0.3));
        ctx.fillStyle = tg;
        ctx.globalAlpha = clamp(tng * 1.4);
        ctx.beginPath();
        ctx.ellipse(0, ty - 0.07, hw * 0.6, 0.075, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      // upper teeth
      const tT = m[IDX.tT];
      if (tT > 0.03) {
        const top = oy + ui + 0.03;
        const bottom = oy + ui - 0.052 * tT - 0.004;
        const tw = hw * 0.84;
        // (in his smile the edge of the teeth curves up toward the lifted corners)
        const up = look.beard ? Math.max(0, cyv - 0.03) * 0.9 : 0;
        const tg2 = ctx.createLinearGradient(0, top, 0, bottom);
        tg2.addColorStop(0, "#e2d6cf");
        tg2.addColorStop(0.45, pal.teeth);
        tg2.addColorStop(1, pal.teeth);
        ctx.fillStyle = tg2;
        ctx.beginPath();
        ctx.moveTo(-tw, top);
        ctx.lineTo(tw, top);
        ctx.lineTo(tw, bottom + 0.012 + up);
        ctx.quadraticCurveTo(tw * 0.5, bottom - 0.004 + up * 0.15, 0, bottom - 0.002);
        ctx.quadraticCurveTo(-tw * 0.5, bottom - 0.004 + up * 0.15, -tw, bottom + 0.012 + up);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(150,120,115,0.22)";
        ctx.lineWidth = 0.004;
        for (const x of [0, 0.062, -0.062, 0.118, -0.118, 0.166, -0.166]) {
          if (Math.abs(x) > tw) continue;
          ctx.beginPath();
          ctx.moveTo(x, bottom + 0.002);
          ctx.lineTo(x, bottom + 0.03);
          ctx.stroke();
        }
      }
      // lower teeth
      const tB = m[IDX.tB];
      if (tB > 0.03) {
        const bottom = oy + li - 0.03;
        const top = oy + li + 0.036 * tB;
        const tw = hw * 0.7;
        ctx.fillStyle = "#f3ebe4";
        ctx.beginPath();
        ctx.moveTo(-tw, bottom);
        ctx.lineTo(tw, bottom);
        ctx.lineTo(tw, top - 0.01);
        ctx.quadraticCurveTo(0, top + 0.006, -tw, top - 0.01);
        ctx.closePath();
        ctx.fill();
      }
      // shade cast by the upper lip
      const sg = ctx.createLinearGradient(0, oy + ui + 0.005, 0, oy + ui - 0.03);
      sg.addColorStop(0, "rgba(50,10,18,0.5)");
      sg.addColorStop(1, "rgba(50,10,18,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(-hw - 0.02, oy + ui - 0.04, 2 * hw + 0.04, 0.06);
      ctx.restore();
    }

    // upper lip
    ctx.save();
    ctx.shadowColor = rgba(pal.lip, 0.55);
    ctx.shadowBlur = 0.008 * k;
    const ug = ctx.createLinearGradient(0, oy + upk, 0, oy + ui - 0.01);
    ug.addColorStop(0, mixHex(pal.lip, pal.lipDark, 0.15));
    ug.addColorStop(0.55, mixHex(pal.lip, pal.lipDark, 0.4));
    ug.addColorStop(1, pal.lipDark);
    ctx.fillStyle = ug;
    ctx.beginPath();
    trace(ctx, cv.uo, true);
    traceRev(ctx, cv.ui, false);
    ctx.closePath();
    ctx.fill();
    // lower lip (his has a round bottom edge, so that it never runs down into a point)
    const lg = ctx.createLinearGradient(0, oy + li, 0, oy + lo);
    lg.addColorStop(0, mixHex(pal.lipDark, pal.lip, 0.4));
    lg.addColorStop(0.35, mixHex(pal.lip, pal.lipLight, 0.18));
    lg.addColorStop(1, pal.lip);
    ctx.fillStyle = lg;
    ctx.beginPath();
    trace(ctx, cv.li, true);
    if (look.beard) ctx.ellipse(0, oy + cyv, hw, Math.max(0.01, cyv - lo), 0, 0, Math.PI, true);
    else traceRev(ctx, cv.lo, false);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // highlights: lower lip sheen and the ridge of the cupid's bow
    const lh = Math.abs(lo - li);
    blob(ctx, -0.012, oy + li - lh * 0.4, hw * 0.4 * full, lh * 0.22, "#fff0ee", 0.34);
    blob(ctx, hw * 0.4, oy + li - lh * 0.46, hw * 0.12, lh * 0.1, "#fff0ee", 0.22);
    // (over a moustache these lights would read as pale dots on the hair)
    if (!look.beard) {
      blob(ctx, -m[IDX.pkx] * 0.9, oy + upk - 0.02, 0.03, 0.012, "#fff0ee", 0.2, 0.3);
      blob(ctx, 0, oy + m[IDX.udip] + 0.014, 0.05, 0.012, "#fff6ec", 0.34);
    }

    // the line where the lips meet (fades out as the mouth opens)
    const seam = clamp(1 - gap / 0.02);
    if (seam > 0.02) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = rgba("#7c2b3a", 0.85 * seam);
      ctx.lineWidth = 0.0085;
      if (look.beard) {
        // inside the lips only, so that it never runs out onto the beard at the corners
        ctx.beginPath();
        ctx.ellipse(0, oy + cyv * 0.5, hw * 0.92, 0.2, 0, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.beginPath();
      trace(ctx, cv.ui, true);
      ctx.stroke();
      ctx.restore();
    }
  }

  // A character's own lips (his), from the shared shapes: a little narrower and thinner; the
  // lower lip drops less, since his chin and beard already drop with the jaw, and keeps the
  // shape of a lip; a smile lifts the corners further and shows more of the upper teeth, so that
  // it reads inside the beard.
  const mine = new Float32Array(MOUTH_KEYS.length);
  function ownLips(m) {
    const L = look.lips;
    mine.set(m);
    const sm = m[IDX.sm];
    const gr = m[IDX.gr];
    // how far the face is beyond its resting smile: about 0.6 when warm, 1 in a full smile
    const beam = clamp((sm - 0.55) / 0.45);
    const open = clamp((m[IDX.ui] - m[IDX.li]) / 0.12);
    const round = clamp((0.22 - m[IDX.hw]) / 0.09);
    // the corners rise further than the rest of the lips: the line of the mouth curves up
    const cy0 = m[IDX.cy] + 0.04 * sm;
    mine[IDX.cy] = cy0 + 0.065 * beam;
    // open and rounded shapes are wider, to read as clearly as in the drawn form
    mine[IDX.hw] = m[IDX.hw] * L.w * (1 + 0.1 * clamp((sm - 0.45) / 0.55)) * (1 + 0.16 * open * (1 - round) + 0.24 * round);
    mine[IDX.pkx] = m[IDX.pkx] * L.w;
    mine[IDX.upk] = cy0 + (m[IDX.upk] - m[IDX.cy]) * L.upper - 0.012 * sm;
    mine[IDX.udip] = cy0 + (m[IDX.udip] - m[IDX.cy]) * L.upper - 0.01 * sm;
    const drop = L.drop || 1;
    mine[IDX.ui] = m[IDX.ui] + 0.012 * gr;
    const li = (m[IDX.li] < 0 ? m[IDX.li] * drop : m[IDX.li]) - 0.03 * gr;
    mine[IDX.tT] = Math.min(1.4, m[IDX.tT] * (1 + 0.5 * gr));
    mine[IDX.li] = li;
    const rest = MOUTH_SHAPES.rest[IDX.lo] * L.lower;
    mine[IDX.lo] = li + Math.max((m[IDX.lo] - m[IDX.li]) * L.lower, rest * 1.05);
    return mine;
  }

  const eyeSt = {};
  function signature(st, m) {
    let s = "";
    const q = (v, n) => Math.round((v || 0) * n);
    s += q(st.blinkL, 40) + "," + q(st.blinkR, 40) + "," + q(st.gazeX, 60) + "," + q(st.gazeY, 60) + ",";
    s += q(st.squint, 30) + "," + q(st.wide, 30) + "," + q(st.browL, 60) + "," + q(st.browR, 60) + "," + q(st.browInner, 60) + "," + q(st.smile, 24) + "|";
    for (let i = 0; i < m.length; i++) s += Math.round(m[i] * 600) + ",";
    return s;
  }

  // Redraws the face if anything visible changed; returns true when the canvas was repainted.
  function paint(st, mouth, force) {
    const sig = signature(st, mouth);
    if (!force && sig === lastSig) return false;
    lastSig = sig;
    if (pending) paintBase();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(base, 0, 0);
    // a smile (and the warm face) pushes his beard a little up the cheeks
    const push = smileStrip ? clamp((mouth[IDX.sm] - 0.55) / 0.45 + 0.5 * mouth[IDX.gr]) : 0;
    if (push > 0.01) {
      const [y0, h] = stripRows();
      ctx.globalAlpha = push;
      ctx.drawImage(smileStrip, 0, y0, canvas.width, h, 0, y0, canvas.width, h);
      ctx.globalAlpha = 1;
    }
    toFace(ctx);
    // his smile shows in the eyes as well: the cheeks lift the lower lids a little more
    const eyes = look.beard ? Object.assign(eyeSt, st, { smile: clamp((st.smile || 0) * 1.4 + 0.25 * mouth[IDX.gr]) }) : st;
    drawEye(-1, eyes);
    drawEye(1, eyes);
    drawBrow(-1, st);
    drawBrow(1, st);
    drawMouth(look.lips ? ownLips(mouth) : mouth);
    return true;
  }

  resize(size, later);
  return {
    canvas,
    paint,
    prepare,
    resize,
    get size() {
      return size;
    },
    palette: pal,
  };
}
