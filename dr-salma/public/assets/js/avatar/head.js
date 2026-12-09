// Builds the head mesh from the sculpt: one continuous skin with real openings
// for the mouth and both eyes, the moving shapes as morph targets, the painted
// skin map (blush, lip colour, soft shadows), ears and the inside of the mouth.

import * as THREE from "../../vendor/three/three.module.min.js";
import { smoothstep, DEG } from "./math.js";
import {
  F,
  MORPHS,
  zeroParams,
  basePoint,
  sculpt,
  lipInner,
  lidRim,
  lipUpperH,
  lipLowerH,
  HEAD_TOP,
  HEAD_BOTTOM,
} from "./face-sculpt.js";

const COLS = 140;
const UV_W = 2.3;
const UV_H = 3.1;
const UV_Y0 = -1.55;

function buildColumns(n) {
  const half = n / 2;
  const samples = 4000;
  const cdf = new Float64Array(samples + 1);
  for (let i = 1; i <= samples; i++) {
    const th = ((i - 0.5) / samples) * Math.PI;
    const dens = 1 + 5.6 * (1 - smoothstep(46 * DEG, 90 * DEG, th));
    cdf[i] = cdf[i - 1] + dens;
  }
  const total = cdf[samples];
  const out = new Float64Array(n);
  let j = 0;
  for (let k = 0; k <= half; k++) {
    const target = (k / half) * total;
    while (j < samples && cdf[j + 1] < target) j++;
    const f = cdf[j + 1] > cdf[j] ? (target - cdf[j]) / (cdf[j + 1] - cdf[j]) : 0;
    const th = ((j + f) / samples) * Math.PI;
    if (k < half) out[half + k] = th;
    if (k > 0 && k < half) out[half - k] = -th;
    if (k === half) out[0] = Math.PI;
  }
  return out;
}

function buildRows() {
  const my = F.mouthY;
  const seg = [
    [HEAD_TOP - 0.004, 0.75, 9],
    [0.75, 0.48, 7],
    [0.48, 0.0, 27],
    [0.0, -0.26, 15],
    [-0.26, my + 0.115, 27],
    [my + 0.115, my, 9],
    [my, my - 0.135, 10],
    [my - 0.135, -1.15, 7],
    [-1.15, HEAD_BOTTOM + 0.002, 12],
  ];
  const ys = [];
  for (const [a, b, n] of seg) {
    for (let i = 0; i < n; i++) ys.push(a + ((b - a) * i) / n);
  }
  ys.push(seg[seg.length - 1][1]);
  return ys;
}

function computeNormals(pos, index, out) {
  out.fill(0);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3;
    const b = index[i + 1] * 3;
    const c = index[i + 2] * 3;
    const e1x = pos[b] - pos[a];
    const e1y = pos[b + 1] - pos[a + 1];
    const e1z = pos[b + 2] - pos[a + 2];
    const e2x = pos[c] - pos[a];
    const e2y = pos[c + 1] - pos[a + 1];
    const e2z = pos[c + 2] - pos[a + 2];
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    out[a] += nx;
    out[a + 1] += ny;
    out[a + 2] += nz;
    out[b] += nx;
    out[b + 1] += ny;
    out[b + 2] += nz;
    out[c] += nx;
    out[c + 1] += ny;
    out[c + 2] += nz;
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1;
    out[i] /= l;
    out[i + 1] /= l;
    out[i + 2] /= l;
  }
  return out;
}

// ------------------------------------------------------------------ skin map
function paintSkin(look, size) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  const X = (x) => (x / UV_W + 0.5) * size;
  const Y = (y) => (1 - (y - UV_Y0) / UV_H) * size;
  const S = (d) => (d / UV_W) * size;

  g.fillStyle = look.skin;
  g.fillRect(0, 0, size, size);

  const blob = (x, y, rx, ry, rgba, steps = 1) => {
    g.save();
    g.translate(X(x), Y(y));
    g.scale(1, ry / rx);
    const r = S(rx);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, `rgba(${rgba[0]},${rgba[1]},${rgba[2]},${rgba[3]})`);
    grad.addColorStop(0.55, `rgba(${rgba[0]},${rgba[1]},${rgba[2]},${rgba[3] * 0.45})`);
    grad.addColorStop(1, `rgba(${rgba[0]},${rgba[1]},${rgba[2]},0)`);
    g.fillStyle = grad;
    for (let i = 0; i < steps; i++) g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };

  // gentle light centre of the face, warmer edges
  blob(0, 0.55, 0.55, 0.4, [255, 236, 214, 0.16]);
  blob(0, -0.2, 0.14, 0.4, [255, 238, 220, 0.14]);
  blob(0, -1.22, 0.2, 0.12, [255, 232, 214, 0.12]);
  for (const sx of [-1, 1]) {
    blob(sx * 0.98, -0.3, 0.4, 0.9, [176, 108, 80, 0.2]);
    // blush
    blob(sx * 0.56, -0.37, 0.3, 0.2, [232, 106, 106, 0.3]);
    blob(sx * 0.6, -0.33, 0.17, 0.12, [236, 110, 110, 0.16]);
    // soft warm shadow in the eye socket and on the lid
    blob(sx * 0.41, 0.1, 0.3, 0.14, [136, 78, 58, 0.26]);
    blob(sx * 0.5, 0.045, 0.2, 0.06, [110, 58, 46, 0.22]);
    blob(sx * 0.17, 0.02, 0.07, 0.12, [140, 84, 66, 0.2]);
    blob(sx * 0.41, -0.07, 0.24, 0.05, [150, 92, 76, 0.14]);
    // under the brow a little light
    blob(sx * 0.5, 0.27, 0.16, 0.04, [255, 232, 210, 0.14]);
    // nostril shade and wing crease
    blob(sx * 0.068, -0.603, 0.04, 0.024, [86, 36, 32, 0.6]);
    blob(sx * 0.17, -0.55, 0.035, 0.06, [170, 100, 80, 0.16]);
    // brow underlay so the brows look rooted
    blob(sx * 0.46, 0.39, 0.3, 0.04, [70, 44, 32, 0.22]);
  }
  blob(0, -0.47, 0.1, 0.08, [236, 130, 118, 0.12]);
  blob(0, -0.655, 0.12, 0.035, [150, 84, 66, 0.2]);
  blob(0, -1.06, 0.2, 0.04, [150, 86, 68, 0.2]);

  // hairline: skin deepens to the hair colour so no bare edge shows
  const hg = g.createLinearGradient(0, Y(1.3), 0, Y(0.9));
  hg.addColorStop(0, "rgba(52,32,24,0.95)");
  hg.addColorStop(0.6, "rgba(70,44,32,0.45)");
  hg.addColorStop(1, "rgba(90,56,40,0)");
  g.fillStyle = hg;
  g.fillRect(0, 0, size, Y(0.9));

  // lips
  const lipPath = () => {
    g.beginPath();
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const s = -1 + (2 * i) / n;
      const px = X(s * F.mouthHW);
      const py = Y(F.mouthY + lipUpperH(s));
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    for (let i = n; i >= 0; i--) {
      const s = -1 + (2 * i) / n;
      g.lineTo(X(s * F.mouthHW), Y(F.mouthY - lipLowerH(s)));
    }
    g.closePath();
  };
  g.save();
  g.lineJoin = "round";
  for (let i = 5; i >= 1; i--) {
    lipPath();
    g.strokeStyle = look.lips;
    g.globalAlpha = 0.11;
    g.lineWidth = S(0.008) * i;
    g.stroke();
  }
  g.globalAlpha = 1;
  lipPath();
  g.save();
  g.clip();
  const lg = g.createLinearGradient(0, Y(F.mouthY + F.lipUp), 0, Y(F.mouthY - F.lipLo));
  lg.addColorStop(0, look.lipsDeep);
  lg.addColorStop(0.36, look.lips);
  lg.addColorStop(0.44, look.lipsDeep);
  lg.addColorStop(0.7, look.lips);
  lg.addColorStop(1, look.lips);
  g.fillStyle = lg;
  g.fillRect(X(-0.4), Y(F.mouthY + 0.15), S(0.8), S(0.32));
  // soft light in the middle of the lower lip, deeper corners
  blob(0, F.mouthY - 0.055, 0.12, 0.04, [255, 206, 200, 0.3]);
  blob(-F.mouthHW, F.mouthY, 0.07, 0.06, [120, 40, 52, 0.4]);
  blob(F.mouthHW, F.mouthY, 0.07, 0.06, [120, 40, 52, 0.4]);
  g.restore();
  g.restore();

  // upper lash line painted on the lid (base layout: the opening is the row y = 0)
  for (const sx of [-1, 1]) {
    g.beginPath();
    const n = 30;
    for (let i = 0; i <= n; i++) {
      const q = -1 + (2.25 * i) / n;
      const px = X(sx * (F.eyeX + q * F.eyeHW));
      const py = Y(0.008 + (q > 1 ? (q - 1) * 0.02 : 0));
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokeStyle = "rgba(34,18,14,0.85)";
    g.lineWidth = S(0.017);
    g.lineCap = "round";
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function paintRoughness(size) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  const X = (x) => (x / UV_W + 0.5) * size;
  const Y = (y) => (1 - (y - UV_Y0) / UV_H) * size;
  // the roughness map multiplies the material roughness (green channel)
  g.fillStyle = "rgb(255,255,255)";
  g.fillRect(0, 0, size, size);
  g.beginPath();
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const s = -1 + (2 * i) / n;
    const px = X(s * F.mouthHW);
    const py = Y(F.mouthY + lipUpperH(s));
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  for (let i = n; i >= 0; i--) {
    const s = -1 + (2 * i) / n;
    g.lineTo(X(s * F.mouthHW), Y(F.mouthY - lipLowerH(s)));
  }
  g.closePath();
  g.fillStyle = "rgb(120,120,120)";
  g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// ------------------------------------------------------------------ head skin
export function buildHead(look, mats, quality) {
  const thetas = buildColumns(COLS);
  const N = COLS;
  const half = N / 2;
  const ys = buildRows();
  const M = ys.length;
  const tmp = [0, 0, 0];

  const rowOf = (y) => {
    let best = 0;
    for (let i = 1; i < M; i++) if (Math.abs(ys[i] - y) < Math.abs(ys[best] - y)) best = i;
    return best;
  };
  const im = rowOf(F.mouthY);
  const ie = rowOf(F.eyeY);
  F.mouthY = ys[im];

  // snap the corners of the openings to grid columns
  const nearestCol = (y, x) => {
    let best = half;
    let bd = 1e9;
    for (let k = 0; k < half; k++) {
      const d = Math.abs(basePoint(thetas[half + k], y, tmp)[0] - x);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  };
  const km = nearestCol(ys[im], F.mouthHW);
  F.mouthHW = basePoint(thetas[half + km], ys[im], tmp)[0];
  const ki = nearestCol(ys[ie], F.eyeX - F.eyeHW);
  const ko = nearestCol(ys[ie], F.eyeX + F.eyeHW);
  const xi = basePoint(thetas[half + ki], ys[ie], tmp)[0];
  const xo = basePoint(thetas[half + ko], ys[ie], tmp)[0];
  F.eyeX = (xi + xo) / 2;
  F.eyeHW = (xo - xi) / 2;

  // --- vertex table
  const bx = [];
  const by = [];
  const bz = [];
  const mS = [];
  const eS = [];
  for (let i = 0; i < M; i++) {
    for (let j = 0; j < N; j++) {
      basePoint(thetas[j], ys[i], tmp);
      bx.push(tmp[0]);
      by.push(tmp[1]);
      bz.push(tmp[2]);
      mS.push(1);
      eS.push(1);
    }
  }
  const id = (i, j) => i * N + (((j % N) + N) % N);
  const dup = new Map(); // "row:col" -> index of the lower copy
  const addDup = (i, j, isMouth) => {
    const src = id(i, j);
    const k = bx.length;
    bx.push(bx[src]);
    by.push(by[src]);
    bz.push(bz[src]);
    mS.push(isMouth ? -1 : 1);
    eS.push(isMouth ? 1 : -1);
    dup.set(i + ":" + j, k);
  };
  for (let j = half - km + 1; j <= half + km - 1; j++) addDup(im, j, true);
  for (let j = half + ki + 1; j <= half + ko - 1; j++) addDup(ie, j, false);
  for (let j = half - ko + 1; j <= half - ki - 1; j++) addDup(ie, j, false);
  const lower = (i, j) => {
    const d = dup.get(i + ":" + j);
    return d === undefined ? id(i, j) : d;
  };
  const mainCount = bx.length;

  // --- derived strips (inner lips, lid rims)
  const derived = []; // {kind, parent, level, upper, v}
  const strips = []; // {rows:[[idx...]], want:[x,y,z]}
  const addStrip = (parents, kind, levels, upper, vOf, want) => {
    const rows = [parents];
    for (let l = 1; l <= levels; l++) {
      const row = [];
      for (let c = 0; c < parents.length; c++) {
        row.push(mainCount + derived.length);
        derived.push({ kind, parent: parents[c], level: l, upper, v: vOf(c) });
      }
      rows.push(row);
    }
    strips.push({ rows, want });
  };
  {
    const up = [];
    const lo = [];
    const sv = [];
    for (let j = half - km; j <= half + km; j++) {
      up.push(id(im, j));
      lo.push(lower(im, j));
      sv.push(bx[id(im, j)] / F.mouthHW);
    }
    addStrip(up, 1, 3, true, (c) => sv[c], [0, -1, 0.4]);
    addStrip(lo, 1, 3, false, (c) => sv[c], [0, 1, 0.4]);
  }
  for (const sgn of [1, -1]) {
    const up = [];
    const lo = [];
    const a = sgn > 0 ? half + ki : half - ko;
    const b = sgn > 0 ? half + ko : half - ki;
    for (let j = a; j <= b; j++) {
      up.push(id(ie, j));
      lo.push(lower(ie, j));
    }
    addStrip(up, 2, 2, true, () => sgn, [0, -1, 0.6]);
    addStrip(lo, 2, 2, false, () => sgn, [0, 1, 0.6]);
  }
  const count = mainCount + derived.length;

  // --- positions for a set of pose values
  const evaluate = (P) => {
    const pos = new Float32Array(count * 3);
    for (let v = 0; v < mainCount; v++) {
      sculpt(bx[v], by[v], bz[v], mS[v], eS[v], P, tmp);
      pos[v * 3] = tmp[0];
      pos[v * 3 + 1] = tmp[1];
      pos[v * 3 + 2] = tmp[2];
    }
    const edge = [0, 0, 0];
    for (let k = 0; k < derived.length; k++) {
      const d = derived[k];
      const p = d.parent * 3;
      edge[0] = pos[p];
      edge[1] = pos[p + 1];
      edge[2] = pos[p + 2];
      if (d.kind === 1) lipInner(edge, d.level, d.upper, d.v, tmp);
      else lidRim(edge, d.level, d.v, d.upper, tmp);
      const o = (mainCount + k) * 3;
      pos[o] = tmp[0];
      pos[o + 1] = tmp[1];
      pos[o + 2] = tmp[2];
    }
    return pos;
  };

  const zero = zeroParams();
  const basePos = evaluate(zero);

  // --- triangles
  const index = [];
  for (let i = 0; i < M - 1; i++) {
    const slitRow = i === im || i === ie;
    for (let j = 0; j < N; j++) {
      const a = slitRow ? lower(i, j) : id(i, j);
      const b = slitRow ? lower(i, (j + 1) % N) : id(i, j + 1);
      const c = id(i + 1, j + 1);
      const d = id(i + 1, j);
      index.push(a, d, c, a, c, b);
    }
  }
  const triNormalDot = (a, b, c, want) => {
    const ax = basePos[a * 3];
    const ay = basePos[a * 3 + 1];
    const az = basePos[a * 3 + 2];
    const e1x = basePos[b * 3] - ax;
    const e1y = basePos[b * 3 + 1] - ay;
    const e1z = basePos[b * 3 + 2] - az;
    const e2x = basePos[c * 3] - ax;
    const e2y = basePos[c * 3 + 1] - ay;
    const e2z = basePos[c * 3 + 2] - az;
    return (
      (e1y * e2z - e1z * e2y) * want[0] + (e1z * e2x - e1x * e2z) * want[1] + (e1x * e2y - e1y * e2x) * want[2]
    );
  };
  for (const st of strips) {
    const mid = Math.floor(st.rows[0].length / 2);
    const flip = triNormalDot(st.rows[0][mid], st.rows[1][mid], st.rows[1][mid + 1], st.want) < 0;
    for (let r = 0; r < st.rows.length - 1; r++) {
      for (let c = 0; c < st.rows[0].length - 1; c++) {
        const a = st.rows[r][c];
        const b = st.rows[r][c + 1];
        const cc = st.rows[r + 1][c + 1];
        const d = st.rows[r + 1][c];
        if (flip) index.push(a, cc, d, a, b, cc);
        else index.push(a, d, cc, a, cc, b);
      }
    }
  }

  // --- attributes
  const uv = new Float32Array(count * 2);
  const col = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) {
    const src = v < mainCount ? v : derived[v - mainCount].parent;
    uv[v * 2] = bx[src] / UV_W + 0.5;
    uv[v * 2 + 1] = (by[src] - UV_Y0) / UV_H;
    let r = 1;
    let g = 1;
    let b = 1;
    if (v >= mainCount) {
      const d = derived[v - mainCount];
      if (d.kind === 1) {
        const k = [1, 0.86, 0.62, 0.4][d.level];
        r = k;
        g = k * 0.82;
        b = k * 0.84;
      } else if (d.upper) {
        r = 0.2;
        g = 0.12;
        b = 0.1;
      } else {
        r = 0.98;
        g = 0.78;
        b = 0.75;
      }
    }
    col[v * 3] = r;
    col[v * 3 + 1] = g;
    col[v * 3 + 2] = b;
  }

  const idx = new Uint32Array(index);
  const baseNrm = computeNormals(basePos, idx, new Float32Array(count * 3));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(basePos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(baseNrm, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));

  const mPos = [];
  const mNrm = [];
  const scratch = new Float32Array(count * 3);
  for (const name of MORPHS) {
    const P = zeroParams();
    P[name] = 1;
    const p = evaluate(P);
    const n = computeNormals(p, idx, scratch);
    const dp = new Float32Array(count * 3);
    const dn = new Float32Array(count * 3);
    for (let i = 0; i < dp.length; i++) {
      dp[i] = p[i] - basePos[i];
      dn[i] = n[i] - baseNrm[i];
    }
    // points that do not move keep their exact normal
    for (let v = 0; v < count; v++) {
      const o = v * 3;
      if (dp[o] === 0 && dp[o + 1] === 0 && dp[o + 2] === 0 && Math.abs(dn[o]) + Math.abs(dn[o + 1]) + Math.abs(dn[o + 2]) < 1e-4) {
        dn[o] = dn[o + 1] = dn[o + 2] = 0;
      }
    }
    const pa = new THREE.BufferAttribute(dp, 3);
    pa.name = name;
    const na = new THREE.BufferAttribute(dn, 3);
    na.name = name;
    mPos.push(pa);
    mNrm.push(na);
  }
  geo.morphAttributes.position = mPos;
  geo.morphAttributes.normal = mNrm;
  geo.morphTargetsRelative = true;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -0.1), 1.9);
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(-1.2, -1.7, -1.5), new THREE.Vector3(1.2, 1.7, 1.5));

  const map = paintSkin(look, quality === "low" ? 512 : 1024);
  const rough = paintRoughness(256);
  const mat = mats.skin({ map, roughnessMap: rough, vertexColors: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "head";
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.add(mesh);

  // --- ears with pearl earrings
  for (const sgn of [1, -1]) {
    const ear = buildEar(sgn);
    const em = new THREE.Mesh(ear, mats.skinPlain());
    em.castShadow = true;
    em.receiveShadow = true;
    group.add(em);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 14), mats.pearl());
    pearl.position.set(sgn * 1.0, -0.52, -0.07);
    pearl.castShadow = true;
    group.add(pearl);
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), mats.metal());
    stud.position.set(sgn * 0.99, -0.455, -0.07);
    group.add(stud);
  }

  // --- inside of the mouth
  const mouth = buildMouthInterior(mats);
  group.add(mouth.group);

  return {
    group,
    mesh,
    morphIndex: mesh.morphTargetDictionary,
    setJaw(amount, tongueUp) {
      mouth.jaw.rotation.x = amount * F.jawMax;
      mouth.tongue.position.y = mouth.tongueY + tongueUp * 0.055;
      mouth.tongue.position.z = mouth.tongueZ + tongueUp * 0.05;
      mouth.tongue.rotation.x = -tongueUp * 0.5;
    },
    dispose() {
      geo.dispose();
      map.dispose();
      rough.dispose();
    },
  };
}

// ------------------------------------------------------------------ ear
function buildEar(sgn) {
  const rings = 9;
  const segs = 28;
  const pos = [];
  const idx = [];
  const C = [sgn * 0.955, -0.18, -0.1];
  const ang = 30 * DEG;
  const U = [sgn * Math.sin(ang), 0, -Math.cos(ang)];
  const V = [0, 0.975, -0.22];
  const Nn = [sgn * Math.cos(ang), 0.05, Math.sin(ang)];
  const rs = [0, 0.2, 0.4, 0.58, 0.74, 0.88, 0.97, 1.0, 0.93];
  const hs = [-0.02, -0.022, -0.005, 0.03, 0.012, 0.045, 0.045, 0.02, -0.03];
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const phi = (s / segs) * Math.PI * 2;
      const cu = Math.cos(phi);
      const sv = Math.sin(phi);
      // egg outline: fuller at the top, small lobe at the bottom, flat front edge
      const outline = (sv > 0 ? 1.0 : 0.86 + 0.14 * Math.abs(cu)) * (cu < 0 ? 0.82 : 1);
      const rr = rs[r] * outline;
      const u = rr * cu * 0.165 + 0.02;
      const v = rr * sv * 0.3;
      // the front of the ear melts into the head, the back stands off
      const lift = smoothstep(-0.9, 0.5, cu);
      const h = hs[r] * (0.35 + 0.65 * lift) + 0.012 * lift;
      pos.push(C[0] + U[0] * u + V[0] * v + Nn[0] * h, C[1] + U[1] * u + V[1] * v + Nn[1] * h, C[2] + U[2] * u + V[2] * v + Nn[2] * h);
    }
  }
  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * segs + s;
      const b = r * segs + ((s + 1) % segs);
      const c = (r + 1) * segs + ((s + 1) % segs);
      const d = (r + 1) * segs + s;
      if (sgn > 0) idx.push(a, b, c, a, c, d);
      else idx.push(a, c, b, a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ------------------------------------------------------------------ teeth, tongue
function teethArc(yTop, yBottom, zc, rx, rz, round) {
  const segs = 22;
  const pos = [];
  const idx = [];
  const prof = [
    [0, yTop],
    [0.012, (yTop + yBottom) / 2],
    [0.008, yBottom + round],
    [-0.012, yBottom],
    [-0.04, yBottom + round * 1.5],
  ];
  for (let i = 0; i <= segs; i++) {
    const a = (-78 + (156 * i) / segs) * DEG;
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    for (const [off, y] of prof) {
      pos.push((rx + off) * nx, y, zc + (rz + off) * nz);
    }
  }
  const pn = prof.length;
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < pn - 1; k++) {
      const a = i * pn + k;
      const b = (i + 1) * pn + k;
      const c = (i + 1) * pn + k + 1;
      const d = i * pn + k + 1;
      idx.push(a, d, c, a, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildMouthInterior(mats) {
  const group = new THREE.Group();
  const my = F.mouthY;
  const cavity = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 14),
    new THREE.MeshBasicMaterial({ color: 0x35090f, side: THREE.BackSide })
  );
  cavity.scale.set(0.34, 0.3, 0.32);
  cavity.position.set(0, my - 0.06, 0.56);
  group.add(cavity);

  const teethMat = mats.teeth();
  const upper = new THREE.Mesh(teethArc(my + 0.1, my - 0.014, 0.5, 0.295, 0.4, 0.012), teethMat);
  group.add(upper);

  const jaw = new THREE.Group();
  jaw.position.set(0, F.jawY, F.jawZ);
  group.add(jaw);
  const lowerT = new THREE.Mesh(teethArc(my - 0.13, my - 0.04, 0.5, 0.275, 0.375, -0.012), teethMat);
  lowerT.position.set(0, -F.jawY, -F.jawZ);
  jaw.add(lowerT);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mats.tongue());
  tongue.scale.set(0.19, 0.05, 0.24);
  const tongueY = my - 0.085 - F.jawY;
  const tongueZ = 0.6 - F.jawZ;
  tongue.position.set(0, tongueY, tongueZ);
  jaw.add(tongue);
  return { group, jaw, tongue, tongueY, tongueZ };
}
