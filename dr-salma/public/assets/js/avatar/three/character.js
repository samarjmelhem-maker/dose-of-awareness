// Puts Dr Salma together: head with the painted face, ears and pearls, hair, neck, the body in
// its coat and the two arms. Returns the handles that the motion code moves every frame.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { mixHex } from "./util.js";
import { softMat, canvasTexture, makeShared, useShared } from "./shading.js";
import { createFacePainter } from "./face-paint.js";
import { HEAD, buildHeadGeometry, buildEarGeometry, buildNeckGeometry } from "./head.js";
import { buildHairGeometry, paintHairTexture, hairlineFront } from "./hair.js";
import { buildBody } from "./body.js";
import { buildArm, armMaterials, skinMaterial } from "./arms.js";

function facePalette(look) {
  return {
    skin: look.skin,
    skinShade: look.skinShade,
    skinLight: look.skinLight,
    hair: look.hair,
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

export function buildCharacter(look, { quality = "high", faceSize = 0, lang = "ar", alive = () => true } = {}) {
  const shared = makeShared();
  useShared(shared);
  const root = new THREE.Group(); // the whole figure: weight shifts and turning
  const upper = new THREE.Group(); // everything that rises with the breath
  root.add(upper);

  // ---- head
  const face = createFacePainter({ size: faceSize || (quality === "low" ? 512 : 1024), palette: facePalette(look), hairline: hairlineFront() });
  const faceTex = canvasTexture(face.canvas);
  const headPivot = new THREE.Group();
  headPivot.position.set(HEAD.pivot[0], HEAD.pivot[1], HEAD.pivot[2]);
  const skull = new THREE.Group();
  skull.position.set(HEAD.centre[0] - HEAD.pivot[0], HEAD.centre[1] - HEAD.pivot[1], HEAD.centre[2] - HEAD.pivot[2]);
  skull.scale.setScalar(HEAD.scale);
  headPivot.add(skull);
  const headMat = skinMaterial(look, { color: "#ffffff", map: faceTex, jaw: true });
  skull.add(new THREE.Mesh(buildHeadGeometry(), headMat));
  const skin = skinMaterial(look);
  const earGeo = buildEarGeometry();
  const pearlMat = softMat({ color: look.pearl, shade: "#cdbfae", spec: 0.9, gloss: 26, rimAmt: 0.6, band: 0.4, soft: 0.25 });
  const pearlGeo = new THREE.SphereGeometry(0.04, 16, 12);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skin);
    ear.position.set(s * 0.824, -0.2, -0.1);
    ear.scale.x = s;
    ear.rotation.y = s * 0.28;
    skull.add(ear);
    // the pearl shows on the side where the hair is tucked behind the ear; the other is under the hair
    if (s < 0) {
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(s * 0.842, -0.4, -0.075);
      skull.add(pearl);
    }
  }
  upper.add(headPivot);

  // ---- hair and neck follow the head through soft skinning
  const hairTex = canvasTexture(
    paintHairTexture({ base: look.hair, dark: mixHex(look.hair, "#0c0504", 0.55), mid: look.hairMid, light: look.hairLight })
  );
  hairTex.wrapS = THREE.RepeatWrapping;
  const hairMat = softMat({
    color: "#ffffff",
    shade: "#8c7a78",
    map: hairTex,
    hair: true,
    softSkin: true,
    double: true,
    spec: 0.24,
    gloss: 40,
    glow: mixHex(look.hairLight, "#ffd9b0", 0.35),
    rim: mixHex(look.hairLight, "#ffcf9e", 0.4),
    rimAmt: 0.4,
    rimPow: 2.4,
    band: 0.44,
    soft: 0.26,
    fill: 0.3,
  });
  const hair = new THREE.Mesh(buildHairGeometry(), hairMat);
  hair.frustumCulled = false;
  upper.add(hair);
  const neck = new THREE.Mesh(buildNeckGeometry(), skinMaterial(look, { softSkin: true }));
  neck.frustumCulled = false;
  upper.add(neck);

  // ---- body and arms
  const body = buildBody(look, { lang, alive });
  upper.add(body.group);
  const mats = armMaterials(look);
  const armL = buildArm(1, look, mats);
  const armR = buildArm(-1, look, mats);
  upper.add(armL.group, armR.group);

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

  return { root, upper, headPivot, skull, face, faceTex, torso: body.torso, armL, armR, setHead, shared };
}
