// The measurements of the 3D figures. A character's description (characters/*.js) names a
// figure ("woman" or "man") and its parts (hair, beard, chest, earrings); this file holds what
// those words mean in the 3D form, so that the head, the hair, the body and the arms are built
// by one code path for every character.
//
// The "woman" numbers are those Dr Salma was first built with: with them every shape comes out
// exactly as before.

import { getCharacter } from "../characters/index.js";

export const FIGURES = {
  woman: {
    // the head (face units)
    jawTaper: 0.42, // how much narrower the jaw is toward the chin
    cheekFull: 0.055, // fullness of the cheeks
    chinRound: 0.07, // a rounded chin
    chin: 0.06, // how far the chin comes forward
    chinW: 0.16, // and how wide it is
    browRidge: 0.012, // the soft ridge over the eyes
    nose: 1, // size of the nose
    beard: 0, // volume of a beard on the jaw and the chin
    // the neck and the body (metres)
    neck: 1, // thickness of the neck
    neckTop: 1, // and of its upper part only (under the jaw)
    wide: 1, // width of the shoulders and the chest
    arm: 1, // thickness of the sleeves and the size of the hands
    ears: "one", // one ear shows; the other is under the hair
    // the box round the head that the change between the forms matches (face units): the top
    // of the hair and the chin
    headTop: 1.15,
    chinLow: -1.2,
  },
  man: {
    jawTaper: 0.11,
    cheekFull: 0.035,
    chinRound: 0.14,
    chin: 0.075,
    chinW: 0.3,
    browRidge: 0.026,
    nose: 1.14,
    beard: 1,
    neck: 1.2,
    neckTop: 1.2,
    wide: 1.1,
    arm: 1.08,
    ears: "both",
    headTop: 1.2,
    chinLow: -1.23,
  },
};

// The measurements and the part names of a character's 3D figure.
export function shapeOf(who) {
  const c = getCharacter(who);
  const fig = FIGURES[c.build.figure] || FIGURES.woman;
  return Object.assign({ id: c.id, badge: c.badge }, fig, {
    figure: c.build.figure === "man" ? "man" : "woman",
    hair: c.build.hair || "long",
    chest: c.build.chest || "top",
    earrings: c.build.earrings || "",
    liner: c.build.liner !== false,
    blush: c.build.blush !== false,
  });
}

export const WOMAN = shapeOf("salma");
