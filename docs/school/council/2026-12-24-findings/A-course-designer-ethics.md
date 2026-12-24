# Session A findings: Dr. Inas Ghoneim, ethics and integrity

## What I read
- In full, as reading copies: 14 religion lessons (7 Islamic, 7 Christian), 5 ICT lessons, 5 national social studies lessons (my choice of ordinary packet).
- In full, as a lesson file: `content/national/english/g2/my-family.json`, after a word search of all lesson files for Eko claiming a family.
- The app code that decides which lessons are listed, the stock lines, the safety pause, the end-of-lesson words, and four screenshots.

## What I could not check
- I am not a religion teacher. Points about scripture and doctrine below are questions for a qualified specialist of that faith.
- The Ministry books. We only have headings.
- The app running, or how any line sounds aloud.
- The other packets. The habits in "Patterns" below probably occur there too.
- My proposed wordings have not been run through `npm run check:lesson`. An Arabic language specialist should read them.

Severity: BLOCKER = fix or pull before the founder sees it. FIX = before a human teacher's review. NOTE = for the human reviewer.

---

## BLOCKERS

### B1. Eko asserts that Jesus loved the men and granted their request, and links love to being healed
- File: `content/national/religion-christian/g2/thanking-ten-men.json`, step 2, hints 2 and 3.
- Hint 2 now: «الرب يسوع أحبهم واستجاب لطلبهم. كيف صارت صحتهم؟» Hint 3 now: Adam asked for water and got it, so the men who asked for health...
- Wrong: Eko states belief in its own voice (section 9 forbids it). It also teaches a 7-year-old "loved and asked, so healed". A child whose mother or brother is ill and not getting better hears the opposite about them.
- Fix, hint 2: «في أول القصة كانوا مرضى. هل بقوا كما كانوا، أم تغيرت صحتهم؟»
- Fix, hint 3: «تعب كريم من الحمى أيامًا، ثم ذهبت الحمى وعاد إلى اللعب. والآن: ماذا حدث للرجال المرضى في قصتنا؟»

### B2. Eko says "God's people" as fact
- File: `content/national/religion-christian/g3/david-and-jonathan.json`, step 1, hint 1: «هو أول ملك على شعب الله في ذلك الزمان، قبل داود.»
- Wrong: a doctrinal title spoken as plain fact by Eko, and one that can be heard politically in Egypt. The lesson does not need it.
- Smallest fix: «كان ملكًا في ذلك الزمان، قبل داود.»
- Better fix: rewrite the whole step, see F1.

### B3. Eko claims a grandfather, a mother and a home
- File: `content/national/religion-christian/g4/welcoming-elisha.json`, step 1, hint 3: «حين يزور جدي بيتنا ظهرًا، تعد أمي المائدة.»
- Wrong: false. Eko tells children it is a computer helper, and the council settled this on 25 November (checklist H2). It also assumes the mother cooks.
- Fix: «حين زار الجد بيت مريم ظهرًا، أعدت الأسرة المائدة. فماذا قدمت المرأة لأليشع؟»
- Same file, step 2, hint 3 («ابن خالتنا عندنا»). Fix: «حين يبيت ابن خالة مريم عندها، ترتب له الأسرة فراشًا ومخدة. لماذا؟ والآن: لماذا أعدت المرأة الغرفة؟»

### B4. The same false claim in an English lesson
- File: `content/national/english/g2/my-family.json`, step 4 (`this-is`), hint 3: "I show you a photo of my dad. I say: This is my dad. Now help Sara."
- Fix: "Omar shows a photo of his dad. He says: This is my dad. Now help Sara."

### B5. The switch meant to hide unreviewed lessons hides only the religion lessons
- File: `src/lesson/tracks.ts`, `isListed`. It hides a lesson only if it has `review_needed`. I searched every lesson file: only the 14 religion lessons have it. The lesson's `status: draft` is never looked at.
- So with `SHOW_UNREVIEWED = false`, every other unreviewed draft would still be shown to children. The council brief says the switch covers all of them. It does not.
- This does not harm anyone tonight, because the founder's build shows everything on purpose. It is a blocker for any build a child uses, and the founder must not be told the gate works.
- Fix: list a lesson only when a recorded human sign-off exists, whatever the subject. As a minimum, `showUnreviewed || (lesson.status === 'published' && !lesson.review_needed)`, plus a test that an ordinary draft is hidden.

---

## FIX: before a human teacher's review

### Never the answer (mission rule 1): hints that cross out every wrong option
In these hints the only option left is the answer. The automatic check did not catch them.

**F1. `religion-christian/g3/david-and-jonathan.json`, step 1.** Hint 3 rules out Solomon and Pharaoh, then asks "who is left?". It is not a different example either. The step also asks for a name the child was never told, so it is a guess. Rewrite it:
- Say: «كان شاول ملكًا، وله ابن اسمه يوناثان. وكان داود شابًّا شجاعًا. من منهما ابن الملك؟»
- Options: «يوناثان» (right), «داود». Board: شاول (الملك), داود (شاب شجاع). Take «ابن الملك» off Jonathan's card.
- Hint 1: «لنرجع إلى ما سمعناه عن شاول.» Hint 2: «شاول هو الملك. ما اسم ابنه؟»
- Hint 3: «كريم ابن الطبيب، وآدم صديقه. من ابن الطبيب؟ نرجع إلى أول الكلام فنعرف. والآن: من ابن الملك في قصتنا؟»

**F2. `religion-christian/g7/others-first.json`, step 1, hint 2.** It defines both wrong options, then asks which word is left.
- Fix: «لنتأمل ما فعله الولد: هل وقف يتفرج، أم مر دون اهتمام، أم سارع إلى العون؟ ثم نبحث عن الكلمة المناسبة.»

**F3. `social-studies/g6/farming-water.json`, step 2, hint 2.** «لا يوجد نهر، والماء المالح يضر معظم المحاصيل...»
- Fix: «لننظر إلى الجدول: أي ماء يصل إلى هذا المكان، وأي ماء لا يصل؟»

**F4. `social-studies/g8/fatimid-timeline.json`, step 5, hint 2.** It rules out the pyramids and the citadel.
- Fix: «لنضع كل أثر على الخط الزمني: هل بني قبل سنة 969م، أم بعد سنة 1171م، أم بينهما؟»

### Dignity and assumptions about families

**F5. `religion-christian/g7/others-first.json`, step 1, hint 3.** A young man rushes to push a neighbour's wheelchair without asking. A disabled person is not a prop for someone else's kindness.
- Fix: «تعطل الكرسي المتحرك لجارنا، فسأله شاب: كيف أساعدك؟ ثم ساعده كما طلب. نقول عن الشاب: عنده نخوة وشهامة. أي الكلمات الثلاث قريبة من ذلك؟»

**F6. `religion-islamic/g6/khidmat-al-mujtama.json`, step 3.** The child who cannot lift heavy things is the only one with no name (the table says «صاحبهم»), and others choose his role for him.
- Fix, say: «في الفريق سيف. لا يقدر على حمل الأشياء الثقيلة، ويحب الرسم. أي دور قد يختاره؟»
- Hint 1: «لنبحث عن دور يناسب ما يحبه سيف.» Final table: «سيف» instead of «صاحبهم».

**F7. `religion-islamic/g4/al-itimad-ala-al-nafs.json`, warm-up and step 1.** It assumes a mother at home who packs the bag.
- Fix, warm-up: «تخمين سريع أولًا: حقيبة يوسف تحتاج إلى ترتيب، والكبار في البيت مشغولون. ماذا يناسب؟» Option: «ينتظر أحد الكبار». Card: «الكبار | مشغولون». Step 1 option: «أحد الكبار بدلًا منه».

**F8. `national/english/g2/my-family.json`, both spare questions.** "Your dad has a dad. Who is he to you?" and "She has the same mum and dad as you." These ask a child about their own father, days later and without warning. Some children have lost a parent or do not live with one.
- Fix, spare 1: "Karim's dad has a dad. Who is he to Karim? He is Karim's ..."
- Fix, spare 2: "Lina is a girl. Lina and Adam have the same mum and dad. Who is Lina to Adam? She is his ..."
- Change the boards and replies to match ("you" becomes Karim or Adam). Step 2, "Your mum was a baby once", becomes "Sara's mum was a baby once."

**F9. `religion-christian/g3/david-and-jonathan.json`, step 3, hint 2.** «من يحبنا، هل يبتعد وقت الضيق أم يقترب؟» A child with an absent parent hears "then he does not love you".
- Fix: «حين يكون صاحبنا في خطر، ماذا نتمنى أن نفعل من أجله؟»

**F10. Spare questions that label a person instead of an action.**
- `religion-islamic/g4`, spare 2 (Karim leaves all his work to others). Fix: «ترك كريم اليوم ترتيب أدواته لمن حوله، وهو يقدر عليه. نكمل: «اعتمد كريم اليوم على ...». ما الكلمة المناسبة؟»
- `religion-islamic/g5`, spare 2 («هذه الصفة التي لا نحبها»). Fix: «قال لاعب ماهر: أنا فوق زملائي، ولا أتعلم من أحد. أي صفة تظهر في هذا الكلام؟»
- `religion-christian/g5`, spare 1. Fix: «قال أحدهم: لن أساعد، فأنا أعلى من الجميع. أي صفة تظهر في هذا الكلام؟»

**F11. `religion-islamic/g2/sabr.json`, step 5.** «لماذا يحب الأصحاب اللعب مع من ينتظر دوره؟» makes being liked the reward. A child who finds waiting hard hears "nobody wants to play with me".
- Fix: «سؤال أخير: لماذا يكون اللعب أجمل حين ينتظر كل واحد دوره؟»
- Step 4 win also suggests a patient child never feels angry, although step 3 says Omar is upset. Fix: «ممتاز! هذا هو الصبر: ننتظر بهدوء، حتى لو تضايقنا قليلًا.»

### Equal care for the two religions

**F12. Omar is used as an example child in four Christian lessons (grades 2, 3, 4, 6).** In Egypt this is a name families strongly associate with Muslims. A Christian family would notice the lesson was not written with them in mind.
- Fix: use يوسف in those places, including the spare question answers that mention عمر. Also correct the name list in `docs/content/lesson-format.md`, which says any family could have Omar or Ali.
- Wider point: I found no clearly Christian name for an example child in the lesson files, using a short list of common ones. Ordinary lessons should include some.

**F13. `religion-christian/g6/nehemiah-rebuilds-wall.json`, step 1, hint 3.** Malak hears bad news and «رفعت قلبها بالدعاء». This holds up a praying child as the model, and it nearly says the answer (he was sad and prayed).
- Fix: «سمع سيف أن بيت جدته تضرر من المطر، فلم يكمل يومه كأن شيئًا لم يحدث. فكيف استقبل نحميا خبر مدينته؟»
- Hint 2 uses «مرور الكرام», an idiom that echoes the Qur'an. Out of place here. Fix: «حين نسمع خبرًا سيئًا عمن نحبهم، هل نبقى كما كنا؟»

**F14. One sign-off label for two faiths.** `review_needed: "religion_specialist"` does not say which faith. Islamic lessons need a qualified Islamic religion teacher and Christian lessons a qualified Christian one. Record both the name and the faith of the reviewer.

### Safety advice in the ICT lessons
The core advice is sound: no personal details in a password, tell a guardian, do not click, tell a trusted adult. What is missing:

**F15. `ict/g8/al-tasayyud.json`, step 6. No word for the child who already clicked.** Shame is what keeps children silent, so this is the most important gap.
- Fix, win: «صحيح. نتوقف ولا نضغط، ونخبر شخصًا كبيرًا نثق به، ونكتب عنوان الموقع بأنفسنا. ومن ضغط بالخطأ فلا لوم عليه: يخبر الكبير فورًا، ويغير كلمة المرور معه.»

**F16. `ict/g8/al-tasayyud.json`, steps 3 and 5. The link rule could give false confidence.** "The end shows the owner" is too simple for addresses ending in com.eg or edu.eg.
- Fix, add to step 3 win: «وقد ينتهي الاسم بأجزاء عامة مثل com.eg، فنقارن اسم النطاق كله بالعنوان الرسمي.»
- Fix, add to step 5 win: «ومع ذلك، الأسلم أن نكتب العنوان بأنفسنا بدل الضغط على رابط في رسالة.»

**F17. `ict/g5/kalimat-al-murur.json`. The microphone is open while we talk about passwords, and nobody tells the child to keep their own to themselves.**
- Fix, warm-up: «الكلمات هنا أمثلة، ولا نقول كلمة مرورنا الحقيقية. تخمين سريع: كلمة مرور من الاسم وسنة الميلاد، هل هي قوية؟»
- Fix, step 6 win: «تمام. ولي الأمر يساعد ويحمي. ولا نقول كلمة مرورنا لغيره، ولا لإيكو. وإذا عرفها أحد، نخبر شخصًا كبيرًا نثق به ونغيرها معه.»
- The spare questions show three more strong passwords without the "example only" warning that step 4 has. Add to both wins: «وهذه أمثلة فقط، لا نستعملها.»

**F18. `ict/g6/kalimat-al-bahth.json`, step 5. No trusted adult anywhere in the lesson.**
- Fix, win: «تمام. الصفحة «د» لها كاتب معروف وتاريخ ومراجع يمكن التحقق منها. وإذا شككنا في صفحة، نسأل المعلم أو شخصًا كبيرًا نثق به.»

**F19. `religion-islamic/g8/iffat-al-lisan.json`, step 2. Mockery in a class group, and no adult in the main path.**
- Fix, win: «أحسنت. يرفض المشاركة في الأذى، ويقول ذلك بأدب. وإذا استمر الأذى نخبر شخصًا كبيرًا نثق به.»

### Honest words in the app

**F20. "Lesson ready" / «الدرس جاهز» / "Leçon prête"** on the topic map (`topics.ready`) contradicts "no teacher has checked them", and it also shows on religion topics.
- Fix: "Draft lesson" / «مسودة درس» / "Brouillon de leçon".

**F21. The label never says who wrote the lessons.** "First drafts" suggests a teacher's draft.
- Fix: "An AI wrote these lessons. No teacher has checked them yet." / «كتب هذه الدروس برنامج ذكاء اصطناعي، ولم يراجعها أي معلم بعد.» / "Ces leçons ont été écrites par une IA. Aucun enseignant ne les a encore relues."
- Put the same sentence at the top of the reading copies given to teachers. They must know what they are signing.

**F22. Ordinary lessons show no draft label once opened.** Only religion lessons carry a tag inside the lesson. Fix: a small tag on every unreviewed lesson. «مسودة لم يراجعها معلم»

**F23. False encouragement in `src/lesson/lines.ts`.** When a child asks for the answer, Eko always says "You're closer than you think" / «الحل أقرب مما يبدو» / "Tu es plus près que tu ne le crois", with no idea whether it is true.
- Fix: "I won't say the answer, but here's a clue that helps." / «لن أقول الإجابة، لكن هذه إشارة تساعد.» / "Je ne donne pas la réponse, mais voici un indice qui aide."

**F24. End screen title "You worked it out" / «الحل من تفكيرك»** appears even when every step needed three hints. The lists below it are honest, the headline is not always (checklist H6). Fix: "Lesson finished" / «اكتمل الدرس», keeping the current title for lessons done without help.

**F25. A child who repeats an expected wrong answer hears the same reply every time.** In `src/lesson/engine.ts`, `wrong()` returns the prepared reply without moving to a hint. Stuck children will feel ignored. Fix: the second time the same wrong answer comes, give the next hint.

---

## NOTE: for the human reviewers

**N1. The two sets are not the same kind of lesson.** All seven Islamic drafts are everyday manners stories that barely mention religion. Five of the seven Christian drafts retell Bible stories. The Ministry headings explain some of this, and avoiding scripture explains the rest. It is not disrespect, but each specialist should say whether the set does justice to the subject.

**N2. My checklist and the writing guide disagree.** Checklist F6 says religious texts are never paraphrased. Section 9 allows well-known stories. Checklist F1 requires the Ministry book, which we do not have, so no religion lesson passes F1 today. The council should decide. My proposal: a retelling is allowed only after a specialist of that faith approves the exact wording.

**N3. Questions for the Christian specialist.**
- Grade 2: is "they asked him to heal them" right, or should it say they asked for mercy?
- Grade 2, spare 2: is it fitting to turn the story into 10 take away 1? I would replace it.
- Grade 5: is foot washing taught only as humility acceptable to all churches?
- Grade 6: the answer list accepts «النبي نحميا». Is that title right? Is the framing of Jerusalem's walls the one the book uses?
- Grade 7: the win says we put others first «ونحن راضون». I would drop those words. We do not tell a child how to feel.
- «الرب يسوع» is the form the Ministry headings use, so I have no objection to it in this set.

**N4. Questions for the Islamic specialist.**
- Grade 2: patience is shown only as waiting for a turn. Is that enough?
- Grade 3: every example of justice is an equal share, although the lesson says justice is wider.
- Grade 7: the answer list accepts «كظم الغيظ», which echoes the Qur'an. Acceptable?
- Grade 8: «العفة» alone is accepted as an answer, but it has a wider meaning than decent speech.
- The `explain` field says «ديننا» in grades 2, 3 and 6. The app does not show it today. If Eko ever speaks it, it must change, because a program has no religion.

**N5. Boys and girls.** Mostly fair: girls lead a project, come top in maths and do the right thing. Still, in the Islamic set boys judge games and play sport while girls share biscuits, bake and make beds. Swap two or three.

**N6. If a family of the other faith saw these.** After B2 is fixed, I found nothing in either set that insults or ranks the other faith. A religion lesson should still appear only for the religion a parent chose.

**N7. Social studies grade 8, step 5 win.** «وما زال منارة للعلم» is praise, not history. Suggest «وما زال قائمًا حتى اليوم».

**N8. Password strength (ICT grade 5).** The ICT head should check whether length deserves more weight than mixing symbols, and add how a child can remember a hard password safely with a guardian.

---

## How Eko treats a child who is wrong or stuck
Good. No shaming in anything I read. Wrong answers get "not quite" and a useful pointer, and "I don't know" is always welcome. After the third hint Eko says the question is hard and suggests asking a grown-up. The best lines: Karim's anger is «شعور يمر به كل إنسان», choosing not to hit back «يحتاج إلى قوة», and both the grade 7 Islamic and grade 8 Christian lessons say forgiving does not mean staying silent about repeated harm. The faults are F23 to F25 and the crossing-out hints.

## Patterns to search for in the lessons I did not read
1. A hint that rules out every wrong option.
2. Eko saying "my mum", "my grandfather", "our house".
3. Questions about the child's own mother or father.
4. Safety advice with no trusted adult, or no comfort for a child who already made the mistake.

---

## My ruling

**I veto:**
1. Showing `religion-christian/g2/thanking-ten-men`, `religion-christian/g3/david-and-jonathan`, `religion-christian/g4/welcoming-elisha` and `english/g2/my-family` to anyone until B1 to B4 are fixed.
2. Any child using any of these lessons, in any subject, before a named human has signed that lesson off, and any build for children before B5 is fixed.
3. Showing a religion draft to any child, parent or outside person before a specialist of that faith has approved it.

**Religion drafts in the founder's build:** they may appear, with the tag, on his own phone only, once B1 to B3 are fixed. If those are not fixed tonight, hide all 14, not only the three Christian ones. The two faiths are treated the same.

**Human teachers:** they may receive the drafts once the FIX items are done and the page says an AI wrote them.

All three religion blockers are in the Christian set. That is because those lessons retell sacred stories and the Islamic drafts do not. It says nothing about either faith.
