// The parts of the drawn form that belong to a man's figure (Dr Omar): his ears, short hair
// with a soft quiff, the groomed beard joined to a moustache, and the shirt collar and tie
// under the coat. They are drawn on the same 400 x 440 drawing, with the same line weights
// and shading as the parts of Dr Salma, and are put between the shared layers by figure.js.

import { S, G, P, L, d, mix, mirror, linear } from "./svg.js";

// A wider jaw and a squarer chin than hers.
export const MAN_FACE = "M141 160C139 118 163 94 200 94C237 94 261 118 259 160C259 188 256 211 248 228C241 245 222 259 200 259C178 259 159 245 152 228C144 211 141 188 141 160Z";

// Short hair brushed up and back into a soft quiff. The top is full; the sides are cropped close
// (see manHair), so that the temples and the ears show.
export const MAN_HAIR =
  "M144.6 136C139.6 116 140.6 95 151.6 80.6C163 65 183 56.4 206 55.6C229 55 248 63.4 255.6 79.6C261.6 93 260.6 115 255.4 136L251.4 135C250.8 125 247.6 116.4 240.6 111.6C229.6 106.6 214.6 107.4 200.6 108C186.6 108.4 171 106.4 159.6 111.6C152.4 116.4 149.4 125 148.6 135Z";

// Straighter and thicker than hers, and a little closer to the eye.
export const MAN_BROW = "M190.6 151.6C183 148.4 172 146.4 163.4 146.6C157.4 146.8 152 148.8 148 152.6L148.6 155C153 152.6 158 151.4 163.8 151.4C172 151.6 182 153.4 190.2 156.4Z";

// The beard: short and groomed. It starts at the sideburns, follows a soft line low on the
// cheeks to the moustache, wraps the jaw and the chin, and leaves a clearing round the mouth so
// that every mouth shape reads inside it. It is drawn inside the outline of the face.
const BEARD_EDGE = "M143.4 189C146 202 151.6 212.4 160 218.4C166 222.4 171.6 223.4 176.4 222C180.6 215.6 189.4 212.6 200 214.4C210.6 212.6 219.4 215.6 223.6 222C228.4 223.4 234 222.4 240 218.4C248.4 212.4 254 202 256.6 189";
const BEARD_OUT = BEARD_EDGE + "L264 189L264 264L136 264L136 189Z";
const BEARD_MOUTH = "M181 226.4C187 223.6 194 224 200 225.6C206 224 213 223.6 219 226.4C216.4 232.6 209.6 236.2 200 236.2C190.4 236.2 183.6 232.6 181 226.4Z";
// the stubble round the edge: a little wider than the beard and fainter
const STUBBLE_EDGE = "M142.6 183C145 198 150.4 209.6 158.6 215.6C164.6 219.8 170.6 220.6 175 219.4C179.6 212.4 189 209.6 200 211.4C211 209.6 220.4 212.4 225 219.4C229.4 220.6 235.4 219.8 241.4 215.6C249.6 209.6 255 198 257.4 183";
const STUBBLE_MOUTH = "M183 227.4C188 225.6 194 226 200 227.2C206 226 212 225.6 217 227.4C214.6 231.6 208.6 234 200 234C191.4 234 185.4 231.6 183 227.4Z";
const BEARD_JAW = "M151 227C159 245.6 177.6 259.8 200 259.8C222.4 259.8 241 245.6 249 227Z";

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

// The part of the beard that drops with the jaw when the mouth opens wide (behind the rest).
export function manBeardJaw(K) {
  return P(BEARD_JAW, beardTone(K), { cls: "s-jaw s-beard-jaw" });
}

// clip: the paint server address of the outline of the face; defs and id: for its own clip
export function manBeard(H, K, clip, defs, id) {
  const tone = beardTone(K);
  const g = S("g", { cls: "s-beard", "clip-path": clip });
  // stubble: the soft edge on the skin
  g.appendChild(S("path", { d: STUBBLE_EDGE + "L264 183L264 264L136 264L136 183Z" + STUBBLE_MOUTH, fill: tone, "fill-rule": "evenodd", opacity: 0.22 }));
  // the beard itself, with the skin's warmth showing faintly through
  const shape = BEARD_OUT + BEARD_MOUTH;
  g.appendChild(S("path", { d: shape, fill: tone, "fill-rule": "evenodd", opacity: 0.82 }));
  defs.appendChild(S("clipPath", { id: id("bd") }, S("path", { d: shape, "clip-rule": "evenodd" })));
  const tex = S("g", { "clip-path": `url(#${id("bd")})` });
  const { dark, lit } = beardStrokes(K);
  tex.appendChild(L(dark, K.hair, 0.9, { opacity: 0.2 }));
  tex.appendChild(L(lit, K.hairLight, 0.9, { opacity: 0.22 }));
  // depth under the jaw and light on the side that faces the light
  tex.appendChild(L("M151 224C159 244 178 257 200 258", K.hair, 7, { opacity: 0.32 }));
  tex.appendChild(L(mirror("M160 222C167 238 182 248 198 250"), K.hairLight, 4, { opacity: 0.22 }));
  tex.appendChild(L("M189 248C195 250 205 250 211 248", K.hairLight, 2.2, { opacity: 0.24 }));
  g.appendChild(tex);
  // the moustache: two halves that part under the nose, a little darker than the beard
  const MOUSTACHE = "M177.2 223.4C180.6 216 189.4 212.8 200 214.8C210.6 212.8 219.4 216 222.8 223.4C217 220.6 209 220 200 222C191 220 183 220.6 177.2 223.4Z";
  g.appendChild(P(MOUSTACHE, tone, { opacity: 0.9 }));
  g.appendChild(L("M200 215.6L200 221.2", mix(K.skin, tone, 0.45), 1.3, { opacity: 0.7 }));
  // its hairs fan out from the middle; the lowest edge catches a little light
  const fan = [];
  for (let i = 0; i < 7; i++) {
    const x = 182 + i * 2.6;
    fan.push(d`M${x + 1.4} ${216.6 + i * 0.1}L${x - 0.8} ${221.6 - Math.abs(i - 3) * 0.3}`);
  }
  const fanL = fan.join("");
  g.appendChild(L(fanL, K.hairLight, 0.9, { opacity: 0.3 }));
  g.appendChild(L(mirror(fanL), K.hairLight, 0.9, { opacity: 0.24 }));
  g.appendChild(L("M178.6 222.6C185 220.4 192 220 200 221.8C208 220 215 220.4 221.4 222.6", K.hair, 1.1, { opacity: 0.35 }));
  H.appendChild(g);
}

export function manHair(H, K, url, defs, id) {
  // the sides, cropped close: from the temple down in front of the ear into a sideburn that
  // thins as it meets the beard; the skin shows a little through them
  const sides = G("s-sides");
  const SIDE = "M149.4 128C144.6 128.4 141.4 130 140.4 136C139.4 150 139.8 164 141.2 176C141.8 182 142.4 187 143 192L146.8 191C146.2 183 145.8 174 146 164C146.2 152 147.2 140 150.4 132Z";
  defs.appendChild(linear(id("sd"), 0, 0, 0, 1, [[0, mix(K.hair, K.hairMid, 0.4)], [0.22, mix(K.hairMid, K.skinShade, 0.2), 0.8], [0.55, mix(K.hairMid, K.skinShade, 0.4), 0.55], [1, mix(K.hairMid, K.hairLight, 0.22), 0.8]]));
  sides.appendChild(P(SIDE, url("sd"), { opacity: 0.92 }));
  sides.appendChild(P(mirror(SIDE), url("sd"), { opacity: 0.92 }));
  H.appendChild(sides);

  const cap = G("s-cap");
  cap.appendChild(P(MAN_HAIR, url("hr")));
  // the top catches the light as it sweeps up and back; a little darker over the ears
  cap.appendChild(P("M144.6 136C139.6 116 140.6 95 151.6 80.6C147.6 100 147.4 118 148.6 135Z", K.hair, { opacity: 0.45 }));
  cap.appendChild(P(mirror("M144.6 136C139.6 116 140.6 95 151.6 80.6C147.6 100 147.4 118 148.6 135Z"), K.hair, { opacity: 0.3 }));
  cap.appendChild(P("M156 112C163 90 190 72 236 68C212 76 190 88 176 104C169 108 162 110 156 114Z", K.hairLight, { opacity: 0.18 }));
  cap.appendChild(L("M163 106C173 88 196 75 230 71", K.hairLight, 3.4, { opacity: 0.46 }));
  cap.appendChild(L("M182 104C194 90 213 81 242 81", K.hairLight, 2.8, { opacity: 0.38 }));
  cap.appendChild(L("M204 106C217 94 234 89 251 94", K.hairLight, 2.4, { opacity: 0.32 }));
  cap.appendChild(L("M226 106C237 100 246 101 253 108", K.hairLight, 2, { opacity: 0.26 }));
  cap.appendChild(L("M153 124C153 104 166 84 194 70", K.hairLight, 2.4, { opacity: 0.26 }));
  // the roots along the forehead: a soft, slightly uneven hairline
  cap.appendChild(L("M149 134C149.6 125 152.6 116.4 159.6 111.6C171 106.4 186.6 108.4 200.6 108C214.6 107.4 229.6 106.6 240.6 111.6C247.6 116.4 250.8 125 251.4 134", K.hair, 2.2, { opacity: 0.45 }));
  H.appendChild(cap);
}

// Shirt, collar and tie in the opening of the coat (drawn before the front panels of the coat).
export function manShirt(body, K, defs, id, url) {
  defs.appendChild(linear(id("sh"), 0, 0, 0, 1, [[0, K.shirt], [1, K.shirtShade]]));
  defs.appendChild(linear(id("ti"), 0, 0, 1, 0, [[0, K.tieLight], [0.45, K.tie], [1, K.tieShade]]));
  body.appendChild(P("M162 299L176 286L200 305L224 286L238 299L232 372L210 440L190 440L168 372Z", url("sh")));
  // the shade that the collar and the lapels cast on the shirt
  body.appendChild(L("M166 306L171 372L190 438", K.shirtShade, 5, { opacity: 0.55 }));
  body.appendChild(L("M234 306L229 372L210 438", K.shirtShade, 4, { opacity: 0.35 }));
  // the tie: knot and blade
  const tie = G("s-tie");
  tie.appendChild(P("M195.4 318C198 319.6 202 319.6 204.6 318L213 440L187 440Z", url("ti")));
  tie.appendChild(L("M197.6 324L192.6 436", K.tieLight, 2, { opacity: 0.45 }));
  tie.appendChild(P("M192.4 303.4C197 305.8 203 305.8 207.6 303.4L205.4 318.4C202 320.2 198 320.2 194.6 318.4Z", K.tie));
  tie.appendChild(L("M193.6 305.4C197.4 307 202.6 307 206.4 305.4", K.tieLight, 1.6, { opacity: 0.6 }));
  tie.appendChild(L("M198.4 320.6L199.4 331", K.tieShade, 1.5, { opacity: 0.7 }));
  body.appendChild(tie);
  // the two leaves of the collar, closed at the knot
  const LEAF = "M176 285.6C182 294 191 300.4 200.4 304.6L188 327.4C177 319.4 167.4 309.4 162 298.6C166.6 294 171 290 176 285.6Z";
  const edge = { stroke: mix(K.shirtShade, K.coatLine, 0.3), "stroke-width": 1.8, "stroke-linejoin": "round" };
  body.appendChild(S("path", { d: LEAF, fill: K.shirtShade, opacity: 0.5, transform: "translate(1.2 3)" }));
  body.appendChild(S("path", { d: mirror(LEAF), fill: K.shirtShade, opacity: 0.5, transform: "translate(-1.2 3)" }));
  body.appendChild(P(LEAF, mix(K.shirtLight, K.shirt, 0.45), edge));
  body.appendChild(P(mirror(LEAF), K.shirtLight, edge));
}
