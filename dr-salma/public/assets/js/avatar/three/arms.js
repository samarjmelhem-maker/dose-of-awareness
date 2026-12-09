// Arms and hands. Each arm is a shoulder, an elbow and a wrist placed by a small two-bone
// solver: a gesture only says where the hand should be, which way the fingers point and which
// way the palm faces. Hands have a palm, four three-jointed fingers and a thumb.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { smooth, gauss, clamp, hex, mixHex } from "./util.js";
import { softMat } from "./shading.js";
import { SHOULDER } from "./body.js";
import { WOMAN } from "./build.js";

export const ARM = { upper: 0.262, fore: 0.236 };
const DOWN = new THREE.Vector3(0, -1, 0);
const HAND_SIZE = 0.88;

// A rounded limb along -Y: radius r0 at the joint (y = 0), r1 at the far end (y = -len).
function limb(r0, r1, len, seg = 20, bulge = 0) {
  const pts = [];
  const C = 8;
  for (let i = 0; i <= C; i++) {
    const a = (-90 + (90 * i) / C) * (Math.PI / 180);
    pts.push(new THREE.Vector2(Math.max(r1 * Math.cos(a), 0.0001), -len + r1 * Math.sin(a)));
  }
  const M = 10;
  for (let i = 1; i < M; i++) {
    const t = i / M;
    const r = r1 + (r0 - r1) * t + bulge * Math.sin(Math.PI * t);
    pts.push(new THREE.Vector2(r, -len * (1 - t)));
  }
  for (let i = 0; i <= C; i++) {
    const a = ((90 * i) / C) * (Math.PI / 180);
    pts.push(new THREE.Vector2(Math.max(r0 * Math.cos(a), 0.0001), r0 * Math.sin(a)));
  }
  return new THREE.LatheGeometry(pts, seg);
}

function palmGeometry() {
  const g = new THREE.SphereGeometry(1, 26, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const narrow = 0.74 + 0.26 * smooth(-1, 0.1, y);
    const px = Math.sign(x) * Math.pow(Math.abs(x), 0.6) * 0.0385 * narrow;
    const py = 0.047 + Math.sign(y) * Math.pow(Math.abs(y), y > 0 ? 0.5 : 0.7) * 0.05;
    let pz = z * 0.0128;
    // the cushion at the base of the thumb, and a flatter back of the hand
    if (z > 0) pz += 0.0035 * gauss(px + 0.02, py - 0.03, 0.016, 0.022);
    p.setXYZ(i, px, py, pz);
  }
  g.computeVertexNormals();
  return g;
}

const FINGERS = [
  { base: [-0.0262, 0.086, 0], len: 0.066, rz: 0.075, r: 1 },
  { base: [-0.0088, 0.09, 0], len: 0.073, rz: 0.015, r: 1.02 },
  { base: [0.0085, 0.0875, 0], len: 0.067, rz: -0.05, r: 0.97 },
  { base: [0.0248, 0.079, 0], len: 0.053, rz: -0.13, r: 0.86 },
];
const PH = [0.46, 0.3, 0.24];
const PR = [0.0087, 0.0079, 0.007, 0.006];

// Named hand shapes: how far each finger is curled (index, middle, ring, little), the thumb,
// and how far the fingers fan apart.
export const HAND_SHAPES = {
  relaxed: { curl: [0.22, 0.28, 0.34, 0.4], thumb: 0.25, spread: 0.5 },
  open: { curl: [0.03, 0.02, 0.04, 0.08], thumb: 0.0, spread: 1 },
  soft: { curl: [0.1, 0.13, 0.17, 0.22], thumb: 0.1, spread: 0.8 },
  flat: { curl: [0.0, 0.0, 0.0, 0.02], thumb: 0.05, spread: 0.3 },
  fist: { curl: [1, 1, 1, 1], thumb: 0.85, spread: 0.2 },
  point: { curl: [0.0, 0.95, 1, 1], thumb: 0.9, spread: 0.3 },
  two: { curl: [0.0, 0.0, 1, 1], thumb: 0.9, spread: 1 },
  three: { curl: [0.0, 0.0, 0.02, 1], thumb: 0.95, spread: 0.9 },
  // the hand that lies on top at rest, and the one under it
  rest: { curl: [0.2, 0.25, 0.3, 0.36], thumb: 0.45, spread: 0 },
  under: { curl: [0.46, 0.5, 0.55, 0.6], thumb: 0.6, spread: 0 },
  // finger and thumb closed lightly on something thin
  pinch: { curl: [0.5, 0.55, 0.62, 0.7], thumb: 0.6, spread: 0.3 },
};

function buildHand(side, skinMat) {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.set(side * HAND_SIZE, HAND_SIZE, HAND_SIZE);
  root.add(inner);
  // the heel of the hand; the wrist itself belongs to the forearm, so that it bends there
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.0215, 16, 12), skinMat);
  heel.position.y = 0.006;
  heel.scale.set(1.1, 1, 0.7);
  inner.add(heel);
  inner.add(new THREE.Mesh(palmGeometry(), skinMat));
  const fingers = FINGERS.map((f) => {
    const joints = [];
    let parent = inner;
    let offset = f.base;
    for (let k = 0; k < 3; k++) {
      const j = new THREE.Group();
      j.position.set(offset[0], offset[1], offset[2]);
      const L = f.len * PH[k];
      const m = new THREE.Mesh(limb(PR[k] * f.r, PR[k + 1] * f.r, L, 10), skinMat);
      m.rotation.x = Math.PI; // the limb runs along -Y; fingers grow along +Y
      j.add(m);
      parent.add(j);
      joints.push(j);
      parent = j;
      offset = [0, L, 0];
    }
    return { joints, rz: f.rz };
  });
  // thumb
  const thumb = [];
  {
    let parent = inner;
    let offset = [-0.027, 0.03, 0.006];
    const lens = [0.031, 0.025, 0.02];
    const rad = [0.0116, 0.01, 0.0088, 0.0074];
    for (let k = 0; k < 3; k++) {
      const j = new THREE.Group();
      j.rotation.order = "ZXY";
      j.position.set(offset[0], offset[1], offset[2]);
      const m = new THREE.Mesh(limb(rad[k], rad[k + 1], lens[k], 10), skinMat);
      m.rotation.x = Math.PI;
      j.add(m);
      parent.add(j);
      thumb.push(j);
      parent = j;
      offset = [0, lens[k], 0];
    }
  }
  const cur = { curl: [0.25, 0.3, 0.35, 0.4], thumb: 0.25, spread: 0.5 };
  function apply() {
    for (let i = 0; i < 4; i++) {
      const c = cur.curl[i];
      const f = fingers[i];
      f.joints[0].rotation.set(c * 1.38, 0, f.rz * (0.35 + 1.25 * cur.spread) * (1 - 0.8 * c));
      f.joints[1].rotation.x = c * 1.7;
      f.joints[2].rotation.x = c * 1.05;
    }
    const t = cur.thumb;
    thumb[0].rotation.set(0.22 + 0.6 * t, -0.5 * t, 0.62 - 0.3 * t + 0.2 * (cur.spread - 0.5));
    thumb[1].rotation.set(0.55 * t, 0, -0.3 * t - 0.1);
    thumb[2].rotation.set(0.75 * t + 0.08, 0, -0.08);
  }
  apply();
  return {
    root,
    // move toward a named shape; rate is how fast (per second)
    ease(shape, k) {
      for (let i = 0; i < 4; i++) cur.curl[i] += (shape.curl[i] - cur.curl[i]) * k;
      cur.thumb += (shape.thumb - cur.thumb) * k;
      cur.spread += (shape.spread - cur.spread) * k;
      apply();
    },
  };
}

// side: +1 = her left arm (x > 0), -1 = her right arm.
// shape: the figure's measurements (see build.js): broader shoulders and thicker sleeves for him.
export function buildArm(side, look, mats, shape = WOMAN) {
  const group = new THREE.Group();
  const S = new THREE.Vector3(side * SHOULDER.x * shape.wide, SHOULDER.y, SHOULDER.z);
  const upper = new THREE.Group();
  upper.position.copy(S);
  // the sleeve of the upper arm: fuller at the shoulder, with the soft fullness of cloth
  upper.add(new THREE.Mesh(limb(0.0435, 0.0375, ARM.upper, 24, 0.0032), mats.coat));
  const fore = new THREE.Group();
  const sleeveLen = ARM.fore - 0.034;
  // the forearm narrows to the wrist; the cloth gathers a little at the elbow
  fore.add(new THREE.Mesh(limb(0.0385, 0.0305, sleeveLen, 24, 0.0022), mats.coat));
  const fold = new THREE.Mesh(new THREE.TorusGeometry(0.0366, 0.003, 8, 28), mats.coat);
  fold.rotation.x = Math.PI / 2;
  fold.position.y = -0.022;
  fold.scale.set(1, 1, 2.2);
  fore.add(fold);
  // the cuff: a turned-back band, wider than the sleeve, with a seam above it and the dark of
  // the opening below
  const cuffH = 0.03;
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.0345, 0.0352, cuffH, 26, 1, true), mats.cuff);
  cuff.position.y = -sleeveLen + cuffH * 0.5 - 0.008;
  fore.add(cuff);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0338, 0.0016, 6, 28), mats.seam);
  seam.rotation.x = Math.PI / 2;
  seam.position.y = cuff.position.y + cuffH * 0.5 + 0.0012;
  fore.add(seam);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0344, 0.0021, 8, 28), mats.cuff);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = cuff.position.y - cuffH * 0.5;
  fore.add(lip);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.0338, 26), mats.inside);
  inside.rotation.x = Math.PI / 2;
  inside.position.y = cuff.position.y - cuffH * 0.5 + 0.004;
  fore.add(inside);
  // the wrist shows between the cuff and the hand, slimmer than the hand, with a soft crease
  const wristLen = 0.056;
  const wrist = new THREE.Mesh(limb(0.0222, 0.0188, wristLen, 18, -0.0006), mats.skin);
  wrist.position.y = -(ARM.fore - wristLen);
  wrist.scale.z = 0.84;
  fore.add(wrist);
  const crease = new THREE.Mesh(new THREE.TorusGeometry(0.0186, 0.0011, 6, 22), mats.crease);
  crease.rotation.x = Math.PI / 2;
  crease.position.y = -ARM.fore + 0.006;
  crease.scale.set(1, 0.84, 1);
  fore.add(crease);
  const hand = buildHand(side, mats.skin);
  group.add(upper, fore, hand.root);
  if (shape.arm !== 1) {
    // thicker sleeves (not longer arms) and a larger hand
    for (const part of [upper, fore]) {
      const inner = new THREE.Group();
      inner.scale.set(shape.arm, 1, shape.arm);
      for (const kid of [...part.children]) inner.add(kid);
      part.add(inner);
    }
    hand.root.scale.setScalar(shape.arm);
  }

  const E = new THREE.Vector3();
  const W = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const vx = new THREE.Vector3();
  const vy = new THREE.Vector3();
  const vz = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const reach = ARM.upper + ARM.fore - 0.004;

  // pos, fingers, palm and poleHint are THREE.Vector3 in chest space.
  function solve(pos, fingersDir, palmDir, poleHint) {
    dir.copy(pos).sub(S);
    let d = dir.length();
    if (d < 1e-4) {
      dir.set(0, -1, 0);
      d = 1e-4;
    } else dir.multiplyScalar(1 / d);
    d = clamp(d, 0.08, reach);
    W.copy(S).addScaledVector(dir, d);
    const a = (ARM.upper * ARM.upper - ARM.fore * ARM.fore + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(ARM.upper * ARM.upper - a * a, 0));
    pole.copy(poleHint).addScaledVector(dir, -poleHint.dot(dir));
    if (pole.lengthSq() < 1e-6) pole.set(side, 0, -0.2);
    pole.normalize();
    E.copy(S).addScaledVector(dir, a).addScaledVector(pole, h);
    upper.quaternion.setFromUnitVectors(DOWN, tmp.copy(E).sub(S).normalize());
    fore.position.copy(E);
    fore.quaternion.setFromUnitVectors(DOWN, tmp.copy(W).sub(E).normalize());
    // the hand: y along the fingers, z out of the palm
    vy.copy(fingersDir).normalize();
    vz.copy(palmDir).addScaledVector(vy, -palmDir.dot(vy));
    if (vz.lengthSq() < 1e-6) vz.set(0, 0, 1);
    vz.normalize();
    vx.crossVectors(vy, vz);
    basis.makeBasis(vx, vy, vz);
    hand.root.quaternion.setFromRotationMatrix(basis);
    hand.root.position.copy(W);
  }
  return { group, solve, hand, shoulder: S, wrist: W };
}

export function armMaterials(look) {
  const coat = { color: look.coat, shade: "#c6d0e4", rim: "#ffffff", rimAmt: 0.25, band: 0.46, soft: 0.36, fill: 0.5, edge: 0.35 };
  return {
    coat: softMat(coat),
    cuff: softMat({ ...coat, double: true }),
    seam: softMat({ ...coat, color: mixHex(look.coatShade, look.coatLine, 0.75) }),
    inside: softMat({ color: mixHex(look.coatLine, look.steth, 0.3), shade: "#8f9bb4", double: true, fill: 0.2 }),
    crease: softMat({ color: mixHex(look.skin, look.skinShade, 0.8), shade: "#d9b3a2", fill: 0.4 }),
    skin: skinMaterial(look),
  };
}

// One skin shading for the head, neck, ears and hands, so that they match. The shade is the
// palette's own darker skin tone, expressed as a tint of the base tone.
export function skinMaterial(look, extra = {}) {
  const a = hex(look.skin);
  const b = hex(look.skinShade);
  const tint = a.map((v, i) => clamp((b[i] / v) * (i === 0 ? 1.0 : 0.94), 0, 1));
  const shade = "#" + tint.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
  return softMat({
    color: look.skin,
    shade,
    rim: "#ffe9d6",
    glow: "#ff8a5c",
    rimAmt: 0.28,
    rimPow: 3.0,
    band: 0.5,
    soft: 0.36,
    sss: 0.03,
    fill: 0.42,
    edge: 0.62,
    spec: 0.03,
    gloss: 18,
    ...extra,
  });
}
