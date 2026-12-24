# Findings: Islamic Religion, national track, grades 2 to 8

Reviewer: hod-islamic (Dr. Ibrahim El-Feky's role, played by an AI). **This is not the human specialist's review and does not replace it.**

## Result

| Lesson | Verdict |
|---|---|
| g2 sabr | Usable after 1 blocker is fixed |
| g3 adl | Usable after 1 blocker is fixed. The soundest of the seven |
| g4 al-itimad-ala-al-nafs | Usable after 4 blockers are fixed |
| g5 al-tawadu | Usable after 2 blockers are fixed |
| g6 khidmat-al-mujtama | Usable after 1 blocker is fixed |
| **g7 al-hilm** | **VETO as written.** It repeats the wording of a well-known hadith. Lifted only after I re-read the reworded file |
| g8 iffat-al-lisan | Usable after 2 blockers are fixed |

**What I checked.** All 698 lines of the reading copy. Also the fields it leaves out, read in the JSON files: objectives, rubrics, `figured_out`, `practise`, misconceptions, `explain_back`. I compared headings with the catalog, and read how the app shows the question, the tag and `explain`.

**What I could not check.** I did not open any Ministry book, run the app or the lesson check, or hear the voice. My proposed Arabic has not been through `npm run check:lesson`. My recognition of hadith wording is from general knowledge, not from a reference collection.

**What is clean in all seven.** No verse is quoted, nothing is said to be the Prophet's words, there are no rulings, no acts of worship, and no comparison of religions or groups. No command or "you" verb is addressed to the child. (The commands and "you" verbs that exist are spoken by one character to another.)

---

## All lessons

### A1. BLOCKER: the main question gives away earlier steps (all seven)
- **Where:** `questions[0].think_prompt`. The app reads it aloud once and keeps it on screen for the whole lesson.
- **Wrong:** it tells the whole story, including the good choices the child is about to be asked for. In g4 it says he used the timetable, then learned the method and tried it himself: those are the right answers to steps 2 and 3. The automatic check only looks for the final key, so it does not see this.
- **Fix:** shorter questions. Each step 4 already retells the story, so nothing is lost.

| Lesson | Steps given away | Proposed question |
|---|---|---|
| g2 | 1, 2 | يريدُ عمر أن يلعبَ على الأرجوحة، ودورُه لم يأتِ بعد. ما اسمُ الخُلُقِ الذي يُعينُه على ذلك من غيرِ غضب؟ |
| g3 | 2 | مريم تقسمُ البسكويتَ على صديقاتِها، وإحداهنَّ أقربُهنَّ إليها. ما اسمُ الخُلُقِ الذي تحتاجُ إليه حتى لا تُظلَمَ واحدة؟ |
| g4 | 2, 3 | زياد قادر على ترتيب حقيبته، فقام بذلك بيديه ولم يتركه لغيره. ماذا نسمي هذا الخلق؟ |
| g5 | 2, 3 | فاز زياد في مسابقة الرسم، ولم ير نفسه فوق أحد من زملائه. ماذا نسمي هذا الخلق؟ |
| g6 | 1, 2 | قدمت مريم وأصحابها من وقتهم وجهدهم لإصلاح حديقة الحي المهملة، ولم ينتظروا مقابلًا. ماذا نسمي هذا العمل؟ |
| g7 | 1, 3 | غضب كريم حين تلفت خريطته، وكان يستطيع أن يرد بقسوة، فاختار الهدوء. ماذا نسمي هذا الخلق؟ |
| g8 | 2, 3 | ينتبه زياد لكلامه، منطوقًا ومكتوبًا، ويترفع عما لا يليق. ماذا نسمي هذا الخلق؟ |

(زياد: see A3.)

### A2. FIX: «أحسنت» said aloud, 14 times
- **Where:** in every lesson, the step 2 `win` and the first spare question's `win`.
- **Wrong:** the voice must say it as to a boy or as to a girl.
- **Fix:** replace «أحسنت.» with «إجابة جميلة.» in all 14 lines.

### A3. FIX: names of prophets used for ordinary children in a religion lesson
- **Where:** يوسف in g2 (worked example), g3 (worked example), g4 and g8; آدم in g3 (one hint), g5 and g7 (spare 2).
- **Wrong:** these are normal children's names and nothing disrespectful is meant. But in this subject a child may take them for the prophets, whose names carry a respectful form. It matters most in g8, because the story of the Prophet Yusuf (peace be upon him) is itself the best-known example of العفة, and in g7 «آدم إنسان حليم».
- **Fix:** use زياد in place of both names in all these lessons, boards and rubrics included.
- **For the specialist:** whether مريم, عمر, علي and سارة also need changing. I would leave them.

### A4. FIX: missing tanween on answer buttons
- **Where:** g3 step 3, g7 steps 2, 3 and 5, g8 step 2.
- **Fix:** دورًا؛ نفسًا عميقًا؛ فورًا؛ معًا؛ دائمًا؛ أبدًا؛ كبيرًا؛ لقبًا؛ وجوهًا.

### A5. NOTE: the child meets almost no religious content
- The sentences such as «من الأخلاق التي يدعو إليها الإسلام» are in `explain`, which I found shown on no screen. What the child hears is a sound character lesson that could belong to any subject.
- The general sentences are correct and undisputed. The specialist should decide whether the child should hear one, and write it. AI writers should not add it.

### A6. NOTE: which book
- g2, g3, g6 and g7 follow Term 2 headings from the 2025/2026 books. g4, g5 and g8 follow Term 1 headings from 2026/2027.
- Our refresh notes say the Ministry reported redeveloping the religion curriculum in November 2026. Recheck the four Term 2 headings when the new books appear, around late January 2027.
- All seven headings match the catalog.

---

## Grade 2: `content/national/religion-islamic/g2/sabr.json`

1. **BLOCKER:** question, see A1.
2. **FIX:** step 4 `win` and `explain` define الصبر only as calm waiting. Patience also covers bearing hardship and keeping at a task, and the unit is «الصبر خُلُق الأنبياء والصالحين».
   - `win`: «ممتاز! من الصبر أن ننتظرَ بهدوءٍ من غيرِ غضب.»
   - `explain`: «من الصبر أن ننتظر ما نريد بهدوء من غير غضب ولا إيذاء لأحد، وهو من الأخلاق الجميلة التي يعلمنا إياها ديننا.»
3. **NOTE:** step 1 can be read straight off the board (مَلَك: على الأُرجوحةِ). Acceptable as a scene-setting step in grade 2.
4. **NOTE:** صابر and صبور describe the person, not the trait. Accepting them is kind at this age. The specialist should confirm.

## Grade 3: `content/national/religion-islamic/g3/adl.json`

1. **BLOCKER:** question, see A1.
2. Otherwise clean. The definition (each one gets their right) is sound, and the reply to «المساواة» separates equality from justice correctly. A2, A3 and A4 apply.

## Grade 4: `content/national/religion-islamic/g4/al-itimad-ala-al-nafs.json`

1. **BLOCKER:** question, see A1.
2. **BLOCKER:** «لا يتكل على أحد» ("relies on no one").
   - **Where:** the question, step 4 (`say`, hint 3, three replies), spare 1 (reply, hints 2 and 3). Also `explain`, the step 4 board («دون اتكال»), spare 1 `figured_out` and its rubric. The same phrase is in g6, spare 2, hint 3.
   - **Wrong:** people are meant, but in an Islamic lesson the unlimited wording can sound opposed to التوكل على الله (تعالى), which the programme teaches as a value. A family or a specialist could fairly object.
   - **Fix:** use «ولا يترك عمله لغيره» throughout (for a girl: «ولا تترك عملها لغيرها»).
     - Step 4 `say`: «رتب زياد حقيبته، وقام بما يقدر عليه، ولم يترك عمله لغيره. ماذا نسمي هذا الخلق؟»
     - Hint 3: «مثال آخر: من يقول الحقيقة نسمي خلقه «الصدق». فماذا نسمي خلق من يقوم بما يقدر عليه ولا يترك عمله لغيره؟»
     - Replies: «... ونبحث عن اسم خلق من يقوم بعمله ولا يتركه لغيره.»
     - Step 4 board note: «لم يتركها لغيره». Spare 1 `figured_out`: «ترتيب السرير كل صباح».
     - `explain`: «... من مهامنا ولا نترك عملنا لغيرنا، ...»
     - g6 spare 2, hint 3: «من يقوم بمهمته ولا يتركها لغيره نسمي ذلك «الاعتماد على النفس». فماذا نسمي اشتراكنا في مهمة واحدة؟»
3. **BLOCKER:** step 5, the answer is on the board. The card reads «غدًا: مهام أكبر» and the right option is «لأنه يتدرب على مهام أكبر».
   - **Fix:** card note «؟». Option: «لأنه يستعد لمهام أكبر». Hint 3 ending: «فماذا يحدث لمن يقوم بمهامه كل يوم؟»
4. **BLOCKER:** spare 2, an accepted answer is in the question. It says «لمن حوله», hint 3 repeats it, and «من حوله» is accepted. Hint 2 says «أناس», close to the accepted «الناس».
   - Question: «كريم قادر على أعماله، لكنه ينتظر أن تُنجز عنه. نكمل: «كريم يعتمد على ...». ما الكلمة المناسبة؟»
   - Board: «كريم يعتمد على ___» (the present «عكس ذلك» refers to nothing the child can see days later).
   - Hint 2: «الكلمة المطلوبة عكس كلمة «النفس».»
   - Hint 3 ending: «وكريم ينتظر أن تُنجز أعماله عنه. فعلى من يعتمد؟»
   - Key: «غيره», with «الغير» accepted (many Arabic teachers object to «الغير»). `win`: «صحيح. كريم يعتمد على غيره، وهذا عكس الاعتماد على النفس.»
5. **FIX:** «سحاب» without a shadda can be read as "clouds". Write «سحّاب الحقيبة» and «السحّاب» in step 3 (`say` and board) and step 5, hint 1.
6. **FIX:** step 1 names the owner in the question («حقيبة يوسف ... مَن صاحب هذه المهمة؟»). Use: «حان وقت ترتيب الحقيبة للغد، والأم مشغولة. مَن صاحب هذه المهمة؟»
7. **NOTE:** the specialist may want one sentence saying that self-reliance goes together with التوكل على الله (تعالى). It should be the specialist's sentence.
8. **NOTE:** the people who might do the boy's task are his mother and sister. Consider «أخيه» in place of «لأخته».

## Grade 5: `content/national/religion-islamic/g5/al-tawadu.json`

1. **BLOCKER:** question, see A1.
2. **BLOCKER:** step 5 asks whether he should hide his joy, but the board says «فرحان بفوزه» and step 4 opened with «فرح آدم بفوزه».
   - Board card: «زياد | فاز في الرسم».
   - Step 4 `say`: «شكر زياد معلمته، وشرح لزميله، وتعلم من سيف، ولم ير نفسه فوق أحد. ماذا نسمي هذا الخلق؟»
3. **FIX:** step 5 `win` starts with «نعم» when the right answer is «لا». Use: «صحيح. الفرح بالنجاح جميل، والمهم ألا نقلل من أحد.»
4. **FIX:** step 1, both halves of the answer are in the spoken line and on the board. Keep the spoken line, and change the cards to «زياد | فاز في الرسم» and «ما ساعده | ؟». Hint 1: «لنتذكر ما قاله زياد عن فوزه.»
5. **FIX:** spare 2 board says "we" see ourselves above people. Use «يرى نفسه فوق الناس = ___».
6. **NOTE:** spare 2 accepts «الغرور», which is close to التكبر but not the same. The specialist decides.
7. The definition is sound: humility is not hiding joy or denying one's ability.

## Grade 6: `content/national/religion-islamic/g6/khidmat-al-mujtama.json`

1. **BLOCKER:** question, see A1.
2. **FIX:** spare 2, hint 3 has the «يتكل على أحد» wording. New text under grade 4, item 2.
3. **FIX:** step 4, hint 3 is hard to follow («بذكر العمل وما نقصده»). Use: «مثال آخر: من يزور مريضًا نسمي عمله «زيارة المريض»، فالاسم يذكر العمل ومن نقدمه له. فماذا نسمي عملًا ننفع به الناس من حولنا؟»
4. **FIX:** spare 2 tests التعاون, not the lesson's skill. Replace it with a second خدمة المجتمع case: «زرع أهل الشارع أشجارًا على الرصيف ليستظل بها المارة، ولم ينتظروا مقابلًا. ماذا نسمي هذا العمل؟» Its key, accepted answers and hints can follow spare 1, with hint 1 as «لنفكر: من ينتفع بهذه الأشجار؟»
5. **FIX:** the child who cannot carry heavy things is the only one without a name («صاحبهم» in the table). Call him عمر in step 3 and the table.
6. **NOTE:** the specialist should confirm that «التطوع» is acceptable as an answer, since it also has a meaning in worship.

## Grade 7: `content/national/religion-islamic/g7/al-hilm.json`: VETO as written

1. **BLOCKER, the reason for the veto:** «يملك نفسه عند الغضب» is the wording of a very well-known hadith about true strength. The warm-up («أيهما يحتاج إلى قوة أكبر وقت الغضب؟», answer: self-control) paraphrases the same hadith. Section 9 allows no hadith in part or in paraphrase, and here it appears unmarked, as if it were Eko's own words.
   - **Where:** warm-up; question; step 4 (`say`, reply to «الصبر», hint 3, `win`, `practise`); spare 1 (question, reply, hints 2 and 3); spare 2 (reply, hint 3, `figured_out`); `explain`, `explain_back`, rubrics and the misconception.
   - **Fix:** describe the trait in our own words. Do not use «يضبط نفسه», because «ضبط النفس» is an accepted answer.
     - Warm-up: «تخمين سريع أولًا: ما الذي ينفعنا أكثر حين نغضب؟» Second option: «أن نتمهل قليلًا».
     - Step 4 `say`: «غضب كريم وكان يستطيع أن يرد بقسوة، لكنه لم يتعجل، وتكلم بهدوء. ماذا نسمي هذا الخلق؟»
     - Reply to «الصبر»: «الصبر قريب جدًا. ونبحث عن اسم أخص لمن يغضب فلا يتعجل الرد، وهو قادر عليه.»
     - Hint 3: «مثال آخر: من يتغلب على خوفه ليقول الحق نسمي خلقه «الشجاعة». فماذا نسمي خلق من يغضب فلا يتعجل الرد؟»
     - `win`: «ممتاز! هذا هو الحِلم: لا نتعجل الرد حين نغضب، ونختار الكلام الحسن.»
     - Step 4 `practise`: «تسمية خلق من لا يتعجل الرد حين يغضب».
     - Spare 1 question ending: «... لكنها لم تتعجل، وردت بهدوء. ماذا نسمي خلقها؟» Reply: «الصبر قريب. ونبحث عن اسم أخص لمن يغضب فلا يتعجل الرد.» Hint 2: «هو خلق من لا يتعجل الرد حين يغضب، مع قدرته عليه.» Hint 3 ending: «فماذا نسمي خلق من يغضب فلا يتعجل الرد؟»
     - Spare 2 reply: «هو هادئ فعلًا. ونبحث عن الصفة المأخوذة من اسم خلق من لا يتعجل الرد حين يغضب.» Hint 3 ending: «فماذا نقول عمن يغضب فلا يتعجل الرد؟» `figured_out`: «وصف من لا يتعجل الرد».
     - `explain`: «الحِلم ألا نتعجل الرد حين نغضب ونحن قادرون عليه، ولا يعني ذلك السكوت على أذى مقصود أو متكرر. وهو من الأخلاق التي يدعو إليها الإسلام.»
     - `explain_back`: «بكلماتنا، ما الفرق بين ألا نتعجل الرد حين نغضب وأن نسكت على الأذى؟»
     - Misconception: «من لا يتعجل الرد حين يغضب ضعيف.» Rubrics: «يلاحظ أن كريم غضب ولم يتعجل الرد.», «يربط التمهل حين الغضب باسم الخلق.», «يصف من لا يتعجل الرد بالصفة المناسبة.»
2. **BLOCKER:** question, see A1.
3. **FIX:** step 1 can mark a right answer wrong. «قصده» is a match for the wrong option, so the very natural «ما كانش قصده» may count as "he meant it". Remove «قصده» there and add «ما كانش قصده» to the right option.
4. **FIX:** without vowels «الحلم» can be read aloud as "the dream". Write «الحِلم» in every spoken line and in `figured_out`.
5. **FIX:** step 5 `win` starts with «نعم» when the right answer is «لا». Use: «صحيح. الهدوء لا يعني تحمل الأذى، فطلب المساعدة من كبير نثق فيه تصرف حكيم.»
6. **FIX (child safety):** the lesson suggests that only repeated harm should be reported. One serious act is enough. Step 5, hint 1: «لنفرق بين خطأ غير مقصود وأذى مقصود أو متكرر.»
7. **NOTE:** the specialist should rule on accepting «كظم الغيظ» as equal to الحلم. The first is holding anger in, and many teachers treat the second as a wider, settled character. It is also a Qur'anic expression, though used here only as an ordinary name for the trait.
8. **NOTE:** «الحليم» is taught in this same unit as a name of God (heading RI7-T2-U1-L1). Remove it from the accepted answers of spare 2 and keep «حليم».
9. The distinctions from الصبر and العفو are otherwise sound. «ترك المؤاخذة على الخطأ» would be more exact for العفو than «نترك العقاب».

## Grade 8: `content/national/religion-islamic/g8/iffat-al-lisan.json`

1. **BLOCKER:** question, see A1.
2. **BLOCKER:** step 5, the answer is on the board. It shows «هل يؤذي؟» and the answer is «حين يؤذي من نمزح معه». Use cards: «كنت أمزح | ؟».
3. **FIX:** `explain` says «ويعلمنا القرآن الكريم والسنة النبوية حسن القول». It is true and general, but it attributes a teaching to the Sunnah, which section 9 avoids. It is not shown in the app, so not a blocker. Use «وهو من الأخلاق التي يدعو إليها الإسلام.»
4. **FIX:** «أمانة اليد» is not a phrase I recognise as established Arabic (step 4 hint 3, spare 1 hint 3). Use: «من لا يأخذ ما ليس له نسمي خلقه «نظافة اليد».» The rest of each hint stays.
5. **FIX:** «العفة» alone is accepted as the full answer (question and spare 1), but it is a much wider virtue. Remove it from `accept` and add a reply: «هذه كلمة من الاسم فعلًا، ومعناها أوسع. فما الاسم الكامل حين تكون في الكلام؟»
6. **FIX:** step 4 `say`, «ناطقًا أو كاتبًا» should be «نطقًا أو كتابةً».
7. **NOTE:** step 4, hints 1 and 2 together come close to building the answer. Hint 2 also relies on the child remembering the unit title. The specialist may prefer to drop «وتأتي في اسم وحدتنا «... والسماحة»».
8. **NOTE:** step 2 could also mention telling a trusted adult. The worked example already does.

### The writer's question: are the grade 8 headings from the current Ministry book?
**Yes for Term 1, on our records.** The catalog cites the 2026/2027 Preparatory 2 Term 1 student book (`Islamic_religion_prep2_t1.pdf`, contents on page 4, checked 2026-12-23). The stored scan of that page contains «العفة», «القيم والأخلاق» and «المسلم عفيف اللسان» in the right order. I did not open the book, so a person should compare page 4 once.

There is no published link for the Term 2 book. My own role sheet still says there is no grade 8 book in the catalog. It is out of date and should be corrected.

---

## Order of work
1. g7: reword or hide.
2. The seven main questions (A1).
3. The remaining blockers: g4 items 2, 3 and 4; g5 item 2; g8 item 2.
4. Run the lesson check on every changed file, then I re-read all seven.
5. The FIX items, before the human specialist's review.
