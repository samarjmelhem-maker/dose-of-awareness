// The 3D form of a character (Dr Salma or Dr Omar). One transparent canvas that fills its
// container; the character is built in code (no model file is needed) and drawn with soft
// stylised shading.
//
//   const form = await createThree(container, { character, look, quality, reducedMotion, lang, onFrame });
//
// The promise rejects when 3D drawing is not available, so that the drawn 2D form can be used.
// She is put together in short turns (a few milliseconds each), so that the page stays
// responsive while she is prepared behind her drawn form. onFrame(ms) is told the time between
// two drawn pictures, so that the caller can judge how well this device keeps up.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { mergeLook } from "../look.js";
import { clamp, lerp, smooth, makePacer } from "./util.js";
import { buildCharacter } from "./character.js";
import { createMotion } from "./motion.js";

const FOV = 21;
// What the stage shows, in metres of the figure: from the waist up on a roomy stage,
// closer (bust) on a small one.
const WIDE = { y0: 0.94, y1: 1.85, half: 0.36 };
const NEAR = { y0: 1.2, y1: 1.835, half: 0.3 };

function canDraw3d() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) {
    return false;
  }
}

export async function createThree(container, { look, character = "salma", quality = "auto", reducedMotion = false, lang = "ar", modelUrl, onFrame = null, onLost: tellLost = null, sliceMs = 8 } = {}) {
  void modelUrl; // the built-in character is always used
  if (!container || !canDraw3d()) throw new Error("3D drawing is not available");
  const colours = mergeLook(look);
  const small = Math.min(window.innerWidth || 800, window.innerHeight || 800) < 520;
  const q = quality === "auto" ? (small && (navigator.hardwareConcurrency || 4) <= 4 ? "low" : "high") : quality;
  const rest = makePacer(sliceMs);
  const t0 = performance.now();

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
  let ratioCap = maxRatio; // lowered when the device does not keep up
  let fpsCap = 0; // 0 = as fast as the screen; 30 = every other picture

  let alive = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20);
  await rest(true);
  if (!alive) throw new Error("the figure was removed while it was being made");
  // The painted face is redrawn while she speaks; its size follows the stage so that a small
  // stage does not pay for detail nobody can see.
  const stagePx = Math.max(container.clientWidth || 0, container.clientHeight || 0) * Math.min(window.devicePixelRatio || 1, maxRatio);
  const faceSize = q === "low" ? 512 : stagePx > 1100 ? 1024 : 768;
  const ch = await buildCharacter(colours, { quality: q, faceSize, lang, alive: () => alive, rest, character });
  scene.add(ch.root);
  const motion = createMotion(ch, { reducedMotion });
  container.appendChild(el);

  let w = 0;
  let h = 0;
  let sizedRatio = 0;
  let running = false;
  let raf = 0;
  let last = 0;
  let lastDraw = 0;
  let skipTell = 0;
  let lost = false;
  let fade = 1;

  function resize() {
    if (!alive) return;
    const cw = Math.max(1, Math.round(el.clientWidth || container.clientWidth || 320));
    const chh = Math.max(1, Math.round(el.clientHeight || container.clientHeight || 320));
    const ratio = Math.min(window.devicePixelRatio || 1, ratioCap);
    // nothing changed: the drawing surface is kept (setting its size again would empty it)
    if (cw === w && chh === h && ratio === sizedRatio) return;
    w = cw;
    h = chh;
    sizedRatio = ratio;
    renderer.setPixelRatio(ratio);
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
    if (!running && ready) draw();
  }

  function draw() {
    if (!alive || lost) return;
    renderer.render(scene, camera);
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    // on a device that does not keep up, every other picture is left out (30 a second)
    if (fpsCap && now - lastDraw < 1000 / fpsCap - 4) return;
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
    // the first pictures after a start or a return carry the cost of sending everything to the
    // graphics chip; they say nothing about how the device keeps up
    if (onFrame && lastDraw) {
      if (skipTell > 0) skipTell--;
      else onFrame(now - lastDraw);
    }
    lastDraw = now;
  }

  function resume() {
    if (!alive || running) return;
    running = true;
    released = false;
    last = performance.now();
    lastDraw = 0;
    skipTell = 8;
    raf = requestAnimationFrame(frame);
  }

  // Stops drawing. With { release: true } the memory held on the graphics chip is given back
  // as well; everything is sent again by the next resume().
  let released = false;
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
    released = true;
  }

  function onLost(e) {
    e.preventDefault();
    lost = true;
    // forget everything that was held on the graphics chip; it is sent again after the return
    release();
    if (tellLost) tellLost();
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
    for (const p of [[-0.93, 0, 0], [0.93, 0, 0], [0, ch.shape.headTop, 0], [0, ch.shape.chinLow, 0.3], [0, 0, 1.1]]) {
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

  // How hard the device is asked to work: ratio = the most screen pixels drawn per page pixel,
  // fps = 30 to draw every other picture (0 = every one).
  function setQuality(o = {}) {
    if (o.ratio > 0) ratioCap = Math.min(maxRatio, Math.max(0.75, +o.ratio));
    if (o.fps !== undefined) fpsCap = o.fps > 0 ? +o.fps : 0;
    skipTell = Math.max(skipTell, 4);
    resize();
  }

  // ---- the first sending to the graphics chip, also in short turns: the programs are made
  // without waiting for them, then one part of her after the other is drawn once (unseen)
  let ready = false;
  // Waits, without holding the page, until the graphics chip has finished what it was sent; a
  // chip that is still busy when her first picture is shown would hold the whole page instead.
  async function chipDone(limit = 2500) {
    const gl = renderer.getContext();
    if (!gl || typeof gl.fenceSync !== "function") return;
    let sync = null;
    try {
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    } catch (e) {
      return;
    }
    const t = performance.now();
    while (alive && !lost && sync && performance.now() - t < limit) {
      await new Promise((r) => setTimeout(r, 10));
      let state = gl.TIMEOUT_EXPIRED;
      try {
        state = gl.clientWaitSync(sync, 0, 0);
      } catch (e) {
        break;
      }
      if (state !== gl.TIMEOUT_EXPIRED) break;
    }
    try {
      gl.deleteSync(sync);
    } catch (e) {
      /* the drawing surface has gone */
    }
  }
  el.style.visibility = "hidden";
  await rest(true);
  resize();
  await rest(true);
  motion.update(0.016);
  await rest(true);
  // the drawing programs, one part of her at a time
  if (typeof renderer.compileAsync === "function") {
    for (const part of ch.parts) {
      if (!alive || lost) break;
      try {
        await rest.wait(renderer.compileAsync(part, camera, scene));
      } catch (e) {
        /* the programs are then made by the first picture */
      }
    }
  }
  await rest(true);
  if (alive && !lost) {
    for (const tex of ch.textures) {
      if (!alive) break;
      try {
        renderer.initTexture(tex);
      } catch (e) {
        /* sent with the first picture instead */
      }
      await rest(true);
    }
    for (const part of ch.parts) part.visible = false;
    for (const part of ch.parts) {
      if (!alive) break;
      part.visible = true;
      draw();
      await rest.wait(chipDone());
    }
  }
  for (const part of ch.parts) part.visible = true;
  rest.end();
  if (!alive) throw new Error("the figure was removed while it was being made");
  ready = true;
  el.style.visibility = "";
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
    blink: (twice) => motion.blink(twice),
    setPointTo: (where) => motion.setPointTo(where),
    entrance,
    resize,
    pause,
    resume,
    destroy,
    snapshot,
    headBox,
    setQuality,
    get quality() {
      return { ratio: Math.min(window.devicePixelRatio || 1, ratioCap), fps: fpsCap };
    },
    // how she was put together: number of turns, the longest of them and the whole time (ms)
    build: { turns: rest.stats.turns, longest: Math.round(rest.stats.longest * 10) / 10, work: Math.round(rest.stats.work), total: Math.round(performance.now() - t0) },
    get released() {
      return released && !running;
    },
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
    // who is shown and what the badge on the coat says
    get character() {
      return ch.shape.id;
    },
    get badgeText() {
      return ch.badgeText;
    },
    get pose() {
      return motion.pose;
    },
  };
}
