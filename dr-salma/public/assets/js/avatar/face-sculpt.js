// The sculpt of Dr Salma's head, as pure mathematics.
// The head starts as a stack of smooth cross-sections (a loft) and is then shaped
// by sculpt functions: brow, eye sockets, eyelids that wrap the eyeball, nose,
// cheeks, lips, chin and jaw. The same functions, run with different settings,
// give the moving shapes (mouth shapes, blink, brows, smile).
// Units: the head is about 2 wide and 2.9 tall; y = 0 is the eye line, +z is forward,
// +x is the character's left (the viewer's right).

import { clamp, lerp, smoothstep, gauss, gauss2, keyed, sq } from "./math.js";

// Landmarks. The head builder snaps the eye and mouth corners to the mesh grid
// and writes the snapped values back here before any sculpting is done.
export const F = {
  eyeX: 0.405,
  eyeY: 0,
  eyeCy: -0.004,
  eyeZ: 0.47,
  eyeR: 0.3,
  lidT: 0.026,
  eyeHW: 0.232,
  eyeUp: 0.122,
  eyeLo: 0.08,
  eyeTilt: 0.036,
  irisR: 0.118,
  mouthY: -0.885,
  mouthHW: 0.295,
  jawY: -0.3,
  jawZ: -0.05,
  jawMax: 0.2,
  lipUp: 0.09,
  lipLo: 0.118,
};

// Names of the moving shapes, in the order used for the mesh morph targets.
export const MORPHS = [
  "jaw",
  "wide",
  "round",
  "upperUp",
  "lowerDown",
  "press",
  "lowerIn",
  "smile",
  "frown",
  "browUp",
  "browDown",
  "browSad",
  "blinkL",
  "blinkR",
  "eyeWide",
  "squint",
];

export function zeroParams() {
  const p = {};
  for (const m of MORPHS) p[m] = 0;
  return p;
}

// ---------------------------------------------------------------- base loft
// Each row: height y, half-width, front z, back z, z of the widest point, roundness.
const ROWS = [
  [1.5, 0.02, -0.1, -0.16, -0.13, 2.0],
  [1.47, 0.26, 0.14, -0.43, -0.14, 2.0],
  [1.4, 0.45, 0.35, -0.65, -0.14, 2.0],
  [1.27, 0.66, 0.56, -0.88, -0.14, 2.05],
  [1.07, 0.84, 0.77, -1.07, -0.13, 2.1],
  [0.82, 0.945, 0.905, -1.2, -0.12, 2.2],
  [0.56, 0.99, 0.96, -1.26, -0.11, 2.3],
  [0.3, 0.995, 0.955, -1.27, -0.1, 2.4],
  [0.0, 0.965, 0.93, -1.24, -0.08, 2.5],
  [-0.3, 0.93, 0.935, -1.15, -0.03, 2.55],
  [-0.55, 0.87, 0.95, -1.0, 0.02, 2.5],
  [-0.8, 0.77, 0.96, -0.74, 0.08, 2.4],
  [-0.98, 0.655, 0.955, -0.42, 0.17, 2.3],
  [-1.13, 0.52, 0.94, -0.06, 0.3, 2.25],
  [-1.24, 0.395, 0.925, 0.26, 0.47, 2.2],
  [-1.32, 0.275, 0.885, 0.47, 0.6, 2.15],
  [-1.365, 0.15, 0.82, 0.58, 0.67, 2.1],
  [-1.385, 0.02, 0.73, 0.66, 0.69, 2.0],
].reverse();

const kW = keyed(ROWS.map((r) => [r[0], r[1]]));
const kZf = keyed(ROWS.map((r) => [r[0], r[2]]));
const kZb = keyed(ROWS.map((r) => [r[0], r[3]]));
const kZw = keyed(ROWS.map((r) => [r[0], r[4]]));
const kN = keyed(ROWS.map((r) => [r[0], r[5]]));

export const HEAD_TOP = 1.5;
export const HEAD_BOTTOM = -1.385;

// Point of the smooth base shape for an angle around the head (0 = straight ahead).
export function basePoint(theta, y, out) {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const n = c >= 0 ? kN(y) : 2;
  const den = Math.pow(Math.pow(Math.abs(s), n) + Math.pow(Math.abs(c), n), 1 / n);
  const zw = kZw(y);
  out[0] = (kW(y) * s) / den;
  out[1] = y;
  out[2] = zw + ((c >= 0 ? kZf(y) - zw : zw - kZb(y)) * c) / den;
  return out;
}

// Front surface of the base shape under a face coordinate (x0, y0).
export function baseFrontZ(x0, y0) {
  const w = kW(y0);
  const n = kN(y0);
  const r = Math.min(0.9999, Math.abs(x0) / w);
  const zw = kZw(y0);
  return zw + (kZf(y0) - zw) * Math.pow(1 - Math.pow(r, n), 1 / n);
}

export const baseHalfWidth = (y) => kW(y);

// ---------------------------------------------------------------- lips outline
export function lipUpperH(s) {
  const as = Math.abs(s);
  if (as >= 1) return 0;
  const shape = Math.pow(1 - Math.pow(as, 2.3), 0.72);
  return F.lipUp * shape * (1 - 0.2 * gauss(s, 0.1) + 0.07 * gauss(as - 0.25, 0.16));
}

export function lipLowerH(s) {
  const as = Math.abs(s);
  if (as >= 1) return 0;
  return F.lipLo * Math.pow(1 - Math.pow(as, 2.1), 0.68);
}

// Height of the resting lip line above the straight mouth row (corners lift a little).
export const lipLineLift = (s) => 0.014 * Math.min(1, s * s);

// ---------------------------------------------------------------- eyelid outline
// q runs from -1 (inner corner) to +1 (outer corner). Heights are measured from the
// corner line (before the almond tilt is added).
export function lidUpper(q) {
  const qc = clamp(q, -1, 1);
  const k = 1 - qc * qc;
  const qs = qc + 0.2 * k;
  return F.eyeUp * Math.pow(Math.max(0, 1 - qs * qs), 0.6);
}

export function lidLower(q) {
  const qc = clamp(q, -1, 1);
  const k = 1 - qc * qc;
  const ql = qc - 0.24 * k;
  return F.eyeLo * Math.pow(Math.max(0, 1 - ql * ql), 0.8);
}

export const lidClosed = (q) => {
  const qc = clamp(q, -1, 1);
  return -0.032 * (1 - qc * qc);
};

export const lidTilt = (q) => F.eyeTilt * clamp(q, -1.4, 1.4);

// ---------------------------------------------------------------- static relief
function relief(ax, y) {
  let r = 0;
  // brow ridge and the soft hollow of the eye socket
  r += 0.028 * gauss2(ax - 0.4, y - 0.36, 0.36, 0.12);
  r -= 0.06 * gauss2(ax - 0.4, y - 0.04, 0.27, 0.2);
  // inner corner of the eye beside the bridge
  r -= 0.03 * gauss2(ax - 0.15, y + 0.02, 0.07, 0.12);
  // nose: narrow bridge that grows toward a soft tip, small wings
  const ridgeH = 0.195 * smoothstep(0.2, -0.43, y) * (1 - smoothstep(-0.46, -0.6, y));
  const ridgeW = lerp(0.075, 0.118, smoothstep(0.12, -0.46, y));
  r += ridgeH * Math.exp(-(ax * ax) / (ridgeW * ridgeW));
  r += 0.085 * gauss2(ax, y + 0.475, 0.115, 0.1);
  r += 0.07 * gauss2(ax - 0.118, y + 0.535, 0.066, 0.068);
  r -= 0.028 * gauss2(ax - 0.066, y + 0.602, 0.038, 0.028);
  // cheeks and the fullness around the mouth
  r += 0.034 * gauss2(ax - 0.5, y + 0.38, 0.3, 0.3);
  r += 0.03 * gauss2(ax, y + 0.86, 0.4, 0.3);
  // philtrum
  r -= 0.011 * gauss(ax, 0.034) * smoothstep(-0.83, -0.76, y) * (1 - smoothstep(-0.66, -0.6, y));
  // fold under the lower lip, then the chin
  r -= 0.034 * gauss2(ax, y + 1.075, 0.24, 0.062);
  r += 0.042 * gauss2(ax, y + 1.235, 0.2, 0.115);
  // tiny dimple at the mouth corners
  r -= 0.012 * gauss2(ax - (F.mouthHW + 0.03), y - F.mouthY, 0.05, 0.06);
  return r;
}

// ---------------------------------------------------------------- the sculpt
// x0,y0,z0: a point of the base shape. mSide / eSide say on which side of the mouth
// or eye opening a point of the opening itself lies (+1 upper, -1 lower).
export function sculpt(x0, y0, z0, mSide, eSide, P, out) {
  let x = x0;
  let y = y0;
  let z = z0;
  const ax = Math.abs(x0);
  const sg = x0 < 0 ? -1 : 1;
  const front = smoothstep(0.0, 0.3, z0);

  if (front > 0) {
    z += front * relief(ax, y0);

    // ------------------------------------------------ mouth
    const t = y0 - F.mouthY;
    if (t > -0.8 && t < 0.8 && ax < 1.2) {
      const s = x0 / F.mouthHW;
      const as = Math.abs(s);
      const asc = Math.min(as, 1);
      const upper = t > 0 || (t === 0 && mSide >= 0);
      const span = as < 1 ? 1 - as * as : 0;
      const c = Math.pow(span, 0.6);
      const beyond = as > 1 ? Math.exp(-sq((as - 1) / 0.55)) : 1;

      if (as < 1) {
        const thin = 1 - 0.3 * P.press - 0.22 * P.wide - 0.1 * P.smile + 0.1 * P.round;
        let bulge = 0;
        if (upper) {
          const h = lipUpperH(s);
          const a = h > 1e-5 ? t / h : 9;
          if (a < 1) bulge = 0.05 * Math.pow(span, 0.5) * Math.sin(Math.PI * Math.pow(a, 0.7));
          if (a < 1.5) bulge += 0.012 * gauss(s, 0.3) * gauss(a - 0.3, 0.35);
        } else {
          const h = lipLowerH(s);
          const a = h > 1e-5 ? -t / h : 9;
          if (a < 1) bulge = 0.062 * Math.pow(span, 0.5) * Math.sin(Math.PI * Math.pow(a, 0.8));
        }
        bulge *= thin;
        bulge -= 0.022 * Math.exp(-(t * t) / (0.013 * 0.013)) * Math.pow(span, 0.35);
        z += front * bulge;
      }

      const k22 = Math.exp(-(t * t) / (0.22 * 0.22));
      const k17 = Math.exp(-(t * t) / (0.17 * 0.17));
      // resting line: the corners sit a touch higher than the centre
      y += lipLineLift(asc) * beyond * Math.exp(-(t * t) / (0.14 * 0.14)) * front;
      // spread (EE, smile) and narrowing (frown)
      const stretch = 0.055 * P.wide + 0.062 * P.smile;
      x += sg * stretch * Math.pow(asc, 1.3) * beyond * k22 * front;
      z -= (0.03 * P.wide + 0.036 * P.smile) * asc * asc * beyond * k22 * front;
      y += (0.058 * P.smile - 0.045 * P.frown) * asc * asc * beyond * k22 * front;
      // rounding (OO, UW): corners come in, lips push forward
      if (P.round) {
        x -= x0 * P.round * 0.3 * Math.exp(-sq(as / 1.7)) * Math.exp(-(t * t) / (0.26 * 0.26)) * front;
        z += P.round * 0.075 * Math.exp(-sq(as / 1.15)) * Math.exp(-(t * t) / (0.19 * 0.19)) * front;
      }
      if (upper) {
        y += (0.045 * P.upperUp + 0.02 * P.round + 0.016 * P.lowerIn - 0.005 * P.press) * c * k17 * front;
        z += 0.008 * P.upperUp * c * k17 * front;
      } else {
        y -= (0.05 * P.lowerDown + 0.028 * P.round - 0.034 * P.lowerIn - 0.012 * P.press) * c * k17 * front;
        z -= 0.05 * P.lowerIn * c * Math.exp(-(t * t) / (0.11 * 0.11)) * front;
      }
      z -= 0.012 * P.press * c * Math.exp(-(t * t) / (0.1 * 0.1)) * front;
    }

    // smile lifts the cheeks
    if (P.smile) {
      const ck = gauss2(ax - 0.52, y0 + 0.42, 0.24, 0.2) * P.smile * front;
      z += 0.03 * ck;
      y += 0.022 * ck;
    }

    // ------------------------------------------------ eyes
    const d = y0 - F.eyeY;
    const q = (ax - F.eyeX) / F.eyeHW;
    if (q > -2.4 && q < 2.6 && d > -0.6 && d < 0.6) {
      const aq = Math.abs(q);
      const qc = clamp(q, -1, 1);
      const k = 1 - qc * qc;
      const blink = sg > 0 ? P.blinkL : P.blinkR;
      const upperSide = d > 0 || (d === 0 && eSide >= 0);
      const lo = lidLower(q);
      const closed = lidClosed(q);
      let yL = lerp(-lo, closed, blink) + 0.045 * P.squint * k * (1 - blink);
      let yU = lerp(lidUpper(q) * (1 + 0.3 * P.eyeWide), closed, blink) - 0.016 * P.squint * k * (1 - blink);
      if (yU < yL) yU = yL;
      const outside = aq > 1 ? Math.exp(-sq((aq - 1) / 0.45)) : 1;
      if (upperSide) y += yU * (1 - smoothstep(0, 0.36, d)) * front;
      else y += yL * (1 - smoothstep(0, 0.24, -d)) * front;
      y += lidTilt(q) * outside * Math.exp(-(d * d) / (0.24 * 0.24)) * front;

      // the lids lie on the eyeball
      const mq = 1 - smoothstep(0.94, 1.5, aq);
      const md = upperSide ? 1 - smoothstep(0.1, 0.34, d) : 1 - smoothstep(0.05, 0.24, -d);
      const dx = ax - F.eyeX;
      const dy = y - (F.eyeY + F.eyeCy);
      const ro = F.eyeR + F.lidT;
      const rr = ro * ro - dx * dx - dy * dy;
      if (rr > 0) {
        z = lerp(z, F.eyeZ + Math.sqrt(rr), mq * md * front);
        const ri = sq(F.eyeR + 0.005) - dx * dx - dy * dy;
        if (ri > 0) z = Math.max(z, F.eyeZ + Math.sqrt(ri));
      }
      // crease of the upper lid
      if (upperSide) z -= 0.011 * (1 - blink) * gauss(d - 0.105, 0.028) * mq * front;
    }

    // ------------------------------------------------ brows
    if (y0 > -0.1 && y0 < 0.95) {
      if (P.browUp) {
        const m = gauss2(ax - 0.46, y0 - 0.37, 0.4, 0.2) * P.browUp * front;
        y += 0.07 * m;
      }
      if (P.browDown) {
        const m = gauss2(ax - 0.27, y0 - 0.34, 0.24, 0.17) * P.browDown * front;
        y -= 0.05 * m;
        x -= sg * 0.022 * m;
      }
      if (P.browSad) {
        const m = P.browSad * front;
        y += 0.065 * m * gauss2(ax - 0.2, y0 - 0.35, 0.17, 0.17);
        y -= 0.018 * m * gauss2(ax - 0.72, y0 - 0.36, 0.2, 0.15);
      }
    }
  }

  // ------------------------------------------------ jaw
  if (P.jaw) {
    const w = jawWeight(x0, y0, z0, mSide);
    if (w > 0) {
      const a = P.jaw * F.jawMax * w;
      const ry = y - F.jawY;
      const rz = z - F.jawZ;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      y = F.jawY + ry * ca - rz * sa;
      z = F.jawZ + ry * sa + rz * ca;
    }
  }

  out[0] = x;
  out[1] = y;
  out[2] = z;
  return out;
}

// How much a point follows the jaw (0 skull, 1 chin). The upper and lower lips part
// along the mouth opening; outside the corners the value is continuous.
export function jawWeight(x0, y0, z0, mSide) {
  const back = smoothstep(-0.35, 0.15, z0);
  if (back <= 0) return 0;
  const t = y0 - F.mouthY;
  const r = smoothstep(0.28, -0.3, t);
  const as = Math.abs(x0 / F.mouthHW);
  if (as >= 1) return r * back;
  const c = Math.pow(1 - as * as, 0.6);
  const upper = t > 0 || (t === 0 && mSide >= 0);
  return (upper ? r * (1 - c) : r + (1 - r) * c) * back;
}

// Front skin point (with every sculpt and pose applied) under a face coordinate.
export function surfFront(x0, y0, mSide, eSide, P, out) {
  return sculpt(x0, y0, baseFrontZ(x0, y0), mSide, eSide, P, out);
}

const _a = [0, 0, 0];
const _b = [0, 0, 0];
const _c = [0, 0, 0];

// Skin point and outward normal (by small differences) under a face coordinate.
export function surfFrontN(x0, y0, P, pos, nrm) {
  const e = 0.006;
  surfFront(x0, y0, 0, 0, P, pos);
  surfFront(x0 + e, y0, 0, 0, P, _a);
  surfFront(x0 - e, y0, 0, 0, P, _b);
  const tx = [_a[0] - _b[0], _a[1] - _b[1], _a[2] - _b[2]];
  surfFront(x0, y0 + e, 0, 0, P, _a);
  surfFront(x0, y0 - e, 0, 0, P, _c);
  const ty = [_a[0] - _c[0], _a[1] - _c[1], _a[2] - _c[2]];
  let nx = tx[1] * ty[2] - tx[2] * ty[1];
  let ny = tx[2] * ty[0] - tx[0] * ty[2];
  let nz = tx[0] * ty[1] - tx[1] * ty[0];
  const l = Math.hypot(nx, ny, nz) || 1;
  nrm[0] = nx / l;
  nrm[1] = ny / l;
  nrm[2] = nz / l;
  return pos;
}

// Inner surface of a lip: rows that curl from the lip edge back into the mouth.
// level 1..3, upper true/false, s = position across the mouth (-1..1).
export function lipInner(edge, level, upper, s, out) {
  const span = Math.max(0, 1 - s * s);
  const k = Math.pow(span, 0.45);
  const dz = [0, -0.03, -0.075, -0.15][level] * k;
  const dy = [0, 0.006, 0.026, 0.06][level] * k * (upper ? 1 : -1);
  out[0] = edge[0] * (1 - 0.04 * level);
  out[1] = edge[1] + dy;
  out[2] = edge[2] + dz;
  return out;
}

// Rim of an eyelid: rows that turn from the lid edge in toward the eyeball.
export function lidRim(edge, level, sideSign, upper, out) {
  const cx = sideSign * F.eyeX;
  const cy = F.eyeY + F.eyeCy;
  const cz = F.eyeZ;
  let dx = edge[0] - cx;
  let dy = edge[1] - cy;
  let dz = edge[2] - cz;
  const l = Math.hypot(dx, dy, dz) || 1;
  dx /= l;
  dy /= l;
  dz /= l;
  const r = level === 1 ? Math.min(l, F.eyeR + 0.012) : F.eyeR - 0.03;
  const slide = (level === 1 ? 0.007 : 0.012) * (upper ? -1 : 1);
  out[0] = cx + dx * r;
  out[1] = cy + dy * r + slide;
  out[2] = cz + dz * r;
  return out;
}
