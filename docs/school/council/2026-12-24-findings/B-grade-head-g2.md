# Session B, Grade 2 head (Afaf Mansy): detailed findings

## What I checked, and what I could not
- Read all twelve Grade 2 lessons in /tmp/council/g2/, the Grade 2 to 3 part of docs/school/age-groups.md, docs/school/mission.md, and screens 05 and 06 (neither shows a Grade 2 Arabic lesson).
- Because Grade 2 depends on them, I also read parts of the lesson code: src/lesson/engine.ts, src/lesson/lines.ts, src/ui/LessonScreen.tsx, src/ui/Recap.tsx, and the safety scripts. The app findings come from reading code, not from running it.
- Not checked: how any voice sounds, any real child, the Ministry books, and the facts (Session A).
- My judgement is teaching experience and the age-group guide. The guide itself is working knowledge, not survey data. I cite no research.
- The Arabic and French wordings below are proposals. The Arabic specialist and the subject teachers should confirm them, including every vowel mark.

## Summary
- BLOCKER in a lesson: none. No lesson vetoed. Nothing is frightening enough or unkind enough to hide from the founder.
- I do veto use by any Grade 2 child until the "before a child" list at the end is done.
- Four small wording fixes I would like made before the showing, because they are easy to notice: C1 (the name that sounds like "a sword"), F1 ("une chatte"), E1 (unlocking the door), N1 ("your dad", "your mum").

## A. The app, for every Grade 2 lesson

**A1. Answer choices are shown but never read aloud. FIX, required before any child.**
Where: LessonScreen.tsx, `speak`. It says the question and Eko's line only.
Why: an early reader who needs the buttons is the one who cannot read them. Several questions make no sense without the choices (science "Why did Nour give both plants the same water?").
Fix: in grades 2 and 3, when choices appear, Eko reads them one at a time and each button lights up. Tapping a small speaker on a button repeats it.

**A2. A stuck child has no way past the step. FIX, required before any child.**
Where: engine.ts, `wrong`, after the third hint. The line is kind ("This one is tricky, and that's okay. Ask a grown-up..."), but every later wrong answer brings the same line, and the only way out is the X.
Why: many of our parents are still at work. A child of seven alone at that point feels she failed.
Fix: add one button, "Let's leave this one for later" / «نَتْرُكُ هذا السُّؤالَ لِوَقْتٍ آخَرَ» / « On garde cette question pour plus tard ». Do not give the answer. Save the lesson and end warmly: "You worked hard on this. We will come back to it."

**A3. The same wrong answer gets the same reply for ever. FIX, required before any child.**
Where: engine.ts, `wrong`: a written reply is returned before the hint count moves. A child who says "loose" three times in the prefix lesson hears the same sentence three times and never gets a hint.
Why: our rule is never more than two attempts before a smaller hint.
Fix: use the written reply once. The second time, give the next hint.

**A4. When Eko mishears a word twice, the child must type it. FIX, required before any child.**
Where: lines.ts `misheardAgain`, and LessonScreen.tsx, TypeRow. It affects: light, untied, le palmier, ferme, التين, grandma, الشمس, الصبر, ليشكره.
Why: this age usually cannot type, least of all in Arabic.
Fix: in grades 2 and 3 offer three or four word cards to tap, read aloud, instead of the keyboard.

**A5. The parent report is on the child's own finishing screen. FIX, required before any child.**
Where: Recap.tsx: "Hints used: 5", "Asked for the answer: 2 (not given)", "Worth practising".
Why: it sits under the child's cheer. Some will read it, and older brothers and sisters will read it to them. This age takes it as a bad mark.
Fix: move it to the parents' page. The child sees only what she figured out.

**A6. The safety pause is too long, and in Arabic speaks only to a boy. FIX, required before any child.**
Where: safety.ts, SCRIPTS, g2-3. A frightened child hears seven or more sentences and two questions in one go. "Go to a grown-up near you" could also mean the very person who is hurting her.
Fix, English: "Thank you for telling me. This is not your fault. I am a computer, so I can't get help. Please tell a grown-up you feel safe with. It could be your teacher or your grandma."
Fix, Egyptian Arabic with no boy or girl form: «شكرًا على الكلام ده. ده مهم. الذنب مش ذنبك. أنا كمبيوتر، ومش هقدر أجيب مساعدة. لازم حد كبير بنحس معاه بالأمان يعرف. ممكن المُدرّسة أو تيتة.»
Child protection staff must approve the final words in all three languages. "Not your fault" should stay limited to the cases where the code already uses it.
Checked and good: the line promising that a safety person will read the message is switched off in this build, and the parents' text says plainly that nobody is told. The helpline numbers are still marked "not verified". They must be verified first.

**A7. Eko's stock Arabic lines are stiff. FIX.**
Where: lines.ts, ar. «يمكن استخدام كلمات أخرى، أو الضغط على إجابة» sounds like an instruction leaflet.
Fix for grades 2 and 3:
- notUnderstood: «لَمْ أَفْهَمْ جَيِّدًا. نُجَرِّبُ كَلِمَةً أُخْرى؟»
- noReply: «لا نَسْتَعْجِلُ. أَنا هُنا.»
- outOfHints: «هذا سُؤالٌ صَعْبٌ، وَلا بَأْسَ. نَطْلُبُ المُساعَدَةَ مِنْ شَخْصٍ كَبيرٍ، ثُمَّ نَعودُ إِلَيْهِ.»
- myMistake: «هذا خَطَئي أَنا. نُجَرِّبُ مَرَّةً أُخْرى.»

**A8. Vowel marks are missing on what the child must read. FIX.**
Where: the question and choices of national math and Arabic, almost all of the Christian lesson, and the choices in the Discover and Islamic lessons. Eko's spoken Discover lines are fully marked, but the choices are not, which is backwards.
Fix: full marks on questions, choices and board words for national grades 2 and 3. In the Arabic sun-letter question only, mark the words but leave off the shadda, because it would give the answer away.

**A9. Two questions on screen at once. NOTE.**
The lesson question stays at the top while Eko asks a different one below (screen 05). For Grade 2, show the big question at the start and again at the step that asks it.

**A10. The third hint is long. NOTE.**
On the third miss the child hears the whole worked example and then hint 3, about four or five lines. For Grade 2, use two short beats at most, then the hint.

**A11. «تخمين» is a hard word. NOTE.**
Where: warm-ups in the Arabic lessons. Fix: «سُؤالٌ سَريعٌ أَوَّلًا».

**A12. «أحسنت» depends on boy or girl when spoken. FIX, already known.**
In Grade 2: sabr step 2 and spare 1, ten men step 3. Use «إِجابَةٌ جَميلَةٌ» or «تَفْكيرٌ جَميلٌ».

## B. International lessons (English)

### international/math/g2/hundreds-tens-ones.json
Suits the age after small fixes. Kind and concrete. Five steps, the top of the limit.
- **Step 5. FIX.** "What would happen to the 3 if we took the zero out?" is a "what if" question with no object. Use: "Cover the zero with your finger. Now what does the 3 mean?" Choices: "3 tens", "3 hundreds", "3 ones". If the lesson runs long with real children, drop this step first.
- **Step 3, hint 3. FIX.** The egg box hint is a riddle and does not land. Use: "Omar has no eggs in his box. He writes one digit that means none. Now, how many tens does Karim have?"
- **Warm-up. NOTE.** "Do we still need to show the tens?" is abstract. Use: "Karim has no strips of ten. Can we just forget about the tens?" and swap the two choices to match.

### international/science/g2/what-plants-need.json
Suits the age: four steps, a real story, answers of one or two words.
- **The question. FIX.** Six sentences is a lot to hold by ear. Use: "Nour has two bean plants. She waters both. Plant A is by a sunny window. Plant B is in a dark cupboard. Plant B turns yellow. What is it missing?"
- **Warm-up reply. NOTE.** "Keep that guess in your pocket" is an idiom. Use "Okay, keep that guess. We'll check it."
- **Step 4. NOTE.** Fair testing is a second big idea. Keep it, but let a teacher watch whether children tire here.

### international/english/g2/prefix-un.json
Suits the age after one real fix. Five steps, the top of the limit.
- **E1. Step 3. FIX, please do before the showing.** "Mum locked the door. Now you unlock it" has the child opening a door Mum locked. Use: "Omar locked his toy box. Now he unlocks it. What is he doing?" Choices: "Opening the lock", "Locking it more", "Painting the box". Hint 1: "Think about what a key does when you want the toys."
- **Step 3, hint 2. NOTE.** "Do the reverse of lock": say "do the opposite of lock". Same in the win line.
- **Step 1. FIX.** "un", "py" and "hap" are not things a child can say clearly to a microphone. Show these choices from the start.
- **Step 5. NOTE.** Good, but it is the step to drop if children tire.

## C. French lessons (CE1)

### french/math/g2/centaines-dizaines-unites.json
Suits the age. The clearest of the maths lessons for the ear.
- **Steps 2 and 3. FIX.** "Combien de cubes cela fait-il ?" is a written form. Use: « Ça fait combien de cubes ? » For the question, use: « Combien de cubes a Sara en tout ? »
- **Spare question 2. FIX.** 407 needs the empty tens place, which this lesson never taught. The child meets something new days later and thinks she forgot. Use: « Hana a 4 plaques de 100 cubes, 5 barres de 10 cubes et 2 cubes tout seuls. Combien de cubes a Hana en tout ? » Answer 452 (4*100+5*10+2). Its replies and hints must be rewritten to match. Keep 407 for a lesson about zero.

### french/science/g2/est-ce-vivant.json
Suits the age after wording fixes. Four steps. Dying appears only in the "explain" note, which I did not find shown on a lesson screen. Keep it out of Eko's lines.
- **F1. Step 2. FIX, please do before the showing.** "Une chatte" is correct French but also a vulgar word that older children will laugh at. The question is also too open: a cat can eat and sleep, and a robot cannot, so a right thought is not understood. Use: « Une lapine et un robot. Qui peut avoir des bébés ? » Choices: « La lapine », « Le robot ». Hint 1: « Un robot est fabriqué dans une usine. » Hint 2: « Pense à un animal et à ses petits. » Hint 3: « Une poule pond des œufs, et des poussins en sortent. Un vélo, non. Et ici ? » Win: « Oui. Les êtres vivants peuvent avoir des petits. »
- **Step 1. FIX.** "Qu'est-ce que le chaton a fait, mais pas le jouet ?" is hard to follow. Use: « Voici un chaton et une voiture jouet. Un an passe. Qu'est-ce qui a changé chez le chaton ? »
- **Step 4 hint 2, spare 1 hint 2. FIX.** "Passe les quatre en revue" is a grown-up expression. Use: « Regarde les cartes une par une. »

### french/french/g2/trouver-le-verbe.json
Suits the age. Four short steps and a trick the child can do with two fingers.
- **Warm-up. FIX.** Too much in one sentence. Use: « Le verbe, c'est quoi ? Ce qu'on fait, ou une chose ? »
- **Step 4. FIX.** Two instructions in one. Use: « Reviens à la phrase d'Adam. Dis-la avec « ne » et « pas ». Quel mot est le verbe ? »

## D. National lessons (Primary 2)

### national/math/g2/addition-regrouping.json
Right size and four steps. The Arabic needs work.
- **Step 1. FIX.** «كَمْ آحادًا معنا؟» is not correct Arabic: after «كم» the noun is singular. Use: «مَعَنا 7 مُكَعَّباتٍ وَ5 مُكَعَّباتٍ. كَمْ مُكَعَّبًا مَعَنا؟» Remove «آحادان» from the match list.
- **Step 1, hint 2. FIX.** «نضع 7 في أذهاننا» is a grown-up phrase. Use: «نَبْدَأُ مِنْ 7، ثُمَّ نَعُدُّ 5 أَصابِعَ.»
- **Step 1 board. FIX.** Eko counts cubes but the board is a table of digits. Show 7 cubes and 5 cubes.
- **Step 2. FIX.** «صار معنا 12 من الآحاد. ماذا نفعل بها؟» is vague. Use: «مَعَنا 12 مُكَعَّبًا. هَلْ نَرْبِطُ 10 مِنْها مَعًا، أَمْ نَتْرُكُها؟» Hint 1 «لا تتسع إلا لرقم واحد» becomes «في خانَةِ الآحادِ نَكْتُبُ رَقْمًا واحِدًا فَقَطْ.»
- **Step 4, reply to 312. NOTE.** «هذا عدد كبير جدًا» can sting. Start with «الآحادُ مَحْسوبَةٌ.»
- **Spare questions. FIX.** Bare sums with no picture. Add the tens and ones table used in step 1.
- **Digits. FIX to check.** The app writes 27. I believe Arabic-language Primary books print ٢٧, but I could not check the book. If so, a child is reading digits she may not know yet. Ehab Salama to confirm.

### national/arabic/g2/lam-shamsiya-qamariya.json
Suits the age. It is about sound, so it belongs to a talking tutor. Four steps.
- **Step 3. FIX.** It turns into naming a mark. All three hints describe the mark and none helps a child who has forgotten its name, and the mark is tiny on a phone. Use: «لِنَقُلْ: «الشَّمْس». أَيُّ حَرْفٍ نَسْمَعُهُ قَوِيًّا؟» Choices: «الشّين», «الميم», «السّين». Win: «نَعَمْ. الشّينُ قَوِيَّةٌ، وَفَوْقَها شَدَّةٌ.» Hint 3: «في «النُّور» نَسْمَعُ النّونَ قَوِيَّةً. وَفي «الشَّمْس»؟»
- **Voice. FIX, required before any child.** If the voice says the lam in «الشمس» or «التين», the lesson teaches the opposite. An Arabic teacher must listen to every word.

### national/english/g2/my-family.json
Two fixes needed. It is the weakest fit of the twelve.
- **N1. Spare 1, spare 2, step 2, warm-up. FIX, please do before the showing.** "Your dad has a dad", "She has the same mum and dad as you", "Your mum was a baby once". Some children have lost a parent, or do not live with one. Always use a child in the story. Warm-up: "Can Sara's mum have a mum too?" Spare 1: "Omar's dad has a dad. Who is he to Omar? He is Omar's ..." Spare 2: "Lina is a girl. Omar and Lina have the same mum and dad. Lina is Omar's ..." The replies and boards must change to match.
- **Step 2. FIX.** "Your mum was a baby once. Who was that baby's mum?" is a time puzzle in a foreign language, and the answer "Mum's mum" only repeats the question. Remove it. Three steps are enough.
- **Step 1. FIX.** "Who is Adam to Sara?" is not beginner English. Use: "Adam is a boy. Adam and Sara have the same mum and dad. Adam is Sara's ..."
- **Win lines. FIX.** "Adam is her brother. This is my brother" changes speaker without saying so. Use: "Yes. Sara says: This is my brother." Same for grandma, grandpa and sister.
- **Warm-up reply. FIX.** "Keep that in your head" is an idiom. Use "Okay. Let's look."
- **Step 3 board. NOTE.** Three boxes with an arrow is not a family. A picture of a girl, a mum and an older lady would carry most of the English.

### national/discover/g2/moonlight.json
Lovely idea, best vowel marks of all. The ideas are heavy, and it has the longest lines for this age.
- **Step 1. FIX.** A child alone in a completely dark room is the one moment here that may worry a seven year old. Put a grown-up in it: «لينا وَماما تَلْعَبانِ. أَطْفَأَتا النّورَ. هَلْ نَرى الكُرَةَ البَيْضاءَ في الظَّلامِ؟» Choices: «لا نَراها», «نَعَمْ، لِأَنَّها بَيْضاءُ».
- **«يرتد» and «مصدر ضوء». FIX.** Not words this age uses. «ثُمَّ يَرْتَدُّ إِلى أَعْيُنِنا» becomes «ثُمَّ يَرْجِعُ إِلى أَعْيُنِنا». «مَصْدَرِ ضَوْءٍ كَبيرٍ» becomes «شَيْءٍ كَبيرٍ جِدًّا يُضيءُ».
- **Step 3. FIX.** Too big, and the choices are long. Use: «القَمَرُ كُرَةٌ كَبيرَةٌ مِنَ الصَّخْرِ. هَلْ يَأْتيهِ الضَّوْءُ مِنْ داخِلِهِ أَمْ مِنْ خارِجِهِ؟» Choices: «مِنْ خارِجِهِ», «مِنْ داخِلِهِ».
- **Step 1, hint 3. FIX.** «وَالكُرَةُ في الظَّلامِ مِثْلُهُ أَمْ مُخْتَلِفَةٌ؟» becomes «وَهَلْ نَرى الكُرَةَ في الظَّلامِ؟»
- **Home play. NOTE.** Children will want to try the torch game. Add to the last win line: «نَلْعَبُ لُعْبَةَ الكَشّافِ مَعَ شَخْصٍ كَبيرٍ.» The warning never to look at the sun is right. Keep it.

### national/religion-islamic/g2/sabr.json
A real playground story and a gentle tone. Too long: five steps with long lines. Must wait for the religion teacher.
- **Title. FIX.** «خلق جميل» without marks can be read as "creation" instead of "good manner". Write «خُلُقٌ جَميلٌ».
- **Step 5. FIX.** Abstract, with a long answer. Remove it. Step 4 is the natural end.
- **Step 1, hint 3. FIX.** «لو كان سيف يشرب من الصنبور، لانتظرت سلمى» is a hard conditional. Use: «سَيْفٌ يَشْرَبُ مِنَ الحَنَفِيَّةِ، وَسَلْمى تَنْتَظِرُ. الحَنَفِيَّةُ مَعَ سَيْفٍ الآنَ. وَالأُرْجوحَةُ مَعَ مَنْ؟»
- **Step 2. FIX.** «فما التصرف الجميل من عمر الآن؟» becomes «ماذا يَفْعَلُ عُمَرُ الآنَ؟»
- **"Without getting angry", all through. FIX, for the religion teacher.** A child may learn that feeling cross is bad. Step 3 is better: Omar is a little upset, and finds a way. Where the teacher agrees, say what he does: «انْتَظَرَ بِهُدوءٍ، وَلَمْ يَصْرُخْ وَلَمْ يَدْفَعْ أَحَدًا.»

### national/religion-christian/g2/thanking-ten-men.json
Right length and size, and wisely avoids the frightening detail of the illness. Must wait for the religion teacher.
- **C1. Spare 1. FIX, please do before the showing.** «أَعْطَى عُمَرُ سَيْفًا مِمْحَاةً» sounds like "Omar gave a sword an eraser". Change the name: «أَعْطَى عُمَرُ كَرِيمًا مِمْحَاةً. مَاذَا يَقُولُ كَرِيمٌ لِعُمَرَ؟» Change «سيف» in its hint 3 and win line too.
- **Step 2, hints 2 and 3. FIX, for the religion teacher.** «الرب يسوع أحبهم واستجاب لطلبهم», then a child who asks for water and gets it. A child with a sick parent may conclude: we asked, he is not well, so we are not loved. Hint 2: «لِنَتَذَكَّرْ: كَانُوا مَرْضَى، ثُمَّ حَدَثَ شَيْءٌ جَمِيلٌ.» Hint 3: «كَانَتْ مَلَكُ مَرِيضَةً، ثُمَّ عَادَتْ تَلْعَبُ. وَالرِّجَالُ العَشَرَةُ، مَاذَا حَدَثَ لَهُمْ؟»
- **Step 1. FIX.** It asks the child to recall a story Eko has not told. Tell it first: «كَانَ عَشَرَةُ رِجَالٍ مَرْضَى. رَأَوُا الرَّبَّ يَسُوعَ مِنْ بَعِيدٍ، وَطَلَبُوا مِنْهُ المُسَاعَدَةَ. مَاذَا كَانُوا يُرِيدُونَ؟»
- **Spare 2. FIX.** "How many did not come back?" is subtraction, and turns attention to the nine who did badly. Ask about the one: «رَجَعَ رَجُلٌ وَاحِدٌ إِلَى الرَّبِّ يَسُوعَ. مَاذَا قَالَ لَهُ؟» Answer «شُكْرًا». The religion teacher should confirm it.
- **Warm-up. FIX.** «حين يُشفى إنسان من مرض متعب» is heavy. Use: «كَانَ وَلَدٌ مَرِيضًا، ثُمَّ صَارَ بِصِحَّةٍ جَيِّدَةٍ. بِمَاذَا يَشْعُرُ؟»

## E. What must be true before any Grade 2 child uses it
1. Subject teacher and grade head have read and signed each lesson. Religion lessons also have the religion teacher's signature.
2. A1 to A6 are done, and the helpline numbers are verified.
3. `SHOW_UNREVIEWED` is false and the test switches are gone.
4. Every line has been listened to in the real voice, in all three languages, by a teacher.
5. The first children try it with a parent beside them, with the parent's consent and after the legal sign-off. We watch for the moment the shoulders drop, and shorten there.
