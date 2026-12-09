// The parts of the drawn form that belong to a man's figure (Dr Omar): his ears, short hair
// with a soft quiff, the groomed beard joined to a moustache, and the shirt collar and tie
// under the coat. They are drawn on the same 400 x 440 drawing, with the same line weights
// and shading as the parts of Dr Salma, and are put between the shared layers by figure.js.

import { S, G, P, L, mix, mirror, linear } from "./svg.js";

// A wider jaw and a squarer chin than hers.
export const MAN_FACE = "M141 160C139 118 163 94 200 94C237 94 261 118 259 160C259 188 256 211 248 228C241 245 222 259 200 259C178 259 159 245 152 228C144 211 141 188 141 160Z";

// Short hair brushed up and back: close at the sides, fuller on top, sideburns down to the beard.
export const MAN_HAIR =
  "M141.5 178C139 162 138.5 142 139.5 124C139.5 92 157 68 192 65.6C210 63.4 231 64 244 71C256 78 260.5 98 260.5 124C261.5 142 261 162 258.5 178L254.5 177C255.4 165 255.4 152 254 140C252.6 126 249 113 241 108C228 102.6 214 105 200 104.6C186 104.2 172 102.6 159 108C151 113 147.4 126 146 140C144.6 152 144.6 165 145.5 177Z";

// Straighter and thicker than hers, and a little closer to the eye.
export const MAN_BROW = "M190.6 151.6C183 148.4 172 146.4 163.4 146.6C157.4 146.8 152 148.8 148 152.6L148.6 155C153 152.6 158 151.4 163.8 151.4C172 151.6 182 153.4 190.2 156.4Z";

// The beard: from the sideburns along a soft cheek line to the moustache, round the jaw and
// the chin, with a clearing round the mouth so that every mouth shape reads inside it. It is
// drawn inside the outline of the face.
const BEARD_EDGE = "M145.5 176C147 195 152 210 161 217C167 221 172.4 222 177 220C181.6 215.4 190 212.4 200 214.6C210 212.4 218.4 215.4 223 220C227.6 222 233 221 239 217C248 210 253 195 254.5 176";
const BEARD_OUT = BEARD_EDGE + "L264 176L264 264L136 264L136 176Z";
const BEARD_MOUTH = "M181 226.4C186 224.6 193 224.8 200 226.4C207 224.8 214 224.6 219 226.4C216 233.4 209 236.8 200 236.8C191 236.8 184 233.4 181 226.4Z";
const BEARD_JAW = "M151 227C159 245.6 177.6 259.8 200 259.8C222.4 259.8 241 245.6 249 227Z";

export const beardTone = (K) => mix(K.hair, K.hairMid, 0.8);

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
  // a soft edge on the skin: the cheek line once more, wider and faint
  g.appendChild(L(BEARD_EDGE, tone, 6, { opacity: 0.14 }));
  g.appendChild(L(BEARD_EDGE, tone, 3, { opacity: 0.3 }));
  g.appendChild(S("path", { d: BEARD_OUT + BEARD_MOUTH, fill: tone, "fill-rule": "evenodd" }));
  // depth along the jaw, light on the side that faces the light
  g.appendChild(L("M151 222C159 243 178 256 200 257", K.hair, 6, { opacity: 0.3 }));
  g.appendChild(L(mirror("M159 221C166 238 181 249 198 251"), K.hairLight, 3.2, { opacity: 0.3 }));
  g.appendChild(L(mirror("M166 225C172 237 183 245 196 247"), K.hairLight, 2, { opacity: 0.2 }));
  g.appendChild(L("M188 246.4C195 248.6 205 248.6 212 246.4", K.hairLight, 2, { opacity: 0.2 }));
  // the moustache: its two halves and the edge over the lip
  g.appendChild(L("M200 215.6L200 222", K.hair, 1.5, { opacity: 0.55 }));
  g.appendChild(L("M181 226C186 223.6 193 223.6 200 225.2C207 223.6 214 223.6 219 226", K.hair, 1.6, { opacity: 0.5 }));
  g.appendChild(L(mirror("M176 219C181 216.4 189 214.6 196.6 215.8"), K.hairLight, 1.8, { opacity: 0.24 }));
  H.appendChild(g);
}

export function manHair(H, K, url) {
  const cap = G("s-cap");
  cap.appendChild(P(MAN_HAIR, url("hr")));
  // the short sides are darker; the top catches the light as it sweeps back
  const SIDE = "M141.5 178C139 162 138.5 142 139.5 124C139.5 109 143 95 151 85C147 106 144.6 142 145.5 177Z";
  cap.appendChild(P(SIDE, K.hair, { opacity: 0.5 }));
  cap.appendChild(P(mirror(SIDE), K.hair, { opacity: 0.28 }));
  cap.appendChild(P("M154 116C161 96 190 79 234 74C211 81 188 93 174 106C168 110 161 112 154 118Z", K.hairLight, { opacity: 0.18 }));
  cap.appendChild(L("M161 108C171 93 194 82 228 77", K.hairLight, 3.4, { opacity: 0.44 }));
  cap.appendChild(L("M180 105C192 93 211 86 240 86", K.hairLight, 2.8, { opacity: 0.36 }));
  cap.appendChild(L("M202 104.6C215 96 232 92 250 97", K.hairLight, 2.4, { opacity: 0.3 }));
  cap.appendChild(L("M225 105C236 100.6 246 102.6 254 110", K.hairLight, 2, { opacity: 0.24 }));
  cap.appendChild(L("M152 126C152 108 166 90 192 77", K.hairLight, 2.4, { opacity: 0.26 }));
  // the roots along the forehead
  cap.appendChild(L("M146 140C147.4 126 151 113 159 108C172 102.6 186 104.2 200 104.6C214 105 228 102.6 241 108C249 113 252.6 126 254 140", K.hair, 2.4, { opacity: 0.5 }));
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
