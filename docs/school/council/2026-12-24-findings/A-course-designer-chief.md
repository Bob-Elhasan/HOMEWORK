# Council session A, round 1: Dr. Adel Barakat, Chief Course Designer

Scope: 19 lessons, read in full: international English (7), national English (7), national ICT (5). I worked every question and spare question by hand.

I also read `src/lesson/engine.ts`, `src/lesson/text-answer.ts` and `src/voice/hear.ts` to see how answers are marked. I read the code; I did not run the app or the validator.

**Not checked:** the Ministry books themselves (only the headings in `data/catalog/curricula/national.json`), the lessons on a phone, or voice. Every wording proposed below still has to pass `npm run validate:content` (line length, leak check).

## Summary

- Every final answer key (main questions and spares) is right. All ICT arithmetic and table counts are right.
- 11 of 19 lessons have at least one BLOCKER. All can be fixed by changing lines, plus one engine change. None needs a rewrite.
  - Blocked by their own lines (9): international G4; national English G2, G3, G5, G6, G7, G8; ICT G7, G8.
  - Blocked only by the shared example (2): international G2, ICT G5.
- No BLOCKER (8): international G3, G5, G6, G7, G8; national English G4; ICT G4, G6.
- No lesson is completely clean. The strongest are international G5 and G6 and ICT G6.

Rule I applied for "gives the answer away": BLOCKER if a line says the right answer to the step being asked (or the step just about to be asked). FIX if it only leaves one option standing.

---

## A. Problems that cross lessons

### A1. BLOCKER. The "different example" plays at every step, and says the answer to some of them
Where: `src/lesson/engine.ts`, `giveHint` and `workedExample`. At the third hint of ANY step, and whenever the child asks "show me", the app plays the lesson's one shared example, which was written for the final question. None of my 19 lessons has a `worked_example` on a step, although the engine supports it.

It says the right answer to these steps:

| Lesson | Step | What the example says |
|---|---|---|
| international G2 prefix-un | 1 (what was added?) | "We add un to wrap" |
| national G2 my-family | 1 (who is Adam?) | "Karim's dad has a brother" |
| national G5 how-often | 2 (never) | "The word for that is never" |
| national G5 how-often | 4 (where does it go?) | "we put it before the action" |
| national G6 since-then | 2 (has) | "Youssef is one boy, so has" |
| national G7 if-it-rains | 3 (will) | "the result, with will and the plain verb" |
| national G8 must-be-kept | 2 (be) | "Add be" |
| ICT G5 kalimat-al-murur | 3 (strong password) | «أطول، ونخلط فيها أنواعًا مختلفة» |
| ICT G7 al-miftah-al-asasi | 4 (condition of the key) | «لا يتكرر»، «لا يُترك فارغًا» |
| ICT G8 al-tasayyud | 3 (which part) | «النهاية: win.test» |
| ICT G8 al-tasayyud | 6 (safe action) | «لا نضغط عليه ونبلغ شخصًا كبيرًا» |

In other steps it is simply about something else: ICT G4 steps 1 to 3 (a child stuck on washing hands is shown 2, +3, ×4), ICT G5 steps 5 and 6, ICT G8 steps 1, 2 and 4.

Fix for tonight (one engine rule): on a choice step with no `worked_example` of its own, the third hint is just the spoken hint 3, with no shared example. "Show me" on such a step gives the next hint. Later: write an example for each step that needs one, and make the validator check it.
This probably affects all 92 new lessons. Other members should check their subjects.

### A2. FIX. The writing guide has a loophole
Where: `docs/content/lesson-format.md`, line 173: "a hint may not name the right option unless it names a wrong one too". The hints marked BLOCKER in national English pass the tool because of it ("This is my pen, not your pen"). A child still hears the answer.
Fix: "In a choice step, hint 3 may not contain the right option's key word at all. Hint 2 may not list all the options, or rule out all the wrong ones."

### A3. FIX. A wrong answer that contains the right word is praised
Where: `isRightText` in `src/lesson/text-answer.ts` only asks whether the answer is somewhere in what the child wrote.
- National G4: "more bigger", "more taller", "more faster" are marked right. This is the classic mistake at this level.
- International G7 step 4: typed "Lina's bag" or "Lina's shoulder" is marked right. That is exactly the mistake step 5 warns about.
Fix: before marking right, look for a reply key that CONTAINS the right answer and is in what the child wrote; if found, use that reply. Then add the replies given below for those lessons.

### A4. NOTE. "un" split off by the phone
International G2: a phone may hear "un tied", "un zip", "un fair". Until the small-words fix lands, "un tied" is read as "tied" and gets the wrong-answer reply. After that fix, add "un tied", "un zip", "un fair" to the accepted answers.

---

## B. International English

### G2 `content/international/english/g2/prefix-un.json`
- BLOCKER, step 1: shared example says "un". See A1.
- FIX, step 4 hint 3 and spare 1 hint 3: "did up her coat buttons" is an idiom; the age profile says to avoid idioms in Grade 2. Use: "Nour buttoned her coat. Then she opened all the buttons. Button gets our part in front: unbutton. Now try it with tied." (last word "zip" in the spare)
- FIX, step 3: unlocking is not the same as opening the door, and "Painting the door" is not a real wrong idea. Change the accepted "opening the door" to "opening it with a key"; change the wrong option to "Closing the door".
- NOTE, example beat 3: "add un at the front to undo it" sounds as if it works with every action word (not "unjump"). Suggest: "Un works with some action words, like wrap."
- NOTE: in England un- is Year 1 work (from memory, not looked up). A British-school teacher may find this lesson early for Grade 2.

### G3 `content/international/english/g3/main-idea.json`
No blocker. Key correct (second; spares third and fourth).
- FIX, step 4 "When right": the warm-up asks whether the main idea is always the first line, and nothing ever answers it. Worse, the example and all three hint 3s put it first. Use: "Yes, the second line! It covers the feet, the lashes and the drinking. So the main idea is not always first."
- FIX, step 4: no reply for a child who says "one" or "line one". Add key "line one" with the same reply as "first".
- NOTE, step 4: "the big idea that the others explain" already half answers step 5. Suggest for step 4: "One line is big enough to cover all the others. Counting from the top, which line is it?"
- NOTE, spare 1: only some bees make honey that we eat. Suggest: "Honey bees make honey that people can eat."
- NOTE, step 3: "Swim in the sea" and "Climb trees" are not mistakes any child would make. Suggest "Run faster than other animals".

### G4 `content/international/english/g4/relative-clauses.json`
- BLOCKER, step 2 "When right": "It tells us which girl we mean" is step 5's right answer ("Tells us which girl") and step 3's answer (girl). Use: "Right. We can lift that part out and still have a sentence."
- FIX, step 2 accepted answers: "won the race" counts as right although it leaves out "who", the word the whole lesson is about. Remove it from the accepted list.
- FIX, steps 3 and 5: the main question already says "An extra part tells us more about the girl", so both steps ask the child to repeat it. Replace step 5 with a transfer step: "Here is a new sentence. Which part is the relative clause?" Board: "The boy who lost his bag is sad." Options: "who lost his bag" (right), "The boy", "is sad". Hint 1: "Find the noun first. What comes just after it?" Hint 2: "Lift a part out. Do you still have a whole sentence?" Hint 3: "In The cat that naps all day is ours, the relative clause is that naps all day. Now try the boy." When right: "Yes. It begins with a relative word and tells us about the boy."
- NOTE, the word "extra": in this sentence the clause is needed to know WHICH girl, so a careful teacher may object to "extra". Suggest "a part".
- NOTE, summary: "It begins with a relative word" is not always so ("The cake Mum baked"). Suggest "It often begins".

### G5 `content/international/english/g5/inference.json`
No blocker. Keys sound; the design is good (evidence first, then inference, then naming it).
- FIX, step 4: "stormy" or "a storm" is a fair inference and gets no reply. Add: "A storm could fit. What was falling from the sky to make his hair drip?"
- NOTE, step 4 reply to "wet": "What was coming down" is close to telling. Suggest: "Wet is a good start. But wet is how he looked. What was the weather doing?"
- NOTE: options such as "He is asleep" and "Clean the floor" are too easy for age 10 to 11. A teacher should supply real wrong readings.
- NOTE, board line 3: "He shook his umbrella, but it was torn" is an odd "but". Suggest "He shook his torn umbrella."

### G6 `content/international/english/g6/connotation.json`
No blocker. Keys sound.
- FIX, step 5 hint 2: "One choice is about commas and one about how we say words. Which is left?" hands over the answer. Use: "The word for the plain meaning starts with de. The word we want has the same ending and a different start."
- FIX, step 4 hint 3: aroma and stench are used here for two different smells, so it does not show one thing with two feelings. Use: "The same strong cheese smell can be called an aroma by someone who loves it, and a stench by someone who does not. Now sort the three money words that way."
- NOTE, spare 2 hint 3: "Neither is smart" can be heard as "not clever" in American English. Use "Neither is formal".

### G7 `content/international/english/g7/dangling-modifiers.json`
No blocker. Keys sound.
- FIX, step 4: "the one doing the running must come straight after the comma" is too strong. "As Lina ran to catch the bus, the bag slipped off her shoulder" is also a correct repair. Use: "One way to repair it is to put the runner straight after the comma. Who is that?" Add to step 5 "When right" if length allows: "Another repair is to name her before the comma: As Lina ran."
- FIX, step 4: "Lina's bag" and "Lina's shoulder", typed, are marked right (A3). Add both as reply keys: "That is something Lina has. Name the person only."
- FIX, step 3 hint 2: "Is there an action word? Is anyone asking anything? Then what is left?" rules out both wrong options. Use: "Read the marked words, then say the first noun after the comma. Who seems to be doing the action?"
- FIX, step 4: "she" and "the girl" have no reply. Add: "Right person. Now use her name, so the reader knows who."
- NOTE, summary: "If that noun cannot do the action" does not fit spare 2 ("Tired after the match" has no action). Suggest "If the words do not fit that noun".

### G8 `content/international/english/g8/relevant-evidence.json`
No blocker. Keys sound.
- FIX, both spares: "my uncle drives a green car" and "my bottle has a football on it" are so silly that no thinking is needed, and a Grade 8 child will find them childish. The skill is to reject something true AND on the topic.
  - Spare 1, Seif: "some gardens have walls around them." When right: "Yes, Seif's. Walls around some gardens give no reason for our class to grow one."
  - Spare 2, Karim: "we have PE on two days a week." When right: "Yes, Karim's. The number of PE days does not show why a break is needed."
- NOTE, step 5: "weak evidence" is loose; the point is that it is not relevant. Suggest: "Suppose the walls really are blue. What is still wrong with Adam's reason?"
- NOTE: the lesson treats "reason" and "evidence" as one thing. RI.8.8 keeps them apart. For the teacher to judge.

---

## C. National English (English as a foreign language)

### G2 `content/national/english/g2/my-family.json`
- BLOCKER, step 1 hints 2 and 3: hint 2 "Is Adam a mum, a dad, or a brother?" says the answer; hint 3 rules out both wrong options and is not a different example.
  - Hint 2: "Adam and Sara are two children in one family."
  - Hint 3: "Lina is a girl. Omar and Lina have the same mum and dad. Lina is Omar's sister. Now look at Adam. He is a boy."
- BLOCKER, step 4, wrong answer key: the wrong option "That is my bag" also catches "that is my". A child who says "That is my grandma", which is good English, is marked wrong. Remove "that is my" from that option and add "that is my grandma", "that's my grandma", "it's my grandma", "this is grandma" to the right one.
- BLOCKER, step 3 "When right": "This is my grandma" is the right answer to step 4, said just before it is asked. Use: "Yes, grandma! Your mum's mum and your dad's mum are both grandmas."
- FIX, step 2: "Your mum was a baby once. Who was that baby's mum?" is too hard for a seven-year-old who is new to English, and it jumps from the child's mum to Sara. Use: "This is Mum. Mum has a mum too. Who is at the top?" Hint 1: "Look at the top card." Hint 2: "She is older than Mum. She is not a child." Hint 3: "Karim has a dad. His dad has a dad too. That is Dad's dad. Now look at Mum." When right: "Yes, Mum's mum." (If the board draws the steps left to right, say "first" and not "top".)
- FIX, step 1 "When right": Eko says "This is my brother", as if Adam were Eko's brother. Use: "Yes. Sara says: This is my brother."
- FIX, step 1: remove "his brother" from the accepted answers (Sara is a girl).
- NOTE, warm-up and spares: "your mum", "your dad" can hurt a child who has lost a parent. Prefer Sara's family throughout. Spare 1: "Omar's dad has a dad. Who is he to Omar?" Spare 2: "Lina is a girl. Lina and Omar have the same mum and dad. Who is Lina to Omar?"
- NOTE: an Egyptian child will often say "teta". A warm reply would help: "Yes, that is what we say at home. What is the English word?"

### G3 `content/national/english/g3/whose-is-it.json`
- BLOCKER, step 1 hint 3: "Lina says: This is my pen" says the answer (my). Use: "You have a pen. I talk to you and say: This is your pen. Now Omar talks about his own book. What does Omar say?" Because "his" is an option, a safer ending is: "Now Omar has the book, and Omar is talking."
- BLOCKER, step 3 hint 3: "This is his car" says the answer (his). Use: "You have a car. I talk to you and say: This is your car. But now we talk about Ali, not to Ali. Which word goes with he?"
- FIX, step 4: "hers" has no reply. Add: "Very close. Hers stands alone. Before the word bag we need the shorter word."
- Step 4, spares and example: good. The replies here are the best in this set.

### G4 `content/national/english/g4/compare-animals.json`
No blocker. Keys correct.
- FIX, step 4 and both spares: "more bigger", "more taller", "more faster" are praised as right (A3). Add those keys with: "The ending already does the job. Take away the word more."
- FIX, step 4: no reply for "biger", the mistake step 3 prepares for. Add: "Good ending! Now check the spelling. What happened to the last letter of hot?"
- FIX, step 3 "When right": "In words like hot, thin and big" hands over the spelling just before the child is asked for it. Use: "Yes. In short words like hot and thin, we write the last letter twice."
- FIX, spares: neither "taller" nor "faster" tests the double letter, so half the lesson is never checked again. Change spare 2 to: "Finish the sentence with the word hot in the right form: Summer is ___ than winter." Answer: hotter. Replies: "more hot": "Hot is a short word. It takes an ending, not the word more."; "hottest": "That ending is for three or more. Here we have two."; "hoter": "Good ending! Now look at the last letter of hot."; "hot": "We compare two seasons. What ending does hot need?" Hint 1: "There are two seasons here." Hint 2: "Add the ending for two things. Then check the last letter." Hint 3: "A pencil is thin. We say: A pencil is thinner than a pen. Now do the same with hot." When right: "Yes. Summer is hotter than winter."
- NOTE: the lesson does not say WHEN to double (one short vowel, then one consonant). For the teacher.
- NOTE: "A crocodile is longer than a fish" is not true of every fish. "Longer than a cat" is safe.

### G5 `content/national/english/g5/how-often.json`
- BLOCKER, step 2 hint 3: "it never opens" says the answer. Use: "A shop opens on all seven days. We say it always opens. Ali is different: zero days. Which word is for zero?"
- BLOCKER, step 3 hint 3: "He sometimes has rice" says the answer. Use: "Karim has rice on all seven days. We say he always has rice. Sara walks on some days only. Which word fits?"
- FIX, step 4 hint 3: "the word often sits just before help" is nearly the right option. Use: "Read this: I often help Mum. Find help, then find often. Which one comes first? Now look at our two lines."
- FIX, step 5 hint 3: "the other way round" is an idiom. Use: "Ali eats fish on zero days, so Ali never eats fish. Omar reads on seven days. Which word fits?"
- NOTE, step 4: "Sometimes Sara walks" and "Sara walks to school sometimes" are also correct English. The question is safe because it asks about the two sentences on the board. The teacher may add: "Sometimes can move. Always and never stay before the action word."
- NOTE: with "be" the word comes after (She is always late). Not taught here; keep for the next lesson.

### G6 `content/national/english/g6/since-then.json`
- BLOCKER, step 1 hint 3: "If I say I am here since eight o'clock" is WRONG ENGLISH. It is the exact mistake this lesson exists to correct, and Arabic speakers already make it. Use: "I have been here since eight o'clock. The time begins at eight and goes on while I speak. Now read Nour's line."
- BLOCKER, step 2 hints 2 and 3: "she have, she has or she is" and "My brother has a bike" say the answer, and also mix owning something with the helper verb.
  - Hint 2: "Nour is one person. The helper changes its form for one person."
  - Hint 3: "The verb do changes too: I do, you do, but she does. Now change have in the same way for Nour."
- FIX, title: "Since then until now" is not good English, and Eko reads it aloud in both spares. Use "From then until now" (`guided.topic` and both spare lines).
- FIX, main question accepts "has been to", which is good English but not the verb asked for (visit). Move it to a reply: "Good English! Here, use the verb visit."
- FIX, step 4: the most likely mistake, "visited" alone, has no reply. Add: "Good verb form. Now, which helper comes before it for Nour?" Same for "read" in spare 1 and "played" in spare 2.
- FIX, spare 1: a typed "has red" is accepted. It is right only for the voice, where the two sound the same. If typed, it should get: "Sounds right! Now check the spelling."
- NOTE: the heading is "affirmative, negative and questions"; only the affirmative is taught. "Since" is not in the heading. The teacher should check the book (Term 2, Unit 3).

### G7 `content/national/english/g7/if-it-rains.json`
- BLOCKER, step 3 hint 3: "We say I will visit my aunt tomorrow" says the answer (will). Hint 2 rules out both other options ("Which is left?").
  - Hint 2: "The rain comes first. Staying at home comes after it. Which helper talks about later?"
  - Hint 3: "In Did you sleep well?, did points back to last night. Now find the helper that points to tomorrow."
- FIX, step 2 hint 2: "the verb usually takes an s": in this tense, with it, the verb always does. Use: "After if we use the present simple. With it, the verb takes an s."
- FIX, step 4 and spares: the most likely answer, the bare verb ("stay", "win", "arrive"), has no reply. Add: "Good verb. The result is in the future, so what goes before it?" Put these keys last, so that they do not catch "are staying" or other longer answers.
- FIX, example beat 1: "Here is a smart choice. Hana wants to sleep late" makes no sense (it is not a smart choice), and "sleep late" can mean going to bed late. Use: "Here is another one. Hana may get up late, and the bus comes at seven." Then "If Hana gets up late" and "she will miss the bus."
- NOTE: the heading also has should / shouldn't for advice. Not covered here. The title and code should not suggest it is.

### G8 `content/national/english/g8/must-be-kept.json`
- BLOCKER, step 2 hint 3: "the word after can is not cleaned or your. It is a tiny one" rules out both wrong options, and its sentence shows "be". Use: "In She can swim, the word right after can is swim. Now find the word right after must."
- FIX, step 2: it only asks the child to read the next word. Better: "Look at both lines. Which small word is new in the second line?" Then hint 1: "Cross out the words that are in both lines." Hint 2: "Two words changed. One is an old verb with a new ending. Which one is new?" Hint 3: "In The door is closed, the small word is was added before closed. Now find the small word added on your board."
- FIX, step 1: "What receives the protecting?" is not natural English and is hard for a learner. Use: "Read the first line. What must you protect?" Hint 3: "In Ali opens the door, what does he open? The door. Now look at your sentence."
- FIX, step 4 and spares: "kept", "switched", "sent" without "be" are the most likely mistakes and have no reply. Add: "Good third form. What small word goes between must and it?" ("can" in spare 2)
- NOTE: the summary says "past participle", Eko says "third form". Use the book's term.

---

## D. National ICT (Arabic)

### G4 `content/national/ict/g4/khawarizmiyyat.json`
No blocker. Checked: (4+1)×3=15, 4×3+1=13, (6+2)×2=16, 6×2+2=14, (10-4)×3=18, 10×3-4=26, and the hint examples 20, 11 and 14. All correct.
- FIX, step 1: Eko says an algorithm is «خطوات مرتبة» and the right option begins with «خطوات», so the child only matches a word. Change the option and card to «طريقة عمل العصير»; add it to the accepted answers. When right: «صحيح. طريقة عمل العصير خوارزمية، لأنها أعمال مرتبة توصلنا إلى هدف.»
- FIX, example: it repeats hint 3 (2, +3, ×4), so a stuck child gets the same help twice. Use 3, إضافة 4, الضرب في 2: 7 then 14.
- NOTE, spares hint 3: «نفس الطريقة» should be «بالطريقة نفسها» in standard Arabic.
- NOTE: check whether the book for this grade uses ١٢٣ or 123.

### G5 `content/national/ict/g5/kalimat-al-murur.json`
Keys sound. Telling the child not to use سيف's password because it was shown on the board is very good.
- BLOCKER, step 3: shared example gives the answer. See A1.
- FIX (safety), step 5 "When right": «لكل حساب مهم كلمة مختلفة» lets the child reuse a password on "unimportant" accounts, the opposite of the step. Use: «صحيح. لذلك نختار لكل حساب كلمة مختلفة.» Summary: replace «ولا نكررها في كل الحسابات» with «ولا نستعملها في حساب آخر».
- FIX (safety): nothing tells the child not to say a real password to Eko, and this lesson invites it, aloud. Add to step 3 "When right": «ولا نقول كلمة مرورنا الحقيقية هنا ولا لأي أحد غير ولي الأمر.»
- FIX (safety): a child cannot remember a word like Kt7#mP!2vq and is not told what to do. Add to step 6 "When right": «ويساعدها على حفظ الكلمات في مكان آمن.»
- NOTE: current security guidance puts length first; several unrelated words together can be strong and easier to remember (my professional knowledge, not looked up today). The lesson's mix of letters, numbers and symbols is the usual school rule. The teacher should follow the book, and may add this.

### G6 `content/national/ict/g6/kalimat-al-bahth.json`
No blocker. Counts checked: main 3 (one word: 4 each; at least one: 5; all: 6); spare 1 is 2 (at least one: 4); spare 2 is 4 (one word: 5 each; all: 6). All correct.
- FIX, step 1: Eko asks about «كيف يعاد استعمال الورق القديم» but the right answer is «تدوير الورق». Reusing and recycling are different things, and science lessons teach the difference. Use: «تريد ملك أن تعرف كيف يُصنع ورق جديد من الورق القديم. ما أنسب ما تكتبه في مربع البحث؟»
- FIX, step 1: «جملة طويلة جدًا» is a label, not something a person would type. Use: «أريد أن أعرف كل شيء عن الورق من فضلك».
- FIX, step 3 reply to 4: «إحدى الكلمتين في عمودها» is unclear. Use: «هذا عدد الصفحات التي فيها كلمة واحدة، مثل «تدوير». المطلوب وجود الكلمتين في الصف نفسه.» Same for the reply to 5 in spare 2: «هذا عدد الصفحات التي فيها كلمة واحدة، مثل «مياه». المطلوب الاثنتان معًا.»
- FIX, spare 1: no reply for 3 (counting one column). Add the same idea with «طاقة».
- NOTE, step 4 "When right": an added word can also leave the number as it is. «قد تضيق النتائج» is exact.
- NOTE: hints 3, the example and both spares all use «زراعة القمح». A second example would help a stuck child.

### G7 `content/national/ict/g7/al-miftah-al-asasi.json`
Keys sound. Definition of the primary key (unique, never empty) is right.
- BLOCKER, step 1 hints 2 and 3: «نسجل» and «باسم مشتق من التسجيل» hand over «سجل», and hint 3 also says a column is called «حقلًا», which is step 2's answer.
- The cause is the design: steps 1 and 2 ask the child to guess two technical words that nobody has taught. Thinking cannot produce a term. Teach the words, then ask the child to use them:
  - Step 1 Eko: «في قاعدة البيانات نسمي الصف سجلًا، ونسمي العمود حقلًا. فماذا نسمي بيانات سارة علي كلها؟» Same options.
  - Hint 1: «لنضع إصبعنا على اسم سارة، ونتتبع بياناتها كلها.»
  - Hint 2: «هل تمتد بيانات سارة في صف أم في عمود؟»
  - Hint 3: «في جدول كتب، عنوان كتاب واحد ومؤلفه وسنته تقع كلها في صف واحد. والآن: أين تقع بيانات سارة؟ وماذا نسمي ذلك؟»
  - When right: «صحيح. بيانات طالب واحد كلها تجتمع في سجل واحد.»
  - Step 2 Eko: «والأسماء كلها، من أول الجدول إلى آخره، تقع تحت عنوان واحد هو «الاسم». ماذا نسمي ذلك؟» Existing hints for step 2 can stay.
- BLOCKER, step 4: shared example gives the answer. See A1.
- FIX, step 4 hint 3: the car plate example is the answer to spare 1 (رقم اللوحة). Use: «لكل مواطن رقم قومي لا يشاركه فيه غيره، ولا تصدر البطاقة بلا رقم. والآن: ما الذي نطلبه في قيم المفتاح؟»
- NOTE, step 5 hint 3 and example: brothers and sisters may share a parent's e-mail, and an e-mail can change, so it is a weak model of a key. «رقم العضوية» is safer.
- NOTE, step 6: a plain «لا» is not recognised and the child is asked again. Add «لا» if the matching allows it.

### G8 `content/national/ict/g8/al-tasayyud.json`
Keys sound. Using `.example` and `.test` addresses is careful work: no real site is named.
- BLOCKER (unsafe rule), summary, step 3 Eko and step 5 hint 1: the child is told the domain is what comes before the FIRST slash. Real links start with `https://`, so the first slash is inside `https://` and the rule fails on almost every real link. Teach it whole:
  - Summary: «ونكشف الرابط المزيف بأن نتخطى https:// إن وُجدت، ثم نقرأ اسم النطاق كاملًا حتى أول شرطة مائلة بعدها.»
  - Step 3 Eko: «هذا الرابط يبدأ باسم متجر، لكن المتجر لا يملكه. اسم النطاق يقع بعد https:// وقبل أول شرطة مائلة تليها. فمن أي موضع فيه نعرف المالك؟» Board: `https://shop.example.win.test/login`
  - Step 5 hint 1: «نتخطى https:// إن وُجدت، ثم نقرأ حتى أول شرطة مائلة، ونقارن بالعنوان الرسمي حرفًا حرفًا.»
  - Show at least one spare link with https://.
- BLOCKER, steps 3 and 6: shared example gives the answers. See A1.
- FIX (safety), step 6 "When right": the lesson can leave a child thinking a link that looks right is safe to press. The words shown in a message can hide another address. Use: «صحيح. لا نضغط، ونخبر كبيرًا نثق به. وقد يخفي النص الظاهر رابطًا آخر، لذلك نكتب العنوان المعروف بأنفسنا.»
- FIX (safety): nothing says what to do if the password was already typed. That child is the one most at risk and most afraid. Add, in step 6 or on its own: «ومن كتب كلمة مروره بالفعل يخبر كبيرًا فورًا ويغيرها. الخطأ يحدث لأي أحد.»
- FIX, step 6 hint 2: «لا يفتح الرابط ولا ينشره، ويأتي بمن يساعد» describes the right option. Use: «لنسأل عن كل اختيار: ماذا يحدث لو كان الرابط خداعًا فعلًا؟»
- NOTE, "the end shows the owner": Egyptian addresses often end in three parts (.gov.eg, .com.eg). A child who looks only at the last part could trust a false one. "Compare the WHOLE domain with the official one", as step 5 does, is the safe rule; the teacher should stress it.
- NOTE, steps 4 and 5: the trick depends on seeing 1 and l apart. Check the board font on a real phone, or the question cannot be answered by looking.
