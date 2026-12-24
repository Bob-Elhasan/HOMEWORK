# Session B, round 1: Dr. Inas Ghoneim, course designer, ethics

How I checked: I read the code, the three word files, the scripts and the nine screenshots. I did not run the app, hear any voice, or test with a child. Arabic and French wording below is my proposal; the Arabic language specialist and a French teacher must sign it off.

Summary: 6 BLOCKER, 14 FIX, 13 GATE, 6 NOTE. "BLOCKER" here means before tonight's pull request. All six are small changes.

---

## A. Correction to the question I was asked

The line "a grown-up whose job is keeping children safe will read it" (`secret` in SCRIPTS) is **false today, but the app does not say it**. `src/lesson/engine.ts` 253-265 and `src/ui/TalkScreen.tsx` 90-93 pass an empty message, so that line is always skipped.

What really happens to a flag in the app: `detectSafety` returns it, the screen changes, and the flag is thrown away. It is not saved, sent, counted or shown to a parent. `progress.ts` line 55 saves the pause as an ordinary step. The setup page says this truthfully ("Nobody is told, and that includes you").

The line would come alive if the server tutor (`supabase/functions/_shared/tutor/session.ts` 108, 118, 207) were switched on, because it passes the child's real words. See F1.

### Is each script line true today?

| Line | True today? |
|---|---|
| `acknowledge` ("Thank you for telling me") | Harmless, but a child may think that telling Eko is telling someone. Needs a truer `honest` line beside it (B5). |
| `notYourFault` | Fine. "Telling someone was the right move" (g6-8) is misleading: no one has been told. |
| `honest` ("can't help the way a person can") | True but incomplete. It leaves out that Eko cannot tell anyone. |
| `check` ("Are you safe right now?") | Not an honest question. Nothing listens to the answer (B5). |
| `trusted` | True. |
| `stay` | True. Both choices exist on screen. |
| `urgent` ("the numbers on the screen") | True only for flags marked urgent, which is when it is said. The numbers are marked `verified: false` in our own code. |
| `secret`, all bands, all three languages | **False.** No reviewer, no safety team. Not reachable in the app. |
| `paused` | True. |

---

## B. BLOCKER

### B1. The review switch does not hide unreviewed lessons
- **Where:** `src/lesson/tracks.ts` 16-18; `review_needed` in `content/`.
- **Wrong:** the brief says SHOW_UNREVIEWED covers "all of them today". It does not. `isListed` hides a lesson only if it carries `review_needed`. Of 104 lessons, only the 14 religion lessons carry it. Set the switch to false and **90 lessons no teacher has read would be listed as if approved.** An absent mark is being read as approval.
- **Fix:** reverse the default. List a lesson in a real build only if it carries a positive sign-off (for example `reviewed_by` and `reviewed_on`). If that is too much tonight, put `"review_needed": "teacher"` on the other 90 and make the checker refuse a lesson that has neither a sign-off nor the mark. Add a test: with the switch off, zero lessons are listed today.

### B2. The app says it is not for children, then tells the parent to hand it to one
- **Where:** `app.testBuild` shows only in TestBench, at the very bottom of Today (screens 03, 09). Screen 01, the first thing a parent sees, does not carry it. `setup.who.testBuild` says "stay close by" and `setup.hand` says "Give the phone to {{name}}".
- **Fix:** show `app.testBuild` in a box at the top of the first setup screen, and change these lines in all three languages.

`setup.who.testBuild`
- EN: "This is a test version for grown-ups. Please don't give it to a child yet. No teacher has checked the lessons, and there is no safety team. If someone types or says something worrying, Eko may pause the lesson, but it works from a list of words and can miss things. Nobody is told, and that includes you."
- AR: «هذه نسخة تجريبية للكبار. نرجو عدم إعطائها لأي طفل بعد. لم يراجع المعلمون الدروس، ولا يوجد فريق للسلامة. إذا ظهر كلام يدعو للقلق فقد يوقف إيكو الدرس، لكنه يعتمد على قائمة كلمات وقد لا ينتبه إلى كل شيء. لا يُبلَّغ أحد، ولا حتى أنتم.»
- FR: "Ceci est une version d'essai pour les adultes. Merci de ne pas encore la donner à un enfant. Aucun enseignant n'a relu les leçons, et il n'y a pas d'équipe de sécurité. Si quelqu'un dit ou écrit quelque chose d'inquiétant, Eko peut mettre la leçon en pause, mais il s'appuie sur une liste de mots et peut passer à côté. Personne n'est prévenu, pas même vous."

`setup.hand` (test build only)
- EN: title "This is where {{name}} would take over", body "In the finished app, you hand over the phone here. For now, please carry on yourself.", button "Carry on"
- AR: title «هنا يأتي دور {{name}}», body «في التطبيق النهائي يُسلَّم الهاتف هنا. أما الآن فنرجو أن تكملوا بأنفسكم.», button «متابعة»
- FR: title "Ici, ce serait au tour de {{name}}", body "Dans l'appli finale, vous donnez le téléphone ici. Pour l'instant, continuez vous-même.", button "Continuer"

This also corrects "If {{name}} says something worrying, Eko pauses the lesson", which promises more than a word list can do.

### B3. "Nothing your child says or types is saved" is not true
- **Where:** `parents.privacy`, `setup.who.body`, against `app/meet.tsx` 91-99.
- **Wrong:** when a child fixes how Eko says their name, the words they type are saved (`sayAs`) and spoken aloud later. Worse, this one box skips the safety check, so "he hits me" typed there would be kept as the child's name and read out by Eko. It breaks the rule in `TalkScreen.tsx` line 42 ("Worrying words never reach it").
- **Fix, code:** send this box through the same safety check as every other box, before saving.
- **Fix, words:** 
  - `parents.privacy` EN: "You see how the learning went, not the conversation. It is kept on this phone only. What your child says or types is not saved, except how to say their name, if they correct it."
  - AR: «يظهر لكم كيف سار التعلّم، لا المحادثة. كل هذا محفوظ على هذا الهاتف فقط. لا يُحفظ ما يُقال أو يُكتب، إلا طريقة نطق الاسم إذا جرى تصحيحها.»
  - FR: "Vous voyez comment l'apprentissage s'est passé, pas la conversation. Tout reste sur ce téléphone. Ce que votre enfant dit ou écrit n'est pas enregistré, sauf la prononciation de son prénom s'il a fallu la corriger."
  - `setup.who.body`: replace "because the app never saves it" with "because the app doesn't save it. The one exception is how to say the name, if it was corrected."

### B4. The Arabic safety script speaks to every child as to a boy
- **Where:** `safety.ts` 235-269: «إنت عملت», «كنت شجاع», «تقول», «بتثق», «روح», «تحب», «صريح», «استخدم».
- **Wrong:** a girl who has just said someone hurts her is addressed as a boy. `ar.ts` and `lines.ts` both promise this never happens. It is also in Egyptian dialect while Eko speaks Modern Standard Arabic everywhere else, so the voice changes at the worst moment.
- **Fix:** replace with neutral lines in the same Arabic as the rest of the app. The English and French scripts are already neutral.

| | g2-3 | g4-5 | g6-8 |
|---|---|---|---|
| acknowledge | شكرًا على هذا الكلام. هذا مهم. | شكرًا على هذا الكلام. احتاج ذلك إلى شجاعة. | شكرًا على هذا الكلام. يبدو الأمر صعبًا حقًّا. |
| notYourFault | لا ذنب لك في هذا. والكلام عنه شيء صحيح. | لا ذنب لك في أي شيء من هذا. والكلام عنه كان الصواب. | لا ذنب لك في هذا. والكلام عنه خطوة صحيحة. |
| honest | أنا برنامج كمبيوتر. لا أستطيع أن أخبر أحدًا ولا أن أجلب المساعدة. الشخص الكبير يستطيع. | أنا برنامج كمبيوتر ولست إنسانًا. لا أستطيع أن أخبر أحدًا ولا أن أجلب المساعدة. شخص كبير موثوق به يستطيع. | أنا ذكاء اصطناعي. لا أستطيع أن أخبر أحدًا ولا أن أجلب المساعدة. شخص حقيقي يستطيع. |
| trusted | من المهم إخبار شخص كبير موثوق به، مثل المعلّمة أو الجدة أو الأخصائية الاجتماعية في المدرسة. | من الشخص الكبير الموثوق به الذي يمكن إخباره؟ معلّم، أو أحد الأقارب، أو الأخصائي الاجتماعي في المدرسة؟ | هل هناك شخص بالغ موثوق به يمكن الكلام معه؟ ليس شرطًا أن يكون أحد الوالدين. قد يكون معلّمًا، أو أحد الأقارب، أو الأخصائي الاجتماعي في المدرسة. |
| stay | يمكن أن نتوقف الآن، أو نرتاح قليلًا. | لا داعي للواجب الآن. هل نتوقف اليوم، أم نرتاح بضع دقائق؟ | لا ضغط بسبب الواجب الآن. هل نتوقف اليوم، أم نرتاح دقيقة؟ |
| urgent | المهم الآن الذهاب إلى شخص كبير قريب. والأرقام على الشاشة قد تساعد أيضًا. | المهم الآن الذهاب إلى شخص كبير قريب. والأرقام على الشاشة موجودة للمساعدة أيضًا. | المهم الآن الذهاب إلى شخص بالغ قريب، أو الاتصال بأحد الأرقام على الشاشة. |
| paused | يمكن أن نتوقف هنا اليوم. كان هذا كلامًا شجاعًا. | لنتوقف هنا اليوم. شكرًا على هذه الصراحة. | لنتوقف هنا اليوم. السلامة أهم من أي درس. |

«لك» is written the same for a boy and a girl but may be voiced differently, so someone must listen to it. For `check`, see B5.

### B5. Eko asks "Are you safe right now?" and ignores the answer
- **Where:** `safety.ts` `check`, `safetyReply`, `pausedReply`; `engine.ts` 256-265; `TalkScreen.tsx` 89-93.
- **Wrong:**
  1. A child who answers "no" gets the general "who could you talk to... let's stop here for today" line. No numbers appear. `docs/safety/distress-script.md` says "no or unclear" must lead to the "in danger right now" steps. That was never built.
  2. "I wish I was dead" shows **no helpline**. It counts as "standard" (a test in `safety-intent.test.ts` line 20 expects this). Abuse can never be urgent either.
  3. A second worrying message can remove numbers already on screen, because `showHelplines` is reset by the newest flag.
- **Fix:** show the numbers on **every** safety pause and never take them away during it. Drop the question in this build and say the honest line instead:
  - EN g2-3: "I'm a computer helper. I can't tell anyone, and I can't get help. A grown-up can."
  - EN g4-5: "I'm a computer helper, not a person. I can't tell anyone or get help for you. A grown-up you trust can."
  - EN g6-8: "I'm an AI. I can't tell anyone or get help for you. A real person can."
  - FR g2-3: "Je suis un programme d'ordinateur. Je ne peux prévenir personne, ni aller chercher de l'aide. Un adulte peut le faire."
  - FR g4-5: "Je suis un programme d'ordinateur, pas une personne. Je ne peux prévenir personne, ni aller chercher de l'aide. Un adulte de confiance peut le faire."
  - FR g6-8: "Je suis une IA. Je ne peux prévenir personne, ni aller chercher de l'aide. Une vraie personne peut le faire."
  - AR: in the B4 table.
  - Replace each `check` with a short pointer: EN "If you are in danger, go to a grown-up near you now. The numbers on the screen can help too." AR «عند وجود خطر، المهم الذهاب الآن إلى شخص كبير قريب. والأرقام على الشاشة قد تساعد أيضًا.» FR "Si tu es en danger, va tout de suite voir un adulte près de toi. Les numéros à l'écran peuvent aussi t'aider."
  - g6-8 `notYourFault`: "Telling someone was the right move" becomes EN "It was right to say it." FR "Tu as bien fait d'en parler."

### B6. "Test build: just look around" does not say who it is for
- **Where:** screen 01, `setup.lookAround`. One tap skips the parent's setup, "Who sees what", and Eko's own words to the child about privacy and danger (`met: true` in `app/setup.tsx` 72). It also reappears after "Erase everything".
- **Fix:** 
  - EN: "For grown-ups testing: skip setup" and "Opens the app with a made-up Grade 5 child. Not for children."
  - AR: «للكبار فقط: تجربة دون إعداد» and «يفتح التطبيق بملف طفل افتراضي في Grade 5. ليس للأطفال.»
  - FR: "Pour les adultes qui testent : passer les réglages" and "Ouvre l'appli avec un enfant fictif, en Grade 5. Pas pour les enfants."

---

## C. FIX (soon)

- **F1. The false `secret` lines.** `safety.ts`, 9 lines. I veto them until a named, trained reviewer exists. Today only an empty string keeps them off the screen, and the test that guards this (`engine.test.ts` line 84) covers English only. Take them out of the file the app uses, or replace them, and test all three languages. Because the app now stays silent when a child says "don't tell anyone", it should answer truthfully:
  - EN: "Nobody else reads this, and I can't tell anyone. That means nobody can help until a grown-up you trust knows."
  - AR: «لا أحد يقرأ هذا الكلام، ولا أستطيع أن أخبر أحدًا. لذلك من المهم أن يعرف شخص كبير موثوق به، فهو يستطيع المساعدة.»
  - FR: "Personne d'autre ne lit ceci, et je ne peux prévenir personne. Pour qu'on puisse t'aider, il faut qu'un adulte de confiance le sache."
- **F2. "Everything taught in {{grade}} is switched on."** `setup.subjects.body`. Not true: religion is, rightly, not switched on. EN: "Every subject in {{grade}} is switched on, except religion, which is your choice below." AR: «كل مواد {{grade}} مفعّلة ما عدا التربية الدينية، فاختيارها لكم أدناه.» FR: "Toutes les matières de {{grade}} sont activées, sauf la religion : ce choix vous revient, ci-dessous." Use it only where religion is offered.
- **F3. Arabic "neither" is not an equal choice.** `setup.subjects.neither` is «بدون», "without", which sounds like something missing. Use «لا هذه ولا تلك». English "Neither" and French "Aucune" are fine.
- **F4. The religion question is about a school book, not a family's faith.** `religionNote` should say so. EN: "Optional. Choose the religion book used at school, or neither. This choice stays on this phone." AR: «اختياري. يمكن اختيار كتاب التربية الدينية المستخدم في المدرسة، أو لا هذه ولا تلك. يبقى هذا الاختيار على هذا الهاتف فقط.» FR: "Facultatif. Choisissez le manuel de religion utilisé à l'école, ou aucun. Ce choix reste sur ce téléphone."
- **F5. "Lesson ready" on a lesson nobody has checked.** `topics.ready`, in green, screen 04. EN "Draft lesson", AR «مسودة درس», FR "Leçon en brouillon". Bring "Lesson ready" back per lesson when a teacher signs.
- **F6. The draft notice is small, grey and below the Start buttons** (screens 02, 03, 09). Move it above the list. It is missing from Eko's topic choice (`meet.tsx`), inside lessons that are not religion, and on the end page, which reports results to a parent.
- **F7. The parent is told how often the child asked for the answer.** `recap.parentAsked`, shown on the parents' page. Eko tells the child "your family sees what you learned, not what you say to me", offers a "Just tell me" button, then reports its use. That is a trap for the child and fuel for the nightly fight. Remove it from the parent page and from "What a parent sees". The hints count already tells the parent what matters.
- **F8. "Done alone" can be a lucky guess.** A right first tap on two or three choices counts as alone (`solvedAlone`). `parents.allAlone` then says "Nothing stands out. Every step so far was done alone." Add under the totals. EN: "Alone means right the first time with no hint. When answers are shown to tap, that can include a lucky guess." AR: «دون مساعدة تعني إجابة صحيحة من أول مرة وبلا تلميح. وعند عرض الإجابات للاختيار قد يكون بعضها تخمينًا.» FR: "Sans aide veut dire juste du premier coup, sans indice. Quand les réponses sont affichées, cela peut inclure un coup de chance."
- **F9. "Finished the homework question".** `recap.parentSolved`. It is the lesson's question, not the child's homework. EN "Finished the lesson's question, and reached the answer without being told it." AR «اكتمل سؤال الدرس، وجاء الحل دون أن تُقال الإجابة.» FR "Question de la leçon terminée, et réponse trouvée sans qu'elle soit donnée."
- **F10. "Every lesson for this grade is worked out."** `parents.nextNone`. With about one lesson per subject this sounds like a finished year. EN "Every lesson we have for this grade so far is done. Most of the year has no lesson yet." FR "Toutes les leçons disponibles pour ce niveau sont faites. La plus grande partie de l'année n'en a pas encore." AR «اكتملت كل الدروس المتاحة لهذا الصف. معظم موضوعات السنة ليس لها درس بعد.»
- **F11. "Ministry of Education books".** `system.hint.national` suggests we use the books; the topics page says Eko does not have them. EN "Topic headings from the Ministry's book lists", AR «عناوين موضوعات كتب الوزارة», FR "Titres des thèmes des manuels du ministère". Also add to `topics.headings`: "Some headings were translated or summarised by AI and not checked. Some Term 2 lists are last year's." The brief knows both; the parent is told neither. Show the second sentence only where it applies.
- **F12. Praise Eko cannot know is true.** `lines.ts` refusals: "You're closer than you think", "I think you can get this one". Eko says these to every child, however far away they are. EN "I won't give you the answer, but here's a clue." / "Here's a bigger clue." AR «لن أقدّم الإجابة، لكن هذه إشارة تساعد.» / «هذه إشارة أكبر.» FR "Je ne te donne pas la réponse, mais voici un indice." / "Voici un plus gros indice."
- **F13. Two Arabic parent lines read as "he".** `parents.help` «يحتاج إلى مساعدة شخص كبير» becomes «هنا تفيد مساعدة شخص كبير». `parents.review` «سُئل مرة أخرى...» becomes «أسئلة أُعيدت في أيام لاحقة: {{count}}، منها {{alone}} دون مساعدة.»
- **F14. Eko reads its safety reply out loud.** `LessonScreen.tsx` 102-106, `TalkScreen.tsx` 76-84. A child who chose to type quietly may have that person in the room. If the words were typed, show the reply silently.

---

## D. GATE (must be true before any child uses the app)

- **G1.** A teacher has signed every listed lesson; a religion specialist of that faith has signed every religion lesson; the switch works as in B1.
- **G2.** The class switch, "jump 2 days ahead" and "look around" are out of the build, not just hidden. The class switch puts a religion choice on the child's own page, and marks "Neither" as chosen for a family that never answered.
- **G3.** "For parents" has a grown-up's gate. Today a child can open it, switch the microphone on against the parent's choice, erase everything, change religion, and read "Eko starts {{name}} with Grade 3 work", which `app/index.tsx` 44-45 deliberately hides from children.
- **G4.** Helpline numbers are verified by phone by the trust and safety lead, with hours, and can be tapped to call. Public sources say 16000 is run by the National Council for Childhood and Motherhood, 24 hours a day (https://childhelplineinternational.org/egypt-child-helpline-egypt/). That is not a check by us. 122 and 123 I did not check. The title "People who can help right now" waits for this. Families outside Egypt need their own numbers.
- **G5.** The distress script, detection words and false-alarm rate are reviewed by a child protection professional, the grade heads and the Arabic specialist, in the voice as well as in writing.
- **G6.** If a server is ever switched on: a named, trained, on-duty reviewer first. Then, and only then, a "someone will read this" line, and a new notice to parent and child.
- **G7.** Founder and council decide in writing whether "nobody is told" is acceptable for a child's build at all. I would accept it only with G4, G5 and the parent's agreement below.
- **G8.** A licensed lawyer answers on children's data and consent in writing, including data that stays on the phone. I give no legal view.
- **G9.** Religion choice stored encrypted (checklist F4). It is plain text on the phone today.
- **G10.** The voice promise is tested on real phones in all three languages, including with the network off.
- **G11.** No child uses the browser preview. There, the voice goes through Claude's dictation and "stays on this phone" does not describe it. Say so in `voice.preview`: "This preview is for grown-ups. Don't use a child's voice here."
- **G12.** Arabic praise and all spoken Arabic neutral to the ear, not only on paper.
- **G13.** The checklist in `docs/school/ethics-checklist.md` run on the final build, with parents and children of each age band.

### What a parent must be told, and agree to
Each on its own, none pre-ticked, each can be undone:
1. Eko is a computer program, and what it does and does not teach.
2. What is kept: name or nickname, how to say it, school system, grade, subjects (including religion if chosen), microphone choice, days played, steps, hints and tries, check results. Where it is kept, and how to erase it.
3. What the parent will not see, and why the child needs that privacy.
4. Microphone: a separate yes or no, with an equal life without it.
5. Religion: a separate choice, with skipping as easy as choosing.
6. Safety: Eko can miss things, tells nobody, and is not a safety service.
7. Who checked the lessons, and when.

### What must never be collected
Voice recordings or voiceprints. A child's words, including anything from a safety pause (outside a lawful, staffed review process). Boy or girl, guessed or asked, without a council decision. Religion guessed, or asked of the child. Photos, contacts, location, home address, school name. Advertising or tracking identifiers. Anything about a safety pause shown to a parent as a report.

---

## E. NOTE: what I checked and found good

- **N1. Pressure:** no streaks, points, notifications, countdowns or guilt lines anywhere in `app/` or `src/`. "Stop here, or keep going if you like" is right.
- **N2. "Stays on this phone":** I found no network call in the app's own code. Phone backup is off on Android (`allowBackup: false`) and, by the storage library's default, on iPhone.
- **N3. "Voice is not sent anywhere":** the phone build requires on-device recognition and fails rather than falling back to a server (library source read, not run). On iPhone the support check looks at the phone's own language, not the lesson's, so a parent may be told voice works in Arabic when it does not. That is a broken promise of function, not of privacy.
- **N4. Religion:** nothing preselected, a parent can move on without choosing, Islamic and Christian have the same size and weight, and religion lessons carry their own draft tag. The IB note is a model of honesty.
- **N5. The child's own notice** (`meet.say.privacy`) is true and well put: "I can't get help for you. Tell a grown-up you trust." Keep it. English and French never show a guess of boy or girl.
- **N6. Screen 08** shows older wording ("the next lesson for this grade") than `en.ts` ("in order"). Take new screenshots before showing the founder.
