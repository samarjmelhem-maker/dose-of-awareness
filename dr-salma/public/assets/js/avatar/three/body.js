// The upper body of a character: torso in a white coat over a teal top (Dr Salma) or over a
// shirt and tie (Dr Omar), lapels, collar, buttons, stethoscope and name badge. Sizes are
// metres in "chest space" (x to the character's left, y up, z toward the viewer). The coat
// front, what is worn under it and the skin of the neckline are painted on one canvas that is
// wrapped on the front of the torso; lapels and collar are raised geometry.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { keyed } from "../math.js";
import { smooth, gauss, rgba, mixHex, clamp } from "./util.js";
import { loftSpine } from "./loft.js";
import { softMat, canvasTexture } from "./shading.js";
import { WOMAN } from "./build.js";

// ---------------------------------------------------------------- torso shape
const CZ = -0.012;
const EXP = 0.86;
const halfW = keyed([
  [0.86, 0.138], [0.94, 0.128], [1.03, 0.108], [1.12, 0.111], [1.22, 0.122], [1.3, 0.127], [1.355, 0.128],
  [1.39, 0.122], [1.415, 0.108], [1.436, 0.092], [1.454, 0.076], [1.468, 0.062], [1.5, 0.03],
]);
const depthF = keyed([
  [0.86, 0.1], [0.94, 0.096], [1.03, 0.086], [1.12, 0.094], [1.2, 0.108], [1.25, 0.114], [1.31, 0.104],
  [1.37, 0.084], [1.41, 0.066], [1.44, 0.054], [1.468, 0.046], [1.5, 0.026],
]);
const depthB = keyed([
  [0.86, 0.1], [1.03, 0.084], [1.2, 0.09], [1.32, 0.094], [1.4, 0.086], [1.44, 0.07], [1.468, 0.056], [1.5, 0.03],
]);

export const SHOULDER = { x: 0.118, y: 1.378, z: -0.014 };
export const TORSO_TOP = 1.498;
export const TORSO_BOTTOM = 0.86;

// Height of the coat front over the point (x, y): the surface that lapels and buttons sit on.
export function torsoFront(x, y) {
  const a = halfW(y);
  const s = Math.pow(clamp(Math.abs(x) / a, 0, 0.985), 1 / EXP);
  const c = Math.sqrt(1 - s * s);
  return CZ + depthF(y) * Math.pow(c, EXP) + bust(x, y);
}
function bust(x, y) {
  return 0.013 * (gauss(x - 0.066, y - 1.25, 0.05, 0.05) + gauss(x + 0.066, y - 1.25, 0.05, 0.05));
}

// The texture covers this window of the chest, seen from the front.
const WIN = { x0: -0.24, x1: 0.24, y0: 0.86, y1: 1.5 };
const texU = (x) => (x - WIN.x0) / (WIN.x1 - WIN.x0);
const texV = (y) => (y - WIN.y0) / (WIN.y1 - WIN.y0);

function buildTorsoGeometry() {
  const NU = 84;
  const NV = 72;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= NV + 1; j++) {
    // more rows near the shoulders, where the outline turns quickly
    const t = Math.min(j / NV, 1);
    const tt = 1 - Math.pow(1 - t, 1.7);
    const y = TORSO_BOTTOM + (TORSO_TOP - TORSO_BOTTOM) * tt;
    const closing = j === NV + 1;
    const a = closing ? 0.002 : halfW(y);
    const bf = closing ? 0.002 : depthF(y);
    const bb = closing ? 0.002 : depthB(y);
    for (let i = 0; i <= NU; i++) {
      const th = (i / NU) * Math.PI * 2 - Math.PI; // 0 = front
      const sn = Math.sin(th);
      const cs = Math.cos(th);
      const x = a * Math.sign(sn) * Math.pow(Math.abs(sn), EXP);
      let z = CZ + (cs > 0 ? bf : bb) * Math.sign(cs) * Math.pow(Math.abs(cs), EXP);
      if (cs > 0 && !closing) z += bust(x, y) * smooth(0, 0.4, cs);
      pos.push(x, closing ? y + 0.004 : y, z);
      const back = cs < -0.12;
      uv.push(back ? (x > 0 ? 0.992 : 0.008) : texU(x), texV(y));
    }
  }
  const row = NU + 1;
  for (let j = 0; j <= NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * row + i;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  weld(g, NU, NV + 1);
  return g;
}

function weld(g, NU, rows) {
  const nrm = g.attributes.normal;
  const row = NU + 1;
  for (let j = 0; j <= rows; j++) {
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

// ---------------------------------------------------------------- lapels
// The opening of the coat: a V from the sides of the neck down to the first button.
const V_TOP = [0.058, 1.47];
const V_POINT = [0.0, 1.192];
const LAPEL_TOP = 1.446;

// Fold line (inner edge) and outer edge of the lapel on her left (x > 0), by height.
function lapelInner(y) {
  const t = (V_TOP[1] - y) / (V_TOP[1] - V_POINT[1]);
  return V_TOP[0] + (V_POINT[0] - V_TOP[0]) * t - 0.005 * Math.sin(Math.PI * clamp(t));
}
const LAPEL_OUTER = [
  [1.446, 0.064], [1.41, 0.088], [1.382, 0.098], [1.368, 0.074], [1.347, 0.102], [1.318, 0.089], [1.28, 0.064],
  [1.24, 0.038], [1.21, 0.014], [1.192, 0.002],
];
function lapelOuter(y) {
  const K = LAPEL_OUTER;
  for (let i = 0; i < K.length - 1; i++) {
    if (y <= K[i][0] && y >= K[i + 1][0]) {
      const u = (K[i][0] - y) / (K[i][0] - K[i + 1][0]);
      return K[i][1] + (K[i + 1][1] - K[i][1]) * u;
    }
  }
  return y > K[0][0] ? K[0][1] : K[K.length - 1][1];
}

function buildLapelGeometry(side) {
  const ys = new Set();
  const N = 54;
  for (let i = 0; i <= N; i++) ys.add(+(LAPEL_TOP + (V_POINT[1] - LAPEL_TOP) * (i / N)).toFixed(5));
  for (const k of LAPEL_OUTER) ys.add(k[0]);
  const rowsY = [...ys].sort((a, b) => b - a);
  const S = [-0.06, 0, 0.12, 0.3, 0.5, 0.7, 0.88, 1, 1.05];
  const pos = [];
  const ao = [];
  const idx = [];
  for (const y of rowsY) {
    const xi = lapelInner(y);
    const xo = Math.max(lapelOuter(y), xi + 0.003);
    const taper = smooth(V_POINT[1], V_POINT[1] + 0.05, y);
    for (const s of S) {
      const sc = clamp(s);
      const x = xi + (xo - xi) * s;
      const edge = s < 0 || s > 1;
      const lift = edge ? 0.0005 : (0.0052 + 0.0034 * Math.sin(Math.PI * sc)) * (0.55 + 0.45 * taper);
      const xx = Math.min(x, halfW(y) * 0.96);
      pos.push(side * xx, y, torsoFront(xx, y) + lift + (side > 0 ? 0.0012 : 0));
      ao.push(edge ? 0.5 : s === 1 || s === 0 ? 0.16 : 0);
    }
  }
  const row = S.length;
  for (let j = 0; j < rowsY.length - 1; j++) {
    for (let i = 0; i < row - 1; i++) {
      const a = j * row + i;
      if (side > 0) idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
      else idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aAo", new THREE.Float32BufferAttribute(ao, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The collar: a soft band that comes round the back of the neck and meets the lapels.
function buildCollarGeometry() {
  const pts = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const al = (-148 + (296 * i) / N) * (Math.PI / 180);
    const f = Math.abs(al) / (148 * (Math.PI / 180));
    const rx = 0.066 + 0.016 * f * f;
    const rz = 0.068;
    const x = rx * Math.sin(al);
    const z = CZ - 0.004 - rz * Math.cos(al);
    const y = 1.476 - 0.04 * f * f;
    pts.push({ p: [x, y, z], w: 0.017 + 0.007 * f, h: 0.0055, out: [Math.sin(al), 0.7 - 0.3 * f, -Math.cos(al)] });
  }
  return loftSpine(pts, { rings: 48, seg: 10, capStart: 0.03, capEnd: 0.03, power: 0.7 });
}

// ---------------------------------------------------------------- stethoscope
function buildStethoscope(look) {
  const group = new THREE.Group();
  const lift = 0.0125;
  const on = (x, y) => [x, y, torsoFront(x, y) + lift];
  const path = [
    on(-0.047, 1.178), on(-0.05, 1.23), on(-0.058, 1.3), on(-0.068, 1.37), [-0.074, 1.43, 0.034], [-0.074, 1.466, -0.004],
    [-0.052, 1.482, -0.06], [0, 1.486, -0.082], [0.052, 1.482, -0.06], [0.074, 1.466, -0.004], [0.074, 1.43, 0.034],
    on(0.068, 1.37), on(0.06, 1.3), on(0.054, 1.235),
  ];
  const tube = loftSpine(
    path.map((p) => ({ p, w: 0.0052, h: 0.0052, out: [p[0] * 4, 0.2, 1] })),
    { rings: 96, seg: 10, capStart: 0.01, capEnd: 0.01 }
  );
  const tubeMat = softMat({ color: look.steth, shade: "#6f7890", spec: 0.35, gloss: 30, rimAmt: 0.5, rim: "#9fb4d8", band: 0.42 });
  group.add(new THREE.Mesh(tube, tubeMat));
  const metal = softMat({ color: look.stethMetal, shade: "#8d99ad", spec: 0.9, gloss: 22, rimAmt: 0.6, band: 0.45 });
  // chest piece
  const cp = on(-0.046, 1.158);
  const piece = new THREE.Group();
  piece.position.set(cp[0], cp[1], cp[2] + 0.004);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.0215, 0.0235, 0.011, 28), metal);
  disc.rotation.x = Math.PI / 2;
  piece.add(disc);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.0125, 28), softMat({ color: "#eef2f7", shade: "#aab4c4", spec: 0.5, gloss: 12 }));
  face.rotation.x = Math.PI / 2;
  piece.add(face);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.02, 12), metal);
  stem.position.set(-0.001, 0.025, -0.001);
  piece.add(stem);
  piece.rotation.y = -0.22;
  group.add(piece);
  group.userData.piece = piece;
  // the two ear tubes at the other end
  const y0 = on(0.054, 1.235);
  for (const s of [-1, 1]) {
    const a = [y0[0], y0[1], y0[2]];
    const b = on(0.054 + s * 0.008, 1.2);
    const c = on(0.054 + s * 0.017, 1.158);
    const ear = loftSpine(
      [a, b, c].map((p) => ({ p, w: 0.0036, h: 0.0036, out: [0, 0, 1] })),
      { rings: 14, seg: 8, capStart: 0.02, capEnd: 0.02 }
    );
    group.add(new THREE.Mesh(ear, metal));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 12, 10), tubeMat);
    tip.position.set(c[0], c[1] - 0.004, c[2]);
    group.add(tip);
  }
  return group;
}

// ---------------------------------------------------------------- painted coat front
function paintTorso(look, shape = WOMAN) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 1024;
  const x = c.getContext("2d");
  x.fillStyle = look.coat;
  x.fillRect(0, 0, c.width, c.height);
  const k = c.width / (WIN.x1 - WIN.x0);
  x.setTransform(k, 0, 0, -k, -WIN.x0 * k, WIN.y1 * k);
  const blob = (bx, by, rx, ry, col, a) => {
    x.save();
    x.translate(bx, by);
    x.scale(rx, ry);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(0.6, rgba(col, a * 0.45));
    g.addColorStop(1, rgba(col, 0));
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 1, 0, Math.PI * 2);
    x.fill();
    x.restore();
  };
  // the sides of the coat turn into shade; the arms cast a soft shade on them
  for (const s of [-1, 1]) {
    const g = x.createLinearGradient(s * 0.07, 0, s * 0.135, 0);
    g.addColorStop(0, rgba(look.coatShade, 0));
    g.addColorStop(1, rgba(mixHex(look.coatShade, look.coatLine, 0.75), 0.95));
    x.fillStyle = g;
    x.fillRect(s > 0 ? 0.07 : -0.24, 0.86, 0.17, 0.5);
  }
  // soft folds of the coat
  blob(-0.085, 1.1, 0.03, 0.16, look.coatShade, 0.5);
  blob(0.09, 1.08, 0.03, 0.17, look.coatShade, 0.5);
  blob(0, 1.0, 0.16, 0.05, look.coatShade, 0.35);
  // the opening: her teal top, or his shirt and tie
  const open = () => {
    x.beginPath();
    x.moveTo(-V_TOP[0] - 0.03, 1.5);
    x.lineTo(-V_TOP[0], V_TOP[1]);
    x.lineTo(V_POINT[0], V_POINT[1]);
    x.lineTo(V_TOP[0], V_TOP[1]);
    x.lineTo(V_TOP[0] + 0.03, 1.5);
    x.closePath();
  };
  if (shape.chest === "tie") paintShirt(x, k, look, blob, open);
  else {
  x.save();
  open();
  x.clip();
  const tg = x.createLinearGradient(0, 1.4, 0, 1.19);
  tg.addColorStop(0, mixHex(look.top, "#ffffff", 0.06));
  tg.addColorStop(1, look.topShade);
  x.fillStyle = tg;
  x.fillRect(-0.2, 1.1, 0.4, 0.4);
  // shade from the lapels on the top, and a centre fold
  for (const s of [-1, 1]) {
    x.save();
    x.strokeStyle = rgba("#06383d", 0.42);
    x.lineWidth = 0.026;
    x.shadowColor = rgba("#06383d", 0.6);
    x.shadowBlur = 0.012 * k;
    x.beginPath();
    x.moveTo(s * V_TOP[0], V_TOP[1]);
    x.lineTo(V_POINT[0], V_POINT[1]);
    x.stroke();
    x.restore();
  }
  blob(0.004, 1.3, 0.012, 0.07, look.topShade, 0.3);
  // skin above the neckline (a soft scoop)
  const scoop = (dy) => {
    x.beginPath();
    x.moveTo(-0.11, 1.5);
    x.lineTo(-0.11, 1.452 + dy);
    x.bezierCurveTo(-0.07, 1.446 + dy, -0.046, 1.408 + dy, 0, 1.406 + dy);
    x.bezierCurveTo(0.046, 1.408 + dy, 0.07, 1.446 + dy, 0.11, 1.452 + dy);
    x.lineTo(0.11, 1.5);
    x.closePath();
  };
  scoop(0);
  x.fillStyle = look.skin;
  x.fill();
  x.save();
  scoop(0);
  x.clip();
  // the shade under the chin and the collar bones
  const sh = mixHex(look.skinShade, "#8a4a38", 0.3);
  blob(0, 1.49, 0.06, 0.03, sh, 0.18);
  blob(0, 1.42, 0.014, 0.012, sh, 0.2);
  for (const s of [-1, 1]) {
    x.save();
    x.lineCap = "round";
    x.strokeStyle = rgba(sh, 0.2);
    x.lineWidth = 0.007;
    x.shadowColor = rgba(sh, 0.4);
    x.shadowBlur = 0.008 * k;
    x.beginPath();
    x.moveTo(s * 0.014, 1.426);
    x.quadraticCurveTo(s * 0.04, 1.43, s * 0.066, 1.442);
    x.stroke();
    x.restore();
    blob(s * 0.04, 1.438, 0.028, 0.007, look.skinLight, 0.3);
  }
  x.restore();
  // the trim of the neckline
  x.save();
  x.strokeStyle = mixHex(look.topShade, "#000000", 0.15);
  x.lineWidth = 0.0045;
  x.beginPath();
  x.moveTo(-0.11, 1.452);
  x.bezierCurveTo(-0.07, 1.446, -0.046, 1.408, 0, 1.406);
  x.bezierCurveTo(0.046, 1.408, 0.07, 1.446, 0.11, 1.452);
  x.stroke();
  x.strokeStyle = rgba(mixHex(look.top, "#ffffff", 0.35), 0.5);
  x.lineWidth = 0.0016;
  x.beginPath();
  x.moveTo(-0.1, 1.444);
  x.bezierCurveTo(-0.068, 1.439, -0.046, 1.401, 0, 1.399);
  x.bezierCurveTo(0.046, 1.401, 0.068, 1.439, 0.1, 1.444);
  x.stroke();
  x.restore();
  x.restore();
  }
  // a soft shadow under each lapel, so the lapels read on the white coat
  for (const s of [-1, 1]) {
    x.save();
    x.strokeStyle = rgba(look.coatLine, 0.75);
    x.lineWidth = 0.008;
    x.lineJoin = "round";
    x.shadowColor = rgba(mixHex(look.coatLine, "#7f8ea8", 0.5), 0.9);
    x.shadowBlur = 0.009 * k;
    x.shadowOffsetY = 0.004 * k;
    x.beginPath();
    LAPEL_OUTER.forEach((q, i) => (i ? x.lineTo(s * (q[1] - 0.004), q[0]) : x.moveTo(s * (q[1] - 0.004), q[0])));
    x.stroke();
    x.restore();
  }
  // the front edge below the first button, with its shade
  x.save();
  x.strokeStyle = rgba(mixHex(look.coatLine, "#7f8ea8", 0.4), 0.95);
  x.lineWidth = 0.003;
  x.shadowColor = rgba("#8c9ab4", 0.8);
  x.shadowBlur = 0.008 * k;
  x.shadowOffsetX = -0.003 * k;
  x.beginPath();
  x.moveTo(0.003, V_POINT[1] + 0.004);
  x.quadraticCurveTo(0.007, 1.05, 0.004, 0.86);
  x.stroke();
  x.restore();
  // breast pocket (on her right, where the hair is tucked back)
  x.save();
  x.strokeStyle = rgba(mixHex(look.coatLine, "#7f8ea8", 0.35), 0.95);
  x.lineWidth = 0.0026;
  x.lineJoin = "round";
  x.shadowColor = rgba("#8c9ab4", 0.55);
  x.shadowBlur = 0.005 * k;
  x.shadowOffsetY = 0.002 * k;
  x.beginPath();
  x.moveTo(-0.108, 1.262);
  x.lineTo(-0.052, 1.257);
  x.lineTo(-0.054, 1.192);
  x.quadraticCurveTo(-0.082, 1.183, -0.106, 1.196);
  x.closePath();
  x.stroke();
  x.restore();
  return c;
}

// ---------------------------------------------------------------- his shirt and tie
// The shirt and the tie as painted in the opening of the coat (the knot and the collar band are
// raised geometry, see buildShirtAndTie).
const TIE_TOP = 1.452;
function paintShirt(x, k, look, blob, open) {
  x.save();
  open();
  x.clip();
  const sg = x.createLinearGradient(0, 1.5, 0, 1.19);
  sg.addColorStop(0, look.shirtLight);
  sg.addColorStop(0.35, look.shirt);
  sg.addColorStop(1, look.shirtShade);
  x.fillStyle = sg;
  x.fillRect(-0.2, 1.1, 0.4, 0.4);
  // shade from the lapels on the shirt
  for (const s of [-1, 1]) {
    x.save();
    x.strokeStyle = rgba(mixHex(look.shirtShade, "#2b4a78", 0.45), 0.4);
    x.lineWidth = 0.024;
    x.shadowColor = rgba(mixHex(look.shirtShade, "#2b4a78", 0.5), 0.6);
    x.shadowBlur = 0.012 * k;
    x.beginPath();
    x.moveTo(s * V_TOP[0], V_TOP[1]);
    x.lineTo(V_POINT[0], V_POINT[1]);
    x.stroke();
    x.restore();
  }
  // the collar leaves, closed at the knot, with the shade they cast
  for (const s of [-1, 1]) {
    const leaf = (dy) => {
      x.beginPath();
      x.moveTo(s * 0.062, 1.5 + dy);
      x.lineTo(s * 0.05, 1.47 + dy);
      x.quadraticCurveTo(s * 0.04, 1.44 + dy, s * 0.025, 1.41 + dy);
      x.lineTo(s * 0.004, TIE_TOP - 0.003 + dy);
      x.lineTo(s * 0.012, 1.5 + dy);
      x.closePath();
    };
    x.save();
    x.shadowColor = rgba(mixHex(look.shirtShade, "#2b4a78", 0.5), 0.75);
    x.shadowBlur = 0.01 * k;
    x.shadowOffsetY = -0.004 * k;
    leaf(0);
    const lg = x.createLinearGradient(s * 0.05, 1.49, s * 0.02, 1.41);
    lg.addColorStop(0, s < 0 ? look.shirtLight : mixHex(look.shirtLight, look.shirt, 0.5));
    lg.addColorStop(1, s < 0 ? mixHex(look.shirtLight, look.shirt, 0.4) : look.shirt);
    x.fillStyle = lg;
    x.fill();
    x.restore();
    x.save();
    leaf(0);
    x.strokeStyle = rgba(mixHex(look.shirtShade, look.coatLine, 0.4), 0.9);
    x.lineWidth = 0.0022;
    x.lineJoin = "round";
    x.stroke();
    x.restore();
  }
  // the tie: a blade that widens downward to a point, under the knot
  const blade = () => {
    x.beginPath();
    x.moveTo(-0.0085, TIE_TOP - 0.02);
    x.lineTo(0.0085, TIE_TOP - 0.02);
    x.lineTo(0.025, 1.215);
    x.lineTo(0, 1.19);
    x.lineTo(-0.025, 1.215);
    x.closePath();
  };
  x.save();
  x.shadowColor = rgba("#0b1530", 0.55);
  x.shadowBlur = 0.01 * k;
  x.shadowOffsetX = 0.003 * k;
  blade();
  const tg = x.createLinearGradient(-0.025, 0, 0.025, 0);
  tg.addColorStop(0, look.tieLight);
  tg.addColorStop(0.42, look.tie);
  tg.addColorStop(1, look.tieShade);
  x.fillStyle = tg;
  x.fill();
  x.restore();
  x.save();
  blade();
  x.clip();
  // a soft fold down the middle and a faint sheen on the silk
  x.strokeStyle = rgba(look.tieShade, 0.6);
  x.lineWidth = 0.003;
  x.beginPath();
  x.moveTo(0.001, TIE_TOP - 0.03);
  x.lineTo(0.003, 1.2);
  x.stroke();
  blob(-0.009, 1.36, 0.008, 0.07, look.tieLight, 0.45);
  blob(0, TIE_TOP - 0.024, 0.02, 0.01, "#0b1530", 0.5);
  x.restore();
  // the shade under the chin on the collar
  blob(0, 1.5, 0.05, 0.018, mixHex(look.shirtShade, "#2b4a78", 0.4), 0.3);
  x.restore();
}

// The raised parts of his shirt and tie: the collar band round the neck and the knot.
function buildShirtAndTie(look, shape) {
  const group = new THREE.Group();
  const shirtMat = softMat({ color: look.shirt, shade: "#7fa3cc", rim: "#ffffff", rimAmt: 0.25, band: 0.46, soft: 0.36, fill: 0.5, edge: 0.35 });
  const pts = [];
  const N = 14;
  const r = 0.046 * shape.neck;
  for (let i = 0; i <= N; i++) {
    const al = (-158 + (316 * i) / N) * (Math.PI / 180);
    const f = Math.abs(al) / (158 * (Math.PI / 180));
    const x = (r + 0.004 * f) * Math.sin(al);
    const z = -0.018 - r * 1.02 * Math.cos(al);
    const y = 1.493 - 0.026 * f * f;
    pts.push({ p: [x, y, z], w: 0.0125 + 0.002 * f, h: 0.0028, out: [Math.sin(al), 0.45, -Math.cos(al)] });
  }
  group.add(new THREE.Mesh(loftSpine(pts, { rings: 40, seg: 8, capStart: 0.02, capEnd: 0.02, power: 0.7 }), shirtMat));
  // the knot: a tapered block (a trapezoid seen from the front) that sits at the collar band
  const knotGeo = new THREE.SphereGeometry(1, 18, 14);
  const p = knotGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vy = p.getY(i);
    const taper = 0.55 + 0.45 * smooth(-1, 0.9, vy);
    const vx = p.getX(i);
    p.setXYZ(i, Math.sign(vx) * Math.pow(Math.abs(vx), 0.4) * 0.0122 * taper, Math.sign(vy) * Math.pow(Math.abs(vy), 0.55) * 0.0115, p.getZ(i) * 0.005);
  }
  knotGeo.computeVertexNormals();
  const knot = new THREE.Mesh(knotGeo, softMat({ color: look.tie, shade: "#3c4f7a", spec: 0.25, gloss: 26, rim: look.tieLight, rimAmt: 0.3, band: 0.44, soft: 0.3 }));
  const ky = TIE_TOP - 0.002;
  knot.position.set(0, ky, torsoFront(0, ky) + 0.004);
  knot.rotation.x = -0.25;
  group.add(knot);
  // the points of the collar come down and in over the sides of the knot
  for (const s of [-1, 1]) {
    const leaf = new THREE.Shape();
    leaf.moveTo(s * 0.0175, 1.468);
    leaf.lineTo(s * 0.046, 1.474);
    leaf.quadraticCurveTo(s * 0.04, 1.44, s * 0.025, 1.41);
    leaf.lineTo(s * 0.0075, 1.449);
    leaf.closePath();
    const g = new THREE.ShapeGeometry(leaf, 6);
    const lp = g.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const lx = lp.getX(i);
      const ly = lp.getY(i);
      lp.setZ(i, torsoFront(lx, ly) + 0.0042 + 0.0058 * smooth(0.03, 0.008, Math.abs(lx)));
    }
    // the mirrored outline runs the other way round: keep its front facing the viewer
    if (s < 0) g.index.array.reverse();
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, shirtMat);
    group.add(m);
  }
  return group;
}

// ---------------------------------------------------------------- badge
// big: the name fills more of the card (his badge, which is also drawn a little larger)
function paintBadge(look, lang, name = "د. سلمى", big = false) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 208;
  const x = c.getContext("2d");
  // the same card as in her drawn form: blue, her name in white, "AI" in a white pill
  const pill = (px, py, w, h) => {
    const r = h / 2;
    x.beginPath();
    x.moveTo(px + r, py);
    x.lineTo(px + w - r, py);
    x.arc(px + w - r, py + r, r, -Math.PI / 2, Math.PI / 2);
    x.lineTo(px + r, py + h);
    x.arc(px + r, py + r, r, Math.PI / 2, -Math.PI / 2);
    x.closePath();
    x.fill();
  };
  const draw = (family) => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = look.badge;
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = look.badgeText;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.direction = "rtl";
    if (big) {
      x.font = `700 92px ${family}`;
      x.fillText(name, c.width / 2, 70);
      pill(c.width / 2 - 54, 134, 108, 56);
      x.direction = "ltr";
      x.fillStyle = look.badge;
      x.font = `700 44px ${family}`;
      x.fillText("AI", c.width / 2, 164);
      return;
    }
    x.font = `700 70px ${family}`;
    x.fillText(name, c.width / 2, 66);
    pill(c.width / 2 - 66, 118, 132, 64);
    x.direction = "ltr";
    x.fillStyle = look.badge;
    x.font = `700 50px ${family}`;
    x.fillText("AI", c.width / 2, 152);
  };
  draw("system-ui, sans-serif");
  return { canvas: c, draw, lang, text: name };
}

// The app's own Arabic font is used for the badge when it can be loaded.
function loadBadgeFont(badge, texture, alive) {
  if (typeof FontFace === "undefined" || !document.fonts) return;
  try {
    const url = new URL("../../../fonts/alexandria-arabic.woff2", import.meta.url);
    const face = new FontFace("SalmaBadge", `url("${url.href}")`, { weight: "100 900" });
    face
      .load()
      .then((f) => {
        if (!alive()) return;
        document.fonts.add(f);
        badge.draw("SalmaBadge, system-ui, sans-serif");
        texture.needsUpdate = true;
      })
      .catch(() => {});
  } catch (e) {
    /* the plain font stays */
  }
}

// ---------------------------------------------------------------- assembly
export async function buildBody(look, { lang = "ar", alive = () => true, rest = null, shape = WOMAN } = {}) {
  const turn = async () => {
    if (rest) await rest();
  };
  const group = new THREE.Group();
  const torsoTex = canvasTexture(paintTorso(look, shape));
  await turn();
  const coatOpts = { color: look.coat, shade: "#c6d0e4", rim: "#ffffff", rimAmt: 0.25, band: 0.46, soft: 0.36, fill: 0.5, edge: 0.35 };
  const torsoGeo = buildTorsoGeometry();
  await turn();
  const torso = new THREE.Mesh(torsoGeo, softMat({ ...coatOpts, map: torsoTex }));
  group.add(torso);
  const lapels = [buildLapelGeometry(1), buildLapelGeometry(-1), buildCollarGeometry()];
  await turn();
  const coatMat = softMat(coatOpts);
  for (const g of lapels) group.add(new THREE.Mesh(g, coatMat));
  // buttons
  const btnMat = softMat({ color: mixHex(look.coat, look.coatLine, 0.55), shade: "#aab6cc", spec: 0.3, gloss: 20 });
  const btnGeo = new THREE.SphereGeometry(0.0085, 16, 10);
  for (const y of [1.168, 1.068, 0.968]) {
    const b = new THREE.Mesh(btnGeo, btnMat);
    b.position.set(-0.007, y, torsoFront(-0.007, y) + 0.0012);
    b.scale.set(1, 1, 0.34);
    group.add(b);
  }
  await turn();
  const steth = buildStethoscope(look);
  group.add(steth);
  await turn();
  // badge on the breast pocket
  const big = shape.figure === "man";
  const badge = paintBadge(look, lang, shape.badge ? shape.badge.name : undefined, big);
  const badgeTex = canvasTexture(badge.canvas);
  const bx = -0.087;
  const by = 1.236;
  const bz = torsoFront(bx, by);
  const slope = (torsoFront(bx + 0.01, by) - torsoFront(bx - 0.01, by)) / 0.02;
  const card = new THREE.Group();
  card.position.set(bx, by, bz + 0.0045);
  card.rotation.y = -Math.atan(slope);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.057, 0.037, 0.003), softMat({ color: look.badge, shade: "#8fa3c4" }));
  card.add(plate);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.0562, 0.0362), softMat({ map: badgeTex, flat: true }));
  front.position.z = 0.0017;
  card.add(front);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.004), softMat({ color: look.stethMetal, shade: "#8d99ad", spec: 0.8, gloss: 20 }));
  clip.position.set(0, 0.0222, 0.001);
  card.add(clip);
  group.add(card);
  loadBadgeFont(badge, badgeTex, alive);
  let tie = null;
  if (shape.chest === "tie") {
    tie = buildShirtAndTie(look, shape);
    group.add(tie);
  }
  // his badge is a little larger, so that his name reads on a phone
  if (big) card.scale.set(1.35, 1.35, 1);
  // broader shoulders and chest: the whole coat is a little wider; the badge keeps its shape
  if (shape.wide !== 1) {
    group.scale.x = shape.wide;
    card.scale.x = card.scale.x / shape.wide;
  }
  return { group, torso, steth, stethPiece: steth.userData.piece, card, tie, badgeText: badge.text };
}
