# Learning paths

Status: **draft design, 2026-12-23.** Built: the path map, and a first version of sections 4 to 6 for the ten American math lessons (section 12). Plain-language version for Bobby: [Claude Doc](https://claude.ai/artifact/GUG5ty2CsPPZrJLqKew8Q5).
Builds on [`placement-spec.md`](placement-spec.md) (the starting point) and [`lesson-screen.md`](lesson-screen.md) (what is saved). The [ethics checklist](../school/ethics-checklist.md) wins over anything here.

Every number marked **(w)** is a working value we chose. None is proven for our children; the pilot sets them.

## 1. Rules that do not bend
1. **We measure skills, never the child.** No intelligence score, ability level, learning style, type, or prediction. No field for one, in the app or in what a parent sees.
2. **No stopwatch.** Pace is how much practice a skill takes. The app saves days, not times.
3. **Schoolwork first.** The child's class topic always has a place in the session. Repair work is added beside it.
4. **Every choice has a reason a parent could read.** Rules, not a black box. Store the rule that fired (`reason`).
5. **Religion is not adapted.** Book order, no levels, no skipping, no step back, no grading of belief. Only recall of set text comes back for review. Off until both religion HoDs approve.
6. **A safety pause leaves no trace in the path**, as in `progress.ts`.
7. **A low-confidence or misheard answer is never evidence** (placement spec 6.2).

## 2. The path map
`npm run build:paths` turns the topic catalog into `data/catalog/paths/path-map.csv`: 3,241 rows from 3,599 catalog rows (American science for grades 6 to 8, British Years 7 to 9, and British primary English are shared lists, so each shows once). 48 of the 3,241 are not topics (IB themes and MYP objectives), which leaves 3,193 stops.

| Column | Meaning |
|---|---|
| `shape` | How the path behaves (section 3) |
| `step`, `comes_after` | Order inside a grade. Only an order |
| `needs` | Topics this one really relies on, as `code@grade`. The app may step back to these |
| `needs_basis` | `draft_math_map`: written by Claude, unreviewed. `same_topic_earlier_grade`: the same title in an earlier grade |

`needs` is filled for 163 stops, 68 of them American math. Where it is empty the app never guesses: it cannot step back, so it changes approach or suggests asking a teacher. A stop is a topic, not a lesson. One stop usually needs several lessons, and one lesson carries several skills.

## 3. Path shapes
| Shape | Subjects | Order | Step back | Move ahead |
|---|---|---|---|---|
| `staircase` | Math, Arabic grammar and spelling | By `needs` | Yes | Yes, after a check |
| `spiral` | Arabic reading, writing, listening, poetry; English; French | Same skills, harder texts | To an easier text, same skill | To a harder text |
| `story` | Social studies | Book order | To the earlier event or place it depends on | No. Go deeper instead |
| `explore` | Science, Discover, computing | Class topic, else framework order | To the earlier idea, where `needs` has one | Yes, to another topic |
| `book_order` | Islamic and Christian religion | Ministry book only | No | No |

## 4. Evidence
One **try** = one question answered once in a session. From today's log:

| Kind | Test | Counts as |
|---|---|---|
| `alone` | solved, `hints = 0`, `wrongTries = 0`, `askedForAnswer = 0` | For |
| `helped` | solved with 1 or 2 hints, or after a wrong try | Neither. It breaks a run of `alone` |
| `missed` | all three hints used, solved or not | Against |
| `open` | the session stopped here | Nothing. Stopping is not failing |

- Evidence lands on a **skill id**, so each guided step needs one (the optional `skill` field, section 10).
- **A replayed question is never evidence.** The child has seen it. Only a fresh question counts: a lesson's questions the first time through, or a spare one.
- An opening guess, a warm-up joke and a scene-setting step carry no skill and no evidence.
- A pick-one question can be guessed (1 in 3 with three options). At least one of the tries that moves a skill up must be typed, spoken, or explained.

## 5. Skill states
| State | Enter when | Child sees |
|---|---|---|
| `new` | No evidence | Nothing |
| `learning` | First try | "Working on it" |
| `can_do` | 2 fresh `alone` in a row **(w)**, at least one not pick-one | "You figured this out" |
| `stayed` | An `alone` check at least 7 days **(w)** after `can_do` | "Still got it" |
| `slipped` | Was `can_do` or `stayed`; then two fresh misses in one session | Nothing. It returns as a warm-up |

- One miss on a check does nothing: ask one more fresh question, and decide on both.
- `can_do` is not mastery. Only `stayed` may be described to a parent as learned.
- Placement sets where the first lesson starts. It never writes a skill state.

**Return checks (w):** 2, 7, 21, then 60 days after `can_do`. A pass moves to the next gap. A slip goes back to the first. A late check is simply done next time: no backlog count, no "overdue".

**Not sticking:** 3 sessions or 10 fresh questions **(w)** on one skill without `can_do`. Stop repeating. In order: a different explanation or model; step back to a `needs` skill; a rest of a few days; a plain note to the parent ("a grown-up or teacher could help with..."). The figure of 10 follows how studies of ASSISTments defined being stuck; many children past that point do still get there, so this changes the approach and never closes the topic.

## 6. Choosing the next thing
Runs at the start of a session. First match wins for the **main** slot:

1. A lesson left open in the last 7 days **(w)**.
2. The class topic, if the parent or child named one.
3. The next stop on the path whose `needs` are not known to be missing.

Before the main slot is fixed, look at its `needs`:
- A needed skill is `learning` or `slipped`: put a short repair first, using that skill's fresh questions.
- A needed skill is `new`: ask one fresh question. Right: carry on. Wrong: repair first.
- Go back at most two stops in one session **(w)**, and never more than half the session **(w)**. The rest is the class topic with more support.

**Moving ahead:** the child gets 3 fresh questions on the stop `alone` in a row **(w)**, one of them harder. Offer the choice: a tougher problem on the same idea, or the next stop. Never skip a class topic silently.

**Session shape**

| | Grades 2-3 | Grades 4-5 | Grades 6-8 |
|---|---|---|---|
| Length **(w)** | up to 8 min | up to 12 min | up to 15 min |
| Warm-up (return checks) | 1 | 2 | 2 to 3, skippable |
| Main | 1 short lesson | 1 lesson | 1 lesson, child picks from 2 |
| Finish | A question they can do | A question they can do | A question they can do |

Length is set by the number of steps, estimated when the lesson is written. The app does not time the child.

## 7. Settings that change how it teaches
Derived from the last 5 sessions **(w)**, recomputed each time, never stored as a trait.

| Seen in the log | Change | Undo |
|---|---|---|
| Stops part way in 3 of 5 | Split lessons in two, with a proper ending each | 3 finished in a row |
| Uses hint 1 before any try, on most steps | Eko asks for a first guess, then gives the hint. The hint is never refused | Tries first on most steps |
| Several wrong tries, no hint asked | Eko offers the hint sooner | Fewer wrong tries |
| Mostly `alone` | First question harder, fewer small steps | Two `missed` in a session |
| Asks for the answer often | Start with a worked example of a different case | Asks less |

**Asked for, never guessed:** read aloud, larger text, less text on screen, voice off, shorter sessions, no picture-only questions. A parent or child switches these on. The app never infers a condition such as dyslexia or ADHD, and never suggests one.

## 8. What is stored
| Kept | Where |
|---|---|
| Step counts and day per run (exists today) | Phone; private tables in `0006` once live |
| Skill state, next check day, count of fresh questions used | Same place. Can be rebuilt from the log |
| Ids of fresh questions seen | Same |
| Settings the family switched on | Same |

**Not kept:** typed or spoken words, times of day, answer speed, device use, mood, scores, labels, comparisons with other children, the section 7 readings.

The whole engine can run **on the phone**: rules plus lesson files, no AI and no server. That is the recommended first version, because no child data leaves the device.

**Parents see:** what the child did alone, what needed help, what stayed, what is next and why. An "adapting" switch turns sections 6 and 7 off and follows the plain order. Erase removes all of it.

## 9. Law: must be answered before real families' data reaches a server
For a licensed Egyptian lawyer. This is our reading of published summaries, not advice.
- Law 151/2020 treats all children's data as sensitive, which calls for a licence from the Personal Data Protection Center as well as the guardian's written, explicit consent ([Article 1 and 12](https://egyptlaw.ai/laws/eg-personal-data-protection-law-151-2020)).
- The 2025 regulations are reported to tell companies to avoid profiling or behavioural tracking of children ([Shehata & Partners](https://www.shandpartners.com/insights/briefings/telecoms-media-technology/the-issuance-of-the-executive-regulations-of-the-data-protection-law-and-the-establishment-of-the-data-protection-centre/)), or to limit it to what is strictly necessary ([Recording Law](https://www.recordinglaw.com/world-laws/world-data-privacy-laws/egypt-data-privacy-laws/)).
- The grace period is reported to have ended on 1 November 2026. Sending data abroad needs its own permit.

Questions: does adapting lessons to a child's own answers count as profiling? Does an app that keeps everything on the family's phone need a licence? Where may the server be?

## 10. Changes this asks of the lesson files
All optional, so existing lessons stay valid. Names as chosen by the MVP build:
1. `skill` on a guided step: one id from the lesson's `skills`. Left out on scene-setting steps. A skill keeps the same id in every lesson that uses it.
2. `needs` on the lesson: skill ids from earlier lessons.
3. `guided.reviews`: spare questions, each an ordinary guided step. The demo lessons carry two. `can_do` plus four return checks uses at least 6, so about 8 per main skill is the target **(w)**. Until then a return check may run out of fresh questions, and a repeated one is practice, not evidence.

Saved progress gains `reviews` per lesson: the day and the usual counts. A parent's class topic is saved as `classLesson`.

## 11. Before it can be trusted
- `american-math-needs.json` checked by a real math teacher. Then the same map for the other subjects.
- Working values reviewed by an educator, then set from the pilot.
- Pilot measure: fresh questions a week later, against the starting check. Say the sample size, and claim nothing beyond it.
- Fairness check: do Arabic-first and English-first children get stepped back at different rates on the same skills?

## 12. What is built
| Part | File |
|---|---|
| Skill states from tries (sections 4 and 5) | `src/path/skills.ts` |
| Warm-ups, repairs, main lesson and the reason (section 6) | `src/path/next.ts` |
| Saved progress and lesson files in, Today screen out | `src/lesson/plan.ts` |
| Class topic, why this lesson is next, what needs a grown-up | `app/parents.tsx` |

It runs on the phone with no AI, and saves only what was saved before plus `classLesson`. `npm run test:lesson` covers it, including three children on the real lessons and four months of play.

Calls made while building:
- A `needs` skill counts as missing only when the latest fresh try needed help. Right answers that might be guesses don't send anyone back.
- A repair is one spare question a day per skill. If there is none, it is the lesson that teaches the skill, but only if that lesson isn't finished: a replay is no evidence, so it could never end the repair. The class topic is still offered beside it. A skill the app has simply never seen gets a question or nothing, never a whole lesson.
- Once spares run out, one returns after a rest as practice. It changes no skill state.
- Only the main skill of each lesson has spare questions, so the other skills are not checked again.

Not built: moving ahead with tougher questions, section 7, session length, the "adapting" switch, a different explanation for a stuck skill (it only rests and tells the parent), child choice, other subjects, and grades other than 5 for the warm-up count. "Start over" drops what the open run showed. The lessons' skill ids are not yet tied to the path map's codes.
