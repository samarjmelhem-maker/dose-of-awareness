# Safety and privacy

This document says, in plain words, what Dr Salma does and does not do, what is kept and where, how emergencies are handled, and where the service ends. Its second part can be published as the app's privacy page.

## What Dr Salma is

Dr Salma is the virtual health educator of the campaign "A Dose of Awareness" (جرعة وعي), Infectious Disease and Vaccine Center, The University of Jordan. She is an animated character who works with artificial intelligence and gives educational advice that is evidence-based and reviewed by specialists (while their review is under way, she says it is being reviewed). She says so herself in her greeting, and again on the About page. She does not diagnose, and she does not replace the doctor, midwife or pharmacist for a person's own case.

She explains: vaccines for women and children, the childhood schedule in Jordan, pregnancy care, medicines in pregnancy and breastfeeding, women's health, common infections, and common rumours about these.

She does not: diagnose, read test results, choose or dose a medicine, decide whether one person should or should not have a vaccine, or replace a visit to a doctor, a pharmacist or a health centre.

## How an answer is made

1. **The safety check comes first.** Every message, typed or spoken or tapped, is read on the phone for danger signs before anything else happens.
2. **A reviewed answer is used word for word.** The 60 vaccine answers come from the campaign's three evidence documents; the health topics come from one file each. The app chooses which reviewed text to show and in what order. It does not rewrite medical sentences.
3. **Every answer shows its sources.** Each source opens the original page of the Ministry of Health, the World Health Organization or the published study. The date the evidence was last checked is shown beside the sources.
4. **When no reviewed answer fits**, Dr Salma says «بحسب أفضل ما لديّ من معلومات موثّقة، …» / "To the best of my verified information, …", offers the closest reviewed answers, names what needs confirming, and points to who can confirm it: the health centre, the antenatal clinic, the pharmacist. She does not guess.
5. **What awaits review is labelled.** Until the specialists have signed, her greeting says her information is under review, and health topics carry the stamp "قيد مراجعة المختصين · Awaiting specialist review".

## The emergency logic

The safety check runs on the phone, with no connection and no AI. Its wording for emergencies is fixed, reviewed text and is never rewritten by any other part.

**Emergency: call for help now.** Shown at once, in red, with the emergency number as text and as a button:

- trouble breathing, or swelling of the tongue, throat or face
- blue lips; collapse; a person who does not respond or is hard to wake
- a fit (seizure) happening now
- chest pain now
- after rotavirus drops: severe belly pain, drawing up the legs, blood in the stool, repeated vomiting
- in pregnancy or the year after birth: a fit, fainting, heavy bleeding, trouble breathing, chest pain
- thoughts of self-harm or of harming the baby (answered with a caring line and the same urgency)

**Urgent: contact a clinician today.** Shown in the same banner with who to contact:

- a baby under 3 months with a temperature of 38°C or more
- a newborn whose mother is hepatitis B positive, or whose result is not known
- exposure to measles in pregnancy
- the maternal warning signs: severe or lasting headache, changes in vision, fever, sudden swelling of hands or face, severe belly pain, leaking fluid, the baby moving less, severe vomiting, a red swollen painful leg

How the check reads a sentence:

- A sign counts when it is happening now, or may be. "My tongue is swelling", «مش قادر أتنفس» raise the alarm.
- A sign that is denied ("I had no trouble breathing"), long past ("last year I fainted") or imagined ("what if a child has a fit?") does not. The question is then answered as an ordinary question.
- When it cannot be told whether a danger sign is present, help comes first.
- The number 911 is shown only when the person has said they are in Jordan, or the settings file says so. Otherwise the banner says "your local emergency number".
- On an emergency or urgent turn nothing else is consulted: no AI, no server. The banner cannot be delayed by a slow connection.
- The red "Danger signs" button is in view on the conversation screen at all times.

The check is run through more than 13,000 automatic checks, in Arabic (including everyday Jordanian phrasing) and English, each time the app changes; a change that weakens it cannot be published.

## Privacy

### In short

- No account, no sign-in, no name, no phone number, no e-mail address.
- No advertising, no trackers, no cookies, and nothing loaded from other sites.
- As shipped, nothing a person types or says leaves the phone.

### What is kept on the phone

The app keeps a few things in the browser's own storage on the device, so that it opens the way it was left:

| Kept | Why |
|---|---|
| The language, and how Dr Salma appears (3D or drawn) | To open the same way next time |
| Where care is received (Jordan, another country, not said) and who the questions are about, only if the person chose | To show the right emergency number and fitting questions |
| The notes and ticks of "My visit" | So that the list is there at the health centre |
| The score of the rumour game | To carry on the game |
| Sound on or off | To respect the choice |

The conversation itself is kept only while the page is open. It is not written to storage.

**Clear conversation** (on the conversation screen and in the "more" menu) wipes the conversation, the visit notes, the game score, the place of care and the "about whom" choice from the phone. This matters on a shared phone. Only the language and Dr Salma's form remain.

The app never asks for a date of birth: the journey works from an age the person taps, which is not stored.

### What leaves the phone

**As shipped: nothing.** The app downloads its own pages and data from the site that hosts it, as any web page does, and sends nothing back. The host of the pages (the repository's website) sees ordinary web requests, like any web host.

Each of the following is optional, off as shipped, and changes this answer when it is switched on. The privacy page must be updated the same day.

| Optional part | What then leaves the phone | What is kept, and where |
|---|---|---|
| The campaign server (figures and sign-off) | A count of which screen was opened, in which language | Daily totals only. No network address is stored; rate limits use a scrambled fingerprint of the address that is thrown away every day and at every restart. |
| Feedback ("Was this helpful?") | Only what the person chooses to send: yes or no, an optional note, and the question it was about | In the server's logbook, without any identity. Phone numbers, e-mail addresses and long numbers are removed before anything is stored. |
| Written AI answers through the server | The question, when no reviewed answer fits | Sent to the contracted AI service to write a reply from the reviewed passages. The server keeps the reply for reuse, keyed by a fingerprint of the question, not by person. The wording of unsettled questions is stored only if the setting `LOG_UNANSWERED` is on. |
| The live spoken conversation | The voice, during the conversation, and the written text of the conversation | Asked for each time with a consent sheet: nothing is sent before the person agrees. The voice is not recorded. The written text is kept by the service for 30 days to check the quality of answers, then deleted. |
| The browser's own dictation (where a browser offers it) | The audio of a dictated question goes to the browser maker's speech service | The app says so once, plainly, the first time. The app itself keeps nothing. |

Recorded clips of Dr Salma's voice are ordinary sound files inside the app. Playing them sends nothing anywhere.

### The supervisor's logbook

With the optional server, the supervisor sees totals by day and language, how questions were settled, the feedback people chose to send, and the review sign-off. The logbook is protected by a password that only the supervisor holds. It contains no names, no network addresses and no device identifiers. It can be exported and backed up; entries can be deleted.

### Children

The app is written for adults: mothers, fathers and other caregivers. It is not directed at children and collects nothing from anyone.

### Questions and requests

Questions about this page go to the Infectious Disease and Vaccine Center, The University of Jordan, through the contact shown on the campaign site. Because the app keeps no account and no identity, there is no personal record to look up, correct or delete on request; what is on a phone is removed with **Clear conversation** or by removing the app.

## Limits of the service

- **Education only.** The app informs; decisions belong to the person and their clinician.
- **Not an emergency service.** It shows when to call for help; it cannot call, and it cannot see the person.
- **Dated knowledge.** The evidence was checked on the date shown beside the sources (8 December 2026 for this edition). National schedules and recommendations change; the health centre has the version in force.
- **Jordan first.** Schedules and services are described for Jordan and labelled as such. Elsewhere, the person's own health service decides.
- **Review in progress.** The vaccine knowledge is a draft for expert review and the health library awaits specialist review until the release form is signed ([clinical-review.md](clinical-review.md)). The app says so on screen.
- **Language.** Arabic and English. The Arabic childhood schedule is a first translation and is labelled as one until it is approved.
- **Speech recognition can mishear.** A dictated question is shown in writing so that the person can correct it, and the safety check errs on the side of help.
- **No personal memory.** Dr Salma does not know the person's history, medicines or allergies, and does not ask for them.

## For the institution

- A change to the knowledge passes the automatic checks and the clinical review before publication ([updating-the-knowledge.md](updating-the-knowledge.md)).
- The app can be withdrawn at once by switching off publishing, or frozen behind the preview ribbon by setting `preview: true`.
- Store declarations must match the settings in force ([guide-stores.md](guide-stores.md), part 5).
