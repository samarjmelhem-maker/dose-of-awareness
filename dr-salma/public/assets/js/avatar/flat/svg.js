// Small helpers for building the drawn form of Dr Salma with DOM calls.
// Every element is made with createElementNS and every value is set as an
// attribute, so the drawing works under a strict content policy.

const NS = "http://www.w3.org/2000/svg";

// Makes one SVG element. attrs: plain object of attributes; kids: child nodes.
export function S(tag, attrs, ...kids) {
  const node = document.createElementNS(NS, tag);
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      node.setAttribute(k === "cls" ? "class" : k, String(v));
    }
  }
  for (const kid of kids) if (kid) node.appendChild(kid);
  return node;
}

// A group with a class name.
export const G = (cls, ...kids) => S("g", cls ? { cls } : null, ...kids);

// A filled path.
export const P = (d, fill, extra) => S("path", Object.assign({ d, fill }, extra || null));

// A stroked line (no fill).
export const L = (d, stroke, width, extra) =>
  S("path", Object.assign({ d, fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round" }, extra || null));

const hex2 = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");

function rgb(hex) {
  let h = String(hex || "#000").trim().replace("#", "");
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Mixes two colours: t = 0 gives a, t = 1 gives b.
export function mix(a, b, t) {
  const x = rgb(a);
  const y = rgb(b);
  return "#" + hex2(x[0] + (y[0] - x[0]) * t) + hex2(x[1] + (y[1] - x[1]) * t) + hex2(x[2] + (y[2] - x[2]) * t);
}

const r1 = (n) => String(Math.round(n * 100) / 100);

// Mirrors a path left to right around the middle of the 400-wide drawing.
// Only absolute M, L, C, Q, S, T and Z commands are understood.
export function mirror(d, width = 400) {
  let i = 0;
  return String(d).replace(/[MLCQSTZ]|-?\d*\.?\d+/g, (tok) => {
    if (/[A-Z]/.test(tok)) {
      i = 0;
      return tok;
    }
    const n = parseFloat(tok);
    const out = i % 2 === 0 ? r1(width - n) : r1(n);
    i++;
    return out;
  });
}

// Formats numbers into a path string: d`M${x} ${y}` keeps two decimals.
export function d(strings, ...vals) {
  let out = strings[0];
  for (let k = 0; k < vals.length; k++) out += r1(vals[k]) + strings[k + 1];
  return out;
}

// Gradient makers. stops: [[offset, colour, opacity?], ...]
export function linear(id, x1, y1, x2, y2, stops, user) {
  const g = S("linearGradient", { id, x1, y1, x2, y2, gradientUnits: user ? "userSpaceOnUse" : undefined });
  for (const s of stops) g.appendChild(S("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] }));
  return g;
}

export function radial(id, cx, cy, r, stops, user) {
  const g = S("radialGradient", { id, cx, cy, r, gradientUnits: user ? "userSpaceOnUse" : undefined });
  for (const s of stops) g.appendChild(S("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] }));
  return g;
}
