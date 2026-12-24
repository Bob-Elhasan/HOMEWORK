# Council session B, round 1: Product (Sherif Nabil)

Date: 24 December 2026. My chair: scope, gates and order.

**Short answer:** Show it to the founder tonight, as a test build for grown-ups. Do not put it in front of a child. The way to a real child is a much smaller product: nine math lessons for Grade 5, checked by two teachers. It is not 104 lessons made slightly better.

What I did: read the brief, all nine screenshots, the product plan, roadmap, learning paths, lesson screen, safety documents and ethics checklist, eight of the nine pilot lessons in full and the start of the ninth. I also read parts of the app's code. I ran nothing, and I did not read the other 95 lessons.

---

## 1. The three sentences for the founder

> 1. This is a test build for grown-ups: you can walk through every grade, school system and subject and see what the finished app would feel like in English, Arabic and French.
> 2. It holds 104 first-draft lessons, usually one per grade and subject, and no teacher has read any of them, no child has used it, and it has not run on a real phone.
> 3. It is not ready for any child, including one in your own family, until teachers have signed off the lessons, a lawyer has answered in writing, and a trained adult is in place for the moment a child says something worrying.

Two things to add if he asks:
- **"Is this the MVP?"** It is the full width of the app, very thin. It shows what the product is. It does not show that children learn from it, and that is what an investor should want to see.
- **"Is this the AI tutor?"** Not yet. Eko plays written lessons with fixed rules. No AI runs while the child plays. That is a strength for safety, but nobody should pitch this build as live AI.

---

## 2. What I would hold back or change

### BLOCKER: before any child, and in some cases before the link leaves the founder

| # | What I found | Why it matters | What to do | Owner |
|---|---|---|---|---|
| B1 | **The switch that is meant to hide unchecked lessons hides only the 14 religion lessons.** With it off, the other 90 drafts still show. The code looks for a "waiting for a specialist" tag that only religion lessons carry, and ignores the "draft" status that all 104 carry. An existing test expects an untagged lesson to stay visible. | The brief says switching this off makes the build safe for children. It does not. Someone could switch it off in good faith and give a child 90 unchecked lessons. | Reverse the rule: a lesson shows only if it carries a recorded teacher sign-off for that exact version. Otherwise it is hidden. (`src/lesson/tracks.ts`, `isListed`; `src/lesson/test/tracks.test.ts`, line 58) | Engineering |
| B2 | **The setup invites a parent to hand the phone to a child.** The first screen asks "What's your child's name?" and the last says "Give the phone to {name}". "Not ready for children yet" appears only at the bottom of the Today page. The setup warning says there is no safety team and to stay close by, not that a child should not use it. | Anyone who gets the link will do what the screens say. | Make the first screen say "Test version for grown-ups. Please do not give it to a child." Do this before the link goes to anyone but the founder. | Product design, engineering |
| B3 | **Nobody is behind the safety pause.** The app is honest about this and tells the child it cannot get help. But the helpline numbers are marked unverified, the scripts are drafts, and the Arabic script speaks to every child as a boy. Numbers appear only for messages judged urgent, and most abuse messages are never judged urgent. | A child who says "someone touches me" may see no number to call. | Verify each number by calling it. Have the trust and safety lead decide whether numbers show on every pause. I recommend yes. Finish the Arabic wording. | Trust and safety lead, Arabic specialist |
| B4 | **Religion lessons were written from unit titles, without the Ministry books.** Our own rule is that religion is taught only from the book. | They fail our ethics checklist (item F1) as they stand, however careful the writing is. | Keep all 14 out of the demo and the pilot. See gate 7. | Both religion heads |
| B5 | **The web preview is not private in the way the phone app is.** With voice on, the preview sends speech to Claude's dictation. "Nothing is sent anywhere" is true of the phone design, not of the preview with voice. | A child's voice would leave the device. | No child ever uses the web preview. For grown-ups, keep the notice that is already there. | Engineering |

### FIX: before a pilot

| # | What to change | Why |
|---|---|---|
| F1 | Change the green "Lesson ready" label to "Draft lesson" until it is signed off. | "Ready" contradicts "no teacher has checked them" on the same page. |
| F2 | Older children hear "I'm an AI tutor". Say "I'm a computer tutor" while no AI is running. This needs the ethics designer, because our checklist currently prescribes "AI tutor" for teens. | It is not accurate for this build. |
| F3 | "Every lesson for this grade is worked out" should read "That is every lesson we have so far". | With one lesson per subject, a parent could think the year is covered. |
| F4 | The parent's "What is the class on?" list shows only lessons we have. Add "Something else". | Otherwise a parent has to choose a wrong topic or none. |
| F5 | Remove the testing tools: "just look around", the class switch and "jump 2 days ahead". | Already on the engineers' list. They must be absent from the child build, not just hidden. |
| F6 | Leave the math quick check out of the first test, or have the two math teachers sign it off too. | Its questions are also an unreviewed draft. |
| F7 | The answers sit inside the app on the phone. | Our ethics checklist says they should not. Low risk in a supervised test, but the council should accept it in writing, with an end date. Eko still never says the answer. |

### What is right and should not be reopened
- The app admits its limits: topics without a lesson say so, and the IB page explains why it has no topic list.
- No streaks, no scores, no comparison between children. Stopping is always fine.
- Nothing is preselected for religion.
- The eight pilot lessons I read in full keep the never-answer rule and have a sound shape. That is a product manager's reading, not a teacher's approval.

---

## 3. The gates, in order

A gate is passed on evidence, not on a date. If one is late, the date moves.

### Now: the founder looks at it
**Done when** he has the three sentences above, and B2 is fixed before he forwards the link.

### Stage 1: the demo day (about 10 February 2027)
Grown-ups only. No child on stage, in the room testing, or in a video.

| Order | Gate | Owner | Done when |
|---|---|---|---|
| 1 | Pick the demo path: one Grade 5 math lesson from start to finish, then the parent page. One short look at an Arabic lesson and a French one. No religion. | Product | The script is written and fits the time slot |
| 2 | Teachers check what is shown | Two math teachers, one Arabic teacher, one French teacher | Every lesson on the demo path has a sign-off (section 4) |
| 3 | Real phone test | Engineering, QA | The demo path runs three times in a row without a fault, on one ordinary Android phone and one iPhone, including with no internet |
| 4 | Voice on that phone, or voice left out | Voice engineer | It works in a noisy room, or the demo uses tapping |
| 5 | Honest claims | Product, founder | Nothing says "live AI", "teacher approved" for unsigned lessons, "full curriculum" or "proven". No invented market or usage numbers |

**Date to check:** Ramadan 2027 is projected to start around 8 or 9 February, so the demo lands in its first days. Egypt confirms the date by moon sighting. Confirm guests and the time of day now, or move the demo a week earlier.

### Stage 2: the first child, in a supervised test
| Order | Gate | Owner | Done when |
|---|---|---|---|
| 1 | **Lawyer.** Start this first. It is the step we control least. | Founder hires, legal advisor briefs | A licensed Egyptian lawyer answers in writing: may we run this test, does an app that keeps everything on the phone need a licence, does adapting to a child's answers count as profiling, what must the consent form say, what notes may we keep, and what must we do if a child tells us about harm |
| 2 | **Lessons signed off** | Two math teachers | All nine pilot lessons and their spare questions signed by both |
| 3 | **Only signed lessons can appear** (B1), and all testing tools are gone (F5) | Engineering, checked by QA | QA tries every screen of the child build and finds nine lessons and no testing tool |
| 4 | **Safety on the day** | Trust and safety lead | Numbers verified, scripts signed off, a named trained adult in the room, and a written one-page plan for what they do |
| 5 | **Real phones** | QA | All nine lessons finished on the exact phones used in the test |
| 6 | **Consent** | Product, wording from the lawyer | A parent signs, the child also says yes, and either can stop at any time |
| 7 | **Rehearsal** | Whole test team | One full run with an adult playing the child, including a pretend worrying message |

Voice stays off in the first round. Tapping and typing prove the teaching. Voice gets its own round afterwards, in English, on phones that turn speech into words without sending it anywhere.

### Stage 3: closed alpha with families (target mid March 2027, after Eid)
| Order | Gate | Owner | Done when |
|---|---|---|---|
| 1 | The supervised test passed (section 6) | Product, assessment specialist | Results written down, including what failed, and every serious problem fixed and tried again with a child |
| 2 | The lawyer clears home use | Lawyer | Written answer for families using it at home without us. If anything is to reach a server, a separate written yes for that, plus any licence |
| 3 | A human answers safety flags | Trust and safety lead | See the note below. This one is a real choice, not a formality |
| 4 | Enough signed lessons | Teachers | 11 signed for a Grade 5 and 6 alpha, with more being signed as it runs |
| 5 | Voice, if used | Voice engineer | Tested on the phones families own, with children who speak English as a second language. If it is weak, the alpha runs without it |
| 6 | A person for parents to call | Founder names them | Families have a name and a number, and one agreed way to leave and erase everything |

**Note on safety flags.** The app sends nothing, so today no reviewer could ever see a flag. In a phone-only alpha the honest protections are a grown-up nearby, helplines on every pause and an app that says plainly it cannot get help. A real review desk needs data to leave the phone, which needs the lawyer first. The trust and safety lead must state in writing that the phone-only version is acceptable for a small alpha. If not, the alpha waits.

**On the date:** Eid is projected around 9 to 11 March. Mid March leaves only days after it, and it depends on the lawyer and the test. I would call it a target, not a promise.

### Later gates, not needed for the pilot
| Order | Gate | Owner | Done when |
|---|---|---|---|
| 7 | **Religion** | One qualified Islamic religion teacher and one qualified Christian religion teacher, each for their own seven lessons only | Each lesson checked against the current Ministry book. Both sets go live together, or neither does |
| 8 | **Arabic voice** | Voice engineer, Arabic specialist | Tested on real phones with children, in standard and Egyptian Arabic. Praise and safety lines work for a girl and for a boy |
| 9 | **The server is switched on** | Lawyer, then security | Written legal yes, licence and consent in place, a security review passed, export and erase tried by a real person |

---

## 4. Teacher review

**What a sign-off looks like.** One page per lesson:
- The teacher's name, subject, grades taught, and date.
- The exact version read. **If the lesson changes afterwards, the sign-off is cancelled.**
- Five yes or no answers: Is every fact and answer right? Does it match what this grade studies? Would a child this age understand it? Does each wrong answer get a helpful reply? Does Eko ever give the answer away?
- One verdict: approve, approve after these changes, or reject.
- For the pilot, two teachers read separately before they compare. If they disagree, the head of math decides and writes down why.

An AI writer or AI reviewer never counts as a sign-off.

**How many teachers**
- **Pilot:** two math teachers who teach Grade 4 or 5 in an American-system school, in English. Nine lessons each.
- **Demo extras:** one Arabic teacher and one French teacher, one lesson each.
- **All 104:** the lessons fall into 15 separate stacks by school track and subject. Each needs a teacher of that subject in that language. Some teachers can cover more than one.
- I have no figure for cost or hours. Time the first three lessons, then plan the rest from that.

**Which subjects first**

| Order | Stack | Lessons today | Why here |
|---|---|---|---|
| 1 | American math, Grades 4 and 5 fractions and decimals | 9 | The pilot |
| 2 | Grade 6 math (percent, one-step equations) | 2 | Lets the alpha include Grade 6 |
| 3 | International science, Grades 4 to 6 | 5 | Same families, next step in the roadmap |
| 4 | National Arabic, then national social studies | 7, then 5 | A strong need for parents, but it needs the current books and Arabic voice |
| 5 | Everything else except religion | 62 | Only when a real group of families is waiting for it |
| 6 | Religion, both together | 14 | Needs specialists and the books |

---

## 5. The pilot I recommend

**One school system, one grade, one subject: American, Grade 5, math. Nine of the 104 lessons.**

| Grade 4 lessons (the build-up) | Grade 5 lessons |
|---|---|
| Same amount, smaller pieces | Adding fractions |
| Adding when the pieces match | Taking fractions away |
| The same fraction, many times | Sharing things equally |
| | A fraction of a fraction |
| | How many fit? |
| | Adding decimals |

**Why these**
- They are the only set that forms a real path. Nearly everywhere else there is one lesson per grade and subject, so a child would finish the subject in one sitting and we could not see learning build up.
- Each has two spare questions for later days, so we can check whether the learning stayed.
- They are the oldest and most worked-on lessons, and two teachers can read nine of them properly.
- They match the roadmap's recommended starting point: American math, grades 4 to 6.

**Why Grade 5 and not Grade 4:** the app never offers work above the child's grade. A Grade 4 child would see only three of the nine and run out.

**For the alpha:** add Grade 6 with its two math lessons, making 11. That is still thin. At two or three lessons a week, a family runs out in about four to six weeks, so the alpha should be short or new signed lessons must arrive during it.

**Left out of the pilot:** the other 93 lessons, British, IB, French and national tracks, religion, Grades 2 to 4 and 7 to 8 children, voice in round one, and all accounts. They are not thrown away. They wait.

---

## 6. What I would measure in the first supervised test

Five or six Grade 5 children, one at a time, two visits a week apart. That is enough to find problems. It is **not** enough to prove the app works, and we should never say it does.

**The one main measure:** a child who could not solve a question before the lesson solves a new question of the same kind, alone, a week later. Use a teacher-written question on paper before, and an unused spare question after.

**Supporting measures**
| What | What good looks like (starting values, for the assessment specialist to confirm) |
|---|---|
| The child can say why, in their own words | A teacher listening says yes for most children |
| Eko gave the answer away | Zero. One case stops the test |
| Eko marked a right answer wrong | Zero for typed and tapped answers. Any case is fixed before the next child |
| The adult had to step in to explain the app | Rare, and never twice for the same reason |
| The child looked upset, ashamed or stuck with no way on | Zero left unresolved |
| Would the child choose to do another? | Asked simply. Answers are kept, but this is not the main measure |
| Does the parent understand the parent page? | They can say what their child did alone and what needed help |

**Do not use** minutes in the app, taps or number of lessons as proof.

**Stop at once if** a child is distressed, tells us something worrying, is told the answer, or sees an unsigned lesson.

**Notes:** a code instead of a name, no recording, only what the lawyer allows.

---

## 7. What should NOT be built next

1. More lessons in any subject. Reading is the bottleneck, not writing: 104 are waiting and none has been read.
2. More school systems, languages or grades.
3. Live AI conversation.
4. Accounts and progress backup beyond what is finished today. Leave it off and stop there.
5. Points, badges, leaderboards, groups or class codes.
6. Payments and the teacher website.
7. More drawing types for the whiteboard.

**Build only:** the "signed lessons only" rule, the grown-ups-only first screen, the clean child build, the safety wording and numbers, the fixes above, and whatever the phone tests show.

---

## 8. The founder's decisions

| # | The choice | My recommendation | Why |
|---|---|---|---|
| 1 | **Who we start with:** (a) American Grade 5 math, (b) national Arabic, (c) everything at once | **(a)** | It is the only real path of lessons we have. Arabic is probably the bigger need, but it needs the books and voice first |
| 2 | **Hire a lawyer now, or after the demo** | **Now** | Nothing with a child can start without it, and we do not control how long it takes |
| 3 | **Pay two math teachers for nine lessons, or wait** | **Pay, after a quote** | It is the smallest spend that turns drafts into something we can stand behind. It needs no AI key |
| 4 | **Demo day:** (a) grown-ups with an honest test build, (b) wait for child results | **(a)** | The build shows the idea well. A rushed child test before 10 February would be the wrong shortcut |
| 5 | **Demo date:** keep about 10 February, or move | **Check with guests, and consider a week earlier** | It is projected to fall in the first days of Ramadan |
| 6 | **Alpha date:** fixed in mid March, or "when the gates are passed" | **When the gates are passed** | A fixed date puts pressure on the safety steps |
| 7 | **Religion in the first release:** both, one, or neither | **Neither, until both are approved** | Releasing one first would tell the other families something we do not mean |
| 8 | **Who answers when a child says something worrying:** a named, trained person we pay, or no one yet | **A named person in the room for the test. Settle the alpha arrangement with the trust and safety lead and the lawyer** | No product reason is good enough to skip this |
| 9 | **Voice in the first child test:** on or off | **Off in round one, on in round two** | If something fails we need to know if it was the teaching or the listening |

He is not asked for an AI key. Decisions 2, 3 and 8 do cost money, and he has said he does not want to spend before an MVP he would invest in. So the plain choice is this: **without that spend the build stays a grown-up demo, and no child uses it.** Both are respectable choices. I have no prices, so quotes come before any yes.

**Not up for a vote:** never giving the answer, child safety and privacy, and telling the truth about what has been checked.

---

## 9. Open items I could not settle
- Lawyer's fee, teachers' fees, hours per lesson, and the cost of a trained safety person: no figures.
- Whether the test can legally run before a licence. Only the lawyer can say.
- Which phones the pilot families own. Older Android phones cannot turn speech into words on the phone itself.
- Whether an American-system school or a handful of families will take part. No one has been asked, as far as I know.
- I read the B1 switch in the code and its test. I did not run the app with it off. QA should confirm.
- I found no web address or server call in the app's own code. That is a text search, not a security check. The security engineer should confirm nothing leaves a real phone.

**Hand-offs:** B1, B2, F5 to engineering. B3 to the trust and safety lead and Arabic specialist. B4 to the two religion heads. F2 and F7 to the ethics designer. Section 6 values to the assessment specialist. Legal questions to the legal advisor, then a licensed lawyer.

**Sources for the Ramadan and Eid dates (projections):** Wego, Ramadan in Egypt (blog.wego.com/ramadan-in-egypt) and Wego, Ramadan 2027 (blog.wego.com/ramadan-2027).
