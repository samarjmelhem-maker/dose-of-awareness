/* A Dose of Awareness: Dr Omar's figure on his page (omar.html and the #omar view of the site).
   What it does: brings in the shared avatar module (dr-salma/public/assets/js/avatar/, character "omar") after the page has
   been drawn, and puts his figure where his drawing stands, in the same box: 3D when he first appears on a device that can
   draw it (WebGL, no data saver, no reduced motion), then the drawn 2D figure, as config.omar.avatar says. The voice, mouth
   and gesture drivers of app-omar.js reach the figure through DW.omarFig. A tap on him brings a reaction and his eyes follow
   the finger (both come with the module).
   What it costs: nothing. The 3D library is fetched only when he is shown in 3D; with first and then both "2d" it never is.
   Use: never linked by a page. app-omar.js loads this file as a module once the page has been painted; when it, or the
   module, cannot be loaded or takes longer than a few seconds, his drawing simply stays and everything keeps working. */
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

/* The drawing fades out as the figure fades in, in the same place: nothing on the page moves. */
function show(at, soft) {
  if (!at || !host) return;
  if (host.parentNode !== at) at.appendChild(host);
  at.classList.toggle("fig-now", !soft);
  at.classList.add("has-fig");
  at.setAttribute("data-fig", av ? av.mode : "2d");
}

/* After his greeting, or as soon as the conversation starts, he takes his everyday form. */
function settle() {
  clearTimeout(settleT); settleT = 0;
  entering = false;
  if (av) Promise.resolve(av.settle()).catch(() => {});
}

function stopMouth() {
  clearTimeout(babbleT); babbleT = 0;
  if (mouth && av) av.speak.stop();
  mouth = "";
}
/* With no measure of his voice and no text to follow, the mouth moves by itself, as the drawing's did. */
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
  const capable = !keep.get(SLOW);
  const first = has3d && plan.first === "3d" && !keep.get(MET) ? "3d" : "2d";
  let made = null;
  try {
    made = await createAvatar(host, {
      character: "omar", lang: o.lang === "en" ? "en" : "ar", label, quality: "auto",
      policy: {
        first, then: plan.then === "3d" ? "3d" : "2d",
        backTo2dMs: Number.isFinite(+plan.backTo2dMs) && +plan.backTo2dMs >= 0 ? +plan.backTo2dMs : 20000,
        moments: has3d, allow3d: has3d && capable, preload: false
      },
      interactive: true, habits: true, pointTo: "up"
    });
  } catch (e) { made = null; }
  // too late, or no figure: the drawing stays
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
  if (!av || !text || pageState === "speaking") return;
  clearTimeout(babbleT); babbleT = 0;
  av.speak.fromText(String(text).slice(0, 260), lang());
  mouth = "text";
}
function lang() { try { return DW.app && DW.app.lang ? DW.app.lang() : "ar"; } catch (e) { return "ar"; } }
const MOVES = { wave: "wave", point: "point", nod: "nod", explain: "explain" };
function gesture(name) { if (av && MOVES[name]) av.gesture(MOVES[name]); }
/* A danger sign: a raised open hand and a serious face for a while, never a smile. */
function urgent() {
  if (!av) return;
  av.gesture("stop");
  av.setExpression("serious");
  clearTimeout(faceT);
  faceT = setTimeout(() => { if (av) av.setExpression("neutral"); }, 7000);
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
  mount, state, voice, line, say, gesture, urgent, moment, busy, leave
};
window.DW = DW;
