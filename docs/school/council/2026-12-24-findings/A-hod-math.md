# Council A, round 1: Math findings
Dr. Shereen Kamel, Head of Department, Math

## What I checked, and what I could not
- Read all 29 math lessons in the three packets: 19 new, 10 older. Reworked by hand every answer key, spare question, worked example and number in the hints and replies.
- **Every answer key is correct.** The problems below are in hints, drawings and wording.
- Compared the national and French codes with the headings in `data/catalog/curricula/`. All 14 match their headings and grades. The English lessons were judged from the headings printed in the packet.
- Read the drawing code for tables and for text (`src/board/kinds/`), because it decides which side the tens stand on in Arabic. I did not see a math lesson running in Arabic.
- NOT checked: the Ministry book pages (I only have the headings), French textbooks, voice, whether "3,05" or "٤٢" is accepted when typed.

Severity: BLOCKER = fix or pull before the founder sees it. FIX = before a human teacher's review. NOTE = a point for the human teacher.

## Blockers at a glance (7 lines or drawings, in 7 lessons)
| # | Lesson | Problem |
|---|---|---|
| 1 | National G2 addition | Tens and ones columns are reversed: 27 is drawn as 7, 2 |
| 2 | French CE2 multiplication | Step 4, hint 3 lists the answer, 12 |
| 3 | International G2 place value | Step 1, hint 3 calls a 2 by 10 rectangle a "square" |
| 4 | International G5 adding fractions | Step 5, hint 3 says the answer, 3 |
| 5 | International G5 taking fractions away | Step 4, hint 3 says the answer, 4 |
| 6 | International G5 adding decimals | Step 3, hint 2 says the answer, 30 hundredths |
| 7 | International G6 percent | Step 1, hint 3 says the answer, 100 out of 100 |

**Vetoes, until fixed:** I veto 1 and 2. The other five may stay if the one line is changed; if it cannot be changed tonight, pull the lesson.

---

# National (Arabic)

## G2 `content/national/math/g2/addition-regrouping.json`
- **BLOCKER. Warm-up, step 1, step 3 and first beat of the worked example: the place-value table is reversed on screen.** For Arabic, `TableBoard.tsx` draws the first column on the right. The columns are stored as label, العشرات, الآحاد, so from left to right the child sees 7, then 2, then سارة. The number 27 looks like 72. Numbers are written with the tens on the left in Arabic too. The blocks drawing in the same lesson puts the tens on the left, so the two drawings also contradict each other.
  Fix in the lesson, swapping the two columns:
  - Warm-up and step 1: `"head": ["", "الآحاد", "العشرات"], "rows": [["سارة", "7", "2"], ["سيف", "5", "1"]]`
  - Step 3: `"head": ["", "الآحاد", "العشرات"], "rows": [["العشرة الجديدة", "", "1"], ["سارة", "7", "2"], ["سيف", "5", "1"]]`
  - Worked example: `"head": ["", "الآحاد", "العشرات"], "rows": [["العدد الأول", "9", "1"], ["العدد الثاني", "4", "1"]]`
  Then look at it on a screen. This is the only Arabic place-value table with column headings that I found in `content/`.
- **FIX. Step 1, question.** «كَمْ آحادًا معنا؟» is not correct Arabic: the noun after «كم» must be singular. Replace with: «نبدأ بالآحاد. معنا 7 آحاد و5 آحاد. كم مكعبًا من الآحاد معنا؟»
- **FIX. Step 2, hint 2.** «يمكن أن نربطها معًا» is the right answer in other words («نربط 10» is an accepted answer). Replace with: «نعدّ المكعبات المفردة. هل عددها أقل من 10 أم أكثر؟»
- **NOTE.** The vowel marks appear on a few words only. Mark all or none for Primary 2.

## G3 `content/national/math/g3/rectangle-perimeter.json`
- Math correct (26, 20, 24; the replies for 13, 40, 10, 12 and 36 name the real mistakes).
- **FIX. Step 1, question.** It says the fence goes «حول الحديقة» and then asks what perimeter measures; the answer is «المسافة حول الشكل». Replace with: «طول السور هو محيط الحديقة. فماذا يقيس المحيط؟»
- **NOTE. Spare question 1.** Add a reply for 21 (area instead of perimeter), as the main question does for 40: «هذا ناتج 7 في 3، وهو يخص المساحة. المحيط يدور حول الشكل.»

## G4 `content/national/math/g4/times-as-many.json`
- Math correct (6, 7, 9). A strong lesson: the bars come before the operation.
- **NOTE. Spare question 1.** Add a reply for 30 (35 minus 5): «هذه مقارنة أمثال، لا مقارنة «أقل بـ5».»

## G5 `content/national/math/g5/adding-unlike-fractions.json`
- Clean. Math correct (5/6, 7/10, 7/12). The replies for 2/5 and 5/12 name the real mistakes.

## G6 `content/national/math/g6/mean.json`
- Clean. Math correct (6, 10, 7; the median 4.5 is right). «الوسط الحسابي» is the term in the Ministry heading.

## G7 `content/national/math/g7/linear-equation.json`
- Math correct (7, 8, 9; the replies for 18, 21, 63, 11 and 7.4 are right).
- **FIX. Step 5, hints 1 and 2.** The board already shows 3 س = 21, but hint 1 sends the child back to removing the 5 pens.
  Hint 1: «3 س تعني 3 علب متساوية، وفيها معًا 21 قلمًا. ونحن نريد علبة واحدة.»
  Hint 2: «س مضروبة في 3. ما العملية العكسية للضرب؟ نجريها على الطرفين.»
- **NOTE. Letter and direction.** Does the current Preparatory 1 book write equations with «س» from right to left, or with x? The code draws the «س» lines from right to left, but the check line `2 × 5 + 3 = 13` has no Arabic letter and reads from left to right. The teacher should choose one direction. "الطرف الأيمن" in step 4 is right only while the equation runs from right to left.

## G8 `content/national/math/g8/pythagoras.json`
- Math correct (10, 13, 15; 7, 24, 25 is a true example).
- **NOTE. Step 4, hints 1 and 2** go back to the triangle when the board already shows «مربع طول السلك = 100». Better hint 2: «نبحث عن العدد الموجب الذي إذا ضُرب في نفسه أعطى 100.»
- **NOTE.** The book lesson is «نظرية فيثاغورس وعكسها». This lesson does not teach the converse, so the topic must not count as finished.

## All national lessons
- **NOTE. Digits.** The lessons use 1, 2, 3. The Ministry heading for the next Primary 2 lessons writes «٣ أرقام». The teacher must check which digits each grade's book prints.
- **NOTE. Warm-up replies.** A right guess often hears «لنحتفظ بهذا التخمين» and a wrong one «لنختبر هذه الفكرة», which hints at the answer. Use the same sentence for both.

---

# French

## CE1 `content/french/math/g2/centaines-dizaines-unites.json`
- Clean. Math correct (243, 326, 407). The replies for 9, 20043, 200403, 47 and 4007 name the real mistakes.

## CE2 `content/french/math/g3/multiplier-en-decomposant.json`
- **BLOCKER. Step 4, hint 3.** For 4 fois 3 it says « 5 fois 3, c'est 3, 6, 9, 12, 15. Arrête-toi au quatrième nombre ». The fourth number is the answer, 12. Replace with: « 3 fois 5, c'est 5, 10, 15 : un nombre par groupe. Fais pareil avec 4 groupes de 3. »
- Rest of the math correct (52, 60, 54).
- **FIX. Term.** The school word is « décomposer »; « couper » a number is not a math term. Title: « Multiplier en décomposant ». Step 2: « Regarde une rangée. On veut décomposer 13 en une dizaine et des unités. Que choisis-tu ? » Also change « on coupe », « je coupe » and « coupe » in step 2 hint 3, the worked example, the summary, and hint 1 of both spare questions.

## CM1 `content/french/math/g4/nombres-decimaux-centiemes.json`
- Clean. Math correct (3,05; 4,07; 2,61). The replies for 3,5 and 0,35 are exact.
- **NOTE.** The key is stored as 3.05. Test that a child who types « 3,05 » is marked right.

## CM2 `content/french/math/g5/proportionnalite-cahiers.json`
- Clean. Math correct (63, 75, 400).
- **NOTE.** « 36 livres » in a stationery shop can be read as 36 books. Say « 36 livres égyptiennes » the first time.

## 6e `content/french/math/g6/aire-triangle-rectangle.json`
- Math correct (24, 18, 30).
- **FIX. Step 4, hint 3.** « de côtés 10 m et 4 m » is imprecise, since a triangle has three sides, and a rectangle does not "measure" 40 m². Replace with: « Les côtés de l'angle droit mesurent 10 m et 4 m : l'aire du rectangle est 40 m², et la moitié donne 20 m². Fais pareil avec le jardin. »
- **FIX. Step 4, question, same reason.** « L'aire du rectangle est 48 mètres carrés, et le jardin en occupe la moitié. Quelle est l'aire du jardin ? »

## 5e `content/french/math/g7/ecart-de-temperatures-relatifs.json`
- Math correct (11, 9, 8).
- **FIX. Worked example, writing on the board.** « 3 − (−2) = 2 + 3 = 5 » hides the rule taught in step 5. Write: « 3 − (−2) = 3 + 2 = 5 ».
- **NOTE. Spare question 1.** The answer 3 can come from 6 moins 3, or from counting only the climb after zero. The reply names only the first. Suggested: « 3 degrés, c'est seulement la montée après zéro. Et avant zéro ? »

## 4e `content/french/math/g8/equation-inconnue-des-deux-cotes.json`
- Clean. Math correct (8, 5, 7; both sides checked: 31, 29, 31).

---

# International, the five new lessons

## G2 `content/international/math/g2/hundreds-tens-ones.json`
- **BLOCKER. Step 1, hint 3.** "A small square made of 2 strips of ten holds 20." Two strips of ten make a 2 by 10 rectangle, not a square. Replace with: "2 strips of ten hold 10, 20 little ones. Now count the tens for this big square with 10 strips."
- Rest correct (306, 540, 207). The replies for 36, 360 and 3006 are very good.

## G3 `content/international/math/g3/area-of-a-rectangle.json`
- Math correct (28, 30, 27; the edge distances 22, 22 and 24 are right).
- **FIX. Both spare questions, hint 3.** They count the first two rows of the child's own problem ("2 rows of 6", then "keep counting"), so this is not a different example.
  Spare 1: "A box top with 3 rows of 4 has 4, 8, 12, so 12 squares. Now count the rows of this one in 6s."
  Spare 2: "A shelf with 4 rows of 5 squares has 5, 10, 15, 20, so 20. Now count the rows of this one in 9s."

## G6 `content/international/math/g6/one-step-equations.json`
- Math correct (13, 27, 12).
- **FIX. Step 4, drawing.** One of the 4 parts of "4n" is coloured beside a fully coloured "52". It looks like n = 52. Cut the 52 too, as the worked example does: `{ "label": "52", "parts": 4, "fills": [1] }`.
- **FIX. Step 3, drawing, same problem.** Keep both bars full here, so the cut does not give the move away: `{ "label": "4n", "parts": 4, "fills": [4] }`.

## G7 `content/international/math/g7/subtracting-negative-numbers.json`
- Math correct (12, 14, 6).
- **FIX, together with the minus sign repair. Replies for negative answers.** The commonest real mistakes here are negative, and none has a reply.
  - Main question, "-2": "That is 5 minus 7. The start was negative 7, so keep its sign."
  - Main question, "-12": "The size is right. Did the temperature go up or down?"
  - Spare 1, "-2": "That is 6 minus 8. The start was negative 8, so keep its sign."
  - Spare 2, "-12": "That is negative 3 minus 9. The start was negative 9, so keep its sign."
  Until the repair is in, "-12" is marked right on the main question.

## G8 `content/international/math/g8/pythagoras-longest-side.json`
- Clean. Math correct (15, 10, 17; 42 and 63 are the real mistakes).
- **NOTE.** British schools say "right-angled triangle". The app accepts it, but Eko only says "right triangle".

---

# International, the ten older lessons (grades 4 to 6)
All keys, spare questions and worked examples are correct. Four hints say the answer to their step, and one rule is broken throughout.

- **BLOCKER. G5 `add-unlike-denominators.json`, step 5, hint 3.** The answer is 3, and the hint says "Count in 3s to reach 12: 3, 6, 9, 12". Replace with: "Another one: 10 small pieces shared into 2 equal groups gives 5 in each. Now share 12 into 4 equal groups." Remove the board writing "3, 6, 9, 12".
- **BLOCKER. G5 `subtract-unlike.json`, step 4, hint 3.** The answer is 4, and the hint says "Count in 4s to reach 12". Replace with: "Another one: 10 small pieces shared into 5 equal groups gives 2 in each. Now share 12 into 3 equal groups." Remove the board writing "4, 8, 12".
- **BLOCKER. G5 `add-decimals.json`, step 3, hint 2.** "3 tenths is 30 small pieces out of 100" says the answer ("30 hundredths" is accepted as right). Replace with: "1 tenth makes 10 small pieces, and each small piece is a hundredth. You have 3 tenths."
- **BLOCKER. G6 `percent-of-a-number.json`, step 1, hint 3.** The answer is 100%, and the hint says "The whole thing is a hundred out of a hundred". Replace with: "Half of a price is 50%, because 50 is half of a hundred. So what percent is all of it?"
- **FIX. All ten: hint 3 is usually the child's own problem, not a different example.** For instance G4 `add-like.json`, step 4: "You have 3 eighths and 4 eighths. Count them together." This breaks mission rule 1 and means "the third hint is always a different example" is not yet true. Pattern for the fix: "Another one: 2 fifths and 1 fifth make 3 fifths. Now count your eighths the same way." The separate worked example in each lesson is fine.
- **FIX. G5 `subtract-unlike.json`, step 1, when right.** "Taking away can only leave us with less" is false once negatives arrive, and our own grade 7 lesson shows the opposite. Replace with: "Good checking. The family drank some juice, so there must be less than before."
- **NOTE. G5 `add-decimals.json`, spare 1.** "A bag weighs 0.6... The book inside weighs 0.12": the bag's weight could already include the book. Say "An empty bag weighs 0.6 of a kilogram. A book weighs 0.12 of a kilogram."
- **NOTE.** British schools say "quarter"; Eko mostly says "fourth".

---

# For all math lessons
- **NOTE.** In steps where the child picks an option, the packets show no reply to the wrong options, only the hints. Typed answers do get replies. The teacher should know that a wrong tap is not explained.
- **NOTE.** The automatic check passed all seven blockers. It cannot see a reversed column, a false word, or an answer hidden in a counting list. A human must read hint 3 of every step.
