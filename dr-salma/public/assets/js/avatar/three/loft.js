// Lofted volumes: a smooth spine with an oval cross-section that changes along its length.
// Used for hair locks, the collar, the stethoscope tube and similar sculpted forms.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { spline, clamp } from "./util.js";

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// points: [{ p:[x,y,z], w, h, out:[x,y,z] }]  w = half width, h = half thickness,
// out = the direction the thickness points (away from the body). Options:
//  rings, seg      resolution along and around
//  capStart/capEnd length (0..0.5 of t) over which the ends round off to a point
//  power           cross-section shape (1 = oval, < 1 = fuller, squarer)
//  attr(p, t)      optional: returns { head, sway } per vertex
//  wave(t)         optional sideways ripple added along the width axis
export function loftSpine(points, o = {}) {
  const rings = o.rings || 28;
  const seg = o.seg || 12;
  const capS = o.capStart ?? 0.08;
  const capE = o.capEnd ?? 0.14;
  const power = o.power || 1;
  const ctrl = points.map((q) => {
    const out = norm(q.out || [0, 0, 1]);
    return [q.p[0], q.p[1], q.p[2], q.w, q.h ?? q.w, out[0], out[1], out[2]];
  });
  const count = (rings + 1) * (seg + 1);
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const tan = new Float32Array(count * 3);
  const head = new Float32Array(count);
  const sway = new Float32Array(count);
  let n = 0;
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const c = spline(ctrl, t);
    const c0 = spline(ctrl, clamp(t - 0.01));
    const c2 = spline(ctrl, clamp(t + 0.01));
    const tg = norm(sub(c2, c0));
    let out = norm([c[5], c[6], c[7]]);
    out = norm(sub(out, tg.map((v) => v * dot(out, tg))));
    const side = norm(cross(tg, out));
    // rounded ends
    let cap = 1;
    if (capS > 0 && t < capS) cap *= Math.sqrt(1 - Math.pow(1 - t / capS, 2));
    if (capE > 0 && t > 1 - capE) cap *= Math.sqrt(Math.max(1 - Math.pow((t - (1 - capE)) / capE, 2), 0));
    const w = Math.max(c[3] * cap, 1e-5);
    const h = Math.max(c[4] * cap, 1e-5);
    const wv = o.wave ? o.wave(t) : 0;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.pow(Math.abs(ca), power) * w + wv;
      const ey = Math.sign(sa) * Math.pow(Math.abs(sa), power) * h;
      const x = c[0] + side[0] * ex + out[0] * ey;
      const y = c[1] + side[1] * ex + out[1] * ey;
      const z = c[2] + side[2] * ex + out[2] * ey;
      pos[n * 3] = x;
      pos[n * 3 + 1] = y;
      pos[n * 3 + 2] = z;
      uv[n * 2] = i / seg;
      uv[n * 2 + 1] = t;
      tan[n * 3] = tg[0];
      tan[n * 3 + 1] = tg[1];
      tan[n * 3 + 2] = tg[2];
      if (o.attr) {
        const at = o.attr([x, y, z], t);
        head[n] = at.head || 0;
        sway[n] = at.sway || 0;
      }
      n++;
    }
  }
  const idx = [];
  const row = seg + 1;
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * row + i;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("aTan", new THREE.BufferAttribute(tan, 3));
  g.setAttribute("aHead", new THREE.BufferAttribute(head, 1));
  g.setAttribute("aSway", new THREE.BufferAttribute(sway, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  // close the seam of each ring smoothly
  const nrm = g.attributes.normal;
  for (let j = 0; j <= rings; j++) {
    const a = j * row;
    const b = a + seg;
    const v = norm([nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)]);
    nrm.setXYZ(a, v[0], v[1], v[2]);
    nrm.setXYZ(b, v[0], v[1], v[2]);
  }
  return g;
}

// Join several geometries that share the same attributes into one (one draw call).
export function mergeGeometries(list, names = ["position", "normal", "uv", "aTan", "aHead", "aSway"]) {
  let total = 0;
  let totalIdx = 0;
  for (const g of list) {
    total += g.attributes.position.count;
    totalIdx += g.index.count;
  }
  const out = new THREE.BufferGeometry();
  for (const name of names) {
    const size = list[0].attributes[name] ? list[0].attributes[name].itemSize : name === "uv" ? 2 : name === "aHead" || name === "aSway" ? 1 : 3;
    const arr = new Float32Array(total * size);
    let off = 0;
    for (const g of list) {
      const a = g.attributes[name];
      if (a) arr.set(a.array, off);
      off += g.attributes.position.count * size;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  const idx = new Uint32Array(totalIdx);
  let io = 0;
  let vo = 0;
  for (const g of list) {
    const src = g.index.array;
    for (let i = 0; i < src.length; i++) idx[io + i] = src[i] + vo;
    io += src.length;
    vo += g.attributes.position.count;
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
