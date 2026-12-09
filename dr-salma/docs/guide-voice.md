# Recording Dr Salma's voice, once

Dr Salma can speak her answers in a natural voice at no running cost. Her lines are recorded one time through a speech service, saved as sound files in the app, and played from there for ever. Until they are recorded, every answer appears as captions while she mouths the words, and nothing is missing.

What it costs: the speech service charges by the character, one time. The count on 9 December 2026:

| What | Arabic | English | Together |
|---|---|---|---|
| The 60 answer cards | 13,464 characters | 15,518 characters | 28,982 |
| Her greeting, her goodbye and her fixed lines | 1,832 | 2,201 | 4,033 |
| **The usual scope** | **15,296** | **17,719** | **33,015** |
| Summaries of the 20 health topics (only when asked for, and only once they are reviewed) | 6,569 | 7,675 | 14,244 |

Many speech services include more than this in a free or lowest tier each month; compare the total with the chosen service's price list before recording. The exact count for today is always given by the "count only" run in part 2.

A recording plays only while its text is unchanged. If one word of an answer changes, the app stops playing the old sound for that answer by itself and shows captions, until that one answer is recorded again. The voice can never say something different from the text.

## 1. Add the two secrets (one time)

The repository never holds the name, the address or the key of the speech service. They are kept as two secrets that only the workflow can read.

1. Open the repository on github.com, press **Settings**, then in the left menu **Secrets and variables**, then **Actions**.
2. Press **New repository secret**. Name: `VOICE_API_KEY`. Secret: the key from the account at the speech service. Press **Add secret**.
3. Press **New repository secret** again. Name: `VOICE_PROFILE`. Secret: one line of JSON written as explained below. Press **Add secret**.

**You should see** both names in the list "Repository secrets". Their values are never shown again.

### Writing VOICE_PROFILE

The profile describes the HTTPS request the service expects. Copy the address, the header names and the body from the service's own documentation into this shape, on one line:

```
{"url":"https://ADDRESS-OF-THE-SERVICE/{voice}","method":"POST","headers":{"NAME-OF-THE-KEY-HEADER":"{key}","Content-Type":"application/json"},"body":{"text":"{text}"},"voices":{"ar":"ID-OF-THE-ARABIC-VOICE","en":"ID-OF-THE-ENGLISH-VOICE"},"accept":"audio/mpeg"}
```

| Part | Meaning |
|---|---|
| `url` | The address that turns text into speech. `{voice}` is replaced by the voice of the language being recorded. Leave `{voice}` out if the service takes the voice in the body. |
| `headers` | The headers the service asks for. `{key}` is replaced by `VOICE_API_KEY`. If the service wants the word "Bearer" before the key, write `"Authorization":"Bearer {key}"`. |
| `body` | The body of the request, as the service's documentation shows it. `{text}` is replaced by the line to speak, `{lang}` by the language, `{voice}` by the voice. Add the service's own fields here (a model name, a speed, an output format that gives MP3). |
| `voices` | The id of the voice for Arabic and for English: a woman's voice, warm and calm, the same person in both if the service offers one. |
| `accept` | Keep `audio/mpeg` (MP3). |
| `langs` (optional) | What `{lang}` becomes, for a service that wants `ar-JO` and `en-US`: `"langs":{"ar":"ar-JO","en":"en-US"}`. |
| `audioPath` (optional) | For a service that answers with JSON holding the sound as base64 text: the path to it, such as `"audioPath":"audio.data"`. |
| `escape` (optional) | `"escape":"xml"` when the body is a text in XML form. |

The same profile works for the optional server's spoken answers ([guide-server.md](guide-server.md)).

## 2. Count first (free, calls no service)

1. Press the tab **Actions**, then **Record Dr Salma's voice** in the left list.
2. Press **Run workflow**. Leave **Count only** ticked. Press the green **Run workflow** button.
3. After a minute, open the finished run.

**You should see** a summary like this:

```
Language   To record   Already present   Characters to be used
ar         69          0                 15,296
en         68          0                 17,719
Total: 137 recordings to make, 33,015 characters.
Dry run: nothing was recorded and no service was called.
```

"Characters to be used" is what the speech service will charge for. The count needs no secrets.

## 3. Try three lines

Before paying for everything, listen to a sample.

1. **Run workflow** again. Untick **Count only**. In **Only these ids** type `line-greeting,R01,A03`. Press the green button.
2. Open the finished run. The summary says "The recordings are ready" and gives a link.
3. Open the link. Press **Merge pull request**, then **Confirm merge**. (If the page offers **Create pull request** first, press it, then merge.)
4. Two minutes later open the app, switch the sound on (the "more" menu), and press the question button of answer R01 ("Can the flu shot give me the flu?").

**You should see and hear** Dr Salma speak the answer, her mouth following the sound.

If the voice is not right, follow "Changing the voice" near the end of this guide, then repeat this part.

## 4. Record everything

1. **Run workflow**, **Count only** unticked, everything else as it is. To spread the cost, type a number in **Stop before this many characters**: the run stops before it would exceed that number, and the next run continues where it stopped.
2. Wait. About 140 lines take roughly five to ten minutes.
3. Open the run, follow the link in the summary, and merge as in part 3.

**You should see** in the summary: "Recorded: 134. Failed: 0." and "Characters used in this run: …". In the app, every question button is now answered aloud when the sound is on.

A run can be stopped or can fail half-way without loss: every finished recording is saved, and the next run records only what is missing.

## 5. After a text changes

When an answer is edited in the knowledge base, its old recording stops playing by itself. To give it a voice again:

1. **Run workflow** with **Count only** ticked. The count shows only the changed lines under "To record".
2. Run again with **Count only** unticked, and tick **First remove recordings whose text no longer exists** to delete the outdated sound files.
3. Merge as before.

The cost is the changed lines only.

## 6. Options of the workflow

| Box | Use |
|---|---|
| **Count only** | Ticked: print the count, record nothing. Unticked: record. |
| **Language to record** | Both, or Arabic or English alone. |
| **Only these ids** | A few answers by id, separated by commas. Card ids are `R01` to `R30` and `A01` to `A30`; the fixed lines are `line-greeting`, `line-greeting-pregnant`, `line-closing` and six that begin with `line-bridge-`. |
| **Also the summaries of the health topics** | Adds the "in simple words" summary of each health topic, but only once the health library is marked as reviewed (`review.health: "reviewed"` in the settings file). A topic that awaits review is never recorded from this button. |
| **Stop before this many characters** | A ceiling for one run. |
| **First remove recordings whose text no longer exists** | Tidies the folder before recording. |

## 7. A voice recorded by a person

A real voice (a colleague, a voice artist) can be used instead of, or beside, the speech service.

1. Record each line as an MP3 file. Name each file by its id and language: `R01.ar.mp3`, `R01.en.mp3`, `line-greeting.ar.mp3`.
2. On a computer with the project and Node 22, put the files in one folder and run, from the folder `dr-salma`:
   `npm run voice -- --adopt path/to/the/folder`
3. The tool copies each file to its place, lists it with the fingerprint of the current text, and names any file it could not place. Commit the folder `public/assets/voice/` and merge.

The speaker must read the text exactly as written: the app trusts that the sound says what the screen shows.

## Changing the voice

To replace a voice that has already been recorded: delete the folder of that language on the website (`dr-salma/public/assets/voice/ar/` or `en/`: open it, press the three dots, **Delete directory**, **Commit changes**), change the voice id in `VOICE_PROFILE`, and record again. The list repairs itself: a listed recording whose file is gone counts as missing.

## What plays today

The app plays a recording when Dr Salma gives one whole answer card. Her greeting, her goodbye, her fixed lines and the topic summaries are recorded and listed so that they are ready, and are shown as captions until the app plays them. To leave them out and save about 4,000 characters, record the cards alone: in **Only these ids** paste the card ids, or record with a character ceiling after the cards.

## Troubleshooting

| What the summary says | What to do |
|---|---|
| "The secrets VOICE_PROFILE and VOICE_API_KEY are both needed" | Part 1. The names must be typed exactly. |
| "VOICE_PROFILE is missing or is not valid JSON" | The profile has a missing quotation mark, comma or bracket, or spans several lines. Paste it into any JSON checker, repair it, and update the secret. |
| "failed … status 401" or "403" | The key is wrong or has expired, or the header name in the profile is not the one the service expects. |
| "failed … status 400" or "422" | The body in the profile does not match what the service expects. Compare it with the service's documentation. |
| "failed … status 429", then success | The service asked for a pause. The tool waited and tried again by itself. |
| "Five requests in a row have failed" | The run stopped to avoid waste. What was recorded is saved. Repair the cause and run again. |
| "names no voice for ar" | Add the Arabic voice id under `voices` in the profile, or record English alone. |
| "Nothing new" | Every line in the chosen scope already has a current recording. |
| The link in the summary shows "There isn't anything to compare" | The recordings were already merged. |
| The app stays silent | Sound is off in the "more" menu; or the phone is on silent; or the answer shown is a combined answer, which is captions only. |
