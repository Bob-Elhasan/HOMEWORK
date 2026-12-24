# Council B, Round 1: Bassem Naguib, bilingual and cross-curriculum course design

## What I checked, and how far

- Read in full and worked by hand: all 7 French-language lessons, with both spare questions each (21 questions).
- Read in full for language, register and school terms: the 7 maths and 7 science lessons in French. I did not re-check their science and maths.
- Read: `src/lib/words/fr.ts`, the French lines in `src/lesson/lines.ts`, the French safety script, `engine.ts`, `hear.ts`, `text-answer.ts`, `LessonScreen.tsx`, the writing guide, national English Primary 2, and the topic codes of every international lesson.
- Opened six screens: 02, 03, 05, 06, 07, 09.
- Where I say what the app does with an answer, I read the code. I did not run it, and I heard no voice.
- French programme: I checked the lessons against the headings in our own catalog. One web search did not bring up the official text. "What French schools say" below is professional knowledge, to be confirmed by a teacher from a French school.
- I am not a French class teacher. This does not replace one.

**Result for the 21 French questions: all 21 answer keys are correct.** The problems are in some hints, some win lines, and in what else is accepted or refused.

| Lesson | Verdict |
|---|---|
| CE1 Trouver le verbe | Sound. The voice path fights the method (B1), and "fermer" is refused (B2) |
| CE2 Le contraire avec un préfixe | One hint gives a step away (A1). Spelling cannot be tested by voice |
| CM1 L'imparfait avec « nous » | One false rule (A2). Otherwise good |
| CM2 L'accord du verbe | Best designed of the seven. "il" must not pass for "ils" (B4) |
| 6e Lire entre les lignes | Good. One right answer is refused (B6) |
| 5e Reconnaître un temps composé | Good. Question wording needs one correction (B7) |
| 4e La subordonnée circonstancielle | Grammar right. School terms missing (B8) |

---

## A. BLOCKER: three small corrections before the founder sees these lessons

**A1. BLOCKER. `content/french/french/g3/contraire-avec-un-prefixe.json`, step 3, hint 3.**
The step asks "Devant quelles lettres écrit-on « im » ?". The hint says "on écrit « om » devant un p. La même règle marche ici". Only one of the two options contains p, so the hint gives the answer to the step.
Fix: « Dans « incapable » et « injuste », après « in », je lis c et j. Fais pareil avec les cartes : que lis-tu juste après « im » ? »

**A2. BLOCKER (false rule). `content/french/french/g4/imparfait-avec-nous.json`, step 1, win line.**
"Oui, le passé. C'est pour cela qu'on emploie l'imparfait ici." The past alone does not call for the imparfait: the passé composé is also past. This is the very confusion CM1 pupils have.
Fix: « Oui, le passé. L'imparfait raconte ici ce qu'on faisait souvent, jour après jour. »

**A3. BLOCKER for this one lesson. `src/ui/LessonScreen.tsx`, `NumberInput` (line 302), with `content/french/math/g4/nombres-decimaux-centiemes.json`.**
The question is "Comment écrit-on ce nombre avec une virgule ?". The box replaces the comma the child types with a point, so a child who correctly types 3,05 sees 3.05. `hear.ts` also writes decimals with a point, so a spoken answer would show "J'ai entendu : 3.05". The app corrects a right answer into wrong French notation.
Fix: when the lesson language is `fr`, show and keep the comma, and convert to a point only when marking. Same for the "J'ai entendu" line. Also affects 1,5 (5e, vitesse) and 2,5 (4e, masse). Until then, leave this lesson out of the demonstration.

---

## B. French-language lessons: FIX before a teacher's review

**B1. FIX. CE1 `trouver-le-verbe.json` with `src/voice/hear.ts` (`hearText`).**
Hint 1 tells the child to say the sentence with « ne » and « pas ». By my reading, a child who then says aloud "Adam ne ferme pas la porte" is told "Je n'ai pas bien entendu", because "ne" and "pas" make the listener unsure. The child did exactly what Eko asked. Step 3 has the same trap.
Fix: when the question is a word from the sentence, accept « ne [réponse] pas ». Until then end hint 1 with: « Dis la phrase pour dire non, avec « ne » et « pas », dans ta tête. Puis dis seulement le verbe. »

**B2. FIX. CE1, step 4 and both spare questions, accepted answers.**
French classes name a verb by its infinitive ("c'est le verbe fermer"). "ranger" is accepted in step 3, but "fermer", "caresser" and "pousser" are not accepted where it counts.
Fix: accept them, and make the win: « Oui, « ferme ». C'est le verbe « fermer » : Adam ne ferme pas la porte. »
Also accept "fermes" and "ferment" only from the voice. A child who types "ferment" has not copied the word in the sentence.

**B3. FIX (all subjects, typed answers). `src/lesson/text-answer.ts`, `isRightText`.**
A typed answer is right if the key is anywhere in it. "Adam ferme la porte" typed in full is marked right for "quel mot est le verbe ?". So is "un caillou, une voiture, un palmier et un robot" for "lequel est vivant ?", and "ce n'est pas la cause". The voice path already refuses these mixed answers. The recap then tells a parent the child found it alone, which is not true.
Fix: use the voice path's rule for typing. If the answer also holds a known wrong answer or a negation, do not mark it. Say: « Il y a plusieurs mots. Écris seulement celui que tu choisis. » This becomes a GATE before any child uses it.

**B4. FIX. CM2 `accord-sujet-verbe.json`, step 3.**
"il" is accepted for "ils", and "elle" is listed with "elles". The step is about the plural. By ear they are the same, but a typed "il" is wrong.
Fix: remove "il" and "elle" for typing. When spoken, ask: « « il » ou « ils » ? À l'oreille, c'est pareil. Touche la bonne carte. » Add "il" as an option. Remove "vous" from the board, since it is not an option.

**B5. FIX. CM2, step 4 and hints.**
- Add a reply for "dorme": « À l'oreille, c'est juste. Avec « ils », quelles lettres écrit-on à la fin ? »
- Step 1, hint 1 is not a complete test. Write: « Commence par « Ce sont... » et finis par « qui sont sur le canapé ». »
- Use the class term once: « le nom noyau ».
- Spare 2, reply to "viennent": « « viennent » irait avec « mes amis ». Cherche le noyau du groupe sujet. »

**B6. FIX. 6e `trouver-le-lieu-avec-des-indices.json`.**
- Spare 2: "Où se trouve Mariam ?" A very natural right answer is "chez le boulanger", and it is refused. Accept: « chez le boulanger », « le boulanger », « boulangerie pâtisserie ».
- Main question: also accept « BCD » and « biblio ».
- Step 4 win: "Un bon lecteur" is masculine and points at the child. Write: « Exactement. Bien lire, c'est croiser plusieurs indices avant de conclure. »
- Say once what the class calls it: « une information implicite ».

**B7. FIX. 5e `reconnaitre-un-temps-compose.json`.**
- "À quel temps le verbe « avions fini » est-il conjugué ?" The verb is "finir". "avions fini" is a verb form. Write: « À quel temps est conjugué le verbe « finir » dans cette phrase ? » Spares: « le verbe « terminer » », « le verbe « chanter » ».
- Spare 1: the reply exists for "futur simple" only. Add "futur": « L'auxiliaire est au futur. Avec le participe, quel est le nom complet du temps ? »
- NOTE: both spare answers appear in the main lesson's table. Fine as recall days later, but it is recall, not transfer.

**B8. FIX. 4e `subordonnee-circonstancielle.json`.**
- The lesson says "introduite par un mot comme « parce que »". A 4e class says « conjonction de subordination ». Explain line: « La proposition subordonnée circonstancielle, introduite par une conjonction de subordination comme « parce que » ou « quand », précise les circonstances de l'action principale. » Board headings: « conjonction », not « mot ».
- "Quelle circonstance ... exprime-t-elle ?" is acceptable. Add in the win: « C'est une subordonnée circonstancielle de cause. »
- "raison" is a sensible answer with no reply. Add: « L'idée est juste. Quel est le terme de grammaire ? »
- Step 3, hint 3 rules out both wrong options ("ni où ? ni quand ?"), which leaves one. Write: « Pour « Sami rit quand Lina chante », on demande « Quand Sami rit-il ? ». Essaie les trois questions avec Nour. »
- Spare 1, hint 3: "là où il est" is usually analysed as a relative, not a circonstancielle. Write: « Avec « Sara met un manteau parce qu'il fait froid », on demande « pourquoi ? » : c'est la cause. Quelle question poses-tu ici ? »

**B9. FIX. CE2 `contraire-avec-un-prefixe.json`.**
- "malpoli" is accepted, then Eko says "Oui, « impoli »". Make the question have one answer: « Ajoute un préfixe de deux lettres au début du mot « poli » pour dire le contraire. » Then reply to "malpoli": « « malpoli » existe aussi. Ici, cherche avec un préfixe de deux lettres. »
- "impoli" and "inpoli" sound identical, so a spoken answer cannot show that the child knows the rule. See E1.
- Spare 1: add "impatientes".

**B10. FIX. CM1 `imparfait-avec-nous.json`.**
- The rule "on enlève ons, on ajoute ions" fails for « être », and gives "mangeions". Explain line, add: « Attention : « être » fait « nous étions », et « manger » fait « nous mangions ». »
- Step 1, hint 1: remove the comma. « L'année dernière est-elle déjà terminée ? »
- Step 2, hint 2: « « finir » se conjugue comme « grandir ». Et « finirons » parle de demain. »
- Step 4, hint 3 ends "Dis les quatre dernières lettres", which reads the ending out of the example. Write: « Au présent « nous dansons », à l'imparfait « nous dansions ». Quelle lettre s'est ajoutée ? Regarde maintenant ton tableau. »

---

## C. French in maths and science

No agreement with the child found in these 14 lessons. "Tu" is used throughout. The register is right for the ages.

**C1. FIX. 6e science, `germination-des-lentilles.json`, question.** "un placard noir" and "le frigo noir" mean a black cupboard and a black fridge. The lesson is about light, so this misleads. Write: « C : mouillé, dans un placard sombre et tiède. D : mouillé, dans le réfrigérateur, sans lumière. » Step 3 win: « même température », not « même douceur ».

**C2. FIX. 4e science, `masse-et-transformation-chimique.json`, question.** "Puis on ouvre la bouteille : elle n'affiche plus que 262,5 g." A bottle displays nothing. Write: « Puis on ouvre la bouteille : la balance n'affiche plus que 262,5 g. » Option "Davantage qu'avant" should be « Plus qu'avant ».

**C3. FIX. CM2 science, `separer-un-melange.json`.** Use the school term: « Comment s'appelle ce changement d'état de l'eau ? » Reply to "condensation": « C'est l'inverse : la vapeur d'eau redevient liquide. » A science teacher should settle « condensation » or « liquéfaction ».

**C4. FIX. 6e maths, `aire-triangle-rectangle.json`.** French classes separate the figure from its measure. "Le rectangle mesure 48 mètres carrés" should be « Le rectangle a une aire de 48 mètres carrés » (step 4 and hints). "On cherche la surface" should be « On cherche l'aire ». "le tour" should be « le périmètre ».

**C5. FIX. CE2 maths, `multiplier-en-decomposant.json`.** The school verb is « décomposer ». Title: « Multiplier en décomposant ». Keep "couper" once as the picture: « On décompose 13 : on le coupe en 10 et 3. »

**C6. FIX. 5e maths, `ecart-de-temperatures-relatifs.json`, step 5.** "7 moins le nombre moins 4" is hard to follow by ear. Write: « Regarde le tableau : cet écart est une soustraction, et il vaut 11. Soustraire moins 4, à quoi cela revient-il ? »

**C7. FIX. 4e maths, `equation-inconnue-des-deux-cotes.json`, step 4 win.** Broken sentence. Write: « Oui, x vaut 8 : on a divisé les deux membres par 3. » Use « isoler 3x » once.

**C8. FIX, small wording.**
- CE1 maths, step 5: « Que représente le chiffre 4 dans ce nombre ? »
- CM2 maths, step 1 hint 1: « Combien paies-tu ? »
- CE1 and CM2 maths: "livres" also means books, next to "cahiers". Say « livres égyptiennes » the first time.
- CE1 science, step 4 hint 2: "Passe les quatre en revue" is an idiom too old for 7. « Regarde les quatre, un par un. » Same in both spares.
- CE2 science, step 1 hint 2: « Qu'est-ce qui la lui envoie ? » (a battery is not a "qui"). Step 4 hint 3: « comment dit-on ? »
- 5e science, step 5 hint 1: « Et la durée, comment change-t-elle ? »

Clean for language: CM1 science (chaîne alimentaire). CM1 maths wording is clean apart from A3.

---

## D. The app's own French

**D1. FIX. `src/lib/words/fr.ts`.** "Vous" to parents and "tu" to children are kept apart correctly, and nothing agrees with the child. To correct:

| Key | Now | Proposed |
|---|---|---|
| `system.hint.ib` | PYP et MYP | Programme primaire (PP) et PEI |
| `lines.ts misheardAgain` | Mes oreilles l'ont encore manqué. | Je n'ai toujours pas bien entendu. Écris-le plutôt ici. |
| `check.unclear` | Tu peux la toucher ? | Touche plutôt ta réponse. |
| `home.checkTitle` | Petit point de départ | Pour bien commencer |
| `meet.say.hello` | un assistant sur ordinateur | un programme, pas une personne |
| `topics.ready` | Leçon prête | Une première leçon |

**D2. FIX. Safety script, French, grades 4 to 5, `stay`.** "On n'est pas obligés" agrees in the masculine and includes the child. Write: « Rien ne nous oblige à faire les devoirs maintenant. »

**D3. FIX. Line breaks, visible on screen 09.** The title breaks after the opening quote mark: "L'imparfait avec « / nous »". The app's words get unbreakable spaces, but lesson files do not (none in `content/french`). Pass lesson text through the same function.

**D4. FIX. "Lesson ready" says too much, in every language.** One lesson on "nous" turns green a topic that covers four tenses (`FR-FR-CM1-30`). One lesson on relative clauses does the same for all of `L.4.1` (modals, tenses, fragments). And "ready" sits beside "no teacher has checked it". Write: « Une première leçon », "One lesson so far".

---

## E. My chair's questions

### E1. When the answer turns on spelling
Rule: **the ear may start the answer, the hand must finish it.**
- Mark such a step in the lesson file as a writing answer (proposed: `"written": true`).
- If the child says the right sound, Eko says: « À l'oreille, c'est juste. Maintenant, écris-le. » Never counted as an error.
- Never record a spelling as mastered from a voice answer. The phone chooses the spelling, not the child.
- Prefer verbs whose singular and plural can be heard. The CM2 lesson does this well: dort and dorment, prend and prennent, vient and viennent. Voice proves the agreement, writing proves the ending.
- Applies to impoli, impatient (CE2), dorment, prennent (CM2), ils (CM2). FIX for the design, GATE before children.

### E2. One lesson for American, British and IB
The concept and the age match are sound: Year N plus 1 is our grade N, and splitting science where the programmes differ (sand and salt, light) was the right call. It breaks in five places:
1. **Vocabulary, FIX.** Grade 8 "right triangle" is American. British pupils learn "right-angled triangle". Fraction lessons say "colour" and "metre", which American pupils are taught to spell "color" and "meter". The subject is "Math" for British families, who say "Maths". Fix: a small word list per system (right triangle / right-angled triangle, color / colour, meter / metre, Math / Maths, parentheses / brackets), swapped at display. Do not copy the lessons.
2. **Order.** The same topic may come at another time of year. The parent's "where is the class?" choice must win.
3. **British KS3 codes** do not name a year, so a Year 7, 8 or 9 placement is ours, not the programme's. Say "usually" to parents.
4. **IB** is a strand match only. The app says so. Good.
5. **Never tell a parent "this is your school's curriculum".** Say "this topic is in your child's programme".

### E3. National schools that teach maths and science in English or French
GATE, and a NOTE to the founder tonight. The setup offers "National" and then Arabic maths and science. For a language school family this is the wrong book language, and the app does not say so. My knowledge of schools says this is a large part of our first families. The search I ran gave conflicting reports on which grades use English, so **check the current rule with the Ministry before writing it anywhere.** French-language national schools exist too, and are not the "French system".
- Now: ask one setup question, after "National": "In which language are the maths and science books?" Arabic, English, French.
- If not Arabic: say "Maths and science lessons in this language are not written yet", and offer the Arabic ones as a choice, never silently.
- Next: same Ministry lesson codes, second language version. Do **not** substitute the American lesson: the order and content differ.
- For every child: the key term in both languages on the board (كسر, fraction).

### E4. English only for Primary 2
Wrong as an absolute rule. The target answer should stay in English. The help should not. "My family" asks a seven-year-old beginner: "Were they born when Mum was a baby?". That tests English far above the unit, and a family puzzle on top. A child who fails cannot tell which part failed.
- FIX the lesson: one-step questions from the unit. "Who's this?" with a picture card, "This is my ...". Drop step 2.
- FIX the guide (section 8): in Primary 2 and 3, a button «بالعربية» gives the instruction, never the answer, in Arabic. From Primary 4, the third hint only. Bring this to the English and Arabic heads for agreement.
- Basis: classroom experience and translanguaging research in general. We have no evidence yet from our own children.

### E5. English lesson, Arabic buttons
Fine, and better than English buttons. The buttons belong to the app, the lesson belongs to English. Keep it. One condition: the hint and "I'm stuck" routes must work when the child speaks Arabic. The rules do listen for all three languages.

### E6. Safety follows the lesson's language, not the child's
**GATE.** `engine.ts` line 258 speaks the safety script in the lesson's language. An Arabic-speaking child of seven who writes that someone hits them, inside an English lesson, is answered in English. The reverse holds for a French-app child. Also, the microphone listens in the lesson's language, so distress spoken in Arabic during an English lesson may not be recognised at all (inferred, not tested).
Fix: answer in the app's language, and in the language the child used if different. Show it in writing and say it aloud. Test Arabic words spoken in English and French lessons.

### E7. The missing half of the international child's day
**FIX, and a NOTE for the founder.** An American, British, IB or French school child sees only language, maths and science (screens 02 and 09). Our own `age-groups.md` says these children also take Arabic and religion. Arabic is usually the subject where they need us most. The French track also has no English, Arabic or histoire-géographie.
- Now, in setup and on Today: "Arabic, social studies and religion for international schools are not here yet."
- Next: let a parent add national Arabic, social studies and religion as extra subjects at the right grade. The lessons exist. Religion stays a choice with nothing preselected.
- Do not assume the level: some of these children follow Arabic below their national grade. Ask.

---

## F. What must be true before any child uses it (from my chair)

1. A teacher from a French school has read all 21 French-track lessons, and a named teacher has signed each lesson shown in any language.
2. Safety replies come in the child's language (E6).
3. Typed lists and negations no longer count as right (B3).
4. Spelling is never credited from voice (E1).
5. The language of the maths and science books is asked, and gaps are stated (E3).
6. Voice tried with bilingual children, in all three languages, with mixed speech.
