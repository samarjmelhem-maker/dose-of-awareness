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

Which answers can have a recording
----------------------------------
Today a recording is played when Dr Salma gives one whole answer card (ids R01 to R30 and
A01 to A30), in Arabic or English. Her greeting, the caring opening lines, combined answers and
the health-library topics are shown as captions.

After adding or changing recordings
-----------------------------------
Run "npm run build" in the project folder, then publish as usual.
Recordings are fetched when they are needed and are not kept for offline use.
Only answers whose specialist review is complete should be recorded.
