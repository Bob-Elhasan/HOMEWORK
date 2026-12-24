# Council A, round 1. Science findings (Dr. Medhat Shafik)

Read in full: 23 lessons (9 international, 7 French, 5 national, 2 Discover), with every hint, reply and spare question. I worked every number by hand: all numeric answer keys and all numeric worked examples are correct. I checked the curriculum codes against `data/catalog/curricula/`.

Not checked: the Ministry books themselves (I only have the lists of headings), the lessons on a phone, and most drawings (I opened the source file for three lessons only: circuit-electrique, how-big-is-the-shadow, moonlight). Corrected lines below have not been run through the validator, so line length for the grade still needs checking.

Result: **2 lessons vetoed until fixed** (both on vinegar and baking soda), 0 wrong answer keys, 16 further lessons with at least one FIX, 5 with notes only.

Where a hint appears twice in a file (in `questions` or `review_questions` and again in `guided`), change both copies.

---

## BLOCKERS

### 1. VETO: content/international/science/g8/the-gas-that-got-away.json

**1a. BLOCKER. Step 4, line when right.** "Keep the gas in, for example with a balloon on a bottle, and weigh the whole thing."
- Wrong as a test. A balloon that fills with gas is pushed up by the air it displaces, so the scale reads less even though no mass is lost. For Hana's 4 g of baking soda: about 2.1 g of gas, about 1.2 litres, so the scale would read roughly 1.4 g too low. A child who tries it sees mass "disappear", the exact misconception this lesson fights.
- Unsafe. It invites a child to close a fizzing bottle at home.
- Fix: "Exactly. Keep all the gas in and the total stays the same. This is a test for a teacher, with a strong container made for it. Never close a fizzing bottle at home: it can burst."
- Keep "use a balloon", "close it" and "seal it" as accepted answers. The child's idea (trap the gas) is right, and the new line corrects the method.

**1b. BLOCKER. Spare question 2.** A child is shown fizzing powder and liquid sealed in a bag, with no adult and no warning.
- Question: "In class, a teacher seals 60 g of liquid and 3 g of powder in a strong container made for this test. They mix and fizz, and nothing leaks. What is the total mass of the contents afterwards, in grams?" (answer stays 63)
- Board heading: "Sealed container".
- Hint 1: "Can anything get in or out of the sealed container?"
- Hint 3: "A strong sealed container with 40 g of one thing and 2 g of another still holds 42 g after they react. Now add yours."
- When right: "Yes, 63 grams. Nothing can leave, so the mass stays the same. Leave sealed fizzing tests to your teacher."

**1c. FIX. Curriculum heading.** The lesson is conservation of mass in a reaction (MS-PS1-5), which NGSS places under "Chemical Reactions". It shows as "Structure and Properties of Matter" because our catalog uses the same code, `MS-PS1`, for both topics (`american.json`, lines 211 and 212). Give the two topics different codes, then point this lesson at Chemical Reactions.

**1d. FIX. Stuck example, line 2.** "The extra mass is the oxygen that came in." Rust also takes in water. Fix: "The iron joined with oxygen and a little water from the air. The extra mass is what came in." The board may stay simple.

**1e. NOTE.** Spare question 1 has the same answer (2) as the main question. Changing 153 g to 152 g makes the answer 3 (update the board, the key and the line when right).

The open cup itself (vinegar and baking soda, nothing sealed) is safe. The figures 100, 4 and 102 g are realistic.

### 2. VETO: content/french/science/g8/masse-et-transformation-chimique.json

**2a. BLOCKER. Spare question 1.** A 3 g tablet goes into a small flask of vinegar "et on ferme aussitôt". 3 g of fizzing tablet can make several hundred millilitres of gas or more. In a small closed flask that can burst or shoot the lid. There is no teacher and no warning, and fizzy tablets are in every kitchen. Replace with a reaction that makes no gas (answer stays 155):
- Question: "En classe, un bécher et son liquide pèsent 152 g. Le professeur y verse 3 g d'un autre liquide. Un solide se forme, mais aucun gaz. Quelle masse affiche la balance à la fin ?"
- Board: "bécher et liquide | 152 g", "liquide ajouté | 3 g".
- Reply to 149: "Rien n'est sorti du bécher. Faut-il retirer quelque chose ?"
- Reply to 152: "Le liquide ajouté est aussi dans le bécher. Il compte dans la masse."
- Hint 1: "Aucun gaz ne se forme : quelque chose a-t-il quitté le bécher ?"
- Hint 2: keep.
- Hint 3: "Un verre de 200 g reçoit 10 g d'un autre liquide. Un solide se forme, sans gaz : la balance affiche 210 g. Fais pareil ici."
- When right: keep.

**2b. BLOCKER. Main question and Step 1.** "En classe" and "grande bouteille" are not enough. A child can copy this with any glass bottle, and no line says not to.
- Question, first sentence: "En classe, le professeur fait réagir du vinaigre et du bicarbonate de sodium dans une grande bouteille solide, prévue pour cela et bien fermée." The rest is unchanged.
- Step 1, when right: "Oui, un gaz : ici, c'est du dioxyde de carbone. À la maison, on ne ferme jamais une bouteille où ça pétille : elle peut éclater."

**2c. FIX. Step 4, hint 3.** A soda bottle does not lose 2 g the moment it is opened. Fix: "Une bouteille de soda pèse 530 g fermée. On l'ouvre et on attend : du gaz s'échappe. Elle pèse alors 528 g : 2 g de gaz sont sortis. Fais de même ici."

**2d. FIX. Stuck example.** It is unclear whether the 180 g includes the tablet. Line 1: "Je te montre un autre cas. Un verre d'eau ouvert et un comprimé qui pétille pèsent 180 g ensemble. On lâche le comprimé dans l'eau."

All sums are right: 265 - 262.5 = 2.5; 302 - 298 = 4. The rigid bottle is the correct choice here. It does not have the balloon problem.

---

## INTERNATIONAL

### g2/what-plants-need.json
- **FIX. Step 3, missing reply.** A sunny window is also warmer than a cupboard, so "heat" or "warmth" is a sensible answer and gets no answer of its own. Add for "heat", "warmth", "warm": "Good thinking, plants like warmth too. But this cupboard is as warm as the room. What else is missing in there?"
- **NOTE. Step 3, hint 3 and spare question 2** use the same case (a plant under a box). Change the spare to a plant under an upturned bucket, or change the hint.
- **NOTE. Spare question 2.** Garden against box changes more than the light. For a fair test: "Both plants stand in the garden. Plant B is under a box."
- Science, key and heading (2-LS2) are right.

### g3/when-a-pond-dries.json
- **FIX. Spare question 2, hint 1.** "Which of the three lives right on top of water?" A water lily is rooted in the mud at the bottom. Fix: "Which of the three grows in a pond?"
- **FIX. Spare question 2, hint 3, ending.** "Which plant sat on it?" Fix: "Here the water goes. Which plant was growing in it?"
- **FIX. Spare question 2, when right.** "Its leaves float, so it needs water" is a false reason. Fix: "Yes, the water lily. It grows in the mud under the water, and the water holds up its leaves."
- **FIX. Step 3, hint 3.** "Now find the pond animal whose babies must swim." Only one of the three is a pond animal, so this names it. Fix: "A fish lays eggs in a river, so a dry river is big trouble for it. Now look at your three. Whose eggs need water?"
- **NOTE. Spare question 1.** Woodpecker, lake fish and camel do not share a habitat, and a woodpecker is not a familiar bird in Egypt. A dove or a crow would do, with new hints.
- Heading fits. Step 4 matches 3-LS4-4 well.

### g4/getting-salt-back.json
- **FIX. Step 1, hint 1.** "Do the grains melt into the sea?" mixes up melting and dissolving, the classic misconception, and Step 3 then corrects the child for the same word. Fix: "Think about the beach. Do the grains of sand disappear into the sea?"
- **FIX. Step 3 and 4 board.** Heading "Gets out" beside "Evaporating | salt" says evaporating removes the salt. It removes the water. Change the heading to "What we get".
- **NOTE.** Steps teach the word evaporation only by definition. The teacher should confirm the class has met it.

### g4/grass-holds-soil.json
- **FIX (safety). Stuck example, line 2.** Fanning dry sand is an eye risk even with the present wording. Fix: "An adult fans both plates the same way, outside, while Adam stands well back. More sand flies off plate C."
- **NOTE. Spare question 1.** "Wearing away and carrying off" joins weathering and erosion. For grade 4 (4-ESS2-1) this is acceptable. A stricter teacher may prefer "What is this carrying away of soil called?"
- Key and fair test are right.

### g5/how-big-is-the-shadow.json
- Drawing coordinates checked: correct.
- **NOTE. Level.** Year 6 asks why shadows have the object's shape. Calculating height by ratio is a stretch. The British-track teacher should decide whether the number question is the main one or an extension.
- **NOTE. Spare question 2, hint 2** hands over the whole method. Softer: "How many times as far is the wall? The line climbs the same number of times as high."

### g5/where-the-sugar-goes.json
- Clean. Fits 5-PS1-2.
- **NOTE.** In the melting ice example, water from the air can form on the cold bag and add mass. A teacher doing it live should wipe the bag dry.

### g6/where-a-tree-gets-its-wood.json
- **FIX. Step 2, when right.** "Water gives hydrogen and more" is vague and suggests the wood's oxygen comes from water. The oxygen in water is given out as gas. Fix: "Right. Water gives the hydrogen, but the carbon must come from elsewhere."
- **FIX. Step 3, reply to "oxygen".** "Which gas has carbon in its name?" nearly says the answer. Fix: "Leaves give oxygen out as they make food. Oxygen has no carbon in it. Which gas do you breathe out more of than you breathe in?" Then change hint 2 so it does not repeat: "Think of the gas that makes the bubbles in a fizzy drink."
- **NOTE. Step 2, hint 2.** "An atom cannot be made from a different kind of atom": add "inside a plant" to be exact.
- **NOTE (safety). Spare question 1, hint 3.** A candle under a jar: add "when a teacher covers a burning candle with a jar".

### g7/the-box-at-steady-speed.json
- Clean. It meets the "motion needs a leftover force" misconception directly. Heading MS-PS2 is right.
- **NOTE. Spare question 2.** Say the box is already sliding forwards, so "speeds up" is exact. "Friction acts backwards" is better than "pulls".

### g8/the-gas-that-got-away.json
- See BLOCKERS.

---

## FRENCH

### g2/est-ce-vivant.json
- **FIX. Step 1, wrong option "Il a changé de couleur".** Kittens' eyes do change colour as they grow, so an observant child is marked wrong for a true fact. Replace with "Il a changé de piles" (also heard: "piles", "changé de piles").
- **NOTE. Step 2.** "Une chatte" has a vulgar second meaning that older siblings will know. The French-track teacher may prefer "une lapine" with "des lapereaux" (question, board, hints and accepted answers).
- **NOTE.** "Arbre" is accepted for "palmier". Strictly a palm is not a tree. Accepting it in CE1 is fine.

### g3/circuit-electrique.json
- **FIX (strong). Step 4, hint 3.** "Une porte qui n'est pas ouverte, on dit comment ? Utilise le même mot" asks for the answer word itself and is not a worked example. The door also teaches the wrong picture: a closed door blocks, a closed circuit lets current pass. Fix: "Un bracelet défait a un trou : il est ouvert et il tombe. On l'attache : il fait tout le tour du poignet. Comment est-il alors ? Et le circuit de Hana ?"
- **FIX. Spare question 1, hint 2.** Same door problem. Fix: "Le chemin a un trou. Quel mot emploie-t-on pour un bracelet qui n'est pas attaché ?"
- **FIX. Spare question 1, hint 3.** Fix: "Il manque un rail au petit train : il ne fait plus le tour, son chemin est coupé. Un circuit coupé, est-il ouvert ou fermé ?"
- **FIX (safety). Spare question 2, when right.** A metal spoon and electricity need the warning here too. Fix: "Oui, la cuillère en métal. Le métal laisse passer le courant. C'est pourquoi on n'approche jamais de métal d'une prise du mur."
- The drawing in Step 3 is a closed loop in the file (the reading copy does not show this), so its hints work.

### g4/chaine-alimentaire.json
- Science and keys are right. The question rightly says "d'abord".
- **NOTE. Step 4.** A child may type only "plus" or "moins". Confirm the app replies sensibly.

### g5/separer-un-melange.json
- **FIX. Step 3, hint 2.** "Il suit donc le liquide" gives the choice away. Fix: "Les morceaux de sel dissous sont bien plus petits que les trous du filtre. Que font-ils ?"
- **FIX. Spare question 2.** "Décantation" is never taught in the lesson, so it cannot be a review question, and hint 2 spells the start and end of the word. Replace with a filtration question: "Karim verse de l'eau boueuse dans un filtre à café. La terre reste dans le filtre. Comment s'appelle cette méthode de séparation ?" Answer: "la filtration" (accept: filtration, filtrer, une filtration). Reply to "évaporation": "L'évaporation fait partir l'eau dans l'air. Ici, l'eau coule à travers le papier." Hint 1: "La terre n'est pas dissoute : elle peut être retenue." Hint 2: "Le nom de la méthode vient de l'objet que Karim utilise." Hint 3: "Dans une cafetière, la poudre reste en haut et le café coule. Quel nom donne-t-on à cette façon de séparer ?" When right: "Oui, la filtration. Le filtre retient la terre." Board: "eau boueuse | filtre | eau plus claire".
- **NOTE (safety). Spare question 1.** Iron filings are dangerous for the eyes. Add to the line when right: "On garde la limaille loin des yeux."
- **NOTE.** Same vocabulary point: magnets are not taught in the lesson either, but the property is familiar.

### g6/germination-des-lentilles.json
- **FIX. Main question, Step 2, spare question 1.** "Au froid du frigo, les lentilles ne germent pas" is not true as stated. Lentils are a cool-season seed and can germinate very slowly near 4 °C. A child who waits may see it. State the time:
  - Question: "Après 5 jours, seules A et C ont germé."
  - Step 2, when right: "Oui, la température. Au froid du frigo, les lentilles n'ont pas germé en 5 jours."
  - Spare question 1: "Après 5 jours, G, sur une étagère à 25 °C, a germé. H, au frigo à 4 °C, n'a pas germé."
- **FIX. Spare question 2.** Peas left under water run out of air. Fix: "Lina les fait tremper une nuit, puis les garde sur un coton humide, et ils germent."
- **NOTE.** The lesson says seeds need air, but no box tests it.

### g7/vitesse-moyenne.json
- Clean. All conversions and keys are right.
- **NOTE. Step 5 board** says "hier" while the question speaks of today. "Aujourd'hui" is better.

### g8/masse-et-transformation-chimique.json
- See BLOCKERS.

---

## NATIONAL (ARABIC)

### g4/shadows-and-sun.json
- **FIX. Steps 1, 2 and 5: the child's name نور also means "light".** In a lesson about light, «حركت نور الكشاف» reads as "the light of the torch moved". Use «سلمى» everywhere: «لنبدأ بتجربة سلمى», «حركت سلمى الكشاف حول القلم», «ماذا يقول جدول سلمى؟», «تجربة سلمى نموذج صغير», «حين نقلت سلمى الكشاف من يمين القلم إلى يساره».
- Directions are right, including the noon sun to the south in Cairo. The warning about looking at the sun is there. Heading fits.
- **NOTE.** The lesson correctly says we "see" the sun move. The teacher may add that the Earth turns, if the book does so at this point.

### g5/germination-fair-test.json
- **FIX. Spare question 2, hint 3.** The two cups that differ in light do not help here. Fix: «سمكة صغيرة تتنفس في الماء بخياشيمها، أما القطة فلا تستطيع أن تتنفس تحته. والبذرة تتنفس أيضًا. فما الذي لا يصل إليها وهي غارقة؟»
- **NOTE. Spare question 2 (safety).** It mentions boiled water. Add «غلاه شخص كبير».
- **NOTE. Step 1, when right.** «فينتفخ حجمها» is weak Arabic. Better: «فتنتفخ ويكبر حجمها».
- Science, key and heading are right. Beans, unlike lentils, do fail at fridge temperature.

### g6/water-leaves-the-plant.json
- **FIX. Step 3 board.** The bars 6 and 1 have no unit. Add «مل» or a title «كمية الماء في الكيس (مل)».
- **NOTE. Step 3, hint 3.** The two taps are hard to picture. Suggest: «لو علقنا قميصين مبللين، أحدهما بكمين والآخر بلا كمين، وجمعنا ماء أكثر تحت الأول، نسبنا الزيادة إلى الكمين. وما الذي نُزع من الغصن الثاني؟»
- **NOTE (safety).** Add once that plastic bags go on plants only, never near the face.

### g7/density.json
- **FIX. Spare question 2, when right.** «وهي كثافة النحاس»: copper is about 8.96. Fix: «وهي قريبة من كثافة النحاس».
- **NOTE. Step 5, hint 2** almost states the choice. Softer: «نقارن كثافة الجسم بكثافة الماء. متى يستطيع الماء أن يحمل الجسم؟»
- **NOTE.** Check that density is really in the lesson «المادة وخصائصها» in the current Preparatory 1 book, and how the book writes decimals and units. I only have the heading.
- All six calculations are right.

### g8/levers.json
- **FIX. "Arm" is never defined.** The whole calculation depends on it. Step 2, when right: «أحسنت. إنها نقطة الارتكاز. وذراع القوة هي المسافة بينها وبين القوة، وذراع المقاومة هي المسافة بينها وبين المقاومة.»
- **NOTE. Step 3, hint 3.** The price example is confusing. Suggest: «إذا وزعنا 12 تفاحة على 2 أخذ كل واحد 6، وإذا تضاعف العدد إلى 4 أخذ كل واحد 3. ماذا حدث للنصيب؟ والآن ماذا حدث للقوة؟»
- All calculations are right (50, 60, 70).

---

## DISCOVER (ARABIC)

### g2/moonlight.json
- **FIX. Step 4.** At night the child sees no sun, so "a torch in the sky" is puzzling. Extend the line when right: «مُمْتازٌ! الشَّمْسُ تُنيرُ القَمَرَ، حَتّى حينَ لا نَراها بِاللَّيْلِ.» Keep the warning about looking at the sun as it is.
- **NOTE (safety). Spare question 1.** Torch and mirror: add «وَلا نُوَجِّهُ النّورَ إِلى العُيونِ».
- **NOTE. Spare question 2, hint 3.** «مَنْ أَرْسَلَ» is for a person. Use «ما الَّذي أَرْسَلَ».
- Science, key and heading are right.

### g3/dripping-tap.json
- **FIX. Step 1, when right.** «وَهُوَ مُعْظَمُ ماءِ الأَرْضِ، فَلا نَشْرَبُهُ» says we do not drink it because it is most of the water. Fix: «صَحيحٌ. ماءُ البِحارِ مالِحٌ، فَلا نَشْرَبُهُ. وَهُوَ مُعْظَمُ ماءِ الأَرْضِ.»
- **NOTE.** The main question and both spares test multiplication, not water. The teacher should decide whether one spare should ask about salt and fresh water.
- Numbers, the 97 to 3 split and the "tell an adult" ending are right.

---

## Across all lessons
- **NOTE.** In questions that ask for one word (evaporation, roots, light), hint 3 changes the story but leads to the same word. It never says the word, so I accept it, but teachers should know it is not a fully different case.
- **NOTE.** The reading copies do not show whether a drawing is a line or a loop. Human reviewers need to see that.
