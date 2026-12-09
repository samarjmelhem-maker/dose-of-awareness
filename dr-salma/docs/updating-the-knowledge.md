# Updating the knowledge

Everything Dr Salma knows is kept in the folder `dr-salma/kb/` as ordinary files. To change what she says, one file is changed on the repository's website; the repository then rebuilds the app's data, checks it, and publishes it. No program needs installing and nothing costs money.

## How an update travels

1. A file in `dr-salma/kb/` is edited or replaced on the website.
2. The workflow **Rebuild Dr Salma's knowledge** starts by itself. It rebuilds the data files, then runs the checks.
3. If every check passes, it saves the rebuilt data and the app shows the change about five minutes later.
4. If a check fails, nothing is saved. The app keeps its previous knowledge, and the run names the file and the line to correct.

A change can never reach visitors half-made or unchecked.

## Which file holds what

| To change | Edit this file | How |
|---|---|---|
| The wording of one of the 60 vaccine answers, in Arabic or English | The Word file that holds it, in `kb/word/` | Part 1 |
| The question shown on an answer's button, or the words people use to ask for it | `kb/authored/cards-index.json` | Part 2 |
| A health topic (pregnancy care, medicines, women's health, infections, child care) | `kb/authored/health/<topic>.json`, one file per topic | Part 3 |
| A source: its title or its link | For vaccine sources: the "Linked references" list at the end of the Word file. For health sources: the list `sources` at the end of the topic's file | Part 4 |
| Who issued a vaccine source, its country and its kind | `kb/authored/sources-meta.json` | Part 4 |
| The childhood vaccination schedule | English: the tables in the second Word file. Arabic: `kb/authored/schedule-ar.json` | Part 5 |
| The "rumour or fact?" statements | `kb/authored/mythfact.json` | Part 2, same steps |
| The checklist on "My visit", the life stages of the journey | `kb/authored/visit-checklist.json`, `kb/authored/life-stages.json` | Part 2, same steps |
| The stamp "Awaiting specialist review" | `public/assets/js/config.js` | Part 6 |

Files that are built and must not be edited by hand: `kb/kb.json`, `kb/knowledge-en.md`, `kb/knowledge-ar.md`, `kb/import-report.md`, and everything in `public/assets/data/`. An edit there is overwritten at the next rebuild.

## The two golden rules

- **Change the meaning only with a source.** Every sentence Dr Salma says carries the id of the source behind it. A new claim needs its source id; a claim without one is refused by the checks.
- **Arabic and English move together.** When one language is corrected, correct the other in the same edit, and have a clinician read both.

A medical change goes through the review in [clinical-review.md](clinical-review.md) before it is merged into `main`.

## Part 1. Change the wording of a vaccine answer

The 60 answers (ids R01 to R30 and A01 to A30) are taken word for word from the three Word files, so that the reviewed documents and the app can never drift apart.

1. On the repository's website open `dr-salma/kb/word/` and download the Word file that holds the answer (open the file, press the download arrow). File 01 holds R01 to R30; file 02 holds A01 to A30.
2. Open it in Word. Find the answer by its id (search for "R07"). Change the English paragraph and the Arabic paragraph. Keep the heading line with the id and the bracket of source ids, for example `[J01 C06]`, as they are, unless the sources change.
3. Save under the same file name.
4. On the website open `dr-salma/kb/word/` again, press **Add file**, **Upload files**, drop the saved file, and press **Commit changes**. The new file replaces the old one because the name is the same.

**You should see**, under the tab **Actions**, a run of "Rebuild Dr Salma's knowledge" with a green tick after about two minutes, and a summary that begins "The knowledge was rebuilt". Five minutes later the app shows the new wording.

If the answer had a voice recording, it stops playing for this answer until it is recorded again ([guide-voice.md](guide-voice.md), part 5).

## Part 2. Change a question button or the search words

1. Open `dr-salma/kb/authored/cards-index.json` on the website and press the pencil icon (**Edit this file**).
2. Find the answer by its id, for example `"R01"`. Its entry looks like this:

```
"R01": {
  "module": "winter",
  "chip": { "en": "Can the flu shot give me the flu?", "ar": "هل مطعوم الإنفلونزا يسبّب الإنفلونزا؟" },
  "keywords": { "en": ["flu shot gave me the flu", "sick after flu vaccine"], "ar": ["المطعوم يسبب الإنفلونزا", "الإبرة بتمرّض"] }
}
```

3. `chip` is the question on the button. `keywords` are the ways people ask: add everyday words, dialect and common misspellings, each between quotation marks, separated by commas.
4. Press **Commit changes…**, then **Commit changes**.

**You should see** the green tick as in part 1. If the run is red, see "When a check fails".

Adding search words is the most useful small update: when the supervisor's logbook shows a question that found no answer although one exists, add the person's words here.

## Part 3. Change or add a health topic

Each topic is one file in `dr-salma/kb/authored/health/`. Its parts:

| Part | Meaning |
|---|---|
| `id`, `group` | The topic's name in addresses (the same as the file name) and its shelf: `pregnancy`, `medicines`, `gyn`, `diseases` or `children` |
| `title`, `summary` | The title and the "in simple words" paragraph, each with `"en"` and `"ar"` |
| `sections` | The accordions. Each has a `key`, a `title` and its `points` |
| a point | `{ "en": "…", "ar": "…", "src": ["H-WHO-PCOS"] }`: one fact in both languages with the ids of its sources |
| `keywords` | The words people use, in both languages |
| `sources` | The list of sources this topic uses: `id`, `title`, `publisher`, `url`, `jurisdiction`, `kind` |
| `review` | The review record. Leave `"status": "pending"` as it is: the stamp is switched elsewhere (part 6) |

To correct a point:

1. Open the topic's file, press the pencil icon.
2. Change the text between the quotation marks after `"en":` and after `"ar":`. Do not remove the `src` list.
3. Press **Commit changes…**, then **Commit changes**.

To add a point: copy a whole point, from its `{` to its `}`, paste it after another point with a comma between them, and change the texts and the source ids.

To add a topic: copy an existing topic file under a new name (**Add file**, **Create new file**, name `dr-salma/kb/authored/health/<new-id>.json`), paste, and rewrite. The `id` inside must equal the file name without `.json`.

What the checks require of a topic: both languages everywhere; a source behind every point; at least 12 points; a section "when to see a doctor" or "urgent"; at least five search words in each language; complete links; no doses. Doses are never given: write "the dose your doctor or pharmacist gives you".

**You should see** the green tick, and the topic in the app's library under its shelf, with the stamp "Awaiting specialist review".

## Part 4. Change a source

A link that has moved:

- **A health source** (id begins with `H-`): open the topic's file, find the source in the list `sources` at the end, and change its `url` or `title`. If several topics use the same source, give all of them the same address: one id always has one address.
- **A vaccine source** (ids such as `J01`, `C06`, `F03`): change the link in the "Linked references" list at the end of the Word file, and upload the file as in part 1. The title shown in the app is the text of the link in that list.

To add a new vaccine source: add it to the "Linked references" list with a new id, cite the id in the bracket of the answers it supports, and add one line for the id in `kb/authored/sources-meta.json` (who issued it, the country, the kind), copying the shape of a neighbouring line.

**You should see** the source on the app's Sources page (the "more" menu) with its new link.

## Part 5. Change the schedule

The childhood schedule is shown as a table of visits and a table of what each vaccine protects against.

- The English rows come from the two tables in the second Word file ("Jordan's childhood vaccination visits"). Edit them there (part 1).
- The Arabic rows are in `kb/authored/schedule-ar.json`. Each Arabic entry is tied to its English row by `match`, the first cell of the English row. Edit `age` and `text`; leave `match` alone unless the English first cell changed, in which case copy it exactly.

While `"arDraft": true` stands at the top of that file, the app labels the Arabic schedule "ترجمة أولية بانتظار المراجعة". Change it to `false` only when an Arabic-speaking clinician has approved the Arabic rows.

**You should see** the change on the Journey screen. If a visit is added or removed in Word and the Arabic file has no matching entry, the run turns red and names the row.

## Part 6. Switch the review flags

Three switches tell visitors how far the specialists' review has come. Change one only after the signed release form says so ([clinical-review.md](clinical-review.md)).

| Switch | Where | Effect |
|---|---|---|
| `review.vaccines` | `public/assets/js/config.js` | `"pending"`: her greeting says "under review by specialists". `"reviewed"`: "reviewed by specialists". |
| `review.health` | `public/assets/js/config.js` | `"pending"`: every health topic and every answer from one carries the stamp "Awaiting specialist review". `"reviewed"`: the stamps go. |
| `arDraft` | `kb/authored/schedule-ar.json` | `true`: the Arabic schedule is labelled a draft translation. |

Steps: open the file, press the pencil icon, change the word between the quotation marks (or `true` to `false`), commit.

With the optional server, a single topic can be approved ahead of the others in the supervisor's logbook; its stamp then goes while the rest keep theirs ([guide-server.md](guide-server.md)).

**You should see**, a few minutes after `review.health` becomes `"reviewed"`: no stamp on the topic pages, and a greeting that says "reviewed by specialists" once `review.vaccines` is changed too.

## What the checks do

| Check | What it refuses |
|---|---|
| The importer | An answer without one of its two languages; a source id with no entry or no link; a missing table; an index entry that points at an answer that no longer exists |
| The knowledge check | A broken count (60 answers, 24 scenarios), a changed id, an Arabic text whose digits or punctuation were damaged, an answer with no source |
| The health check | A point without a source, a missing language, a dose, an incomplete link, a topic with no "when to see a doctor" section |
| The search check | A question button that no longer finds its own answer, in either language |
| The danger-sign check | Any weakening of the emergency rules. These rules are not in `kb/`; an edit of the knowledge cannot change them, and the check proves it each time |

## When a check fails

1. Open the tab **Actions** and the run with the red cross.
2. Read the summary "The knowledge was not updated", then open the step with the red cross. The last lines name the file and what is wrong.
3. Correct the same file in the editor and commit. The workflow runs again by itself.

To undo an edit instead: open the file, press **History**, open the commit of the edit, press the three dots, **Revert**, and confirm.

| Message | Usual cause |
|---|---|
| "not valid JSON" or "Unexpected token" | A missing or extra comma, quotation mark or bracket. Each item in a list is followed by a comma, except the last. |
| "no source" | A point lost its `src`, or cites an id that is not in the topic's `sources`. |
| "source … listed but never used" | A source was left in the list after its last point was removed. Remove it, or cite it. |
| "contains a dose" | An amount of a medicine was written. Remove it and refer to the doctor or pharmacist. |
| A message that an answer lacks one of its languages | A paragraph was deleted or merged in Word. Restore the two paragraphs under the id. |
| The run is green but the app shows the old text | Close the app fully and open it again; a phone keeps the previous copy for one more opening. |

## On a computer (optional)

With the project downloaded and Node 22 installed, the same rebuild is one command from the folder `dr-salma`: `npm run kb`, then `npm test`.
