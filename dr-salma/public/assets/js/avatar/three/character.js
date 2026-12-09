// Puts a character together (Dr Salma, Dr Omar): head with the painted face, ears (and her
// pearls), hair, neck, the body in its coat and the two arms. One code path for both: the
// character's measurements come from build.js. Returns the handles that the motion code moves
// every frame.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { mixHex } from "./util.js";
import { softMat, canvasTexture, makeShared, useShared } from "./shading.js";
import { createFacePainter } from "./face-paint.js";
import { HEAD, buildHeadGeometry, buildEarGeometry, buildNeckGeometry } from "./head.js";
import { buildHairGeometry, paintHairTexture, paintShortHairTexture, hairlineFront } from "./hair.js";
import { buildBody } from "./body.js";
import { buildArm, armMaterials, skinMaterial } from "./arms.js";
import { shapeOf } from "./build.js";

function facePalette(look) {
  return {
    skin: look.skin,
    skinShade: look.skinShade,
    skinLight: look.skinLight,
    hair: look.hair,
    hairMid: look.hairMid,
    hairLight: look.hairLight,
    lip: look.lip,
    lipDark: look.lipDark,
    lipLight: look.lipLight,
    blush: look.blush,
    brow: look.brow,
    lash: look.lash,
    iris: look.iris,
    irisDark: mixHex(look.iris, look.pupil, 0.7),
    irisGlow: look.irisLight,
    pupil: look.pupil,
    sclera: look.eyeWhite,
    mouthIn: look.mouthInside,
    teeth: look.teeth,
    tongue: look.tongue,
  };
}

// opts.rest is an optional pacer (see util.js makePacer): with it the figure is put together in
// short turns, so that the page stays responsive while she is prepared in the background.
// opts.character: "salma" (default), "omar" or a description (see characters/).
export async function buildCharacter(look, { quality = "high", faceSize = 0, lang = "ar", alive = () => true, rest: pace = null, character = "salma" } = {}) {
  const S = shapeOf(character);
  const man = S.figure === "man";
  const shared = makeShared();
  useShared(shared);
  // after every pause the materials that follow belong to this figure again (another figure
  // may have been started in the meantime)
  const rest = async (force) => {
    if (!pace) return;
    await pace(force);
    useShared(shared);
  };
  const root = new THREE.Group(); // the whole figure: weight shifts and turning
  const upper = new THREE.Group(); // everything that rises with the breath
  root.add(upper);

  // ---- head
  const style = man ? { liner: S.liner, blush: S.blush, brows: "straight", beard: S.beard > 0, lips: { w: 0.95, upper: 0.78, lower: 0.8, drop: 0.85 } } : null;
  const face = createFacePainter({ size: faceSize || (quality === "low" ? 512 : 1024), palette: facePalette(look), hairline: hairlineFront(S), style, later: !!pace });
  await rest(true);
  await face.prepare(rest);
  const faceTex = canvasTexture(face.canvas);
  await rest();
  const headPivot = new THREE.Group();
  headPivot.position.set(HEAD.pivot[0], HEAD.pivot[1], HEAD.pivot[2]);
  const skull = new THREE.Group();
  skull.position.set(HEAD.centre[0] - HEAD.pivot[0], HEAD.centre[1] - HEAD.pivot[1], HEAD.centre[2] - HEAD.pivot[2]);
  skull.scale.setScalar(HEAD.scale);
  headPivot.add(skull);
  const headGeo = await buildHeadGeometry(rest, S);
  await rest();
  const headMat = skinMaterial(look, { color: "#ffffff", map: faceTex, jaw: true });
  skull.add(new THREE.Mesh(headGeo, headMat));
  const skin = skinMaterial(look);
  const earGeo = buildEarGeometry();
  const pearlMat = softMat({ color: look.pearl, shade: "#cdbfae", spec: 0.9, gloss: 26, rimAmt: 0.6, band: 0.4, soft: 0.25 });
  const pearlGeo = new THREE.SphereGeometry(0.04, 16, 12);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skin);
    ear.position.set(s * 0.8, -0.2, -0.1);
    ear.scale.x = s;
    ear.rotation.y = s * 0.28;
    if (man) {
      // both of his ears show under the short hair: larger, the top in line with the brow and
      // the lobe with the base of the nose
      ear.scale.set(s * 1.24, 1.3, 1.1);
      ear.position.set(s * 0.8, -0.15, -0.11);
    }
    skull.add(ear);
    // the pearl shows on the side where the hair is tucked behind the ear; the other is under the hair
    if (s < 0 && S.earrings === "pearl") {
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(s * 0.818, -0.4, -0.075);
      skull.add(pearl);
    }
  }
  upper.add(headPivot);
  await rest();

  // ---- hair and neck follow the head through soft skinning
  const hairTex = canvasTexture(
    man
      ? // his short hair: a touch lighter at the base, so that the strokes and the quiff read
        await paintShortHairTexture({ base: mixHex(look.hair, look.hairMid, 0.6), dark: mixHex(look.hair, "#0c0504", 0.5), mid: mixHex(look.hairMid, look.hairLight, 0.4), light: mixHex(look.hairLight, "#a87850", 0.3) }, rest)
      : paintHairTexture({ base: look.hair, dark: mixHex(look.hair, "#0c0504", 0.55), mid: look.hairMid, light: look.hairLight })
  );
  hairTex.wrapS = THREE.RepeatWrapping;
  if (man) hairTex.wrapT = THREE.RepeatWrapping;
  const hairGeo = await buildHairGeometry(rest, S);
  await rest();
  const hairMat = softMat({
    color: "#ffffff",
    shade: "#8c7a78",
    map: hairTex,
    hair: true,
    softSkin: true,
    double: true,
    spec: man ? 0.2 : 0.24,
    gloss: 40,
    glow: mixHex(look.hairLight, "#ffd9b0", 0.35),
    rim: mixHex(look.hairLight, "#ffcf9e", 0.4),
    rimAmt: 0.4,
    rimPow: 2.4,
    // (on his short hair the silky band would read as a ridge across the head)
    band: man ? 0.14 : 0.44,
    soft: 0.26,
    fill: 0.3,
  });
  // where hair lies right against the skin it is counted as a hair's breadth further away,
  // so that it never flickers through the skin
  hairMat.polygonOffset = true;
  hairMat.polygonOffsetFactor = 1;
  hairMat.polygonOffsetUnits = 4;
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.frustumCulled = false;
  upper.add(hair);
  // his neck: the tone of his face, a little less saturated, so that it does not read orange
  const neckLook = man ? Object.assign({}, look, { skin: mixHex(look.skin, "#b8a89c", 0.2), skinShade: mixHex(look.skinShade, "#a09088", 0.35) }) : look;
  const neck = new THREE.Mesh(buildNeckGeometry(S), skinMaterial(neckLook, { softSkin: true }));
  neck.frustumCulled = false;
  upper.add(neck);
  await rest();

  // ---- body and arms
  const body = await buildBody(look, { lang, alive, rest, shape: S });
  upper.add(body.group);
  await rest();
  const mats = armMaterials(look);
  const armL = buildArm(1, look, mats, S);
  await rest();
  const armR = buildArm(-1, look, mats, S);
  upper.add(armL.group, armR.group);
  await rest();

  // The head turns on the neck; hair and neck are told the same turn.
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const m1 = new THREE.Matrix4();
  const m2 = new THREE.Matrix4();
  function setHead(yaw, pitch, roll) {
    e.set(pitch, yaw, roll);
    q.setFromEuler(e);
    headPivot.quaternion.copy(q);
    m1.makeTranslation(HEAD.pivot[0], HEAD.pivot[1], HEAD.pivot[2]);
    m2.makeRotationFromQuaternion(q);
    m1.multiply(m2);
    m2.makeTranslation(-HEAD.pivot[0], -HEAD.pivot[1], -HEAD.pivot[2]);
    m1.multiply(m2);
    shared.uHeadMat.value.copy(m1);
  }
  setHead(0, 0, 0);

  return {
    root,
    upper,
    headPivot,
    skull,
    face,
    faceTex,
    torso: body.torso,
    bodyGroup: body.group,
    stethPiece: body.stethPiece,
    tie: body.tie,
    shape: S,
    badgeText: body.badgeText,
    armL,
    armR,
    setHead,
    shared,
    textures: [faceTex, hairTex],
    // the parts in the order in which they are first sent to the graphics chip
    parts: [headPivot, hair, neck, body.group, armL.group, armR.group],
  };
}
