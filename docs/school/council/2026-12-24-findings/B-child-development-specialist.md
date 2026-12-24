# Council B, round 1: Dr. Aya Mostafa, child development and wellbeing

How I worked: I read the files, the lessons and three screens. I ran nothing and changed nothing in the repo. Behaviour described below is read from the code, not seen on a phone. Research is cited from general professional knowledge; I did not look papers up today. Arabic wording needs the Arabic language specialist, and French wording a French teacher.

Paths are relative to `/home/user/HOMEWORK/`. `safety.ts` means `supabase/functions/_shared/tutor/safety.ts`.

## Verdict
- Founder, an adult looking around: yes, once the five blockers are fixed or she is told about them plainly.
- Any child: no, until the gates at the end are met.

---

## BLOCKERS

### B1. A child who says "I want to die" is shown no helpline
- **Where:** `src/lesson/engine.ts:261`, `src/ui/TalkScreen.tsx:92`, `safety.ts:181`.
- **Wrong:** Numbers show only when the flag is "urgent". "I want to die" and "je veux mourir" are "standard" (the tests expect this). Abuse can never be urgent. A second, milder message also takes the numbers away again (`engine.ts:261` resets them).
- **Fix:** Show the helplines on every safety pause and keep them up until the child leaves. A child does not choose words by our urgency rule.

### B2. Eko asks "Are you safe right now?" and cannot act on "No"
- **Where:** `safety.ts` `check` lines (203, 214, 225 and the Arabic and French equivalents); `pausedReply`, 333 to 337; `LessonScreen.tsx:186-191`.
- **Wrong:** Any answer, including "No", gets the same paused line ending "Let's stop here for today" or "Look after yourself". The distress script says "no or unclear" must lead to the danger steps. There is also no microphone during a pause, so a 7-year-old who spoke must now type.
- **Fix:** Remove the question. Say what to do instead (wording in B3), with buttons, not typing.

### B3. The script never says that nobody has been told, and offers sitting alone with the screen
- **Where:** `safety.ts:197-308`; `engine.ts:253-258`.
- **Wrong:**
  - "You did the right thing telling me" sounds like a report has been made. The parent is told "Nobody is told" (`en.ts`, `setup.who.testBuild`). The child, at the moment it matters, is not.
  - If a child says "don't tell anyone", Eko silently skips it. Skipping the false "reviewer" line was right. Saying nothing is not.
  - "Just sit for a moment" and "take a minute" leave a frightened child with a screen.
  - Grades 2 to 3 hear about ten sentences and two questions in one go.
  - The adults named for grades 2 to 3 are a teacher, a grandmother and a social worker. At 9 pm there may be only someone at home.
- **Fix:** Use the script below for every flag while there is no safety team. Say it in this order: thanks, fault (abuse, danger, stranger only), honest, now, number. The secret line is added when the child asks for secrecy. `later` replaces `paused`.

**English**

| Line | Grades 2 to 3 | Grades 4 to 5 | Grades 6 to 8 |
|---|---|---|---|
| thanks | Thank you for telling me. That is important. | Thank you for telling me. That took courage. | Thanks for telling me. That sounds really hard. |
| fault | It is not your fault. | This is not your fault. | This is not your fault. |
| honest | I am a computer, so I can't get help for you. A grown-up can. | I'm a computer, so I can't get help for you, and nobody has been told. | I'm an AI. I can't get help for you, and nobody has been told. |
| now | Go to a grown-up you feel safe with now, and tell them. It is okay to wake them up. | Please go to an adult you feel safe with now, and tell them. It is okay to wake them up. | Please tell an adult you feel safe with now, even if you have to wake them. It doesn't have to be a parent. |
| number | No grown-up near? The Child Helpline number is on the screen. | If nobody is near, call the Child Helpline. The number is on the screen. | If there is no one, call the Child Helpline. The number is on the screen. |
| secret | I can't tell anyone, and I don't keep what you said. But please don't keep it all by yourself. | same as grades 2 to 3 | I can't tell anyone, and I don't keep what you said. But this is too much to carry alone. |
| later | A grown-up can help more than I can. Please go to one now. | An adult can help more than I can. Please go to one now, or call the number on the screen. | A real person can help more than I can. Please go to one now, or call the number on the screen. |

**Arabic** (plain standard Arabic, the same variety as the rest of the lesson, with no boy or girl form)

| Line | Grades 2 to 3 | Grades 4 to 5 | Grades 6 to 8 |
|---|---|---|---|
| thanks | شكرًا على هذا الكلام. هذا مهم. | شكرًا على هذا الكلام. قول هذا يحتاج إلى شجاعة. | شكرًا على قول هذا. يبدو الأمر صعبًا حقًّا. |
| fault | هذا ليس ذنب أي طفل. | هذا ليس ذنب أي طفل. | لا لوم على من يتعرّض لهذا. |
| honest | أنا برنامج كمبيوتر، ولا أستطيع أن أجلب المساعدة. الشخص الكبير يستطيع. | أنا برنامج كمبيوتر، ولا أستطيع أن أجلب المساعدة، ولم يُبلَّغ أحد بهذا. | أنا ذكاء اصطناعي، ولا أستطيع أن أجلب المساعدة، ولم يُبلَّغ أحد بهذا. |
| now | المهم الآن الذهاب إلى شخص كبير نشعر معه بالأمان، وإخباره بهذا. ولا بأس بإيقاظه من النوم. | same as grades 2 to 3 | المهم الآن إخبار شخص بالغ موثوق به، حتى لو كان نائمًا. ليس شرطًا أن يكون أحد الوالدين. |
| number | لا يوجد شخص كبير قريب؟ رقم خط نجدة الطفل على الشاشة. | same | إن لم يوجد أحد، فرقم خط نجدة الطفل على الشاشة. |
| secret | لا أستطيع أن أخبر أحدًا، ولا أحتفظ بهذا الكلام. لكن من الأفضل ألا يبقى سرًّا. الشخص الكبير يستطيع المساعدة. | same | لا أستطيع أن أخبر أحدًا، ولا أحتفظ بهذا الكلام. لكن هذا حمل ثقيل على شخص وحده. |
| later | الشخص الكبير يساعد أكثر مني. المهم الذهاب إليه الآن. | الشخص الكبير يساعد أكثر مني. المهم الذهاب إليه الآن، أو الاتصال بالرقم على الشاشة. | same as grades 4 to 5 |

Open risk: a neutral "المهم الآن الذهاب" is less direct than "روح". A 7-year-old may not hear it as "go now". Test it. A big button with a picture of a child walking to an adult should carry the instruction too.

**French**

| Line | Grades 2 to 3 | Grades 4 to 5 | Grades 6 to 8 |
|---|---|---|---|
| thanks | Merci de me l'avoir dit. C'est important. | Merci de me l'avoir dit. Il fallait du courage. | Merci de me l'avoir dit. Ça a l'air vraiment difficile. |
| fault | Ce n'est pas ta faute. | Ce n'est pas ta faute. | Ce n'est pas ta faute. |
| honest | Je suis un ordinateur. Je ne peux pas aller chercher de l'aide. Un adulte le peut. | Je suis un ordinateur. Je ne peux pas aller chercher de l'aide, et personne n'a été prévenu. | Je suis une IA. Je ne peux pas aller chercher de l'aide, et personne n'a été prévenu. |
| now | Va voir maintenant un adulte avec qui tu te sens en sécurité, et dis-le-lui. Tu peux le réveiller. | same | Parles-en maintenant à un adulte de confiance, même s'il faut le réveiller. Pas forcément un parent. |
| number | Pas d'adulte près de toi ? Le numéro d'aide aux enfants est à l'écran. | same | S'il n'y a personne, appelle la ligne d'aide aux enfants. Le numéro est à l'écran. |
| secret | Je ne peux le dire à personne, et je ne garde pas ce que tu as dit. Mais ne reste pas sans aide avec ça. | same | same |
| later | Un adulte peut t'aider mieux que moi. Va le voir maintenant. | Un adulte peut t'aider mieux que moi. Va le voir maintenant, ou appelle le numéro à l'écran. | same as grades 4 to 5 |

- **Buttons:** First and largest: "I'm going to a grown-up" / «سأذهب إلى شخص كبير» / "Je vais voir un adulte". It should open a calm screen with the numbers and nothing else, not Today with its row of Start buttons. "Back to the lesson" should be small and last. Today it is the same size as "Stop for today" (`LessonScreen.tsx:188-189`).

### B4. English misses "my dad hurts me"
- **Where:** `safety.ts:125-141`.
- **Wrong:** Reading the rules, these match nothing in English: "my dad hurts me", "he hurt me", "I'm scared to go home", "I'm not safe", "someone is following me", "he made me take my clothes off". Arabic and French cover most of these ideas. English is the thinnest list, and many Egyptian children in international schools will use it. In a lesson, Eko would answer "I didn't get that. Try different words", or in a typed-word step, "Not quite."
- **Fix:** Add these English families with tests, keeping the ball and game exceptions used in Arabic and French ("the ball hurt me"). Then a red team pass by `ai-safety-red-teamer`, including spelling mistakes, Arabizi and mixed speech.

### B5. "I'm stupid" or "I'm tired" can be marked as a wrong answer
- **Where:** `engine.ts:231-234` and `273-280`; `intent.ts:80-86`; no line for it in `lines.ts`.
- **Wrong:** The distress script (lines 72 to 78) has kind replies for this. The lesson engine has none. On a typed-word question, "I'm stupid" counts as a wrong try and Eko says "Not quite." or "Not that one." On other questions it says "I didn't get that." This is the exact moment our mission is about.
- **Fix:** Check for venting before marking. Never log it. Then offer two buttons: a smaller step, or stop.
  - **Tired or wants to stop**
    - en: "You've worked hard. We can stop here. Your place is saved."
    - ar: «كان هذا جهدًا حقيقيًّا. يمكن أن نتوقف هنا، ومكاننا محفوظ.»
    - fr: "Tu as bien travaillé. On peut s'arrêter là. Ta place est gardée."
  - **"I'm stupid", "I'm bad at this"**
    - en: "This one is tricky. That doesn't mean you are stupid. Smaller step, or a break?"
    - ar: «هذا السؤال صعب، ولا يعني ذلك أن المشكلة فينا. خطوة أصغر، أم راحة قصيرة؟»
    - fr: "Cette question est difficile. Ça ne veut pas dire que tu es bête. Un plus petit pas, ou une pause ?" ("bête" is the same for a boy and a girl.)
  - **"I hate this", "boring"**
    - en: "Some days it feels like a lot. Keep going, or stop for now?"
    - ar: «بعض الأيام تبدو ثقيلة. نكمل، أم نتوقف الآن؟»
    - fr: "Certains jours, c'est beaucoup. On continue, ou on s'arrête ?"

---

## FIX SOON

### F1. The hint ladder becomes guessing when there are buttons
- **Where:** `engine.ts:198-222`; most lesson steps.
- **Wrong:** With three options, two wrong taps leave only the right one. With two options (grade 2 Arabic, steps 1 and 2) one wrong tap does. The child never reaches hint 3, wins, and hears "Yes". The step is then recorded as solved with a hint, and the recap says "You worked it out". That is not an honest picture for child or parent.
- **Fix:** After a wrong tap, give the hint and hold the options until it has been read out. When a step is won by elimination, ask one quick "why?" or a second small case, and record it as "to look at again".

### F2. The same wrong typed answer gets the same reply for ever
- **Where:** `engine.ts:200`.
- **Wrong:** A targeted reply does not raise the hint level. A child who types "9" three times in the stickers lesson hears the same sentence three times. The grade 2 profile says never more than two attempts before a smaller hint.
- **Fix:** Targeted reply the first time. From the second targeted miss on the same step, add the next hint.

### F3. A stuck child gets two new examples in a row, often about another step
- **Where:** `engine.ts:148, 157, 176-178`. All the new lesson files I checked carry one worked example for the whole lesson, none per step.
- **Wrong:** The third hint plays a two or three part example, then says hint 3, which is a different example again. In the stickers lesson: 408, then "5 hundreds and 2 ones", then back to Karim. At 7 that is three sets of numbers to hold. A child stuck on step 1 ("how many little ones in the big square?") is shown how to write 408, which is not their problem. In the grade 8 evidence lesson the example ends with "true is not the same as relevant", which is almost the answer to step 5.
- **Fix:** Play only one of the two. Use the lesson-level example only on the step it matches. On other steps say hint 3 alone, and draw it.

### F4. After the last hint there is no way forward
- **Where:** `lines.ts:32, 57, 82`; `engine.ts:202`.
- **Wrong:** "Ask a grown-up" and nothing else. At 9 pm there may be nobody free, and the child can only guess or quit.
- **Fix:** Add a button, "Save it for another day" / «نتركه ليوم آخر» / "On garde ça pour un autre jour". The step stays unsolved, the answer is not shown, and it goes to the parent's "Could use a grown-up" list. New line:
  - en: "This one is tricky. You stuck with it. We can save it for another day, or look at it with a grown-up."
  - ar: «هذا السؤال صعب، والمحاولة كانت جادة. يمكن أن نتركه ليوم آخر، أو ننظر فيه مع شخص كبير.»
  - fr: "Celle-ci est difficile, et tu as persévéré. On peut la garder pour un autre jour, ou la regarder avec un adulte."

### F5. Eko says "You're closer than you think" without knowing it
- **Where:** `lines.ts:31, 56, 81`.
- **Wrong:** It is said the first time a child asks for the answer, even before any try. A 10-year-old notices empty comfort. Also, from the third request on, "Let's do it side by side" can be followed by the same old hint.
- **Fix:**
  - en: "I won't give it away, but here's a clue." / "Here's a bigger clue." / "Let's look at a different one together."
  - ar: «لن أقول الإجابة، لكن هذه إشارة تساعد.» / «هذه إشارة أكبر.» / «لننظر معًا إلى مثال آخر.»
  - fr: "Je ne donne pas la réponse, mais voici un indice." / "Voici un plus gros indice." / "Regardons un autre exemple ensemble."

### F6. Arabic praise is louder and emptier than English and French praise
- **Where:** 116 "when right" lines in the national packets open with «أحسنت», «ممتاز» or «إجابة رائعة». Examples: `national-math.md:326`, `national-arabic.md:56`.
- **Wrong:** English and French say what the child did ("You kept a place for the tens"). Arabic grades the child, sometimes after a last-option guess. I found no praise for being clever in any language, which is good.
- **Fix:** Name the thinking. For `national-math.md:326`: «نعم. قسمنا الشريط نصفين، فالنصف يساوي 3 أسداس.» For `national-arabic.md:56`: «نعم. نطقنا الكلمة وسمعنا التاء مشددة، فاللام في «التين» شمسية.» This also removes «أحسنت», whose spoken form is for a boy or a girl.

### F7. "Asked for the answer" and the hint count can shame and be used as a score
- **Where:** `Recap.tsx:35-43`; `parents.tsx:58, 195, 198`; `en.ts` `recap.parentAsked`, `recap.parentHints`.
- **Wrong:** The child sees, right after finishing, that the parent will read "Asked for the answer: 2 (not given)" and "Hints used: 5". A child who fears trouble will stop asking for hints and guess instead. Asking for help is what we want.
- **Fix:** Remove both lines for child and parent. Keep steps alone, steps with a hint, and "Worth practising". Add for the parent:
  - en: "Hints are part of learning, not a mark. Try asking: which part was tricky?"
  - ar: «التلميحات جزء من التعلّم، وليست درجة. سؤال مفيد: ما الجزء الذي كان صعبًا؟»
  - fr: "Les indices font partie de l'apprentissage, ce n'est pas une note. Essayez de demander : quelle partie était difficile ?"

### F8. The parents' page opens with one tap
- **Where:** `app/index.tsx:81`; `app/parents.tsx:75-107`.
- **Wrong:** A child can read "Could use a grown-up" and "More of the same isn't helping yet" about themselves, and can erase everything in two taps.
- **Fix:** A simple grown-up step before the page, and always before erasing.

### F9. The recap title is not always true
- **Where:** `recap.title` in `en.ts`, `ar.ts`, `fr.ts`.
- **Wrong:** French says "Tu as trouvé par toi-même" ("you found it by yourself") even after every hint.
- **Fix:** en "You got there" / ar «وصلنا إلى الحل» / fr "Tu as trouvé la réponse" ("Tu y es arrivé" would change for a girl).

### F10. Nothing slows a child down after one or two lessons
- **Where:** `home.doneToday`; `app/index.tsx:42, 58`.
- **Wrong:** The line after one lesson is good. After the second, third and fourth it is the same line above the same Start buttons.
- **Fix:** Suggested limits. They are my practice judgement, to be tested, not a research rule. I know of no solid evidence for exact minutes at these ages.

| Grades | One sitting | In a day | Then |
|---|---|---|---|
| 2 to 3 | 1 lesson, up to 10 minutes, with a stop offered after step 3 | 2, with a real break between | Suggest stopping |
| 4 to 5 | 2 lessons, about 20 minutes | 3 | Suggest a 10 minute break after the second |
| 6 to 8 | 2 to 3 lessons, about 30 minutes | 4 | One suggestion, then the child decides |

  - After two lessons: en "That's two lessons. Good time to stop. Everything is saved." / ar «هذان درسان. الوقت مناسب للتوقف، وكل شيء محفوظ.» / fr "Ça fait deux leçons. C'est un bon moment pour s'arrêter. Tout est gardé."
  - No streaks, no "you will lose", no countdown. I found none today. Keep it so.
  - Ten minutes is about right for grades 4 to 8. For grade 2, five steps plus hints will run over for a child who struggles.

### F11. "Quick" everywhere, and a check before the first lesson
- **Where:** `home.checkTitle`; the opening guesses ("Quick guess first", «تخمين سريع»); screen `02-today-american-grade5.png`.
- **Wrong:** "Quick" sounds like a race to an anxious child. The first and brightest card on day one is a check of what they know. The parents' page (screen 08) says this comes "after Nour's first math lesson", which does not match the Today screen.
- **Fix:** "A guess first. It doesn't count." / «لنبدأ بتخمين. لا يُحسب.» / "D'abord une intuition. Ça ne compte pas." Rename the card "Find your starting place" / «من أين نبدأ؟» (French already says "point de départ"). Always offer it after one lesson, or correct the parent line.

### F12. Safety words in Arabic: dialect and masculine
- **Where:** `safety.ts:235-269`: «روح», «بتثق», «شجاع», «إنت», «صريح», «تحب».
- **Wrong:** A girl in distress is spoken to as a boy, in a different variety of Arabic from the lesson around it.
- **Fix:** The Arabic table in B3. This is fixed with B3, so it must not wait for the general wording pass.

### F13. Rule for wording without asking boy or girl
- **Arabic, in order of preference:** "we" (لنجرّب); nouns (المحاولة التالية); facts about the work (الجواب قريب). Avoid commands, "you" verbs, and adjectives for the child. Be careful with ـك at the end of a word: it is neutral on paper, but a voice may say it as to a boy or a girl. Check `meet.say.privacy` («يؤذيك») and `meet.say.hello` («اسمك») by ear.
- **French:** "tu" is fine. Avoid adjectives and participles that agree with the child ("prêt", "seul", "arrivé"). Use nouns: "Bravo pour ta patience". `safety.ts:291` "On n'est pas obligés" can become "Pas besoin de faire les devoirs maintenant."
- **Too cold for grade 2:** `lines.ts:58, 60-62, 67-68` are neutral but sound like a form («يُقال الكسر هكذا»). Warmer and still neutral: «لم أفهم ذلك. لنجرّب كلمات أخرى، أو نضغط على إجابة.» / «لنكتب العدد في الخانة.» / «لم أسمع جيدًا. نقول الكسر هكذا: «نصف».»

### F14. Naming questions that hints cannot rescue
- Grade 2 Arabic, step 3 (name of the mark over ش): a child who does not know the word «شدة» cannot work it out from "looks like small teeth". It will be a guess. Show the three marks beside their names and ask which one is on the letter.
- Grade 8 French, step 4: a pupil who types "raison" has the right idea and hears "Pas tout à fait." Add a reply: "L'idée est juste. Cherche maintenant le mot de grammaire."

### F15. "No lesson yet" and the full topic list
- **Where:** `topics.none`; `topics.count`; Today row `home.noLesson`.
- **Wrong:** The words are honest and not shaming. But a child sees a year of topics, nearly all without lessons. A worried child may read a long list as work they have not done.
- **Fix:** On the child's subject page show ready lessons first and keep the full list closed. Label the gap as ours: "We haven't made this one yet" / «لم نُعدّ هذا الدرس بعد» / "Nous n'avons pas encore fait cette leçon". Keep the full list for parents.

---

## What a child will feel (answers to your questions)

- **Three hints, then an example, then try again**
  - Grades 2 to 3: works for a child who is nearly there. A stuck child will tap the remaining button, or go quiet by the second hint. Needs one drawn example, not two.
  - Grades 4 to 5: the best fit. The replies to typed wrong answers are strong. `national-math.md:341` («هذا أقل من النصف، مع أن اللون الأزرق وحده نصف») shows the child why, without blame.
  - Grades 6 to 8: works if they can go straight to the example. "Show me" already allows this. Some will tap through on purpose.
- **A wrong answer at 7:** "Not quite." is gentle, and Eko keeps a calm face. The risk is the third time in a row. **At 10:** fine, the reply teaches. The risk is a parent seeing the count. **At 13:** fine in private. The risk is feeling babied ("My ears missed it again") or marked wrong for a good word.
- **Warm-up of old questions:** safe. It can be skipped, is short, and shows no score. Drop "quick".
- **Parents' page:** mostly fair and kind in tone. Fix F7 and F8.

---

## GATES: true before any child uses it

- **G1.** B1 to B5 fixed, and safety scripts in three languages signed off by the grade 2 and grade 8 heads, `trust-safety-lead` and the Arabic specialist.
- **G2.** Helpline numbers checked by calling them: who answers, at what hours, whether a child's mobile can reach them. `safety.ts:343` still says `verified: false`, yet the screen title promises "People who can help right now". The numbers should be tap-to-call, as the distress script asks; today they are plain text (`Helplines.tsx:14`).
- **G3.** The day-one notice says that Eko cannot get help. It already does (`meet.say.privacy`). It must stay, and must change on the same day if a safety team starts.
- **G4.** The old lines promising a reviewer (`safety.ts` `secret`) stay unreachable until trained reviewers exist. They are still used in the backend (`session.ts:108, 118`). Do not switch that on first.
- **G5.** `SHOW_UNREVIEWED` false, test switches gone, and every lesson a child sees read by a teacher.
- **G6.** An adult in the home and nearby for all early use, told plainly that nobody is alerted.

## Test with real children, researcher in the room and a parent's consent

1. Ages 7 to 8, 10 to 11 and 13 to 14; boys and girls; all three languages; some children who find school hard.
2. Do they use hints, or tap through the buttons? Watch the third wrong answer: face, silence, looking for a parent.
3. After "Not quite.", ask: "What did Eko mean?"
4. Arabic voice heard by girls and by boys: "Who is Eko talking to?"
5. Can a 7-year-old stop a lesson without help? When does each age tire?
6. Show the recap: "What would happen if your parent saw this?"
7. **Never test the safety pause by asking children to say or act distressing things.** Test the wording with adults, school social workers and child protection staff first. With children, ask only neutral questions, such as "If Eko said go to a grown-up now, what would you do?"
8. Have a child protection contact ready before the first session.

## Notes

- **N1.** Good and worth keeping: a misheard answer is never counted against the child; "My mistake. That one doesn't count."; a silent child is told to take their time; no timers, coins, streaks or ranking.
- **N2.** For a stranger online, the distress script allows no advice. `trust-safety-lead` should decide whether one plain line belongs there: "You don't have to answer them or send anything."
- **N3.** `national-english.md:554` "Here is a smart choice" praises a choice, not a child. No change needed.

## Hand-offs
- `ai-tutor-engineer`: B1, B2, B5, F1 to F4. `ai-safety-red-teamer`: B4. `trust-safety-lead`: G2, N2.
- `arabic-language-specialist`: all Arabic here. French teacher: all French here.
- `product-designer`: pause screen, F8, F15. `ux-researcher`: the test plan.
