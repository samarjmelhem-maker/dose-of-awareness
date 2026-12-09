// The parts of the drawn form that belong to a man's figure (Dr Omar): his ears, short hair
// with a soft quiff, the groomed beard joined to a moustache, and the shirt collar and tie
// under the coat. They are drawn on the same 400 x 440 drawing, with the same line weights
// and shading as the parts of Dr Salma, and are put between the shared layers by figure.js.

import { S, G, P, L, d, mix, mirror, linear } from "./svg.js";

const url = (id, n) => `url(#${id(n)})`;

// A wider jaw and a squarer chin than hers.
export const MAN_FACE = "M141 160C139 118 163 94 200 94C237 94 261 118 259 160C259 188 256 211 248 228C241 245 222 259 200 259C178 259 159 245 152 228C144 211 141 188 141 160Z";

// Short hair brushed up and back into a raised quiff just right of the middle, with a rounded
// crown. The sides are cropped: they end well above the brows in a cut that slants in toward
// the ears, so that the temples show; the sideburns below them are part of the beard (see
// manBeard).
export const MAN_HAIR =
  "M141.4 134C138.6 113 140.6 96 150.6 82.4C160.8 67.6 177.4 59.4 196 58.2C204.6 57.6 212 55.6 221.4 57C239.4 60 251.8 70.4 255.8 84.4C260.6 100 261.6 118 258.6 134L252.6 128.6C251.6 124.4 249.2 120 245.4 116.4C234.4 108.6 216.4 106.6 202 107C187.6 107.4 171.4 107.6 160.6 114.2C155.4 117.8 151 122.8 147.4 128.6Z";

// Straighter and thicker than hers, and a little closer to the eye.
export const MAN_BROW = "M190.6 151.6C183 148.4 172 146.4 163.4 146.6C157.4 146.8 152 148.8 148 152.6L148.6 155C153 152.6 158 151.4 163.8 151.4C172 151.6 182 153.4 190.2 156.4Z";

// The beard: short and groomed. It starts at the sideburns (inside the outline of the face),
// follows a soft line low on the cheeks to the moustache and wraps the jaw and the chin. It
// has no hole round the mouth: the lips are drawn over it, so the beard always meets them.
// It is drawn in two layers of the same colour: the part on the cheeks and over the lip stays
// still; the part from the mouth down (BEARD_LOW) drops with the jaw, and its lower edge is the
// only lower edge, so that the beard reads as one shape whatever the mouth does.
// The sideburns start at the top of the ears, narrow toward the middle of the ear and then
// widen into the cheeks.
const BEARD_EDGE = "M132 157L145.2 157C144.4 165 144 171 144.2 176.6C144.5 180.6 145.5 183 146.6 185C147.8 197 154.6 207.6 161 214.4C166 219.6 171.6 221 176.2 220C180.6 213.6 189.4 210.6 200 212.4C210.6 210.6 219.4 213.6 223.8 220C228.4 221 234 219.6 239 214.4C245.4 207.6 252.2 197 253.4 185C254.5 183 255.5 180.6 255.8 176.6C256 171 255.6 165 254.8 157L268 157";
const BEARD_UP = BEARD_EDGE + "L268 228L132 228Z";
// the line along the cheeks, where the beard is a little lighter and softer
const CHEEK_LINE = "M146.6 185C147.8 197 154.6 207.6 161 214.4C166 219.6 171.6 221 176.2 220";
const BEARD_LOW = "M132 222L268 222L268 270L132 270Z";
// the stubble round the edge of the cheeks: a little wider than the beard and faint
const STUBBLE_EDGE = "M145.2 182C146.2 196 152.8 206 159.6 212.2C164.8 217.2 170.6 218.4 175 217.4C179.6 210.8 189 208 200 209.8C211 208 220.4 210.8 225 217.4C229.4 218.4 235.2 217.2 240.4 212.2C247.2 206 253.8 196 254.8 182";

// the beard is a little lighter and warmer than the hair of the head, so that it reads as short
export const beardTone = (K) => mix(K.hairMid, K.hairLight, 0.45);

// A small number generator that gives the same strokes every time (the pictures are compared).
function seeded(n) {
  let x = n >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

// Short strokes that give the beard its soft texture, laid along the way the hair grows: down
// the cheeks and round the chin towards the middle.
function beardStrokes(K, top = 0) {
  const rnd = seeded(7);
  let dark = "";
  let lit = "";
  for (let i = 0; i < 170; i++) {
    const x = 146 + rnd() * 108;
    const y = 196 + rnd() * 62;
    // leave the clearing round the mouth alone
    if (Math.abs(x - 200) < 22 && y > 218 && y < 238) continue;
    if (y < top) continue;
    const toward = (200 - x) / 54; // -1 .. 1
    const len = 2 + rnd() * 2;
    const dx = toward * len * 0.55;
    const dy = len * (1 - Math.abs(toward) * 0.35);
    const seg = d`M${x} ${y}L${x + dx} ${y + dy}`;
    if (rnd() < 0.55) dark += seg;
    else lit += seg;
  }
  return { dark, lit };
}

// Both ears show under the short hair (they are drawn before the face).
export function manEars(H, K) {
  const EAR = "M144 165C134 158 126 169 129 184C131 196 139 204 147 199Z";
  const FOLD = "M140 171C135 176 135 187 141 193";
  H.appendChild(P(EAR, mix(K.skin, K.skinShade, 0.6)));
  H.appendChild(L(FOLD, K.skinShade, 1.6, { opacity: 0.7 }));
  H.appendChild(P(mirror(EAR), mix(K.skin, K.skinShade, 0.32)));
  H.appendChild(L(mirror(FOLD), K.skinShade, 1.6, { opacity: 0.6 }));
}

// clip: the paint server address of the outline of the face; defs and id: for its own clips
export function manBeard(H, K, clip, defs, id) {
  const tone = beardTone(K);
  // the beard is solid, with the warmth of the skin mixed in, so that its two layers match
  const fill = mix(tone, K.skin, 0.14);
  const { dark, lit } = beardStrokes(K);
  const lowStrokes = beardStrokes(K, 226);

  // stubble: the soft edge on the cheeks (behind the beard, so it only shows above its edge)
  const stubble = S("g", { "clip-path": clip });
  stubble.appendChild(S("path", { d: STUBBLE_EDGE + "L262 184L262 237L138 237L138 184Z", fill: tone, opacity: 0.16 }));
  H.appendChild(stubble);

  // the lower part: it stretches down with the jaw (class s-jaw, see avatar.css); its clip moves
  // with it
  const low = S("g", { cls: "s-jaw s-beard-jaw" });
  const lowIn = S("g", { "clip-path": clip });
  lowIn.appendChild(P(BEARD_LOW, fill));
  lowIn.appendChild(L(lowStrokes.dark, K.hair, 0.9, { opacity: 0.2 }));
  lowIn.appendChild(L(lowStrokes.lit, K.hairLight, 0.9, { opacity: 0.22 }));
  // a small, narrow tuft under the lower lip, only a little darker than the beard
  lowIn.appendChild(P("M196 239.4C198.6 240.2 201.4 240.2 204 239.4C202.8 242.6 201.4 245 200 246.6C198.6 245 197.2 242.6 196 239.4Z", mix(fill, K.hair, 0.12), { opacity: 0.35 }));
  // depth along the jaw on both sides (fading before the middle of the chin)
  lowIn.appendChild(L("M151 226C157 241 170 251 186 255.6", K.hair, 6, { opacity: 0.22 }));
  lowIn.appendChild(L(mirror("M151 226C157 241 170 251 186 255.6"), K.hair, 6, { opacity: 0.16 }));
  low.appendChild(lowIn);
  H.appendChild(low);

  // the still part: sideburns, cheeks and the moustache
  const g = S("g", { cls: "s-beard", "clip-path": clip });
  defs.appendChild(linear(id("sb"), 0, 157, 0, 200, [[0, fill, 0.5], [0.4, fill, 0.85], [1, fill, 1]], true));
  g.appendChild(P(BEARD_UP, url(id, "sb")));
  defs.appendChild(S("clipPath", { id: id("bd") }, S("path", { d: BEARD_UP })));
  const tex = S("g", { "clip-path": `url(#${id("bd")})` });
  tex.appendChild(L(dark, K.hair, 0.9, { opacity: 0.2 }));
  tex.appendChild(L(lit, K.hairLight, 0.9, { opacity: 0.22 }));
  tex.appendChild(L(mirror("M160 222C165 230 170 234 176 236"), K.hairLight, 3, { opacity: 0.16 }));
  // a lighter band along the cheek line, about 4 deep, so that the edge is soft
  const soft = mix(fill, K.skin, 0.32);
  tex.appendChild(L(CHEEK_LINE, soft, 8, { opacity: 0.45 }));
  tex.appendChild(L(mirror(CHEEK_LINE), soft, 8, { opacity: 0.45 }));
  g.appendChild(tex);
  // the moustache: two halves that part under the nose, a little darker than the beard; its
  // lower edge sits above the upper lip, so that the line of the lip and its corners show
  const MOUSTACHE = "M180.4 220.2C183 213.8 190.4 211 200 212.8C209.6 211 217 213.8 219.6 220.2C214.6 217.8 208 217.2 200 219C192 217.2 185.4 217.8 180.4 220.2Z";
  g.appendChild(P(MOUSTACHE, mix(tone, K.hair, 0.25), { opacity: 0.85 }));
  g.appendChild(L("M200 213.6L200 218.6", mix(tone, K.hairLight, 0.5), 1.1, { opacity: 0.6 }));
  // its hairs fan out from the middle
  const fan = [];
  for (let i = 0; i < 7; i++) {
    const x = 183 + i * 2.5;
    fan.push(d`M${x + 1.4} ${214.4 + i * 0.1}L${x - 0.8} ${219.2 - Math.abs(i - 3) * 0.3}`);
  }
  const fanL = fan.join("");
  g.appendChild(L(fanL, K.hairLight, 0.9, { opacity: 0.28 }));
  g.appendChild(L(mirror(fanL), K.hairLight, 0.9, { opacity: 0.22 }));
  H.appendChild(g);
}

export function manHair(H, K, url) {
  const cap = G("s-cap");
  cap.appendChild(P(MAN_HAIR, url("hr")));
  // a little darker over the ears, where the sides are cropped
  const SIDE = "M141.4 134C138.6 113 140.6 96 150.6 82.4C145.6 100 145.8 118 147.4 128.6Z";
  cap.appendChild(P(SIDE, K.hair, { opacity: 0.4 }));
  cap.appendChild(P(mirror(SIDE), K.hair, { opacity: 0.28 }));
  // the quiff: brushed up from a soft peak just off the middle and swept back
  cap.appendChild(P("M158 112C164 92 182 76 214 70C196 80 182 92 172 106C167 109 162 111 158 114Z", K.hairLight, { opacity: 0.16 }));
  cap.appendChild(L("M166 108C172 90 186 77 206 70", K.hairLight, 3, { opacity: 0.42 }));
  cap.appendChild(L("M182 106C190 90 204 79 226 73", K.hairLight, 2.6, { opacity: 0.36 }));
  cap.appendChild(L("M200 106C210 93 225 84 243 82", K.hairLight, 2.2, { opacity: 0.3 }));
  cap.appendChild(L("M220 107C231 99 242 97 251 101", K.hairLight, 1.8, { opacity: 0.24 }));
  cap.appendChild(L("M154 122C153 104 161 88 178 76", K.hairLight, 2, { opacity: 0.22 }));
  // the roots along the forehead: a soft, slightly uneven hairline
  cap.appendChild(L("M147.6 128.4C151 122.8 155.4 117.8 160.6 114.2C171.4 107.6 187.6 107.4 202 107C216.4 106.6 232.4 108.6 245.4 116.4C249.2 120 251.6 124.4 252.4 128.4", K.hair, 2, { opacity: 0.4 }));
  // the quiff lifts at the front: a soft light along its swept edge
  cap.appendChild(L("M190 66C200 60 210 58 221 58.6", K.hairLight, 2.4, { opacity: 0.3 }));
  H.appendChild(cap);
}

// Shirt, collar and tie in the opening of the coat (drawn before the front panels of the coat).
// The collar is closed at the throat, with the knot of the tie between its two points.
export const KNOT = { x: 200, y: 290 };
export function manShirt(body, K, defs, id, url) {
  defs.appendChild(linear(id("sh"), 0, 0, 0, 1, [[0, K.shirt], [1, K.shirtShade]]));
  defs.appendChild(linear(id("ti"), 0, 0, 1, 0, [[0, K.tieLight], [0.45, K.tie], [1, K.tieShade]]));
  body.appendChild(P("M162 299L165 276C176 281 188 283.6 200 283.6C212 283.6 224 281 235 276L238 299L232 372L210 440L190 440L168 372Z", url("sh")));
  // the shade that the collar and the lapels cast on the shirt
  body.appendChild(L("M166 306L171 372L190 438", K.shirtShade, 5, { opacity: 0.55 }));
  body.appendChild(L("M234 306L229 372L210 438", K.shirtShade, 4, { opacity: 0.35 }));
  // the band of the collar round the neck
  const edge = { stroke: mix(K.shirtShade, K.coatLine, 0.3), "stroke-width": 1.6, "stroke-linejoin": "round" };
  body.appendChild(P("M164 274.4C175.6 279.8 187.8 282 200 282C212.2 282 224.4 279.8 236 274.4L237.3 279C225.6 284.8 212.9 287.4 200 287.4C187.1 287.4 174.4 284.8 162.7 279Z", K.shirtLight, edge));
  // the tie: blade, then the knot
  const tie = G("s-tie");
  tie.appendChild(P("M196.6 296C198.6 297 201.4 297 203.4 296L213 440L187 440Z", url("ti")));
  tie.appendChild(L("M198.4 302L192.6 436", K.tieLight, 2, { opacity: 0.4 }));
  tie.appendChild(P("M194.4 285.4C198 286.6 202 286.6 205.6 285.4L203.8 296C201.4 297 198.6 297 196.2 296Z", K.tie));
  tie.appendChild(P("M195.6 286.6C198.4 287.6 201.6 287.6 204.4 286.6L203.6 290.6C201.2 291.4 198.8 291.4 196.4 290.6Z", K.tieLight, { opacity: 0.55 }));
  tie.appendChild(L("M199.4 297.6L200 306", K.tieShade, 1.4, { opacity: 0.6 }));
  body.appendChild(tie);
  // the two points of the collar, closed over the upper corners of the knot
  const LEAF = "M165 276.6C174.6 283.4 186.4 287.4 196.8 287.8L187.6 311.6C177.6 306.4 168.6 302 161.6 298.6C162.4 291 163.4 283.6 165 276.6Z";
  body.appendChild(S("path", { d: LEAF, fill: K.shirtShade, opacity: 0.5, transform: "translate(1.2 3)" }));
  body.appendChild(S("path", { d: mirror(LEAF), fill: K.shirtShade, opacity: 0.5, transform: "translate(-1.2 3)" }));
  body.appendChild(P(LEAF, mix(K.shirtLight, K.shirt, 0.45), edge));
  body.appendChild(P(mirror(LEAF), K.shirtLight, edge));
}
