// Dr Salma as a description: who she is, what her badge says, her palette and the shape
// choices that both of her forms (the 3D figure and the drawn one) are built from.

export const SALMA = {
  id: "salma",
  name: { ar: "د. سلمى", en: "Dr Salma" },
  // her badge: her name with the small "AI" tag, like Dr Omar's. Her greeting says the same in words:
  // she works with artificial intelligence.
  badge: { name: "د. سلمى", tag: "AI" },
  // what a screen reader is told about the picture, and about the control over it (the badge's tag in words)
  label: {
    ar: "د. سلمى، مثقِّفة صحية تعمل بالذكاء الاصطناعي",
    en: "Dr Salma, a health educator who works with artificial intelligence",
  },
  control: {
    ar: "د. سلمى، مثقِّفة صحية تعمل بالذكاء الاصطناعي. زرّ للتفاعل معها",
    en: "Dr Salma, a health educator who works with artificial intelligence. Press to interact with her",
  },
  // One palette for both forms, so that they read as the same person.
  look: {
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
  },
  // small things she does while she waits
  habits: ["steth", "badge", "shift", "tuck", "smile"],
  // Shape choices. Both forms read the same words; each form holds the measurements that
  // belong to a word (see flat/figure.js and three/build.js).
  build: {
    figure: "woman", // head, neck, shoulders and hands
    hair: "long", // long waves parted on one side, tucked behind one ear
    beard: false,
    earrings: "pearl",
    chest: "top", // a round-necked top under the coat
    liner: true, // a lash line with a small wing
    blush: true,
  },
};
