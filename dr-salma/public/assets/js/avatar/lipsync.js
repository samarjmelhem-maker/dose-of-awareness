// Lip-sync: turns sound (a loudness value or a live spectrum) or written text
// (Arabic or English) into mouth shapes. Nothing here draws; it only produces
// weights for the nine mouth shapes that the face then blends smoothly.

import { clamp01, lerp } from "./math.js";

// The mouth shapes ("visemes").
export const VISEMES = ["rest", "mbp", "fv", "aa", "e", "ee", "oo", "uw", "l", "s"];

// How each mouth shape is made from the basic movements of the face mesh.
export const RECIPES = {
  rest: {},
  mbp: { press: 1 },
  fv: { lowerIn: 1, jaw: 0.07, upperUp: 0.3 },
  aa: { jaw: 1, lowerDown: 0.25, upperUp: 0.18 },
  e: { jaw: 0.5, wide: 0.35, upperUp: 0.22, lowerDown: 0.15 },
  ee: { jaw: 0.2, wide: 1, upperUp: 0.5, lowerDown: 0.4 },
  oo: { jaw: 0.58, round: 0.72 },
  uw: { jaw: 0.2, round: 1 },
  l: { jaw: 0.42, upperUp: 0.3, lowerDown: 0.1, tongue: 1 },
  s: { jaw: 0.07, wide: 0.5, upperUp: 0.62, lowerDown: 0.6 },
};

export const MOUTH_PARTS = ["jaw", "wide", "round", "upperUp", "lowerDown", "press", "lowerIn", "tongue"];

export function emptyWeights() {
  const w = {};
  for (const v of VISEMES) w[v] = 0;
  return w;
}

// ---------------------------------------------------------------- text
const AR = {
  mbp: "مبپ",
  fv: "فڤ",
  aa: "اآأإىعحهءةٱ",
  ee: "يئ",
  oo: "وؤ",
  l: "لنتدطضرثذظ",
  s: "سشصزجچ",
  e: "كقغخگ",
};
const AR_MAP = new Map();
for (const k of Object.keys(AR)) for (const ch of AR[k]) AR_MAP.set(ch, k);
const AR_MARKS = { "َ": "aa", "ُ": "uw", "ِ": "ee", "ً": "aa", "ٌ": "uw", "ٍ": "ee" };
const AR_LONG = new Set(["ا", "آ", "و", "ي", "ى"]);

const EN_PAIRS = { th: "l", sh: "s", ch: "s", ph: "fv", oo: "uw", ee: "ee", ou: "oo", ow: "oo", ea: "ee", ai: "e", ay: "e", wh: "uw", ck: "e", ng: "l" };
const EN = {
  a: "aa",
  e: "e",
  i: "ee",
  y: "ee",
  o: "oo",
  u: "uw",
  w: "uw",
  m: "mbp",
  b: "mbp",
  p: "mbp",
  f: "fv",
  v: "fv",
  l: "l",
  n: "l",
  t: "l",
  d: "l",
  r: "l",
  s: "s",
  z: "s",
  c: "s",
  j: "s",
  x: "s",
  k: "e",
  g: "e",
  q: "e",
  h: "e",
};
const VOWELS = new Set(["aa", "e", "ee", "oo", "uw"]);

// Builds the list of mouth shapes over time for a sentence.
// Returns { segments:[{t, d, v}], duration } with times in milliseconds.
export function textTimeline(text, lang, rate = 1) {
  const segs = [];
  let t = 0;
  const speed = 1 / Math.max(0.4, Math.min(2.5, rate || 1));
  const push = (v, d) => {
    d *= speed;
    const last = segs[segs.length - 1];
    if (last && last.v === v) last.d += d * 0.7;
    else segs.push({ t, d, v });
    t = segs[segs.length - 1].t + segs[segs.length - 1].d;
  };
  const str = String(text || "");
  const arabic = lang === "ar" || /[؀-ۿ]/.test(str);
  const chars = Array.from(str.toLowerCase());
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1] || "";
    if (/\s/.test(ch)) {
      push("rest", 55);
      continue;
    }
    if (/[.!?؟。]/.test(ch)) {
      push("rest", 360);
      continue;
    }
    if (/[,،;؛:—–-]/.test(ch)) {
      push("rest", 200);
      continue;
    }
    if (/[0-9٠-٩]/.test(ch)) {
      // a spoken number: a few syllables
      push("l", 70);
      push("aa", 110);
      push("s", 70);
      push("e", 100);
      continue;
    }
    if (AR_MARKS[ch]) {
      push(AR_MARKS[ch], 70);
      continue;
    }
    if (ch === "ّ") {
      const last = segs[segs.length - 1];
      if (last) {
        last.d += 60 * speed;
        t = last.t + last.d;
      }
      continue;
    }
    if (ch === "ْ" || ch === "ـ") continue;
    if (arabic && AR_MAP.has(ch)) {
      const v = AR_MAP.get(ch);
      if (AR_LONG.has(ch)) {
        push(v, 125);
      } else if (VOWELS.has(v)) {
        push(v, 95);
      } else {
        push(v, 68);
        // Arabic is usually written without short vowels: open the mouth a little
        // after a consonant unless a vowel sign or a long vowel follows.
        if (next && !AR_MARKS[next] && !AR_LONG.has(next) && next !== "ْ" && AR_MAP.has(next)) {
          push(i % 3 === 0 ? "aa" : "e", 58);
        } else if (!next || /\s|[.!?؟,،]/.test(next)) {
          push("e", 40);
        }
      }
      continue;
    }
    const pair = ch + next;
    if (EN_PAIRS[pair]) {
      push(EN_PAIRS[pair], VOWELS.has(EN_PAIRS[pair]) ? 120 : 80);
      i++;
      continue;
    }
    if (EN[ch]) {
      const v = EN[ch];
      // a silent final "e"
      if (ch === "e" && (!next || /[^a-z]/.test(next)) && segs.length && segs[segs.length - 1].v !== "rest") {
        push("rest", 20);
        continue;
      }
      push(v, VOWELS.has(v) ? 92 : 62);
      continue;
    }
  }
  push("rest", 120);
  return { segments: segs, duration: t };
}

// Mouth-shape weights at a moment of a timeline (cross-fading into the next shape).
export function sampleTimeline(tl, ms, out) {
  for (const v of VISEMES) out[v] = 0;
  const segs = tl.segments;
  if (!segs.length || ms < 0 || ms >= tl.duration) {
    out.rest = 1;
    return 0;
  }
  let lo = 0;
  let hi = segs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (segs[mid].t <= ms) lo = mid;
    else hi = mid - 1;
  }
  const s = segs[lo];
  const n = segs[lo + 1];
  const f = (ms - s.t) / s.d;
  const blend = n ? clamp01((f - 0.55) / 0.45) : 0;
  out[s.v] += 1 - blend * 0.6;
  if (n) out[n.v] += blend * 0.6;
  return VOWELS.has(s.v) ? 0.5 + 0.5 * Math.sin(Math.PI * clamp01(f)) : s.v === "rest" ? 0 : 0.35;
}

// ---------------------------------------------------------------- spectrum
// Reads a byte spectrum (as given by an audio analyser) and estimates how open,
// spread, rounded and hissing the voice is right now.
export function createSpectrumReader({ sampleRate = 48000, fftSize = 0 } = {}) {
  let peak = 0.12;
  const st = { open: 0, spread: 0, round: 0, hiss: 0, energy: 0 };
  const band = (data, binHz, f0, f1) => {
    const a = Math.max(1, Math.floor(f0 / binHz));
    const b = Math.min(data.length - 1, Math.ceil(f1 / binHz));
    if (b <= a) return 0;
    let sum = 0;
    for (let i = a; i <= b; i++) sum += data[i];
    return sum / ((b - a + 1) * 255);
  };
  return {
    state: st,
    read(data, dt) {
      if (!data || !data.length) {
        st.open = st.spread = st.round = st.hiss = st.energy = 0;
        return st;
      }
      const binHz = sampleRate / (fftSize || data.length * 2);
      const low = band(data, binHz, 90, 420);
      const f1 = band(data, binHz, 420, 1050);
      const f2a = band(data, binHz, 1050, 1900);
      const f2b = band(data, binHz, 1900, 3300);
      const hi = band(data, binHz, 3900, 9000);
      const voiced = low * 0.9 + f1 * 1.1 + f2a * 0.8 + f2b * 0.6;
      const total = voiced + hi * 0.8;
      // follow the loudest recent level so quiet and loud voices both move the mouth
      peak = Math.max(peak * Math.exp(-dt * 0.25), total, 0.1);
      const level = clamp01(total / (peak * 0.85));
      const gate = clamp01((total - 0.035) / 0.05);
      const energy = level * gate;
      const sum = low + f1 + f2a + f2b + 1e-4;
      const hissy = clamp01((hi / (voiced * 0.5 + hi + 1e-4) - 0.42) / 0.3) * gate;
      const spread = clamp01(((f2b + f2a * 0.35) / sum - 0.2) / 0.22);
      const round = clamp01(((low + f1 * 0.4) / sum - 0.52) / 0.26) * (1 - spread);
      const open = clamp01((f1 * 1.25 + f2a * 0.55 + low * 0.3) / (peak * 0.8)) * gate;
      st.energy = energy;
      st.open = open * (1 - hissy * 0.8);
      st.spread = spread * gate;
      st.round = round * gate;
      st.hiss = hissy;
      return st;
    },
  };
}

// Turns the estimate above into weights for the mouth shapes.
export function spectrumToVisemes(st, out) {
  for (const v of VISEMES) out[v] = 0;
  if (st.energy < 0.04) {
    out.rest = 1;
    return out;
  }
  const o = st.open;
  const sp = st.spread;
  const rd = st.round;
  out.s = st.hiss;
  const voiced = 1 - st.hiss;
  out.ee = voiced * sp * lerp(0.9, 0.5, o);
  out.e = voiced * sp * o * 0.6;
  out.oo = voiced * rd * o;
  out.uw = voiced * rd * (1 - o) * 0.9;
  out.aa = voiced * o * (1 - sp * 0.7) * (1 - rd * 0.8);
  const used = out.s + out.ee + out.e + out.oo + out.uw + out.aa;
  if (used < 0.25) out.e += (0.25 - used) * st.energy;
  return out;
}

// ---------------------------------------------------------------- gesture choice
const RULES = [
  ["stop", /\b(911|emergency|urgent(ly)?|right now|immediately|call an ambulance|danger)\b|طوارئ|الطوارئ|إسعاف|الإسعاف|فور[اً]|حالاً|خطر|عاجل/i],
  ["wave", /\b(hello|hi|welcome|good (morning|evening)|goodbye|bye)\b|أهل[اً]|مرحب|السلام عليكم|مع السلامة|صباح الخير|مساء الخير/i],
  ["celebrate", /\b(well done|great job|congratulations|bravo|excellent)\b|أحسنت|ممتاز|مبروك|رائع|برافو/i],
  ["heart", /\b(sorry|i understand|don'?t worry|it'?s normal to|take care|reassur)\b|لا تقلق|أفهم|أتفهّم|أتفهم|سلامت|آسفة|اطمئن|بالسلامة/i],
  ["shake", /\b(no|not true|myth|rumou?r|false|incorrect|does not|doesn'?t|never)\b|غير صحيح|إشاعة|شائعة|خرافة|ليس صحيح|خطأ|لا يسبب|لا تسبب|^لا[،, ]/i],
  ["nod", /\b(yes|true|correct|that'?s right|exactly|fact)\b|نعم|صحيح|حقيقة|بالضبط|أكيد/i],
];
const NUMBERS = /\d|[٠-٩]|\b(first|second|third|one|two|three|doses?|steps?)\b|أول[اً]|ثاني[اً]|ثالث[اً]|جرعت|جرعات|جرعة|خطوات|مرتين|ثلاث/gi;

export function pickGesture(text) {
  const s = String(text || "");
  for (const [name, re] of RULES) if (re.test(s)) return name;
  const nums = s.match(NUMBERS);
  if (nums && nums.length >= 2) return "count";
  if (nums && nums.length === 1) return "point";
  if (/[?؟]\s*$/.test(s.trim())) return "tilt";
  return "explain";
}
