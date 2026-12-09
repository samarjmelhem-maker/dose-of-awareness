// Dr Omar as a description: who he is, what his badge says, his palette and the shape choices
// that both of his forms (the 3D figure and the drawn one) are built from. He is drawn by the
// same hand as Dr Salma: the same coat, stethoscope, badge, eyes and finish.

export const OMAR = {
  id: "omar",
  name: { ar: "د. عمر", en: "Dr Omar" },
  badge: { name: "د. عمر", tag: "AI" },
  label: {
    ar: "د. عمر، مثقِّف صحي بالذكاء الاصطناعي",
    en: "Dr Omar, an AI health educator",
  },
  control: {
    ar: "د. عمر، مثقِّف صحي بالذكاء الاصطناعي. زرّ للتفاعل معه",
    en: "Dr Omar, an AI health educator. Press to interact with him",
  },
  look: {
    skin: "#D9A57E", skinLight: "#ECC5A3", skinShade: "#BA855F", blush: "#D58E78",
    hair: "#1E1512", hairMid: "#33231C", hairLight: "#5E4131",
    brow: "#281B15", lash: "#1A0F0B",
    iris: "#4E2D1A", irisLight: "#7E4E2C", pupil: "#140C0A", eyeWhite: "#FBF8F4",
    lip: "#B4725F", lipDark: "#8C5145", lipLight: "#C98F7C",
    mouthInside: "#4E1B1F", teeth: "#FFFFFF", tongue: "#C76A70",
    coat: "#FFFFFF", coatShade: "#E4EBF4", coatLine: "#C3D0E3",
    // his shirt takes the place of her top (the cuff that shows at the sleeve follows it)
    top: "#C4DFF6", topShade: "#9FC6EA",
    shirt: "#CDE4F8", shirtLight: "#E3F0FB", shirtShade: "#A3C9EC",
    tie: "#1B2F5E", tieShade: "#111F42", tieLight: "#34508C",
    steth: "#2B3A55", stethMetal: "#C9D3E0",
    pearl: "#F7F1E8", badge: "#0B67B2", badgeText: "#FFFFFF",
    // the circle behind his drawn form: the sky blue of the campaign
    discIn: "#E1F1FC", discMid: "#BFE0F8", discOut: "#86C3EF",
    stageTop: "#EAF4FC", stageBottom: "#CBE5F8",
  },
  habits: ["steth", "badge", "shift", "tie", "smile"],
  build: {
    figure: "man", // wider jaw, heavier brow, thicker neck, broader shoulders, larger hands
    hair: "short", // short, brushed up and back into a soft quiff; both ears show
    beard: true, // a short groomed full beard joined to a moustache
    earrings: "",
    chest: "tie", // a shirt with a collar and a tie under the coat
    liner: false,
    blush: false,
  },
};
