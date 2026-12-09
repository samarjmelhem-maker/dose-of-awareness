# Store listings, health declarations and data safety

This guide holds the texts and the answers that Google Play and the App Store ask for, ready to paste. The steps that lead to these forms are in [guide-android.md](guide-android.md) and [guide-ios.md](guide-ios.md).

**Date checked: 9 December 2026.** Store rules, fees and forms change. The limits and rules below were read from the stores' own pages on that date; where a page could not be opened, the guide says so. Before submitting, compare with what the store's form shows on the day.

## 1. Rules that shape the listing

| Rule | Source and state on 9 December 2026 |
|---|---|
| The account must belong to the institution | Google Play expects health apps to be published from an organisation account, which needs the institution's D-U-N-S number (free, up to 30 days). One-off registration fee: 25 US dollars. Apple: 99 US dollars a year for the Apple Developer Program; accredited educational institutions can ask for a fee waiver, which is not offered in every country and requires that nothing is sold through the apps. |
| A medical app must send people to a doctor | App Store Review Guideline 1.4.1: "Apps should remind users to check with a doctor in addition to using the app and before making medical decisions." The same guideline says medical apps "may be reviewed with greater scrutiny". The listing below and the app's About page carry this reminder. |
| A privacy policy, linked in the store and inside the app | App Store Review Guideline 5.1.1(i) and Google Play's user data policy. Publish the text of [safety-and-privacy.md](safety-and-privacy.md) as a page of the campaign site and paste its address in both stores. |
| An app must be more than a web page in a wrapper | App Store Review Guideline 4.2: an app "should include features, content, and UI that elevate it beyond a repackaged website". The review notes in part 6 answer this. |
| Every Play app declares its health features | Play Console, **Policy and programs**, **App content**, section **Health apps**. The declaration is required for every published app. Part 4 gives the answers. |
| Recent Android target | Google Play: new apps and updates must target Android 16 (API level 36) or higher. This project targets API level 37. |
| Recent Xcode | Apple's upcoming-requirements page: uploads must be built with Xcode 26 or later. |

Not verified on the day: the country list of Apple's fee waiver (Apple's page does not print it; the enrolment form shows whether Jordan is offered), and the exact wording of the choices in Google's Health apps form (Google's help pages could not be opened directly and were read through search results; the form itself is the reference).

## 2. Listing texts

The number after each text is its length. Arabic comes first because Arabic is the app's first language; add English as a second language of the listing.

### The three apps and their names

One project gives three apps. The names are settings: `names` in `assets/js/config.js` at the top of the project, and `appName` in `public/assets/js/config.js` for this app. The store name below is the app's name followed by its doctor, which keeps it apart from unrelated listings with a similar word. Every name is within the 30-character limit.

| App | Store name, Arabic | Store name, English | App id |
|---|---|---|---|
| Megadose (the merged app: the person picks Dr Omar or Dr Salma) | ميغادوز: د. عمر ود. سلمى (24) | Megadose: Dr Omar and Dr Salma (30) | `jo.edu.ju.megadose` |
| A Dose of Awareness (Dr Omar alone) | جرعة وعي: د. عمر (16) | A Dose of Awareness: Dr Omar (28) | `jo.edu.ju.doseofawareness` |
| Mamadose (Dr Salma alone, this folder) | مامادوز: د. سلمى (16) | Mamadose: Dr Salma (18) | `jo.edu.ju.mamadose` |

The campaign keeps its own name, «جرعة وعي» / "A Dose of Awareness", on its own pages (certificates, the vaccine checker, about the campaign) and in the credit line of each app.

Short descriptions of the two other apps (Google Play, 80 characters). The rest of this guide is the full listing of Mamadose; the listings of the other two follow the same pattern when they are prepared.

| App | Arabic | English |
|---|---|---|
| Megadose | طبيبان افتراضيان بالذكاء الاصطناعي: د. عمر للمطاعيم ود. سلمى لصحة المرأة والطفل. (80) | Two virtual AI doctors: Dr Omar for vaccines, Dr Salma for women and children. (78) |
| A Dose of Awareness | د. عمر شخصية افتراضية بالذكاء الاصطناعي يجيب عن أسئلة المطاعيم لكل الأعمار. (75) | Dr Omar, a virtual AI character, answers vaccine questions with sources. (72) |

### Name of this app

| Store field | Limit | Arabic | English |
|---|---|---|---|
| Google Play "App name", App Store "Name" | 30 characters | مامادوز: د. سلمى (16) | Mamadose: Dr Salma (18) |
| App Store "Subtitle" | 30 characters | نصائح صحية تعليمية موثّقة (25) | Evidence-based health advice (28) |

### Short texts

| Store field | Limit | Text |
|---|---|---|
| Google Play "Short description", Arabic | 80 characters | مثقِّفة صحية افتراضية تجيب عن أسئلة المطاعيم وصحة المرأة والطفل، ومعها المصدر. (78) |
| Google Play "Short description", English | 80 characters | A virtual educator for vaccines and women's and children's health, with sources. (80) |
| App Store "Promotional Text", Arabic | 170 characters | اسألي د. سلمى عن مطاعيم الأم والطفل، ومتابعة الحمل، والأدوية في الحمل والرضاعة. إجابات قصيرة بالعربية والإنجليزية، ومع كل إجابة مصدرها. (135) |
| App Store "Promotional Text", English | 170 characters | Ask Dr Salma about vaccines for mother and child, pregnancy care, and medicines in pregnancy and breastfeeding. Short answers in Arabic and English, each with its source. (170) |
| App Store "Keywords", Arabic | 100 bytes (an Arabic letter counts as two) | `مطعوم,مطاعيم,حمل,رضاعة,طفل,صحة,حصبة,إنفلونزا` (81 bytes) |
| App Store "Keywords", English | 100 bytes | `vaccine,pregnancy,child,immunisation,flu,measles,HPV,breastfeeding,Jordan,Arabic,mother,baby` (92 bytes) |

### Full description, Arabic

Limit: 4,000 characters in both stores. Length: 1,337.

```
«مامادوز» تطبيق د. سلمى، مثقِّفة صحية افتراضية تعمل بالذكاء الاصطناعي، من حملة «جرعة وعي» في مركز الأمراض المعدية والمطاعيم في الجامعة الأردنية. تقدّم نصائح تعليمية مسندة بالأدلة العلمية يراجعها مختصون، وتجيب عن أسئلة المطاعيم وصحة المرأة والطفل بالعربية والإنجليزية، وتعرض مصدر كل معلومة.

ماذا تجدين في التطبيق؟
• تحدّثي معها: اكتبي سؤالك أو اختاري سؤالًا جاهزًا، واقرئي الإجابة ومصادرها.
• المكتبة: مطاعيم الشتاء، ومطاعيم الحمل والطفولة، ومتابعة الحمل، والأدوية في الحمل والرضاعة، وصحة المرأة، والأمراض المعدية.
• الرحلة: زيارات مطاعيم الطفولة في الأردن من الولادة إلى المدرسة، ومطاعيم المرأة في مراحل عمرها.
• إشاعة أم حقيقة؟ لعبة قصيرة تصحّح الإشاعات الشائعة بالدليل.
• زيارتي: أسئلتك وخطواتك القادمة وما تحملينه معك إلى المركز الصحي.
• علامات الخطر: زر ظاهر دائمًا يقول متى تطلبين المساعدة فورًا.

ما الذي يميّزه؟
• يعمل دون اتصال بالإنترنت بعد أول فتح.
• لا حساب ولا تسجيل، ولا يطلب اسمًا ولا رقم هاتف.
• ما تكتبينه يبقى على هاتفك، وتمسحينه بضغطة واحدة.
• المعلومات مأخوذة من وزارة الصحة الأردنية ومنظمة الصحة العالمية ومراجع علمية موثّقة، ورابط كل مصدر معروض.

تنبيه مهم: د. سلمى للتثقيف الصحي فقط. لا تشخّص، ولا تحدّد جرعات، ولا تغني عن الطبيب أو الصيدلاني. استشيري طبيبك قبل أي قرار صحي. في الحالات الطارئة اتصلي برقم الطوارئ في بلدك (911 في الأردن).

© 2026 الدكتورة سمر ملحم ومركز الأمراض المعدية والمطاعيم، الجامعة الأردنية.
```

### Full description, English

Limit: 4,000 characters in both stores. Length: 1,778.

```
Mamadose is the app of Dr Salma, a virtual health educator who works with artificial intelligence, from the campaign "A Dose of Awareness" of the Infectious Disease and Vaccine Center at The University of Jordan. She gives educational advice that is evidence-based and that specialists review. She answers questions about vaccines and about the health of women and children, in Arabic and English, and shows the source behind every answer.

What is inside
• Talk: type a question or choose a ready one, then read the answer and its sources.
• Library: winter vaccines, vaccines in pregnancy and childhood, pregnancy care, medicines in pregnancy and breastfeeding, women's health, and infectious diseases.
• Journey: Jordan's childhood vaccination visits from birth to school, and vaccines across a woman's life.
• Rumour or fact? A short game that corrects common rumours with evidence.
• My visit: your questions, your next steps and what to bring to the health centre.
• Danger signs: a button that is always in view and says when to seek help at once.

Why it is different
• Works without a connection after the first opening.
• No account and no sign-up. It never asks for a name or a phone number.
• What you type stays on your phone, and one tap clears it.
• The information comes from the Jordanian Ministry of Health, the World Health Organization and documented scientific references, and every source is linked.

Important: Dr Salma is for health education only. She does not diagnose, does not set doses and does not replace a doctor or a pharmacist. Check with your doctor before any health decision. In an emergency call your local emergency number (911 in Jordan).

© 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan.
```

### Other fields

| Field | Entry |
|---|---|
| Category | Google Play: Medical. App Store: Medical (secondary: Education). |
| Price | Free. No ads. No purchases. |
| Contact e-mail and website | The Center's official e-mail address and the campaign site's address. |
| Support URL (App Store) | A page of the campaign site that gives a contact. |
| Privacy policy URL | The published page with the text of [safety-and-privacy.md](safety-and-privacy.md). |
| Copyright (App Store) | 2026 Dr Samar J. Melhem and the Infectious Disease and Vaccine Center, The University of Jordan |
| "What's new" for the first update | تحديث للمعلومات وتحسينات عامة. · Updated information and general improvements. |

## 3. Pictures

| Picture | Requirement on 9 December 2026 | Where it comes from |
|---|---|---|
| Google Play icon | 512 x 512 PNG | `public/assets/img/icons/icon-512.png` |
| Google Play feature graphic | 1024 x 500, JPEG or 24-bit PNG without transparency | To be made from the share picture `public/assets/img/share.png` |
| Google Play phone screenshots | Up to 8, portrait 9:16, each side between 1,080 and 7,680 pixels | Screenshots of the app on a phone, in Arabic and in English |
| App Store iPhone screenshots | 1 to 10 for a large iPhone display; 1290 x 2796 pixels (portrait) is accepted | Screenshots from a large iPhone or the simulator |
| App Store iPad screenshots | 1 to 10 at 2064 x 2752 or 2048 x 2732 pixels, only if the app is offered for iPad | Screenshots from the iPad simulator |

Good screens to show, in this order: her greeting; an answer with its sources open; the library; the vaccination journey; the rumour game; the danger-signs sheet. Use real screens only, with no added claims.

## 4. Health declarations

### Google Play: the Health apps form

Play Console, **Policy and programs**, **App content**, **Health apps**, **Start**.

| Question | Answer |
|---|---|
| Which health features does the app offer? | Under "Medical": **Medical reference and education**, and **Disease prevention and public health**. Nothing under "Health and fitness". Nothing under "Human subjects research". If the labels differ on the day, choose the closest to "health education". |
| Is the app a medical device? | No. It gives general education and neither diagnoses, monitors nor treats. |
| Does the app use Health Connect or body sensors? | No. |
| Who stands behind the health content? | The Infectious Disease and Vaccine Center, The University of Jordan. Keep the signed release form from [clinical-review.md](clinical-review.md) ready as proof of review. |

The policy also expects a health app to say plainly that it does not replace a professional. The listing texts above and the app's About page say so.

### Google Play: the other App content pages

| Page | Answer |
|---|---|
| Privacy policy | The published address. |
| Ads | No, the app contains no ads. |
| App access | All functionality is available without special access. |
| Content rating | Questionnaire category: Reference, News or Educational. No violence, no sexual content, no user-to-user communication, no sharing of location, no purchases. |
| Target audience | 18 and over. The app speaks to parents and caregivers; children are not its users. |
| News app, Financial features | No. |
| Government app | No, unless the University's legal office says the Center counts as a government body; then follow the form. |

### App Store

| Place | Answer |
|---|---|
| Age rating questionnaire | "Medical or treatment information": yes. Everything else: none. |
| Regulated medical device | No. |
| Review notes | Part 6. |

## 5. Data safety and privacy answers

The answers depend on which optional parts are switched on. Fill the forms for the state the store version actually ships in, and correct them the day a setting changes.

### As shipped: no server address in the app, `ai.mode` "off", `live.on` false

**Google Play, Data safety**

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | No |
| Is all of the user data collected by your app encrypted in transit? | Not asked when the answer above is No |
| Do you provide a way for users to request that their data is deleted? | Not asked. Nothing leaves the phone; the app's own control "Clear conversation" wipes what is kept on the phone. |

**App Store, App Privacy**: choose **Data Not Collected**.

Why this is true: the app has no accounts, sends no question anywhere, uses no analytics and no advertising, and keeps the conversation, the language choice and the visit notes only on the phone.

### If the store app is pointed at the campaign server (`api.base` holds its address)

| Data | Collected? | Linked to the person? | Purpose | Notes for the form |
|---|---|---|---|---|
| App interactions (which screen, which language, daily totals) | Yes | No | Analytics | Stored as daily totals only. No identifier, no address. |
| Feedback the person chooses to send (helpful or not, an optional note, the question it was about) | Yes, optional | No | App functionality | "Other user-generated content". The person decides each time. |
| Health information | Only if written AI answers are switched on at the server (see below) | No | App functionality | |
| Location, contacts, photos, files, identifiers, purchase history | No | | | |

Encrypted in transit: yes. Deletion: there is nothing tied to a person to delete; the supervisor can delete any feedback entry from the logbook. Tracking: none.

### If written AI answers are also switched on at the server

A question that no reviewed answer settles is sent to the server and from there to the AI service the institution has contracted, to write a reply from the reviewed passages. Declare, in addition to the rows above:

| Data | Collected? | Linked? | Purpose |
|---|---|---|---|
| Health information (the text of the question, which may describe a health concern) | Yes | No | App functionality |
| Other in-app messages (the text of the question) | Yes | No | App functionality |

State in the privacy policy that questions are processed by a contracted service to produce the answer, are not used for advertising, and are not stored with any identity. Sending data to a service that works on the institution's behalf is processing by a service provider, which Google's form does not count as sharing. Apple's form still counts it as collection.

### If the live spoken conversation is switched on

Declare audio: "Voice or sound recordings", collected, not linked, purpose app functionality, processed only for the length of the conversation. Add the microphone reason in both stores (see [guide-ios.md](guide-ios.md), "The microphone"). The consent sheet inside the app already tells the person that the voice is not recorded and that the written text is kept for 30 days by the service to check the quality of answers.

## 6. Review notes to paste (App Store "App Review Information", and Play if asked)

```
Mamadose (with the virtual educator Dr Salma) is a health education app of the Infectious Disease and
Vaccine Center, The University of Jordan (campaign "A Dose of Awareness"). It is not a medical device and gives no diagnosis, dose or individual
treatment advice. Every answer is a prepared text with its published source, and the app reminds users to
check with a doctor.

No sign-in is needed. To try it: tap any question button on the first screen, or type "Is the flu vaccine
safe in pregnancy?". Tap a source label under the answer to see the reference. The red "Danger signs"
button shows the emergency guidance.

The app behaves as an app, not as a web page: it works fully offline, and includes an animated character
with lip-sync, a rumour-or-fact game, a vaccination journey and a visit planner that are kept on the
device. It collects no personal data, shows no ads and sells nothing. "AI" in the description refers to the
educator character; in this version every answer comes from the knowledge stored on the device, and no
question is sent to any server.
```

Remove the last sentence if the store version is pointed at the server with AI answers switched on, and say instead what is sent.

## Troubleshooting

| What the store says | What to do |
|---|---|
| "Your app name is too long" | Use the name from part 2 exactly. Marks above Arabic letters count as characters. |
| Google Play: "Health apps declaration incomplete" | Complete part 4. It is asked for every track, including internal testing. |
| Google Play: health apps need an organisation account | The account type is personal. Publish from the institution's organisation account. |
| App Store: rejection under 1.4.1 | Reply with the review notes, attach the signed release form, and point to the reminder to check with a doctor on the About page. |
| App Store: rejection under 4.2 | Reply with the third paragraph of the review notes, and offer a short screen recording of the offline use and the game. |
| App Store: "Privacy policy URL missing or does not match" | Publish the privacy page, paste its address, and make sure the answers in part 5 match the settings the app ships with. |
