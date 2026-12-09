// The sculpted head: a smooth skull with a soft oval face, cheeks, a small nose, lips volume,
// a defined chin, ears and a slender neck. The face canvas is projected onto its front.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { smooth, gauss, densityMap, clamp } from "./util.js";
import { FACE } from "./face-paint.js";
import { WOMAN } from "./build.js";

// Size and place of the head inside the upper body (metres, chest space).
export const HEAD = {
  scale: 0.121,
  centre: [0, 1.638, 0.012], // centre of the skull
  pivot: [0, 1.494, -0.012], // where the head turns on the neck
};

// Painted and sculpted features share these positions (face units).
function relief(x, y, S) {
  const { eyeX, eyeY, noseY, mouthY } = FACE;
  let d = 0;
  // nose: a slim soft bridge rising to a small rounded tip
  const along = clamp((eyeY + 0.1 - y) / (eyeY + 0.1 - noseY));
  const ridge = Math.pow(along, 1.6) * (1 - smooth(noseY + 0.01, noseY - 0.1, y) * 0.97);
  const widthN = 0.04 + 0.03 * along;
  d += 0.1 * S.nose * ridge * Math.exp(-(x * x) / (2 * widthN * widthN)) * smooth(eyeY + 0.14, eyeY + 0.0, y);
  d += 0.085 * S.nose * gauss(x, y - (noseY - 0.002), 0.05, 0.052);
  d += 0.03 * S.nose * (gauss(x - 0.072, y - (noseY - 0.034), 0.034, 0.04) + gauss(x + 0.072, y - (noseY - 0.034), 0.034, 0.04));
  // the muzzle and the lips
  d += 0.045 * gauss(x, y - (mouthY + 0.01), 0.22, 0.14);
  d += 0.022 * gauss(x, y - (mouthY + 0.04), 0.15, 0.035);
  d += 0.026 * gauss(x, y - (mouthY - 0.055), 0.13, 0.04);
  d -= 0.018 * gauss(x, y - (mouthY - 0.145), 0.13, 0.035);
  // chin
  d += S.chin * gauss(x, y - (mouthY - 0.25), S.chinW, 0.1);
  // cheeks, eye sockets, brow
  d += 0.04 * (gauss(x - 0.43, y - (noseY + 0.1), 0.2, 0.19) + gauss(x + 0.43, y - (noseY + 0.1), 0.2, 0.19));
  d -= 0.03 * (gauss(x - eyeX, y - (eyeY + 0.01), 0.18, 0.1) + gauss(x + eyeX, y - (eyeY + 0.01), 0.18, 0.1));
  d += S.browRidge * (gauss(x - 0.36, y - (eyeY + 0.25), 0.25, 0.06) + gauss(x + 0.36, y - (eyeY + 0.25), 0.25, 0.06));
  // a short beard: a little volume on the cheeks low down, round the jaw and on the chin,
  // thinner on the upper lip (the moustache) and none on the lips themselves
  if (S.beard) {
    const low = smooth(noseY - 0.13, noseY - 0.36, y);
    const lips = gauss(x, y - (mouthY - 0.02), 0.2, 0.07);
    d += S.beard * (0.028 * low * (1 - 0.85 * lips) + 0.03 * gauss(x, y - (mouthY - 0.3), 0.26, 0.14));
    d += S.beard * 0.012 * gauss(x, y - (mouthY + 0.085), 0.17, 0.03);
  }
  return d;
}

// Unit direction -> point on the head (face units). With features = false the nose, lips
// and other small forms are left out (used for the hair, which follows the bare skull).
export function skullPoint(ux, uy, uz, features = true, S = WOMAN) {
  // below the eyes the outline is fuller than a ball: a soft oval that keeps its cheeks
  const side = Math.hypot(ux, uz) || 1e-6;
  const full = Math.pow(side, -0.17 * smooth(0.0, -0.45, uy));
  let x = ux * 0.79 * full;
  let y = uy;
  let z = uz * (uz > 0 ? 0.94 : 1.03);
  const low = smooth(0.02, -1.0, uy);
  const front = smooth(-0.25, 0.55, uz);
  // the lower half of the face comes forward and down to a soft chin
  y -= 0.18 * low * low * front;
  z += 0.27 * Math.pow(low, 1.5) * front;
  // jaw taper: a soft oval, narrower toward the chin
  x *= 1 - S.jawTaper * smooth(-0.5, -1.0, uy) * smooth(-0.7, 0.15, uz);
  // gentle cheekbone width and a slightly narrower temple
  x *= 1 + 0.04 * gauss(0, uy + 0.3, 1, 0.22) * front - 0.03 * gauss(0, uy - 0.35, 1, 0.25) * front;
  // full cheeks and a rounded chin
  x *= 1 + S.cheekFull * gauss(0, uy + 0.55, 1, 0.18) * front + S.chinRound * smooth(-0.75, -0.96, uy) * front;
  // behind the jaw the head is narrower, so that the outline of the face stays clean
  x *= 1 - 0.14 * smooth(0.1, -0.35, uz) * smooth(0.0, -0.6, uy);
  // the back of the skull is a touch fuller, the nape tucks in toward the neck
  if (uz < 0) {
    z *= 1 + 0.05 * gauss(0, uy - 0.15, 1, 0.5);
    const nape = smooth(-0.35, -1.0, uy);
    z *= 1 - 0.35 * nape;
    x *= 1 - 0.25 * nape;
  }
  if (features) z += relief(x, y, S) * smooth(0.12, 0.6, uz);
  // a beard has volume: the jaw and the chin stand a little further out, so that the outline
  // of the face widens slightly where the beard is
  if (S.beard) {
    const jaw = smooth(-0.3, -0.7, uy) * smooth(-0.35, 0.3, uz);
    x *= 1 + 0.075 * S.beard * jaw;
    y -= 0.05 * S.beard * smooth(-0.62, -1.0, uy) * front;
    z += 0.03 * S.beard * smooth(-0.55, -0.95, uy) * front;
  }
  return [x, y, z];
}

// rest: an optional pacer (see util.js makePacer); the grid is then built a few rows at a time.
export async function buildHeadGeometry(rest, S = WOMAN) {
  const NU = 150;
  const NV = 124;
  // more vertices where the face is: front centre, and from the brows to the chin
  const uMap = densityMap((t) => 1 + 2.6 * Math.exp(-Math.pow((t - 0.5) / 0.13, 2)));
  const vMap = densityMap((t) => 1 + 1.9 * Math.exp(-Math.pow((t - 0.66) / 0.17, 2)));
  const count = (NU + 1) * (NV + 1);
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const jaw = new Float32Array(count * 3);
  const ao = new Float32Array(count);
  let n = 0;
  for (let j = 0; j <= NV; j++) {
    if (rest && (j & 3) === 0) await rest();
    const phi = vMap(j / NV) * Math.PI; // 0 = crown, pi = under the chin
    for (let i = 0; i <= NU; i++) {
      const psi = (uMap(i / NU) * 2 - 1) * Math.PI; // 0 = front
      const ux = Math.sin(phi) * Math.sin(psi);
      const uy = Math.cos(phi);
      const uz = Math.sin(phi) * Math.cos(psi);
      const p = skullPoint(ux, uy, uz, true, S);
      pos[n * 3] = p[0];
      pos[n * 3 + 1] = p[1];
      pos[n * 3 + 2] = p[2];
      // the painted face is projected straight from the front
      const frontal = Math.abs(psi) <= Math.PI * 0.5;
      uv[n * 2] = frontal ? (p[0] - FACE.x0) / (FACE.x1 - FACE.x0) : p[0] > 0 ? 1 : 0;
      uv[n * 2 + 1] = (p[1] - FACE.y0) / (FACE.y1 - FACE.y0);
      // the chin drops a little when the mouth opens
      const wj = smooth(FACE.mouthY - 0.02, FACE.mouthY - 0.2, p[1]) * smooth(0.0, 0.5, uz) * smooth(0.55, 0.2, Math.abs(p[0]));
      jaw[n * 3 + 1] = -0.07 * wj;
      jaw[n * 3 + 2] = -0.012 * wj;
      n++;
    }
  }
  const idx = new Uint32Array(NU * NV * 6);
  const row = NU + 1;
  let q = 0;
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      idx[q++] = a;
      idx[q++] = c;
      idx[q++] = b;
      idx[q++] = b;
      idx[q++] = c;
      idx[q++] = d;
    }
  }
  if (rest) await rest();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("aJaw", new THREE.BufferAttribute(jaw, 3));
  g.setAttribute("aAo", new THREE.BufferAttribute(ao, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  weldSeam(g, NU, NV);
  return g;
}

// The first and last column of the grid are the same line down the back of the head:
// give both the same normal so no crease shows there.
function weldSeam(g, NU, NV) {
  const nrm = g.attributes.normal;
  const row = NU + 1;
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
}

// A simple, soft ear: a flattened shell with a rim and a hollow.
export function buildEarGeometry() {
  const g = new THREE.SphereGeometry(1, 28, 22);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    // outer face (x > 0): press a hollow into the middle, leaving a rounded rim
    if (x > 0) {
      const r = Math.hypot((z + 0.12) / 0.62, (y - 0.05) / 0.7);
      x -= 0.75 * x * smooth(1.0, 0.35, r);
      x += 0.25 * gauss(z + 0.3, y + 0.1, 0.18, 0.22);
    }
    // narrower at the lobe, wider at the top
    const wy = 1 - 0.3 * smooth(0.1, -1, y);
    p.setXYZ(i, x * 0.055, y * 0.165, z * 0.095 * wy - 0.016 * smooth(0.0, -1, y));
  }
  g.computeVertexNormals();
  return g;
}

// The neck, in chest space (metres): slender, widening softly into the shoulders.
// It bends with the head through soft skinning.
export function buildNeckGeometry(S = WOMAN) {
  const rows = 22;
  const seg = 28;
  const y0 = 1.4;
  const y1 = 1.6;
  const pos = [];
  const head = [];
  const ao = [];
  const idx = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const y = y0 + (y1 - y0) * t;
    const flare = smooth(1.49, 1.4, y);
    const r = (0.0395 + 0.032 * flare * flare + 0.005 * smooth(1.52, 1.6, y)) * S.neck * (1 + ((S.neckTop || 1) - 1) * (1 - flare));
    const cz = -0.03 + 0.03 * smooth(1.4, 1.58, y);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2 + Math.PI; // the seam is at the back
      const sx = Math.sin(a);
      const cs = Math.cos(a);
      pos.push(sx * r * (1 + 0.5 * flare * flare), y, cz + cs * r * (cs > 0 ? 0.9 : 1.0));
      head.push(smooth(1.445, 1.54, y));
      // (under a beard: a soft band of shade right under the jaw over a lighter neck)
      ao.push((S.beard ? 0.16 + 0.5 * smooth(1.455, 1.505, y) : smooth(1.455, 1.515, y) * 0.95) * smooth(-0.7, 0.3, cs));
    }
  }
  const row = seg + 1;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * row + i;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aHead", new THREE.Float32BufferAttribute(head, 1));
  g.setAttribute("aAo", new THREE.Float32BufferAttribute(ao, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  weldSeam(g, seg, rows);
  return g;
}

// Face units -> chest space (rest pose).
export function headToChest(p) {
  return [HEAD.centre[0] + p[0] * HEAD.scale, HEAD.centre[1] + p[1] * HEAD.scale, HEAD.centre[2] + p[2] * HEAD.scale];
}
