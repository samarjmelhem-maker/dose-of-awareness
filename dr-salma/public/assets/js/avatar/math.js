// Small numeric helpers shared by every part of the character.
// No drawing and no 3D library here, so the 2D fallback can use them too.

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sq = (v) => v * v;

// Smooth 0..1 ramp between two edges (the edges may be given in either order).
export function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// Bell curve with radius r (1 at the centre, about 0.37 at distance r).
export const gauss = (d, r) => Math.exp(-(d * d) / (r * r));

// Two-dimensional bell.
export const gauss2 = (dx, dy, rx, ry) => Math.exp(-(dx * dx) / (rx * rx) - (dy * dy) / (ry * ry));

// Frame-rate independent easing toward a target.
export const damp = (cur, target, rate, dt) => target + (cur - target) * Math.exp(-rate * dt);

export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// A smooth curve through a table of [x, value] pairs (x ascending).
// Cubic Hermite with finite-difference slopes, clamped outside the table.
export function keyed(keys) {
  const n = keys.length;
  const xs = keys.map((k) => k[0]);
  const vs = keys.map((k) => k[1]);
  const ms = new Array(n);
  for (let i = 0; i < n; i++) {
    if (i === 0) ms[i] = (vs[1] - vs[0]) / (xs[1] - xs[0]);
    else if (i === n - 1) ms[i] = (vs[n - 1] - vs[n - 2]) / (xs[n - 1] - xs[n - 2]);
    else {
      const d0 = (vs[i] - vs[i - 1]) / (xs[i] - xs[i - 1]);
      const d1 = (vs[i + 1] - vs[i]) / (xs[i + 1] - xs[i]);
      ms[i] = d0 * d1 <= 0 ? 0 : (d0 + d1) / 2;
    }
  }
  return (x) => {
    if (x <= xs[0]) return vs[0];
    if (x >= xs[n - 1]) return vs[n - 1];
    let i = 0;
    let j = n - 1;
    while (j - i > 1) {
      const m = (i + j) >> 1;
      if (xs[m] <= x) i = m;
      else j = m;
    }
    const h = xs[j] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * vs[i] +
      (t3 - 2 * t2 + t) * h * ms[i] +
      (-2 * t3 + 3 * t2) * vs[j] +
      (t3 - t2) * h * ms[j]
    );
  };
}

// Repeatable pseudo-random numbers (so the character looks the same on every device).
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Smooth wandering value in -1..1 (used for idle motion).
export function noise1(t, seed = 0) {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1(i + seed * 57.3), hash1(i + 1 + seed * 57.3), u) * 2 - 1;
}

// Catmull-Rom through a list of [x,y,z] points; t in 0..1 over the whole list.
export function splinePoint(pts, t, out) {
  const n = pts.length - 1;
  const f = clamp01(t) * n;
  let i = Math.floor(f);
  if (i >= n) i = n - 1;
  const u = f - i;
  const p0 = pts[i > 0 ? i - 1 : 0];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[i + 2 <= n ? i + 2 : n];
  const u2 = u * u;
  const u3 = u2 * u;
  for (let k = 0; k < 3; k++) {
    out[k] =
      0.5 *
      (2 * p1[k] +
        (-p0[k] + p2[k]) * u +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
        (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);
  }
  return out;
}
