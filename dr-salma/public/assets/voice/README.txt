Recorded answers for Dr Salma
=============================

This folder is a slot for sound recordings of Dr Salma's reviewed answers.
It is empty to start with, and the app works as usual without any recording:
the answer appears as captions while Dr Salma mouths the words.

To add a recording
1. Record the answer exactly as it is written in the knowledge base, one file per answer and language.
2. Save it here as an MP3 file named by the answer's id and the language:
     R01.ar.mp3   the Arabic recording of answer R01
     R01.en.mp3   the English recording of answer R01
3. List it in clips.json, in this same folder, like this:

     {
       "R01": { "ar": "R01.ar.mp3", "en": "R01.en.mp3" },
       "A03": { "ar": "A03.ar.mp3" }
     }

   An answer or a language that is not listed simply has no recording.
4. Run "npm run build" in the project folder, then publish as usual.

Good to know
- When the wording of an answer changes in the knowledge base, record it again or remove its line
  from clips.json, so the sound never says something different from the reviewed text.
- Recordings are played from the network and are not kept for offline use.
- With clips.json left as {} nothing is played and nothing is missing.
