// The drawing of a character's 2D form: a bust in a soft circle on a 400 x 440
// drawing, built from layered groups (back hair, body, front hair, head,
// brows, irises, lids, mouth shapes, hand poses). Nothing here moves: the
// style sheet and the form's script move the groups by their class names.
//
// One construction serves every character (Dr Salma, Dr Omar): the layers, the eyes, the
// coat, the stethoscope, the badge and the hands are shared; a character's description
// (characters/*.js) chooses the figure and the parts that are its own (her long hair,
// earring and top; his short hair, beard, collar and tie, see man.js).
//
// Every colour comes from the character's palette; shades are mixed from it.

import { S, G, P, L, d, mix, mirror, linear, radial } from "./svg.js";
import { buildMouths } from "./mouths.js";
import { ribbon, strand } from "./hair.js";
import { getCharacter } from "../characters/index.js";
import { MAN_FACE, MAN_HAIR, MAN_BROW, KNOT, manEars, manBeard, manHair, manShirt } from "./man.js";

let counter = 0;

// The head (from the top of the hair to the chin, without the long locks) on the 400 x 440 drawing.
export const HEAD_BOX = { x: 122, y: 50, w: 156, h: 207 };
export const VIEW = { w: 400, h: 440 };

// The measurements that belong to a figure. Paths are drawn before the picture is turned over.
const FIGURES = {
  woman: {
    headBox: HEAD_BOX,
    face: "M141 160C139 118 163 94 200 94C237 94 261 118 259 160C259 190 253 212 240 229C228 245 213 256 200 256C187 256 172 245 160 229C147 212 141 190 141 160Z",
    brow: "M190 151C182 146.6 171 144 163.5 144.6C157.6 145.2 152.6 148.4 148.6 153.6C154.4 150.2 159.6 148.6 164.6 148.4C173 148.2 182 151 189.6 155.4Z",
    eye: 1.07,
    nose: 1,
    lips: null,
    hand: 1,
    coat: "M40 440C44 372 86 330 150 306C154 304 158 300 162 296L238 296C242 300 246 304 250 306C314 330 356 372 360 440Z",
    coatL: "M162 296L170 372L190 440L40 440C44 372 86 330 150 306C154 304 158 300 162 296Z",
    coatR: "M238 296L230 372L210 440L360 440C356 372 314 330 250 306C246 304 242 300 238 296Z",
    fold: "M98 350C106 374 108 404 104 440",
    neck: "M183 230L183 280C182 291 174 298 160 304L158 346L242 346L240 304C226 298 218 291 217 280L217 230Z",
    chin: "M183 252C191 270 209 270 217 252L217 230L183 230Z",
    chinShade: 0.78,
  },
  man: {
    // from the top of his hair to the bottom of his beard; as wide as hers (the same face)
    headBox: { x: 122, y: 63, w: 156, h: 197 },
    face: MAN_FACE,
    brow: MAN_BROW,
    eye: 1,
    nose: 1.12,
    lips: {
      hw: 1.04,
      ut: 0.74,
      lt: 0.82,
      sheen: 0.55,
      upper: 0.16,
      // his resting mouth is a closed smile with thinner lips; his smile opens on his teeth
      shapes: {
        rest: { hw: 18.4, lift: 4.6, ut: 3, lt: 4.3, dip: 0.8, thin: 1 },
        // warm: the same closed smile, its corners a little higher
        warm: { hw: 18.8, lift: 5.6, ut: 3, lt: 4.3, dip: 0.9, thin: 1 },
        smile: { hw: 21, lift: 6.4, ut: 4.4, lt: 5.8, top: 1.2, bot: 3.8, teeth: 3.3 },
      },
      crease: true,
    },
    hand: 1.06,
    coat: "M22 440C24 362 74 318 148 302C153 300.6 158 299 162 296L238 296C242 299 247 300.6 252 302C326 318 376 362 378 440Z",
    coatL: "M162 296L170 372L190 440L22 440C24 362 74 318 148 302C153 300.6 158 299 162 296Z",
    coatR: "M238 296L230 372L210 440L378 440C376 362 326 318 252 302C247 300.6 242 299 238 296Z",
    fold: "M88 346C97 372 99 404 95 440",
    neck: "M166 232L166 280C165 291 160 298 150 304L148 346L252 346L250 304C240 298 235 291 234 280L234 232Z",
    chin: "M166 258C178 284 222 284 234 258L234 232L166 232Z",
    chinShade: 0.85,
  },
};

// Four nested groups that carry the movements of the head: pose (state),
// gesture (nod, shake, tilt), sway (idle) and beat (loudness). The back hair,
// the locks on the shoulders and the head each get their own chain, so that
// they move as one while being drawn at different depths.
function headChain(extra) {
  const beat = G("s-hb" + (extra ? " " + extra : ""));
  const chain = G("s-hp", G("s-hg", G("s-hs", beat)));
  return { root: chain, inner: beat };
}

export function buildFigure({ look, label, character }) {
  const who = getCharacter(character);
  const B = who.build;
  const F = FIGURES[B.figure] || FIGURES.woman;
  const uid = "sf" + ++counter + "-";
  const id = (n) => uid + n;
  const url = (n) => `url(#${uid}${n})`;
  const K = look;

  // mixed shades (the lightest tone of the palette serves for lights and glints)
  const light = K.teeth;
  const discIn = K.discIn || mix(K.top, light, 0.9);
  const discMid = K.discMid || mix(K.top, light, 0.78);
  const discOut = K.discOut || mix(K.top, light, 0.56);
  const lapel = mix(K.coat, K.coatShade, 0.55);
  const coatDeep = mix(K.coatShade, K.coatLine, 0.35);

  const svg = S("svg", { cls: "s-svg", viewBox: "0 0 400 440", role: "img", "aria-label": label, focusable: "false" });

  // ------------------------------------------------------------ paint servers
  const defs = S("defs");
  defs.appendChild(radial(id("bg"), 200, 170, 260, [[0, discIn], [0.55, discMid], [1, discOut]], true));
  defs.appendChild(linear(id("sk"), 1, 0, 0, 0, [[0, K.skinLight], [0.45, K.skin], [1, mix(K.skin, K.skinShade, 0.45)]]));
  defs.appendChild(linear(id("fk"), 259, 0, 141, 0, [[0, K.skinLight], [0.45, K.skin], [1, mix(K.skin, K.skinShade, 0.45)]], true));
  defs.appendChild(linear(id("nk"), 1, 0, 0, 0, [[0, mix(K.skin, K.skinShade, 0.25)], [1, mix(K.skin, K.skinShade, 0.7)]]));
  defs.appendChild(linear(id("ct"), 1, 0, 0, 0, [[0, K.coat], [1, K.coatShade]]));
  defs.appendChild(linear(id("tp"), 0, 0, 0, 1, [[0, K.top], [1, K.topShade]]));
  defs.appendChild(linear(id("hr"), 150, 50, 230, 400, [[0, mix(K.hairMid, K.hair, 0.35)], [0.3, K.hairMid], [0.7, mix(K.hairMid, K.hair, 0.25)], [1, mix(K.hairMid, K.hairLight, 0.3)]], true));
  defs.appendChild(linear(id("hb"), 0, 0, 0, 1, [[0, K.hair], [1, mix(K.hair, K.pupil, 0.45)]]));
  defs.appendChild(radial(id("ir"), 0.5, 0.62, 0.6, [[0, K.irisLight], [0.6, K.iris], [1, mix(K.iris, K.pupil, 0.6)]]));
  defs.appendChild(radial(id("bl"), 0.5, 0.5, 0.5, [[0, K.blush, 0.5], [0.6, K.blush, 0.22], [1, K.blush, 0]]));
  defs.appendChild(radial(id("gl"), 0.5, 0.5, 0.5, [[0, K.skinLight, 0.7], [0.55, K.skinLight, 0.3], [1, K.skinLight, 0]]));
  defs.appendChild(radial(id("pl"), 0.64, 0.32, 0.75, [[0, light], [0.5, K.pearl], [1, mix(K.pearl, K.skinShade, 0.35)]]));
  defs.appendChild(radial(id("mt"), 0.62, 0.34, 0.75, [[0, light], [0.6, K.stethMetal], [1, mix(K.stethMetal, K.steth, 0.35)]]));

  // shapes used both as a clip and as a drawing
  const FACE = F.face;
  const EYE_L = "M153.5 169.5C158.4 162.8 166 161.6 172 162C179 162.6 185 167 187.5 173.5C183.5 178.6 174 180 166.5 179C161 178.2 156.5 174.8 153.5 169.5Z";
  const EYE_R = mirror(EYE_L);
  // the cap of hair over the forehead (hers is parted on her left)
  const CAP = B.hair === "short" ? MAN_HAIR : "M132 176C121 150 121 106 144 80C162 58 196 49 224 52C258 57 280 88 280 126C280 146 276 162 268 176C267 156 261 134 249 117C243 108 236 100 227 93C212 112 180 110 160 132C149 145 142 160 140 176Z";

  defs.appendChild(S("clipPath", { id: id("dc") }, S("circle", { cx: 200, cy: 220, r: 200 })));
  defs.appendChild(S("clipPath", { id: id("fc") }, S("path", { d: FACE })));
  defs.appendChild(S("clipPath", { id: id("el") }, S("path", { d: EYE_L })));
  defs.appendChild(S("clipPath", { id: id("er") }, S("path", { d: EYE_R })));
  svg.appendChild(defs);

  const all = G("s-all");
  svg.appendChild(S("circle", { cls: "s-disc", cx: 200, cy: 220, r: 200, fill: url("bg") }));
  // The figure is drawn with the parting on the right of the drawing and is then turned over
  // (left to right), so that the parting, the tucked ear, the long lock and the badge sit on
  // the same sides as in the 3D form. Only the writing on the badge is turned back.
  const flip = S("g", { cls: "s-flip", transform: "translate(400 0) scale(-1 1)" });
  svg.appendChild(flip);
  // everything stays inside the circle, also during the entrance
  flip.appendChild(S("g", { "clip-path": url("dc") }, all));
  const breath = G("s-breath");
  all.appendChild(breath);

  // ------------------------------------------------------------ back hair
  if (B.hair === "long") {
    const backClip = S("g", { "clip-path": url("dc") });
    const back = headChain("s-hairback");
    // the crown, and the hair that falls behind the neck and shoulders
    back.inner.appendChild(
      P("M200 50C160 48 127 74 123 122C120 152 114 176 112 206C110 236 119 256 115 286C112 306 106 320 106 342L294 342C292 322 284 306 283 286C281 256 288 236 287 206C286 176 280 152 277 122C273 74 240 48 200 50Z", url("hb"))
    );
    backClip.appendChild(back.root);
    breath.appendChild(backClip);
  }

  // ------------------------------------------------------------ body
  const bodyClip = S("g", { "clip-path": url("dc") });
  const body = G("s-body");
  bodyClip.appendChild(body);
  breath.appendChild(bodyClip);

  // coat silhouette (back layer), neck and chest
  body.appendChild(P(F.coat, url("ct")));
  body.appendChild(P(F.neck, url("nk")));
  // shadow of the chin on the neck
  body.appendChild(P(F.chin, mix(K.skinShade, K.lipDark, 0.12), { opacity: F.chinShade }));
  if (B.chest === "tie") manShirt(body, K, defs, id, url);
  else {
    // collar bones
    body.appendChild(L("M171 311C180 307 190 309 196 315", K.skinShade, 1.6, { opacity: 0.4 }));
    body.appendChild(L("M229 311C220 307 210 309 204 315", K.skinShade, 1.6, { opacity: 0.4 }));
    // teal top with a soft round neckline
    body.appendChild(P("M160 308C172 332 228 332 240 308L232 372L210 440L190 440L168 372Z", url("tp")));
    body.appendChild(L("M162 311C174 333 226 333 238 311", mix(K.top, light, 0.32), 1.8, { opacity: 0.85 }));
  }
  // front panels of the coat
  body.appendChild(P(F.coatL, mix(K.coat, K.coatShade, 0.6)));
  body.appendChild(P(F.coatR, K.coat));
  // soft folds at the arms
  body.appendChild(L(F.fold, K.coatLine, 2, { opacity: 0.55 }));
  body.appendChild(L(mirror(F.fold), K.coatLine, 2, { opacity: 0.55 }));
  // lapels: collar piece, notch, lapel point
  const LAPEL = "M162 296L142 330L153 337L135 353L170 372Z";
  body.appendChild(P(LAPEL, mix(lapel, coatDeep, 0.3), { stroke: K.coatLine, "stroke-width": 2.4, "stroke-linejoin": "round" }));
  body.appendChild(P(mirror(LAPEL), lapel, { stroke: K.coatLine, "stroke-width": 2.4, "stroke-linejoin": "round" }));
  body.appendChild(L("M170 372L190 440M230 372L210 440", K.coatLine, 2.4));

  // stethoscope: tube around the neck, ear pieces on one side, chest piece on the other
  const steth = G("s-steth");
  steth.appendChild(L("M173 291C167 307 164 322 166 337", K.steth, 5.4));
  steth.appendChild(L("M166 337C160 345 158 352 159.5 361", K.stethMetal, 3.4));
  steth.appendChild(L("M166 337C172 345 174.6 352 173.6 361", K.stethMetal, 3.4));
  steth.appendChild(S("ellipse", { cx: 159.7, cy: 363, rx: 3, ry: 3.7, fill: K.steth }));
  steth.appendChild(S("ellipse", { cx: 173.5, cy: 363, rx: 3, ry: 3.7, fill: K.steth }));
  steth.appendChild(S("circle", { cx: 166, cy: 337, r: 3.8, fill: K.steth }));
  steth.appendChild(L("M227 291C234 308 238 322 238 336", K.steth, 5.4));
  steth.appendChild(S("circle", { cx: 238, cy: 347, r: 11, fill: url("mt"), stroke: K.steth, "stroke-width": 2.6 }));
  steth.appendChild(S("circle", { cx: 238, cy: 347, r: 5.4, fill: mix(K.stethMetal, K.steth, 0.3) }));
  steth.appendChild(S("circle", { cx: 235.6, cy: 344.6, r: 2, fill: light, opacity: 0.8 }));
  body.appendChild(steth);

  // badge: the name, and under it a small tag in a pill only when the character has one
  // (both badges carry the name with the small "AI" tag)
  const tag = who.badge.tag || "";
  const badge = S("g", { cls: "s-badge", transform: "translate(530 0) scale(-1 1)" });
  badge.appendChild(S("rect", { x: 262, y: 361, width: 5, height: 9, rx: 1.5, fill: K.stethMetal }));
  badge.appendChild(S("rect", { x: 238, y: 367, width: 54, height: 34, rx: 5, fill: K.badge }));
  const name = S("text", { cls: "s-badge-name", x: 265, y: tag ? 382.5 : 388, "text-anchor": "middle", direction: "rtl", "font-size": tag ? 11.5 : 12.5, "font-weight": 700, fill: K.badgeText });
  name.textContent = who.badge.name;
  badge.appendChild(name);
  if (tag) {
    badge.appendChild(S("rect", { x: 254, y: 386.5, width: 22, height: 10.5, rx: 5.2, fill: K.badgeText }));
    const ai = S("text", { cls: "s-badge-ai", x: 265, y: 395.2, "text-anchor": "middle", "font-size": 8.6, "font-weight": 700, "letter-spacing": 0.6, fill: K.badge });
    ai.textContent = tag;
    badge.appendChild(ai);
  }
  body.appendChild(badge);

  // ------------------------------------------------------------ locks on the shoulders
  if (B.hair === "long") {
    const lockClip = S("g", { "clip-path": url("dc") });
    const locks = headChain("s-locks");
    lockClip.appendChild(locks.root);
    breath.appendChild(lockClip);

    // Each lock is a few wavy ribbons laid over one another (see hair.js).
    const hairDeep = mix(K.hairMid, K.hair, 0.5);
    const hairWarm = mix(K.hairMid, K.hairLight, 0.26);
    const lay = (g, o, fill, extra) => g.appendChild(P(ribbon(o), fill, extra));
    const shine = (g, o, side, a, b, width, opacity) => g.appendChild(L(strand(o, side, a, b), K.hairLight, width, { opacity }));
    const part = (g, o, side, a, b, width, opacity) => g.appendChild(L(strand(o, side, a, b), K.hair, width, { opacity }));

    // her right side (left of the drawing): full waves in front of the shoulder
    const lockL = G("s-lock s-lock-l");
    const L1 = { x0: 140, y0: 100, x1: 122, y1: 392, amp: 13, amp0: 1, waves: 2.6, phase: 2.6, w0: 9, w1: 25, taper: 0.2 };
    const L2 = { x0: 150, y0: 190, x1: 150, y1: 374, amp: 10, amp0: 2, waves: 2.1, phase: 0.3, w0: 7, w1: 12, taper: 0.36 };
    const L3 = { x0: 135, y0: 108, x1: 103, y1: 378, amp: 12, amp0: 1, waves: 2.6, phase: 2.2, w0: 5, w1: 10, taper: 0.36 };
    lay(lockL, L2, hairDeep);
    lay(lockL, L3, hairWarm);
    lay(lockL, L1, url("hr"));
    shine(lockL, L1, -0.3, 0.2, 0.92, 3, 0.5);
    shine(lockL, L1, 0.5, 0.3, 0.84, 2, 0.32);
    part(lockL, L1, 0.1, 0.22, 0.88, 1.8, 0.4);
    locks.inner.appendChild(lockL);

    // her left side: tucked behind the ear, slimmer waves ending on the shoulder
    const lockR = G("s-lock s-lock-r");
    const R1 = { x0: 262, y0: 100, x1: 284, y1: 356, amp: 11, amp0: 1, waves: 2.4, phase: 1.2, w0: 8, w1: 17, taper: 0.24 };
    const R2 = { x0: 259, y0: 190, x1: 266, y1: 334, amp: 8, amp0: 1, waves: 1.9, phase: 3.2, w0: 5, w1: 9, taper: 0.38 };
    lay(lockR, R2, hairDeep);
    lay(lockR, R1, url("hr"));
    shine(lockR, R1, 0.3, 0.25, 0.9, 2.8, 0.45);
    part(lockR, R1, -0.25, 0.25, 0.84, 1.7, 0.4);
    locks.inner.appendChild(lockR);
  }

  // ------------------------------------------------------------ head
  const head = headChain("s-head");
  breath.appendChild(head.root);
  const H = head.inner;

  if (B.hair === "short") manEars(H, K);
  else {
    // her left ear (the hair is tucked behind it) and the pearl earrings
    const EAR = mirror("M146 164C136 158 129 169 132 182C134 193 141 200 148 196Z");
    H.appendChild(P(EAR, mix(K.skin, K.skinShade, 0.5)));
    H.appendChild(L(mirror("M141 170C137 174 137 184 142 190"), K.skinShade, 1.6, { opacity: 0.7 }));
  }
  if (B.earrings === "pearl") {
    const pearlEdge = mix(K.pearl, K.skinShade, 0.5);
    H.appendChild(S("circle", { cls: "s-pearl", cx: 261.5, cy: 201.5, r: 5, fill: url("pl"), stroke: pearlEdge, "stroke-width": 0.8 }));
  }

  // face; the jaw is a copy of the face that drops a little when the mouth opens wide (a beard
  // carries its own lower part that drops, see man.js)
  if (!B.beard) H.appendChild(P(FACE, url("fk"), { cls: "s-jaw" }));
  H.appendChild(P(FACE, url("fk")));
  const onFace = S("g", { "clip-path": url("fc") });
  // shadow of the hair on the forehead, light on the forehead, blush
  onFace.appendChild(S("path", { d: CAP, fill: K.skinShade, opacity: 0.36, transform: "translate(0 6)" }));
  onFace.appendChild(S("ellipse", { cx: 197, cy: 134, rx: 36, ry: 15, fill: url("gl") }));
  if (B.blush) {
    onFace.appendChild(S("ellipse", { cls: "s-blush", cx: 160, cy: 203, rx: 18, ry: 11.5, fill: url("bl") }));
    onFace.appendChild(S("ellipse", { cls: "s-blush", cx: 240, cy: 203, rx: 18, ry: 11.5, fill: url("bl") }));
  }
  // soft light on the chin and the cheek bones
  if (B.beard) {
    onFace.appendChild(S("ellipse", { cx: 163, cy: 196, rx: 13, ry: 8, fill: url("gl"), opacity: 0.4 }));
    onFace.appendChild(S("ellipse", { cx: 238, cy: 195, rx: 15, ry: 9, fill: url("gl"), opacity: 0.55 }));
  } else onFace.appendChild(S("ellipse", { cx: 199, cy: 247, rx: 13, ry: 6, fill: url("gl"), opacity: 0.6 }));
  H.appendChild(onFace);

  // nose: small and soft (a little stronger on a man's face)
  const N = F.nose === 1 ? H : S("g", { cls: "s-nose", transform: `translate(200 198) scale(${F.nose}) translate(-200 -198)` });
  if (N !== H) H.appendChild(N);
  N.appendChild(L("M203.5 182C204.5 190 206 195 206 199", K.skinShade, 1.6, { opacity: 0.36 }));
  N.appendChild(S("ellipse", { cx: 199.5, cy: 199.5, rx: 3.4, ry: 2.4, fill: K.skinLight, opacity: 0.55 }));
  N.appendChild(L("M194.4 204.4C196.8 207.8 203.2 207.8 205.6 204.4", K.skinShade, 2.1));
  N.appendChild(L("M192.8 202.6C192.6 204.4 193.4 205.2 194.4 204.6M207.2 202.6C207.4 204.4 206.6 205.2 205.6 204.6", K.skinShade, 1.3, { opacity: 0.7 }));

  // eyes
  const eyes = G("s-eyes");
  H.appendChild(eyes);
  const FOLD = "M157 158.6C163 153.6 176 153.4 185 160";
  const eye = (side) => {
    const m = (p) => (side < 0 ? p : mirror(p));
    const X = (x) => (side < 0 ? x : 400 - x);
    const g = S("g", { cls: "s-eye", transform: `translate(${X(171.4)} 170.6) scale(${F.eye}) translate(${-X(171.4)} -170.6)` });
    const ball = S("g", { "clip-path": url(side < 0 ? "el" : "er") });
    ball.appendChild(S("rect", { x: side < 0 ? 150 : 210, y: 155, width: 40, height: 30, fill: K.eyeWhite }));
    const iris = G("s-iris");
    const cx = X(171.4);
    const cy = 170.6;
    iris.appendChild(S("circle", { cx, cy, r: 9.5, fill: url("ir") }));
    iris.appendChild(S("circle", { cx, cy, r: 9, fill: "none", stroke: K.pupil, "stroke-width": 1.2, opacity: 0.55 }));
    iris.appendChild(S("circle", { cx, cy, r: 4.4, fill: K.pupil }));
    iris.appendChild(S("circle", { cx: cx + 3.1, cy: cy - 3.2, r: 2.6, fill: light }));
    iris.appendChild(S("circle", { cx: cx - 3.3, cy: cy + 3.5, r: 1.2, fill: light, opacity: 0.75 }));
    ball.appendChild(iris);
    // shade of the upper lid on the eye
    ball.appendChild(P(m("M150 156L190 156L190 173C182 164 166 163 150 171Z"), K.pupil, { opacity: 0.16 }));
    g.appendChild(ball);
    // lower lid line and the fold of the upper lid
    g.appendChild(L(m("M158 176.4C163 180 173 181.2 181 178.6"), mix(K.skinShade, K.lash, 0.3), 1.2, { opacity: 0.55 }));
    g.appendChild(P(m("M156 160.4C163 155 176 154.6 185.4 161.6C179 157.6 163 157.6 154 165Z"), K.skinShade, { opacity: 0.2 }));
    g.appendChild(L(m(FOLD), K.skinShade, 1.4, { opacity: 0.45 }));
    // a smiling eye: the lower lid lifts a little
    const squint = G("s-squint");
    squint.appendChild(P(m("M153.5 169.5C159 176 181 177.8 187.5 173.5C184.4 181.2 174 183 166.5 182C160.4 181 155.6 176.6 153.5 169.5Z"), url("fk")));
    squint.appendChild(L(m("M157 173.4C163 176.8 177 177.8 184.4 175.2"), mix(K.skinShade, K.lash, 0.3), 1.2, { opacity: 0.55 }));
    g.appendChild(squint);
    // upper lash line: hers with a small wing, his a plain line along the lid
    const lash = G("s-lash");
    if (B.liner) lash.appendChild(P(m("M148.8 165C152 164.6 154.4 163.2 156.8 161.6C161.6 158.8 167 158 172.4 158.4C180 159 186.8 164 189 174L187.5 173.5C185 167 179 162.6 172 162C166 161.6 158.4 162.8 153.5 169.5C151.8 168.6 150.2 167 148.8 165Z"), K.lash));
    else lash.appendChild(P(m("M152.6 169.8C157.6 162 165.6 160 172.2 160.4C179.6 161 185.8 165.4 188.6 173.8L187.5 173.5C185 167 179 162.6 172 162C166 161.6 158.4 162.8 153.5 169.5Z"), K.lash));
    g.appendChild(lash);
    const lidLine = B.liner ? 3 : 2.3;
    // lids for blinking: half closed and closed
    const half = G("s-lid s-lid-half");
    half.appendChild(P(m("M151.6 170.6C157 160.4 166 158.4 172 159C180 159.6 186 165 189 174.8C181 169 166 167.6 151.6 170.6Z"), url("fk")));
    half.appendChild(L(m("M151.4 170C163 166.6 181 167.8 188.6 174.2"), K.lash, lidLine));
    half.appendChild(L(m(FOLD), K.skinShade, 1.4, { opacity: 0.45 }));
    g.appendChild(half);
    const shut = G("s-lid s-lid-shut");
    shut.appendChild(P(m("M151.4 169.5C157 160.4 166 158.4 172 159C180 159.6 186 165 189.2 174.5C184 180.8 174 182.2 166 181.2C160.4 180.4 155 176 151.4 169.5Z"), url("fk")));
    shut.appendChild(L(m("M152.2 171C159 178.8 179 180.6 188.2 175"), K.lash, lidLine));
    if (B.liner) shut.appendChild(L(m("M155.4 175.6L152.4 178.6M160.4 178.6L158.6 182.2"), K.lash, 1.2));
    g.appendChild(shut);
    return g;
  };
  eyes.appendChild(eye(-1));
  eyes.appendChild(eye(1));

  // brows: hers softly arched and fuller near the nose, his straighter and thicker
  const BROW = F.brow;
  const brows = G("s-brows");
  brows.appendChild(P(BROW, K.brow, { cls: "s-brow s-brow-l" }));
  brows.appendChild(P(mirror(BROW), K.brow, { cls: "s-brow s-brow-r" }));
  H.appendChild(brows);

  // mouth shapes
  const mouth = G("s-mouth");
  if (B.beard) manBeard(H, K, url("fc"), defs, id);
  buildMouths(mouth, K, uid, F.lips);
  H.appendChild(mouth);

  if (B.hair === "short") manHair(H, K, url, defs, id);
  else {
    // the strand that falls along her right cheek
    H.appendChild(P("M142 138C133 160 129 184 131 206C133 222 140 236 148 245C152 236 152.4 224 151 212C148.6 200 147 186 148 172C148 160 146 150 142 138Z", url("hr")));
    H.appendChild(L("M139 168C137 190 139 212 146 232", K.hairLight, 2.2, { opacity: 0.4 }));

    // hair over the forehead, with the parting and warm highlights
    const cap = G("s-cap");
    cap.appendChild(P(CAP, url("hr")));
    // a soft sheen across the crown
    cap.appendChild(P("M139 112C150 84 182 64 222 66C196 72 170 88 152 114C146 122 141 132 137 142C136 132 136 122 139 112Z", K.hairLight, { opacity: 0.17 }));
    cap.appendChild(P("M240 66C258 76 271 98 274 124C266 104 254 88 238 78Z", K.hairLight, { opacity: 0.14 }));
    cap.appendChild(L("M227 93C229 80 231 66 234 55", K.hair, 2.2, { opacity: 0.75 }));
    cap.appendChild(L("M220 87C198 77 168 87 146 118", K.hairLight, 4, { opacity: 0.5 }));
    cap.appendChild(L("M224 73C198 59 164 68 141 98", K.hairLight, 3.2, { opacity: 0.38 }));
    cap.appendChild(L("M214 100C194 102 172 110 156 130", K.hairLight, 2.6, { opacity: 0.42 }));
    cap.appendChild(L("M238 72C256 82 269 102 273 128", K.hairLight, 3.2, { opacity: 0.36 }));
    cap.appendChild(L("M234 90C248 100 258 116 264 138", K.hairLight, 2.4, { opacity: 0.3 }));
    H.appendChild(cap);
  }

  // ------------------------------------------------------------ hands
  const handsClip = S("g", { cls: "s-hands", "clip-path": url("dc") });
  flip.appendChild(handsClip);

  const sleeve = (g) => {
    g.appendChild(P("M-28 170L-21.5 8Q0 0 21.5 8L28 170Z", url("ct"), { stroke: K.coatLine, "stroke-width": 2.2, "stroke-linejoin": "round" }));
    g.appendChild(L("M-22.2 20Q0 12 22.2 20", K.coatLine, 2.2));
    g.appendChild(P("M-15 9Q0 3 15 9L14 -2L-14 -2Z", K.top));
  };
  // a slender finger: a little narrower toward a rounded tip
  const finger = (g, x, base, len, angle, fill, w = 9.6, cls) => {
    const h = w / 2;
    const t = w * 0.39;
    const top = base - len;
    const r = S("path", {
      cls,
      fill,
      d: d`M${x - h} ${base + 6}L${x - h} ${base - len * 0.45}L${x - t} ${top + t * 1.1}C${x - t} ${top + t * 0.3} ${x - t * 0.6} ${top} ${x} ${top}C${x + t * 0.6} ${top} ${x + t} ${top + t * 0.3} ${x + t} ${top + t * 1.1}L${x + h} ${base - len * 0.45}L${x + h} ${base + 6}Z`,
    });
    g.appendChild(S("g", { transform: `rotate(${angle} ${x} ${base})` }, r));
    return r;
  };
  const tones = [mix(K.skinLight, K.skin, 0.35), mix(K.skinLight, K.skin, 0.55), mix(K.skinLight, K.skin, 0.8), K.skin];

  // open hand, palm to the viewer; the thumb is on the right of the drawing
  const openHand = (fan) => {
    const g = S("g");
    sleeve(g);
    g.appendChild(L("M15 -17L33 -42", tones[1], 11.6));
    g.appendChild(P("M-13 5C-15 -4 -21 -12 -21 -27C-21 -38 -20 -46 -18.5 -52L18.5 -52C20 -46 21 -38 21 -27C21 -12 15 -4 13 5Q0 10 -13 5Z", url("sk")));
    finger(g, -13.8, -48, 34, -9 * fan, tones[0]);
    finger(g, -4.7, -49, 45, -3.4 * fan, tones[1]);
    finger(g, 4.6, -49, 50, 1.6 * fan, tones[2]);
    finger(g, 13.8, -48, 44, 7 * fan, tones[3]);
    g.appendChild(L("M-12 -23Q0 -15 14 -27", K.skinShade, 1.6, { opacity: 0.45 }));
    g.appendChild(L("M-10 -36Q0 -30 12 -38", K.skinShade, 1.4, { opacity: 0.32 }));
    g.appendChild(L("M9 -8Q6 -20 11 -32", K.skinShade, 1.4, { opacity: 0.35 }));
    return g;
  };
  const place = (cls, transform, inner, flip) => {
    const holder = S("g", { transform: F.hand === 1 ? transform : `${transform} scale(${F.hand})` }, flip ? S("g", { transform: "scale(-1 1)" }, inner) : inner);
    const g = G("s-hand " + cls, holder);
    handsClip.appendChild(g);
    return g;
  };

  // explain: her right hand, open, on the left of the drawing
  place("s-hand-e", "translate(86 354) rotate(-30)", openHand(1));
  // wave: her left hand, on the right of the drawing
  place("s-hand-w", "translate(318 340) rotate(9)", openHand(1.25), true);
  // stop: the open hand held up, fingers together
  place("s-hand-s", "translate(300 336) rotate(3) scale(1.1)", openHand(0.35), true);

  // point and count: index finger up; two more fingers can open for counting
  const pointHand = () => {
    const g = S("g");
    sleeve(g);
    g.appendChild(P("M-13 5C-15 -4 -21 -12 -21 -26C-21 -34 -20 -41 -19 -46L19 -46C20 -41 21 -34 21 -26C21 -12 15 -4 13 5Q0 10 -13 5Z", url("sk")));
    // folded fingers
    g.appendChild(S("rect", { x: -19.4, y: -57, width: 10.4, height: 21, rx: 5.2, fill: tones[3] }));
    g.appendChild(S("rect", { x: -9.6, y: -59, width: 10.4, height: 23, rx: 5.2, fill: tones[2] }));
    g.appendChild(S("rect", { x: 0.2, y: -59, width: 10.4, height: 23, rx: 5.2, fill: tones[1] }));
    g.appendChild(L("M-9.4 -52L-9.4 -41M0.4 -53L0.4 -41", K.skinShade, 1.4, { opacity: 0.5 }));
    // counting fingers (hidden while pointing)
    finger(g, -4.4, -46, 50, -5, tones[1], 9.8, "s-fc s-fc3");
    finger(g, 5.4, -46, 56, 0, tones[2], 9.8, "s-fc s-fc2");
    // index finger and thumb
    finger(g, 14.6, -46, 54, 5, tones[0], 10);
    g.appendChild(L("M17 -18C12 -26 4 -31 -5 -33", tones[1], 11.4));
    return g;
  };
  place("s-hand-p", "translate(318 344) rotate(5)", pointHand(), true);

  // heart: her right hand laid on her chest (the back of the hand shows)
  const heartHand = () => {
    const g = S("g");
    sleeve(g);
    g.appendChild(L("M-15 -14C-22 -22 -25 -32 -24 -42", tones[2], 11));
    g.appendChild(P("M-13 5C-16 -6 -20 -18 -19.5 -42L19.5 -42C20 -18 16 -6 13 5Q0 10 -13 5Z", url("sk")));
    const tips = [
      [-14.4, 36, tones[3]],
      [-4.8, 46, tones[2]],
      [4.8, 50, tones[1]],
      [14.4, 43, tones[0]],
    ];
    for (const [x, len, tone] of tips) {
      finger(g, x, -38, len, x * 0.12, tone, 9.4);
    }
    for (const [x, len] of tips) {
      g.appendChild(S("g", { transform: `rotate(${x * 0.12} ${x} -38)` }, S("rect", { x: x - 3, y: -38 - len + 1.4, width: 6, height: 7.4, rx: 3, fill: B.figure === "man" ? mix(K.skinLight, K.teeth, 0.3) : mix(K.lipLight, K.skinLight, 0.45) })));
    }
    g.appendChild(L("M-13 -41Q-9.6 -44.6 -6 -41M-3 -42Q0.4 -45.6 4 -42M7 -41.6Q10.4 -45 14 -41.6", K.skinShade, 1.3, { opacity: 0.45 }));
    return g;
  };
  place("s-hand-h", "translate(138 386) rotate(58)", heartHand());
  // tie: his hand comes up to the knot of his tie and pinches it between thumb and index finger,
  // a little to its side so that the knot stays in view
  const pinchHand = () => {
    const g = S("g");
    sleeve(g);
    // the back of the hand, turned three-quarters
    g.appendChild(P("M-14 5C-17 -6 -19 -18 -17 -34C-15 -42 -8 -46 0 -46L15 -44C19 -32 19 -16 14 -2Q2 9 -14 5Z", url("sk")));
    // three fingers curled into the palm
    g.appendChild(S("rect", { x: -16, y: -50, width: 11, height: 16, rx: 5.5, fill: tones[3] }));
    g.appendChild(S("rect", { x: -7, y: -53, width: 11, height: 17, rx: 5.5, fill: tones[2] }));
    g.appendChild(L("M-7 -44L-7 -38M2.6 -46L2.6 -40", K.skinShade, 1.3, { opacity: 0.45 }));
    // the index finger bends over to meet the thumb at the knot
    g.appendChild(L("M5 -46C4 -55 -1 -60 -6 -60", tones[1], 9.4));
    g.appendChild(L("M15 -26C14 -40 6 -52 -3 -58", tones[0], 10.2));
    g.appendChild(S("ellipse", { cx: -5, cy: -59, rx: 3.2, ry: 2.4, fill: mix(K.skinLight, K.teeth, 0.3), opacity: 0.8 }));
    return g;
  };
  // the meeting point of thumb and index finger (-5, -59) lands just beside the knot
  if (B.chest === "tie") {
    const a = (-18 * Math.PI) / 180;
    const hx = -5 * F.hand;
    const hy = -59 * F.hand;
    const tx = KNOT.x + 9 - (hx * Math.cos(a) - hy * Math.sin(a));
    const ty = KNOT.y + 1 - (hx * Math.sin(a) + hy * Math.cos(a));
    place("s-hand-t", `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(-18)`, pinchHand());
  }

  return { svg, uid, headBox: F.headBox };
}
