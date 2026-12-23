# The lesson and Today screens

Status: **first version, 2026-12-23. Saving, the parent page, ten lessons and the Today screen added the same day.** Ten Grade 4 to 6 math lessons: fractions, decimals, percent. All are drafts that no teacher has approved. For grown-ups to try. No child should use it yet: the safety review queue, the legal answers and the teacher sign-off are still open.

## How it works
A lesson file can carry a `guided` section: the steps, Eko's lines, three hints per step and the bars to draw. The app plays it with plain rules, so it needs no AI, no internet and no account. **A new lesson that uses these question types is a new file, not new code.** Question types so far: pick an option, type a fraction, and type a number.

| Part | File |
|---|---|
| Rules: hints, wrong answers, "just tell me", safety pause, recap | `src/lesson/engine.ts` |
| Lesson format | `src/lesson/types.ts`, `content/schema.json` |
| Eko (`rig.js` is an exact copy of the locked v2.3 design) | `src/eko/` |
| What Today offers | `src/lesson/plan.ts` |
| Which lessons ship, in teaching order | `src/lesson/lessons.ts` |
| What the phone remembers, and the parent summary | `src/lesson/progress.ts`, `src/lesson/progress-store.ts` |
| Setup, meeting Eko and the quick check | [meeting-eko.md](meeting-eko.md) |
| Screens | `app/index.tsx` (Today), `app/lesson/[id].tsx`, `app/review.tsx`, `app/parents.tsx`, `src/ui/LessonScreen.tsx`, `src/ui/Recap.tsx` |

It reuses the tutor brain's safety, intent, number and leak rules from `supabase/functions/_shared/tutor/`.

## Today and the review
- What Today offers follows the [learning path rules](learning-paths.md) (sections 4 to 6 and 12): the lesson left open, then the class topic a parent picked, then the next one that doesn't rest on a shaky skill. After a lesson it says stopping is fine. There are no streaks.
- Before the lesson come up to two spare questions on skills it needs, then up to two on older skills due for a check, 2, 7, 21 and 60 days after the child could do them alone.
- Each lesson has two spare questions (`guided.review_questions`, played by `guided.reviews`). Once both are used one returns after a rest, as practice only.
- `skills` says what a lesson teaches, `needs` what comes before it, and a step's `skill` which topic it practises. Between lessons that are equally ready, the order is the list in `lessons.ts`.

## Rules it keeps
- The homework answer is typed, never offered as a choice, and never said by Eko before the child gets it. `npm run test:lesson` checks every lesson file for this, and works out every answer a second way.
- Three hints per step. After that Eko suggests asking a grown-up.
- Every typed message goes through the safety check first. Worrying words pause the lesson, are not kept, and urgent ones show helplines.
- Teal ears mean the microphone is on. There is no microphone yet, so the ears never turn teal.

## What is saved
- The step the child is on, and for each step: hints, wrong tries, times they asked for the answer, solved or not. Days, not times. Saved on the phone after every step.
- Never anything the child typed.
- A safety pause is saved as the step the child was on, so the parent page shows an ordinary short session.
- The parent page is built only from those counts. It has an erase button.

## Known gaps
- The "jump 2 days ahead" button on Today is for testing the review. Remove it before any child uses the app.
- Children don't see grade labels. The starting level decides which lessons come first ([meeting Eko](meeting-eko.md)).
- One child per phone. Progress is not sent to our server yet; the private tables for it are written but not live (`supabase/migrations/0006_progress_and_safety.sql`).
- Android backups are switched off for the app. iPhone backups are not handled yet.
- The answer key ships inside the app. Grading moves to the server with live lessons.
- A safety pause reaches no reviewer. The locked queue is written but not live (`docs/safety/flag-review.md`). The helpline numbers still need the trust and safety check.
- Eko uses the phone's built-in voice, in English only.
- Checked in a browser at phone size, and the Android version builds. Not yet run on a real phone.

## Commands
```
npm run web                              # try it in a browser
npm run test:lesson                      # the rules, saving, parent summary
npm run test:family-db                   # who can see what in the database
npm run build:preview -- preview.html    # the whole app as one web page
```
