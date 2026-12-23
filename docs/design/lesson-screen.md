# The lesson screen

Status: **first version, 2026-12-23. Saving and the parent page added the same day.** One lesson (Grade 5 fractions). For grown-ups to try. No child should use it yet: the safety review queue, the legal answers and the teacher sign-off are still open.

## How it works
A lesson file can carry a `guided` section: the steps, Eko's lines, three hints per step and the bars to draw. The app plays it with plain rules, so it needs no AI, no internet and no account. **A new lesson that uses these question types is a new file, not new code.** Question types so far: pick an option, and type a fraction.

| Part | File |
|---|---|
| Rules: hints, wrong answers, "just tell me", safety pause, recap | `src/lesson/engine.ts` |
| Lesson format | `src/lesson/types.ts`, `content/schema.json` |
| Eko (`rig.js` is an exact copy of the locked v2.3 design) | `src/eko/` |
| What the phone remembers, and the parent summary | `src/lesson/progress.ts`, `src/lesson/progress-store.ts` |
| Screens | `app/index.tsx`, `app/lesson/[id].tsx`, `app/parents.tsx`, `src/ui/Recap.tsx` |

It reuses the tutor brain's safety, intent, number and leak rules from `supabase/functions/_shared/tutor/`.

## Rules it keeps
- The homework answer is typed, never offered as a choice, and never said by Eko before the child gets it. `npm run test:lesson` checks every lesson file for this.
- Three hints per step. After that Eko suggests asking a grown-up.
- Every typed message goes through the safety check first. Worrying words pause the lesson, are not kept, and urgent ones show helplines.
- Teal ears mean the microphone is on. There is no microphone yet, so the ears never turn teal.

## What is saved
- The step the child is on, and for each step: hints, wrong tries, times they asked for the answer, solved or not. Days, not times. Saved on the phone after every step.
- Never anything the child typed.
- A safety pause is saved as the step the child was on, so the parent page shows an ordinary short session.
- The parent page is built only from those counts. It has an erase button.

## Known gaps
- One child per phone until onboarding adds profiles. Progress is not sent to our server yet; the private tables for it are written but not live (`supabase/migrations/0006_progress_and_safety.sql`).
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
