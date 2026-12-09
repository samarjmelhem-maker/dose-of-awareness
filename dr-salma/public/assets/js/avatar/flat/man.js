// The parts of the drawn form that belong to a man's figure (Dr Omar): his ears, short hair
// with a soft quiff, the groomed beard joined to a moustache, and the shirt collar and tie
// under the coat. They are drawn on the same 400 x 440 drawing, with the same line weights
// and shading as the parts of Dr Salma, and are put between the shared layers by figure.js.

import { S, G, P, L, d, mix, mirror, linear } from "./svg.js";

const url = (id, n) => `url(#${id(n)})`;

// A wider jaw and a squarer chin than hers.
export const MAN_FACE = "M141 160C139 118 163 94 200 94C237 94 261 118 259 160C259 188 256 211 248 228C241 245 222 259 200 259C178 259 159 245 152 228C144 211 141 188 141 160Z";

// Short hair brushed up and back from a soft peak just off the middle, with a rounded crown.
// The sides are cropped: they end above the ears, and the sideburns below them are part of
// the beard (see manBeard), so that the temples show.
export const MAN_HAIR =
  "M141.4 146C138.6 122 140.6 101 151.4 86.4C162.6 71.4 180 64 199 63.2C222 62.4 243 70 253.2 84.4C261.6 97 262.4 122 258.6 146L253.4 145C252.6 133 249.6 123 243.4 116.4C232.4 108.6 216.4 106.6 202 107C187.6 107.4 171.4 107.6 160.6 114.2C153 120 149.2 131.4 147.2 145Z";

// Straighter and thicker than hers, and a little closer to the eye.
export const MAN_BROW = "M190.6 151.6C183 148.4 172 146.4 163.4 146.6C157.4 146.8 152 148.8 148 152.6L148.6 155C153 152.6 158 151.4 163.8 151.4C172 151.6 182 153.4 190.2 156.4Z";

// The beard: short and groomed. It starts at the sideburns (inside the outline of the face),
// follows a soft line low on the cheeks to the moustache and wraps the jaw and the chin. It
// has no hole round the mouth: the lips are drawn over it, so the beard always meets them.
// It is drawn in two layers of the same colour: the part on the cheeks and over the lip stays
// still; the part from the mouth down (BEARD_LOW) drops with the jaw, and its lower edge is the
// only lower edge, so that the beard reads as one shape whatever the mouth does.
const BEARD_EDGE = "M132 140L152.2 140C151.8 156 151.6 170 151.8 184C152.4 197 155.4 207.6 161 214.4C166 219.6 171.6 221 176.2 220C180.6 213.6 189.4 210.6 200 212.4C210.6 210.6 219.4 213.6 223.8 220C228.4 221 234 219.6 239 214.4C244.6 207.6 247.6 197 248.2 184C248.4 170 248.2 156 247.8 140L268 140";
const BEARD_UP = BEARD_EDGE + "L268 237L132 237Z";
const BEARD_LOW = "M132 222L268 222L268 270L132 270Z";
// the stubble round the edge of the cheeks: a little wider than the beard and faint
const STUBBLE_EDGE = "M150.4 184C151.2 196 154.6 205.6 159.8 212C164.8 217.2 170.6 218.4 175 217.4C179.6 210.8 189 208 200 209.8C211 208 220.4 210.8 225 217.4C229.4 218.4 235.2 217.2 240.2 212C245.4 205.6 248.8 196 249.6 184";

// the beard is a little lighter and warmer than the hair of the head, so that it reads as short
export const beardTone = (K) => mix(K.hairMid, K.hairLight, 0.22);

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
function beardStrokes(K) {
  const rnd = seeded(7);
  let dark = "";
  let lit = "";
  for (let i = 0; i < 170; i++) {
    const x = 146 + rnd() * 108;
    const y = 196 + rnd() * 62;
    // leave the clearing round the mouth alone
    if (Math.abs(x - 200) < 22 && y > 218 && y < 238) continue;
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

  // the lower part: it drops with the jaw (class s-jaw); its clip moves with it
  const low = S("g", { cls: "s-jaw s-beard-jaw" });
  const lowIn = S("g", { "clip-path": clip });
  lowIn.appendChild(P(BEARD_LOW, fill));
  lowIn.appendChild(L(dark, K.hair, 0.9, { opacity: 0.2 }));
  lowIn.appendChild(L(lit, K.hairLight, 0.9, { opacity: 0.22 }));
  // a little thinner under the lower lip, never bare
  lowIn.appendChild(S("ellipse", { cx: 200, cy: 241.6, rx: 10.5, ry: 4, fill: mix(fill, K.skin, 0.3), opacity: 0.6 }));
  // depth along the jaw on both sides, a soft light on the chin
  lowIn.appendChild(L("M151 226C158 244 177 257 200 258.4", K.hair, 6, { opacity: 0.22 }));
  lowIn.appendChild(L(mirror("M151 226C158 244 177 257 200 258.4"), K.hair, 6, { opacity: 0.16 }));
  lowIn.appendChild(L("M189 249C195 251 205 251 211 249", K.hairLight, 2.2, { opacity: 0.24 }));
  low.appendChild(lowIn);
  H.appendChild(low);

  // the still part: sideburns, cheeks and the moustache
  const g = S("g", { cls: "s-beard", "clip-path": clip });
  // stubble: the soft edge on the cheeks
  g.appendChild(S("path", { d: STUBBLE_EDGE + "L262 184L262 237L138 237L138 184Z", fill: tone, opacity: 0.16 }));
  defs.appendChild(linear(id("sb"), 0, 140, 0, 200, [[0, fill, 0.35], [0.45, fill, 0.8], [1, fill, 1]], true));
  g.appendChild(P(BEARD_UP, url(id, "sb")));
  defs.appendChild(S("clipPath", { id: id("bd") }, S("path", { d: BEARD_UP })));
  const tex = S("g", { "clip-path": `url(#${id("bd")})` });
  tex.appendChild(L(dark, K.hair, 0.9, { opacity: 0.2 }));
  tex.appendChild(L(lit, K.hairLight, 0.9, { opacity: 0.22 }));
  tex.appendChild(L(mirror("M160 222C165 230 170 234 176 236"), K.hairLight, 3, { opacity: 0.16 }));
  g.appendChild(tex);
  // the sideburns: a slightly uneven inner edge, so they do not read as a straight band
  g.appendChild(L("M151.6 146C151 158 151.8 170 151.2 182", fill, 1.6, { opacity: 0.5, "stroke-dasharray": "3 2.2" }));
  g.appendChild(L(mirror("M151.6 146C151 158 151.8 170 151.2 182"), fill, 1.6, { opacity: 0.5, "stroke-dasharray": "3 2.2" }));
  // the moustache: two halves that part under the nose, a little darker than the beard; its
  // lower edge sits above the upper lip, so that the line of the lip and its corners show
  const MOUSTACHE = "M178.4 221.2C181.4 214 189.6 211 200 212.8C210.4 211 218.6 214 221.6 221.2C216 218.4 208.6 217.6 200 219.4C191.4 217.6 184 218.4 178.4 221.2Z";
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
  const SIDE = "M141.4 146C138.6 122 140.6 101 151.4 86.4C146.4 104 146.6 126 147.2 145Z";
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
  cap.appendChild(L("M147.8 144C149.4 131.4 153 120 160.6 114.2C171.4 107.6 187.6 107.4 202 107C216.4 106.6 232.4 108.6 243.4 116.4C249.6 123 252.6 133 253 144", K.hair, 2, { opacity: 0.4 }));
  H.appendChild(cap);
}

// Shirt, collar and tie in the opening of the coat (drawn before the front panels of the coat).
// The collar is closed at the throat, with the knot of the tie between its two points.
export const KNOT = { x: 200, y: 290 };
export function manShirt(body, K, defs, id, url) {
  defs.appendChild(linear(id("sh"), 0, 0, 0, 1, [[0, K.shirt], [1, K.shirtShade]]));
  defs.appendChild(linear(id("ti"), 0, 0, 1, 0, [[0, K.tieLight], [0.45, K.tie], [1, K.tieShade]]));
  body.appendChild(P("M162 299L171 276C180 281 190 283.6 200 283.6C210 283.6 220 281 229 276L238 299L232 372L210 440L190 440L168 372Z", url("sh")));
  // the shade that the collar and the lapels cast on the shirt
  body.appendChild(L("M166 306L171 372L190 438", K.shirtShade, 5, { opacity: 0.55 }));
  body.appendChild(L("M234 306L229 372L210 438", K.shirtShade, 4, { opacity: 0.35 }));
  // the band of the collar round the neck
  const edge = { stroke: mix(K.shirtShade, K.coatLine, 0.3), "stroke-width": 1.6, "stroke-linejoin": "round" };
  body.appendChild(P("M170.6 274.4C180 279.6 190 282 200 282C210 282 220 279.6 229.4 274.4L230.6 279C221 284.6 210.6 287.4 200 287.4C189.4 287.4 179 284.6 169.4 279Z", K.shirtLight, edge));
  // the tie: blade, then the knot
  const tie = G("s-tie");
  tie.appendChild(P("M196.6 296C198.6 297 201.4 297 203.4 296L213 440L187 440Z", url("ti")));
  tie.appendChild(L("M198.4 302L192.6 436", K.tieLight, 2, { opacity: 0.4 }));
  tie.appendChild(P("M194.4 285.4C198 286.6 202 286.6 205.6 285.4L203.8 296C201.4 297 198.6 297 196.2 296Z", K.tie));
  tie.appendChild(P("M195.6 286.6C198.4 287.6 201.6 287.6 204.4 286.6L203.6 290.6C201.2 291.4 198.8 291.4 196.4 290.6Z", K.tieLight, { opacity: 0.55 }));
  tie.appendChild(L("M199.4 297.6L200 306", K.tieShade, 1.4, { opacity: 0.6 }));
  body.appendChild(tie);
  // the two points of the collar, closed over the upper corners of the knot
  const LEAF = "M171.4 276.6C179 283 188.4 287 196.8 287.8L187.6 311.6C177.6 306.4 168.6 302 161.6 298.6C164.6 291 167.8 283.6 171.4 276.6Z";
  body.appendChild(S("path", { d: LEAF, fill: K.shirtShade, opacity: 0.5, transform: "translate(1.2 3)" }));
  body.appendChild(S("path", { d: mirror(LEAF), fill: K.shirtShade, opacity: 0.5, transform: "translate(-1.2 3)" }));
  body.appendChild(P(LEAF, mix(K.shirtLight, K.shirt, 0.45), edge));
  body.appendChild(P(mirror(LEAF), K.shirtLight, edge));
}
