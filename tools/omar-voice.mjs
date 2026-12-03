#!/usr/bin/env node
/* A Dose of Awareness: records Dr Omar's fixed answers.

   What it does
     Reads the lines file downloaded from the Dr Omar page (For reviewers: everything Dr Omar says),
     records each line with a voice service, saves the sound files under assets/omar/<language>/ and
     writes assets/omar/clips.json. The site then plays the recording for an answer, and falls back to the
     phone's own voice wherever a recording is missing.

   A safeguard
     Each recording is stored with a fingerprint of its text. If a leaflet is corrected later, the old
     recording no longer matches and the site stops playing it until this tool is run again.

   Use (Node.js 18 or later, no packages to install)
     Azure AI Speech, Jordanian voice:
       AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=westeurope node tools/omar-voice.mjs omar-lines-ar.json
     ElevenLabs, a voice chosen from its library:
       ELEVENLABS_API_KEY=... node tools/omar-voice.mjs omar-lines-ar.json --service elevenlabs --voice VOICE_ID
     Recordings made by a person, saved as assets/omar/ar/<line name>.mp3:
       node tools/omar-voice.mjs omar-lines-ar.json --adopt

   Options
     --service NAME                   azure or elevenlabs: which service to call (chosen from the key that is set when omitted)
     --voice NAME                     Azure voice name or ElevenLabs voice id, for every language given
     --voice-ar NAME, --voice-en NAME a voice for one language
     --model NAME                     ElevenLabs model (default eleven_multilingual_v2)
     --rate -5%                       Azure speaking rate (default -4%)
     --only flu,pneumo,hello.q1       record only lines whose name starts with one of these
     --force                          record again even when a current recording exists
     --adopt                          call no service: list the sound files already in place
     --dry                            call no service: show what would be recorded and the character count
*/
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "assets", "omar");
const manifestFile = path.join(outDir, "clips.json");

const args = process.argv.slice(2), files = [], opt = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (!a.startsWith("--")) { files.push(a); continue; }
  const k = a.slice(2);
  if (["force", "adopt", "dry"].includes(k)) opt[k] = true; else opt[k] = args[++i];
}
if (!files.length) { console.error("Give at least one lines file, for example: node tools/omar-voice.mjs omar-lines-ar.json"); process.exit(1); }

const service = opt.service || (process.env.AZURE_SPEECH_KEY ? "azure" : process.env.ELEVENLABS_API_KEY ? "elevenlabs" : "");
if (!opt.adopt && !opt.dry && !service) { console.error("Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION, or ELEVENLABS_API_KEY, or use --adopt or --dry."); process.exit(1); }

/* The same fingerprint the site computes (FNV-1a, 32 bit, over the text as UTF-16 units). */
function fingerprint(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ("0000000" + h.toString(16)).slice(-8); }
const xml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DEFAULT_VOICE = { azure: { ar: "ar-JO-TaimNeural", en: "en-GB-RyanNeural" }, elevenlabs: { ar: process.env.ELEVENLABS_VOICE_ID || "", en: process.env.ELEVENLABS_VOICE_ID_EN || process.env.ELEVENLABS_VOICE_ID || "" } };
const LOCALE = { ar: "ar-JO", en: "en-GB" };

async function azure(text, lang, voice) {
  const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) throw new Error("AZURE_SPEECH_KEY and AZURE_SPEECH_REGION are both needed.");
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${LOCALE[lang] || lang}"><voice name="${voice}"><prosody rate="${opt.rate || "-4%"}">${xml(text)}</prosody></voice></speak>`;
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "dose-of-awareness" }, body: ssml });
  if (!res.ok) throw Object.assign(new Error(`Azure answered ${res.status} ${res.statusText}`), { status: res.status });
  return Buffer.from(await res.arrayBuffer());
}
async function elevenlabs(text, lang, voice) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is needed.");
  if (!voice) throw new Error("Give the voice id with --voice, --voice-" + lang + " or ELEVENLABS_VOICE_ID.");
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ text, model_id: opt.model || "eleven_multilingual_v2" }) });
  if (!res.ok) throw Object.assign(new Error(`ElevenLabs answered ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 200)}`), { status: res.status });
  return Buffer.from(await res.arrayBuffer());
}

const manifest = existsSync(manifestFile) ? JSON.parse(await readFile(manifestFile, "utf8") || "{}") : {};
const only = opt.only ? opt.only.split(",").map((x) => x.trim()).filter(Boolean) : null;
let made = 0, kept = 0, missing = 0, chars = 0;

for (const file of files) {
  const data = JSON.parse(await readFile(file, "utf8")), lang = data.lang, lines = data.lines || [];
  if (!lang || !lines.length) { console.error(file + " is not a lines file from the Dr Omar page."); process.exit(1); }
  const voice = opt["voice-" + lang] || opt.voice || (DEFAULT_VOICE[service] || {})[lang] || "";
  const dir = path.join(outDir, lang);
  await mkdir(dir, { recursive: true });
  manifest[lang] = manifest[lang] || {};
  console.log(`\n${file}: ${lines.length} lines, language ${lang}${opt.adopt || opt.dry ? "" : `, ${service}, voice ${voice || "(none given)"}`}`);
  for (const line of lines) {
    if (only && !only.some((p) => line.id.startsWith(p))) continue;
    if (!/^[a-z0-9.+-]+$/i.test(line.id)) { console.error("Skipped a line with an unexpected name: " + line.id); continue; }
    const rel = `assets/omar/${lang}/${line.id}.mp3`, abs = path.join(root, rel), h = fingerprint(line.text), have = manifest[lang][line.id];
    if (opt.adopt) {
      if (existsSync(abs)) { manifest[lang][line.id] = { src: rel, h }; kept++; } else { delete manifest[lang][line.id]; missing++; console.log("  no file yet: " + rel); }
      continue;
    }
    if (!opt.force && have && have.h === h && existsSync(abs)) { kept++; continue; }
    chars += line.text.length;
    if (opt.dry) { console.log(`  would record ${line.id} (${line.text.length} characters)`); made++; continue; }
    let audio = null;
    for (let attempt = 1; attempt <= 3 && !audio; attempt++) {
      try { audio = await (service === "azure" ? azure : elevenlabs)(line.text, lang, voice); }
      catch (e) { if (e.status === 429 && attempt < 3) { await wait(4000 * attempt); continue; } console.error(`  ${line.id}: ${e.message}`); break; }
    }
    if (!audio) { missing++; continue; }
    await writeFile(abs, audio);
    manifest[lang][line.id] = { src: rel, h };
    made++; console.log(`  recorded ${line.id}`);
    await writeFile(manifestFile, JSON.stringify(manifest, null, 1) + "\n");
    await wait(250);
  }
  /* recordings of lines that no longer exist are dropped from the list */
  if (!only) { const ids = new Set(lines.map((l) => l.id)); for (const id of Object.keys(manifest[lang])) if (!ids.has(id)) delete manifest[lang][id]; }
}
if (!opt.dry) await writeFile(manifestFile, JSON.stringify(manifest, null, 1) + "\n");
console.log(`\n${opt.dry ? "To record" : "Recorded"}: ${made}. Already current: ${kept}. Missing: ${missing}. Characters ${opt.dry ? "to send" : "sent"}: ${chars.toLocaleString("en-GB")}.`);
if (!opt.dry) console.log("Now run: node tools/build-pages.mjs, then commit assets/omar and sw.js.");
