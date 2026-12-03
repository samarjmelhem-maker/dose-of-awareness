# A Dose of Awareness (جرعة وعي)

A bilingual (Arabic and English) vaccine awareness campaign led by healthcare students, with the School of Pharmacy at its core and the Infectious Disease and Vaccine Center behind it, The University of Jordan. The site is static: it needs no server and no build step for content, and it runs from any web host.

Live address: https://samarjmelhem-maker.github.io/dose-of-awareness/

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

## Dr Omar and Dr Sarah

Two drawn characters, labelled as virtual wherever they appear.

- Dr Omar is the virtual awareness campaign officer. He answers on the disease, who needs the vaccine, rumours and the campaign.
- Dr Sarah is the virtual Doctor of Pharmacy. She answers on the medicine itself: doses and timing, where to find a vaccine and its price, safety, what follows a dose, pregnancy and fasting.
- A question goes to the right one by itself, with a spoken hand-over. The visitor can also tap a face.
- They answer on the visitor's own device. Nothing typed or spoken is sent to the campaign.
- Every medical line is taken from the leaflets (`data-vaccines.js`), the rumours list (`data-myths.js`) and the glossary (`data-omar.js`). A correction made there reaches them too.
- The source of each fact is written under the answer and is not read aloud. "What is your source?" lists the full references.
- Each vaccine is named in Arabic with its English name in brackets and one plain sentence on what it is.
- A conversation lasts five to seven minutes (`omar.session` in `config.js`) and ends with a summary of what was asked.
- Voice in: the browser's speech recognition in Jordanian Arabic or English. Voice out: recordings when they exist, otherwise the phone's own voice.

### The summary

The summary travels as a short code in a link, so the site stores nothing about the visitor and asks for no phone number. The visitor can send it to WhatsApp, copy it, save it as a picture, print it, or show a QR code that opens WhatsApp on their own phone with the link ready. Set `whatsapp` in `config.js` to the centre's number to add "Ask the centre on WhatsApp".

### Recording the voices

Every spoken line has a name. `node tools/omar-lines.mjs` writes the lists (`assets/omar/lines-ar.json`, `lines-en.json`). Recordings are made per line and per character, and a line whose text has changed falls back to the phone's voice until it is recorded again.

On GitHub: add the secret `ELEVENLABS_API_KEY` (Settings, Secrets and variables, Actions), then run the workflow "Record the voices" from the Actions tab. It saves the sound files on a new branch and prints a link for merging them.

On a computer with Node.js 18 or later:

```
ELEVENLABS_API_KEY=... node tools/omar-voice.mjs --service elevenlabs --lang ar --season 1
node tools/omar-voice.mjs --adopt
node tools/omar-voice.mjs --dry
```

The first records with ElevenLabs. The second calls no service: it lists recordings made by a person and saved under `assets/omar/<language>/` and `assets/sarah/<language>/`. The third only counts what would be recorded.

### The live conversation

`live` in `config.js` adds a box on the Dr Omar page with two links, one to each character as a voice agent on ElevenLabs. The agents answer in their own words, in Arabic or English, from the knowledge files in `kb/` only, and hand over to each other.

- `on: "review"` shows the box to reviewers only. `on: true` shows it to every visitor. `on: false` hides it.
- Each minute of live conversation is charged to the ElevenLabs account. Each agent has a daily limit set on ElevenLabs.
- `node tools/omar-kb.mjs` rewrites `kb/knowledge-ar.md` and `kb/knowledge-en.md` from the leaflets, the rumours and the glossary. Run it after a change to the content, then commit. Leaflets marked `pending` are left out.

### A photograph or a video

Save a portrait as `assets/omar/dr-omar.jpg` or `assets/sarah/dr-sarah.jpg` and it replaces the drawing. Use only a person who has agreed in writing, or a licensed image.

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

A change saved without a rebuild still reaches new visitors at once, and returning visitors on their second visit.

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

## Files

- `index.html` and the other `.html` files: one small shell per page. Written by `tools/build-pages.mjs`.
- `assets/js/config.js`: the settings. Launch date, seasons, review code, the two characters, live conversation, WhatsApp number, certificate key, logos, feedback address, social links.
- `assets/js/data-vaccines.js`: the eight leaflets and every medical source.
- `assets/js/data-myths.js`: rumours with their corrections, true statements for the games, counter scenes.
- `assets/js/data-campaign.js`: seasons, the reels plan, workshop, badges.
- `assets/js/data-omar.js`: the characters' phrases, the words they listen for and the glossary.
- `assets/js/site.js`, `site-more.js`, `app-plus.js`, `app-omar.js`, `app-year.js`, `app-team.js`, `app-cert.js`, `pwa.js`: the pages.
- `assets/omar/`, `assets/sarah/`: recordings and optional pictures.
- `kb/`: the knowledge files for the live conversation.
- `tools/`: the page builder, the lines list, the voice recorder, the knowledge file writer, and the two Google Sheet scripts.
- `deploy/`: settings for IIS, nginx and Apache.
- `lab/`: the Reels Lab workshop module.
- `.github/workflows/`: two buttons on GitHub, Record the voices and Rebuild the pages.

## Content rule

Every fact on the site comes from `data-vaccines.js`, `data-myths.js` or the glossary in `data-omar.js` and carries its source. The first references are the Jordanian Ministry of Health and WHO, then the CDC, UNICEF and peer-reviewed studies. Every piece is reviewed by faculty before it is published. The site gives information and not individual medical advice.

## Rights

© 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan. All rights reserved. The content, design and software may not be copied or reused without written permission.
