// The characters that the avatar module can show. A character is one description file; both
// forms are built from it.

import { SALMA } from "./salma.js";
import { OMAR } from "./omar.js";

export const CHARACTERS = { salma: SALMA, omar: OMAR };

// The description for a name (or for a description that is given itself); Dr Salma when the
// name is not known.
export function getCharacter(who) {
  if (who && typeof who === "object" && who.id && who.look && who.build) return who;
  const key = String(who || "").toLowerCase();
  return Object.prototype.hasOwnProperty.call(CHARACTERS, key) ? CHARACTERS[key] : SALMA;
}
