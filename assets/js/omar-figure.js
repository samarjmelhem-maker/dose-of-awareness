/* A Dose of Awareness: Dr Omar's figure on his page (omar.html and the #omar view of the site).
   What it does: brings in the shared avatar module (dr-salma/public/assets/js/avatar/, character "omar") after the page has
   been drawn, and puts his figure where his still picture stands, in the same box: 3D when he first appears on a device that can
   draw it (WebGL, no data saver, no reduced motion, enough memory and a processor quick enough; see strongEnough), then
   the drawn 2D figure, as config.omar.avatar says. Any tap, key or scroll on the page ends the entrance at once. The voice, mouth
   and gesture drivers of app-omar.js reach the figure through DW.omarFig. A tap on him brings a reaction and his eyes follow
   the finger (both come with the module).
   What it costs: nothing. The 3D library is fetched only when he is shown in 3D; with first and then both "2d" it never is.
   Use: never linked by a page. app-omar.js loads this file as a module once the page has been painted; when it, or the
   module, cannot be loaded or takes longer than a few seconds, his still picture simply stays and everything keeps working. */
import { createAvatar } from "../../dr-salma/public/assets/js/avatar/index.js";

const DW = window.DW || {};
const CO = (DW.config && DW.config.omar) || {};
const plan = Object.assign({ first: "3d", then: "2d", backTo2dMs: 20000 }, CO.avatar || {});
const has3d = plan.first === "3d" || plan.then === "3d";
const MET = "dw-omar-met"; // set once he has made his entrance on this device
const SLOW = "dw-omar-slow"; // set when this device was found too slow for 3D: it keeps the drawn form

const keep = {
  get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* private mode: not kept */ } }
};

let av = null; // the figure, once made
let host = null; // the box that holds it, moved from one rendering of the page to the next
let making = null; // the promise while the figure is being made
let slot = null; // the place on the page that the figure fills (#ofig-p), the latest one
let label = "";
let pageState = "idle"; // what the page last said: idle, listening, thinking, speaking
let mouth = ""; // what moves the mouth now: "", "babble", "level", "line", "text"
let level = 0; // loudness of his live voice, 0..1, as the live conversation measures it
let babbleT = 0;
let settleT = 0;
let faceT = 0;
let entering = false;
let graveUntil = 0; // a danger sign was answered: no cheerful gesture until then
let inView = true; // his stage can be seen
let seenBy = null; // watches whether his stage can be seen
let judged = null; // the timed task's times on this device (ms), when it was run
let nodDue = 0; // an answer was given while his stage was out of view: he nods when it comes back (until then)

/* Whether this device makes his 3D entrance without holding up the page. The entrance is the heaviest moment of the page:
   the 3D library, the figure and its drawing programs are prepared within a few seconds. A device with little memory or few
   cores, a data saver, or a processor that a short timed task finds slow, gets his drawn form only (and no 3D moments).
   The timed task sorts twenty thousand items, four times, each in its own quiet moment (the first run only warms up); the
   middle one of the other three decides. A quick computer of today needs about 9 to 12 ms; a device twice as slow, which
   would hold the page for more than half a second while 3D is prepared, needs 17 or more. A very slow device stops early. */
const SLOW_TASK_MS = 16;
function quietMoment() {
  return new Promise((r) => (window.requestIdleCallback ? window.requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 30)));
}
function timedTask() {
  const t0 = performance.now();
  let seed = 7, acc = 0;
  const a = [];
  for (let i = 0; i < 20000; i++) { seed = (seed * 16807) % 2147483647; a.push({ v: seed / 2147483647, k: "k" + (seed & 255) }); }
  a.sort((p, q) => p.v - q.v);
  for (let i = 0; i < a.length; i++) acc += a[i].k.length * a[i].v;
  return acc > 0 ? performance.now() - t0 : 0;
}
async function strongEnough() {
  const nav = navigator || {};
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection || null;
  if (conn && conn.saveData) return false;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 4) return false;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency < 4) return false;
  const runs = [];
  for (let i = 0; i < 4; i++) {
    await quietMoment();
    const ms = Math.round(timedTask() * 10) / 10;
    runs.push(ms);
    judged = runs.slice();
    if (ms > SLOW_TASK_MS * (i ? 2.5 : 4)) return false; // clearly slow: no need to go on
  }
  const three = runs.slice(1).sort((x, y) => x - y);
  return three[1] <= SLOW_TASK_MS;
}
/* The visitor has already tapped or typed on the page (before the figure came): no entrance then. */
function touchedBefore() {
  try { return performance.getEntriesByType("first-input").length > 0; } catch (e) { return false; }
}
/* During the entrance, the first tap, key, wheel or scroll anywhere on the page (except on him) ends it at once. */
const EARLY = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"];
function onEarly(e) {
  if (e && e.type === "pointerdown" && host && e.target && host.contains(e.target)) return; // a tap on him: he reacts
  unwatchEarly();
  if (entering || (av && av.mode === "3d")) settle();
}
function watchEarly() { EARLY.forEach((t) => window.addEventListener(t, onEarly, { capture: true, passive: true })); }
function unwatchEarly() { EARLY.forEach((t) => window.removeEventListener(t, onEarly, { capture: true, passive: true })); }

/* The still picture fades out as the figure fades in, in the same place: nothing on the page moves. */
function show(at, soft) {
  if (!at || !host) return;
  if (host.parentNode !== at) at.appendChild(host);
  at.classList.toggle("fig-now", !soft);
  at.classList.add("has-fig");
  at.setAttribute("data-fig", av ? av.mode : "2d");
  watchView(at);
}
/* Whether his stage can be seen; an answer given while it could not brings a nod once it comes back into view. */
function watchView(at) {
  if (!window.IntersectionObserver) return;
  if (!seenBy) {
    seenBy = new IntersectionObserver((list) => {
      const e = list[list.length - 1];
      inView = !!(e && e.isIntersecting);
      if (inView && nodDue) {
        const due = nodDue > Date.now();
        nodDue = 0;
        if (due && av) setTimeout(() => gesture("nod"), 350);
      }
    }, { threshold: 0.35 });
  }
  seenBy.disconnect();
  seenBy.observe(at);
}

/* After his greeting, or as soon as the conversation starts, he takes his everyday form. */
function settle() {
  clearTimeout(settleT); settleT = 0;
  entering = false;
  unwatchEarly();
  if (av) Promise.resolve(av.settle()).catch(() => {});
}

function stopMouth() {
  clearTimeout(babbleT); babbleT = 0;
  if (mouth && av) av.speak.stop();
  mouth = "";
}
/* With no measure of his voice and no text to follow, the mouth moves by itself. */
function babble() {
  babbleT = 0;
  if (!av || pageState !== "speaking" || mouth) return;
  let t = 0, v = 0.5;
  av.speak.fromLevel(() => { t++; if (t % 7 === 0) v = Math.random() < 0.2 ? 0.05 : 0.35 + Math.random() * 0.6; return v; });
  mouth = "babble";
}

async function make(at, o) {
  host = document.createElement("div");
  host.className = "ofig-av";
  at.appendChild(host);
  let capable = !keep.get(SLOW);
  let first = has3d && plan.first === "3d" && !keep.get(MET) && !touchedBefore() ? "3d" : "2d";
  // the device is judged only when 3D may be shown (the entrance, a big moment, or 3D for every day)
  if (has3d && capable) {
    capable = await strongEnough().catch(() => false);
    if (!capable) first = "2d";
  }
  let made = null;
  try {
    made = await createAvatar(host, {
      character: "omar", lang: o.lang === "en" ? "en" : "ar", label, quality: "auto",
      policy: {
        first, then: plan.then === "3d" ? "3d" : "2d",
        backTo2dMs: Number.isFinite(+plan.backTo2dMs) && +plan.backTo2dMs >= 0 ? +plan.backTo2dMs : 20000,
        moments: has3d && capable, allow3d: has3d && capable, preload: false
      },
      interactive: true, habits: true, pointTo: "up"
    });
  } catch (e) { made = null; }
  // too late, or no figure: the still picture stays
  if (!made || (o.until && Date.now() > o.until)) {
    if (made) { try { made.destroy(); } catch (e) { /* already gone */ } }
    if (host.parentNode) host.parentNode.removeChild(host);
    host = null;
    return null;
  }
  av = made;
  av.onMode((m) => { if (slot) slot.setAttribute("data-fig", m); });
  av.onQuality((r) => { if (r && (r.fellBack || (r.level === "2d" && r.reason === "slow-frames"))) keep.set(SLOW, "1"); });
  return av;
}

async function mount(at, o = {}) {
  if (!at) return false;
  slot = at;
  if (o.label) label = o.label;
  if (av) {
    show(at, false);
    av.setLabel(label);
    av.resume();
    av.resize();
    state(o.state || "idle");
    return true;
  }
  if (!making) making = make(at, o).finally(() => { making = null; });
  const made = await making;
  if (!made) return false;
  // the page may have been drawn again meanwhile: the figure goes to the newest place
  const to = slot && slot.isConnected ? slot : at;
  if (!to.isConnected) { av.pause(); return true; }
  // one picture later, so that the fade is seen
  requestAnimationFrame(() => requestAnimationFrame(() => show(to, true)));
  av.resize();
  // a conversation already under way, or the visitor already typing: no entrance, he simply stays drawn
  const engaged = (o.state && o.state !== "idle") || o.quiet;
  if (pageState !== "idle") av.setState(pageState);
  if (engaged || pageState !== "idle") { settle(); return true; }
  entering = true;
  watchEarly();
  Promise.resolve(av.entrance()).catch(() => "2d").then((shown) => {
    keep.set(MET, "1");
    if (!entering) return;
    settleT = setTimeout(settle, shown === "3d" ? 4200 : 2600);
  });
  return true;
}

/* The page's state: idle, listening, thinking or speaking. */
function state(s) {
  const was = pageState;
  pageState = s;
  if (!av) return;
  if (s !== "idle" && entering) settle();
  av.setState(s);
  if (s === was && s === "idle") return; // the written answer he is mouthing goes on
  if (s !== "speaking" || was !== "speaking") stopMouth();
  if (s === "speaking" && !mouth) { clearTimeout(babbleT); babbleT = setTimeout(babble, 80); }
}
/* His live voice: its loudness opens the mouth. */
function voice(v) {
  level = +v || 0;
  if (!av || pageState !== "speaking") return;
  if (mouth !== "level") {
    clearTimeout(babbleT); babbleT = 0;
    av.speak.fromLevel(() => level);
    mouth = "level";
  }
}
/* A recorded line is playing: the mouth follows its words at the time the recording has reached (ms). */
function line(text, clock) {
  if (!av || !text) return;
  clearTimeout(babbleT); babbleT = 0;
  av.speak.fromText(String(text), lang(), typeof clock === "function" ? { clock } : {});
  mouth = "line";
}
/* An answer given in writing only: his mouth says its first sentences without sound. */
function say(text) {
  // after a danger sign his mouth stays still: silent words would read as a smile next to the emergency answer
  if (!av || !text || pageState === "speaking" || Date.now() < graveUntil) return;
  // his stage is out of view (on a phone the answer pushes it up): no silent mouthing; he nods when he is seen again
  if (!inView) { nodDue = Date.now() + 30000; return; }
  clearTimeout(babbleT); babbleT = 0;
  av.speak.fromText(String(text).slice(0, 260), lang());
  mouth = "text";
}
function lang() { try { return DW.app && DW.app.lang ? DW.app.lang() : "ar"; } catch (e) { return "ar"; } }
const MOVES = { wave: "wave", point: "point", nod: "nod", explain: "explain" };
function gesture(name) { if (av && MOVES[name] && Date.now() >= graveUntil) av.gesture(MOVES[name]); }
/* A danger sign: a serious face that looks straight at the visitor, the head a little to one side, hands down (never the
   raised hand of his greeting, never a smile); no other gesture until the 7 seconds are over. */
const GRAVE_MS = 7000;
function urgent() {
  if (!av) return;
  graveUntil = Date.now() + GRAVE_MS;
  av.gesture("tilt"); // replaces any hand already raised for this answer
  av.setExpression("serious");
  av.lookAt(0, 0);
  clearTimeout(faceT);
  faceT = setTimeout(() => { if (av) av.setExpression("neutral"); }, GRAVE_MS);
}
/* A big moment (the summary at the end): 3D may come back briefly where the device can draw it. */
function moment(name) { if (av) Promise.resolve(av.moment(name)).catch(() => {}); }
/* The visitor is about to type: the entrance ends and he takes his everyday form now. */
function busy() { if (av && (entering || av.mode === "3d")) settle(); }
/* He is left (another page of the site): his figure rests. */
function leave() {
  stopMouth();
  settle();
  if (av) av.pause();
}

DW.omarFig = {
  get on() { return !!av; },
  get mode() { return av ? av.mode : ""; },
  get avatar() { return av; },
  get judged() { return judged; },
  mount, state, voice, line, say, gesture, urgent, moment, busy, leave
};
window.DW = DW;
