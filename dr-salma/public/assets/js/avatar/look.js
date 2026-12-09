// One palette for both forms of a character (the 3D figure and the drawn one), so that they
// read as the same person. The palettes live in the character files; LOOK is Dr Salma's.
// Change a colour there and both forms follow.

import { getCharacter } from "./characters/index.js";
import { SALMA } from "./characters/salma.js";

export const LOOK = SALMA.look;

export function mergeLook(over) {
  return Object.assign({}, LOOK, over || {});
}

// The palette of a character ("salma", "omar" or a description), with optional changes.
export function lookOf(who, over) {
  return Object.assign({}, getCharacter(who).look, over || {});
}
