// Small maths helpers shared by the parts of the illustrated Dr Salma character.

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const ease = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
// Frame-rate independent approach to a target.
export const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
export const gauss = (dx, dy, sx, sy) => Math.exp(-((dx * dx) / (2 * sx * sx) + (dy * dy) / (2 * sy * sy)));

// "#rrggbb" -> [r, g, b] in 0..1 (display values, used as they are by the shaders).
export function hex(h) {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function mixHex(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], t) * 255));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
export function rgba(h, a) {
  const c = hex(h);
  return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
}

// Deterministic random numbers (so every render of the character is identical).
export function makeRng(seed = 1) {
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

// Smooth one-dimensional noise in -1..1.
export function noise1(t, seed = 0) {
  const i = Math.floor(t);
  const f = t - i;
  const h = (n) => {
    const x = Math.sin((n + seed * 57.13) * 127.1) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  };
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u);
}

// Point on a cubic Bezier curve given as four [x, y] pairs.
export function bez(p0, c1, c2, p3, t) {
  const m = 1 - t;
  const a = m * m * m;
  const b = 3 * m * m * t;
  const c = 3 * m * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0], a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]];
}
export function bezTan(p0, c1, c2, p3, t) {
  const m = 1 - t;
  const x = 3 * m * m * (c1[0] - p0[0]) + 6 * m * t * (c2[0] - c1[0]) + 3 * t * t * (p3[0] - c2[0]);
  const y = 3 * m * m * (c1[1] - p0[1]) + 6 * m * t * (c2[1] - c1[1]) + 3 * t * t * (p3[1] - c2[1]);
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}

// Catmull-Rom spline through a list of points (arrays of equal length), t in 0..1.
export function spline(points, t, out) {
  const n = points.length - 1;
  const f = clamp(t) * n;
  const i = Math.min(Math.floor(f), n - 1);
  const u = f - i;
  const p0 = points[Math.max(i - 1, 0)];
  const p1 = points[i];
  const p2 = points[i + 1];
  const p3 = points[Math.min(i + 2, n)];
  const u2 = u * u;
  const u3 = u2 * u;
  const res = out || new Array(p1.length);
  for (let k = 0; k < p1.length; k++) {
    res[k] =
      0.5 *
      (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);
  }
  return res;
}

// A monotone remapping table: given a density function over 0..1, returns f(t) so that
// samples taken at equal steps of t fall closer together where the density is high.
export function densityMap(density, steps = 512) {
  const cum = new Float32Array(steps + 1);
  for (let i = 0; i < steps; i++) cum[i + 1] = cum[i] + density((i + 0.5) / steps);
  const total = cum[steps];
  return (t) => {
    const target = clamp(t) * total;
    let lo = 0;
    let hi = steps;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= target) lo = mid;
      else hi = mid;
    }
    const span = cum[hi] - cum[lo] || 1;
    return (lo + (target - cum[lo]) / span) / steps;
  };
}

// Long set-up work is done in short turns, so that the page stays responsive while the
// character is put together in the background. A builder calls "await rest()" between rows or
// parts; the call only gives way to the page when the turn has used up its time.
export function makePacer(budgetMs = 8) {
  const clock = () => performance.now();
  let t0 = clock();
  const stats = { turns: 1, longest: 0, work: 0 };
  const giveWay = () =>
    new Promise((resolve) => {
      if (typeof scheduler !== "undefined" && scheduler && typeof scheduler.yield === "function") scheduler.yield().then(resolve, resolve);
      else setTimeout(resolve, 0);
    });
  const close = () => {
    const used = clock() - t0;
    stats.work += used;
    if (used > stats.longest) stats.longest = used;
  };
  async function rest(force) {
    if (!force && clock() - t0 < budgetMs) return;
    close();
    await giveWay();
    stats.turns++;
    t0 = clock();
  }
  // Waits for something that is not her own work (the graphics chip, a file): the time is not counted.
  rest.wait = async (promise) => {
    close();
    try {
      await promise;
    } finally {
      stats.turns++;
      t0 = clock();
    }
  };
  rest.stats = stats;
  rest.end = close;
  return rest;
}
