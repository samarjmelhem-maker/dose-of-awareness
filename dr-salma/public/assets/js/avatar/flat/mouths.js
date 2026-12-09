// The drawn mouth shapes of the character and the rule that picks one of them from
// the lip-sync weights. Every shape is generated from a few measurements
// (width, how far the lips part, how much the corners lift), so that all of
// them share the same lips.

import { RECIPES, MOUTH_PARTS, VISEMES } from "../lipsync.js";
import { S, G, P, L, d, mix } from "./svg.js";

const CX = 200;
const CY = 229;

// hw: half width. lift: how far the corners rise (a smile). ut, lt: thickness of
// the upper and lower lip. top, bot: how far each lip moves away from the lip
// line. teeth, teethLow: visible height of the upper and lower teeth.
// tongue: 0 none, 1 resting low, 2 raised behind the upper teeth. thin: a thin upper lip that
// follows the line of the mouth.
// round: drawn as a rounded opening.
const DRAWN = {
  rest: { hw: 18.6, lift: 3.7, ut: 5.4, lt: 8.2, dip: 1.5 },
  smile: { hw: 21.5, lift: 5.2, ut: 5, lt: 7.8, dip: 1.4 },
  grin: { hw: 21.5, lift: 4.8, ut: 4.6, lt: 7.2, top: 0.4, bot: 6.6, teeth: 6.2 },
  flat: { hw: 16.5, lift: -0.4, ut: 5.2, lt: 7.8, dip: 0.2 },
  mbp: { hw: 16.5, lift: 0.6, ut: 3.6, lt: 5.6, dip: 0.3 },
  fv: { hw: 16, lift: 0.8, ut: 5.4, lt: 4.8, top: 2.6, bot: 1.6, teeth: 4.6 },
  ah: { hw: 16.5, lift: 0.8, ut: 5.4, lt: 8, top: 2, bot: 6.6, teeth: 3.4, tongue: 1 },
  aa: { hw: 16, lift: -0.4, ut: 5.4, lt: 7.8, top: 3.4, bot: 13, teeth: 4.2, tongue: 1 },
  e: { hw: 18.5, lift: 1.8, ut: 5.2, lt: 7.8, top: 2.2, bot: 6.4, teeth: 3.8, tongue: 1 },
  ee: { hw: 21, lift: 3, ut: 4.8, lt: 7.2, top: 2, bot: 4.4, teeth: 3.3, teethLow: 2.3 },
  oo: { hw: 9.4, ut: 5.6, lt: 7.8, top: 3.6, bot: 7.6, round: true, tongue: 1 },
  uw: { hw: 7.2, ut: 5.8, lt: 7.8, top: 2, bot: 3.2, round: true },
  l: { hw: 16.5, lift: 1.2, ut: 5.4, lt: 8, top: 2.4, bot: 7.4, teeth: 3.4, tongue: 2 },
  s: { hw: 19, lift: 2.2, ut: 5, lt: 7.4, top: 2, bot: 3.6, teeth: 3.1, teethLow: 2.7 },
  // drawn only for a character whose lips have their own "warm" shape (otherwise "rest" serves)
  warm: { hw: 18.6, lift: 3.7, ut: 5.4, lt: 8.2, dip: 1.5, own: true },
};

// Names of the shapes every character has (the style sheet shows the one named in data-m).
export const MOUTH_SHAPES = Object.keys(DRAWN).filter((n) => !DRAWN[n].own);

function drawMouth(name, m0, look, uid, lips) {
  // lips: optional proportions of a character's lips (width, thickness of each lip, sheen)
  // (and, for some shapes, the character's own measurements in place of the shared ones)
  const own = lips && lips.shapes && lips.shapes[name] ? Object.assign({}, m0, lips.shapes[name]) : m0;
  const m = lips ? Object.assign({}, own, { hw: own.hw * lips.hw, ut: own.ut * lips.ut, lt: own.lt * lips.lt }) : m0;
  const sheen = lips ? lips.sheen : 1;
  const g = G("s-m s-m-" + name);
  const hw = m.hw;
  const lift = m.lift || 0;
  const top = m.top || 0;
  const bot = m.bot || 0;
  const open = top + bot > 0.6;
  const upperFill = mix(look.lip, look.lipDark, lips && lips.upper != null ? lips.upper : 0.34);
  const lowerFill = look.lip;
  const yc = CY - lift; // height of the corners
  const xl = CX - hw;
  const xr = CX + hw;

  if (m.round) {
    const ry = (top + bot) / 2;
    const cy = CY + (bot - top) / 2;
    const orx = hw + 3.4;
    const ory = ry + (m.ut + m.lt) / 2;
    const ocy = cy + (m.lt - m.ut) / 2;
    g.appendChild(S("ellipse", { cx: CX, cy: ocy, rx: orx, ry: ory, fill: lowerFill }));
    // the upper lip is a little darker, with a soft cupid's bow
    g.appendChild(
      P(
        d`M${CX - orx} ${ocy}C${CX - orx} ${ocy - ory * 0.62} ${CX - orx * 0.6} ${ocy - ory} ${CX - orx * 0.24} ${ocy - ory}C${CX - orx * 0.1} ${ocy - ory} ${CX - orx * 0.06} ${ocy - ory + 1.1} ${CX} ${ocy - ory + 1.1}C${CX + orx * 0.06} ${ocy - ory + 1.1} ${CX + orx * 0.1} ${ocy - ory} ${CX + orx * 0.24} ${ocy - ory}C${CX + orx * 0.6} ${ocy - ory} ${CX + orx} ${ocy - ory * 0.62} ${CX + orx} ${ocy}C${CX + hw * 0.7} ${cy - ry * 0.2} ${CX - hw * 0.7} ${cy - ry * 0.2} ${CX - orx} ${ocy}Z`,
        upperFill
      )
    );
    const clip = uid + "m" + name;
    g.appendChild(S("clipPath", { id: clip }, S("ellipse", { cx: CX, cy, rx: hw, ry })));
    g.appendChild(S("ellipse", { cx: CX, cy, rx: hw, ry, fill: look.mouthInside }));
    if (m.tongue) g.appendChild(S("g", { "clip-path": `url(#${clip})` }, S("ellipse", { cx: CX, cy: cy + ry * 0.85, rx: hw * 0.8, ry: ry * 0.55, fill: look.tongue })));
    g.appendChild(S("ellipse", { cx: CX, cy: cy + ry + m.lt * 0.42, rx: orx * 0.42, ry: m.lt * 0.2, fill: look.lipLight, opacity: 0.6 * sheen }));
    return g;
  }

  // The lip line: upper edge of the opening and lower edge of the opening.
  const dip = m.dip || 0;
  const yu = open ? CY - top : CY + dip;
  const yl = open ? CY + bot : CY + dip;
  const cu = (yu - 0.25 * yc) / 0.75;
  const cl = (yl - 0.25 * yc) / 0.75;
  const k = 0.5;

  // upper lip with a cupid's bow
  // (thin: the upper lip is a thin band along the line of the mouth, as in a closed smile)
  const yPeak = m.thin ? yu - m.ut : Math.min(yu, yc) - m.ut;
  const yDip = yPeak + m.ut * 0.26;
  const upper = d`M${xl} ${yc}C${CX - hw * 0.66} ${yc - m.ut * 0.5 - top * 0.4} ${CX - hw * 0.4} ${yPeak} ${CX - hw * 0.2} ${yPeak}C${CX - hw * 0.1} ${yPeak} ${CX - hw * 0.06} ${yDip} ${CX} ${yDip}C${CX + hw * 0.06} ${yDip} ${CX + hw * 0.1} ${yPeak} ${CX + hw * 0.2} ${yPeak}C${CX + hw * 0.4} ${yPeak} ${CX + hw * 0.66} ${yc - m.ut * 0.5 - top * 0.4} ${xr} ${yc}C${CX + hw * k} ${cu} ${CX - hw * k} ${cu} ${xl} ${yc}Z`;
  // lower lip
  const ylo = yl + m.lt;
  const co = (ylo - 0.25 * yc) / 0.75;
  const lower = d`M${xl} ${yc}C${CX - hw * k} ${cl} ${CX + hw * k} ${cl} ${xr} ${yc}C${CX + hw * 0.62} ${co} ${CX - hw * 0.62} ${co} ${xl} ${yc}Z`;

  if (open) {
    const inside = d`M${xl} ${yc}C${CX - hw * k} ${cu} ${CX + hw * k} ${cu} ${xr} ${yc}C${CX + hw * k} ${cl} ${CX - hw * k} ${cl} ${xl} ${yc}Z`;
    const clip = uid + "m" + name;
    g.appendChild(S("clipPath", { id: clip }, S("path", { d: inside })));
    g.appendChild(P(inside, look.mouthInside));
    const inner = S("g", { "clip-path": `url(#${clip})` });
    if (m.tongue === 1) inner.appendChild(S("ellipse", { cx: CX, cy: yl + 0.6, rx: hw * 0.56, ry: (yl - yu) * 0.42, fill: look.tongue }));
    if (m.teeth) {
      const t = m.teeth;
      inner.appendChild(P(d`M${xl - 2} ${yc - 12}L${xr + 2} ${yc - 12}L${xr + 2} ${yc + t * 0.7}C${CX + hw * k} ${cu + t} ${CX - hw * k} ${cu + t} ${xl - 2} ${yc + t * 0.7}Z`, look.teeth));
    }
    if (m.teethLow) {
      const t = m.teethLow;
      inner.appendChild(P(d`M${xl - 2} ${yc + 14}L${xr + 2} ${yc + 14}L${xr + 2} ${yc - t * 0.5}C${CX + hw * k} ${cl - t} ${CX - hw * k} ${cl - t} ${xl - 2} ${yc - t * 0.5}Z`, mix(look.teeth, look.coatShade, 0.45)));
    }
    if (m.tongue === 2) inner.appendChild(S("ellipse", { cx: CX, cy: yu + (m.teeth || 3) + 2.6, rx: hw * 0.46, ry: 3.6, fill: look.tongue }));
    g.appendChild(inner);
  }
  g.appendChild(P(upper, upperFill));
  g.appendChild(P(lower, lowerFill));
  // soft light on the lower lip
  g.appendChild(S("ellipse", { cx: CX + 1, cy: yl + m.lt * 0.46, rx: hw * 0.4, ry: m.lt * 0.2, fill: look.lipLight, opacity: 0.62 * sheen }));
  if (!open) {
    // (with a character's creases the seam is a little darker, so that the curve reads)
    const seam = lips && lips.crease ? mix(look.lipDark, look.hair, 0.3) : look.lipDark;
    g.appendChild(L(d`M${xl} ${yc}C${CX - hw * k} ${cu} ${CX + hw * k} ${cu} ${xr} ${yc}`, seam, lips && lips.crease ? 1.6 : 1.5));
  }
  // the corners of the mouth
  const cs = mix(look.lipDark, look.skinShade, 0.35);
  g.appendChild(L(d`M${xl - 1} ${yc - 0.8}Q${xl - 0.2} ${yc} ${xl + 0.8} ${yc + 0.2}`, cs, 1.3, { opacity: 0.7 }));
  g.appendChild(L(d`M${xr + 1} ${yc - 0.8}Q${xr + 0.2} ${yc} ${xr - 0.8} ${yc + 0.2}`, cs, 1.3, { opacity: 0.7 }));
  // a character's own smile creases just beyond the corners (in the beard, a little darker)
  if (lips && lips.crease && (name === "rest" || name === "warm")) {
    // a closed smile: a short crease that turns up at each corner
    const cr = mix(look.lipDark, look.hair, 0.45);
    g.appendChild(L(d`M${xl + 0.8} ${yc + 0.4}Q${xl - 1.8} ${yc - 0.2} ${xl - 2.8} ${yc - 3.2}`, cr, 1.2, { opacity: 0.6 }));
    g.appendChild(L(d`M${xr - 0.8} ${yc + 0.4}Q${xr + 1.8} ${yc - 0.2} ${xr + 2.8} ${yc - 3.2}`, cr, 1.2, { opacity: 0.6 }));
  } else if (lips && lips.crease && name === "smile") {
    const cr = mix(look.lipDark, look.hair, 0.55);
    g.appendChild(L(d`M${xl - 1.2} ${yc - 2.2}Q${xl - 3.4} ${yc + 0.6} ${xl - 2.2} ${yc + 3.6}`, cr, 1.2, { opacity: 0.55 }));
    g.appendChild(L(d`M${xr + 1.2} ${yc - 2.2}Q${xr + 3.4} ${yc + 0.6} ${xr + 2.2} ${yc + 3.6}`, cr, 1.2, { opacity: 0.55 }));
  }
  return g;
}

// Draws every mouth shape into parent; only the one named by data-m is shown.
export function buildMouths(parent, look, uid, lips) {
  for (const name of Object.keys(DRAWN)) {
    if (DRAWN[name].own && !(lips && lips.shapes && lips.shapes[name])) continue;
    parent.appendChild(drawMouth(name, DRAWN[name], look, uid, lips || null));
  }
}

// ---------------------------------------------------------------- picking
// What each drawn shape looks like in terms of the basic mouth movements used
// by the lip-sync recipes. "ah" is a half-open mouth between rest and "aa".
const FEATURES = Object.assign({}, RECIPES, { ah: { jaw: 0.5, lowerDown: 0.12, upperUp: 0.1 } });
const CANDIDATES = ["rest", "mbp", "fv", "ah", "aa", "e", "ee", "oo", "uw", "l", "s"];
const IMPORTANCE = { jaw: 1, wide: 0.55, round: 0.95, upperUp: 0.2, lowerDown: 0.2, press: 0.9, lowerIn: 0.9, tongue: 0.5 };

// Returns a picker: pick(weights, nowMs) -> name of the drawn shape to show.
// The weights are smoothed over a few hundredths of a second and a shape is
// kept until another one is clearly closer, so the mouth never flickers.
export function createMouthPicker() {
  const smooth = {};
  for (const v of VISEMES) smooth[v] = 0;
  const target = {};
  let last = 0;
  let current = "rest";
  let since = 0;
  let restFrom = 0;

  function distance(name) {
    const f = FEATURES[name] || {};
    let sum = 0;
    for (const part of MOUTH_PARTS) {
      const diff = (target[part] || 0) - (f[part] || 0);
      sum += IMPORTANCE[part] * diff * diff;
    }
    return sum;
  }

  return {
    get current() {
      return current;
    },
    reset() {
      for (const v of VISEMES) smooth[v] = 0;
      current = "rest";
      restFrom = 0;
    },
    pick(weights, now) {
      const dt = last ? now - last : 1000;
      last = now;
      const a = dt > 160 ? 1 : 1 - Math.exp(-dt / 34);
      let active = 0;
      for (const v of VISEMES) {
        const w = Math.max(0, Math.min(1, +((weights && weights[v]) || 0)));
        smooth[v] += (w - smooth[v]) * a;
        if (v !== "rest") active += smooth[v];
      }
      let next = "rest";
      if (active >= 0.1) {
        const norm = active > 1 ? 1 / active : 1;
        for (const part of MOUTH_PARTS) target[part] = 0;
        for (const v of VISEMES) {
          const r = RECIPES[v];
          for (const part in r) target[part] += r[part] * smooth[v] * norm;
        }
        let best = Infinity;
        for (const name of CANDIDATES) {
          let dist = distance(name);
          if (name === current) dist *= 0.72; // stay with the shape already showing
          if (dist < best) {
            best = dist;
            next = name;
          }
        }
      }
      // a short gap between two words does not close the mouth: only a real pause does
      if (next === "rest" && current !== "rest") {
        if (!restFrom) restFrom = now;
        if (now - restFrom < 110 && active > 0.02) next = current;
      } else restFrom = 0;
      if (next !== current && now - since >= 58) {
        current = next;
        since = now;
      }
      return current;
    },
  };
}
