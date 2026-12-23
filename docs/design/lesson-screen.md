# The lesson screen

Status: **first version, 2026-12-23.** One lesson (Grade 5 fractions). For grown-ups to try. No child should use it yet: the safety review queue, the legal answers and the teacher sign-off are still open.

## How it works
A lesson file can carry a `guided` section: the steps, Eko's lines, three hints per step and the bars to draw. The app plays it with plain rules, so it needs no AI, no internet and no account. **A new lesson that uses these question types is a new file, not new code.** Question types so far: pick an option, and type a fraction.

| Part | File |
|---|---|
| Rules: hints, wrong answers, "just tell me", safety pause, recap | `src/lesson/engine.ts` |
| Lesson format | `src/lesson/types.ts`, `content/schema.json` |
| Eko (`rig.js` is an exact copy of the locked v2.3 design) | `src/eko/` |
| Screens | `app/index.tsx`, `app/lesson/[id].tsx`, `src/ui/Recap.tsx` |

It reuses the tutor brain's safety, intent, number and leak rules from `supabase/functions/_shared/tutor/`.

## Rules it keeps
- The homework answer is typed, never offered as a choice, and never said by Eko before the child gets it. `npm run test:lesson` checks every lesson file for this.
- Three hints per step. After that Eko suggests asking a grown-up.
- Every typed message goes through the safety check first. Worrying words pause the lesson, are not kept, and urgent ones show helplines.
- Teal ears mean the microphone is on. There is no microphone yet, so the ears never turn teal.

## Known gaps
- Nothing is saved. Closing the app loses the lesson.
- The answer key ships inside the app. Grading moves to the server with live lessons.
- A safety pause reaches no reviewer. The helpline numbers still need the trust and safety check.
- Eko uses the phone's built-in voice, in English only.
- Checked in a browser at phone size, and the Android version builds. Not yet run on a real phone.

## Commands
```
npm run web                              # try it in a browser
npm run test:lesson                      # the rules
npm run build:preview -- preview.html    # the whole app as one web page
```
