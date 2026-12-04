#!/usr/bin/env node
/* A Dose of Awareness: records Dr Omar's reviewed lines in his voice.

   What it does
     The reviewed answers are put together from short lines, each with a name (flu.who.2, say.safety). This tool records
     each line once, saves the sound files under assets/omar/<language>/ and writes assets/omar/clips.json. The site then
     plays a reviewed answer from its recordings, line after line. An answer with a line that has no recording stays in
     writing. The recordings cost nothing to play, so they serve every visitor who does not start a live conversation.

   A safeguard
     Each recording is stored with a fingerprint of its text. If a leaflet line is corrected later, its old
     recording no longer matches, and the site stops playing it until this tool is run again.

   Use (Node.js 18 or later, no packages to install)
     ElevenLabs, with the same two voices as the live conversation (Bilal for Arabic, Chris for American English):
       ELEVENLABS_API_KEY=... node tools/omar-voice.mjs --service elevenlabs --lang ar --season 1
     Azure AI Speech (Taim, a Jordanian voice, and Guy, an American one). Its free tier covers every line of the site,
     and the tool keeps to that tier's limit of 20 requests a minute:
       AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=westeurope node tools/omar-voice.mjs --lang ar --season 1
     Recordings made by a person, saved as assets/omar/ar/<line name>.mp3 and assets/omar/en/<line name>.mp3:
       node tools/omar-voice.mjs --adopt
     To see what would be recorded and how many characters it is, without calling any service:
       node tools/omar-voice.mjs --lang ar --season 1 --dry

   Options
     --lang ar,en                     which languages to record (default: ar,en)
     --season 1                       only what the season needs: his own phrases and the season's two vaccines
     --group say,flu                  only these groups (a vaccine id, q1 to q4, say)
     --only flu.who,hello.q1          only lines whose name starts with one of these
     --service NAME                   azure or elevenlabs (chosen from the key that is set when omitted)
     --voice-ar NAME, --voice-en NAME   Azure voice name or ElevenLabs voice id for each language
     --model NAME                     ElevenLabs model (default eleven_v4; when an account cannot use it, eleven_multilingual_v2 takes over)
     --rate -5%                       Azure speaking rate (default -2%)
     --pace 3200                      milliseconds between two recordings (default 3200 for Azure, 250 for ElevenLabs)
     --force                          record again even when a current recording exists
     --adopt                          call no service: list the sound files already in place
     --dry                            call no service: show what would be recorded and the character count
     A lines file saved from the Dr Omar page may be given in place of --lang: node tools/omar-voice.mjs lines-ar.json
*/
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { linesFor } from "./omar-lines.mjs";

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
const service = opt.service || (process.env.AZURE_SPEECH_KEY ? "azure" : process.env.ELEVENLABS_API_KEY ? "elevenlabs" : "");
if (!opt.adopt && !opt.dry && !service) { console.error("Set ELEVENLABS_API_KEY, or AZURE_SPEECH_KEY and AZURE_SPEECH_REGION, or use --adopt or --dry."); process.exit(1); }

/* The same fingerprint the site computes (FNV-1a, 32 bit, over the text as UTF-16 units). */
function fingerprint(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ("0000000" + h.toString(16)).slice(-8); }
const xml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DEFAULT_VOICE = {
  azure: { ar: "ar-JO-TaimNeural", en: "en-US-GuyNeural" },
  elevenlabs: { ar: process.env.ELEVENLABS_VOICE_AR || "jN2L0WufWIAXnexEWTfh", en: process.env.ELEVENLABS_VOICE_EN || "iP95p4xoKVk53GoZ742B" }
};
const LOCALE = { ar: "ar-JO", en: "en-US" };
let model = opt.model || "eleven_v4";

async function azure(text, lang, voice) {
  const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) throw new Error("AZURE_SPEECH_KEY and AZURE_SPEECH_REGION are both needed.");
  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${LOCALE[lang] || lang}"><voice name="${voice}"><prosody rate="${opt.rate || "-2%"}">${xml(text)}</prosody></voice></speak>`;
  const res = await fetch(process.env.AZURE_SPEECH_ENDPOINT || `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": key, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "dose-of-awareness" }, body: ssml });
  if (!res.ok) throw Object.assign(new Error(`Azure answered ${res.status} ${res.statusText}`), { status: res.status, after: +res.headers.get("retry-after") || 0 });
  return Buffer.from(await res.arrayBuffer());
}
async function elevenlabs(text, lang, voice) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is needed.");
  if (!voice) throw new Error("Give the voice ids with --voice-ar and --voice-en.");
  const call = (m) => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify({ text, model_id: m }) });
  let res = await call(model);
  /* a model this account cannot use: fall back once to the long-standing multilingual model, for the rest of the run */
  if (!res.ok && model === "eleven_v4" && [400, 403, 404, 422].includes(res.status)) {
    const why = (await res.text()).slice(0, 200);
    if (/model/i.test(why)) { console.log(`  ${model} was refused (${res.status}). Using eleven_multilingual_v2.`); model = "eleven_multilingual_v2"; res = await call(model); }
    else throw Object.assign(new Error(`ElevenLabs answered ${res.status}: ${why}`), { status: res.status });
  }
  if (!res.ok) throw Object.assign(new Error(`ElevenLabs answered ${res.status} ${res.statusText}: ${(await res.text()).slice(0, 200)}`), { status: res.status });
  return Buffer.from(await res.arrayBuffer());
}

/* What to record: lines files given on the command line, or the lines asked of the site's own files. */
const sets = [];
if (files.length) for (const f of files) { const d = JSON.parse(await readFile(f, "utf8")); if (!d.lang || !(d.lines || []).length) { console.error(f + " is not a lines file from the Dr Omar page."); process.exit(1); } sets.push({ name: f, lang: d.lang, lines: d.lines, seasons: [] }); }
else for (const lang of (opt.lang || "ar,en").split(",").map((x) => x.trim()).filter(Boolean)) { const d = await linesFor(lang); sets.push({ name: "the site's lines, " + lang, lang, lines: d.lines, seasons: d.seasons }); }

let manifest = existsSync(manifestFile) ? JSON.parse(await readFile(manifestFile, "utf8") || "{}") : {};
if (!manifest.omar) manifest = { omar: manifest };   // the recordings are listed under his name, by language
/* Azure's free tier takes 20 requests a minute, so its lines go out one every 3.2 seconds. --pace sets another gap in milliseconds. */
const PACE = opt.pace ? +opt.pace : service === "azure" ? 3200 : 250, TRIES = 6, SCALE = +process.env.OMAR_WAIT_SCALE || 1;
const only = opt.only ? opt.only.split(",").map((x) => x.trim()).filter(Boolean) : null;
let made = 0, kept = 0, missing = 0, chars = 0;

for (const set of sets) {
  const who = "omar", { lang } = set, lines = set.lines;
  const voice = opt["voice-" + lang] || opt.voice || (DEFAULT_VOICE[service] || {})[lang] || "", dir = path.join(root, "assets", who, lang);
  let groups = opt.group ? opt.group.split(",").map((x) => x.trim()).filter(Boolean) : null;
  if (opt.season) { const q = set.seasons[+opt.season - 1]; if (!q) { console.error("--season needs a number from 1 to " + set.seasons.length + ", and no lines file."); process.exit(1); } groups = (groups || []).concat(["say", q.id], q.vaccines); }
  await mkdir(dir, { recursive: true });
  manifest[who] = manifest[who] || {}; manifest[who][lang] = manifest[who][lang] || {};
  const book = manifest[who][lang];
  const partial = !!(only || groups);
  console.log(`\n${set.name}: ${lines.length} lines${groups ? ", groups " + groups.join(" ") : ""}${opt.adopt || opt.dry ? "" : `, ${service}, voice ${voice || "(none given)"}${service === "elevenlabs" ? ", model " + model : ""}`}`);
  for (const line of lines) {
    if (only && !only.some((p) => line.id.startsWith(p))) continue;
    if (groups && !groups.includes(line.g)) continue;
    if (!/^[a-z0-9.+-]+$/i.test(line.id)) { console.error("Skipped a line with an unexpected name: " + line.id); continue; }
    const rel = `assets/${who}/${lang}/${line.id}.mp3`, abs = path.join(root, rel), h = fingerprint(line.text), have = book[line.id];
    if (opt.adopt) {
      if (existsSync(abs)) { book[line.id] = { src: rel, h }; kept++; } else { delete book[line.id]; missing++; }
      continue;
    }
    if (!opt.force && have && have.h === h && existsSync(abs)) { kept++; continue; }
    chars += line.text.length;
    if (opt.dry) { made++; continue; }
    let audio = null;
    for (let attempt = 1; attempt <= TRIES && !audio; attempt++) {
      try { audio = await (service === "azure" ? azure : elevenlabs)(line.text, lang, voice); }
      catch (e) { if (e.status === 429 && attempt < TRIES) { await wait(Math.min(65000, Math.max((e.after || 0) * 1000, 5000 * attempt)) * SCALE); continue; } console.error(`  ${line.id}: ${e.message}`); break; }
    }
    if (!audio) { missing++; if (missing >= 5 && !made) { console.error("Five lines failed and none was recorded. Stopping: check the key, the voice id and the plan's remaining characters."); process.exit(1); } continue; }
    await writeFile(abs, audio);
    book[line.id] = { src: rel, h };
    made++; if (made % 20 === 0) console.log(`  ${made} recorded`);
    await writeFile(manifestFile, JSON.stringify(manifest, null, 1) + "\n");
    await wait(PACE);
  }
  /* recordings of lines that no longer exist are dropped from the list */
  if (!partial) { const ids = new Set(lines.map((l) => l.id)); for (const id of Object.keys(book)) if (!ids.has(id)) delete book[id]; }
}
if (!opt.dry) await writeFile(manifestFile, JSON.stringify(manifest, null, 1) + "\n");
console.log(`\n${opt.dry ? "To record" : "Recorded"}: ${made}. Already current: ${kept}. ${opt.adopt ? "No file yet" : "Failed"}: ${missing}. Characters ${opt.dry ? "to send" : "sent"}: ${chars.toLocaleString("en-GB")}.`);
if (!opt.dry) console.log("Now run: node tools/build-pages.mjs, then commit assets/omar and sw.js.");
