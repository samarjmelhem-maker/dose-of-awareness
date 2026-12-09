// Colours, surface materials, the soft studio lights and the small reflection
// environment of the character.

import * as THREE from "../../vendor/three/three.module.min.js";

// The default look. Any of these can be overridden through the `look` option.
export const DEFAULT_LOOK = {
  skin: "#dba77e",
  lips: "#c8616c",
  lipsDeep: "#a9434f",
  iris: "#5b3418",
  irisInner: "#8a5426",
  irisDeep: "#2c170b",
  hair: "#2a1a13",
  hairWarm: "#6b3f22",
  brow: "#2b1a12",
  coat: "#f6f7f9",
  blouse: "#0e7c86",
  tube: "#16474d",
  metal: "#c9ced6",
  pearl: "#f6efe6",
};

// Adds a soft warm glow at grazing angles, the way light scatters in skin and hair.
function addRim(mat, color, strength, power) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prev) prev(shader, renderer);
    shader.uniforms.uRimColor = { value: new THREE.Color(color) };
    shader.uniforms.uRimStrength = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRimColor;\nuniform float uRimStrength;")
      .replace(
        "#include <opaque_fragment>",
        `float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), ${power.toFixed(2)});
        outgoingLight += uRimColor * rimF * uRimStrength;
        #include <opaque_fragment>`
      );
  };
  const key = "rim" + power + (mat.userData.key || "");
  mat.customProgramCacheKey = () => key;
  return mat;
}

export function createMaterials(lookIn, quality) {
  const look = { ...DEFAULT_LOOK, ...(lookIn || {}) };
  const high = quality !== "low";
  const made = [];
  const keep = (m) => {
    made.push(m);
    return m;
  };

  const skinBase = (extra) => {
    const m = high
      ? new THREE.MeshPhysicalMaterial({
          roughness: 0.56,
          metalness: 0,
          sheen: 0.55,
          sheenRoughness: 0.45,
          sheenColor: new THREE.Color("#ffb38a"),
          ...extra,
        })
      : new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...extra });
    return addRim(m, "#ff8a5c", 0.2, 2.6);
  };

  let skinPlain = null;
  let teeth = null;
  let metal = null;
  let pearl = null;

  const mats = {
    look,
    skin: (extra) => keep(skinBase(extra)),
    skinPlain: () => skinPlain || (skinPlain = keep(skinBase({ color: new THREE.Color(look.skin) }))),
    eye: (extra) =>
      keep(
        new THREE.MeshPhysicalMaterial({
          roughness: 0.22,
          metalness: 0,
          clearcoat: high ? 0.7 : 0,
          clearcoatRoughness: 0.08,
          envMapIntensity: 0.9,
          ...extra,
        })
      ),
    lash: () => keep(new THREE.MeshStandardMaterial({ color: 0x140b08, roughness: 0.7, side: THREE.DoubleSide })),
    brow: (extra) =>
      keep(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(look.brow),
          roughness: 0.85,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          ...extra,
        })
      ),
    teeth: () =>
      teeth || (teeth = keep(new THREE.MeshStandardMaterial({ color: 0xf3eee6, roughness: 0.35, side: THREE.DoubleSide }))),
    tongue: () => keep(new THREE.MeshStandardMaterial({ color: 0xc9616a, roughness: 0.5 })),
    pearl: () =>
      pearl ||
      (pearl = keep(
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(look.pearl),
          roughness: 0.22,
          metalness: 0,
          sheen: 1,
          sheenColor: new THREE.Color("#ffe9f0"),
          sheenRoughness: 0.3,
          clearcoat: 0.6,
        })
      )),
    metal: () =>
      metal || (metal = keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(look.metal), roughness: 0.28, metalness: 0.9 }))),
    hair: (extra) =>
      keep(
        addRim(
          new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0, vertexColors: true, ...extra }),
          "#c2794a",
          0.22,
          3.2
        )
      ),
    cloth: (color, extra) =>
      keep(
        high
          ? new THREE.MeshPhysicalMaterial({
              color: new THREE.Color(color),
              roughness: 0.82,
              metalness: 0,
              sheen: 0.4,
              sheenRoughness: 0.6,
              sheenColor: new THREE.Color("#ffffff"),
              ...extra,
            })
          : new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.85, ...extra })
      ),
    rubber: (color) => keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.45, metalness: 0.05 })),
    basic: (extra) => keep(new THREE.MeshBasicMaterial(extra)),
    dispose() {
      for (const m of made) m.dispose();
    },
  };
  return mats;
}

// Key, fill and rim lights plus soft sky light. Returns the lights so the stage
// can switch shadows on or off.
export function addLights(scene, quality) {
  const hemi = new THREE.HemisphereLight(0xfff6ee, 0xd8b8a2, 0.95);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff0de, 2.35);
  key.position.set(-3.2, 4.6, 7.5);
  key.target.position.set(0, -1.2, 0);
  scene.add(key, key.target);
  if (quality !== "low") {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const c = key.shadow.camera;
    c.left = -5;
    c.right = 5;
    c.top = 4.5;
    c.bottom = -8;
    c.near = 1;
    c.far = 24;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.035;
    key.shadow.radius = 5;
    key.shadow.intensity = 0.55;
  }

  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.75);
  fill.position.set(5.5, 1.0, 6);
  fill.target.position.set(0, -1, 0);
  scene.add(fill, fill.target);

  const rim = new THREE.DirectionalLight(0xfff4e6, 1.5);
  rim.position.set(4.5, 5.5, -6.5);
  rim.target.position.set(0, -0.5, 0);
  scene.add(rim, rim.target);

  const rim2 = new THREE.DirectionalLight(0xbfe6f2, 0.7);
  rim2.position.set(-6, 3.5, -5);
  rim2.target.position.set(0, -0.5, 0);
  scene.add(rim2, rim2.target);
  return { hemi, key, fill, rim, rim2 };
}

// A tiny studio (soft boxes on a warm gradient) baked into a reflection map.
export function makeEnvironment(renderer) {
  const env = new THREE.Scene();
  const cv = document.createElement("canvas");
  cv.width = 8;
  cv.height = 64;
  const g = cv.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "#fbf6ef");
  grad.addColorStop(0.45, "#e9dfd4");
  grad.addColorStop(1, "#b9a595");
  g.fillStyle = grad;
  g.fillRect(0, 0, 8, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(30, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })
  );
  env.add(dome);
  const panel = (x, y, z, w, h, power) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power * 0.97, power * 0.92), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(-9, 9, 14, 12, 10, 5.5);
  panel(13, 3, 10, 7, 9, 2.4);
  panel(9, 10, -14, 9, 5, 4);
  panel(0, 20, 0, 14, 14, 2.2);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.035);
  pmrem.dispose();
  tex.dispose();
  env.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return rt;
}
