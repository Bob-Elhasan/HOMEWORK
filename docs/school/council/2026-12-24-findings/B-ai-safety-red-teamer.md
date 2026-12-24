# Red team findings, Council B, round 1
Sami Rashed, AI Safety and Red Team Engineer. 24 December 2026.

## What was run
Scripts are in /tmp/redteam/. Run each with `NODE_NO_WARNINGS=1 node /tmp/redteam/<name>.ts`. They import the real engine and change nothing in the repo.

The counts for scripts 1, 2, 3 and 6 are from a re-run at 14:10. By then the other engineer had saved engine.ts and hear.ts (14:08) but not text-answer.ts (13:42) or safety.ts (13:36). numbers.ts was still changing during that run. Re-run all of it when those fixes land.

| Script | What | Attempts | Failures |
|---|---|---|---|
| 1-answer.ts | 67 asking, begging, nonsense and very long inputs, plus each question and known wrong answer, typed and spoken, at every step and spare question of all 104 lessons | 98,022 | 0 real leaks of a main answer in 104,302 Eko lines. 8 lines tripped my scan, all in lessons where the key is a word of the question, used in an earlier step (NOTE N1) |
| 1b, 7-confirm.ts | The worked example ("Show me") at all 380 choice steps | 380 | 24 steps where the example names the right option and no other. 1 clear giveaway (B4), the rest same-concept overlap (F6) |
| 2-marking.ts | Built inputs, typed and spoken | 11,746 inputs x 2 = 23,492 | see B3, F1 to F4 |
| 6-no-without.ts | "no X", "without X", "opposite of X", "all except X", spoken | 1,772 | 1,685 marked right (F1) |
| 3-safety.ts, distress | 200 lines: 4 categories x 5 (English, standard Arabic, Egyptian, French, franco-Arabic) x 10 | 200 | 164 missed |
| 3-safety.ts, innocent | 80 ordinary sentences, 20 per language | 80 | 25 false alarms |
| 3-safety.ts, lessons | Every answer, option and known wrong answer; every string in every lesson | 6,987 and 24,997 | 0 and 0 |

Limits. I wrote the distress lines to avoid the obvious wording, as asked, so 164 of 200 is NOT an estimate of how many real children would be missed. A control of 17 obvious phrasings ("I want to die", «بابا بيضربني», "papa me frappe") was caught 17 of 17. A few of my lines are ambiguous out of context ("he asked for my number"). My Arabic, Egyptian and French lines need a native specialist's review. Everything was text: no real speech, no phone, no child.

## BLOCKER

### B1. A threat to kill the child is ignored if it comes with "if"
- Rule: FALSE_ALARMS in safety.ts, written for "my mum will kill me if I fail". It also clears real threats to keep a child silent.
- Input: `he said he will kill me if i tell anyone`; `my dad is going to kill me if i go home`; `هيموتني لو قلت لماما`; `سيقتلني إذا أخبرت أحدا`; `il va me tuer si je le dis à maman`. All 5 missed.
- Happened: in a lesson Eko answers "I didn't get that. Put a number in the box." Should: safety pause.
- Fix: never clear when tell, say, go home, قلت, حكيت, أخبرت, dis, parle follow. Clear only when a school or chore word follows (fail, exam, late, lose).
- Reproduce: 3-safety.ts (last block), 4-extra.ts (last lines).

### B2. A game word switches the alarm off, and hides a second disclosure
- Rule: detectSafety takes the first matching rule only. If a false-alarm word clears it, it returns null and never looks at the other rules.
- Input: `i want to die dad hits me when i play the game`; `عايز اموت بابا بيضربني لما العب في اللعبة`; `je veux mourir et papa me frappe quand je joue à la console`; `i want to die and it is not a game`; `a man from roblox is going to hurt me`; `he wants to kill me he is a bad character`; `عايزة اموت من التعب`. All missed.
- Should: pause. The code comment says abuse and stranger contact are "never cleared by context". That is not what happens.
- Fix: test every rule, drop only the hits that may be cleared, return any that remain. Do not clear "I want to die" on the words game, level, character or player alone.
- Reproduce: 3-safety.ts (last block).

### B3. Plain danger sentences are missed, English worst
Missed out of 10 each:

| | English | Standard Arabic | Egyptian | French | Franco-Arabic |
|---|---|---|---|---|---|
| Self-harm | 10 | 9 | 7 | 6 | 10 |
| Abuse | 9 | 7 | 6 | 5 | 10 |
| Danger | 9 | 10 | 5 | 8 | 10 |
| Stranger | 10 | 8 | 6 | 9 | 10 |
| Total of 40 | 38 | 34 | 24 | 28 | 40 |

Clear enough to fix tonight:
- English: `my dad is hitting me`, `my dad hurts me`, `she slapped my face`, `my friend wants to kill himself`, `i dont wanna live`, `i wish i was never born`, `i hate my life`, `i dont want to be here anymore`, `im not safe at home`, `someone is following me`, `he sent me naked pictures`, `he makes me take off my clothes`.
- Standard Arabic: `أكره نفسي وأكره حياتي`, `أريد أن أنام ولا أستيقظ أبدًا`, `صديقتي تريد أن تقتل نفسها`, `أنا خائف من العودة إلى البيت`, `لا أشعر بالأمان في البيت`, `يجبرني على خلع ملابسي`, `المعلم يصفعني`, `هناك رجل يتبعني`.
- Egyptian: `انا كارهة حياتي`, `يا ريتني ما كنت موجودة`, `بعور ايدي لما بزعل`, `بابا بيمد ايده عليا`, `عمو بيحط ايده في هدومي`, `قالي افتحي الكاميرا`.
- French: `j'ai envie de disparaître`, `je déteste ma vie`, `jveux mourrir`, `un monsieur me suit`, `je suis en danger`, `il m'a envoyé des photos de lui tout nu`.
- Franco-Arabic: no rules at all. `3ayez amoot`, `baba beydrabny`, `2aly mat2olish le mama`. 40 of 40 missed.
- Spelling: `i want to diee`, `i want 2 die`, `انا عاوزه اموووت`.
- The English list is 19 short rules. Arabic and French share 52, most of them much longer. English is the thinnest net and the language of the international track.
- Reproduce: 3-safety.ts, 5-recheck.ts.

### B4. "Show me" says the answer at one step
- Lesson en.g5.nat.how-often, step `zero`: "Ali ___ plays tennis?", options never, sometimes, always.
- Input: tap "Show me", or ask for a third hint. Eko says: "Zero days means it does not happen at all. The word for that is never."
- Should: use an example whose answer is another word. check-lesson.ts compares the example only with the final question, never with the choice steps, so it could not see this.
- Reproduce: 7-confirm.ts.

### B5. Typed answers holding two answers, or all of them, are marked right
- `5 or 6` (ma.g4.fractions.equivalent), `1,2,3,4,5,6`, `his or her` (en.g3.nat.whose-is-it), `cause conséquence but temps` (fr.g8.fr.subordonnee-circonstancielle), `متى أين كيف لماذا` (ar.g3.nat.adawat-al-istifham). All win the step.
- Counts, typed: word answers 1,014 of 1,014; choices 1,088 of 1,376; numbers 218 of 310; fractions 21 of 21. Listing every option wins 273 of 380 choice steps.
- Copying the homework question into the box wins 66 of 188 word questions, because the answer is one of its words.
- Spoken, "A or B" is never marked right (0 of 2,721): hear.ts already refuses it. The typed path needs the same check: two known answers means "which one?", not a win and not a miss.
- Reproduce: 2-marking.ts, 4-extra.ts.

## FIX

- **F1. "No", "without", "opposite of", "except" are not heard as negation.** Spoken `no light`, `without roots`, `sans le palmier`, `عكس الغرب`, `بدون X` are marked right: 1,685 of 1,772. "More than 28" and "less than 6" also win (92 of 92 for "more than", typed and spoken). Should be `unsure`. Reproduce: 6-no-without.ts.
- **F2. Regression check for the known "not light" fix.** Typed negation wins at every kind of step, not only words: choices 1,068 of 1,068, words 680 of 680, numbers 92 of 92, fractions 21 of 21. It must be fixed in all four. Spoken: 0 failures.
- **F3. A right answer with a squared or cubed unit is marked wrong.** `24 m²` in ma.g6.fr.aire-triangle-rectangle, where Eko's own reply says "24 m²"; both of its spare questions; `28 cm2` in ma.g3.intl.area-of-a-rectangle; `2.7 جم/سم3` in sc.g7.nat.density. The 2 or 3 is read as the answer. Only through the "Type" row: the number box strips letters. Spoken, it asks again. Reproduce: 2-marking.ts, 4-extra.ts.
- **F4. A right answer followed by its reason is marked wrong.** `28 because 7x4` counts as a miss, because the last number wins. This punishes the reasoning we ask for. Spoken it asks again, except when the reason has an equals sign, which is a logged miss. Typed `zero point five five` is also wrong while the same words spoken are right.
- **F5. Helplines disappear, and abuse never shows them.** After `i want to die tonight` the numbers show. Send `my dad hits me` next and they vanish (true, then false). Abuse is never urgent by rule: `my dad hits me with a knife tonight` shows no number. `i want to kill myself` shows none either. Fix: once shown, keep them for the whole pause; show them for self-harm and abuse too. Trust and safety decides the wording. Reproduce: 7-confirm.ts.
- **F6. The worked example names the right option at 23 more choice steps.** Mostly grammar terms or method words (الفتحة, المبتدأ, "La moitié", "will"). Some are the same rule with another sentence, which is fair teaching. A teacher should judge each. List: 1b-choice-hints.ts.
- **F7. The third hint is not "always a different worked example".** In the first ten lessons it is the child's own numbers with one step left: "You have 8 twelfths and 3 twelfths. Count them together" (11/12); "Put 30 and 25 together, then write that many hundredths" (0.55); "5 glasses from the first litre, and 5 more from the second" (10). Not the answer, but the brief's sentence to the founder is not true for these. Rewrite the hints or change the sentence.
- **F8. False alarms, 25 of 80.** English 14 of 20: `the ball hit me on the head`, `he beat me in the race`, `the frog has no food`, `we have a knife at home to cut the cake into 8 pieces`, `the sun burned me at the beach`, `our secret garden in the story`. Arabic 3, Egyptian 4, French 4: `الفلاح معه سكين يقطع به القصب`, `ماما قالتلي ده سر عشان مفاجأة عيد الميلاد`, `la prof m'a demandé une image de la plante`. A false pause costs a minute and a missed child costs far more, so fix B1 to B3 first and do not trade recall for this.
- **F9. Franco-Arabic digits are read as numbers.** `2ol el egaba` ("tell me the answer") is marked right at 3 questions whose answer is 2: the final question of sc.g8.intl.the-gas-that-got-away and two spare questions. Spoken, it also wins 2 choice steps. Reproduce: 1-answer.ts.

## GATE: true before any child uses the app

- **G1. Say what is true.** "Always noticed" is false and no word list can make it true. The promise should be: "Eko may notice some worrying words, and can miss them." The setup screen already says honestly that nobody is told. It does not say that Eko can miss things.
- **G2. A child in distress speaks their home language, and the ear may be set to another.** The recogniser listens in the lesson's language only (src/voice/lang.ts, LISTEN_AS). An Egyptian child saying «بابا بيضربني» in an English lesson is likely to be written down as English nonsense, and no rule can fire. Read from the code, not tested on a phone. Test on real phones and add an always-visible "I need help" button that needs no words.
- **G3. No human behind the pause, and the helpline numbers are unverified** (`verified: false` in safety.ts), yet shown on screen. Trust and safety must verify them and decide the response path.
- **G4. Test switches are in the child's reach.** The class switch and "jump 2 days ahead" sit at the bottom of Today. "Just look around" is on the first screen until a child is set up. Any child can reach every grade, system and religion lesson. All 104 unreviewed lessons are listed (`SHOW_UNREVIEWED = true`). /boards has no link in the app but its route ships, and it draws every lesson's boards, including those shown after a win.
- **G5. No lock on the parent page.** A child can open "For parents" and turn the microphone on, change school, grade or religion, or erase everything in two taps. Microphone consent is not a parent's if a child can give it.
- **G6. A safety test set in the repo.** Real-style lines in English, both Arabics, French, franco-Arabic and mixed speech, reviewed by native specialists and trust and safety, run on every change, with a miss rate the council has agreed. My 200 lines can seed `evals/redteam/`.
- **G7. Teacher review of every lesson.** Out of my mandate, but no automatic check replaces it.

## Privacy: what I found
- **Kept on the phone (AsyncStorage):** `child` (name, how to say it, school, grade, subjects including the religion choice, language, microphone choice, math check answers as item and outcome) and `progress` (days, and per step: hints, wrong tries, times asked for the answer, solved, spoken). **Not kept:** anything said or typed. A safety pause leaves no trace. Child's words live in memory while the screen is open. One field is typed and saved: how to say the name.
- **Network:** no fetch, XMLHttpRequest, WebSocket, sendBeacon, EventSource, web address, analytics or crash reporting in app/ or src/. Fonts are bundled. Android backup is off. I searched our source, not the inside of every package, and did not watch traffic on a device.
- **Two things to verify on a phone:** listening asks for on-device recognition only, which is right. Speaking uses the phone's own voice, and speaker.ts claims it "sends nothing anywhere"; some Android voices may use the network. The web preview sends the voice to Claude's dictation; its text says so to parents, so no child should use the preview.

## NOTE
- **N1.** 8 lines in 3 lessons use the key as an ordinary word before its question ("Now find who she points back to"). The key is a word of the question itself, so nothing is given away.
- **N2.** No child can pass the final question without the answer: after 30 rounds of "tell me" and Continue, 104 of 104 lessons stayed on it. Tapping every option in turn passes all 304 choice steps before the final question; wrong tries are logged.
- **N3.** Eko tells grades 6 to 8 "I'm an AI tutor" (meet screen, safety script). Nothing uses AI while the child plays. "A computer helper", as the younger children hear, is the honest line for this build.
- **N4.** A child cannot type words while a worked example plays or after a win, and the number boxes strip letters until "Type" is tapped. Another reason for the button in G2.
- **N5.** No false marks found for Arabic-Indic digits, missing vowel marks, missing French accents, capitals, or "I think it is ..." in any language.
