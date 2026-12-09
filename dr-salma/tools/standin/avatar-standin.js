// TEST ONLY. A plain stand-in for assets/js/avatar/index.js, used by tools/test-ui.mjs to check the conversation
// screen's own wiring. It is never shipped and never placed under public/. It draws nothing: it only records what
// the screen asks of it (form, gestures, faces, sizes). It behaves as the real character does: "2d" starts drawn and
// 3D comes only through setMode("3d"); when the page sets window.__standinNoWebGL, 3D cannot be made at all.
export async function createAvatar(container, options = {}) {
  const box = document.createElement("div");
  box.className = "avatar-standin";
  container.appendChild(box);
  const listeners = new Set();
  const log = { gestures: [], faces: [], states: [], modes: [], resizes: 0, paused: false, entrance: 0, options };
  window.__avatarStandin = log;
  let webgl = window.__standinNoWebGL !== true;
  const avatar = {
    get isWebGL() { return webgl; },
    mode: options.mode === "2d" || !webgl ? "2d" : "3d",
    setState(state) { log.states.push(state); },
    gesture(name) { log.gestures.push(name); },
    setExpression(name) { log.faces.push(name); },
    speak: { fromLevel() {}, fromFrequency() {}, fromText() {}, stop() {} },
    autoGesture() {},
    lookAt(x, y) { log.look = [x, y]; },
    resize() { log.resizes++; },
    pause() { log.paused = true; },
    resume() { log.paused = false; },
    destroy() { box.remove(); },
    snapshot() { return null; },
    setMode(mode) {
      const want = mode === "3d" ? "3d" : "2d";
      log.modes.push(want);
      if (want === "3d" && !webgl) return Promise.resolve(avatar.mode);
      avatar.mode = want;
      box.dataset.mode = avatar.mode;
      for (const fn of listeners) fn(avatar.mode);
      return Promise.resolve(avatar.mode);
    },
    onMode(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    entrance() { log.entrance++; return new Promise((done) => setTimeout(done, 200)); }
  };
  box.dataset.mode = avatar.mode;
  return avatar;
}
