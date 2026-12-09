// Dr Salma's hair: long, dark brown, parted on one side. A sculpted cap follows the skull and
// sweeps across the forehead; lofted locks fall over one shoulder in front and behind the
// other, where the hair is tucked behind the ear. Painted streaks give the strands.

import * as THREE from "../../vendor/three/three.module.min.js";
import { smooth, gauss, clamp, makeRng, mixHex } from "./util.js";
import { skullPoint, headToChest, HEAD } from "./head.js";
import { loftSpine, mergeGeometries } from "./loft.js";

const DEG = Math.PI / 180;

// Where the hair begins, going round the head: for each direction (0 = front, positive toward
// the fuller side) the lowest height that carries hair. The part sits at about -32 degrees.
const HAIRLINE = [
  [-180, -0.86],
  [-128, -0.86],
  [-108, -0.5],
  [-97, -0.02],
  [-86, 0.1],
  [-72, 0.2],
  [-56, 0.48],
  [-42, 0.7],
  [-32, 0.8],
  [-18, 0.79],
  [0, 0.74],
  [18, 0.66],
  [34, 0.53],
  [48, 0.36],
  [58, 0.14],
  [65, -0.16],
  [70, -0.5],
  [75, -0.86],
  [180, -0.86],
];

function hairline(psiDeg) {
  const H = HAIRLINE;
  let i = 0;
  while (i < H.length - 2 && psiDeg > H[i + 1][0]) i++;
  const a = H[i];
  const b = H[i + 1];
  const p = H[Math.max(i - 1, 0)];
  const q = H[Math.min(i + 2, H.length - 1)];
  const h = b[0] - a[0] || 1;
  const u = clamp((psiDeg - a[0]) / h);
  const m0 = (b[1] - p[1]) / (b[0] - p[0] || 1);
  const m1 = (q[1] - a[1]) / (q[0] - a[0] || 1);
  const u2 = u * u;
  const u3 = u2 * u;
  const val = (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[1] + (u3 - u2) * h * m1;
  return val;
}

function buildCap() {
  const NU = 132;
  const NV = 84;
  const count = (NU + 1) * (NV + 1);
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const tan = new Float32Array(count * 3);
  const head = new Float32Array(count).fill(1);
  const sway = new Float32Array(count);
  const grad = new Float32Array(count * 3);
  let n = 0;
  for (let j = 0; j <= NV; j++) {
    const phi = (j / NV) * Math.PI;
    for (let i = 0; i <= NU; i++) {
      const psi = (i / NU) * 2 * Math.PI - Math.PI;
      const ux = Math.sin(phi) * Math.sin(psi);
      const uy = Math.cos(phi);
      const uz = Math.sin(phi) * Math.cos(psi);
      const p = skullPoint(ux, uy, uz, false);
      const pd = psi / DEG;
      const hb = hairline(pd);
      const slope = ((hairline(pd + 1) - hairline(pd - 1)) / 2 / DEG) / Math.max(0.35, Math.sin(phi));
      const s = (uy - hb) / Math.sqrt(1 + slope * slope);
      // thickness: volume on top and on the swept side, sleek where it is tucked back
      const sideBig = smooth(-0.34, -0.12, ux);
      let T = 0.07 + 0.05 * smooth(0.1, 0.8, uy);
      T += 0.055 * sideBig * smooth(-0.5, 0.4, uz) * smooth(-0.9, 0.2, uy);
      T += 0.03 * smooth(0.1, -0.6, uz);
      T *= 1 - 0.3 * (1 - sideBig) * smooth(-0.2, 0.4, uz);
      // the part: a soft groove running back from the forehead
      const groove = gauss(ux + 0.3 - 0.05 * (1 - uz), 0, 0.03, 1) * smooth(-0.45, 0.05, uz) * smooth(0.4, 0.68, uy);
      T -= 0.05 * groove;
      const inHair = smooth(0.0, 0.085, s);
      const under = smooth(0.0, -0.07, s);
      const len = Math.hypot(p[0], p[1], p[2]) || 1;
      const k = 1 + (T * inHair) / len - 0.16 * under;
      const q = headToChest([p[0] * k, p[1] * k, p[2] * k]);
      pos[n * 3] = q[0];
      pos[n * 3 + 1] = q[1];
      pos[n * 3 + 2] = q[2];
      // streaks run sideways from the part over the top, and downward at the back
      const back = smooth(-0.25, -0.8, uz);
      const sc = p[2] * (1 - back) + p[0] * back;
      uv[n * 2] = sc * 1.35 + 0.5;
      uv[n * 2 + 1] = 0.5 + 0.4 * uy;
      grad[n * 3] = back;
      grad[n * 3 + 2] = 1 - back;
      n++;
    }
  }
  const idx = [];
  const row = NU + 1;
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * row + i;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal;
  for (let j = 0; j <= NV; j++) {
    const a = j * row;
    const b = a + NU;
    const x = nrm.getX(a) + nrm.getX(b);
    const y = nrm.getY(a) + nrm.getY(b);
    const z = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / l, y / l, z / l);
    nrm.setXYZ(b, x / l, y / l, z / l);
  }
  // strand direction = along the streaks, lying on the surface
  for (let i = 0; i < count; i++) {
    const nx = nrm.getX(i);
    const ny = nrm.getY(i);
    const nz = nrm.getZ(i);
    const gx = grad[i * 3];
    const gz = grad[i * 3 + 2];
    let tx = ny * gz;
    let ty = nz * gx - nx * gz;
    let tz = -ny * gx;
    const l = Math.hypot(tx, ty, tz) || 1;
    tan[i * 3] = tx / l;
    tan[i * 3 + 1] = ty / l;
    tan[i * 3 + 2] = tz / l;
  }
  g.setAttribute("aTan", new THREE.BufferAttribute(tan, 3));
  g.setAttribute("aHead", new THREE.BufferAttribute(head, 1));
  g.setAttribute("aSway", new THREE.BufferAttribute(sway, 1));
  return g;
}

// Hair below the jaw follows the shoulders instead of the head, and sways at the tips.
const lockAttr = (swayAmt) => (p, t) => {
  const head = smooth(1.4, 1.525, p[1]);
  return { head, sway: (1 - head) * smooth(0.25, 1, t) * swayAmt };
};

// The falling lengths (chest space, metres). x > 0 is the fuller side (the viewer's right).
function lockList() {
  const F = [0.45, 0.05, 0.9];
  const S = [0.9, 0, 0.4];
  return [
    // the long front lock over the shoulder and chest
    {
      pts: [
        { p: [0.058, 1.712, 0.058], w: 0.03, h: 0.02, out: [0.6, 0.3, 0.75] },
        { p: [0.08, 1.652, 0.05], w: 0.04, h: 0.024, out: S },
        { p: [0.09, 1.585, 0.04], w: 0.043, h: 0.026, out: S },
        { p: [0.093, 1.515, 0.038], w: 0.042, h: 0.026, out: [0.75, 0, 0.65] },
        { p: [0.1, 1.445, 0.062], w: 0.042, h: 0.025, out: F },
        { p: [0.108, 1.375, 0.098], w: 0.044, h: 0.024, out: F },
        { p: [0.106, 1.305, 0.124], w: 0.042, h: 0.023, out: F },
        { p: [0.097, 1.24, 0.131], w: 0.034, h: 0.021, out: F },
        { p: [0.086, 1.195, 0.128], w: 0.02, h: 0.016, out: F },
      ],
      rings: 46,
      seg: 16,
      capStart: 0.1,
      capEnd: 0.2,
      rep: 3,
      sway: 1,
      wave: (t) => 0.006 * Math.sin(t * 9 + 0.5) * smooth(0.25, 0.6, t),
    },
    // a second lock outside it, over the top of the shoulder
    {
      pts: [
        { p: [0.082, 1.69, 0.0], w: 0.032, h: 0.022, out: [1, 0.1, 0.1] },
        { p: [0.097, 1.62, -0.004], w: 0.04, h: 0.026, out: [1, 0, 0.15] },
        { p: [0.104, 1.545, 0.0], w: 0.042, h: 0.027, out: [0.95, 0, 0.3] },
        { p: [0.116, 1.47, 0.012], w: 0.042, h: 0.026, out: [0.8, 0.3, 0.5] },
        { p: [0.138, 1.405, 0.04], w: 0.04, h: 0.024, out: [0.55, 0.55, 0.6] },
        { p: [0.148, 1.34, 0.076], w: 0.036, h: 0.022, out: [0.6, 0.1, 0.8] },
        { p: [0.142, 1.275, 0.1], w: 0.028, h: 0.02, out: F },
        { p: [0.13, 1.225, 0.108], w: 0.016, h: 0.014, out: F },
      ],
      rings: 40,
      seg: 14,
      capStart: 0.1,
      capEnd: 0.22,
      rep: 3,
      sway: 1,
      wave: (t) => -0.005 * Math.sin(t * 8) * smooth(0.3, 0.7, t),
    },
    // a slim inner strand that frames the cheek
    {
      pts: [
        { p: [0.05, 1.71, 0.075], w: 0.018, h: 0.014, out: [0.5, 0.3, 0.8] },
        { p: [0.073, 1.655, 0.07], w: 0.022, h: 0.015, out: [0.75, 0, 0.65] },
        { p: [0.083, 1.59, 0.058], w: 0.022, h: 0.015, out: [0.8, 0, 0.6] },
        { p: [0.082, 1.525, 0.055], w: 0.02, h: 0.014, out: [0.7, 0, 0.7] },
        { p: [0.078, 1.46, 0.068], w: 0.018, h: 0.013, out: F },
        { p: [0.076, 1.395, 0.096], w: 0.014, h: 0.011, out: F },
        { p: [0.07, 1.345, 0.11], w: 0.008, h: 0.007, out: F },
      ],
      rings: 34,
      seg: 10,
      capStart: 0.12,
      capEnd: 0.3,
      rep: 2,
      sway: 1.2,
      wave: (t) => 0.004 * Math.sin(t * 10 + 1) * smooth(0.3, 0.7, t),
    },
    // tucked side: behind the ear and down behind the shoulder
    {
      pts: [
        { p: [-0.078, 1.668, -0.03], w: 0.03, h: 0.02, out: [-1, 0, -0.2] },
        { p: [-0.088, 1.61, -0.046], w: 0.036, h: 0.024, out: [-0.9, 0, -0.4] },
        { p: [-0.086, 1.54, -0.052], w: 0.04, h: 0.026, out: [-0.85, 0, -0.5] },
        { p: [-0.094, 1.47, -0.05], w: 0.042, h: 0.026, out: [-0.8, 0.2, -0.5] },
        { p: [-0.112, 1.405, -0.05], w: 0.042, h: 0.025, out: [-0.6, 0.5, -0.6] },
        { p: [-0.122, 1.335, -0.07], w: 0.038, h: 0.024, out: [-0.6, 0, -0.8] },
        { p: [-0.116, 1.265, -0.085], w: 0.026, h: 0.02, out: [-0.5, 0, -0.85] },
        { p: [-0.106, 1.215, -0.09], w: 0.014, h: 0.012, out: [-0.5, 0, -0.85] },
      ],
      rings: 38,
      seg: 14,
      capStart: 0.1,
      capEnd: 0.22,
      rep: 3,
      sway: 0.8,
      wave: (t) => 0.005 * Math.sin(t * 8 + 2) * smooth(0.3, 0.7, t),
    },
    // the broad fall of hair down the back
    {
      pts: [
        { p: [0, 1.66, -0.085], w: 0.085, h: 0.04, out: [0, 0, -1] },
        { p: [0.004, 1.58, -0.092], w: 0.104, h: 0.046, out: [0, 0, -1] },
        { p: [0.006, 1.5, -0.088], w: 0.118, h: 0.046, out: [0, 0, -1] },
        { p: [0.008, 1.42, -0.092], w: 0.132, h: 0.044, out: [0, 0.1, -1] },
        { p: [0.008, 1.34, -0.108], w: 0.138, h: 0.042, out: [0, 0, -1] },
        { p: [0.006, 1.25, -0.116], w: 0.128, h: 0.04, out: [0, 0, -1] },
        { p: [0.004, 1.17, -0.114], w: 0.1, h: 0.034, out: [0, 0, -1] },
        { p: [0.002, 1.1, -0.108], w: 0.05, h: 0.022, out: [0, 0, -1] },
      ],
      rings: 40,
      seg: 22,
      capStart: 0.1,
      capEnd: 0.16,
      rep: 8,
      power: 0.8,
      sway: 0.5,
    },
  ];
}

function buildLocks() {
  return lockList().map((L) => {
    const g = loftSpine(L.pts, {
      rings: L.rings,
      seg: L.seg,
      capStart: L.capStart,
      capEnd: L.capEnd,
      power: L.power || 0.92,
      wave: L.wave,
      attr: lockAttr(L.sway),
    });
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L.rep + 0.13);
    return g;
  });
}

// Painted strands: dark brown with warmer highlight streaks.
export function paintHairTexture(colors) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = colors.base;
  x.fillRect(0, 0, c.width, c.height);
  const rnd = makeRng(7);
  for (let i = 0; i < 150; i++) {
    const px = rnd() * c.width;
    const w = 1.5 + rnd() * rnd() * 16;
    const r = rnd();
    let col;
    let a;
    if (r < 0.42) {
      col = colors.dark;
      a = 0.25 + rnd() * 0.4;
    } else if (r < 0.86) {
      col = colors.mid;
      a = 0.2 + rnd() * 0.4;
    } else {
      col = colors.light;
      a = 0.2 + rnd() * 0.35;
    }
    const g = x.createLinearGradient(px - w, 0, px + w, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.globalAlpha = a;
    x.fillStyle = g;
    for (const off of [-c.width, 0, c.width]) x.fillRect(px - w + off, 0, w * 2, c.height);
  }
  x.globalAlpha = 1;
  return c;
}

export function hairColors(base = "#3b2317") {
  return {
    base,
    dark: mixHex(base, "#120806", 0.6),
    mid: mixHex(base, "#7a4a28", 0.55),
    light: mixHex(base, "#b0743f", 0.75),
  };
}

export function buildHairGeometry() {
  const parts = [buildCap(), ...buildLocks()];
  return mergeGeometries(parts);
}

export { HEAD as _HEAD };
