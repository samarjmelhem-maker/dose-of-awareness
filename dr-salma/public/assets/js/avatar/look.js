// One palette for both forms of Dr Salma (the 3D character and the drawn one),
// so that they read as the same person. Change a colour here and both follow.
export const LOOK = {
  skin: "#E3B08C", skinLight: "#F1CBAE", skinShade: "#C98F6B", blush: "#E58F86",
  hair: "#2E1B14", hairMid: "#4A2C1E", hairLight: "#7A4A30",
  brow: "#2A1810", lash: "#1A0F0B",
  iris: "#5A3420", irisLight: "#8A5630", pupil: "#140C0A", eyeWhite: "#FBF8F4",
  lip: "#C4606A", lipDark: "#9E3F4C", lipLight: "#E08C92",
  mouthInside: "#5A1F24", teeth: "#FFFFFF", tongue: "#D0707A",
  coat: "#FFFFFF", coatShade: "#E4EBF4", coatLine: "#C3D0E3",
  top: "#0E7C86", topShade: "#0A5F67",
  steth: "#2B3A55", stethMetal: "#C9D3E0",
  pearl: "#F7F1E8", badge: "#0B67B2", badgeText: "#FFFFFF",
  stageTop: "#F6EFE6", stageBottom: "#EADCCB",
};

export function mergeLook(over) {
  return Object.assign({}, LOOK, over || {});
}
