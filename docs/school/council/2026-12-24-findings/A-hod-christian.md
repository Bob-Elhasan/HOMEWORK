# Findings: Christian Religion, 7 lessons (national, grades 2 to 8)

Reviewer role: Head of Department, Christian Religion (an AI in that role, not the human specialist).
Packet: /tmp/council/packets/national-religion-christian.md. Files are under content/national/religion-christian/.

**How this was checked.** Every line of the packet, plus the fields the packet leaves out (figured_out, practise, misconceptions, explain_back). Headings were compared with data/catalog/curricula/national.json. Story details were checked from my knowledge of the Bible accounts. I did not open a Bible or any Ministry book, so I cannot say whether a lesson matches the Ministry page. The fixes below have not been run through `npm run check:lesson`.

**Good news across all seven.** No verse is quoted. No lesson compares churches or religions. Names follow the headings. All seven catalog codes and headings match.

## Verdict per lesson

| Lesson | Blockers | Verdict |
|---|---|---|
| g5 washing-feet-humility | 4 | **VETO as written.** Out of the build until fixed and re-read |
| g3 david-and-jonathan | 2 | Hold until fixed |
| g2 thanking-ten-men | 2 | Hold until fixed |
| g6 nehemiah-rebuilds-wall | 1 | Hold until fixed |
| g7 others-first | 1 | Hold until fixed |
| g8 forgive-without-violence | 1 | Hold until fixed |
| g4 welcoming-elisha | 0 | May be shown with its tag |

---

## g5/washing-feet-humility.json (VETO as written)

**1. BLOCKER. think_prompt: the definition is wrong when applied to the Lord Jesus.**
It says the quality makes a person of rank serve "without seeing himself as higher than others". In the account He affirms that He is their Teacher and Lord, and serves all the same. It also calls Him only «المعلم».
Fix: «فِي قِصَّةِ غَسْلِ الأَرْجُلِ، قَامَ الرَّبُّ يَسُوعُ بِنَفْسِهِ بِخِدْمَةِ تَلَامِيذِهِ. مَا اسْمُ الصِّفَةِ الَّتِي تَجْعَلُ صَاحِبَ المَكَانَةِ يَخْدِمُ غَيْرَهُ بِمَحَبَّةٍ وَبِلَا تَفَاخُرٍ؟»
Also `explain`: «من يخدم غيره بمحبة وبلا تفاخر، مهما كانت مكانته، فهو متواضع.»
Step 3 `say`: «الرب يسوع خدم تلاميذه بنفسه وبمحبة. ما اسم هذه الصفة؟»
Step 3 `win`: «ممتاز! إنه التواضع: أن نخدم غيرنا بمحبة وبلا تكبر.»

**2. BLOCKER. Step 2: a guessing game about the Lord.**
"One of them got up... who is he?", with "one of the servants" and "the youngest disciple" as rival answers, is not a respectful way to speak of Him. The question on screen already gives the answer away («المعلم» is accepted).
Fix, new step:
- say: «قام الرب يسوع بنفسه، وأخذ ماء ومنشفة، وغسل أرجل تلاميذه. لماذا كان هذا عجيبًا؟»
- options: «لأنه معلّمهم» (right), «لأن الماء كان قليلًا», «لأن الطريق كان قصيرًا»
- match lists: right «معلمهم، المعلم، هو الكبير»; wrong «الماء قليل، المياه قليلة» and «الطريق قصير، السكة قصيرة»
- board cards: ماء | منشفة
- hint 1: «لنتذكر: من كان يقوم بهذا العمل عادة؟»
- hint 2: «لنفكر في مكانة الرب يسوع بين تلاميذه.»
- hint 3: «لو رتبت مديرة المدرسة المقاعد بنفسها، نتعجب بسبب مكانتها. والآن: ما الذي جعل هذا الموقف عجيبًا؟»
- win: «نعم. هو معلّمهم، ومع ذلك خدمهم بنفسه.»

**3. BLOCKER. Step 2 `say`: «وقبل أن يكملوا العشاء», and hint 3 «الحاضرين على العشاء».**
Naming the supper leads straight to the Last Supper, which touches a sacrament and the Covenant Thursday rite. The story of humility does not need it. The rewrite in item 2 removes both mentions. Nothing else in the lesson touches a rite.

**4. BLOCKER. Step 3, reply to «الطاعة»: «لم يكن أحد قد أمر المعلم بذلك. هو اختار أن يخدم.»**
This separates His service from obedience, which is a doctrinal statement. A specialist would object.
Fix: «الطاعة أن نستجيب لمن يطلب منا، والتلاميذ لم يطلبوا ذلك. ما عكس التكبر؟»

**5. FIX. Step 1: the answer «الغسل» is already in the title and the question on screen. The grammar «ماذا كانت تحتاج أرجلهم» is also weak (it needs «إليه»).**
Fix, new step:
- say: «كان الناس يمشون على طرق ترابية بأحذية مفتوحة، فتُغسل أرجلهم عند الوصول. من كان يقوم بهذا العمل عادة؟»
- options: «أحد الخدم» (right; match: الخدم، خادم، الخادم), «صاحب البيت» (match: صاحب المكان)
- board steps: طريق ترابي | حذاء مفتوح | ؟
- hint 1: «كان الناس يرونه عملًا بسيطًا جدًّا.»
- hint 2: «هل كان صاحب البيت يترك ضيوفه ليقوم به، أم كان يكلف به غيره؟»
- hint 3: «في المطعم لا يحمل صاحب المكان الأطباق عادة، بل يحملها من يعمل عنده. والآن: من كان يغسل أرجل الضيوف؟»
- win: «صحيح. كان هذا عادة عمل الخدم.»
- figured_out: «من كان يقوم بهذا العمل عادة»

**6. FIX. Spare 2, hint 1: «صفة من غسل الأرجل وهو المعلم».** Fix: «لنتذكر الصفة التي رأيناها في قصة غسل الأرجل.»

**7. FIX. Spare 2, board: «يشجع المبتدئين» does not match the question, where Youssef collects equipment.** Fix: «يجمع الأدوات».

**8. FIX. Spare 1: a child who says «متكبر» or «مغرور» is right but not accepted.** Add both.

**9. NOTE.** For the specialist: is this level of retelling right, with Peter's conversation and the instruction to the disciples left out? I think leaving them out is correct here.

## g3/david-and-jonathan.json

**1. BLOCKER. Step 1: the hints give the answer by elimination.** Hint 3 rules out Solomon and Pharaoh, then asks «فمن بقي من الأسماء؟». The step also asks for a name the child was never told, and it does not build the idea of friendship.
Fix, new step:
- say: «كان للملك شاول ابن اسمه يوناثان. وكان داود شابًّا شجاعًا من أسرة أخرى. من منهما ابن الملك؟»
- options: «يوناثان» (right), «داود»
- board cards: شاول (note: الملك) | داود | يوناثان. Remove the note «ابن الملك».
- hint 1: «لنرجع إلى أول الحكاية: من هو ابن شاول؟»
- hint 2: «نبحث عن الاسم الذي جاء بعد كلمة «ابن».»
- hint 3: «لو قلنا: للمديرة ابنة اسمها هانا، وزارتهما لينا، فابنة المديرة هي هانا. والآن: من ابن الملك؟»
- win: «صحيح. يوناثان ابن الملك، وداود من أسرة أخرى.»

**2. BLOCKER. Step 2: Eko says the answer.** «أحب يوناثان داود جدًّا... على ماذا يدل هذا؟» and the answer is «على محبته». The question on screen says it too.
Fix `say`: «خلع يوناثان رداءه الثمين وأعطاه لداود. على ماذا يدل هذا؟»
Fix think_prompt: «اِهْتَمَّ كُلٌّ مِنْ دَاوُدَ وَيُونَاثَانَ بِالآخَرِ، وَهُمَا لَيْسَا أَخَوَيْنِ. فَمَاذَا كَانَا؟»

**3. FIX. Step 4, hint 1: «ماذا تقول عن قلبه؟» sounds like "what do you say", spoken to a boy.** Fix: «لنفكر في تصرفات يوناثان مع داود: على ماذا تدل؟»

**4. FIX. Step 4, hint 2: «اثنين من خارج الأسرة».** David later married Saul's daughter, so he did become family. Fix: «نبحث عن كلمة نقولها عن اثنين ليسا أخوين، يحب كل منهما الخير للآخر.» Reply to «أخوين»: «لم يكونا أخوين، فأبو داود غير أبي يوناثان. ماذا نسمي اثنين يهتم كل منهما بالآخر؟»

**5. FIX. Spare 2, hint 3 relies on the story of Seif's bag, which only a stuck child sees.** Fix: «لو قلنا: نبهت هانا أخاها إلى حفرة في الطريق، فمن نبهه هي هانا. والآن: من نبه داود إلى الخطر؟»

**6. FIX. Opening option «يزعل منا» is dialect.** Fix: «يحزن لنجاحنا», keeping «يزعل منا» in `match`.

**7. NOTE.** Jonathan protected David from his own father. The lesson handles this gently. The specialist should confirm that is enough for grade 3.

## g2/thanking-ten-men.json

**1. BLOCKER (small wording fix). Steps 1 and 2: a story detail is not exact.** In the account the ten call out for mercy. The lesson says they asked Him to heal them, and builds two steps on it. A specialist will notice at once. Ask what they hoped for instead.
- Step 1 say: «كان عَشَرَةُ رِجَالٍ مَرْضَى. نادوا الرب يسوع من بعيد. ماذا كانوا يتمنون؟»
- Step 1 options: «الشفاء» (right; match: يشفيهم، أن يشفيهم، يخفوا، يبقوا كويسين), «الطعام» (match: أكل، طعام). This also removes the toys option, which is out of place in a miracle story.
- Step 1 hint 3: «حين مرضت ملك، كانت تتمنى أن تقوم وتلعب من جديد. فماذا كان الرجال المرضى يتمنون؟»
- Step 1 win: «صحيح. كانوا يتمنون الشفاء.»
- Step 2 board: تمنوا | مشوا | ؟
- Step 2 hint 1: «لنتذكر ماذا كان الرجال يتمنون.»
- Step 2 hint 2: «الرب يسوع أحبهم وساعدهم. كيف صارت صحتهم؟»
- Step 2 hint 3: «كان آدم عطشان، فأعطته أمه كوب ماء، فزال عطشه. والرجال كانوا مرضى، فماذا حدث لهم؟»

**2. BLOCKER. Spare 2: counting the nine who did not return.** It turns the story into a subtraction sum, points at the people who did not give thanks, and comes very close to the question asked in the Bible text itself. It does not test thankfulness.
Fix, new spare:
- think_prompt: «رَجَعَ رَجُلٌ مِنَ الرِّجَالِ العَشَرَةِ لِيَقُولَ: شُكْرًا. إِلَى مَنْ رَجَعَ؟»
- answer type text, key «الرب يسوع»; accept: يسوع، السيد المسيح، المسيح، إلى الرب يسوع، للرب يسوع، ربنا يسوع. Remove any key_check.
- board cards: رجل | رجع | ؟
- hint 1: «لنتذكر: من الذي ناداه الرجال من بعيد؟»
- hint 2: «هو من شفى الرجال العشرة.»
- hint 3: «ساعدت المعلمة لينا، فرجعت لينا إلى المعلمة لتشكرها. والآن: إلى من رجع الرجل؟»
- win: «نعم. رجع إلى الرب يسوع.»
- practise: «تذكّر من شفى الرجال العشرة»

**3. FIX. Step 3, board: «9 أكملوا الطريق».** Same concern, the nine need no card. Fix, one card: رجل واحد | رجع.

**4. FIX. Arabic.** Step 2 «وهم ماشون حدث شيء عظيم» becomes «وبينما هم في الطريق حدث شيء عظيم». Step 3 «وهو فرحان» becomes «وهو فَرِحٌ». Step 3 reply «وهو ماش» becomes «في الطريق».

**5. FIX. Spare 1: «أَعْطَى عُمَرُ سَيْفًا مِمْحَاةً» also reads as "Omar gave a sword an eraser".** Change the name throughout the spare: «أَعْطَى عُمَرُ آدَمَ مِمْحَاةً. ما الكلمة التي يقولها آدم لعمر؟»

**6. NOTE.** The lesson leaves out that the men were sent to the priests, that the man who returned was a Samaritan, and that he glorified God. The first two are wise omissions. The specialist should decide whether thanks to God must be mentioned.

## g6/nehemiah-rebuilds-wall.json

**1. BLOCKER. think_prompt and the reply to «الصلاة».** The question asks which value "made this work possible", and a child who answers "prayer" is redirected. In the account Nehemiah credits God's help. A church or family could fairly object that the lesson replaces it with teamwork.
Fix think_prompt, last sentence: «مَا اسْمُ القِيمَةِ الَّتِي ظَهَرَتْ فِي طَرِيقَةِ عَمَلِهِمْ؟»
Fix reply: «الصلاة لها مكانتها في القصة، وبها بدأ نحميا. ونسأل هنا عن طريقة عمل الناس في البناء. ما اسمها؟»

**2. FIX. The topic is from Term 2, and its book list is last year's (2025/2026).** The catalog has Term 1 2026/2027 headings for grade 6, and it is now December. Keep the lesson, but do not present it as this term's work. Recheck the code when the new Term 2 book is published. A Term 1 lesson is needed.

**3. FIX. The heading is "Biblical figures: Nehemiah", but the goal is naming cooperation.** Add to learning_objectives: «يذكر ما فعله نحميا حين وصله خبر السور: حزن وصلى واستأذن الملك ونظم العمل.»

**4. FIX. Step 1, hint 1: «كان يحب مدينته».** He was living in Persia, and the account calls it the city of his fathers. Fix: «نحميا كان يحب مدينة آبائه وأهلها.» In hint 3, «خبر مدينته» becomes «خبر أورشليم».

**5. FIX. Step 3 `say`: «حتى لا يتعب واحد بكل الحمل» is awkward.** Fix: «كيف نظم العمل حتى لا يحمله شخص واحد؟»

**6. FIX. Spare 2, hint 3 is about Omar's trip, from an earlier day.** Fix: «لو قلنا: استأذنت سارة المعلمة لتزور المكتبة، فمن استأذن هي سارة. والآن: من استأذن الملك؟» Spare 1, hint 3 leans on the garden example, seen only by a stuck child. Fix: «في المطبخ غسلت مريم الخضار، وقطعها أبوها، وأعدت أمها المائدة، فانتهوا بسرعة. والآن: ماذا نسمي ما فعله أصحاب المسرحية؟»

**7. NOTE.** «النبي نحميا» is accepted as an answer. The heading does not call him a prophet. Harmless as an accepted answer, but Eko must never say it.

**8. NOTE.** Keep «أورشليم» exactly as it is, with no link to the present day. The lesson does this correctly. Leaving out the opponents of the building work is also right.

## g7/others-first.json

**1. BLOCKER (one-line fix). Step 1, hint 2 rules out both wrong options and asks for "the remaining word".** It also defines «الفضول» wrongly.
Fix: «هل أراد الولد أن يعرف ما حدث فقط، أم أراد أن يعين السيدة؟»

**2. FIX. Step 2: «كلاهما طيب» is the wrong gender after two girls, and figured_out «العطاء مما نحتاج إليه أعمق» ranks one person's giving above another's.**
Fix win: «نعم. كلا التصرفين طيب، لكن نور قدمت غيرها على نفسها.» Fix figured_out: «نور أعطت ما تحتاج إليه».

**3. FIX. Spare 2: «حب النفس» is accepted for selfishness.** Loving oneself is not a fault in Christian teaching. Remove it, and «حب الذات» too. Hint 3 «من يحب نفسه وحدها» becomes «من لا يفكر إلا في نفسه».

**4. FIX. Spare 1, hint 3 only asks the child to recall an earlier lesson.** Fix: «انقطعت الكهرباء، فأسرع جار إلى مساعدة رجل مسن على السلم دون أن يُطلب منه. نقول: عنده نخوة. والآن: ما الكلمة التي تصف الشاب؟»

**5. NOTE.** The definitions of المروءة and الإيثار are sound, and the medicine step is a good safety limit. Nothing in the lesson is specifically Christian. The book may tie the heading to a Bible story or person. Only someone with the book can say.

## g8/forgive-without-violence.json

**1. BLOCKER. think_prompt gives an accepted answer away.** It says «وَعَفَا عَنْهُ», and «العفو» is accepted.
Fix ending: «... لَكِنَّهُ لَمْ يَنْتَقِمْ، وَقَبِلَ الاعْتِذَارَ. مَا اسْمُ القِيمَةِ الَّتِي ظَهَرَتْ فِي تَصَرُّفِهِ؟»
The worked example's last beat has the same leak («فعفت عنه»). Fix: «فقال إنه آسف، فقبلت اعتذاره ولم تعد تذكّره بخطئه.»

**2. FIX (process). Catalog status.** My role file and `teacher-christian-g8` say there is no Ministry book for grade 8. The catalog does have the Term 1 2026/2027 book (`Cristian_religion_prep2_t1.pdf`, 18 topics, confidence "high"), and RC8-T1-U3-L6 is exactly this heading. The role files look out of date. They also omit the Term 1 lists the catalog holds for grades 2, 4, 5, 6 and 7.
What should happen: keep the lesson, do not delete it. `curriculum-data-engineer` confirms the Term 1 source in writing and the role files are regenerated. Until then it stays a draft and does not go to the human specialist. After fix 1 it may be shown to the founder with its tag. No Term 2 lesson for grade 8, since there is no list.

**3. FIX. Step 3, hint 3: «دفع زميل سيف» can be read as "Seif's classmate pushed".** Fix: «اصطدم زميل بسيف دون قصد واعتذر، فابتسم سيف وقال: لا بأس، ولم يرد بالمثل. القيمة عند سيف هي نفسها عند يوسف. فما اسمها؟»

**4. FIX. Step 2, option «يقول ضيقه بهدوء» is not good Arabic.** Fix: «يعبّر عن ضيقه بهدوء», keeping the old wording in `match`.

**5. NOTE.** Step 4 (repeated harm: tell a trusted adult) is the most important step here and must stay. Forgiveness is never taught as silence.

**6. NOTE.** As in grade 7, nothing is specifically Christian. The specialist should say whether the book's own story or figure is needed, and whether «التسامح» here means forgiving, accepting others, or both.

## g4/welcoming-elisha.json

No blockers. The story details are right: the meals, the room prepared with her husband, and its four furnishings.

**1. FIX. Step 3, table heading «ما يحتاج إليه» stands over «الجوع» and «التعب».** Nobody needs hunger. Fix: «حاله».

**2. FIX. Spare 2, hint 3: «من سكن الغرفة» (he stayed there, he did not live there), and it relies on the juice example, seen only by a stuck child.** Fix: «لو قلنا: رتبت هانا مقعدًا لجدتها، فالمقعد للجدة. والآن: لمن كانت الغرفة في شونم؟»

**3. FIX. Step 3, replies to «الصدقة» and «الصداقة» give the strongest hint («المأخوذ من كلمة ضيف») after one mistake.** Fix the last sentence of both: «ما اسم حسن استقبال الزائر؟»

**4. NOTE.** Step 2 lists the bed, table, chair and lampstand together, as the Bible account does. It is retelling, not quotation. If the specialist finds it too close, use «غرفة صغيرة فيها سرير ونور».

**5. NOTE.** Step 4 (do not open the door alone) is a safety limit on "welcoming strangers". It is close to telling a child what to do at home, but I recommend keeping it.

---

## All lessons

**FIX. «أحسنت» is said aloud 9 times** (a voice must say it to a boy or to a girl): g2 step 3; g3 step 3; g4 step 2; g5 step 4 and spare 2; g6 step 3; g7 spare 2; g8 step 2 and spare 2. Replace with «إجابة سليمة.» Apart from this and g3 step 4 hint 1, I found no line that shows the child's gender.

**NOTE. Questions only the human specialist can answer, with the Ministry book open:** does each lesson match the book's own telling, wording of names and definition of the value?
