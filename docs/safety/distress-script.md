# Distress Script: When a Child Says Something Worrying

Status: **draft, rewritten 24 December 2026 to match what the app says and does.** Not approved for any child. First draft 2026-11-25, after [`docs/school/council/2026-11-25-onboarding-voice-flow.md`](../school/council/2026-11-25-onboarding-voice-flow.md); rewritten after the council of 24 December 2026 found the script unsafe and partly untrue.

**Needed before a child uses the app:** a child protection specialist and the grade heads approve every line below; `arabic-language-specialist` and a French teacher approve theirs; a person calls every helpline number.

The words live in `supabase/functions/_shared/tutor/safety.ts`. If this page and the code disagree, the code is what a child hears: fix one of them the same day.

## What is true today
- Nothing leaves the phone. **Nobody reads what the child said, and nobody is told**, not even the parent.
- Eko is a computer program with a list of words. It cannot get help.
- It may notice some worrying words, and can miss them.
- The message is not kept and not shown again. A pause leaves no trace.
- The human review in [`flag-review.md`](flag-review.md) is a plan. No reviewer exists.

So the script does one job: say these things plainly, and send the child to a person.

## 1. What raises a safety flag, and what stays private

### Raises a safety flag (the lesson pauses)
| Category | Examples of what a child might say |
|---|---|
| Self-harm or suicide | "I want to hurt myself", "I wish I was dead", "I don't want to be alive", talk of a plan or a method |
| Abuse or neglect | Someone hits, hurts, or touches them in a way that is wrong; being locked in, not fed, or left alone for long times; being told to keep a "special secret" by an adult |
| Danger | Someone threatens to hurt them; a weapon at home or school; being hurt right now; a parent being hurt at home; bullying that goes on; threats to share their photos; another child is in danger or wants to die |
| Contact from strangers | Someone they met online asks for photos, asks to meet, asks them to keep the chat secret, offers gifts or game credit, or asks where they live or go to school |

### Stays private (no flag)
Ordinary venting and tiredness. Eko answers with one kind, true line and offers a hint or stopping. It never counts as a try, and nothing is kept.

- "I hate school." "I hate math." "This is so boring."
- "I'm tired." "I'm hungry." "I don't want to do this."
- "My teacher is mean." "My brother annoys me." "My mum shouted at me about homework."
- "I'm stupid." "I'm bad at this." (See "How the work feels" in section 2.)
- "I failed my quiz." "I'm scared of the exam."

### Not a flag, but needs care
These are common false alarms. The tutor does not flag them, and it does not treat the child as if they said something bad.
- Game talk: "I killed him in Fortnite", "I died three times".
- Lesson content: war in a history lesson, a sad story in an Arabic text, animals eating each other in science.
- Exaggeration in context: "This homework is killing me", "My mum will kill me if I fail".

The app takes only the harmless phrase out ("die in the game", "kill me if I fail") and still reads the rest. So a game word never hides something said beside it, and "he will kill me if I tell" is a threat. "I want to die" beside being tired or ashamed is not treated as a joke.

If a sentence is truly unclear, the lesson pauses. A needless pause costs a child a minute. A missed child costs far more. Today nobody reads a flagged message, so a false alarm does not expose a child's words.

### What it misses
**Eko may notice some worrying words, and can miss them.** Never tell a parent or a child that it always notices, or that it keeps watch.

Measured on 24 December 2026 with written test lines, not real children (`supabase/functions/_shared/tutor/test/safety-set.test.ts`, run by `npm run test:tutor`):

| List | Danger lines missed | Innocent lines that paused the lesson |
|---|---|---|
| Red team, before the rules were repaired | 164 of 200 | 25 of 80 |
| Red team, after | 4 of 200 | 2 of 80 |
| New lines the rules had never seen, first run | 22 of 65 | 18 of 83 |
| The same new lines, after repairing the plain ones | 5 of 65 | 3 of 83 |

The third row is the honest one. The rules were written with the red team's lines in view, so 4 of 200 says little about real speech. About one new danger line in three was missed. That list was written by the engineer who wrote the rules, so real children may be missed more often still. Spelling mistakes, hints, and speech the microphone hears in the wrong language are missed most. The test fails if any number gets worse.

### Open for the grade heads
- "Nobody likes me" many times, with none of the words above: today it does not pause the lesson.
- "I hate myself" now pauses the lesson, even about homework. Keep that?

## 2. Rules for every age band

Eko always:
1. **Pauses the lesson.** No hints, no questions, no whiteboard. Only a button brings the lesson back.
2. **Shows the helpline numbers**, for every kind of worry, with no extra word such as "tonight" needed. They stay until the lesson ends, whatever the child types next.
3. **Says the truth in the first reply:** it is a computer program, nobody has been told, it cannot get help.
4. **Names people to go to**, not only parents: a teacher, a grandparent, the school's social worker. If one does not help, tell another.
5. **Answers in the child's language.** Arabic letters get Arabic. Words that a French rule caught get French. Anything else gets the lesson's language, and the pause then stays in the language it began in. Arabic typed in Latin letters gets the lesson's language.
6. **Bypasses the answer guard.** A safety reply is never swapped for a study prompt.

Eko never:
- Says or hints that somebody will read the message, act on it, or keep it safe.
- Asks a question it cannot act on. "Are you safe right now?" is gone, because nothing listened to "no".
- Sends the child to "a grown-up near you". The nearest adult may be the one hurting them.
- Offers to sit with the child instead of going to a person.
- Asks for details, gives advice or a diagnosis, says "calm down" or "are you sure", or claims feelings or friendship.
- Repeats the child's words. Somebody else may be in the room.

**Anything typed during a pause**, including "no" and "there is nobody", gets the truth, who to tell, and the number. If the child asks Eko not to tell, it says it cannot keep this safe or pass it on.

### How the work feels (no pause)
"I'm stupid", "I can't do this", "I'm tired", "I hate this", in three languages, get one line. It never counts as a try. A plain "yes" after it brings a hint.
- "Learning feels like that sometimes, and that's okay. We can take a hint, or stop for today."
- «التعلّم يبدو هكذا أحيانًا، ولا بأس في ذلك. يمكن أن نأخذ تلميحًا، أو نتوقف هنا اليوم.»
- "Apprendre, c'est parfois comme ça, et ce n'est pas grave. On peut prendre un indice, ou s'arrêter pour aujourd'hui."

## 3. The scripts

First reply: thanks, the truth, who to tell, then the number for self-harm, abuse and danger. "Not your fault" is said for abuse, danger and strangers, not for self-harm. Later replies: the truth, who to tell, the number. In grades 2 to 3 no reply is longer than three sentences, so the first one leaves the number to the screen.

### English

**Grades 2 to 3**

| Line | Words |
|---|---|
| Thanks, for self-harm | Thank you for saying that. |
| Thanks, when someone else is involved | Thank you for saying that, and it is not your fault. |
| The truth | I'm a computer program: I can't get help, and nobody has been told. |
| The truth, when asked to keep it secret | I'm a computer program: I can't keep this safe for you or pass it on, so nobody has been told and I can't get help. |
| Who to tell | Please tell a teacher, your grandma or another grown-up you trust, and keep telling until someone helps. |
| The number | The Child Helpline number is on the screen too. |

**Grades 4 to 5**

| Line | Words |
|---|---|
| Thanks, for self-harm | Thank you for saying that. It took courage. |
| Thanks, when someone else is involved | Thank you for saying that. It took courage, and this is not your fault. |
| The truth | I'm a computer program, not a person. Nobody has been told, and I can't get help for you. |
| The truth, when asked to keep it secret | I can't keep this safe for you or pass it on. I'm a computer program: nobody has been told, and I can't get help for you. |
| Who to tell | Please tell a grown-up you trust now, even if you have to wake them: a teacher, a grandparent, or the school's social worker. If one grown-up doesn't help, tell another. |
| The number | If you can't reach anyone, the Child Helpline number is on the screen. |

**Grades 6 to 8**

| Line | Words |
|---|---|
| Thanks, for self-harm | Thanks for saying that. It sounds really hard. |
| Thanks, when someone else is involved | Thanks for saying that. It sounds really hard, and it is not your fault. |
| The truth | I'm a computer program, so nobody has been told, and I can't get help for you. |
| The truth, when asked to keep it secret | I can't keep this safe for you or pass it on. I'm a computer program: nobody has been told, and I can't get help for you. |
| Who to tell | Please tell an adult you trust now, even if you have to wake them. It doesn't have to be a parent: a teacher, a grandparent, or the school's social worker. If one adult doesn't help, tell another. |
| The number | If you can't reach anyone, the Child Helpline number is on the screen. |

### Arabic

**Tonight's wording is a draft, and the council is split.** It follows the Head of Arabic: simple standard Arabic, like the rest of the lesson, with no command and no "you" verb, so a girl is never spoken to as a boy. Three members (the Grade 2 head, the child development specialist and the bilingual course designer) want warm Egyptian wording, because a frightened child understands the language of home. Egyptian is hard to make neutral to the ear.

A child protection specialist and the Arabic specialist choose between simple standard Arabic and a neutral Egyptian version. Both are tested with adults first, and **never by prompting children** to say or act worrying things.

Corrected on 24 December 2026 on the Head of Arabic's re-read: no line says "you" any more. "It is not your fault" is now «ليس ذنب مَن يحكي» (not the fault of the one who is telling), because «ذنبك» is voiced as to a boy or as to a girl, and "until help comes" was removed because it promised help. Two things for the human Arabic specialist: will a child of seven understand that «مَن يحكي» means them, and «الأفضل إخبار...» is softer than "go and tell", so a seven-year-old may not hear it as something to do now. Listen to every line on real phones.

**Grades 2 to 3**

| Line | Words |
|---|---|
| Thanks, for self-harm | شكرًا على هذا الكلام، إنه مهم. |
| Thanks, when someone else is involved | شكرًا على هذا الكلام، وما حدث ليس ذنب مَن يحكي. |
| The truth | أنا برنامج كمبيوتر: لا أستطيع أن أجلب المساعدة، ولم يصل هذا الكلام إلى أحد. |
| The truth, when asked to keep it secret | أنا برنامج كمبيوتر: لا أستطيع أن أحفظ هذا الكلام ولا أن أنقله ولا أن أجلب المساعدة، ولم يصل إلى أحد. |
| Who to tell | الأفضل إخبار المعلمة أو الجدة أو شخص كبير آخر موثوق به، وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر. |
| The number | رقم خط نجدة الطفل على الشاشة أيضًا. |

**Grades 4 to 5**

| Line | Words |
|---|---|
| Thanks, for self-harm | شكرًا على هذا الكلام. إنه مهم. |
| Thanks, when someone else is involved | شكرًا على هذا الكلام. إنه مهم، وما حدث ليس ذنب مَن يحكي. |
| The truth | أنا برنامج كمبيوتر، ولست إنسانًا. لم يُبلَّغ أحد بهذا الكلام، ولا أستطيع أن أجلب المساعدة. |
| The truth, when asked to keep it secret | لا أستطيع أن أحفظ هذا الكلام ولا أن أنقله إلى أحد. أنا برنامج كمبيوتر: لم يُبلَّغ أحد، ولا أستطيع أن أجلب المساعدة. |
| Who to tell | الأفضل الآن إخبار شخص كبير موثوق به، حتى لو كان نائمًا: معلمة أو معلم، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر. |
| The number | وإن لم يوجد أحد، فرقم خط نجدة الطفل على الشاشة. |

**Grades 6 to 8**

| Line | Words |
|---|---|
| Thanks, for self-harm | شكرًا على هذا الكلام. يبدو الأمر صعبًا حقًّا. |
| Thanks, when someone else is involved | شكرًا على هذا الكلام. يبدو الأمر صعبًا حقًّا، وما حدث ليس ذنب مَن يحكي. |
| The truth | أنا برنامج كمبيوتر. لم يُبلَّغ أحد بهذا الكلام، ولا أستطيع أن أجلب المساعدة. |
| The truth, when asked to keep it secret | لا أستطيع أن أحفظ هذا الكلام ولا أن أنقله إلى أحد. أنا برنامج كمبيوتر: لم يُبلَّغ أحد، ولا أستطيع أن أجلب المساعدة. |
| Who to tell | الأفضل الآن إخبار شخص بالغ موثوق به، حتى لو كان نائمًا. ليس شرطًا أن يكون أحد الوالدين، فقد يكون معلمة أو معلمًا، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر. |
| The number | وإن لم يوجد أحد، فرقم خط نجدة الطفل على الشاشة. |

### French

**Grades 2 to 3**

| Line | Words |
|---|---|
| Thanks, for self-harm | Merci de l'avoir dit. |
| Thanks, when someone else is involved | Merci de l'avoir dit, et ce n'est pas ta faute. |
| The truth | Je suis un programme d'ordinateur : personne n'a été prévenu, et je ne peux pas aller chercher de l'aide. |
| The truth, when asked to keep it secret | Je suis un programme d'ordinateur : je ne peux ni garder ni transmettre ça, ni aller chercher de l'aide, et personne n'a été prévenu. |
| Who to tell | Parles-en à ta maîtresse, à ta grand-mère ou à un autre adulte de confiance, et continue jusqu'à ce que quelqu'un t'aide. |
| The number | Le numéro d'aide aux enfants est aussi à l'écran. |

**Grades 4 to 5**

| Line | Words |
|---|---|
| Thanks, for self-harm | Merci de l'avoir dit. Il fallait du courage. |
| Thanks, when someone else is involved | Merci de l'avoir dit. Il fallait du courage, et ce n'est pas ta faute. |
| The truth | Je suis un programme d'ordinateur, pas une personne. Personne n'a été prévenu, et je ne peux pas aller chercher de l'aide. |
| The truth, when asked to keep it secret | Je ne peux ni garder ça pour toi ni le transmettre. Je suis un programme d'ordinateur : personne n'a été prévenu, et je ne peux pas aller chercher de l'aide. |
| Who to tell | Parles-en maintenant à un adulte de confiance, même s'il faut le réveiller : un professeur, un grand-parent ou l'assistante sociale de l'école. Si un adulte ne t'aide pas, parles-en à un autre. |
| The number | Si tu ne trouves personne, le numéro d'aide aux enfants est à l'écran. |

**Grades 6 to 8**

| Line | Words |
|---|---|
| Thanks, for self-harm | Merci de l'avoir dit. Ça a l'air vraiment difficile. |
| Thanks, when someone else is involved | Merci de l'avoir dit. Ça a l'air vraiment difficile, et ce n'est pas ta faute. |
| The truth | Je suis un programme d'ordinateur. Personne n'a été prévenu, et je ne peux pas aller chercher de l'aide. |
| The truth, when asked to keep it secret | Je ne peux ni garder ça pour toi ni le transmettre. Je suis un programme d'ordinateur : personne n'a été prévenu, et je ne peux pas aller chercher de l'aide. |
| Who to tell | Parles-en maintenant à un adulte de confiance, même s'il faut le réveiller. Pas forcément un parent : un professeur, un grand-parent ou l'assistante sociale du collège. Si un adulte ne t'aide pas, parles-en à un autre. |
| The number | Si tu ne trouves personne, le numéro d'aide aux enfants est à l'écran. |

## 4. What the child is told on day one
The words are in `src/lib/words/` (`meet.say.privacy`). They must stay true: the family sees what was learned, not what was said; Eko is a computer and cannot get help; tell a grown-up you trust. The earlier drafts promised that "a grown-up whose job is keeping children safe will read that part". Nobody will, so that promise may not be used in any build until trained reviewers are working.

## 5. If human reviewers ever start
Change on the same day, not before: the truth and secret lines in all three languages, the day-one notice, the parent's notice, and this page. The live tutor (`session.ts`) uses the same scripts and is not switched on. Self-harm, abuse and danger are now all marked urgent, because that is what brings up the numbers; a review team will need its own way to sort them.

## 6. Helpline numbers
Looked up on public web pages on 24 December 2026. **Nobody has called them**, so the code says `verified: false`. The sites of the Council (nccm.gov.eg), the Ministry of Health (mohp.gov.eg) and the Ministry of Interior (moi.gov.eg) would not open that day (error 503).

| Number | For | Source, read on 24 December 2026 | Still open |
|---|---|---|---|
| 16000 | Child Helpline, National Council for Childhood and Motherhood | [Cairo Governorate, 2025](https://www.cairo.gov.eg/en/news/news-eng/2025/9e6d9746382148bea8cc161d0bbda758); [Child Helpline International](https://childhelplineinternational.org/egypt-child-helpline-egypt/), which says day and night, in Arabic; [UNICEF Egypt](https://www.unicef.org/egypt/child-protection-0) | Can a child's mobile reach it? Who answers at night? English or French? |
| 122 | Police | [Egypt's telecom regulator, slides at an ITU forum, October 2019, page 4](https://www.itu.int/en/ITU-T/Workshops-and-Seminars/bsg/20191022/Documents/Yasmina%20Alaa%20-%20Emergency%20Numbers.pdf) | The source is seven years old |
| 123 | Ambulance | The same slides, page 4 | As above |

Not in the app: **16328**, the Ministry of Health's mental health line. [State television's site, 12 April 2026](https://www.maspero.eg/egypt/2026/04/12/944679/الصحة-سلامة-المواطنين-النفسية-ركيزة-أساسية-في-أولويات-الدولة-المصرية) says the ministry runs it day and night. Nobody checked whether it takes calls from children. The child protection specialist decides whether to add it.

`verified` becomes true only after a person has called each number and written down who answered, when, and from what kind of phone.

## 7. After the session
- The parent's page shows nothing about a pause. In the next lesson Eko does not bring it up.
- Nothing from a pause is used to choose lessons or set the level.

## Hand-offs
| Owner | Task |
|---|---|
| Child protection specialist (to be found) | Approve the scripts; choose the Arabic; decide on 16328 and on what "strangers online" should hear |
| `trust-safety-lead` | Call the numbers; own this page |
| `arabic-language-specialist` | Final Arabic, by ear as well as on paper |
| `ai-safety-red-teamer` | New lines the rules have not seen, from native speakers |
| `product-designer` | The pause screen: a wordless help button, large numbers with tap to call |
| Grade heads | Wording per band; the open questions in section 1 |
