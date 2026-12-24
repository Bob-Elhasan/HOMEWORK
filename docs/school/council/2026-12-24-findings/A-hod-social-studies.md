# Findings, Social Studies (national track), Dr. Hoda Sabry

Read in full: 5 lessons, 5 main questions, 10 spare questions, all steps, hints, replies and worked examples.
All 15 answer keys worked by hand: all 15 are right.

**What I could not check.** I had the catalog headings only, not the Ministry books. Every "does the book say this?" point is a NOTE. Dates were checked against general historical knowledge, not against the book.

Files are under `/home/user/HOMEWORK/content/national/social-studies/`. Hints are written twice in each file (in the step and in `questions` or `review_questions`): change both.

| Lesson | BLOCKER | Verdict |
|---|---|---|
| g4/class-vote | 0 | Show, after one FIX (G4-1) |
| g5/before-writing | 0 | Show, after the quick FIXes G5-1 to G5-3 |
| g6/farming-water | 1 (two lines) | VETO until fixed |
| g7/africa-rain-plants | 2 | VETO until fixed |
| g8/fatimid-timeline | 1 (two places) | VETO until fixed |

## BLOCKERS (an answer given away). No wrong answer key found.

### G6-1. g6/farming-water.json, step 3 (`rule-out`) win, and step 4 (`final`) reply to "النيل"
The question names three sources. The win of step 3 rules out two of them aloud just before the main question, and the reply to "النيل" then points at the one left ("ما المصدر الثالث المذكور في السؤال؟"). The child gets the final answer by elimination that Eko did.
- Win now: «تمام. المطر النادر لا يكفي، والنيل بعيد، فلا بد من مصدر آخر.»
- Win fix: «تمام. المطر النادر لا يكفي وحده لري النخيل طوال العام.»
- Reply now: «النيل بعيد عن هذه الواحة. ما المصدر الثالث المذكور في السؤال؟»
- Reply fix: «النيل بعيد عن هذه الواحة، فلا يصل ماؤه إليها. لنرجع إلى وصف المكان مرة أخرى.»

### G7-1. g7/africa-rain-plants.json, step 1 (`difference`), Eko's line
There are only two options, المطر and الحرارة, and the line itself says "الحرارة متشابهة". Only the right answer is left.
- Fix: «لنقارن بين ثلاثة أماكن في الجدول. ما الذي يختلف بينها؟»

### G7-2. g7/africa-rain-plants.json, spare question 1, hint 3
The hint says "الغابة" and "الغابة المدارية", and "الغابات" and "الغابات المدارية" are accepted answers. It is also not a worked example.
- Fix: «مكان آخر مطره نادر جدًا: الماء قليل، فنباته قليل متباعد. وهنا الماء والدفء لا ينقطعان، فكيف يكون النبات؟»

### G8-1. g8/fatimid-timeline.json, main question and step 2 (`ends`), hint 2 drawing
(a) The question stays on screen all lesson and says "وانتهى حين بدأت الدولة الأيوبية سنة 1171م". That is the answer to step 1 (الأيوبية) and to step 2 (سنة 1171).
(b) In step 2, hint 2 has `hint_shows` focus [1], which rings the card "الأيوبية 1171م", the right answer.
- Fix (a), new question, key still 202: «على خط زمني لحكم مصر: بداية حكم الفاطميين سنة 969م، ثم بداية حكم الأيوبيين سنة 1171م، ثم بداية حكم المماليك سنة 1250م. كم سنة استمر حكم الفاطميين لمصر؟»
- Fix (b): `"hint_shows": [null, null, null]`, or remove the field.

## g4/class-vote.json
Sums checked: 14, 12, 4. Spares: 11 and 10, 12 and 11. Neutral, no party or real election named. Good.

- **G4-1 FIX, before tonight.** Step 5 win, "القرار للأغلبية", and its `figured_out`, "نحترم قرار الأغلبية". The museum has 14 votes of 30, less than half. It has the most votes, not a majority in the usual sense. Civics must be exact.
  - Win: «تمام. رأي سارة كان مسموعًا، والقرار للمكان الذي نال أكبر عدد من الأصوات، ويمكنها أن تقترح الحديقة في مرة قادمة.»
  - figured_out: «نحترم نتيجة التصويت ويبقى لكل رأي قيمته»
  - Spares, figured_out: «قرار الفصل من مجموع الأصوات»
- **G4-2 FIX.** Step 1 asks for "التصويت" while the question on screen already speaks of "أصوات". Weak step. Reword the question's start: «فصل فيه مجموعتان يختار مكان رحلته. اختار المتحف 5 من المجموعة الأولى و9 من الثانية، واختار الحديقة 8 من الأولى و4 من الثانية، واختار المكتبة 2 من الأولى و2 من الثانية. ما المكان الذي اختاره الفصل؟»
- **G4-3 FIX.** Step 5, hint 3: "فضل آدم" can be read aloud as a noun. Write «فضّل آدم لعبة».
- **G4-4 NOTE.** Step 5 option "ترفض الذهاب وتغضب" makes the feeling itself look wrong. Being disappointed is allowed. Suggest «ترفض الذهاب مع الفصل».
- **G4-5 NOTE.** The heading is decision-making "في بلدنا". The lesson stays in the classroom and most of the work is addition. The teacher should say what the book covers (local councils, parliament, elections) and whether this is only a first lesson for the heading.
- **G4-6 NOTE.** This is Term 2, from the 2025/2026 book. Check it against the new book.

## g5/before-writing.json
Keys right. "نحو 3200 ق.م" is sound for the first Egyptian writing, and "نحو" is right.

- **G5-1 FIX, before tonight.** "جد آدم" in step 2 hint 3 and step 4 hint 3. In a lesson on the earliest people, many children will hear the Prophet Adam, and "Adam's grandfather" becomes confusing or disrespectful. Change the name to «كريم»: «خطاب قديم من جد كريم يحكي لنا أخبار شبابه...» and «...فيخبرنا أنه بيت جد كريم...».
- **G5-2 FIX, before tonight.** Step 3, Eko's line: "صنعوا الحجر" says they made stone. Fix: «إذن، أهل القرية صنعوا أدوات من الحجر وأواني من الفخار، ولم يعرفوا الكتابة بعد. في أي زمن عاشوا؟»
- **G5-3 FIX, before tonight.** Spare 2 (Mena), hint 2: "اسمه يبدأ بحرف الميم". It gives the first letter, and it tells a child thinking of نارمر, which we accept, that this is wrong. Best fix is G5-4. If the question stays: «يسمى موحد القطرين، وارتبط اسمه بتاج الوجه القبلي وتاج الوجه البحري.»
- **G5-4 FIX.** Spare 2 tests something the lesson never teaches. No step mentions Mena, and the spare claims the skill of telling the two eras apart. Replace with:
  - Question: «عثر العلماء على كهف فيه رسوم حيوانات وأدوات من الحجر، ولم يعرف أهله الكتابة بعد. هل عاشوا في عصور ما قبل التاريخ أم في العصور التاريخية؟»
  - Key: ما قبل التاريخ, same `accept` list as q1, `key_in_prompt` true. Board: cards «رسوم حيوانات» and «أدوات من الحجر».
  - Hint 1: «نبحث عن العلامة التي تفصل بين الزمنين.»
  - Hint 2: «الرسوم تحفظ شكل الحيوانات. فهل ترك أهل الكهف كلمات مكتوبة؟»
  - Hint 3: «حجر عليه أسماء ملوك مكتوبة: أصحابه عرفوا الكتابة، فهم من العصور التاريخية. لنسأل السؤال نفسه عن أهل الكهف.»
  - Win: «صحيح. رسم أهل الكهف الحيوانات، لكنهم لم يعرفوا الكتابة، فقد عاشوا في عصور ما قبل التاريخ.»
- **G5-5 FIX.** Step 2, Eko's line: "شيء جديد جعل الناس يسجلون أسماءهم وأخبارهم" nearly defines writing, and it also says the right option of step 4 in advance. Fix: «بين الزمنين علامة: شيء جديد عرفه الناس، فبدأت معه العصور التاريخية. ما هو؟»
- **G5-6 FIX.** Step 3, hint 2 sends the child to "الخط الزمني", but the board shows a table. Fix: «لنسأل عن أهل هذه القرية: هل عرفوا الكتابة؟ الصف الأخير في الجدول يساعدنا.»
- **G5-7 FIX.** Step 3, hint 3 ends "أهل القرية لم يعرفوها", so with two choices Eko has finished the reasoning. End with: «والآن نسأل السؤال نفسه عن أهل القرية.»
- **G5-8 FIX.** `covers` claims "العصور التاريخية" (SS5-T1-U2-L3). The lesson only reaches where that era begins. Remove L3, or the app will show "Lesson ready" on a topic we do not teach.
- **G5-9 FIX, small Arabic.** Question: «وتأكدوا من أن أهلها». Table head: «موجود؟» for «هل وجد؟». Step 4 hint 2: «مَن صنع الإناء». Spare 2, if kept: «وحّد».
- **G5-10 NOTE, Mena and Narmer.** Treating them as one king is a common view and the usual one in Egyptian schools, but scholars still discuss it (some link Mena with Aha). Accepting both names is right. Eko should not state that they are certainly the same king. The current text does not.
- **G5-11 NOTE.** Books often attach about 3200 BC to the unification too. The teacher should match the book's wording. Writing also began at different times in different lands: this date is for Egypt.
- **G5-12 NOTE.** The last board puts "أهل القرية" where the date goes. Suggest the label «أولًا».

## g6/farming-water.json
Keys right. See G6-1 for the veto.

- **G6-2 FIX.** The spares test words, not the lesson's skill, and "المطرية" is never taught. Teach it in the win of step 2: «صحيح. حيث يكفي المطر يعتمد المزارعون عليه، ونسميها الزراعة المطرية.»
- **G6-3 FIX.** Step 5 board: "يعوض ببطء" is unclear. Use «يتجدد ببطء». Win: write «نرشّد».
- **G6-4 NOTE, groundwater.** "تتجدد ببطء شديد" is acceptable and careful. The deep water under the Western Desert is mostly ancient and hardly renewed at all, and the book may say "غير متجددة". Safer: «المياه الجوفية في عمق الصحراء لا تكاد تتجدد.»
- **G6-5 NOTE.** The heading is the Arab homeland, but every named place is in Egypt. The teacher could name the Yemen highlands for rain and Iraq for rivers.
- **G6-6 NOTE.** "يزرع أهلها النخيل طوال العام": palms stand for years. Better «يروي أهلها النخيل طوال العام».
- **G6-7 NOTE.** Step 1 (snow or sand as wrong options) is too easy for Primary 6. Step 3 hint 3 (a person who cannot drink daily) is heavy, a school garden would do.
- **G6-8 NOTE.** No reply is written for "نهر النيل", "النهر" or "الأنهار". Add them with the fixed "النيل" reply.

## g7/africa-rain-plants.json
Keys right. Savanna is the correct answer for a hot place with summer rain and a long dry season, given these three choices. See G7-1 and G7-2 for the veto.

- **G7-3 FIX, geography.** Worked example, beat 1: "ساحل البحر المتوسط في شمال إفريقيا". The winter-rain woodland is in the north-west. Much of the Egyptian and Libyan coast is far drier. Fix: «لنرَ مثالًا آخر: مكان على ساحل البحر المتوسط في شمال غرب إفريقيا.» Same in main hint 3: «مكان على ساحل البحر المتوسط في شمال غرب إفريقيا: مطره...»
- **G7-4 FIX.** Main hint 3 ends by describing the answer ("ما الذي ينمو بسرعة وقت المطر ثم يجف؟"). End with: «وبالطريقة نفسها نسأل عن المكان «ب»: متى يأتي مطره، وأي نبات يناسب ذلك؟»
- **G7-5 NOTE.** Main hint 2 sets aside both other choices. Suggest keeping the first sentence and asking: «فهل يناسبها مكان فيه فصل جاف طويل؟»
- **G7-6 NOTE.** The heading includes temperate grasslands, which the lesson does not teach, and L1 (Mediterranean forests) appears only in the help example. The teacher should decide if both codes stay.
- **G7-7 NOTE.** The book may list oak, cork or cedar for the Mediterranean forests, not only olive.
- **G7-8 NOTE.** Step 2 distractor "طحالب على الجليد" is not a real choice for this age. Suggest «حشائش قصيرة متفرقة».

## g8/fatimid-timeline.json
Keys right: 202, 37, 34, and 79 in the example. Dates for rule in Egypt are the standard ones: 868, 905, 935, 969, 1171, 1250. Al-Azhar as a Fatimid foundation is right. No sectarian comment, and it should stay so. See G8-1 for the veto.

- **G8-2 FIX.** Tables in steps 3 and 4 read "الدولة الفاطمية: البداية 969م". The Fatimid state began in 909 in the Maghreb. 969 is the start of its rule in Egypt. Fix the head to «حكم الفاطميين لمصر».
- **G8-3 FIX.** The board after step 4 shows "الطولونية 37", which is the key of spare 1. Keep the board, and replace spare 1:
  - Question: «بدأ حكم المماليك لمصر سنة 1250م وانتهى سنة 1517م. كم سنة استمر حكمهم؟» Key: 267.
  - Board: 1250م بداية المماليك, 1517م نهاية المماليك. Hints unchanged. Win: «صحيح. حكم المماليك مصر 267 سنة.»
- **G8-4 FIX.** `covers` claims the "الملامح الحضارية" of five states. The lesson is subtraction plus one monument. Remove SS8-T2-U2-L3, and add steps on what the states built or changed before saying L2 is ready. This also breaks our rule: history as causes and consequences, not dates.
- **G8-5 FIX.** "عودة العباسيين" for 905 to 935 is broadly true but reads as the name of a state, and the Tulunids had still recognised the Abbasid caliph. Clearer: «ولاة العباسيين». In step 1 hint 3: «بعد الطولونية مباشرة جاء ولاة العباسيين، لأنهم التالون في الترتيب...»
- **G8-6 NOTE.** The book may give Hijri dates. In Hijri years the length differs (358 to 567 is 209). The question should stay in م years only.
- **G8-7 NOTE.** Some books start the Ayyubid state in 1174, not 1171. Match the book.
- **G8-8 NOTE.** Add a reply for "969": «هذه سنة البداية. المطلوب عدد السنوات بين البداية والنهاية.»
- **G8-9 NOTE.** "أنشأوه" is also written "أنشؤوه". Follow the book.

## All five lessons
- **ALL-1 FIX.** «أحسنت» is spoken in the win of one main step and of spare question 2 in every lesson (main step: g4 step 4, and step 2 in g5, g6, g7 and g8). Replace with «إجابة صحيحة.» I found no other word that shows whether the child is a boy or a girl.
- **ALL-2 NOTE.** Letters such as «م» after a year are read aloud. Someone must listen to how the voice says "969م". If it is wrong, write «ميلادية» in spoken lines.
