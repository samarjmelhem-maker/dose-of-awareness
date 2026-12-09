# The iPhone and iPad app

The iPhone app, Mamadose «مامادوز» (Dr Salma's own app), is the same app as the web app, wrapped so that it installs through TestFlight and the App Store. Its project is in the folder `dr-salma/ios/`. Its identifier is `jo.edu.ju.mamadose`.

Store rules and fees in this guide were checked on 9 December 2026. They change: confirm them on Apple's developer site before paying or submitting.

## What works today without a Mac

- **The web app on an iPhone.** Open the address in Safari, press the share square, then **Add to Home Screen**. The app then opens full screen and without a connection. For a campaign this is often enough, and it costs nothing.
- **A proof that the iPhone project builds.** The repository can build the app for the iPhone simulator on one of its own Mac computers:
  1. Open the repository on github.com and press **Actions**.
  2. Press **Build Mamadose (Dr Salma) iPhone test app**, then **Run workflow**, then the green **Run workflow** button.
  3. Wait about fifteen minutes.

  **You should see** a green tick and a summary that begins "The iPhone project builds". The file under **Artifacts** runs only in the simulator on a Mac. It does not install on a real iPhone, because Apple requires every app on a real iPhone to be signed by a registered developer.

## What needs a Mac and the institution's Apple account

Installing on real iPhones, TestFlight and the App Store all need:

| Item | Detail (checked 9 December 2026) |
|---|---|
| An Apple Developer Program membership in the institution's name | 99 US dollars a year. Accredited educational institutions, nonprofits and government bodies can ask for the fee to be waived when enrolling; the waiver is not offered in every country, and it requires that the organisation sells nothing through its apps. Ask for it on the enrolment form and expect Apple to verify the University's legal status. |
| A D-U-N-S number for the institution | Asked for when an organisation enrols. Free from Dun & Bradstreet. |
| A Mac with a current Xcode | On 9 December 2026 Apple's requirements page stated that uploads must be built with Xcode 26 or later. |
| A privacy policy at a public address | The text in [safety-and-privacy.md](safety-and-privacy.md), published as a page on the campaign site. |

Apple reviews apps with medical information more strictly, and asks who stands behind them. An app submitted by the University, with its name as the seller, answers that question. A personal account does not.

## Steps to TestFlight

TestFlight is Apple's way to give a test version to invited people (up to 100 team members at once, and up to 10,000 outside testers after a short review).

1. The institution enrols at `developer.apple.com/programs/enroll` and adds the person who will build the app as a team member with the role **App Manager**.
2. On the Mac: install Xcode from the App Store and Node 24. Download the repository (green **Code** button, **Download ZIP**) and open the Terminal in the folder `dr-salma`.
3. Run `npm ci`, then `npm run build`, then `npx cap sync ios`, then `npx cap open ios`. Xcode opens the project.
4. In Xcode press the blue **App** icon at the top of the left list, then the tab **Signing & Capabilities**. Tick **Automatically manage signing** and choose the institution under **Team**.

**You should see** no red text under "Signing".

5. In a browser open `appstoreconnect.apple.com`, press **Apps**, the **+** button, **New App**. Platform: iOS. Name: `مامادوز: د. سلمى` (in English `Mamadose: Dr Salma`, see [guide-stores.md](guide-stores.md)). Primary language: Arabic. Bundle ID: `jo.edu.ju.mamadose`. SKU: `mamadose`.
6. Back in Xcode, choose **Any iOS Device** in the bar at the top, then menu **Product**, **Archive**.
7. When the Organizer window opens press **Distribute App**, choose **App Store Connect**, then **Upload**.
8. In App Store Connect open the app, tab **TestFlight**. After about fifteen minutes the build appears. Answer the export question ("None of the algorithms mentioned above": the app uses only the encryption built into the system).
9. Under **Internal Testing** press **+**, make a group, add the testers' Apple e-mail addresses.

**You should see** each tester receive an e-mail "You're invited to test Mamadose". They install the free TestFlight app, press the link, and the app installs.

## Steps to the App Store

1. In App Store Connect open the app, tab **Distribution**. Fill in the texts and pictures from [guide-stores.md](guide-stores.md).
2. Open **App Privacy** and answer with the prepared answers in [guide-stores.md](guide-stores.md).
3. Set the age rating with the questionnaire (medical and treatment information: yes, infrequent or mild).
4. Under **Build** press **+** and choose the build tested in TestFlight.
5. In **App Review Information** give a contact, and paste the review notes from [guide-stores.md](guide-stores.md).
6. Press **Add for Review**, then **Submit for Review**.

**You should see** the status "Waiting for Review", then "In Review", then "Ready for Distribution". If the reviewer asks a question, it arrives in App Store Connect under **App Review**; answer there.

## The microphone

The live spoken conversation is switched off as shipped, and then the app never touches the microphone. If it is switched on later, add this line in Xcode before building (the **Info** tab of the **App** target, press **+**): key **Privacy - Microphone Usage Description**, value:

`لتتحدّث مع د. سلمى بصوتك. لا يُسجَّل صوتك. · To talk with Dr Salma by voice. Your voice is not recorded.`

Without this line an iPhone closes the app the moment the microphone is asked for.

## Updating the store app later

The web app updates itself when the repository changes. The store app carries its own copy of the pages. For a store update: in Xcode, **App** target, tab **General**, raise **Version** (for example 1.0.1) and **Build** by one, then repeat steps 3, 6 and 7 of "Steps to TestFlight" and submit the new build.

## Troubleshooting

| What happens | What to do |
|---|---|
| Xcode: "No account for team" | Xcode, **Settings**, **Accounts**, **+**, sign in with the Apple account that was added to the institution's team. |
| Xcode: "Failed to register bundle identifier" | The identifier is taken by another team. It must be registered by the institution's team: sign in with that team (step 4). |
| The archive menu is grey | Choose **Any iOS Device** in the top bar, not a simulator. |
| The build does not appear in TestFlight | Wait thirty minutes, and check the e-mail of the account that uploaded: Apple writes when something is missing. |
| The reviewer says the app is "a repackaged website" | Answer with the review notes in [guide-stores.md](guide-stores.md): the app works fully without a connection, with an animated character, a rumour game, a visit planner and a vaccination journey. |
| The workflow on the repository fails at "Build for the simulator" | Open the step's log. If it names an Xcode version, the phone tooling needs a newer Xcode than the repository's Mac offers: build on a Mac as above. |
