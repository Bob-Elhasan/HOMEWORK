# Findings: Arabic (Dr. Fathy Abdel-Aziz, Head of Department)

## What I did, and what I could not do
- Read all seven lessons, grades 2 to 8, and worked every main question, step and spare question (7 main, 14 spare).
- Read `src/lesson/lines.ts` (Arabic), `src/lib/words/ar.ts`, and the answer matching code (`text-answer.ts`, `engine.ts`). I read the code; I did not run it.
- I had the Ministry headings (`national.json`), not the book pages. Anything about the book's own wording is a NOTE.
- I did not listen to the voice.

## Result
- **Every answer key is right. I found no wrong grammar or spelling fact. No veto.**
- No hint or reply gives the final answer away, and every lesson's stuck example is a different case.
- BLOCKER for tonight: none in the seven lessons. BLOCKER before any child uses it: 1 (S1, the Arabic safety script).

---

## 1. Lessons

### Grade 2, `content/national/arabic/g2/lam-shamsiya-qamariya.json`
Keys checked: التين (right), الولد (right), الرمان (right). Fits AR2-T1-U2-L2-S.

- **2.1 FIX. Step 3 (`shadda`), question.** The sheen in «الشَّمْس» carries a shadda AND a fatha. "ما العلامة التي فوقه؟" has two true answers, and a child who types «الفتحة» is told «لم أفهم ذلك».
  - Fix: `فوق الشين في «الشَّمْس» فتحة، ومعها علامة أخرى. ما هي؟`
- **2.2 FIX. Whole lesson, vowel marks.** Eko's lines and most cards have no vowel marks. A Primary 2 child needs them, at least on the words being read. Put marks on the cards, without the shadda, which would show the answer:
  - Step 4: `البَاب`، `التِين`، `الكِتَاب`
  - Spare 1: `الشَمس`، `الوَلَد`، `الدِيك`
  - Spare 2: `القَمَر`، `المَوز`، `الرُمَّان` (keep only the shadda on the meem, never on the raa)
  - Human teacher to confirm that leaving out the shadda on the card is acceptable.
- **2.3 NOTE. Voice.** The lesson depends on the voice saying «التِّين» without the lam and «البَاب» with it. Someone must listen to every word on a phone.

### Grade 3, `content/national/arabic/g3/adawat-al-istifham.json`
Keys checked: لماذا (right), من (right), هل (right).

- **3.1 FIX. Step 4, a correct answer marked wrong.** «لِمَ» is correct Arabic for asking about a reason. Typed, it gets «ليس تمامًا».
  - Fix: add a reply for `لم`: `«لِمَ» تسأل عن السبب أيضًا، وهذا صحيح. نبحث هنا عن الأداة الأطول التي لها المعنى نفسه.`
  - Do not add `لم` to `accept`: the leak guard would then block stock lines such as «لم أفهم ذلك».
- **3.2 FIX. Coverage.** The heading is (من – ما – هل – لماذا). «ما» is not taught. It appears only inside Step 3, hint 3. Either add a step, or say the lesson covers part of the heading.
  - Suggested step: board `___ سَقَى كَرِيمٌ؟ | سَقَى النَّبْتَةَ.` with `الإجابة هنا اسم شيء، لا اسم إنسان. فما الأداة المناسبة؟` The teacher decides between «ما» and «ماذا» here, since before a verb «ماذا» is more usual. A safer sentence for «ما» is `___ هَذَا؟ | هَذَا كِتَابٌ.`
- **3.3 FIX. Spare question 1, key «من» collides with the preposition «من».** The leak guard matches whole words without vowel marks. The stock line `outOfHints` («من الأفضل طلب المساعدة من شخص كبير») therefore counts as giving the answer away and is swapped for `safeLine`, so a stuck child is never sent to a grown-up. Also, a typed «من أين» is marked right.
  - Fix: the engineers exempt stock lines from the guard. See also S2.
- **3.4 FIX. Step 4, missing reply for «ماذا»**, a likely wrong answer.
  - Add: `«ماذا» نسأل بها عن الشيء أو الفعل، ونحن نبحث عن السبب.` Check that this reply passes the leak check.
- **3.5 FIX. Stuck example, line 3.** `نفكر أولًا في ما نريد` becomes `نفكر أولًا فيما نريد أن نعرفه، ثم نختار الأداة التي تناسبه.`
- **3.6 NOTE. Spare question 2.** The hamza («أَشَرِبَتِ القِطَّةُ اللَّبَنَ؟») is also correct. It is outside this heading, so a grade 3 child is unlikely to offer it.

### Grade 4, `content/national/arabic/g4/mubtada-khabar.json`
Keys checked: واسعة (right), الشارع (right), صافية (right). Fits AR4-T1-U2-L3-G.

- **4.1 FIX. «أحسنت» twice (house rule).**
  - Step 2, win: `إجابة صحيحة. «الحديقة» هي المبتدأ.`
  - Spare 2, win: `إجابة رائعة. الخبر هو «صافية»، لأنه يخبرنا عن السماء.`
- **4.2 FIX. `explain_back` (house rule).** `بكلماتك، ما الفرق بين المبتدأ والخبر؟` becomes `بكلماتنا، ما الفرق بين المبتدأ والخبر؟` (as grades 5, 7 and 8 already do).
- **4.3 FIX. «تتم المعنى» can be misread as «تَتِمّ».** Add marks so that eye and voice get it right:
  - `explain`: `... والكلمة التي تخبرنا عنه وتُتِمُّ المعنى هي الخبر.`
  - Step 4 hint 1 and spare 2 hint 1: `الخبر هو الكلمة التي تُتِمُّ المعنى.`
  - Step 5, win: `تمام. الخبر يخبرنا عن المبتدأ ويُتِمُّ معنى الجملة.`
- **4.4 NOTE.** The lesson never says that both parts are مرفوع, although the endings are on the board. The teacher decides whether the book asks for it here.
- **4.5 NOTE. Step 5, hint 2.** `بدون هذه الكلمة` reads better as `من دون هذه الكلمة`.

### Grade 5, `content/national/arabic/g5/al-mafool-bih.json`
Keys checked: وردة (right), اللبن (right), شجرة (right). The endings of عُمَرُ، آدَمُ، مَلَكُ (no tanween) are right. Fits AR5-T1-U1-L2-G.

- **5.1 FIX. Step 4, hint 2.** `الفعل هو القطف` is loose: the verb is «قطف», and «القطف» is the event. Step 1 taught the verb correctly, so this confuses.
  - Fix: `الحدث هو القطف، والذي قطف هو عمر. فعلى أي شيء وقع القطف؟`
- **5.2 FIX. Step 5, hint 3.** «البَابَ» has two baas, both with a fatha. `على الباء` is unclear.
  - Fix: `في «البَابَ» فوق الباء الأخيرة شرطة صغيرة، وهي علامة نصبه. وما الحركة المشابهة على «وردةً»؟`
- **5.3 FIX. Step 3, board.** `وقع على ماذا؟` is weak Arabic. Fix: `على أي شيء وقع الفعل؟`
- **5.4 FIX. Step 5, hint 2.** `هذان الخطان تنوين لأي حركة؟` becomes `هذان الخطان تنوين. فهل هو تنوين فتح أم ضم أم كسر؟`
- **5.5 NOTE.** The fatha is the sign here, not for every مفعول به. The Step 5 wording is safe («علامة نصبه في وردةً»); the teacher should keep that limit.

### Grade 6, `content/national/arabic/g6/hamza-mutawassita.json`
Keys checked: الياء for سُئِلَ (right), الألف for فَأْر (right), الياء for بِئْر (right). The order of strength is right, and «في الغالب» honestly leaves room for exceptions.

- **6.1 FIX. Main question uses grammar not yet taught.** «الفعل المبني للمجهول» first appears in our Ministry headings in Preparatory 1, Term 2 (AR7-T2-U1-L3-G).
  - Fix: `نريد كتابة فعل نسمع فيه سينًا مضمومة، ثم همزة مكسورة، ثم لامًا مفتوحة. على أي حرف نكتب الهمزة؟`
  - Step 4, win, add the meaning: `ممتاز! الكسرة تناسبها الياء، فنكتب الهمزة على نبرة: «سُئِلَ»، كما في «سُئِلَ عُمَرُ عن اسمه».` Shorten if the line limit requires it.
- **6.2 FIX. Agreement is inconsistent.** Elsewhere the lesson says «الواو تناسب». Change `يناسبها الواو` to `تناسبها الواو` in Step 4 hint 3, and in line 3 of the stuck example and its board note.
- **6.3 FIX. Step 3 asks for a rule that nothing in the lesson shows.** The hints only say that one of the two is stronger, so the child guesses. Hint 3 should let the child discover it from a word.
  - Fix, hint 3: `في «يُهَنِّئُون» قبل الهمزة كسرة، وعلى الهمزة ضمة. صورة الهمزة في الكلمة تناسب أي الحركتين؟`
- **6.4 FIX. Step 4 and spare 2, typed answer «ئ».** One letter is treated as a slip, so a right answer gets «لم أفهم ذلك». The engineers should accept it for this question.
- **6.5 FIX. Spare 2 has no reply for «السطر»** (the main question and spare 1 do).
  - Add: `هنا حركة قبل الهمزة أقوى من السكون، ولها حرف يناسبها.`
- **6.6 NOTE. Step 5, third option.** `لأن السين قبلها دائمًا` is unclear. Better: `لأن الحرف الذي قبلها سين`.
- **6.7 NOTE. Order in the book.** Hamza on alif is Unit 1, on yaa Unit 2 (this lesson), on waw Unit 3. The stuck example «مُؤْمِن» is therefore a case taught later. The teacher should also check whether the book teaches strength of vowels or lists separate cases.

### Grade 7, `content/national/arabic/g7/naib-al-fail.json`
Keys checked: الباب (right), اللبن (right), الخشب (right). فُتِحَ، كُتِبَ، شُرِبَ، قُطِعَ are all right.

- **7.1 FIX. Passive verbs without marks, in the lesson about the passive.** «حذف» and «يضم» can be read as active.
  - Step 4 reply: `«الحارس» حُذِفَ من الجملة الثانية. نبحث عن الاسم الذي بقي وأخذ مكانه.`
  - Spare 1 reply: `«الطفل» حُذِفَ من الجملة الثانية. نبحث عن الاسم الذي أخذ مكانه.`
  - Spare 2 reply: `«النجار» حُذِفَ من الجملة الثانية. نبحث عن الاسم الذي أخذ مكانه.`
  - `explain`: `والفعل الماضي المبني للمجهول يُضَمُّ أوله ويُكسَرُ ما قبل آخره.`
- **7.2 FIX. Coverage.** AR7-T2-U1-L3-G is the active and passive verb. The lesson teaches the past only. The present (يُفْتَحُ: first letter with damma, the letter before the last with fatha) is missing. Say that the lesson covers part of the heading, or plan a second lesson.
- **7.3 NOTE.** The نائب فاعل is not always a former مفعول به (it can be a prepositional phrase or a masdar). The simple rule is fine at this stage if the book gives it this way.

### Grade 8, `content/national/arabic/g8/at-tamyiz.json`
Keys checked: لبنًا (right, ملفوظ), تمرًا (right, ملفوظ), خبرةً (right, ملحوظ). Step 5 rightly limits the ruling to «كما ضبطت في هذه الجملة». Fits AR8-T2-U1-L3-G.

- **8.1 FIX. Spare 1 has no reply for the likeliest wrong answer**, the measure word.
  - Add for `كيلوجراما` and `كيلوجرام`: `هذه هي الكلمة المبهمة نفسها. نبحث عن الاسم الذي وضحها.`
- **8.2 FIX. Step 3, the reply for `كوبا` does not catch «كوب»** typed without the ending. Add the same reply for `كوب`.
- **8.3 NOTE.** `explain` lists weight, volume and area. Number (العدد) is also تمييز ملفوظ, but the book gives it its own lesson (AR8-T2-U2-L2-G). The metre in the example is a length: the teacher checks which group the book puts it in.
- **8.4 NOTE.** Confirm that the book uses the terms «ملفوظ» and «ملحوظ».

### All seven lessons
- **A1 FIX (engine). Typing the whole sentence is marked right.** `isRightText` only checks that the answer is somewhere in the text. Typing «الحديقة واسعة» for the khabar, or «الباب التين الكتاب» in grade 2, wins with praise. That proves nothing to a parent. The spoken path already treats a mix of right and known wrong words as unclear; typing should do the same.
- **A2 FIX. The naming step is answered on screen.** In grade 4 step 2, grade 5 step 3, grade 7 step 3 and grade 8 step 2 Eko asks for a term already printed in the main question or title. It is not the final answer, but it is not thinking either. Ask for the meaning. Example, grade 7: `في «فُتِحَ البَابُ»، هل الباب هو الذي فتح، أم وقع عليه الفتح؟`
- **A3 FIX. «ممتاز!» at the final win of all seven.** In Egypt a girl is told «ممتازة». Use `إجابة ممتازة!`

---

## 2. Praise: replacing «أحسنت»
Read with a full stop, «أحسنتْ» can end in sukun for a boy or a girl, but teachers and voices usually say أحسنتَ or أحسنتِ. Replace it everywhere.
- For a right answer: `إجابة صحيحة.` / `إجابة رائعة.` / `هذا صحيح.`
- For reasoning: `تفكير سليم.` / `ملاحظة دقيقة.`
- **FIX.** My search of `content/` finds 55 uses in 30 files: Arabic 2, ICT 10, science 10, social studies 10, Islamic religion 14, Christian religion 9.

---

## 3. Stock lines, `src/lesson/lines.ts` (Arabic)
No line shows the child's gender.

- **L1 FIX. `refusals[2]`** `لنحلّها معًا خطوة بخطوة.` «ها» refers to nothing (السؤال is masculine), and what follows is a different example, not the child's question. Fix: `لننظر معًا إلى مثال آخر.`
- **L2 FIX. `refusals[0]` and `[1]`** say «إشارة» while the button says «تلميح». Fix: `الحل أقرب مما يبدو، وهذا تلميح يساعد.` and `أظن أن الحل قريب. هذا تلميح أكبر.`
- **L3 FIX. `notQuite`** `ليس تمامًا.` is a word-for-word translation from English. Fix: `لم نصل بعد.`
- **L4 FIX. `noReply`** `أنا هنا عند الاستعداد` is stiff. Fix: `لا داعي للعجلة. أنا هنا، ويمكن الكلام في أي وقت، أو الضغط على إجابة.`
- **L5 FIX. `myMistake`** `يمكن قولها` has no clear reference. Fix: `هذا خطئي أنا. لن تُحسب تلك المحاولة. يمكن قول الإجابة مرة أخرى، أو الضغط عليها.`
- **L6 NOTE. `misheard.fraction`** uses «نصف» as its example. In a lesson whose answer is one half, this would say the answer unless the leak guard catches it. Mathematics should check. A rarer example is safer: `«ثلاثة أسباع»`.
- The other lines are clean.

---

## 4. App words, `src/lib/words/ar.ts`

### House rule (gender)
An attached «ك» at a pause can be read with sukun, but in the middle of a sentence a voice must choose كَ or كِ.
- **W1 FIX. `meet.say.hello` and `helloOlder`:** `هل اسمك {{name}}؟` must be spoken as اسمُكَ or اسمُكِ. Fix the ending of both: `الاسم المكتوب هنا هو {{name}}. هل هذا صحيح؟` (the button «نعم، هذا اسمي» still fits).
- **W2 FIX. `meet.say.privacy`:** `فإذا كان أحد يؤذيك`. Fix: `كلمة سريعة عن الخصوصية. الأسرة ترى ما تعلّمناه، ولا ترى الكلام الذي يدور بيننا. أنا برنامج كمبيوتر، ولا أستطيع أن أجلب المساعدة. إذا آذانا أحد، أو أخافنا شيء، فلنخبر شخصًا كبيرًا نثق به، فهو يستطيع المساعدة.`
- **W3 FIX. `meet.say.privacyOlder`:** same problem. Fix the second half: `إذا آذانا أحد، أو كان هناك خطر، فلا أستطيع أن أجلب المساعدة. الأفضل إخبار شخص بالغ موثوق به، وليس شرطًا أن يكون أحد الوالدين.`
- **W4 FIX. `lesson.check`:** `تحقّق` reads as a command to a boy. Fix: `فحص الإجابة`.
- **W5 FIX. `app.tagline`:** `التفكير عليك` addresses the child, and sounds like a burden. Fix: `نفكر بأنفسنا، وإيكو يساعد في الوصول.`
- **W6 FIX. `recap.title`:** `الحل من تفكيرك`. Fix: `وصلنا إلى الحل بالتفكير`.
- **W7 NOTE. `subject.discover`:** `اكتشف` is a masculine command, but it is the subject's official name. Keep it.
- **W8 NOTE. `parents.privacy`:** `مما يقوله الطفل أو يكتبه` is the general masculine, said to parents. Neutral: `ولا يُحفظ شيء مما يُقال أو يُكتب.`

### Correctness and natural Arabic
- **W9 FIX. `setup.grade.title`:** `ما صف {{name}}؟` is awkward. Fix: `ما الصف الدراسي لـ {{name}}؟`
- **W10 FIX. `setup.grade.body`:** `يحدد هذا الموضوعات والدروس` misreads as "this the topics". Fix: `بناءً على الصف نختار الموضوعات والدروس التي تظهر أولًا.`
- **W11 FIX. `setup.who.testBuild`:** `ما يدعو للقلق` becomes `ما يدعو إلى القلق`.
- **W12 FIX. `setup.lookAroundWhy`:** `Grade 5` in an Arabic sentence. If the screens allow it: `في الصف الخامس`.
- **W13 NOTE. `setup.subjects.title`:** `أي المواد؟` reads better as `ما المواد المطلوبة؟`
- **W14 NOTE. `setup.subjects.neither`:** `بدون` is clipped. Better: `دون تربية دينية`.
- **W15 NOTE. `home.rowOpen`:** `قيد الحل` reads better as `لم يكتمل بعد`.
- **W16 NOTE. `parents.startWhy`:** `اليومين التاليين من اللعب` reads better as `اليومين التاليين من الاستخدام`.
- **W17 NOTE (for the council, not language). `helloOlder` and `privacyOlder`** say Eko is AI («برنامج ذكاء اصطناعي»). The brief says no AI runs while the child plays. Is the sentence true in this build?
- The other keys are clean.

---

## 5. Outside my list, but serious
- **S1 BLOCKER before any child uses it (already known; here is a fix). `supabase/functions/_shared/tutor/safety.ts`, Arabic scripts, lines 237 to 267.** They address the child as a boy («إنت كنت شجاع»، «روح»، «تحب»). A girl reporting harm must not be spoken to as a boy. The founder may see it tonight if he tests it, so he should be told. Proposed neutral wording, all bands, for the child safety lead to approve:
  - acknowledge: `شكرًا على هذا الكلام. إنه مهم.`
  - notYourFault: `هذا ليس ذنبك. والكلام عنه هو التصرف الصحيح.` (at the stop, «ذنبَكْ» is the same for a boy and a girl)
  - honest: `أنا برنامج كمبيوتر، والشخص الكبير يستطيع المساعدة في هذا أفضل مني.`
  - check: `هل المكان آمن الآن؟` For grades 2 and 3: `هل يوجد شخص كبير قريب الآن؟`
  - trusted: `الأفضل إخبار شخص كبير موثوق به، مثل معلمة أو معلم، أو أحد الأقارب، أو الأخصائي الاجتماعي في المدرسة.`
  - stay: `لا داعي للدرس الآن. يمكن أن نتوقف، أو نبقى هنا قليلًا.`
  - urgent: `الأهم الآن هو الذهاب إلى شخص كبير قريب. والأرقام على الشاشة تستطيع المساعدة أيضًا.`
  - paused: `نتوقف هنا اليوم. الكلام عن هذا شجاعة.`
  - The `secret` lines also need rewriting, but only once it is settled who really reads the messages.
  - Whether to use standard Arabic or a warm neutral dialect is the child safety lead's decision.
- **S2 FIX, urgent (engine). The leak guard also runs on the safety reply.** In `engine.ts`, `answerText` sends the safety script through `reply()`, which swaps any line containing the answer word for `safeLine`. If a script contains the current answer as a word, in any language, a child in danger would hear «ما أول خطوة صغيرة يمكن تجربتها؟» I found no such clash in the seven Arabic lessons with today's scripts, and did not check the other 97 lessons. Safety replies must bypass the guard.

---

## Order of work I propose
1. Before tonight, if time allows: 2.1, 3.1, 4.1, 4.2, 5.1, 5.2, 6.1, 7.1, L1, W1 to W4, S2.
2. Before the human teachers' review: all other FIX items.
3. For the human teachers: every NOTE, with the book open.
