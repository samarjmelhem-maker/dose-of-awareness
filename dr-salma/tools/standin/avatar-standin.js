// TEST ONLY. A plain stand-in for assets/js/avatar/index.js, used by tools/test-ui.mjs while the real character is
// not on disk. It is never shipped and never placed under public/. It draws nothing: it only records what the
// conversation screen asks of it (form, gestures, sizes), so that the screen's own wiring can be checked.
export async function createAvatar(container, options = {}) {
  const box = document.createElement("div");
  box.className = "avatar-standin";
  container.appendChild(box);
  const listeners = new Set();
  const log = { gestures: [], states: [], resizes: 0, paused: false, entrance: 0, options };
  window.__avatarStandin = log;
  const avatar = {
    isWebGL: true,
    mode: options.mode === "2d" ? "2d" : "3d",
    setState(state) { log.states.push(state); },
    gesture(name) { log.gestures.push(name); },
    setExpression() {},
    speak: { fromLevel() {}, fromFrequency() {}, fromText() {}, stop() {} },
    autoGesture() {},
    lookAt(x, y) { log.look = [x, y]; },
    resize() { log.resizes++; },
    pause() { log.paused = true; },
    resume() { log.paused = false; },
    destroy() { box.remove(); },
    snapshot() { return null; },
    setMode(mode) {
      avatar.mode = mode === "3d" ? "3d" : "2d";
      box.dataset.mode = avatar.mode;
      for (const fn of listeners) fn(avatar.mode);
      return Promise.resolve();
    },
    onMode(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    entrance() { log.entrance++; return new Promise((done) => setTimeout(done, 200)); }
  };
  box.dataset.mode = avatar.mode;
  return avatar;
}
