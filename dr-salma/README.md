# Dr Salma (د. سلمى)

Dr Salma is the virtual health educator of the campaign "A Dose of Awareness" (جرعة وعي) of the Infectious Disease and Vaccine Center, The University of Jordan. She is an animated doctor character who answers questions about vaccines and about the health of women and children, in Arabic and English, and shows the source behind every answer. She works with artificial intelligence and gives educational advice that is evidence-based and reviewed by specialists, and she says so herself when she greets you. She does not diagnose, and she does not give doses or personal treatment decisions.

The app works entirely on the visitor's phone, from a knowledge base kept in this folder. It has no running cost as shipped: every paid part is optional and switched off.

## The names

The doctor is Dr Salma «د. سلمى». Her own app, this folder used on its own, is called **Mamadose «مامادوز»**. The project gives two more apps from the campaign site at the top of the repository:

| App | Arabic | English | Store name | App id |
|---|---|---|---|---|
| Both doctors, the person picks one | ميغادوز | Megadose | Megadose: Dr Omar and Dr Salma / «ميغادوز: د. عمر ود. سلمى» | `jo.edu.ju.megadose` |
| Dr Omar alone | جرعة وعي | A Dose of Awareness | A Dose of Awareness: Dr Omar / «جرعة وعي: د. عمر» | `jo.edu.ju.doseofawareness` |
| Dr Salma alone (this folder) | مامادوز | Mamadose | Mamadose: Dr Salma / «مامادوز: د. سلمى» | `jo.edu.ju.mamadose` |

The campaign itself keeps its name, «جرعة وعي» / "A Dose of Awareness", on its certificates, its checker, its About page and in every credit line.

Each name is one setting. Her app's name is `appName` in `public/assets/js/config.js`: the page title, the About page, the text she shares and, after `npm run build`, the app's card for phones read it. The names of the other two apps are `names` in `assets/js/config.js` at the top of the repository. The phone projects carry the name and the id in their own files (`capacitor.config.json`, `android/app/build.gradle`, `android/app/src/main/res/values*/strings.xml`, `ios/App/App/Info.plist`, `ios/App/App/ar.lproj/InfoPlist.strings`, `ios/App/App.xcodeproj/project.pbxproj`), so a change of name there is a change in those files too.

In pharmacy "megadose" means a dose far above the recommended amount, so a store reviewer may read the name that way; the owner chose it knowingly.

## The one action that makes it live

Merge the pull request whose title begins with "Dr Salma" into the `main` branch of the repository (page **Pull requests**, button **Merge pull request**). Two minutes later the app opens at:

`https://samarjmelhem-maker.github.io/dose-of-awareness/dr-salma/`

Her own app, Mamadose, opens at the same address followed by `public/?solo=1`.

The steps, with pictures of what to expect, are in [docs/guide-web.md](docs/guide-web.md).

## Map of the folders

| Folder or file | What it holds |
|---|---|
| `public/` | The app itself: the pages, the styles, the programs, the data and the character. This folder is what visitors receive. |
| `public/assets/js/config.js` | The settings file. The only file that needs editing after publishing. |
| `public/assets/voice/` | Dr Salma's recorded lines (empty until the voice is recorded once). |
| `kb/` | The knowledge base: the three Word files (`kb/word/`), the hand-written index and the health topics (`kb/authored/`), and the files built from them. |
| `server/`, `admin/` | The optional server and the supervisor's logbook. Not needed for the app to work. |
| `android/`, `ios/` | The phone projects that wrap the same `public/` folder. |
| `tools/` | The builders and the checks. |
| `docs/` | The guides listed below. |
| `Dockerfile`, `railway.json`, `.env.example` | What a hosting service needs to run the optional server, and the list of its settings. |

## Run it and check it on a computer

Node 22 is needed (the phone tooling needs Node 24).

```
npm ci                 install once
npm run serve          open the app on this computer (the address is printed)
npm run kb             rebuild the knowledge data after editing kb/
npm run build          prepare the pages for publishing (offline file, search-engine line)
npm test               knowledge, danger signs, search, conversation, server
npm run test:health    the health topics
npm run test:views     the screens
npm run test:ui        the whole app in a browser
npm run test:avatar    the character
npm run test:voice     the recording tool
npm run test:perf      speed on a slowed-down phone
npm start              the optional server (port 8080)
```

The browser checks need a browser once: `npm install --no-save playwright`, then `npx playwright install chromium`.

Nothing of this is needed to publish or to update the knowledge: the repository runs the same builders and checks by itself (page **Actions**).

## The settings file

`public/assets/js/config.js` holds every setting in plain words: the launch date and the preview ribbon, the public address, the review status that Dr Salma states in her greeting, the country, and the switches for the paid parts (`ai`, `live`), which are off. Edit it in the website's editor (pencil icon), then press **Commit changes**.

## The guides

| Guide | For |
|---|---|
| [guide-web.md](docs/guide-web.md) | Publishing the web app, the settings, the preview ribbon and the review flags |
| [guide-android.md](docs/guide-android.md) | The Android test app and the route to Google Play |
| [guide-ios.md](docs/guide-ios.md) | The iPhone app: what needs a Mac and the institution's Apple account, TestFlight |
| [guide-stores.md](docs/guide-stores.md) | Store listing texts in both languages, health declarations, data safety answers |
| [guide-server.md](docs/guide-server.md) | The optional server: what it adds and every setting |
| [guide-embed.md](docs/guide-embed.md) | Adding Dr Salma to an existing mobile app |
| [guide-voice.md](docs/guide-voice.md) | Recording Dr Salma's voice once |
| [updating-the-knowledge.md](docs/updating-the-knowledge.md) | Changing an answer, a health topic, a source or the schedule |
| [safety-and-privacy.md](docs/safety-and-privacy.md) | What is stored where, the emergency logic, the limits of the service |
| [clinical-review.md](docs/clinical-review.md) | What a reviewer checks, the release form, the 24 scenarios, sign-off |
| [design.md](docs/design.md) | The character, the 3D then 2D policy, colours, type, accessibility |

## Rights

© 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan. All rights reserved.

The open-source parts used by the app keep their own licences; their notices are in `public/assets/vendor/`.
