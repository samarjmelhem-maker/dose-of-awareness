// Eyes: eyeballs with a painted iris and catchlights, a soft shadow shell under the
// upper lid, the upper lash line with lashes, and the brows. Lashes and brows are
// built on the sculpted skin, so they follow the lids and the brow movements.

import * as THREE from "../../vendor/three/three.module.min.js";
import { smoothstep, lerp, keyed, rng, DEG } from "./math.js";
import { F, zeroParams, surfFront, surfFrontN } from "./face-sculpt.js";

function paintIris(look, size) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  const c = size / 2;
  // white of the eye, a little warmer and darker toward the edge
  const sg = g.createRadialGradient(c, c, size * 0.12, c, c, size * 0.5);
  sg.addColorStop(0, "#f7f3ee");
  sg.addColorStop(0.55, "#f1e9e2");
  sg.addColorStop(0.8, "#e4d0c8");
  sg.addColorStop(1, "#cfa9a0");
  g.fillStyle = sg;
  g.fillRect(0, 0, size, size);

  const ir = (F.irisR / (2 * F.eyeR)) * size;
  // soft dark ring where the iris meets the white
  const lg = g.createRadialGradient(c, c, ir * 0.9, c, c, ir * 1.12);
  lg.addColorStop(0, "rgba(30,14,8,0.9)");
  lg.addColorStop(1, "rgba(30,14,8,0)");
  g.fillStyle = lg;
  g.beginPath();
  g.arc(c, c, ir * 1.12, 0, Math.PI * 2);
  g.fill();

  g.save();
  g.beginPath();
  g.arc(c, c, ir, 0, Math.PI * 2);
  g.clip();
  const ig = g.createRadialGradient(c, c, ir * 0.3, c, c, ir);
  ig.addColorStop(0, look.irisInner);
  ig.addColorStop(0.55, look.iris);
  ig.addColorStop(0.86, look.irisDeep);
  ig.addColorStop(1, "#150a06");
  g.fillStyle = ig;
  g.fillRect(c - ir, c - ir, ir * 2, ir * 2);
  // fibres
  const rnd = rng(77);
  for (let i = 0; i < 220; i++) {
    const a = rnd() * Math.PI * 2;
    const r0 = ir * (0.4 + rnd() * 0.12);
    const r1 = ir * (0.7 + rnd() * 0.28);
    const light = rnd() > 0.45;
    g.strokeStyle = light ? `rgba(206,140,72,${0.1 + rnd() * 0.2})` : `rgba(26,12,6,${0.12 + rnd() * 0.2})`;
    g.lineWidth = Math.max(1, size / 380) * (0.6 + rnd());
    g.beginPath();
    g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    g.lineTo(c + Math.cos(a + (rnd() - 0.5) * 0.08) * r1, c + Math.sin(a + (rnd() - 0.5) * 0.08) * r1);
    g.stroke();
  }
  // warm glow in the lower half, as if light passes through
  const gg = g.createRadialGradient(c + ir * 0.12, c + ir * 0.5, 0, c + ir * 0.1, c + ir * 0.45, ir * 0.62);
  gg.addColorStop(0, "rgba(228,150,70,0.62)");
  gg.addColorStop(0.6, "rgba(200,120,56,0.22)");
  gg.addColorStop(1, "rgba(200,120,56,0)");
  g.fillStyle = gg;
  g.fillRect(c - ir, c - ir, ir * 2, ir * 2);
  // shade from the upper lid
  const tg = g.createLinearGradient(0, c - ir, 0, c + ir * 0.1);
  tg.addColorStop(0, "rgba(10,4,2,0.75)");
  tg.addColorStop(1, "rgba(10,4,2,0)");
  g.fillStyle = tg;
  g.fillRect(c - ir, c - ir, ir * 2, ir * 1.2);
  g.restore();

  // pupil
  const pg = g.createRadialGradient(c, c, ir * 0.3, c, c, ir * 0.46);
  pg.addColorStop(0, "rgba(6,3,2,1)");
  pg.addColorStop(0.8, "rgba(6,3,2,0.96)");
  pg.addColorStop(1, "rgba(6,3,2,0)");
  g.fillStyle = pg;
  g.beginPath();
  g.arc(c, c, ir * 0.46, 0, Math.PI * 2);
  g.fill();

  // catchlights: a main one up and to the side of the key light, a small echo opposite
  const spot = (x, y, r, a) => {
    const hg = g.createRadialGradient(x, y, 0, x, y, r);
    hg.addColorStop(0, `rgba(255,255,255,${a})`);
    hg.addColorStop(0.6, `rgba(255,255,255,${a * 0.9})`);
    hg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = hg;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  spot(c - ir * 0.36, c - ir * 0.4, ir * 0.27, 1);
  spot(c + ir * 0.4, c + ir * 0.46, ir * 0.11, 0.75);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function paintLidShade(size) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  // v = 0.5 is the eye centre; the upper lid edge sits near v = 0.7
  const top = g.createLinearGradient(0, size * 0.2, 0, size * 0.56);
  top.addColorStop(0, "rgba(38,16,12,0.72)");
  top.addColorStop(0.45, "rgba(38,16,12,0.4)");
  top.addColorStop(1, "rgba(38,16,12,0)");
  g.fillStyle = top;
  g.fillRect(0, 0, size, size);
  const bot = g.createLinearGradient(0, size * 0.9, 0, size * 0.6);
  bot.addColorStop(0, "rgba(60,26,22,0.4)");
  bot.addColorStop(1, "rgba(60,26,22,0)");
  g.fillStyle = bot;
  g.fillRect(0, size * 0.5, size, size * 0.5);
  for (const x of [0.02, 0.98]) {
    const sg = g.createRadialGradient(size * x, size * 0.5, 0, size * x, size * 0.5, size * 0.3);
    sg.addColorStop(0, "rgba(60,26,22,0.5)");
    sg.addColorStop(1, "rgba(60,26,22,0)");
    g.fillStyle = sg;
    g.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function eyeballGeometry(R) {
  const rings = 18;
  const segs = 32;
  const pos = [];
  const uv = [];
  const idx = [];
  for (let r = 0; r <= rings; r++) {
    const a = (r / rings) * 108 * DEG;
    for (let s = 0; s <= segs; s++) {
      const phi = (s / segs) * Math.PI * 2;
      const x = R * Math.sin(a) * Math.cos(phi);
      const y = R * Math.sin(a) * Math.sin(phi);
      pos.push(x, y, R * Math.cos(a));
      uv.push(0.5 + x / (2 * R), 0.5 + y / (2 * R));
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * (segs + 1) + s;
      const b = a + 1;
      const c = a + segs + 2;
      const d = a + segs + 1;
      idx.push(a, d, c, a, c, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function gridIndex(cols, rows) {
  const idx = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      idx.push(a, d, e, a, e, b);
    }
  }
  return idx;
}

function withMorphs(evaluate, names, idx, extra) {
  const base = evaluate(zeroParams());
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(base, 3));
  if (extra) for (const k of Object.keys(extra)) geo.setAttribute(k, extra[k]);
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const list = [];
  for (const name of names) {
    const P = zeroParams();
    P[name] = 1;
    const p = evaluate(P);
    for (let i = 0; i < p.length; i++) p[i] -= base[i];
    const a = new THREE.BufferAttribute(p, 3);
    a.name = name;
    list.push(a);
  }
  geo.morphAttributes.position = list;
  geo.morphTargetsRelative = true;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0.5), 1.6);
  return geo;
}

// ------------------------------------------------------------------ lashes
function buildLashes(sgn, mat) {
  const K = 30;
  const rows = 4;
  const p = [0, 0, 0];
  const blinkName = sgn > 0 ? "blinkL" : "blinkR";
  const evaluate = (P) => {
    const out = new Float32Array((K + 1) * rows * 3);
    const blink = P[blinkName];
    const cx = sgn * F.eyeX;
    const cy = F.eyeY + F.eyeCy;
    for (let k = 0; k <= K; k++) {
      const q = -1 + (2.34 * k) / K;
      const taper = smoothstep(-1.0, -0.7, q) * (1 - smoothstep(1.02, 1.34, q));
      const x0 = sgn * (F.eyeX + q * F.eyeHW);
      const y0 = F.eyeY + (q > 1 ? (q - 1) * 0.07 : 0);
      const wl = (0.012 + 0.016 * smoothstep(-0.3, 1.0, q)) * (0.25 + 0.75 * taper);
      const len = (0.014 + 0.062 * smoothstep(-0.8, 0.95, q)) * taper;
      for (let r = 0; r < rows; r++) {
        surfFront(x0, r === 0 ? y0 + wl : y0, 1, 1, P, p);
        let nx = p[0] - cx;
        let ny = p[1] - cy;
        let nz = p[2] - F.eyeZ;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
        let px = p[0] + nx * 0.006;
        let py = p[1] + ny * 0.006;
        let pz = p[2] + nz * 0.006;
        if (r >= 2) {
          const up = lerp(0.5, -0.45, blink);
          const side = sgn * 0.4 * Math.max(0, q);
          const f = r === 2 ? 0.55 : 1;
          px += (nx * 0.78 + side) * len * f;
          py += (ny * 0.78 + up * (r === 3 ? 1.35 : 0.8)) * len * f;
          pz += nz * 0.78 * len * f;
        }
        const o = (r * (K + 1) + k) * 3;
        out[o] = px;
        out[o + 1] = py;
        out[o + 2] = pz;
      }
    }
    return out;
  };
  const geo = withMorphs(evaluate, [blinkName, "eyeWide", "squint"], gridIndex(K + 1, rows));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "lashes";
  return mesh;
}

// ------------------------------------------------------------------ brows
const browY = keyed([
  [0.15, 0.3],
  [0.3, 0.348],
  [0.45, 0.39],
  [0.575, 0.408],
  [0.69, 0.385],
  [0.81, 0.318],
]);
const browH = keyed([
  [0, 0.02],
  [0.1, 0.036],
  [0.4, 0.035],
  [0.7, 0.024],
  [1, 0.005],
]);

function paintBrow() {
  const w = 256;
  const h = 64;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d");
  g.clearRect(0, 0, w, h);
  // soft body
  const body = g.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, "rgba(255,255,255,0)");
  body.addColorStop(0.3, "rgba(255,255,255,0.9)");
  body.addColorStop(0.7, "rgba(255,255,255,0.95)");
  body.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = body;
  g.fillRect(0, 0, w, h);
  // fade the inner end
  g.globalCompositeOperation = "destination-in";
  const ends = g.createLinearGradient(0, 0, w, 0);
  ends.addColorStop(0, "rgba(0,0,0,0)");
  ends.addColorStop(0.1, "rgba(0,0,0,0.85)");
  ends.addColorStop(0.2, "rgba(0,0,0,1)");
  ends.addColorStop(0.96, "rgba(0,0,0,1)");
  ends.addColorStop(1, "rgba(0,0,0,0.3)");
  g.fillStyle = ends;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  // fine hair strokes
  const rnd = rng(5);
  for (let i = 0; i < 150; i++) {
    const x = rnd() * w;
    const y = h * (0.2 + rnd() * 0.6);
    const tilt = lerp(-0.9, 0.25, x / w);
    g.strokeStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "150,150,150"},${0.25 + rnd() * 0.3})`;
    g.lineWidth = 1 + rnd();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 12, y + tilt * 9);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBrow(sgn, mat) {
  const K = 26;
  const rows = 5;
  const p = [0, 0, 0];
  const n = [0, 0, 0];
  const uv = new Float32Array((K + 1) * rows * 2);
  const evaluate = (P) => {
    const out = new Float32Array((K + 1) * rows * 3);
    for (let k = 0; k <= K; k++) {
      const u = k / K;
      const ax = lerp(0.155, 0.81, u);
      const yc = browY(ax);
      const hh = browH(u);
      for (let r = 0; r < rows; r++) {
        const v = -1 + (2 * r) / (rows - 1);
        surfFrontN(sgn * ax, yc + v * hh, P, p, n);
        const off = 0.004 + 0.011 * (1 - v * v);
        const o = (r * (K + 1) + k) * 3;
        out[o] = p[0] + n[0] * off;
        out[o + 1] = p[1] + n[1] * off;
        out[o + 2] = p[2] + n[2] * off;
        uv[(r * (K + 1) + k) * 2] = u;
        uv[(r * (K + 1) + k) * 2 + 1] = (v + 1) / 2;
      }
    }
    return out;
  };
  const idx = gridIndex(K + 1, rows);
  const geo = withMorphs(evaluate, ["browUp", "browDown", "browSad", "blinkL", "blinkR"], idx, {
    uv: new THREE.BufferAttribute(uv, 2),
  });
  if (sgn > 0) {
    // this side is built clockwise: flip the winding so the front faces out
    const ix = geo.getIndex().array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "brow";
  mesh.renderOrder = 3;
  return mesh;
}

// ------------------------------------------------------------------ assembly
export function buildEyes(look, mats, quality) {
  const group = new THREE.Group();
  const irisTex = paintIris(look, quality === "low" ? 256 : 512);
  const shadeTex = paintLidShade(128);
  const ballGeo = eyeballGeometry(F.eyeR);
  const ballMat = mats.eye({ map: irisTex });
  const shadeMat = new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false });
  const lashMat = mats.lash();
  const browTex = paintBrow();
  const browMat = mats.brow({ map: browTex });

  const balls = [];
  const morphMeshes = [];
  for (const sgn of [1, -1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sgn * F.eyeX, F.eyeY + F.eyeCy, F.eyeZ);
    const ball = new THREE.Mesh(ballGeo, ballMat);
    pivot.add(ball);
    group.add(pivot);
    balls.push(ball);
    const shade = new THREE.Mesh(ballGeo, shadeMat);
    shade.scale.setScalar(1.012);
    shade.position.copy(pivot.position);
    shade.renderOrder = 2;
    group.add(shade);

    const lashes = buildLashes(sgn, lashMat);
    group.add(lashes);
    morphMeshes.push(lashes);
    const brow = buildBrow(sgn, browMat);
    group.add(brow);
    morphMeshes.push(brow);
  }

  return {
    group,
    morphMeshes,
    // gaze in radians: yaw to the character's left is positive, pitch up is positive
    setGaze(yaw, pitch) {
      // the eyes converge a little, which reads as attention
      balls[0].rotation.set(-pitch, yaw - 0.035, 0);
      balls[1].rotation.set(-pitch, yaw + 0.035, 0);
    },
    dispose() {
      irisTex.dispose();
      shadeTex.dispose();
      browTex.dispose();
      ballGeo.dispose();
    },
  };
}
