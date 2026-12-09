// Wavy locks for Dr Salma's long hair. A lock is a ribbon that follows a
// gently waving centre line from top to bottom and narrows to a point at its
// end; several ribbons of slightly different tones are layered to give soft
// waves. The same centre line gives the highlight strands.

const TAU = Math.PI * 2;

// Centre of the ribbon at t (0 top .. 1 end). The wave grows toward the end.
function centre(o, t) {
  const amp = (o.amp0 === undefined ? o.amp * 0.25 : o.amp0) + (o.amp - (o.amp0 === undefined ? o.amp * 0.25 : o.amp0)) * t;
  return {
    x: o.x0 + (o.x1 - o.x0) * t + amp * Math.sin(TAU * o.waves * t + (o.phase || 0)),
    y: o.y0 + (o.y1 - o.y0) * t,
  };
}

// Half width at t: from w0 to w1, closing to a point over the last "taper" part.
function half(o, t) {
  const w = o.w0 + (o.w1 - o.w0) * t;
  const taper = o.taper === undefined ? 0.3 : o.taper;
  if (taper <= 0 || t < 1 - taper) return w;
  const k = (1 - t) / taper;
  return w * Math.pow(Math.max(0, k), 0.48);
}

const f = (n) => String(Math.round(n * 10) / 10);

// A smooth curve through the points (Catmull-Rom turned into cubic curves).
function through(pts, start) {
  let d = (start ? "M" : "L") + f(pts[0].x) + " " + f(pts[0].y);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    d += "C" + f(p1.x + (p2.x - p0.x) / 6) + " " + f(p1.y + (p2.y - p0.y) / 6) + " " + f(p2.x - (p3.x - p1.x) / 6) + " " + f(p2.y - (p3.y - p1.y) / 6) + " " + f(p2.x) + " " + f(p2.y);
  }
  return d;
}

// The outline of a lock.
// o: { x0, y0, x1, y1, amp, amp0?, waves, phase, w0, w1, taper, steps? }
export function ribbon(o) {
  const n = o.steps || 44;
  const left = [];
  const right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const c = centre(o, t);
    const h = half(o, t);
    left.push({ x: c.x - h, y: c.y });
    right.push({ x: c.x + h, y: c.y });
  }
  right.reverse();
  return through(left, true) + through(right, false) + "Z";
}

// A strand along a lock: side -1..1 across its width, from t = a to t = b.
export function strand(o, side, a = 0.05, b = 0.9) {
  const n = 16;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = a + ((b - a) * i) / n;
    const c = centre(o, t);
    pts.push({ x: c.x + half(o, t) * side, y: c.y });
  }
  return through(pts, true);
}
