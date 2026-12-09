# The Android app

The Android app, Mamadose «مامادوز» (Dr Salma's own app), is the same app as the web app, wrapped so that it installs from a file or from Google Play. Its project is in the folder `dr-salma/android/`. Its identifier is `jo.edu.ju.mamadose`.

There are two routes:

- **The test app (APK)**: a file that installs directly on an Android phone. Free, ready in ten minutes, made by a button on the repository's website. Good for the team, reviewers and a pilot.
- **Google Play**: the public store. It needs a developer account that belongs to the institution.

Store rules and fees in this guide were checked on 9 December 2026. They change: confirm them in the Play Console before paying or submitting.

## Route 1: the test app

### Build it

1. Open the repository on github.com and press the tab **Actions**.
2. In the left list press **Build Mamadose (Dr Salma) Android test app**.
3. Press **Run workflow** (right side), then the green **Run workflow** button.
4. Wait about ten minutes. Reload the page until the run shows a green tick, then open the run.

**You should see** a summary that begins "The Android test app is ready", and lower down a section **Artifacts** with one item: `mamadose-debug-apk`.

The same build also runs by itself whenever the app's pages change on the main branch, so the newest run always holds the newest app.

### Put it on a phone

1. On the Android phone, open the same run page in Chrome, signed in to github.com. (Downloading an artifact needs a signed-in account.)
2. Press `mamadose-debug-apk`. A zip file downloads.
3. Open the phone's **Files** app, open **Downloads**, press the zip file and choose **Extract**.
4. Press the file `app-debug.apk`.
5. The phone asks whether to allow installing from this source. Press **Settings**, switch on **Allow from this source**, go back, and press **Install**.

**You should see** the app "Mamadose" (on a phone set to Arabic, «مامادوز») among the phone's apps, with her blue icon. It opens to her greeting, and it works without a connection.

To pass the test app to a colleague, send the file `app-debug.apk` itself (by e-mail or a shared drive). They repeat steps 4 and 5.

A test app is signed with a test key. It cannot be uploaded to Google Play, and a later store version installs as a separate, fresh app.

## Route 2: Google Play

### What is needed first

| Item | Detail (checked 9 December 2026) |
|---|---|
| A developer account in the institution's name | Google Play expects apps with health content to come from an **organisation** account, not a personal one. The account should be registered by the University or the Center, with an institutional e-mail address. |
| A D-U-N-S number for the institution | Asked for when an organisation account is created. It is issued free of charge by Dun & Bradstreet and can take up to 30 days. The University may already have one: ask the finance or procurement office. |
| The registration fee | A one-off 25 US dollars. |
| A privacy policy at a public address | The text in [safety-and-privacy.md](safety-and-privacy.md), published as a page on the campaign site. |
| A computer with Android Studio | Needed once per release, to sign the store file. The test-app workflow cannot sign for the store. |

### Steps

1. The institution creates the developer account at `play.google.com/console` and completes identity verification.
2. On a computer: install Node 24 and Android Studio. Download the repository (green **Code** button, **Download ZIP**) and open a terminal in the folder `dr-salma`.
3. Run `npm ci`, then `npm run build`, then `npx cap sync android`, then `npx cap open android`. Android Studio opens the project.
4. In Android Studio: menu **Build**, **Generate Signed App Bundle or APK…**, choose **Android App Bundle**, press **Next**.
5. Press **Create new…** to make the signing key. Choose a file location outside the project, two passwords and the institution's name. Keep the key file and the passwords in the institution's safe storage: every later update needs the same key.
6. Choose **release**, press **Create**. The file `app-release.aab` appears under `android/app/release/`.
7. In the Play Console press **Create app**. Name: `مامادوز: د. سلمى` (in English `Mamadose: Dr Salma`, see [guide-stores.md](guide-stores.md)). Default language: Arabic. Type: App. Free.
8. Complete the pages under **Policy and programs**, **App content**: privacy policy, ads (none), app access (no sign-in), content rating, target audience (adults; the app is written for parents and caregivers, not for children to use), data safety, and the **Health apps** declaration. The answers are prepared in [guide-stores.md](guide-stores.md).
9. Complete **Store presence**, **Main store listing** with the texts and pictures from [guide-stores.md](guide-stores.md).
10. Open **Testing**, **Internal testing**, **Create new release**, upload `app-release.aab`, add the testers' e-mail addresses, and press **Start rollout**.
11. When the testers are satisfied: **Production**, **Create new release**, choose the tested release, **Send for review**.

**You should see** the release status change to "In review", and later "Available on Google Play". Review usually takes a few days; health apps can take longer.

### Updating the store app later

The web app updates itself for everyone when the repository changes. The store app carries its own copy of the pages, so a store update is needed for store users to receive large changes:

1. In `dr-salma/android/app/build.gradle` raise `versionCode` by one and set `versionName` (for example `1.0.1`).
2. Repeat steps 3 to 6 with the same signing key, then upload the new file as a new release.

Google Play requires new apps and updates to target a recent Android version. On 9 December 2026 the requirement was Android 16 (API level 36) or higher; this project targets API level 37.

## The microphone

The app's manifest asks for the microphone (`RECORD_AUDIO`), which is used only if the live spoken conversation is switched on in the settings file. As shipped it is off and the phone never shows the microphone question. If the live conversation will stay off, the store review is simpler when the two microphone lines are removed from `android/app/src/main/AndroidManifest.xml` before the store build.

## Troubleshooting

| What happens | What to do |
|---|---|
| "Run workflow" is not shown | The account needs write access to the repository. Ask the repository's owner. |
| The run ends with a red cross | Open the run, press the job `apk`, and read the step with the red cross. Run it once more: a failed download repairs itself. If "Copy the pages into the Android project" fails, the pages have an error: check that "Check Dr Salma" is green first. |
| The artifact link is grey | The run is older than 30 days. Run the workflow again. |
| "App not installed" on the phone | An older test copy signed on another computer is installed. Remove the old app, then install again. |
| The phone blocks the install | Step 5 of "Put it on a phone": allow the Files app or Chrome to install apps, for this one time. |
| Play Console rejects the upload: "debug" | The test APK was uploaded. Upload the signed `app-release.aab` from step 6. |
| Play Console asks for 12 testers for 14 days | That rule applies to personal accounts. Use the institution's organisation account. |
