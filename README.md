# A Dose of Awareness (جرعة وعي)

A bilingual (Arabic and English) vaccine awareness campaign led by healthcare students, with the School of Pharmacy at its core and the Infectious Disease and Vaccine Center behind it, The University of Jordan. The site is static: it needs no server and no build step for content, and it runs from any web host.

Live address: https://samarjmelhem-maker.github.io/dose-of-awareness/

## One app, two doctors

The merged app is called **Megadose «ميغادوز»** and holds two virtual doctors. Both are drawn characters run by AI, both are labelled that way wherever they appear, and both give education only.

- **Dr Omar** answers questions about vaccines, at every age. His page is `omar.html`.
- **Dr Salma** answers questions about women's and children's health: pregnancy care, medicines in pregnancy and breastfeeding, women's health and caring for children. Her page lives in its own folder, `dr-salma/public/index.html`, with its own content and settings.

Three pages join them:

- `doctors.html`, "Choose your doctor": two cards of equal weight, each with a portrait, the scope in one line, three questions to try and a button into the doctor's page. The doctor opened last carries a small "Last visited" mark. Nothing is skipped: the choice is always offered.
- `about-omar.html` and `about-salma.html`: who the doctor is, what to ask and what not to ask, how answers are made and reviewed, the limits, the languages and who stands behind the campaign.

The home page, the header, the menu, the footer and the middle tab of the phone app all lead to the choice. Dr Omar's page has a small "Switch doctor" control. When a typed question belongs to Dr Salma's field (pregnancy care, breastfeeding, women's health, child care), Dr Omar answers as before and then adds one line with a button to her. A danger sign still gets the emergency answer alone, first.

Settings are in `assets/js/config.js` under `doctors`:

- `room` and `about` are the addresses of each doctor's page and of the page about them.
- `social` holds the links of each doctor's own accounts: `instagram`, `facebook`, `youtube`, `tiktok`, `x`, `whatsapp`. Paste the full link, starting with `https://`. An empty line stays hidden, so nothing shows until an account exists.

The same pages also give the campaign app with Dr Omar alone, beside the merged one. One hosted site offers three links (`<site>` is the address of the campaign site):

- Megadose «ميغادوز», the merged app, with the choice of doctor: `<site>/`
- A Dose of Awareness «جرعة وعي», Dr Omar only: `<site>/?edition=omar`
- Mamadose «مامادوز», Dr Salma only: `<site>/dr-salma/public/?solo=1`

Each link can be added to a phone's home screen as an app of its own. A device opened once with `?edition=omar` stays in Dr Omar's edition until it is opened with `?edition=both`. In Dr Omar's edition there is no "Doctors" entry, no page or card of Dr Salma and no switch-doctor control, and the pages of the merged app lead to his.

The names are settings: `names` in `assets/js/config.js` holds the name of each app (`both`, `omar`, `salma`) and of the campaign (`campaign`), in Arabic and English. `node tools/build-pages.mjs` writes them into the two app manifests (`manifest.webmanifest` for Megadose, `manifest-omar.webmanifest` for A Dose of Awareness) and the page titles. The header of the merged app reads «ميغادوز» with a small line «من حملة جرعة وعي» / "from the A Dose of Awareness campaign"; Dr Omar's edition reads «جرعة وعي». The campaign keeps its own name on its own pages (the seasons, the leaflets, the checker, certificates, about the campaign) and in the footer. Dr Salma's own app keeps its name in her folder (`appName` in `dr-salma/public/assets/js/config.js`). Store names, app ids and a note on the word "megadose" are in `dr-salma/README.md` (section "The names").

To make a copy of the site that is always Dr Omar's edition, write this line in `assets/js/config.js`: `edition: "omar",` (the file says `edition: "both",` for the merged app).

Dr Salma's portrait is a still of her own drawing. `node tools/make-portrait.mjs` renders it again into `assets/img/` after her drawing changes. `node tools/test-doctors.mjs` checks the three pages, the home page and Dr Omar's page in both languages on a phone and on a wide screen, in the merged app and in Dr Omar's edition, and checks that his danger signs always come first. `node tools/serve-static.mjs` opens the whole site on this computer.

Dr Omar is drawn by the same hand as Dr Salma: the shared figure in `dr-salma/public/assets/js/avatar/` (character "omar", his badge reads «د. عمر»). On his page a still picture of the figure shows at once; once the page has loaded, `assets/js/omar-figure.js` brings in the figure and fades it in over the still in the same place: in 3D the first time he appears on a device that can draw it without holding up the page (not with data saver or reduced motion, not on a device with less than 4 GB of memory or a processor that a short timed task finds slow), then in the light 2D form, always on the same sky-blue disc. Any tap, key or scroll on the page brings him to 2D at once. For a danger sign his face turns serious and his hands stay down. The setting is `omar.avatar` in `assets/js/config.js` (`first`, `then`, `backTo2dMs`); with `"2d"` for both the 3D files are never downloaded. His recorded lines, the live conversation's voice and the written answers move his mouth and hands. A photograph or videos set in `omar` still win over the figure. When the figure cannot be loaded (a copy without those shared files, a very old browser), the still picture stays and everything works. `node tools/make-portrait.mjs omar` makes his stills (`assets/img/dr-omar.png`, `@2x`, `.webp`) for the choice of doctor, his About page, the home page and the face beside his subtitles; the Dr Omar edition needs from Dr Salma's folder only the shared files `assets/js/avatar/`, `assets/css/avatar.css`, `assets/vendor/three/` and `assets/fonts/alexandria-arabic.woff2` under `dr-salma/public/`. `node tools/test-omar-figure.mjs` checks all of this.

The full documentation is in `docs/`.

## The year

The campaign launches on 27 December 2026 and runs to 31 December 2027, in four seasons of two vaccines each. A season opens on its date and stays open until the end of the year.

1. A safe winter, 27 December 2026 to 31 March 2027: seasonal influenza and pneumococcal disease.
2. Safe travel, safe summer, April to June 2027: meningococcal ACWY (Hajj and Umrah) and hepatitis A.
3. From the first birthday to school, July to September 2027: measles (MMR) and chickenpox.
4. Two vaccines that prevent cancer, October to December 2027: HPV and hepatitis B.

The dates and the vaccines of each season are set in `assets/js/config.js` under `quarters`. Moving a vaccine to another season is a change to that list only.

The hepatitis A and chickenpox leaflets are marked `pending: true` in `assets/js/data-vaccines.js` and show a note until faculty have reviewed them. Remove the mark after review.

## Seeing every season

While the preview ribbon is on (before launch), add one of these to the address:

- `?all=1` opens every season.
- `?date=2027-04-01` shows the site as on that day.

After launch these need the review code first: `?review=jo2027` opens every season, and `?review=jo2027&date=2027-07-01` shows the site as on that day. The code is `reviewCode` in `config.js`. It keeps visitors from wandering into unopened seasons. It is not a password.

The Seasons page has buttons for the same views, for reviewers.

### The full website, for presenting

One address opens every season at once, with a label that says so: https://samarjmelhem-maker.github.io/dose-of-awareness/dr-samar-melhem/

It is the page `dr-samar-melhem/`, written by the page builder. Anyone who opens it sees the whole site for that browser tab, in a blue band that reads "The full website: every season is open. Presented by Dr Samar J. Melhem". The button in the band returns to the seasonal campaign. Add `?lang=en` to open in English. The public address keeps to the seasons. Search engines are asked not to list the full view.

## Dr Omar

One drawn character, shown as virtual wherever he appears ("Your virtual healthcare provider"); his own page says that he runs on AI and does not diagnose. He answers every question himself. There is no second character.

He has three ways of answering, behind one page:

1. A live voice conversation. The visitor presses "Talk with Dr Omar", agrees to a short notice, and speaks. Dr Omar hears, answers aloud in a natural voice, and his words are written out as he speaks (subtitles). Arabic, or American English.
2. A live written reply. A typed question is answered in writing, in his own words.
3. Reviewed lines kept on the device. The question buttons, the summary, danger signs, and every answer when the live service is off or cannot be reached. These are lines taken from the leaflets as they stand, and they cost nothing.

The first two run on a voice service (ElevenLabs). Dr Omar answers there from the knowledge files in `kb/` and from nothing else. His instructions are kept in `kb/dr-omar-instructions.md`.

- Nothing is sent to the service before the visitor agrees. Without agreement the page answers from the device.
- Voice is not recorded. The written text of a live conversation is kept by the service for 30 days, then deleted.
- Danger signs are answered at once from the device, whatever else is happening: call 911.
- The source of each fact is written under the answer and is not read aloud.
- A conversation lasts five to seven minutes (`omar.session` in `config.js`) and ends with a summary of what was asked.
- The live Dr Omar answers from every reviewed leaflet in the knowledge files, whichever season is open, and is told which season is open so that he starts from it. The reviewed lines on the device keep to the open seasons.

### Switching the live conversation on and off

`live` in `config.js`:

- `on: true` every visitor may start a live conversation.
- `on: "review"` only reviewers see it (with the review code, or while the preview ribbon is on).
- `on: false` nobody sees it. Dr Omar answers from the device only, at no cost.

What it costs: each minute of live voice and each written reply is charged to the campaign's ElevenLabs account. Daily limits are set on the service for each of the two assistants (voice and written), so a busy day cannot spend more than the limit. The voice library is kept inside this site (`assets/vendor/elevenlabs/`), so nothing is loaded from another address.

`node tools/omar-kb.mjs` rewrites `kb/knowledge-ar.md` and `kb/knowledge-en.md` from the leaflets, the rumours and the glossary. Run it after a change to the content, then commit: the service reads the two files from this repository. Leaflets marked `pending` are left out.

`.github/workflows/live-check.yml` is a button on GitHub ("Check the live conversation"). It opens the Dr Omar page in a browser on GitHub's side, holds a short written and a short spoken exchange in both languages, and reports what Dr Omar answered.

### The summary

The summary travels as a short code in a link, so the site stores nothing about the visitor and asks for no phone number. The visitor can send it to WhatsApp, copy it, save it as a picture, print it, or show a QR code that opens WhatsApp on their own phone with the summary written. It is always made of reviewed leaflet lines, also after a live conversation.

### Recording the reviewed lines in his voice

Every reviewed line has a name. `node tools/omar-lines.mjs` writes the lists (`assets/omar/lines-ar.json`, `lines-en.json`). Once a line is recorded, the reviewed answers are played in Dr Omar's own voice at no cost per visitor. An answer with a line that has no current recording stays in writing. The phone's built-in voice is not used (`omar.deviceVoice` in `config.js` is false).

On GitHub: run the workflow "Record the voices" from the Actions tab and choose the service. It saves the sound files on a new branch and prints a link for merging them.

- `elevenlabs` uses the two voices of the live conversation, so a recorded answer and a live one sound like the same person. It spends the credits of the ElevenLabs plan: about 22,500 characters for season 1 in both languages, about 57,500 for every line of the site. Secret needed: `ELEVENLABS_API_KEY`.
- `azure` uses Microsoft's Jordanian voice Taim and its American voice Guy. The free tier of Azure AI Speech gives 500,000 characters a month, which covers every line many times over, so this route costs nothing. The voices differ from those of the live conversation. Secrets needed: `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`. The free tier takes 20 requests a minute, and the tool keeps to that pace: season 1 takes about twenty minutes, every line about forty-five.

Secrets are added under Settings, Secrets and variables, Actions.

On a computer with Node.js 18 or later:

```
ELEVENLABS_API_KEY=... node tools/omar-voice.mjs --service elevenlabs --lang ar --season 1
AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=westeurope node tools/omar-voice.mjs --service azure --lang ar,en --season 1
node tools/omar-voice.mjs --adopt
node tools/omar-voice.mjs --dry
```

The first records with ElevenLabs and the second with Azure. The third calls no service: it lists recordings made by a person and saved under `assets/omar/<language>/`. The fourth only counts what would be recorded.

### A photograph or a video

Save a portrait as `assets/omar/dr-omar.jpg` and it replaces the drawing. Use only a person who has agreed in writing, or a licensed image.

## Certificates

The page "Certificates" opens a certificate from its link or QR code and checks its signature. The supervisor's section on the same page makes certificates for a list of students: enrolment in the campaign, workshop attendance, completion and merit.

1. Press "Create a new key (once)". Save the file `dose-certificate-key.json` somewhere private, and paste the line that appears into `config.js` in place of the `certKey` line. Run the page builder and publish.
2. Later, press "Choose the saved key file", paste the list of students (name, e-mail, team), and press "Sign the certificates".
3. Send each link from the page, or copy the table into a Google Sheet and use `tools/certificates-mail.gs` to e-mail everyone in one go from the campaign's university account.

A certificate whose text has been altered fails the check. The key file never leaves the supervisor's device.

## Logos and the watermark

Drop two files into `assets/img/` and they appear by themselves:

- `logo-university.png`: the University of Jordan logo, in the header and footer.
- `logo-centre.png`: the centre's logo, in the footer and as the faint watermark on certificates and the summary.

Until the centre's logo is there, the campaign's own seal is the watermark. Use the official files from the University, at least 600 pixels wide, with a transparent background.

## Feedback

The page "Your feedback and summary" asks five short questions without a name. To collect the answers in a Google Sheet, follow the steps at the top of `tools/feedback-sheet.gs` and paste the web app address into `feedbackUrl` in `config.js`. Without it the answers stay on the visitor's device.

## The reels plan

Ten student teams of three or four work in each season. Every team makes one reel a month, sixty seconds at most. Ten reels are made each month and the best four to six are published. The plan, the angles and the checklists are on the pages "For students" and "Teams".

## After any change

```
node tools/build-pages.mjs
```

This rewrites the small page shells, the app manifest and the offline list (`sw.js`), and removes the request to search engines not to list the site once the launch date has passed. Then commit and push. GitHub Pages publishes the `main` branch within a minute or two.

Without a computer: on GitHub open the Actions tab, choose "Rebuild the pages" and press Run workflow. It runs the three tools (`omar-lines.mjs`, `omar-kb.mjs`, `build-pages.mjs`), saves the result on `main` and asks GitHub Pages to publish it. Use it after editing a file in the browser, after setting `siteUrl`, and once on or after launch day.

Pages, scripts, styles and data are fetched from the network first, so a change reaches every visitor on their next page view. The saved copy is used only when the visitor is offline.

## Putting the site on another server

The folder `deploy/` holds ready settings for Microsoft IIS (`web.config`), nginx (`nginx.conf`) and Apache (`htaccess.txt`), with a short note. They set the file types the site uses, five security headers, and no caching for `sw.js` and `assets/js/config.js`. The header values were tested against every page of the site.

To use a name such as `idvc.ju.edu.jo` while the files stay on GitHub Pages, the DNS administrator adds one CNAME record for the name that points to `samarjmelhem-maker.github.io`, and the name is entered under Settings, Pages, Custom domain. Then set `siteUrl` in `config.js`.

## Reels Lab

`lab/index.html` is the workshop module for student teams: six sessions on making accurate reels, with worksheets that save on the student's own device and the team handout as a Word file. It is one self-contained file and can be opened from the site at `lab/` or sent as a file.

## Embedding in another site

Any page takes `?embed=1` to hide the header and footer and report its height to the parent page, and `&lang=en` for English:

```
<iframe src="https://ADDRESS/index.html?embed=1" title="A Dose of Awareness" style="width:100%;border:0" height="900" allow="microphone; clipboard-write; web-share"></iframe>
```

Inside a frame Dr Omar answers from the reviewed lines, and a button opens him on his own page for the live conversation. That button goes to `siteUrl`, or to `live.page` in `config.js` while `siteUrl` is still empty.

## Files

- `index.html` and the other `.html` files: one small shell per page. Written by `tools/build-pages.mjs`.
- `assets/js/config.js`: the settings. Launch date, seasons, review code, Dr Omar, the live conversation, WhatsApp number, certificate key, logos, feedback address, social links.
- `assets/js/data-vaccines.js`: the eight leaflets and every medical source.
- `assets/js/data-myths.js`: rumours with their corrections, true statements for the games, counter scenes.
- `assets/js/data-campaign.js`: seasons, the reels plan, workshop, badges.
- `assets/js/data-omar.js`: Dr Omar's phrases, the words he listens for and the glossary.
- `assets/js/site.js`, `site-more.js`, `app-plus.js`, `app-live.js`, `app-omar.js`, `app-year.js`, `app-team.js`, `app-cert.js`, `pwa.js`: the pages. `app-live.js` is the line to the voice service.
- `assets/omar/`: recordings and an optional picture.
- `assets/vendor/elevenlabs/`: the voice service's browser library, with its licences.
- `dr-samar-melhem/`: the page that opens the full view.
- `kb/`: the knowledge files for the live conversation, and Dr Omar's instructions.
- `tools/`: the page builder, the lines list, the voice recorder, the knowledge file writer, and the two Google Sheet scripts.
- `deploy/`: settings for IIS, nginx and Apache.
- `lab/`: the Reels Lab workshop module.
- `.github/workflows/`: three buttons on GitHub: Record the voices, Rebuild the pages, and Check the live conversation.

## Content rule

Every fact on the site comes from `data-vaccines.js`, `data-myths.js` or the glossary in `data-omar.js` and carries its source. The first references are the Jordanian Ministry of Health and WHO, then the CDC, UNICEF and peer-reviewed studies. Every piece is reviewed by faculty before it is published. The site gives information and not individual medical advice.

## Rights

© 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan. All rights reserved. The content, design and software may not be copied or reused without written permission.
