# Findings: Dr. Adel Barakat, Chief Course Designer (session B, round 1)

**What I checked.** The brief, all nine screens, `src/lesson/tracks.ts`, `src/lesson/plan.ts`, `src/path/next.ts`, `src/path/skills.ts`, `app/index.tsx`, `app/subject/[id].tsx`, `app/parents.tsx`, `src/ui/Recap.tsx`, `src/lib/words/en.ts` (matching lines in `ar.ts` and `fr.ts`), `docs/content/lesson-format.md`, and all of `docs/design/learning-paths.md`. In the packets I read international English in full, national Arabic to the middle of grade 7, and Islamic religion grade 2 and most of grade 3.

**What I did not check.** I did not run the app, and I read the code but did not test it. I did not check facts (session A). I had no Ministry book. Screens 02 and 08 were compared with the current code, and screen 08 is out of date in one line (point 4).

**Verdict.** The shell and the single lessons are good enough to show the founder as a test build, once the three small BLOCKERS are fixed. It is a shelf of samples, not yet a course. More breadth would not fix that. One full unit would.

## BLOCKER: fix before tonight's pull request (small changes)

**1. Religion is adapted, against our own written rule.**
- Where: `src/lesson/tracks.ts`, `pathFor` and `warmUpFor`. Rule: `learning-paths.md` section 1, rule 5 ("Religion is not adapted. Book order, no levels, no skipping, no step back") and the `book_order` row in section 3.
- Wrong: religion goes through the same path as every other subject. When the grade's one lesson is done, the child is offered religion lessons from up to two grades lower. Religion spare questions also join the shared warm-up, between math and Arabic questions. `tracks.test.ts` (line 113) expects this mix. Section 1 allows only recall of set text to come back, and keeps even that off until both religion heads approve.
- Propose: for both religion subjects, offer the child's own grade only and no spare questions in the warm-up. Change the test to match.

**2. "Lesson ready" claims too much, twice over.**
- Where: `app/subject/[id].tsx` (`Year`); `topics.ready` in all three languages; screen 04.
- Wrong: the word "ready" sits on the same page as "No teacher has checked them yet". It also marks a whole topic as covered when the lesson teaches a corner of it. American grade 4 `L.4.1` lists relative pronouns and adverbs, progressive tenses, modals, adjective order, prepositional phrases, fragments and confused words. Our lesson teaches relative clauses only, and the row turns green. Our own design says one topic "usually needs several lessons". In primary 4 science one lesson, on shadows, counts as 2 of the 31 topics.
- Propose: change "Lesson ready" to "One draft lesson" ("درس واحد، مسودة" / "Une leçon, brouillon", for the language reviewers to confirm). Change the count to "Eko has a first lesson on 2 of 31 topics."

**3. Three sentences tell a parent something that is not true.**
- `parents.nextNone`: "Every lesson for this grade is worked out." After one lesson, a parent reads this as the year being finished. Arabic says "available" lessons; English and French do not. Propose: "That is every lesson Eko has for this so far. The school year has many more topics."
- `recap.parentSolved`: "Finished the homework question" (Arabic and French say the same). It is our question, not the child's homework. Copied homework is the exact pain in our mission, so this is the worst place to be loose. Propose: "Finished this lesson's question".
- `parents.why.next_on_path`: "It's the next lesson in order" also appears when the lesson comes from a lower grade, and the grade is not shown until the lesson has been started. Propose: add the lesson's grade in the parent view whenever it is not the child's own.

## FIX: before a pilot

**4. Offering lessons from lower grades: not good design as built.**
- Where: `tracks.ts` (`GRADES_DOWN = 2`), `app/index.tsx`.
- Wrong: going down makes sense when a child needs an earlier skill. `learning-paths.md` says that where `needs` is empty the app "cannot step back". Only 8 of the 104 lessons have any `needs`, all from the first ten math lessons. So for everything else the app goes down only because the shelf is empty. A primary 4 child, who "hates looking babyish" (`age-groups.md`), can get a primary 2 lesson with primary 2 wording. Social studies should not step down this way at all (`story` shape).
- I agree with hiding the grade from the child. It avoids a "below level" label. It must not be hidden from the parent.
- Propose: outside the math path, stop at the child's own grade and say "That's all Eko has here for now." Put earlier lessons on the subject page under "Look back", to be chosen freely. Bring automatic step-down back only where a teacher has checked a `needs` link.
- Also: screen 08 says "It's the next lesson for this grade" about a grade 4 lesson shown to a grade 5 child. The current code has already softened this to "in order". Retake the screenshot before the founder sees it.

**5. Today does not say how thin it is.**
- Where: `app/index.tsx`, screens 02, 03, 09.
- What a week looks like:
  - American grade 2: 3 lessons in total. They could all be done in one or two evenings, and there is nothing in a lower grade to follow.
  - National primary 4 with religion: 7 own-grade lessons, about a school week at one or two a day. After that come up to 8 lessons from primary 2 and 3.
  - American grade 5: math has 6 grade 5 lessons and 3 from grade 4. English and science have 1 own-grade lesson each.
  - From the second week, the child mostly gets warm-ups: two spare questions per lesson.
- The screen looks like a full timetable, with seven equal Start buttons. The drafts note is about checking, not about quantity.
- Propose: one line under the rows: "Eko has only a few lessons so far. When a subject runs out, it says so." In the finished state, name the lesson that was done instead of "All worked out for now." For grades 2 and 3, show one suggested lesson first and fold the other rows away. Seven choices are too many for a seven-year-old.

**6. The app does not know what term it is.**
- Where: `tracks.ts`; the `covers` codes.
- Wrong: 15 of the 52 national lessons cover a Term 2 topic. Today, 24 December, a primary 4 child's Today screen offers two of them (social studies "class vote" and ICT "algorithms") as if they were next. The same applies to Arabic in Prep 1 and Prep 2.
- Propose: read the term from the catalog, offer this term's topics first, and label later ones for the parent ("Term 2 topic").

**7. "What is the class on?" cannot do its job.**
- Where: `app/parents.tsx` (`ClassTopic`), `plan.ts` (`classLesson`).
- Wrong: it holds one lesson for the whole child, not one per subject. It lists only topics that have a lesson, so most families' real answer is missing and "Not sure, let Eko choose" is the closest thing to tap. The list has no subject headings.
- Propose: one class topic per subject, chosen from the real topic map, with "Eko has no lesson on this yet" as an honest reply. Kept on the phone only. In a pilot, a parent can tell us the missing topics by hand. That is the best guide to what to write next.

**8. The topic map helps a parent and discourages a child.**
- Where: screen 04. A child reaches it with one tap from Today.
- For a parent it is honest and useful, once the wording in point 2 is fixed. For a child it is a long page of "No lesson yet".
- Propose: keep the full map in the parents' area. On the child's page show the lessons, then "Coming later" as one line. The grade chips there also let a child open lessons above their grade, which Today promises never to do, so move them to the parents' area too.

**9. Every subject has the same shape, and it strains.**
The format is strong for one clear idea with one short answer: Arabic grammar and spelling, English word study and grammar, most math. It strains here:
- **Reading:** a board holds 4 lines of 44 letters, so the grade 5 inference and grade 8 evidence lessons work on four short lines. That teaches the skill in miniature. It does not teach a child to stay with a long text, which is the "heavy books" pain. Needs: a passage type (our own text, 80 to 250 words by grade, read aloud, kept on screen, two or three questions).
- **Science:** the child reads about a test someone else did. Needs: a "predict, do, record" type with safe things at home, a grown-up present in grades 2 and 3, and answers that may vary.
- **Writing:** there is no way to teach it, because every answer is one short key. With no AI, Eko cannot judge a paragraph and must not pretend to. Needs: plan, write on paper, then a self-check list, with no mark and no claim to the parent about quality.
- **Religion:** the safe rules leave values only, and the question becomes "what is this virtue called?" That is a vocabulary quiz about character. Recitation, passages and worship cannot be taught in this format. Say so to parents, and let both religion heads decide what the subject should be here, if anything.
- **Social studies:** cause and point of view come down to a multiple-choice option.

**10. "Can do" comes too easily.**
- Where: `src/path/skills.ts` (2 in a row), used within one lesson.
- Two steps on the same skill, solved one after another inside one heavily guided lesson, are enough to reach `can_do`. The two spare questions can then take it to `stayed`. The design asks for about 8 fresh questions per main skill; each lesson has 2.
- Propose: count at most one piece of evidence per lesson day towards `can_do`, and never tell a parent that a skill is learned from one lesson.

## GATE: must be true before any child uses the app

**11. The child is never asked to explain.** This is my most serious point.
- Where: every lesson file has an `explain_back` question. In the app's own code, only the file checker reads it; the lesson never asks it. The "why" is a multiple-choice step.
- Our mission's first measure of success is that the child "can explain why, not only what". Today's evidence for a parent is steps, hints and a finished question.
- Propose, with no AI and nothing saved: after the last step, Eko asks the `explain_back` question. The child says it aloud to a grown-up or to Eko, then compares it with two or three things a good answer has, and taps "I said that" or "Not yet". The parent sees "Asked to explain it", never "Explained it well". `learning-designer`, `assessment-specialist` and the ethics designer should agree the wording.

**12. Human review, by lesson and by unit.** `SHOW_UNREVIEWED` is one switch for all lessons. Before a child sees a lesson:
  1. A subject teacher checks facts, answer keys, accepted answers and the match to the book.
  2. The grade head reads it aloud for age and tone.
  3. A language check for Arabic and French. For religion, a qualified specialist of that faith.
  4. Named sign-off and date, tied to that version of the file. Any edit cancels the sign-off.
  5. A unit check: do the lessons in order build one idea?
  6. A way to pull a lesson quickly if a mistake is found.
  AI writers must not sign off their own lessons, and neither may AI staff roles, mine included.

**13. The test switches are gone** (`SHOW_UNREVIEWED = false`, no "just look around", no class switch, no "jump 2 days"), and a release build fails its checks if any of them is on.

**14. At least one complete unit for the pilot class.** A child must not meet an empty shelf in week two. My minimum for each pilot subject: 6 to 10 lessons in teaching order, checked `needs` links, about 8 fresh questions per main skill, one mixed review that makes the child choose the method, and one closing "explain it" task.

## NOTE: growing from 104 lessons

**15. Order of growth: by what one pilot class is taught next, unit by unit.** Not by subject across all grades, and not by filling the map. 104 lessons touch about 3% of the 3,193 topics, so spreading further leaves every family with a sample.
  1. Choose one school, one grade, two subjects, next term. Get the teacher's plan for the term.
  2. If no school has signed, start where we are deepest: grade 5 fractions and decimals, international track. It already has order, `needs` links and a starting check. Then the same unit in Arabic for national primary 5.
  3. Finish the unit, have it reviewed, watch children use it, fix the format.
  4. Then the next unit of the same class, then the second subject, then the grade next door.
  5. Add reading only after the passage type exists. Religion last, and only if both heads ask for it.
  Stop writing single lessons for new corners of the map until step 3 is done.

**16. To design before a pilot, in this order.** (a) A unit file: the end-of-unit explanation first, then lessons, then checks. (b) A term calendar with spaced returns. (c) Mastery across lessons (points 10 and 11). (d) The review workflow (point 12). (e) The passage type. `docs/school/course-architecture.md`, which I own, does not exist yet. That is my debt to this council, and (a) to (c) belong in it.

**17. What is good and should be kept.** Today admits when a subject has no lesson for the grade. The IB note is honest. Wrong answers get a useful reply. The third hint uses a different case in the lessons I read. A guess comes before the teaching. The warm-up keeps to one language. Nobody is timed or ranked.
