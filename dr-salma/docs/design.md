# Design

This document records how Dr Salma looks and behaves, and why, so that later changes stay in character. It covers the character, the policy of appearing in 3D and then as a drawn figure, the colours and type, the screens, and accessibility.

## The idea

**The consultation window.** Dr Salma stands in a softly lit clinic window at the top of the phone. Her words appear as captions under her. Every answer carries small source labels that open stamped source cards with a country label. The look is taken from the vaccination card and the clinic, with record-card tabs and ink stamps, and belongs to the campaign "A Dose of Awareness": same colours, same type, her own warmer accent.

Three promises shape every screen:

1. One thumb is enough. The main actions sit within reach at the bottom; nothing important hides behind a menu.
2. The source is one tap away from every claim.
3. Danger signs are always in view.

## The character

Dr Salma is a woman doctor in her thirties, Middle Eastern, warm and credible. She is stylised, in the spirit of modern animated films. She is not photoreal, so that nobody mistakes her for a real person.

| Feature | Design |
|---|---|
| Face | Soft oval, defined jaw and chin, warm olive-wheat skin, a gentle resting smile |
| Eyes | Large, almond, dark brown, with catchlights and a defined upper lash line; soft arched brows |
| Hair | Long, dark brown with warm highlights, side-parted, in soft waves over the shoulders, one side tucked behind the ear. No head covering. Small pearl earrings |
| Dress | White doctor's coat with lapels over a teal top, a stethoscope, a badge that reads "د. سلمى" with a small "AI" tag, like Dr Omar's |
| Framing | From the waist up, so that her hands can speak |

Her colours live in one file, `public/assets/js/avatar/look.js`, shared by both of her forms, so that they are always the same person. The settings file can adjust single colours (`salma.look`).

She carries no "AI" or "not a doctor" label beside her on the screen. The badge on her coat shows her name with the small "AI" tag, as Dr Omar's does, and the description a screen reader gives of her figure is "Dr Salma, a health educator who works with artificial intelligence". She introduces herself instead: her greeting says, in this order, her name, that she works with artificial intelligence, and that she gives educational advice that is evidence-based and reviewed by specialists ("being reviewed" while the review is under way). The About page and the notice before a live conversation say the same, and add that she does not diagnose. The line under her name is "Health educator · women's and children's health, and caring for children".

### How she behaves

| State | What she does |
|---|---|
| Idle | Breathes, blinks, shifts her weight, small eye movements, hair sways; now and then adjusts her stethoscope or glances at her badge |
| Listening | Leans in, tilts her head, attentive brows, an occasional nod |
| Thinking | Eyes drift up and aside |
| Speaking | Lips follow the words (ten mouth shapes blended smoothly), the jaw moves, brows and head mark the rhythm, hands gesture at the start of a phrase |
| Concerned | Serious face, no smile, the "stop" hand. Used for danger signs |

Gestures carry meaning: a wave for a greeting, an open palm to explain, counting on fingers for lists and numbers, pointing to the answer card, a hand on the heart for reassurance, a head shake for a rumour, a nod for a fact, the stop hand for an emergency, a small celebration for a finished game.

She reacts to the person: her eyes and head follow the finger or the pointer, and a tap on her brings a smile and a wave, then a nod, never the same reaction twice in a row.

Her mouth is driven in three ways, by what is available: from the sound itself when a recording plays; from the loudness alone; or from the letters of the text when there is no sound, so that she mouths her captions at a natural speaking pace in Arabic and in English.

Her manner in words matches her manner on screen. She acknowledges the worry first, with a short caring line from a fixed, reviewed list; answers plainly; and ends with one step the person can take. The caring line is never mixed into the medical text.

## 3D first, then 2D

Dr Salma makes her first entrance in 3D: she eases in, turns to the viewer, smiles and waves. When her greeting ends, or at the first question, she settles into her drawn 2D form, docked smaller so that the conversation has room.

Why:

- **Presence.** The 3D entrance makes the first seconds feel like meeting someone.
- **Battery, data and heat.** Continuous 3D drawing warms a mid-range phone and drains it. The drawn figure costs almost nothing and has the same reactions: blinking, gaze, lip movement, gestures.
- **Speed.** The drawn figure is on screen at once. The 3D part is large and is fetched afterwards, only on a device that can carry it.
- **Reach.** A phone without working 3D graphics, a data-saver setting or a "reduce motion" setting starts in the drawn form and loses nothing.

The rules:

| Moment | Form |
|---|---|
| First appearance, on a capable device | 3D entrance |
| After the greeting, or at the first question | Drawn form, through a soft cross-fade with matched framing, so that it reads as the same person |
| The person taps the small "3D / 2D" switch on the stage | Their choice, remembered |
| A big moment: a finished rumour game, a completed checklist, her closing wave | 3D returns briefly (`salma.avatar.moments`) |
| 20 seconds in 3D without a touch, or the tab is hidden | Back to the drawn form; the 3D drawing is paused and its memory released (`salma.avatar.backTo2dMs`) |
| The device draws 3D slowly | Quality is lowered in steps; if it stays slow, the device stays in the drawn form from then on |

The settings file can keep her in one form: `first: "2d", then: "2d"` never downloads the 3D part; `first: "3d", then: "3d"` keeps 3D.

How the two forms are made: in 3D the head, hair, coat, arms and hands are true 3D with soft stylised shading, while the eyes, lashes, brows, lips and blush are painted live on the face, the technique of stylised film and game characters. The 2D form is a drawn vector figure built the way the campaign's Dr Omar is built, with her own design and richer movement. Both are generated by the app's own code: there is no downloaded model and no photograph of a person.

## Colours

| Name | Value | Use |
|---|---|---|
| Ink | `#16264F` | Text, frames |
| Campaign blue | `#0B67B2` | Links, primary actions, her badge |
| Sky | `#6CC3F2` | Graphics on dark |
| Mist | `#EAF4FC` | Tinted bands |
| Green | `#0A7F63` | Fact |
| Red | `#C22D38` | Rumour, danger, emergency. Used for nothing else |
| Yellow | `#FFC533` | Highlight, focus ring, the preview ribbon |
| Teal | `#0E7C86` | Dr Salma's own accent: her top, her controls |
| Deep teal | `#0A5F67` | Teal for text on sand, pressed states |
| Sand | `#F6EFE6`, `#EADCCB` | The wall of her window |
| Paper | `#FFFDF9` | Page and cards |
| Muted | `#51607F` | Secondary text |
| Amber | `#7A4E00` on `#FFF4D6` | The "Awaiting specialist review" stamp |

Each library shelf and each vaccine module has its own tab colour, all dark enough for white text. Colour never carries meaning alone: a fact also has a tick and the word, a rumour a warning mark and the word.

## Type

- **Alexandria** for all text, Arabic and Latin, as a variable font. It was chosen for the campaign because its Arabic and Latin letters share one rhythm and stay clear at small sizes.
- **Aref Ruqaa** (bold) for a few Arabic display touches: her name, stamps.
- Fonts are kept inside the app. Nothing is loaded from another site.
- Sizes run from 0.78 to 1.6 of the reader's own base size, so the browser's text-size setting is respected. Captions are large.
- Captions and answers use Western digits in both languages, as the campaign does. Reviewed texts keep the digits of their source.

## Screens

The bottom bar holds the main places; a "more" menu in the header holds Sources, About, language, sound and "Clear conversation".

| Screen | What it is for |
|---|---|
| Talk | The consultation window, captions, question buttons, the text field, the red "Danger signs" button, "who is this about?" |
| Library | Search across everything; shelves as record-card tabs; a tip of the day |
| A topic | "In simple words", then sections that open, each point with its sources; "when to see a doctor" always open and styled as a caution; "Ask Dr Salma about this" |
| Journey | The childhood visits in Jordan and a woman's life stages, as a timeline; tapping a stop explains it |
| Rumours | "Rumour or fact?", with ink-stamp feedback and her nod or head shake |
| My visit | Questions and next steps gathered from the conversation, and a checklist of what to bring; copy, and share or print where the device allows |
| Sources | The full register, searchable, grouped by authority, with country, kind, link and the date checked |
| About | What she is, how answers are made and reviewed, privacy, emergencies, the people and the rights |

States are designed, not left to chance: a first screen that is usable before the knowledge has arrived; kind empty states; plain messages when offline; nothing that jumps as content loads. Movement uses only position and opacity, and is quiet.

## Arabic first

Arabic is the first language and the default. The whole layout mirrors for right-to-left, and English is a full second language, not a translation layer. Arabic texts are written directly in clear Modern Standard Arabic with everyday warmth, short sentences, the Ministry of Health's terms (مطعوم، مطاعيم), and Arabic punctuation. Where the person's gender is not known, Dr Salma uses neutral forms; she addresses a woman as a woman only when the person has said the question is about her own pregnancy.

Nothing about a person is inferred from their language: not nationality, faith, schooling or entitlement.

## Accessibility

| Need | How it is met |
|---|---|
| Contrast | Text meets WCAG AA (4.5 to 1 or better). The browser check measures every visible text against what is behind it and fails below that |
| Keyboard | Everything works without a pointer; focus is always visible (a yellow ring on ink) |
| Screen readers | Controls have names in the page's language; her captions are announced; the announcements go quiet during a live call so that two voices never overlap |
| Hearing | Captions are always shown. Sound is never the only channel |
| Speech | Everything works by typing and tapping alone. The microphone is optional |
| Motion | "Reduce motion" is respected: she keeps only blinking, lip movement and slow breathing, starts in the drawn form, and transitions become instant |
| Small screens | No sideways scroll from 320 pixels wide; tested at 320, 360, 390 and 412 |
| Touch | Targets are at least 44 pixels; the main actions are in the thumb's reach |
| Text size | Sizes follow the reader's setting |
| Slow phones and networks | The first screen does not wait for the knowledge or the 3D part; the app works offline after the first opening |
| Shared phones | "Clear conversation" is always available |
| Restricted pages | Shown inside another page, the app hides what cannot work there (microphone, installing, sharing) and never shows a dead button |

## Where things are

| Part | Place |
|---|---|
| Colours, spacing, shared components | `public/assets/css/app.css` (top of the file) |
| Screen styles | `public/assets/css/views.css` |
| The character | `public/assets/js/avatar/` (`three/` the 3D form, `flat/` the drawn form, `look.js` the palette, `lipsync.js` the mouth) |
| A bench for looking at her alone | `public/avatar-lab.html` |
| Her words that are not medical facts | `public/assets/js/core/persona.js` |
| Icons and the share picture | `public/assets/img/` |
| The phone icons and splash screens | `android/` and `ios/` |
