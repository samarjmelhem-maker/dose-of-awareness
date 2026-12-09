Recorded answers for Dr Salma
=============================

This folder is a slot for sound recordings of Dr Salma's answers.
It is empty to start with, and the app works as usual without any recording:
the answer appears as captions while Dr Salma mouths the words.
Recordings are made once and then served as plain files, so they add no running cost.

What the app expects
--------------------
1. One MP3 file for each answer and language, in a folder named by the language:

     assets/voice/ar/R01.mp3    the Arabic recording of answer R01
     assets/voice/en/R01.mp3    the English recording of answer R01

2. The list clips.json, in this same folder. Language first, then the answer's id:

     {
       "ar": {
         "R01": { "src": "assets/voice/ar/R01.mp3", "h": "5b1c0f3a" },
         "A03": { "src": "assets/voice/ar/A03.mp3", "h": "09ad77e1" }
       },
       "en": {
         "R01": { "src": "assets/voice/en/R01.mp3", "h": "c41e22b9" }
       }
     }

   "src"  where the file is. An address that starts with "assets/" is read from the app's folder;
          a bare file name is read from this folder.
   "h"    the fingerprint of the exact text that was recorded (see below). The values above are
          examples only.

   An answer or a language that is not listed simply has no recording.
   With clips.json left as {} nothing is played and nothing is missing.

The fingerprint ("h")
---------------------
A recording is played only when its fingerprint equals the fingerprint of the exact text that is
on the screen. When the wording of an answer changes in the knowledge base, the fingerprint no
longer matches, the old recording stops playing by itself, and the answer goes back to captions
until it is recorded again. The sound can therefore never say something different from the text.

The fingerprint is the FNV-1a hash, 32 bits, written as 8 lower-case hexadecimal digits, taken over
the text exactly as it is in the knowledge base (every character counted as the app's language
counts it, in UTF-16 units; no trimming, no change of spaces or marks):

     start with 0x811c9dc5
     for each UTF-16 unit of the text:  h = h XOR unit;  h = (h * 0x01000193) kept to 32 bits
     write h as 8 hexadecimal digits, with leading zeros

The app's own function is "fingerprint" in assets/js/core/engine-device.js. To print the value for
one answer, from the project folder:

     node -e "import('./public/assets/js/core/engine-device.js').then(m=>import('./public/assets/data/kb.js').then(k=>console.log(m.fingerprint(k.kb.cards.find(c=>c.id==='R01').ar))))"

Which lines can have a recording
--------------------------------
The recording tool knows three kinds of line. The id is the name in clips.json and the file name.

  R01 to R30, A01 to A30     the 60 answer cards, word for word
  line-greeting              her greeting (line-greeting-pregnant is the Arabic form addressed to a mother)
  line-bridge-...            the six "to the best of my verified information" lines
  line-closing               her goodbye
  the id of a health topic   the topic's "in simple words" summary (only when asked for, see below)

Today the app plays a recording when Dr Salma gives one whole answer card. The fixed lines and the
topic summaries are recorded and listed under their ids so that they are ready; until the app plays
them they are shown as captions, as are the caring opening lines and combined answers.

Making the recordings
---------------------
The tool tools/record-voice.mjs makes the recordings once, through the speech service chosen by the
owner. Nothing about that service is written in the project: the tool reads two settings from the
environment, VOICE_PROFILE and VOICE_API_KEY (docs/guide-voice.md explains both, and the button
"Record Dr Salma's voice" on the repository's Actions page runs the tool without a computer).

  npm run voice -- --dry                    count the lines and the characters; record nothing
  npm run voice -- --yes                    record every line that has no current recording
  npm run voice -- --yes --lang ar          one language
  npm run voice -- --yes --only R01,A03     chosen ids
  npm run voice -- --yes --limit-chars 5000 stop before more than 5000 characters are used
  npm run voice -- --yes --include-health   also the summaries of the health topics that are reviewed
  npm run voice -- --adopt some/folder      take in files recorded by a person (see the names below)
  npm run voice -- --prune                  remove recordings whose text no longer exists

A line with a current recording is always skipped, so a run can be stopped and started again, and a
second run pays only for what changed. The tool prints the characters it used.

Recordings made by a person
---------------------------
Put the files in one folder and name each by its id and language, or by its fingerprint:

     R01.ar.mp3    R01-ar.mp3    R01_ar.mp3    ar-R01.mp3    ar/R01.mp3    5b1c0f3a.mp3

Then run the tool with --adopt and the folder. It copies each file to its place and writes the
fingerprint of the current text into clips.json. A file it cannot place is listed and left alone.
