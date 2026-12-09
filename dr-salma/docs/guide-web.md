# Publishing the web app

This guide takes the app from the pull request to a public address, then explains the settings file, the preview ribbon and the review flags. Everything is done on the repository's website, from a phone or a laptop. No program needs installing.

What it costs: nothing. The repository's website publishes the pages for free, and the app answers from the knowledge kept on the visitor's phone.

## 1. Make the app live

1. Open the repository on github.com and sign in.
2. Press the tab **Pull requests**.
3. Open the pull request whose title begins with "Dr Salma".
4. Scroll to the box near the bottom. Wait until the line "Check Dr Salma" shows a green tick.
5. Press **Merge pull request**, then **Confirm merge**.

**You should see** a purple label "Merged" at the top of the page.

6. Wait two minutes. Then open this address on a phone:
   `https://samarjmelhem-maker.github.io/dose-of-awareness/dr-salma/`

**You should see** Dr Salma in her consultation window, her greeting in Arabic, a row of question buttons and a yellow ribbon that says the app is a pre-launch preview.

The address forwards by itself to `…/dr-salma/public/`, where the app lives. Both addresses work. Share the short one.

## 2. Check that publishing is switched on (only if step 6 shows "404")

1. On the repository page press **Settings** (the cog on the right of the tab row).
2. In the left menu press **Pages**.
3. Under "Build and deployment", **Source** must read "Deploy from a branch".
4. Under **Branch**, choose `main` and `/ (root)`, then press **Save**.

**You should see**, after two minutes, a box at the top of the same page: "Your site is live at …" with a button **Visit site**.

## 3. Put the app on a phone's home screen

On Android (Chrome): open the address, press the three dots, then **Add to Home screen**, then **Install**.

On iPhone (Safari): open the address, press the share square, then **Add to Home Screen**, then **Add**.

**You should see** Dr Salma's blue icon among the phone's apps, named «مامادوز» (Mamadose), the name of her own app. The name is the setting `appName` in the settings file. Opened from there, the app fills the screen and also opens without a connection.

## 4. The settings file

Every setting is in one file: `dr-salma/public/assets/js/config.js`. Each setting has an explanation above it in plain words.

To change a setting:

1. On the repository page, open the folders `dr-salma`, `public`, `assets`, `js`, then the file `config.js`.
2. Press the pencil icon (**Edit this file**) at the top right of the file.
3. Change only the text between the quotation marks, or the word `true` or `false`. Keep the commas and the quotation marks.
4. Press **Commit changes…**, then **Commit changes** in the box that opens.

**You should see** the file again with the change in it. The check "Check Dr Salma" runs by itself; the public app follows two minutes after it.

The settings that matter most:

| Setting | What it does | As shipped |
|---|---|---|
| `preview` and `launch` | The yellow preview ribbon. `"auto"` shows it until the launch date, then removes it. | `"auto"`, `"2026-12-27"` |
| `siteUrl` | The public address of the app, without a slash at the end. Used by the button "Open Dr Salma on her own page" and by sharing. | empty |
| `review.vaccines`, `review.health` | What Dr Salma says about the specialists' review, and the stamp "Awaiting specialist review". | `"pending"` |
| `country` | `"JO"` shows the emergency number 911 to everyone. Empty lets each person say where they receive care. | empty |
| `ai.mode` | Written AI answers through the optional server. Costs money when on. | `"off"` |
| `live.on` | The live spoken conversation. Costs money when on. | `false` |
| `salma.deviceVoice` | The phone's own built-in voice. It sounds artificial. | `false` |
| `salma.avatar` | How she appears: 3D first, then the drawn form. | `first: "3d", then: "2d"` |
| `whatsapp` | The campaign's WhatsApp number for the summary page, digits only. | empty |

After the merge, fill in `siteUrl` once with the address from step 6 (without `/public/` and without a slash at the end).

## 5. The preview ribbon

While `preview` is `"auto"` and today is before `launch`, a yellow ribbon tells visitors that the app is a pre-launch preview, and search engines are asked not to list the app.

- To launch on another day: change the date in `launch` (form `YYYY-MM-DD`).
- To remove the ribbon now: set `preview` to `false`.
- To keep it on regardless of the date: set `preview` to `true`.

The ribbon follows the date by itself. The line for search engines is rewritten when the pages are prepared, which the repository does whenever the knowledge is rebuilt (see [updating-the-knowledge.md](updating-the-knowledge.md)).

**You should see** on launch day: no ribbon.

## 6. The review flags

Dr Salma never claims a review that has not happened. Two words in `config.js` decide what she says:

```
review: { vaccines: "pending", health: "pending" }
```

- `"pending"`: her greeting says her information is "under review by specialists", and each health topic and each answer drawn from one carries the stamp "قيد مراجعة المختصين · Awaiting specialist review".
- `"reviewed"`: her greeting says "reviewed by specialists" and the stamps go.

Change a word to `"reviewed"` only after the release form in [clinical-review.md](clinical-review.md) has been signed for that part: `vaccines` for the 60 vaccine answers and the schedule, `health` for the health library.

**You should see**, after changing `health` to `"reviewed"`: no stamp on the topic pages.

## 7. Useful links for reviewers

Add these to the end of the address:

| Ending | Effect |
|---|---|
| `?lang=en` | Opens in English |
| `?embed=1` | Opens without the ribbon and without installing anything on the phone, for showing inside another page or app |
| `?date=2026-12-27` | Shows the app as it will look on that day (to see launch day before it comes) |
| `?review=CODE` | Lets a reviewer use the live conversation when `live.on` is `"review"`. The code is `live.reviewCode` in the settings file |

## Troubleshooting

| What happens | What to do |
|---|---|
| The address shows "404" | Follow part 2. Then wait two minutes and reload. |
| The old version still shows | Close the app fully and open it again. On a browser, reload twice. |
| A red cross beside "Check Dr Salma" | Press **Details** beside it. The step with the red cross names the file and the line. If the last edit was to `config.js`, a comma or a quotation mark is usually missing: edit the file again and restore it. |
| The page is blank after editing `config.js` | Same cause. Open the file, press **History**, open the previous version to compare, and restore the missing mark. |
| The microphone button says "Open Dr Salma on her own page" | The app is being shown inside another page, where the microphone is not allowed. The button opens the address in `siteUrl`: fill it in. |
| The ribbon is still there after launch day | Check `launch` and `preview` in `config.js`. Then close and reopen the app. |
