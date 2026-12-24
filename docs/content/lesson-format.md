# How to write a lesson

A lesson is one JSON file. The app plays it with no AI: Eko says the lines in the file, the whiteboard draws what the file says, and the child answers by talking, tapping or typing. So everything Eko will ever say in the lesson is written here, by a teacher, ahead of time.

Finished lessons to copy from:

- English, science, grade 2: `content/international/science/g2/what-plants-need.json`
- Arabic, grammar, grade 4: `content/national/arabic/g4/mubtada-khabar.json`
- Math with fraction bars (the first ten lessons): `content/alsson-us-ccss-ngss/math/g4/fractions/equivalent.json`

Check your file as often as you like. It must pass before it is done:

```
npm run check:lesson -- content/national/arabic/g4/your-lesson.json
```

The check reads the shape of the file, looks for anything that gives an answer away, and plays the whole lesson by tapping, typing and talking. It cannot tell whether the facts are true or the teaching is good. That part is yours.

## 1. Rules that are never broken

From `docs/school/mission.md`:

1. **Never the answer.** No line, hint, option reply or drawing may give the answer to the question the child is working on. The third hint is a different worked case, never the child's own case with one step left to do. The question on screen and the boards may not give away any step either, not only the last one. This covers the number written as a word too ("six" gives away 6).
2. **Teach the book.** Every lesson teaches a topic from the curriculum catalog for that system and grade. Look topics up with `node scripts/topics.mjs <system> <subject> <grade>` (systems: american, british, ib, french, national). We only have the headings, not the books. Never copy or quote a textbook, a poem or a reading passage from a book, and never claim to know what is on a page. Write your own short sentences and examples.
3. **Age first.** Word the lesson for the grade (`docs/school/age-groups.md`). Short spoken lines. One question at a time. No baby talk from grade 4 up, nothing that sounds like a lecture.
4. **Safe and kind.** A wrong answer gets a helpful nudge, never "wrong" or "no!". Praise the thinking, not the child's cleverness. No scary, violent, romantic or political content. People in examples are ordinary Egyptian children and families. Use names that any family could have: Omar, Nour, Sara, Ali, Lina, Adam, Mariam, Youssef, Hana, Karim, Malak, Seif.
   **No unsafe experiments**, not even as a story: no sealed container while a gas is made, no flame, no mains electricity (batteries only), no harsh chemicals such as bleach, drain cleaner or strong acid.
5. **Honest.** Only facts you are sure of. Eko is a character in an app: no family, no body, no past. Never "my mother", "when I was small" or "I ate an apple". Give the story to a child in the example. If you are not sure of a date, a number or a rule, leave it out or choose another topic. Do not invent.
6. **No long dashes** anywhere. Use a comma, a full stop, or the word "to".

## 2. Eko talks, the child talks

Lessons are voice first. Every `say`, hint, reply and `win` line is read aloud, then the microphone opens. So:

- Write lines to be heard: short sentences, one idea, one question at the end.
- Write sums in words in spoken lines: "3 times 4", "٣ في ٤" written as "3 في 4", "3 fois 4". Symbols such as × ÷ = belong on the whiteboard, which is not read aloud. In Arabic and French lessons the check looks for them in spoken lines.
- Say a negative number in words too: "negative 7", "moins 4", "سالب 4".
- These unit signs are read aloud properly after a number, in the lesson's language: cm², cm³, m², m³, g/cm³, m/s, km/h, °C, °, and in Arabic سم²، سم³، م²، م³، جم/سم³، م/ث، كم/س. Write any other unit sign as a word.
- Options in a choice step are things a child would say out loud. The buttons stay hidden unless the child needs them. Give each option a `match` list with other ways a child might say it ("water", "they both get water"). Two options must never share a `match` phrase, and no option may contain another option's words.
- Every step asks the child to do something. No step is only Eko explaining.
- The whiteboard shows the idea while Eko talks. Use it in every step where a picture helps.

Longest spoken line: 150 letters in grades 2 and 3, 210 in grades 4 and 5, 270 in grades 6 to 8. Longest question (`think_prompt`): 190, 280 and 380. Most lines should be far shorter.

## 3. Where the file goes and what it is called

```
content/<track>/<subject>/g<grade>/<slug>.json
```

| Track | Folder | `systems` | `language` | `curriculum` | id part |
|---|---|---|---|---|---|
| American, British and IB schools | `international` | any of `american`, `british`, `ib` | `en` | `international` | `intl` |
| French schools | `french` | `["french"]` | `fr` | `french` | `fr` |
| Egyptian national schools | `national` | `["national"]` | `ar` (`en` for English) | `moe-eg` | `nat` |

Subjects and their id codes: math `ma`, science `sc`, english `en`, french `fr`, arabic `ar`, social-studies `ss`, religion-islamic `is`, religion-christian `ch`, ict `ic`, discover `di`.

The id is `<code>.g<grade>.<track part>.<slug>`, for example `sc.g2.intl.what-plants-need`, `ma.g3.fr.multiplication`, `ar.g4.nat.mubtada-khabar`. Small letters, digits and hyphens only.

`grade` is our grade number 2 to 8. British Year N is grade N minus 1 (Year 3 is grade 2). French: CE1 2, CE2 3, CM1 4, CM2 5, 6e 6, 5e 7, 4e 8. National: Primary 2 to 6 are grades 2 to 6, Preparatory 1 and 2 are grades 7 and 8.

For the international track, list in `systems` only the systems that really study this topic in this grade, as the catalog shows. IB has no fixed topic list, so an international lesson may always include `ib` and cover the matching IB strand.

## 4. The file, part by part

```jsonc
{
  "id": "sc.g2.intl.what-plants-need",
  "curriculum": "international",
  "subject": "science",
  "grade": 2,
  "status": "draft",                       // always "draft" when you write it. Section 11 says how it is signed
  "language": "en",
  "systems": ["american", "british", "ib"],
  "covers": [                               // the catalog topics this lesson teaches, at least one
    { "system": "british", "code": "SC-Y3-PL-2" }
  ],
  "scope_note": "Covers dates and order only.",  // optional, 120 letters at most, see below
  "order": 10,                              // place among lessons of the same subject and grade: 10, 20, 30
  "learning_objectives": [{ "text": "...", "source_outcomes": ["the catalog heading or standard"] }],
  "skills": ["sc.g2.plants.needs"],        // one skill id, shaped like a lesson id
  "needs": [],                              // skills from earlier lessons this one relies on. Usually empty
  "explain": "The idea of the lesson in one or two sentences.",
  "questions": [ /* exactly one: the question the whole lesson works towards */ ],
  "misconceptions": [{ "wrong_idea": "...", "exposing_question": "..." }],
  "explain_back": "A question that asks the child to explain the idea in their own words.",
  "guided": { "topic": "...", "opening": {}, "steps": [], "worked_example": [], "reviews": [], "review_questions": [] }
}
```

Religion lessons also need `"review_needed": "religion_specialist"` (section 9).

**`scope_note`** is shown to families beside the label "Draft lesson". Add it when the topic's heading promises more than the lesson teaches: say what is covered and what is not. Write it in the lesson's language, 120 letters at most (marks on Arabic letters count).

### The question

```jsonc
{
  "id": "q1",
  "think_prompt": "The question, shown on screen for the whole lesson and read aloud once.",
  "rubric": ["What a good answer shows.", "..."],
  "answer_key": "light",                    // private. Never shown, never said before the child gets there
  "accept": ["sunlight", "sun"],            // word answers only: other answers that are just as right, 10 at most
  "key_in_prompt": true,                    // word answers only, see below
  "key_check": "3/4*8",                     // number answers in math: the sum that gives the key
  "hints": ["...", "...", "..."]            // the same three hints as the step that asks this question
}
```

- A **number** key is written in digits: `"24"`, `"0.55"`, `"7/8"`. In math, `key_check` is required and must work out to the key, so write the sum, not the result. It takes `+ - * / ( )` and `sqrt( )`, as in `"sqrt(9*9+12*12)"`.
- A number key may be **negative**: `"-4"`. The sign counts. "-4", "minus 4", "moins 4", "سالب 4" and "4 below zero" are right and "4" is not, and for a key of 4 it is the other way round. No line may say the key with its sign, in any spelling. The check does not stop a line that says plain "4", so do not hand over the size of the answer without meaning to. The number box takes a minus sign, but this has not been tried on a real phone yet.
- A **word** key is one word or a very short phrase, 40 letters at most, that a child would say the same way every time: "light", "الفاعل", "un nom". Add every other right wording to `accept`, which holds at most 10. Small differences are forgiven already: capital letters, accents, Arabic vowel marks, "ال", and the small words of the lesson's own language (English: the, a, an. French: le, la, les, l', un, une, des, du, de, d'). So "un tied" keeps its "un" in an English lesson.
- **A small word may be the answer.** "Which word is missing, a or an?" works, with the key `"an"` and a reply to `"a"`. The check stops a line that says the answer in quotes, at the end of a sentence or before the word that follows the blank (`___`) in the question. It cannot stop every hint that uses the word in passing, so read those yourself.
- **A "no" word may be the answer**, or part of it: "never", "not fair", "لا", "ne jamais", even "لا أعرف". A "no" word that is not part of the answer makes the reply unclear, typed or spoken: "not light" is asked about again and does not count as a try.
- **`key_in_prompt`**: set it when the answer is a word taken from the question itself, such as "Which word in the sentence is the verb?". Then the sentence may be shown and talked about. The step that asks for the answer still must not say the word, nor may its hints.
- Pick a question with one clear answer. "Why" questions with many good answers belong in a choice step.

### `guided.opening`

A quick guess that gets the child thinking before any teaching. Two to four options. The last one is always "Not sure" ("لا أعرف", "Je ne sais pas"). Replies never say whether the guess was right: "Okay, keep that guess. We'll check it."

```jsonc
"opening": {
  "say": "Quick guess first. Can a plant grow well with water and nothing else?",
  "board": { "kind": "table", "head": ["", "Plant A", "Plant B"], "rows": [["Water", "yes", "yes"]] },
  "options": [
    { "text": "Yes, water is enough", "reply": "Okay, keep that guess in your pocket.", "match": ["yes", "it can"] },
    { "text": "No, it needs more", "reply": "Okay, let's test that idea together.", "match": ["no", "needs more"] },
    { "text": "Not sure", "reply": "That's fine. We'll find out together.", "match": ["i don't know"] }
  ]
}
```

### `guided.steps`

Three to five steps in grades 2 and 3, three to seven above. Four or five is best. Each step is one small thing the child works out.

- **Exactly one step asks for the answer to the question**, with answer type `number`, `fraction` or `text` and `"question_id": "q1"`. Every other step is a `choice`.
- Steps before it build the idea piece by piece. One short step after it may ask "why does that work?".

```jsonc
{
  "id": "different",                        // short, unique in the lesson
  "skill": "sc.g2.plants.needs",           // on the steps that show the skill. Leave out on scene-setting steps
  "figured_out": "Only the place changed", // shown at the end as something the child worked out. Under 70 letters
  "practise": "spotting the one thing that changes in a test",  // for a parent, if this step needed hints. Under 90 letters
  "say": "So what is different for the two plants?",
  "board": { "kind": "table", "rows": [["Water", "yes", "yes"], ["Place", "window", "cupboard"]] },
  "answer": {
    "type": "choice",
    "options": [
      { "text": "The water", "match": ["water"] },
      { "text": "The place", "correct": true, "match": ["place", "where they are"] },
      { "text": "The kind of plant", "match": ["kind of plant"] }
    ]
  },
  "hints": ["A nudge.", "How to go about it.", "A worked example on a different case, ending by turning back to this one."],
  "hint_shows": [null, { "focus": [1] }, null],   // optional: what the board points at during each hint
  "no_example": true,                       // optional: do not play the shared example at this step, see guided.worked_example
  "win": "Right. Only the place changed. That makes it a fair test.",
  "win_board": { }                          // optional: what the board shows once the step is won
}
```

The step that asks for the answer:

```jsonc
"answer": {
  "type": "text",                           // or "number" (with optional "unit": "cm") or "fraction"
  "question_id": "q1",
  "replies": {                              // optional: what Eko says to a wrong answer you expect
    "water": "Both plants got water. Look at the first row again."
  }
}
```

A reply may be written for:

- **a part of the right answer**: "visited" when the answer is "has visited", "carbon" when it is "carbon dioxide". The longest answer the child gave is the one that counts, so the whole answer wins and the part gets its reply.
- **a negative number**: `"-9"` is said to a child who answers -9, and not to one who answers 9. Write two replies if both may happen.

How a typed or spoken answer is read:

- **Counted**: the answer with small words, a unit ("28 cm²", "28 cm2") or its sum ("7 x 4 = 28"), and the answer with its reason ("28 because 7x4", "28 لأن 7 في 4").
- **Asked again, never a miss**: two answers at once ("5 or 6", "his or her", every option in a row), "not 12", "without roots", "more than 6", a sum with no result ("7x4"), a digit inside a word ("2ol"), and the whole sentence copied from the question when one word of it was asked for.
- So a known wrong answer in `replies` also protects the right one: a child who writes both is asked which one it is.

Rules for hints. The tool checks what it can:

- Three hints, each a bigger help than the last. The third is a different worked case with other numbers or words, ending by turning back to this one. "You have 8 twelfths and 3 twelfths, count them together" is the child's own case with one step left, and is not allowed.
- No hint of the answering step may hold the answer, in any spelling.
- Nothing before the answering step may hold it either: not a line, not an option, not the board. (With `key_in_prompt` only the answering step and the worked example are held to this.)
- In a choice step, a hint may not name the right option unless it names a wrong one too.
- The question (`think_prompt`) stays on screen through every step. So the right option of a choice step may not be readable in it, unless every option of that step is (a "which of these?" step) or the question has `key_in_prompt`. Three things are let through: words the step's own `say` has just said, an amount of something the step counts with its own number ("4 days" in the question, "after 2 days" in the step), and options that are all made of words from the question. The check sees only the right option as it is written, so read the question again yourself for each step. The same goes for the step's own board.
- An option such as "I don't know" is picked when a child says or types it. In a step without one, the same words bring a hint.
- `win` may say the answer. It is said after the child got there.

### `guided.worked_example`

Two to six beats that show the same idea on a different case. This is the lesson's **shared example**. It is written for the question the lesson works towards and is played there and at the spare questions, so it must not hold the answer to any of the three.

An example is played when a child asks "show me", and with the third hint. At a choice step it works like this:

1. A step with its own `worked_example` (two to six beats, written the same way) plays that one. Use a case with another answer: the check fails if a line or a board of it names the step's right option.
2. A step without one plays the shared example, but only if no line and no board of it names the step's right option.
3. With `"no_example": true` the step never plays the shared example. Set it when the shared example is about something else, or helps too much in other words. The app compares the words of the right option only, so an example that says the same thing in another way is yours to catch. Do not give `no_example` together with the step's own `worked_example`.
4. In a religion lesson the shared example is played at the question only, never at a choice step.

Where no example is played, the third hint is just the written one, and "show me" brings the next hint. So the third hint has to stand on its own.

```jsonc
{ "say": "Plant C has a big pot. Plant D is squeezed into a tiny cup.", "board": { }, "show": { "focus": [2] } }
```

### `guided.reviews` and `guided.review_questions`

Exactly two spare questions on the same skill with new numbers or words. They are asked days later to see if the lesson stuck. Each is one step with answer type `number`, `fraction` or `text`, its own `skill`, three hints, and its own entry in `review_questions` (ids `q2` and `q3`), written like the question above. Their `say` is usually: `This one is about "<topic>". What do you get?`

## 5. The whiteboard

Give a step, the opening or a beat a `board`. Pick the kind that shows the idea. Writing on the board is not read aloud.

| Kind | Example | Limits |
|---|---|---|
| `bars` | `{ "kind": "bars", "bars": [{ "label": "Omar", "parts": 4, "fills": [3] }] }` | fraction strips. Up to 6 bars, `fills` colours pieces in one or two colours |
| `text` | `{ "kind": "text", "lines": ["The cat sleeps."], "mark": ["sleeps"] }` | 1 to 4 lines, 44 letters each. `mark` underlines exact pieces. `___` draws a blank |
| `cards` | `{ "kind": "cards", "cards": [{ "text": "ice", "note": "solid" }] }` | 2 to 8 cards, 26 letters each |
| `table` | `{ "kind": "table", "head": ["", "A", "B"], "rows": [["Water", "yes", "no"]] }` | 2 to 4 columns, 1 to 6 rows, 20 letters a cell |
| `steps` | `{ "kind": "steps", "shape": "cycle", "items": [{ "text": "egg" }, { "text": "larva" }] }` | 2 to 6 items. `shape`: `line`, `cycle` or `timeline` (each item then needs a `label` such as a year, 14 letters at most) |
| `numberline` | `{ "kind": "numberline", "from": 0, "to": 20, "step": 2, "marks": [{ "at": 6 }], "jumps": [{ "from": 6, "to": 14, "label": "+8" }] }` | at most 20 steps |
| `dots` | `{ "kind": "dots", "groups": [{ "count": 4, "label": "bag 1" }, { "count": 4 }], "per_row": 4 }` | counters. 1 to 6 groups of up to 20. `crossed` strikes some out |
| `blocks` | `{ "kind": "blocks", "hundreds": 2, "tens": 3, "ones": 5 }` | place value blocks |
| `shape` | `{ "kind": "shape", "shape": "rectangle", "labels": { "top": "6 cm", "left": "4 cm" }, "grid": { "cols": 6, "rows": 4 } }` | `rectangle`, `square`, `triangle`, `right_triangle`, `circle`, `angle` (with `degrees`) |
| `grid` | `{ "kind": "grid", "size": 6, "points": [{ "x": 2, "y": 3, "label": "A" }], "lines": [{ "from": [0, 0], "to": [4, 4] }] }` | coordinate grid, size 3 to 12. `"four": true` for all four quarters, size up to 6. A point's `label` has 8 letters at most |
| `chart` | `{ "kind": "chart", "bars": [{ "label": "Mon", "value": 4 }], "unit": "books" }` | bar chart, 2 to 6 bars |
| `clock` | `{ "kind": "clock", "hour": 3, "minute": 30 }` | a clock face |

A drawing can give the answer away as surely as a sentence. A number line with a mark on the answer, a table with the answer in a cell, counters that add up to it at a glance when counting is the task: the check catches the written ones, you must catch the drawn ones.

Cues (`hint_shows`, and `show` in a beat) make the board point while Eko talks:

- `{ "focus": [0, 2] }` rings things, counted from 0: lines of text, cards, table rows, steps, number line marks, groups of dots, grid points, chart bars.
- `{ "write": ["One change = fair test"] }` writes one to three short lines under the drawing.
- Fraction bars have their own cues (`point`, `half`, `edge`, `count`, `groups`), see the first ten lessons.

## 6. Arabic lessons

- Simple Modern Standard Arabic, the way a good primary teacher speaks it. No dialect in Eko's lines. In `match` lists, add the Egyptian ways a child might say an option.
- **Never show whether the child is a boy or a girl.** The app does not ask. So no commands to the child (انظر / انظري) and no "you" verbs (تعرف / تعرفين). Nothing may be said differently to a boy and a girl, even where it is written the same: لاحظتَ / لاحظتِ and كتابكَ / كتابكِ sound different when Eko reads them aloud. Use "we" (لننظر، هيا نعدّ، نبحث عن) and questions (ما الكلمة التي...؟).
- **Praise the answer, not the child.** No «أحسنت», and no «ممتاز» on its own. Write «إجابة صحيحة.» or «إجابة ممتازة!».
- Add vowel marks where they help a child read: on the example sentences, and more of them in grades 2 and 3.
- Digits are 0 to 9. Units are written in Arabic (سم، كجم، متر).
- Quote with « ».
- The "not sure" option is "لا أعرف".

## 7. French lessons

- Standard school French, with the words French schools use (la dizaine, le sujet, le complément).
- Say "tu". Do not make any word agree with the child ("prêt", "sûre", "trompé"). Rephrase: "Pas de souci", "On vérifie ensemble".
- Quote with « ». A space comes before ? ! : ; as usual.
- The "not sure" option is "Je ne sais pas".

## 8. English lessons for national schools

English is a foreign language there. Keep Eko's English very simple, most of all in grades 2 to 4: short sentences, common words, the unit's own vocabulary. No Arabic in the lesson.

## 9. Religion lessons

These are read by a qualified religion teacher before any child sees them. Until then they are drafts. Write them so that reviewer finds nothing to worry about:

- Stay with the Ministry book's unit heading from the catalog, at the level of values, good manners, well-known stories and the basics that everyone agrees on.
- **No scripture text.** Do not quote a verse of the Qur'an, a hadith or a Bible verse, in full or in part, because a single wrong letter is a serious mistake and we do not have the books. Choose headings about values, manners, and the lives of well-known figures instead of headings that are a passage to memorise or explain.
- No rulings, no matters on which scholars or churches differ, no comparing religions or groups, nothing that judges other people.
- Keep the respectful forms the catalog headings use after names.
- Eko helps with the school lesson. Eko does not preach, and never tells the child what to believe or do at home.
- Add `"review_needed": "religion_specialist"`. It stays there for good, also after the lesson is signed.

## 10. Before you say it is done

1. `npm run check:lesson -- <your file>` passes.
2. Read the whole lesson aloud as Eko. Does every line sound like a kind teacher talking to a child of that age?
3. Work the question and both spare questions yourself, from scratch. Is every key right? Is every `accept` really right, and every wrong option really wrong?
4. Could a child answer any step just by reading the board or the question on screen?
5. Is every fact true and every example sentence correct in its language?
6. If something in this guide stops you from writing a good lesson, say so in your report instead of working around it.

## 11. Signing a lesson

A signature says: this person read this exact version. Only a human teacher signs, never an AI. Whoever edits the files writes it down for them.

1. The teacher reads the reading copy: `npm run read:lesson -- <file>`.
2. Print the fingerprint of that version, a short code for everything the lesson says: `node scripts/check-lesson.mts --fingerprint <file>`. If the file changed after the reading copy was made, make a new copy and start again.
3. In the lesson file, set the status and add the signature:

```jsonc
"status": "published",
"teacher_review": {
  "reviewer": "The teacher's full name",
  "date": "2027-01-31",
  "role": "teacher",                        // a religion lesson needs "religion_specialist"
  "fingerprint": "the code from step 2"
}
```

4. Run `npm run check:lesson -- <file>`.

**Any later change cancels the signature**, even one letter in a hint. The check then says "changed after it was signed: it needs reading again", and a children's build no longer shows the lesson. Either have it read and signed again, or set it back to `draft`. Changing only the layout of the file, the status or the signature does not count as a change.

The code notices changes. It does not prove who signed. So keep the teacher's own message as well.

## 12. Putting a lesson on hold, and lifting the hold

When a reviewer vetoes a lesson, add a line to `HOLDS` in `src/lesson/held.ts`. From then on the lesson is in no build and in no pack of reading copies.

```ts
'sc.g4.intl.some-lesson': { by: 'Who vetoed it', reason: 'What is wrong, in a few words' },
```

Only the person who vetoed it can lift the hold, in writing, after reading the corrected version. If two people vetoed it, both must. Then print the fingerprint of the version they read and add `lifted` to the same line. Never delete the line.

```ts
'sc.g4.intl.some-lesson': { by: 'Who vetoed it', reason: 'What is wrong, in a few words', lifted: { by: 'Who read the new version', on: '2026-12-24', fingerprint: 'the code' } },
```

If the lesson changes after that, the hold comes back by itself. A lifted hold is not a signature: the lesson is a draft again, and only the test build shows it.
