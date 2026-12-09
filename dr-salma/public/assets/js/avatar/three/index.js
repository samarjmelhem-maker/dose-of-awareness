// The 3D form of Dr Salma. One transparent canvas that fills its container; the character is
// built in code (no model file is needed) and drawn with soft stylised shading.
//
//   const form = await createThree(container, { look, quality, reducedMotion, lang });
//
// The promise rejects when 3D drawing is not available, so that the drawn 2D form can be used.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { mergeLook } from "../look.js";
import { clamp, lerp, smooth } from "./util.js";
import { buildCharacter } from "./character.js";
import { createMotion } from "./motion.js";

const FOV = 21;
// What the stage shows, in metres of the figure: from the waist up on a roomy stage,
// closer (bust) on a small one.
const WIDE = { y0: 1.0, y1: 1.85, half: 0.36 };
const NEAR = { y0: 1.2, y1: 1.835, half: 0.3 };

function canDraw3d() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) {
    return false;
  }
}

export async function createThree(container, { look, quality = "auto", reducedMotion = false, lang = "ar", modelUrl } = {}) {
  void modelUrl; // the built-in character is always used
  if (!container || !canDraw3d()) throw new Error("3D drawing is not available");
  const colours = mergeLook(look);
  const small = Math.min(window.innerWidth || 800, window.innerHeight || 800) < 520;
  const q = quality === "auto" ? (small && (navigator.hardwareConcurrency || 4) <= 4 ? "low" : "high") : quality;

  const el = document.createElement("div");
  el.className = "s3d";
  Object.assign(el.style, { position: "absolute", inset: "0", overflow: "hidden", background: "transparent" });
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { display: "block", width: "100%", height: "100%" });
  canvas.setAttribute("aria-hidden", "true");
  el.appendChild(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  } catch (e) {
    throw new Error("3D drawing is not available");
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const maxRatio = q === "low" ? 1.5 : 2;

  let alive = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20);
  // The painted face is redrawn while she speaks; its size follows the stage so that a small
  // stage does not pay for detail nobody can see.
  const stagePx = Math.max(container.clientWidth || 0, container.clientHeight || 0) * Math.min(window.devicePixelRatio || 1, maxRatio);
  const faceSize = q === "low" ? 512 : stagePx > 1100 ? 1024 : 768;
  const ch = buildCharacter(colours, { quality: q, faceSize, lang, alive: () => alive });
  scene.add(ch.root);
  const motion = createMotion(ch, { reducedMotion });
  container.appendChild(el);

  let w = 0;
  let h = 0;
  let running = false;
  let raf = 0;
  let last = 0;
  let lost = false;
  let fade = 1;

  function resize() {
    if (!alive) return;
    const cw = Math.max(1, Math.round(el.clientWidth || container.clientWidth || 320));
    const chh = Math.max(1, Math.round(el.clientHeight || container.clientHeight || 320));
    w = cw;
    h = chh;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio));
    renderer.setSize(w, h, false);
    // closer on a small stage
    const k = smooth(540, 320, Math.min(w, h * 1.15));
    const y0 = lerp(WIDE.y0, NEAR.y0, k);
    const y1 = lerp(WIDE.y1, NEAR.y1, k);
    const half = lerp(WIDE.half, NEAR.half, k);
    const aspect = w / h;
    const tan = Math.tan((FOV * Math.PI) / 360);
    const dist = Math.max((y1 - y0) / (2 * tan), half / (tan * aspect));
    // she always stands on the bottom edge of the stage; spare room goes above her head
    const cy = y0 + dist * tan;
    camera.aspect = aspect;
    camera.position.set(0, cy + 0.01, dist);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
    if (!running) draw();
  }

  function draw() {
    if (!alive || lost) return;
    renderer.render(scene, camera);
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.1);
    last = now;
    motion.update(dt);
    if (motion.entering) {
      const f = clamp(motion.enterTime / 0.55);
      if (f !== fade) {
        fade = f;
        el.style.opacity = String(f);
      }
    } else if (fade !== 1) {
      fade = 1;
      el.style.opacity = "1";
    }
    draw();
  }

  function resume() {
    if (!alive || running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // Stops drawing. With { release: true } the memory held on the graphics chip is given back
  // as well; everything is sent again by the next resume().
  function pause(opts) {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (opts && opts.release) release();
  }

  function release() {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        for (const key in o.material.uniforms) {
          const val = o.material.uniforms[key].value;
          if (val && val.isTexture) val.dispose();
        }
        o.material.dispose();
      }
    });
    renderer.renderLists.dispose();
  }

  function onLost(e) {
    e.preventDefault();
    lost = true;
    // forget everything that was held on the graphics chip; it is sent again after the return
    release();
  }
  function onRestored() {
    lost = false;
    ch.faceTex.needsUpdate = true;
    if (!running) draw();
  }
  canvas.addEventListener("webglcontextlost", onLost, false);
  canvas.addEventListener("webglcontextrestored", onRestored, false);

  let ro = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => resize());
    ro.observe(el);
  }

  function destroy() {
    if (!alive) return;
    pause();
    alive = false;
    if (ro) ro.disconnect();
    canvas.removeEventListener("webglcontextlost", onLost, false);
    canvas.removeEventListener("webglcontextrestored", onRestored, false);
    release();
    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch (e) {
      /* already gone */
    }
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  function snapshot() {
    if (!alive || lost) return null;
    try {
      draw();
      return canvas.toDataURL("image/png");
    } catch (e) {
      return null;
    }
  }

  // Where her head is on the stage, as fractions of the container (y from the top).
  const corner = new THREE.Vector3();
  function headBox() {
    ch.root.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    let x0 = 1;
    let x1 = -1;
    let y0 = 1;
    let y1 = -1;
    // the outline of hair and face: side to side, the top of the hair, the chin
    for (const p of [[-0.95, 0, 0], [0.95, 0, 0], [0, 1.15, 0], [0, -1.2, 0.3], [0, 0, 1.1]]) {
      corner.set(p[0], p[1], p[2]);
      ch.skull.localToWorld(corner).project(camera);
      x0 = Math.min(x0, corner.x);
      x1 = Math.max(x1, corner.x);
      y0 = Math.min(y0, corner.y);
      y1 = Math.max(y1, corner.y);
    }
    return { x: (x0 + 1) / 2, y: (1 - y1) / 2, w: (x1 - x0) / 2, h: (y1 - y0) / 2 };
  }

  function entrance() {
    if (!alive) return Promise.resolve();
    fade = 0;
    el.style.opacity = "0";
    const p = motion.entrance();
    if (!running) resume();
    return p;
  }

  resize();
  motion.update(0.016);
  draw();
  resume();

  return {
    el,
    setState: (s) => motion.setState(s),
    gesture: (name) => motion.gesture(name),
    setExpression: (name) => motion.setExpression(name),
    lookAt: (x, y) => motion.lookAt(x, y),
    setMouth: (weights) => motion.setMouth(weights),
    setEnergy: (v) => motion.setEnergy(v),
    entrance,
    resize,
    pause,
    resume,
    destroy,
    snapshot,
    headBox,
    // for the test bench: turn the figure (radians), hold the eyes still, run the clock forward
    turn: (a) => motion.setTurn(a),
    still: (on) => motion.setStill(on),
    advance(seconds) {
      const n = Math.max(1, Math.round(seconds * 60));
      for (let i = 0; i < n; i++) motion.update(1 / 60);
      draw();
    },
    get isPaused() {
      return !running;
    },
  };
}
