# Council session A, round 1 positions

Question: Are the first-draft lessons accurate and sound enough (a) to show the founder in a test build tonight and (b) to hand to human teachers for review? Which lessons or lines must be fixed or pulled first?

Each member's detailed findings are in /tmp/council/findings/A-<name>.md.

## Dr. Fathy Abdel-Aziz, Head of Arabic (hod-arabic)
**Position.** (a) Yes, show the seven Arabic lessons tonight, labelled as drafts. (b) Yes to human teachers, after the FIX items. No veto. All 21 answer keys are right; I found no wrong grammar fact and no final answer given away.
Fix first: Grade 2, step 3: the sheen carries two marks, so the question has two true answers. Grade 3, step 4: the correct «لِمَ» is marked wrong. Grade 6: the question uses the passive, a Preparatory 1 topic. «أحسنت»: 55 uses in 30 files, all subjects. `ar.ts`: «هل اسمك» and «يؤذيك» make the voice choose a gender.
**Evidence.** I worked every question and compared the Ministry headings, not the book pages. Grades 3 and 7 cover only part of their headings. The rest is classroom judgement.
**Main risk.** Two engine faults, found by reading the code, not running it: typing the whole sentence («الحديقة واسعة») is marked right; the leak guard also filters safety replies, so a child in danger could hear a study prompt. The Arabic safety script addresses every child as a boy: a BLOCKER before children use it. Neutral wording is in my findings.
**What would change my mind.** A book page contradicting a rule, or a voice that misreads «التِّين» or the case endings.

## Dr. Shereen Kamel, Head of Math (hod-math)
**Position.** (a) Tonight: yes, once seven one-spot blockers are fixed. (b) Teachers: yes, after the FIX items. All answer keys are correct; I reworked all 29 lessons.
**I veto until fixed:** National G2 `addition-regrouping`: tens and ones columns are drawn reversed, so 27 looks like 72. French CE2 `multiplier-en-decomposant`: step 4, hint 3 lists the answer, 12.
**Fix the line or pull:** International G2 `hundreds-tens-ones`: step 1, hint 3 calls a 2 by 10 rectangle a square. Older lessons, hints that say the answer: `add-unlike-denominators` (step 5, hint 3), `subtract-unlike` (step 4, hint 3), `add-decimals` (step 3, hint 2), `percent-of-a-number` (step 1, hint 3).
**Evidence.** French and national codes match our catalog headings. Code: `TableBoard.tsx` reverses Arabic columns; not seen running. Mission rule 1: in the ten older lessons, hint 3 is usually the child's own problem, not a different example. Not checked: Ministry or French book pages.
**Main risk.** The automatic check passed all seven. Also, "-12" is marked right in G7 `subtracting-negative-numbers` until the minus sign repair.
**What would change my mind.** A screenshot showing 27 with the tens on the left would lift that veto. A Ministry page with different digits, letters or equation direction would make me hold the national lessons.

## Dr. Medhat Shafik, Head of Science (hod-science)
**Position.** (a) Yes tonight, for 21 of my 23 lessons, with the draft label. I veto `international/science/g8/the-gas-that-got-away` and `french/science/g8/masse-et-transformation-chimique` until fixed or pulled. (b) Not yet: 16 more lessons need small line fixes first.
**Evidence.** I worked every question; no numeric key is wrong. English g8 (physics): its balloon test would "lose" about 1.4 g to air buoyancy, teaching the misconception it fights. It also invites sealing a fizzing bottle. French g8 (safety): a fizzing tablet is shut in a small flask, with no warning. French circuit, g3: the "closed door" hint asks for the answer word and misleads, since closed doors block. French lentils, g6: lentils can sprout slowly in a fridge. Arabic levers, g8: "arm" is never defined. NGSS: our catalog gives two topics the code MS-PS1, so English g8 shows the wrong heading.
**Main risk.** A child copies a sealed fizzing experiment at home.
**What would change my mind.** I lift the veto once the blocker lines are corrected and I reread them. A Ministry book contradicting a lesson would make me pull it. I had only the headings, not the books.

## Dr. Hoda Sabry, Head of Social Studies (hod-social-studies)
**Position.** (a) Tonight: yes for class-vote and before-writing, after quick fixes. I veto farming-water (g6), africa-rain-plants (g7) and fatimid-timeline (g8) until their giveaway lines are fixed. (b) Teachers: yes, after the FIX items.
**Evidence.** I worked all 15 answer keys; all are right. The flagged dates are standard (general knowledge). g6: Eko rules out rain and the Nile, then points to "the third source". g7: step 1 dismisses the only wrong option; a spare hint says an accepted answer. g8: the on-screen question answers steps 1 and 2, and a hint rings the right card. g4: 14 of 30 votes is called "الأغلبية" (majority). g5: "جد آدم" (Adam's grandfather) may suggest the Prophet Adam in a prehistory lesson; "صنعوا الحجر" says villagers made stone. All five: «أحسنت» is spoken.
**Main risk.** "Lesson ready" overclaims. By catalog heading, g8 claims five states' civilisation but teaches mostly subtraction; g5 claims the historical eras but only reaches their start. I had headings, not the Ministry books.
**What would change my mind.** The blocker lines corrected and replayed: I lift the veto. A Ministry page contradicting a date or term: I pull that lesson.

## Dr. Ibrahim El-Feky, Head of Islamic Religion (hod-islamic)
**Position.** I veto g7 `al-hilm` as written: hide it until it is reworded and I have re-read it. The other six may be shown in the founder's test build, with their tag, once tonight's blockers are fixed. Hide any that are not. No child or family sees any of the seven before a qualified human signs. After the FIX items, all seven can go to the specialist.
**Evidence.** I read all seven lessons, the JSON fields the packet omits, and our catalog; no Ministry book. g7: repeats the wording of a well-known hadith («يملك نفسه عند الغضب»), unmarked. g4: «لا يتكل على أحد» can sound opposed to التوكل على الله. All seven: the on-screen question gives away earlier steps. g4, g5, g8: a board shows a step's answer. In g4, a spare question also contains an accepted answer. Clean: no verses, rulings, comparisons or gendered commands. «أحسنت» needs replacing 14 times. Grade 8 headings: they match our stored scan of the 2026/2027 Term 1 contents page.
**Main risk.** Unmarked scripture wording passes the automatic check, and I may have missed more. I am an AI reviewer, not the specialist.
**What would change my mind.** Hide all seven if the build could reach any family, or if fixes cannot be re-read tonight. I would lift the veto after re-reading a corrected g7.

## Dr. Nabil Guirguis, Head of Christian Religion (hod-christian)
**Position.** I veto g5 washing-feet-humility as written: keep it out of the build until it is fixed and I have re-read it. (a) Tonight: g4 may be shown now. g2, g3, g6, g7 and g8 may be shown once their blockers are fixed. All carry their tag, for the founder only, never a child. (b) The human specialist gets them after the FIX items too. g8 also waits for the curriculum data engineer to confirm its source: the catalog lists the Term 1 book, and my role file looks out of date.
**Evidence.** I read every line against the catalog headings and section 9, and checked the stories from memory. I opened no Ministry book or Bible. No verse is quoted, no churches are compared, and all headings match. g5: its definition implies the Lord did not see Himself as higher than others. It also makes Him a guessing game and mentions the supper. g2: the ten asked for mercy, not healing. A spare question counts the nine who did not return. g3, g7, g8: answers given away. g6: teamwork "made the work possible", and "prayer" is redirected.
**Main risk.** A screenshot of an unreviewed religion lesson reaching a family or church.
**What would change my mind.** If blockers cannot be fixed tonight, show only g4. If a child may use the phone, hide all seven.

## Dr. Adel Barakat, Chief Course Designer (course-designer-chief)
**Position.** (a) Yes tonight, if the BLOCKERs are fixed first; otherwise pull those lessons. (b) To teachers only after the FIX items. All 19 final answer keys are right. 11 lessons have a BLOCKER: English international G2, G4; English national G2, G3, G5, G6, G7, G8; ICT G5, G7, G8. None needs a rewrite.
**Evidence.** I worked every question and read the marking code; I did not run the app. National English G6 teaches "I am here since eight o'clock", the very error it should cure. ICT G8 says read a link to the first slash, which fails on `https://`. National English G2 marks "That is my grandma" wrong. Several hints say the answer (mission rule 1): national English G2, G3, G5, G6, G7, G8; ICT G7. The app plays one shared example at every step's third hint. It gives away a step in nine of my lessons.
**Main risk.** That shared example probably affects all 92 lessons, and the automatic check misses it. I propose an engine rule: no shared example on choice steps.
**What would change my mind.** For no: that fix cannot be made tonight. For softer: a teacher showing these hints still leave children thinking. I have not checked the Ministry books, only their headings.

## Dr. Inas Ghoneim, Course Designer for Ethics (course-designer-ethics)
**Position.** (a) Tonight: yes, after four small wording fixes. Religion drafts may appear, tagged, on the founder's phone only. If those fixes slip, hide all 14, both faiths alike. (b) Teachers: yes, after my FIX items, and once the page says an AI wrote the lessons.
I veto: showing the four lessons below unfixed; any child using a lesson no named human has signed off; showing religion drafts to anyone else before a specialist of that faith approves.
**Evidence.** Christian g2, step 2, hint 2: «الرب يسوع أحبهم واستجاب لطلبهم» states belief and links love to healing. Christian g3, step 1, hint 1: «شعب الله» stated as fact. Christian g4, step 1, hint 3 («جدي... أمي») and national English g2, step 4, hint 3 ("my dad"): Eko claims a family. Four hints rule out every wrong option. ICT g8 never reassures a child who already clicked. Replies to wrong answers are kind.
**Main risk.** The brief is wrong about `SHOW_UNREVIEWED`. Set to false, it hides only the 14 religion lessons; every other draft would still reach children (`isListed`, `src/lesson/tracks.ts`).
**What would change my mind.** Named sign-offs, by faith for religion, and a tested gate covering every subject. A specialist's objection would make me hide that lesson.
