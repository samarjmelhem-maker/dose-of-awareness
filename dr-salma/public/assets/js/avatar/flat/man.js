// The parts of the drawn form that belong to a man's figure (Dr Omar): his ears, short hair
// with a soft quiff, the groomed beard joined to a moustache, and the shirt collar and tie
// under the coat. They are drawn on the same 400 x 440 drawing, with the same line weights
// and shading as the parts of Dr Salma, and are put between the shared layers by figure.js.

import { S, G, P, L, mix, mirror, linear } from "./svg.js";

// A wider jaw and a squarer chin than hers.
export const MAN_FACE = "M141 160C139 118 163 94 200 94C237 94 261 118 259 160C259 188 256 211 248 228C241 245 222 259 200 259C178 259 159 245 152 228C144 211 141 188 141 160Z";

// Short hair brushed up and back: close at the sides, fuller on top, sideburns down to the beard.
export const MAN_HAIR =
  "M142 178C138.5 162 137 140 138 120C140 92 160 66 194 60C210 56 232 56 246 66C258 76 263 98 262 120C263 140 261.5 162 258 178L253.5 177C254.5 164 254.5 150 253 138C252 124 248.4 111 241 106.4C228 101.6 214 104.6 200 104C186 103.4 172 101.6 159 106.4C151.6 111 148 124 147 138C145.5 150 145.5 164 146.5 177Z";

// Straighter and thicker than hers, and a little closer to the eye.
export const MAN_BROW = "M190.6 151C183 147.6 172 145.4 163.4 145.6C157.4 145.8 152 148 148 152.4L148.6 155.2C153 152.4 158 151.2 163.8 151.2C172 151.4 182 153.6 190.2 157Z";

// The beard: from the sideburns along a soft cheek line to the moustache, round the jaw and
// the chin, with a clearing round the mouth so that every mouth shape reads inside it. It is
// drawn inside the outline of the face.
const BEARD_EDGE = "M146.5 176C148 194 152 208 161 215.5C167 220 172.4 221.4 177 219.4C181.6 214 190 210.6 200 213C210 210.6 218.4 214 223 219.4C227.6 221.4 233 220 239 215.5C248 208 252 194 253.5 176";
const BEARD_OUT = BEARD_EDGE + "L264 176L264 264L136 264L136 176Z";
const BEARD_MOUTH = "M178.4 226C183.6 221.4 191.6 220.4 200 222C208.4 220.4 216.4 221.4 221.6 226C217.8 234.8 209.6 239 200 239C190.4 239 182.2 234.8 178.4 226Z";
const BEARD_JAW = "M151 227C159 245.6 177.6 259.8 200 259.8C222.4 259.8 241 245.6 249 227Z";

export const beardTone = (K) => mix(K.hair, K.hairMid, 0.5);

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

// clip: the paint server address of the outline of the face
export function manBeard(H, K, clip) {
  const tone = beardTone(K);
  const g = S("g", { cls: "s-beard", "clip-path": clip });
  // a soft edge on the skin: the cheek line and the clearing once more, wider and faint
  for (const d of [BEARD_EDGE, BEARD_MOUTH]) {
    g.appendChild(L(d, tone, 5, { opacity: 0.16 }));
    g.appendChild(L(d, tone, 2.4, { opacity: 0.34 }));
  }
  g.appendChild(S("path", { d: BEARD_OUT + BEARD_MOUTH, fill: tone, "fill-rule": "evenodd" }));
  // depth along the jaw, light on the side that faces the light
  g.appendChild(L("M151 222C159 243 178 256 200 257", K.hair, 6, { opacity: 0.3 }));
  g.appendChild(L(mirror("M159 221C166 238 181 249 198 251"), K.hairLight, 3.2, { opacity: 0.3 }));
  g.appendChild(L(mirror("M166 225C172 237 183 245 196 247"), K.hairLight, 2, { opacity: 0.2 }));
  g.appendChild(L("M188 246.4C195 248.6 205 248.6 212 246.4", K.hairLight, 2, { opacity: 0.2 }));
  // the moustache: its two halves and the edge over the lip
  g.appendChild(L("M200 214L200 219.6", K.hair, 1.5, { opacity: 0.6 }));
  g.appendChild(L("M180 224.6C185 221 192 220.2 200 221.8C208 220.2 215 221 220 224.6", K.hair, 1.6, { opacity: 0.5 }));
  g.appendChild(L(mirror("M176 217.4C181 214.6 189 212.8 196.6 214"), K.hairLight, 1.8, { opacity: 0.24 }));
  H.appendChild(g);
}

export function manHair(H, K, url) {
  const cap = G("s-cap");
  cap.appendChild(P(MAN_HAIR, url("hr")));
  // the short sides are darker; the top catches the light as it sweeps back
  const SIDE = "M142 178C138.5 162 137 140 138 120C139.4 106 143 94 150 85C146.6 104 146 140 146.5 177Z";
  cap.appendChild(P(SIDE, K.hair, { opacity: 0.5 }));
  cap.appendChild(P(mirror(SIDE), K.hair, { opacity: 0.28 }));
  cap.appendChild(P("M153 114C160 90 190 71 236 66C212 74 188 88 173 103C167 108 160 110 153 116Z", K.hairLight, { opacity: 0.18 }));
  cap.appendChild(L("M160 106C170 88 194 75 229 69", K.hairLight, 3.4, { opacity: 0.44 }));
  cap.appendChild(L("M179 102C191 88 211 79 242 79", K.hairLight, 2.8, { opacity: 0.36 }));
  cap.appendChild(L("M201 103C215 92.6 233 87 253 93", K.hairLight, 2.4, { opacity: 0.3 }));
  cap.appendChild(L("M224 104C236 98.6 247 100.6 256 109", K.hairLight, 2, { opacity: 0.24 }));
  cap.appendChild(L("M151 124C151 104 165 82.6 192 69", K.hairLight, 2.4, { opacity: 0.26 }));
  // the roots along the forehead
  cap.appendChild(L("M147 138C148 124 151.6 111 159 106.4C172 101.6 186 103.4 200 104C214 104.6 228 101.6 241 106.4C248.4 111 252 124 253 138", K.hair, 2.4, { opacity: 0.5 }));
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
