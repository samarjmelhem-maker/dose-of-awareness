# A Dose of Awareness (جرعة وعي)

A bilingual (Arabic and English) vaccine awareness campaign of the Faculty of Pharmacy and the Infectious Disease and Vaccine Center, The University of Jordan. The site is static: it needs no server and no build step for content.

Live address: https://samarjmelhem-maker.github.io/dose-of-awareness/

## The year

The campaign launches on 27 December 2026 and runs to 31 December 2027, in four seasons of two vaccines each. A season opens on its date and stays open until the end of the year.

1. A safe winter, 27 December 2026 to 31 March 2027: seasonal influenza and pneumococcal disease.
2. Safe travel, safe summer, April to June 2027: meningococcal ACWY (Hajj and Umrah) and hepatitis A.
3. From the first birthday to school, July to September 2027: measles (MMR) and chickenpox.
4. Two vaccines that prevent cancer, October to December 2027: HPV and hepatitis B.

The dates and the vaccines of each season are set in `assets/js/config.js` under `quarters`. Moving a vaccine to another season is a change to that list only.

The hepatitis A and chickenpox leaflets are marked `pending: true` in `assets/js/data-vaccines.js` and show a note until faculty have reviewed them. Remove the mark after review.

## Seeing the site as on another day

While the preview ribbon is on (before launch), add one of these to the address:

- `?date=2027-04-01` shows the site as on that day.
- `?all=1` opens every season.

After launch these need the review code first: `?review=jo2027` opens every season, and `?review=jo2027&date=2027-07-01` shows the site as on that day. The code is `reviewCode` in `config.js`. It keeps visitors from wandering into coming seasons. It is not a lock: every file of the site is public, so content that must stay private should not be uploaded.

The Seasons page has buttons for the same views, for reviewers.

## Dr Omar

Dr Omar is the campaign's virtual pharmacist: a drawn character, labelled as virtual on every page where he appears.

- He answers on the visitor's own device. Nothing typed or spoken is sent to the campaign.
- His medical answers are read from the leaflets (`data-vaccines.js`) and the rumours list (`data-myths.js`), so a correction made there reaches him too. He adds only greetings and connecting phrases, which are in `assets/js/data-omar.js` in everyday Jordanian Arabic.
- He answers on the open seasons only, says when a coming season opens, and sends anything urgent or personal to a doctor, a pharmacist or the emergency number.
- Voice in: the browser's speech recognition, set to Jordanian Arabic (`ar-JO`). It works in Chrome on Android and desktop, in Safari on iPhone, and in Samsung Internet. Elsewhere the visitor types.
- Voice out: the phone's own Arabic voice, unless recordings are supplied.

### Reviewing and recording his lines

Open the Dr Omar page while the preview is on, or with the review code. Under "For reviewers: everything Dr Omar says" there is the full list of his fixed answers in the current language, and a button that downloads it as `omar-lines-ar.json` or `omar-lines-en.json`.

To give him a recorded voice, run one of these from the project folder (Node.js 18 or later):

```
AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=... node tools/omar-voice.mjs omar-lines-ar.json
ELEVENLABS_API_KEY=... node tools/omar-voice.mjs omar-lines-ar.json --service elevenlabs --voice VOICE_ID
node tools/omar-voice.mjs omar-lines-ar.json --adopt
```

The first uses Azure AI Speech with the Jordanian voice `ar-JO-TaimNeural`. The second uses a voice chosen from the ElevenLabs library. The third calls no service: it lists recordings made by a person and saved as `assets/omar/ar/<line name>.mp3`. Add `--dry` to see the character count before paying for anything, and `--only flu,pneumo,hello.q1` to record one season.

Each recording is stored with a fingerprint of its text. When a leaflet is corrected, the old recording stops playing and the phone's voice takes over until the tool is run again.

### A photograph or a video

Save a portrait as `assets/omar/dr-omar.jpg` and it replaces the drawing. For a moving presenter, set `videoIdle` and `videoTalk` in `config.js` to two short looping clips of the same framing. Use only a person who has agreed in writing, or a generated presenter whose licence allows public use.

## Feedback and the take-home summary

The page "Your feedback and summary" asks five short questions without a name, then gives the visitor a card to take home: the season's two vaccines, the step for each, and the questions put to Dr Omar. The card can be sent on WhatsApp, copied, or printed.

To collect the answers in a Google Sheet, follow the five steps at the top of `tools/feedback-sheet.gs` and paste the web app address into `feedbackUrl` in `config.js`. Without it the answers stay on the visitor's device.

## The reels plan

Ten student teams of three or four work in each season. Every team makes one reel a month, sixty seconds at most. Ten reels are made each month and the best four to six are published. The plan, the ten angles, the thirty briefs of season one, the selection criteria and the roles are in `assets/js/data-campaign.js` and are shown on the page "Reels plan and teams". Seasons two to four show an outline until their briefs are written.

## After any change

```
node tools/build-pages.mjs
```

This rewrites the small page shells, the app manifest and the offline list (`sw.js`), and removes the request to search engines not to list the site once the launch date has passed. Then commit and push. GitHub Pages publishes the `main` branch.

## Files

- `index.html` and the other `.html` files: one small shell per page. Written by `tools/build-pages.mjs`.
- `assets/js/config.js`: the settings. Launch date, seasons, review code, Dr Omar, feedback address, social links, film files.
- `assets/js/data-vaccines.js`: the eight leaflets and every medical source.
- `assets/js/data-myths.js`: rumours with their corrections, true statements for the games, counter scenes.
- `assets/js/data-campaign.js`: seasons, the reels plan, workshop, badges.
- `assets/js/data-omar.js`: Dr Omar's phrases and the words he listens for.
- `assets/js/site.js`, `site-more.js`, `app-plus.js`, `app-omar.js`, `app-year.js`, `app-team.js`, `pwa.js`: the pages.
- `assets/omar/`: Dr Omar's optional picture, videos and recordings.
- `tools/`: the page builder, the voice recorder and the feedback sheet script.

## Content rule

Every fact on the site comes from `data-vaccines.js` or `data-myths.js` and carries its source. The first references are the Jordanian Ministry of Health and WHO, then the CDC, UNICEF and peer-reviewed studies. Every piece passes an evidence reviewer and a faculty reviewer before it is published. The site gives information for awareness and does not replace advice from a doctor or pharmacist.

## Rights

© 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan. All rights reserved. The content, design and software may not be copied or reused without written permission.
