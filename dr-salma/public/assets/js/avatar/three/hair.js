// Hair. Dr Salma's is long, dark brown, parted on one side: a sculpted cap follows the skull
// and sweeps across the forehead; lofted locks fall over one shoulder in front and behind the
// other, where the hair is tucked behind the ear. Dr Omar's is short: a cap only, fuller on
// top, close at the temples and ending in sideburns. Painted streaks give the strands.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { smooth, gauss, clamp, makeRng, mixHex, spline } from "./util.js";
import { skullPoint, headToChest } from "./head.js";
import { loftSpine, mergeGeometries } from "./loft.js";
import { WOMAN } from "./build.js";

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
  [-56, 0.5],
  [-42, 0.72],
  [-32, 0.8],
  [-18, 0.78],
  [0, 0.71],
  [18, 0.62],
  [34, 0.49],
  [48, 0.33],
  [60, 0.14],
  [72, -0.1],
  [82, -0.45],
  [90, -0.86],
  [180, -0.86],
];

// Short hair (Dr Omar): full on top, cropped at the sides; it ends well above the ears (the
// short fade and the sideburns down to the beard are painted on the face) and at the nape.
const HAIRLINE_SHORT = [
  [-180, -0.52],
  [-140, -0.46],
  [-114, -0.1],
  [-100, 0.12],
  [-90, 0.1],
  [-82, 0.07],
  [-76, 0.12],
  [-68, 0.33],
  [-52, 0.5],
  [-32, 0.6],
  [-10, 0.635],
  [0, 0.64],
  [10, 0.635],
  [32, 0.6],
  [52, 0.5],
  [68, 0.33],
  [76, 0.12],
  [82, 0.07],
  [90, 0.1],
  [100, 0.12],
  [114, -0.1],
  [140, -0.46],
  [180, -0.52],
];

function hairline(psiDeg, H = HAIRLINE) {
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

// One point of the short cap (see buildCap): close at the sides and the nape, fuller on top,
// with a soft quiff that rises at the front and sweeps back.
function shortCapPoint(S, ux, uy, uz, s, n, pos, uv, grad) {
  const p = skullPoint(ux, uy, uz, false, S);
  const side = smooth(0.45, 0.84, Math.abs(ux)) * smooth(0.78, 0.36, uy);
  // close and thin at the sides, so that they sit inside the outline of the face
  let T = 0.02 + 0.12 * smooth(0.15, 0.75, uy) * (1 - 0.85 * side);
  // the quiff: fuller over the front of the crown, a little to one side, lifting up and forward
  // off the forehead, then sloping back
  T += 0.1 * gauss(ux + 0.1, uy - 0.64, 0.46, 0.22) * smooth(-0.2, 0.55, uz);
  T += 0.11 * gauss(ux + 0.06, uz - 0.84, 0.42, 0.2) * smooth(0.5, 0.68, uy);
  // close at the nape and the sideburns
  T *= 1 - 0.55 * smooth(0.0, -0.5, uy);
  const inHair = smooth(0.0, 0.06, s);
  const under = smooth(0.0, -0.04, s);
  const len = Math.hypot(p[0], p[1], p[2]) || 1;
  const k = 1 + (T * inHair) / len - 0.34 * under;
  // the front of the quiff lifts up and a little forward over the forehead
  const lift = gauss(ux + 0.06, 0, 0.42, 1) * smooth(0.3, 0.85, uz) * smooth(0.5, 0.68, uy) * inHair;
  const q = headToChest([p[0] * k, p[1] * k + 0.13 * lift, p[2] * k + 0.03 * lift]);
  pos[n * 3] = q[0];
  pos[n * 3 + 1] = q[1];
  pos[n * 3 + 2] = q[2];
  // the streaks run from the front to the back, over the top and along the sides alike: across
  // the strokes the texture follows the angle round the head, along them the arc from the
  // forehead to the nape, so that it is nowhere stretched
  uv[n * 2] = (Math.atan2(ux, uy) / Math.PI) * 1.5 + 0.5;
  uv[n * 2 + 1] = 0.9 * Math.asin(clamp(uz, -1, 1));
  grad[n * 3] = 1 - side;
  grad[n * 3 + 1] = side;
}

async function buildCap(rest, S = WOMAN) {
  const short = S.hair === "short";
  const H = short ? HAIRLINE_SHORT : HAIRLINE;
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
    if (rest && (j & 3) === 0) await rest();
    const phi = (j / NV) * Math.PI;
    for (let i = 0; i <= NU; i++) {
      const psi = (i / NU) * 2 * Math.PI - Math.PI;
      const ux = Math.sin(phi) * Math.sin(psi);
      const uy = Math.cos(phi);
      const uz = Math.sin(phi) * Math.cos(psi);
      const p = skullPoint(ux, uy, uz, false);
      const pd = psi / DEG;
      const hb = hairline(pd, H);
      const slope = ((hairline(pd + 1, H) - hairline(pd - 1, H)) / 2 / DEG) / Math.max(0.35, Math.sin(phi));
      const s = (uy - hb) / Math.sqrt(1 + slope * slope);
      if (short) {
        shortCapPoint(S, ux, uy, uz, s, n, pos, uv, grad);
        n++;
        continue;
      }
      // thickness: volume on top and on the swept side, sleek where it is tucked back
      const sideBig = smooth(-0.34, -0.12, ux);
      let T = 0.08 + 0.06 * smooth(0.1, 0.8, uy);
      T += 0.04 * sideBig * smooth(-0.5, 0.4, uz) * smooth(-0.9, 0.2, uy);
      T += 0.03 * smooth(0.1, -0.6, uz);
      T *= 1 - 0.3 * (1 - sideBig) * smooth(-0.2, 0.4, uz);
      // the part: a soft groove running back from the forehead
      const groove = gauss(ux + 0.3 - 0.05 * (1 - uz), 0, 0.03, 1) * smooth(-0.45, 0.05, uz) * smooth(0.45, 0.74, uy);
      T -= 0.05 * groove;
      const inHair = smooth(0.0, 0.085, s);
      const under = smooth(0.0, -0.045, s);
      const len = Math.hypot(p[0], p[1], p[2]) || 1;
      // below its edge the cap is drawn well inside the head: close under the skin of the jaw
      // it would show through as dark specks
      const k = 1 + (T * inHair) / len - 0.34 * under;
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
  const idx = new Uint32Array(NU * NV * 6);
  const row = NU + 1;
  let q = 0;
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * row + i;
      idx[q++] = a;
      idx[q++] = a + row;
      idx[q++] = a + 1;
      idx[q++] = a + 1;
      idx[q++] = a + row;
      idx[q++] = a + row + 1;
    }
  }
  if (rest) await rest();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  if (rest) await rest();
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
    if (short) {
      // the streaks of short hair run from the front to the back
      const nx = nrm.getX(i);
      const ny = nrm.getY(i);
      const nz = nrm.getZ(i);
      const gx = grad[i * 3];
      const gy = grad[i * 3 + 1];
      let tx = ny * 0 - nz * gy;
      let ty = nz * gx;
      let tz = nx * gy - ny * gx;
      const l = Math.hypot(tx, ty, tz) || 1;
      tan[i * 3] = tx / l;
      tan[i * 3 + 1] = ty / l;
      tan[i * 3 + 2] = tz / l;
      continue;
    }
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

// The edge of the hair as it appears from the front (face units), for the painted face.
export function hairlineFront(S = WOMAN) {
  const pts = [];
  const short = S.hair === "short";
  const H = short ? HAIRLINE_SHORT : HAIRLINE;
  // past about 78 degrees on the fuller side the hair is behind the outline of the face
  for (let d = -90; d <= (short ? 90 : 78); d += 2) {
    const uy = clamp(hairline(d, H) - 0.03, -0.98, 0.98);
    const sn = Math.sqrt(1 - uy * uy);
    const p = skullPoint(sn * Math.sin(d * DEG), uy, sn * Math.cos(d * DEG), true, S);
    pts.push([p[0], p[1]]);
  }
  return pts;
}

// Hair below the jaw follows the shoulders instead of the head, and sways at the tips.
const lockAttr = (swayAmt) => (p, t) => {
  const head = smooth(1.44, 1.555, p[1]);
  return { head, sway: (1 - head) * smooth(0.3, 1, t) * swayAmt };
};

// A lock is drawn as a few points [x, y, z, halfWidth, halfThickness]; soft waves that grow
// toward the tip are added on top (ax = sideways, az = toward the viewer). len is the length
// of one wave in metres.
function wavy(base, o) {
  let length = 0;
  for (let i = 1; i < base.length; i++) length += Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1], base[i][2] - base[i - 1][2]);
  const freq = (Math.PI * 2 * length) / (o.len || 0.11);
  const N = Math.max(12, Math.round((length / (o.len || 0.11)) * 7));
  const out = [];
  const tmp = new Array(5);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    spline(base, t, tmp);
    const grow = smooth(o.from ?? 0.2, o.full ?? 0.7, t);
    const ph = o.phase || 0;
    const x = tmp[0] + (o.ax || 0) * grow * Math.sin(t * freq + ph);
    const z = tmp[2] + (o.az || 0) * grow * Math.cos(t * freq + ph);
    // a lock is a little fuller on the outside of each wave
    const w = tmp[3] * (1 + 0.1 * grow * Math.cos(t * freq * 2 + ph));
    out.push({ p: [x, tmp[1], z], w, h: tmp[4], out: o.out(t) });
  }
  return { pts: out, rings: Math.round(N * 3.2) };
}

// The falling lengths (chest space, metres). x > 0 is the fuller side (her left, the
// viewer's right); on the other side the hair is tucked behind the ear.
function lockList() {
  const mixDir = (a, b) => (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // beside the head the locks keep close to the cheeks; lower down they spread as drawn
  const near = (base) => base.map((p) => [p[0] * (1 - 0.05 * smooth(1.47, 1.56, p[1])), p[1], p[2], p[3], p[4]]);
  const L = (base, o, extra) => ({ ...wavy(near(base), o), ...extra });
  return [
    // fuller side: the long lock in front of the shoulder, lying on the chest
    L(
      [
        [0.064, 1.745, 0.046, 0.024, 0.015],
        [0.112, 1.695, 0.048, 0.031, 0.019],
        [0.136, 1.631, 0.036, 0.033, 0.021],
        [0.137, 1.567, 0.03, 0.033, 0.021],
        [0.13, 1.506, 0.032, 0.034, 0.021],
        [0.109, 1.4734, 0.056, 0.036, 0.021],
        [0.111, 1.42, 0.09, 0.038, 0.021],
        [0.114, 1.36, 0.121, 0.038, 0.02],
        [0.112, 1.3, 0.137, 0.035, 0.019],
        [0.105, 1.245, 0.142, 0.027, 0.017],
        [0.097, 1.205, 0.14, 0.014, 0.011],
      ],
      { ax: 0.015, az: 0.006, len: 0.118, phase: 0.6, from: 0.3, full: 0.62, out: mixDir([0.85, 0.2, 0.5], [0.3, 0.05, 0.95]) },
      { seg: 16, capStart: 0.08, capEnd: 0.2, rep: 3, sway: 1 }
    ),
    // fuller side: a second lock outside it, over the top of the shoulder
    L(
      [
        [0.08, 1.739, -0.004, 0.03, 0.02],
        [0.121, 1.685, -0.006, 0.036, 0.024],
        [0.137, 1.621, -0.01, 0.038, 0.026],
        [0.14, 1.555, -0.016, 0.038, 0.026],
        [0.136, 1.4986, -0.014, 0.038, 0.026],
        [0.136, 1.464, 0.004, 0.04, 0.024],
        [0.138, 1.418, 0.036, 0.04, 0.022],
        [0.148, 1.366, 0.072, 0.036, 0.021],
        [0.148, 1.308, 0.09, 0.03, 0.019],
        [0.14, 1.262, 0.096, 0.018, 0.013],
      ],
      { ax: 0.014, az: 0.006, len: 0.118, phase: 1.5, from: 0.32, full: 0.65, out: mixDir([1, 0.15, 0.1], [0.65, 0.1, 0.75]) },
      { seg: 14, capStart: 0.08, capEnd: 0.22, rep: 3, sway: 1 }
    ),
    // fuller side: the slim strand that sweeps from the part across the corner of the
    // forehead and frames the cheek
    L(
      [
        [-0.03, 1.758, 0.074, 0.018, 0.01],
        [0.016, 1.746, 0.092, 0.026, 0.012],
        [0.06, 1.723, 0.084, 0.03, 0.013],
        [0.102, 1.684, 0.058, 0.028, 0.014],
        [0.129, 1.634, 0.046, 0.022, 0.013],
        [0.136, 1.584, 0.042, 0.018, 0.012],
        [0.133, 1.538, 0.044, 0.016, 0.011],
        [0.125, 1.4988, 0.05, 0.012, 0.009],
        [0.119, 1.4732, 0.06, 0.007, 0.006],
      ],
      { ax: 0.004, az: 0.002, len: 0.12, phase: 1, from: 0.55, full: 0.9, out: mixDir([0.1, 0.5, 0.86], [0.8, 0, 0.6]) },
      { seg: 10, capStart: 0.12, capEnd: 0.3, rep: 2, sway: 1.1 }
    ),
    // tucked side: behind the ear, down beside the neck and behind the shoulder
    L(
      [
        [-0.09, 1.701, -0.03, 0.028, 0.02],
        [-0.111, 1.639, -0.048, 0.034, 0.024],
        [-0.112, 1.575, -0.056, 0.036, 0.026],
        [-0.104, 1.513, -0.056, 0.038, 0.026],
        [-0.102, 1.4769, -0.05, 0.04, 0.026],
        [-0.112, 1.43, -0.047, 0.042, 0.025],
        [-0.126, 1.378, -0.062, 0.04, 0.024],
        [-0.13, 1.316, -0.08, 0.034, 0.022],
        [-0.122, 1.262, -0.09, 0.02, 0.016],
      ],
      { ax: 0.013, az: 0.004, len: 0.115, phase: 3, from: 0.3, full: 0.6, out: mixDir([-1, 0.1, -0.15], [-0.6, 0.1, -0.8]) },
      { seg: 14, capStart: 0.08, capEnd: 0.2, rep: 3, sway: 0.8 }
    ),
    // tucked side: a lock that comes forward over the top of the shoulder
    L(
      [
        [-0.096, 1.663, -0.034, 0.022, 0.016],
        [-0.113, 1.607, -0.044, 0.026, 0.019],
        [-0.11, 1.549, -0.04, 0.028, 0.02],
        [-0.107, 1.4998, -0.03, 0.028, 0.02],
        [-0.114, 1.4723, -0.01, 0.028, 0.019],
        [-0.116, 1.44, 0.018, 0.027, 0.018],
        [-0.133, 1.404, 0.046, 0.025, 0.017],
        [-0.143, 1.364, 0.062, 0.02, 0.015],
        [-0.144, 1.33, 0.068, 0.011, 0.009],
      ],
      { ax: 0.01, az: 0.004, len: 0.105, phase: 4.2, from: 0.3, full: 0.6, out: mixDir([-1, 0.1, 0.0], [-0.6, 0.3, 0.75]) },
      { seg: 12, capStart: 0.08, capEnd: 0.22, rep: 2, sway: 0.9 }
    ),
    // fuller side, behind: fills the space between the neck and the shoulder
    L(
      [
        [0.076, 1.689, -0.075, 0.04, 0.026],
        [0.094, 1.609, -0.085, 0.046, 0.03],
        [0.097, 1.529, -0.082, 0.048, 0.03],
        [0.098, 1.4758, -0.072, 0.05, 0.03],
        [0.106, 1.414, -0.066, 0.05, 0.028],
        [0.11, 1.35, -0.08, 0.044, 0.026],
        [0.106, 1.285, -0.092, 0.03, 0.02],
      ],
      { ax: 0.01, az: 0.003, len: 0.12, phase: 5, from: 0.3, full: 0.7, out: mixDir([0.6, 0.1, -0.8], [0.4, 0.1, -0.9]) },
      { seg: 14, capStart: 0.08, capEnd: 0.2, rep: 4, sway: 0.6 }
    ),
    // the broad fall of hair down the back
    L(
      [
        [0.0, 1.709, -0.095, 0.085, 0.04],
        [0.002, 1.629, -0.11, 0.104, 0.046],
        [0.003, 1.543, -0.108, 0.114, 0.046],
        [0.004, 1.4786, -0.1, 0.12, 0.044],
        [0.004, 1.4, -0.102, 0.124, 0.042],
        [0.003, 1.315, -0.114, 0.12, 0.04],
        [0.002, 1.24, -0.118, 0.098, 0.034],
        [0.001, 1.18, -0.114, 0.05, 0.022],
      ],
      { ax: 0.004, az: 0.003, len: 0.14, phase: 0, from: 0.4, full: 0.8, out: () => [0, 0.05, -1] },
      { seg: 24, capStart: 0.1, capEnd: 0.16, rep: 8, power: 0.8, sway: 0.5 }
    ),
  ];
}

async function buildLocks(rest) {
  const made = [];
  for (const L of lockList()) {
    if (rest) await rest();
    const g = loftSpine(L.pts, {
      rings: L.rings,
      seg: L.seg,
      capStart: L.capStart,
      capEnd: L.capEnd,
      power: L.power || 0.92,
      attr: lockAttr(L.sway),
    });
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L.rep + 0.13);
    made.push(g);
  }
  return made;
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

// Short hair: short, broken strokes that run from the front to the back, rather than long
// unbroken streaks. The picture repeats both ways. rest: an optional pacer, for pauses between
// parts of the painting.
export async function paintShortHairTexture(colors, rest = null) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = colors.base;
  x.fillRect(0, 0, c.width, c.height);
  const rnd = makeRng(19);
  x.lineCap = "round";
  for (let i = 0; i < 1800; i++) {
    if (rest && i % 600 === 599) await rest(true);
    const px = rnd() * c.width;
    const py = rnd() * c.height;
    const len = 3 + rnd() * 9;
    const r = rnd();
    const col = r < 0.5 ? colors.dark : r < 0.93 ? colors.mid : colors.light;
    x.globalAlpha = r < 0.5 ? 0.22 + rnd() * 0.3 : 0.12 + rnd() * 0.22;
    x.strokeStyle = col;
    x.lineWidth = 1.5 + rnd() * 2.8;
    const bend = (rnd() - 0.5) * 3;
    for (const off of [-c.width, 0, c.width]) {
      for (const offY of [-c.height, 0]) {
        if (offY && py + len < c.height) continue;
        x.beginPath();
        x.moveTo(px + off, py + offY);
        x.quadraticCurveTo(px + off + bend, py + offY + len * 0.5, px + off + bend * 0.4, py + offY + len);
        x.stroke();
      }
    }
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

// rest: an optional pacer (see util.js makePacer); the hair is then built in short turns.
export async function buildHairGeometry(rest, S = WOMAN) {
  if (S.hair === "short") return buildCap(rest, S);
  const cap = await buildCap(rest);
  const locks = await buildLocks(rest);
  if (rest) await rest();
  return mergeGeometries([cap, ...locks]);
}
