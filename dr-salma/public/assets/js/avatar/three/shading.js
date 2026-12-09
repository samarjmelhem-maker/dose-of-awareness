// Stylised soft shading for the illustrated character: a soft two-tone ramp with a warm
// terminator, a cool fill, a warm rim light, a gentle highlight and (for hair) a silky band.
// Colours are display values: what is painted on the canvases is what appears on screen.

import * as THREE from "../../../vendor/three/three.module.min.js";
import { hex } from "./util.js";

const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const dir = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

// The studio: a soft key light from her right and above, a fill from the other side and a
// warm light from behind (directions in world space).
const LIGHTS = {
  uKey: { value: dir(-0.5, 0.62, 0.6) },
  uFill: { value: dir(0.75, 0.15, 0.55) },
  uBack: { value: dir(0.55, 0.45, -0.7) },
};

// Values that every material of one character shares: the turn of the head (hair and neck
// follow it smoothly), the sway of the hair and the drop of the jaw.
export function makeShared() {
  return {
    uHeadMat: { value: new THREE.Matrix4() },
    uSway: { value: new THREE.Vector3() },
    uJaw: { value: 0 },
  };
}
let shared = makeShared();
// Materials made after this call belong to the character that owns these values.
export function useShared(s) {
  shared = s;
}

const VERT = /* glsl */ `
attribute float aHead;
attribute float aSway;
attribute vec3 aJaw;
attribute vec3 aTan;
attribute float aAo;
uniform mat4 uHeadMat;
uniform vec3 uSway;
uniform float uJaw;
uniform float uOutline;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
varying vec3 vT;
varying float vAo;
void main() {
  vec3 p = position;
  vec3 n = normal;
  vec3 t = aTan;
  #ifdef USE_JAW
    p += aJaw * uJaw;
  #endif
  #ifdef USE_SOFTSKIN
    vec3 ph = (uHeadMat * vec4(p, 1.0)).xyz;
    mat3 hr = mat3(uHeadMat);
    p = mix(p, ph, aHead);
    n = normalize(mix(n, hr * n, aHead));
    t = mix(t, hr * t, aHead);
    p += uSway * aSway;
  #endif
  #ifdef USE_OUTLINE
    p += n * uOutline;
  #endif
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vN = mat3(modelMatrix) * n;
  vT = mat3(modelMatrix) * t;
  vUv = uv;
  vAo = aAo;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform vec3 uShade;
uniform vec3 uRim;
uniform vec3 uGlow;
uniform float uRimAmt;
uniform float uRimPow;
uniform float uSpec;
uniform float uGloss;
uniform float uBand;
uniform float uSoft;
uniform float uSss;
uniform float uFillAmt;
uniform float uEdge;
uniform sampler2D uMap;
uniform vec3 uKey;
uniform vec3 uFill;
uniform vec3 uBack;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
varying vec3 vT;
varying float vAo;
void main() {
  vec3 N = normalize(vN);
  #ifdef USE_DOUBLE
    if (!gl_FrontFacing) N = -N;
  #endif
  vec3 V = normalize(cameraPosition - vW);
  vec3 base = uColor;
  #ifdef USE_MAP
    vec4 tx = texture2D(uMap, vUv);
    #ifdef USE_MAP_ALPHA
      base = mix(base, tx.rgb, tx.a);
    #else
      base *= tx.rgb;
    #endif
  #endif
  #ifdef USE_FLAT
    gl_FragColor = vec4(base, 1.0);
    return;
  #endif
  float ndl = dot(N, uKey);
  float w = ndl * 0.5 + 0.5;
  float lit = smoothstep(uBand - uSoft, uBand + uSoft, w);
  float fill = max(dot(N, uFill), 0.0) * uFillAmt;
  lit = clamp(lit + fill * (1.0 - lit), 0.0, 1.0);
  lit *= 1.0 - vAo;
  vec3 dark = base * uShade;
  vec3 col = mix(dark, base, lit);
  col *= mix(vec3(1.0), uShade, 0.9 * vAo);
  // a little form inside the lit side, and soft occlusion on faces that look down
  col *= 0.93 + 0.07 * smoothstep(0.45, 1.0, w);
  col *= mix(0.9, 1.0, smoothstep(-1.0, -0.1, N.y));
  // warm glow where light turns to shade (skin)
  col += uGlow * uSss * lit * (1.0 - lit) * 4.0;
  // kept inside 0..1: a hair above 1 would make the powers below undefined (dark specks)
  float nv = clamp(dot(N, V), 0.0, 1.0);
  // forms turn a little darker toward their outline: a soft, rounded look
  col = mix(col, dark, uEdge * pow(1.0 - nv, 1.7) * (1.0 - 0.6 * smoothstep(-0.2, 0.6, dot(N, uBack))));
  float fres = pow(1.0 - nv, uRimPow);
  float rimMask = smoothstep(-0.25, 0.55, dot(N, uBack));
  col += uRim * fres * rimMask * uRimAmt;
  vec3 H = normalize(uKey + V);
  #ifdef USE_HAIR
    vec3 T = normalize(vT);
    float shift = 0.0;
    #ifdef USE_MAP
      shift = (tx.r - 0.22) * 0.9;
    #endif
    vec3 Ts = normalize(T + N * (shift - 0.12));
    float th = dot(Ts, H);
    float sinTH = sqrt(max(1.0 - th * th, 0.0));
    float band = pow(sinTH, uGloss) * smoothstep(-0.2, 0.5, ndl);
    vec3 Ts2 = normalize(T + N * (shift + 0.35));
    float th2 = dot(Ts2, H);
    float band2 = pow(sqrt(max(1.0 - th2 * th2, 0.0)), uGloss * 0.35) * smoothstep(-0.3, 0.6, ndl);
    col += uGlow * (band * uSpec + band2 * uSpec * 0.35) * (0.5 + base * 3.0);
  #else
    float sp = pow(max(dot(N, H), 0.0), uGloss) * uSpec;
    col += vec3(sp);
  #endif
  gl_FragColor = vec4(col, 1.0);
}`;

const OUTLINE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uColor;
void main() { gl_FragColor = vec4(uColor, 1.0); }`;

// The one material used everywhere. Options are plain numbers and "#rrggbb" colours.
export function softMat(o = {}) {
  const defines = {};
  if (o.map) defines.USE_MAP = 1;
  if (o.mapAlpha) defines.USE_MAP_ALPHA = 1;
  if (o.hair) defines.USE_HAIR = 1;
  if (o.softSkin) defines.USE_SOFTSKIN = 1;
  if (o.jaw) defines.USE_JAW = 1;
  if (o.double) defines.USE_DOUBLE = 1;
  if (o.flat) defines.USE_FLAT = 1;
  const m = new THREE.ShaderMaterial({
    defines,
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: {
      uColor: { value: v3(hex(o.color || "#ffffff")) },
      uShade: { value: v3(hex(o.shade || "#b0b0b8")) },
      uRim: { value: v3(hex(o.rim || "#ffe2c4")) },
      uGlow: { value: v3(hex(o.glow || "#ff7a50")) },
      uRimAmt: { value: o.rimAmt ?? 0.35 },
      uRimPow: { value: o.rimPow ?? 2.6 },
      uSpec: { value: o.spec ?? 0.0 },
      uGloss: { value: o.gloss ?? 40 },
      uBand: { value: o.band ?? 0.5 },
      uSoft: { value: o.soft ?? 0.16 },
      uSss: { value: o.sss ?? 0.0 },
      uFillAmt: { value: o.fill ?? 0.35 },
      uEdge: { value: o.edge ?? 0.0 },
      uMap: { value: o.map || null },
      uOutline: { value: 0 },
      uKey: LIGHTS.uKey,
      uFill: LIGHTS.uFill,
      uBack: LIGHTS.uBack,
      uHeadMat: shared.uHeadMat,
      uSway: shared.uSway,
      uJaw: shared.uJaw,
    },
  });
  m.userData.opts = o;
  return m;
}

// A thin darker hull drawn behind a mesh: the drawn "ink line" of the illustration.
export function outlineMat(color, width, o = {}) {
  const defines = { USE_OUTLINE: 1 };
  if (o.softSkin) defines.USE_SOFTSKIN = 1;
  if (o.jaw) defines.USE_JAW = 1;
  return new THREE.ShaderMaterial({
    defines,
    vertexShader: VERT,
    fragmentShader: OUTLINE_FRAG,
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: v3(hex(color)) },
      uOutline: { value: width },
      uHeadMat: shared.uHeadMat,
      uSway: shared.uSway,
      uJaw: shared.uJaw,
    },
  });
}

export function setColor(mat, name, value) {
  const c = hex(value);
  mat.uniforms[name].value.set(c[0], c[1], c[2]);
}

// A canvas used as a texture, shown exactly as painted.
export function canvasTexture(canvas, { mip = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = aniso;
  return t;
}
