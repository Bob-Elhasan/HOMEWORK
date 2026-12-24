# Session B, Round 1. Grade 8 (Preparatory 2, 4e), ages 13 to 14
Dr. Ola Tantawy, grade head.

**What I read:** all 14 Grade 8 lessons (full reading copies), the age-group guide, screens 02, 05 and 06, and the code that decides how a lesson plays: `src/lesson/engine.ts`, `src/ui/LessonScreen.tsx`, `src/lesson/lines.ts`, `src/lib/words/en.ts`, `safety.ts`.

**What I could not check:** I did not run the app. No screen in the set shows a Grade 8 student's view, so I have not seen the "older, calmer" Eko. No student has tried any of this. My comments on what teenagers will do are professional judgement, not data. Facts belong to Session A. Replacement wording below is a draft for the subject teacher.

**Severity:** BLOCKER = fix or pull before the founder sees it. FIX = before a human teacher's review. NOTE = worth knowing. "GATE" marks what must be true before any child uses the app, even if the founder may see it now.

## Summary
| Lesson | Verdict | Level for this age |
|---|---|---|
| French sciences, conservation de la masse | **BLOCKER, veto until the safety line is in** | Right |
| International science, fizzing reaction | FIX (safety line, warm-up) | Right |
| National social studies, Fatimids | FIX (rework) | Far too easy: subtraction |
| International English, relevant evidence | FIX (examples) | Right skill, answers too obvious |
| French français, subordonnée | FIX (sentence) | Too easy for 4e |
| French maths, x des deux côtés | FIX (one step) | Right, but Eko does the algebra |
| National Arabic, at-tamyiz | FIX (one step) | Right |
| National ICT, phishing | FIX (one line) | Right, one of the best |
| Islamic religion, clean tongue | FIX (options, victim) | Theme right, choices too obvious |
| Christian religion, forgiveness | FIX (protection wording) | Theme right, choices too obvious |
| International math, Pythagoras | FIX (step 1) | Right |
| National math, Pythagoras | FIX (step 2, praise) | Right |
| National English, passive | FIX (warm-up) | Right, a little slow |
| National science, levers | Suits the age | Right, the best of the set |

---

## A. The app itself, for this age

**A1. GATE (safety): a student who types "I want to die" is not shown a helpline.**
Where: `safety.ts`, `safetyReply` and `HELPLINES`; `engine.ts`, `answerText`. Helplines appear only when a message also holds an "urgent" word (tonight, now, pills). The project's own tests expect «عايز أموت», "je veux mourir" and "i wish i was dead" to count as "standard". Eko then asks "Are you safe right now?". If the student answers "no", the reply is only the trusted-adult line and "Look after yourself". No numbers are shown.
Fix: show helplines for every self-harm, abuse and danger flag, not only urgent ones. Treat "no" or «لا» or "non" after the safety question as urgent. Restore the sentence in our own distress script that the code dropped: "There's also the Child Helpline."

**A2. GATE (safety): the numbers are unverified** (`HELPLINES.verified: false`). Trust and safety must check 16000, 122 and 123 before any child sees them.

**A3. GATE (safety): bullying and blackmail are not in the word lists.**
I searched for them and found none. «بيتريقوا عليا كل يوم», «هينشر صوري», "he will post my photos" and "on me harcèle" match no rule I could find. At this age, threats over photos and group-chat cruelty are the harms I would expect to meet first, and two of these lessons (Islamic religion, Christian religion) invite a student to think about exactly that. Today they would hear "I didn't get that."
Fix: add ongoing bullying, humiliation in a group, and threats to publish photos, in all three languages, for boys and girls.

**A4. GATE (safety): game words can cancel a wish to die.**
"I want to die" next to "game" or "level" is cleared as a false alarm.
Fix: for a first-person wish to die, game talk may soften the reply but never cancel it: "That might just be game talk. If it isn't, I'd like you to tell someone."

**A5. GATE: the Arabic safety script speaks to a boy, in dialect.** Already known. For a thirteen-year-old girl, "you" in the masculine at that moment says "this was not written for me". It needs neutral wording or two versions.

**A6. FIX (honesty): Eko says "I'm an AI tutor", but nothing uses AI while the student plays.**
Where: `helloOlder` and `privacyOlder` in en, ar, fr; the same claim is in the safety script. This age group tests that claim within a minute, by asking something off the script.
Fix (en): "Hi, I'm Eko. I'm a computer tutor, and my lessons were written in advance, so I can't chat about everything. I won't hand you answers, but I'll help you work them out. Are you {{name}}?"
Fix (fr): « Bonjour, je suis Eko, un tuteur sur ordinateur. Mes leçons sont écrites à l'avance, donc je ne peux pas parler de tout. Je ne te donne pas les réponses, mais je t'aide à les trouver. Tu es bien {{name}} ? »
Fix (ar): «مرحبًا، أنا إيكو، برنامج للمساعدة في المذاكرة. دروسي مكتوبة مسبقًا، فلا أستطيع الحديث في كل شيء. لن أقدّم الإجابات جاهزة، لكني سأساعد في الوصول إليها. هل اسمك {{name}}؟»

**A7. FIX: a student who already knows the answer cannot say so.**
If they type "15" at step 1 of Pythagoras, Eko replies "I didn't get that." They must pass three easy steps first. For this age that is the fastest way to lose them, and the guide asks for "autonomy over pace" and "efficient practice".
Fix, grades 6 to 8: a button beside the main question, "I have an answer". If right: "Yes. Now show me why it works", then go to the last reasoning step. If wrong: "Not yet. Let's find where it turned", then step 1.

**A8. FIX: type or talk.**
Most will want to type. They do homework at night, near family, with voices that are changing. The lesson lets them, but voice is the default: once voice is allowed, options and typing stay hidden until "Tap instead" is pressed, and that choice is forgotten at the next lesson (`tapping` starts as false each time).
Fix, grades 6 to 8: show the options and typing box from the start, keep the microphone as a button, and remember the last choice.

**A9. FIX: some stock lines are for younger children** (`lines.ts` has one version for all ages).
- "Ask a grown-up to look at it with you" becomes "This one is hard. Leave it for now, or take it to your teacher or a classmate." AR: «هذا السؤال صعب. يمكن تركه الآن، أو سؤال المدرّس أو أحد الزملاء.» FR: « Celle-ci est difficile. Laisse-la pour l'instant, ou demande à ton prof ou à un camarade. »
- "My ears missed it again" becomes "I missed it again. Type it here instead." FR: « Je n'ai pas compris, encore une fois. Écris-le plutôt ici. »
- "No, get a grown-up" (setup) becomes "No, change it".

**A10. NOTE: how it looks.** The Today and lesson screens give the fox the largest space on the page. For Grades 6 to 8 I would halve Eko and give the room to the whiteboard. Please add one Grade 8 screen to the founder's set, so nobody judges this age by a Grade 5 picture.

**What already works for this age:** no stars, no streaks, no baby talk, no slang. Wrong-answer replies name the error and stop. The privacy line is plain and true ("Your parents see your progress, not what you say to me"). "First drafts. No teacher has checked them yet" is the honesty this age respects.

---

## B. Lesson by lesson

### 1. french/science/g8/masse-et-transformation-chimique.json
**BLOCKER, veto until fixed. A gas-making reaction is done in closed containers, with no warning.**
Where: the main question (a tightly closed bottle), hint 3 of spare question 1 (a closed jar), and above all **spare question 1**: a fizzing tablet dropped in a flask that is closed at once. Vinegar and baking soda are kitchen items and the open-cup version is harmless. Sealing the reaction is not: the pressure can burst a glass flask. This is the exact age that tries it at home and films it.
Fix 1, main question: « En classe, le professeur fait réagir un peu de vinaigre et de bicarbonate de sodium dans une bouteille prévue pour résister à la pression, bien fermée. Avant et après la réaction, la balance affiche 265 g. Puis il ouvre la bouteille : elle n'affiche plus que 262,5 g. Quelle masse de gaz est sortie ? »
Fix 2, end of the step 3 reply: « Oui. La réaction a eu lieu, mais la masse totale se conserve. À ne pas refaire chez soi dans un récipient fermé : la pression du gaz peut le faire éclater. »
Fix 3, replace spare question 1 with an open container: « Dans un verre ouvert, on met 150 g de vinaigre et un comprimé de 3 g. À la fin, le contenu pèse 151 g. Quelle masse de gaz est sortie ? » (réponse : 2). Remove the closed jar from its hint 3.
**FIX, warm-up:** Eko asks what a closed bottle will read, while the question on screen already says 265 g before and after. A teenager will notice. Use: « Une fois la bouteille ouverte, la balance affiche moins. À ton avis, qu'est-il arrivé à ce qui manque ? » Options: « C'est parti dans l'air », « Ça a été détruit », « Je ne sais pas ».
**FIX, step 1 options:** « De la glace » and « Du sel solide » are not mistakes a 4e student makes. Use « De la vapeur d'eau, le liquide bout » and « De l'air resté dans le bicarbonate ».
Otherwise the right idea at the right level, with honest replies.

### 2. international/science/g8/the-gas-that-got-away.json
**FIX (safety, before any child uses it), step 4.** "Trap the gas, weigh all" is right, and "seal it" is accepted, with no caution. The balloon in the reply is safe, but it can also undo the lesson: a filled balloon is pushed up slightly by the air, so a kitchen scale may still show a lower reading. Session A should confirm.
New reply: "Exactly. Keep the gas in and weigh everything together. Do that in a lab with a teacher: gas building up in a sealed container can burst it."
**FIX (safety), spare question 2** (sealed bag that fizzes). Start it with: "In a lab, a strong sealed bag, only partly filled, holds 60 g of liquid and 3 g of powder."
**FIX, warm-up.** It asks if the reading drops, but the question already says 102 g. Use: "The cup ends up lighter than what went in. What is the best explanation?" Options: "Something left the cup", "Some matter was destroyed", "Not sure".
**FIX, step 1.** "Baking soda melting" is weak. Use "Air trapped in the powder".
Good: step 4 asks for a test to settle an argument. That is how to speak to this age.

### 3. national/social-studies/g8/fatimid-timeline.json
**FIX, rework before review. This is the lesson I would least like a Preparatory 2 student to open first.** The book topic is the civilisation of these states. The lesson is 1171 minus 969. Step 3 asks a thirteen-year-old whether to add or subtract. Step 2 asks for a year already printed in the question on screen. «نضع الإصبع على الفاطمية» is for primary. Only step 5 touches history.
Proposed main question, facts to be checked against the Ministry book: «أسس أحمد بن طولون مدينة القطائع، وأسس الفاطميون مدينة القاهرة. ماذا كانت كل مدينة منهما لدولتها؟» Answer: عاصمة (also: مقر الحكم).
Then a reasoning step: «لماذا يبني حاكم جديد عاصمة جديدة، مع أن في مصر عاصمة قائمة؟» Right: «ليثبت استقلال حكمه وقوته». Wrong: «لأن العاصمة القديمة اختفت», «ليبتعد عن نهر النيل».
Keep the timeline for order, the Al-Azhar step, and the 202 years as one spare question.

### 4. international/english/g8/relevant-evidence.json
**FIX, main question and both spares. The odd one out is visible at a glance.** Blue walls, an uncle's green car and a football on a bottle are answers for nine-year-olds. The Grade 8 skill is spotting a reason that sounds good and still does not count.
- Main, Adam: "the library won a design prize last year." Step 1 wrong option: "A prize for the library". Step 4 reply: "Yes, Adam's. A prize tells us the building is good. It doesn't tell us why it should stay open later." Step 5: "Suppose the library really did win that prize. Why is it still weak evidence here?" Step 5, hint 2: "Would the case for opening late be any weaker without the prize?"
- Spare 1, Seif: "gardens appear in many famous paintings." Reply: "Yes, Seif's. Famous paintings give our class no reason to grow a garden."
- Spare 2, Karim: "our PE lesson moved to Tuesday." Reply: "Yes, Karim's. The day of the lesson gives no cause for a break."
**NOTE.** Invite disagreement at the end: "Could Adam's fact ever be good evidence? For which claim?"

### 5. french/french/g8/subordonnee-circonstancielle.json
**FIX, too easy for 4e.** « parce que » answers itself, and rain with an umbrella belongs to primary school.
New sentence: « Comme le métro était en panne, Nour est arrivée en retard au collège. » Same answer (cause), but « comme » can also mark time or comparison, so the student has to reason. The steps, hints and board must be rewritten to match.
Warm-up: « Dans cette phrase, « comme » sert-il à comparer deux choses ? » Options: « Oui », « Non », « Je ne sais pas ».
**FIX, step 3, hint 3.** It rules out both wrong options, so it hands over the answer. Use: « Dans « Je sortirai quand tu viendras », on demande « Quand sortiras-tu ? ». Quelle question poses-tu sur notre phrase ? »
**FIX, final board.** The heading « mot » over « parce que » should be « conjonction ». This age should get the real term.
Spare question 2 (« si bien que ») is at the right level.

### 6. french/math/g8/equation-inconnue-des-deux-cotes.json
**FIX, steps 2 and 3. Eko does the algebra.** The student picks an operation, then Eko announces "3x moins 9 égale 15" and "3x égale 24". Only 24 divided by 3 is left.
Add after step 2: « Tu as soustrait 2x des deux côtés. Quelle équation obtient-on ? » Options: « 3x − 9 = 15 » (right), « 7x − 9 = 15 », « 3x − 9 = 4x + 15 ». The step 2 reply becomes: « Oui, des deux côtés, pour garder l'égalité. »
**FIX, step 1.** « Effacer tous les x » is a throwaway. Use « Trouver x pour que chaque membre soit égal à 0 ».
**NOTE, step 4 reply** is a fragment. Use: « Oui, x vaut 8 : on a divisé les deux membres par 3. »
**NOTE.** Add one spare from their life, such as two phone plans in Cairo: when do they cost the same? It shows why x is on both sides.
Step 5 (checking the solution) saves marks in a test. Keep it.

### 7. national/arabic/g8/at-tamyiz.json
**FIX, step 2. The answer is on the screen.** Eko asks what this noun is called, while the lesson's title and question both say «التمييز».
New step: «ما وظيفة التمييز في الجملة؟» Right: «يزيل الإبهام». Wrong: «يبين هيئة الفاعل», «يصف الاسم الذي قبله».
Hint 1: «لنقارن المعنى قبل اكتمال الجملة وبعده.» Hint 2: «هل عرفنا كيف شرب عمر، أم عرفنا ما في الكوب؟» Hint 3: «في «اشتريتُ مترًا قماشًا» لم نعرف المقصود بالمتر حتى سمعنا «قماشًا». فماذا فعل التمييز في جملتنا؟»
**NOTE.** The book pairs this lesson with a reading on the Suez Canal. A spare sentence from that world would feel older than a cup of milk: «حَمَلَتِ السَّفِينَةُ طِنًّا قَمْحًا».
Otherwise a real Preparatory 2 idea, with clear hints.

### 8. national/ict/g8/al-tasayyud.json
Suits the age, and I want it kept. It teaches a real skill, does not frighten, and its made-up addresses (.example, .test) are reserved names that lead nowhere.
**FIX (safety), step 6. It never says what to do after clicking.** That is the usual case, and fear of blame is why students hide it.
Add a spare or a closing line: «وإذا ضغطنا بالفعل أو كتبنا كلمة المرور، نغيرها فورًا من الموقع الأصلي ونخبر شخصًا كبيرًا نثق به. هذا الخداع يقع فيه الكبار أيضًا.»
**FIX, step 1 and step 2 options.** «لأن الحسابات تغلق كل ساعة», «أن يصلح جهاز كريم» and «أن يهدي كريم جائزة» fool nobody. Use «لأن النظام يحذف الحسابات القديمة», «أن يتأكد من هوية كريم» and «أن يحدّث بيانات المدرسة».
**NOTE.** "The end of the domain shows the owner" is a simplification: with endings such as .com.eg, the owner is the part before the ending. The ICT teacher should decide whether to say so.
**NOTE.** A careful school will want its ICT teacher to approve this first. Someone must also see the addresses on a real phone in the Arabic layout.

### 9. national/religion-islamic/g8/iffat-al-lisan.json
Not unsafe, and it speaks about group chats without preaching at length. It stays behind its label until a religion specialist signs.
**FIX, step 2. The good option is always obvious**, so it tests nothing and can feel like a lecture. Replace «يرسل وجوها ضاحكة كثيرة» with the real temptation: «يقرأ ويسكت». Hint 2: «السكوت لا يزيد الأذى، لكن هل يوقفه؟»
New reply: «صحيح. يرفض المشاركة ويقول ذلك بأدب. وإذا صعب الكلام أمام الجميع، يمكنه أن يراسل زميله على انفراد أو يخبر شخصًا كبيرًا يثق به.»
**FIX (safety): nothing speaks to the student who is the target.** Add to the last reply: «وإذا كانت السخرية موجهة إلينا، فلا نرد بالمثل، ونحتفظ بالرسائل، ونخبر شخصًا كبيرًا نثق به.»
**NOTE, stuck example.** Sara advises the sender to delete the message. If there is a threat in it, a copy should be shown to an adult first.
**FIX (honesty).** The lesson says the Quran and the Sunnah teach good speech, but no text is quoted. The specialist must supply the book's own text. Nobody else should add a verse.

### 10. national/religion-christian/g8/forgive-without-violence.json
Handled with care. "Feeling upset is natural" and "forgiving does not stop us asking for protection" are the two sentences I would insist on, and both are there. No veto. It stays behind its label until a religion specialist signs.
**FIX (safety), step 4. The protection is too narrow.** It covers harm that is deliberate and repeated every day. One serious incident also counts, and the first adult may not help.
New question: «لو كان الأذى متعمدًا، متكررًا أو خطيرًا ولو مرة واحدة، فما التصرف السليم دون عنف؟»
New reply: «تمام. العفو لا يعني السكوت عن الأذى. نخبر شخصًا كبيرًا نثق به، وإذا لم يساعدنا نخبر غيره. ومن يتعرض لأذى يستحق الحماية.»
**FIX, the question gives an accepted answer away:** it says «وَعَفَا عَنْهُ» and العفو is accepted. End it at «وَقَبِلَ الاعْتِذَارَ».
**FIX.** The question and spares carry full vowel marks, as for small children, while Eko's lines do not. Remove them here.
**FIX, step 2 options.** Breaking a classmate's project in return is not a believable choice. Use «يقول: لا مشكلة، ويخفي ضيقه» as the tempting wrong answer. It is what polite students really do.
**FIX (honesty).** Nothing in the lesson is specifically Christian. The specialist must supply the book's own text.

### 11. international/math/g8/pythagoras-longest-side.json
**FIX, step 1.** The board draws a triangle and Eko asks whether it is a square. Use: "Which fact lets us use Pythagoras' theorem here?" Right: "East and north meet at a right angle". Wrong: "The two distances are different", "He ends where he began".
Hint 1: "Pythagoras' theorem doesn't work for every triangle. What does it need?" Hint 2: "Look at the corner where he turns." Hint 3: "A ladder on a wall works because the wall and the floor make a square corner. What plays that part here?"
Good: the steps ask for the meaning of the hypotenuse, and step 5 gives a quick check for any exam answer.

### 12. national/math/g8/pythagoras.json
**FIX, step 2.** There are only two options, and hint 2 rules out the wrong one. Add a third: «مربع جـ = مربع أ − مربع ب».
**FIX, praise is too big for the task.** «إجابة رائعة» for 64 plus 36 sounds fake at thirteen. Use «صحيح. 64 زائد 36 يساوي 100، وهذا مربع طول السلك.» The final «ممتاز!» becomes «صحيح. طول السلك 10 أمتار، وهو أقصر من 14 مترًا كما يجب للخط المستقيم.»
**NOTE.** Spare question 2 asks for a shorter side, which the lesson never taught. It is a good challenge, so say so: «هذا السؤال أصعب قليلًا، فالمجهول أحد ضلعي القائمة.»
The replies to 14, 50 and 100 are models of a respectful correction.

### 13. national/english/g8/must-be-kept.json
**FIX, warm-up.** "Must stay secret" is not a clear case of either choice, and "Someone does it to it" is awkward English in an English lesson. Use: "In the rule 'You must keep your password secret', who does the keeping?" Options: "You", "The password", "Not sure".
**FIX, step 2.** "Put your finger on must" is for small children. Use: "Find must in the second line and read the next word."
**NOTE, step 4 reply.** "Excellent" is not needed. Use: "Yes. A password must be kept secret."
Phones, passwords and online forms are the right world.

### 14. national/science/g8/levers.json
**Suits the age.** Students find the rule themselves from a table, and the replies to 800 and 6000 respect the student's working.
**NOTE.** A father and child on a park seesaw is young. A long spanner on a car wheel gives the same idea: «لفك عجلة سيارة، هل نمسك المفتاح من طرفه أم من منتصفه؟»

---

## C. Across the fourteen
- **Respect:** Eko mostly speaks to them as capable people. The weak point is the easy questions, not the tone.
- **Praise (FIX):** in the Arabic lessons, replace «ممتاز!», «إجابة رائعة» and «أحسنت» with «صحيح» and the reason. This also solves the boy or girl problem with «أحسنت».
- **Throwaway options (FIX):** every wrong option should be a mistake a real student makes. This is the most common fault in the set.
- **Examples:** the names are balanced, girls and boys both reason, and I found no stereotypes. Egypt shows in names and history, less in daily life. The metro, phone plans and football tables would help.
- **Length:** four to six short steps should fit about ten minutes. That is an estimate; nobody has timed it.

## D. What must be true before any student of 13 to 14 uses it
1. A1 to A5 fixed, and reviewed by trust and safety.
2. The French science veto lifted, and the caution added to the international science lesson.
3. Every lesson signed by a subject teacher. Religion signed by its own specialist.
4. `SHOW_UNREVIEWED` false, and the test switches gone.
5. Eko describes itself truthfully (A6).
6. Five to eight real students of this age, with parents' consent, watched using it. I would ask one question: "Would you open this again tomorrow?"
