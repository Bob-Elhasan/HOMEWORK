# The lesson and Today screens

Status: **test build, 2026-12-24.** 104 draft lessons in English, Arabic and French: every school system, every grade from 2 to 8, and every subject the app has for them. An AI wrote them and no teacher has signed any. For grown-ups to try. No child should use it yet: what has to happen first is in [the council's gates](../school/council/2026-12-24-full-mvp-test-build.md#9-the-gates).

## How it works
A lesson file can carry a `guided` section: the steps, Eko's lines, three hints per step and the bars to draw. The app plays it with plain rules, so it needs no AI, no internet and no account. **A new lesson that uses these question types is a new file, not new code.** Question types so far: pick an option, give a fraction, give a number, and give a word. Each can be answered out loud.

| Part | File |
|---|---|
| Rules: hints, wrong answers, "just tell me", safety pause, recap | `src/lesson/engine.ts` |
| Lesson format | `src/lesson/types.ts`, `content/schema.json` |
| Listening and speaking: what was meant, the one microphone, the voice | `src/voice/` (`useTalk.ts` is the piece a screen uses) |
| The whiteboard | `src/board/Board.tsx`, `src/board/layout.ts` |
| Eko (`rig.js` is an exact copy of the locked v2.3 design) | `src/eko/` |
| What Today offers | `src/lesson/plan.ts` |
| Which lessons ship, in teaching order | `src/lesson/lessons.ts` |
| Test build or children's build | `src/lib/build.ts` |
| Which lessons may show: signed, draft, on hold | `src/lesson/tracks.ts`, `src/lesson/held.ts`, `src/lesson/fingerprint.ts` |
| What the phone remembers, and the parent summary | `src/lesson/progress.ts`, `src/lesson/progress-store.ts` |
| Setup, meeting Eko and the quick check | [meeting-eko.md](meeting-eko.md) |
| Screens | `app/index.tsx` (Today), `app/lesson/[id].tsx`, `app/review.tsx`, `app/parents.tsx`, `src/ui/LessonScreen.tsx`, `src/ui/Recap.tsx` |

It reuses the tutor brain's safety, intent, number and leak rules from `supabase/functions/_shared/tutor/`.

## Which lessons show
- **Test build** (`TEST_BUILD` is `true`): drafts show, each labelled "Draft lesson". A lesson that covers only a part of its topic says which part under the label (`scope_note`).
- **Children's build:** only lessons a teacher has signed. Today that is none. `npm run check:release` fails until every test switch is off.
- **On hold:** a lesson a reviewer vetoed shows in no build. The hold is lifted for one exact version, and any later change brings it back.
- **Religion:** the drafts are off. The subject page shows one waiting line and no topic list, the same for both faiths. The preview page is built without these lessons and without any on hold, and the build fails if it finds one of them inside.

How to sign, hold and lift: [lesson-format.md](../content/lesson-format.md#11-signing-a-lesson).

## Talking first
- Eko says the question, then the microphone opens by itself on a phone. In the web preview it needs a tap each time.
- **Buttons and typing stay hidden** until they are needed: the microphone is off or missing, Eko misheard, nobody answered, or the child taps "Tap instead".
- The child can also say "hint", "show me", "say it again", "I don't know" or "just tell me".
- **Misheard is never wrong.** An unclear answer is asked again and not counted. After a spoken wrong answer, "That's not what I said" takes it back completely.
- A spoken answer given with no list on screen counts like a typed one, because it can't be a lucky pick.

## The whiteboard
- Pieces are cut, slide together, get counted and ringed, and Eko writes with a marker. A lesson says what to draw in `hint_shows` and `worked_example`.
- The first two hints are words plus something to look at. The third plays a short example of another case, where one fits that step, then goes back to the child's own question. **Known fault:** in the ten oldest math lessons the third written hint is often the child's own problem, not another one. They must be rewritten before anyone signs them. "Show me" plays it at any time and counts as a hint.
- The tests check that the board never shows an answer the child hasn't reached.
- With "reduce motion" switched on, everything jumps to its final place.

## The microphone and privacy
- Off until a parent says yes, during setup or on the parent page. Both choices look equal, and it can be switched off again.
- The phone app only uses speech recognition that runs **on the phone itself**. If the phone can't do that, Eko doesn't listen, and tapping and typing take over. Nothing is recorded and the words are not saved.
- **Which phones may listen is stricter for children than for testers.** A build for children only listens through Android System Intelligence, the part of Android that Google documents as having no way to the internet of its own. Most makers' phones do not carry it, so they tap and type. The test build for grown-ups listens through whatever on-device recognizer the phone has, so that a grown-up can try talking on any recent Android. There, "on the phone" is the phone maker's word and nobody here has checked it. Letting children use it is a privacy decision for the founder and a lawyer (`src/voice/recognizer.ts`).
- A phone that has Arabic or French from another country, and not from Egypt or France, listens in the one it has.
- **The voice check.** At the bottom of Today, in a test build only, a grown-up can switch voice on, tap "Check this phone" and see what the phone says it can hear, then say a few words and read what it heard. It is in English on purpose: a tester sends a screenshot of it to the people building the app, who cannot hold every phone. It goes with `TEST_BUILD`.
- In the web preview, which is for grown-ups only, the voice leaves the device: Claude's dictation turns speech into words. The preview says so, and asks that no child speaks to it.
- The web version at its own address is different again: there the page itself turns speech into words, on the device, and nothing is sent. See [`web-version.md`](web-version.md).
- Every spoken sentence goes through the same safety check as typed ones, before anything else.

## Today and the review
- What Today offers follows the [learning path rules](learning-paths.md) (sections 4 to 6 and 12): the lesson left open, then the class topic a parent picked, then the next one that doesn't rest on a shaky skill. After a lesson it says stopping is fine. There are no streaks.
- Before the lesson come up to two spare questions on skills it needs, then up to two on older skills due for a check, 2, 7, 21 and 60 days after the child could do them alone.
- Each lesson has two spare questions (`guided.review_questions`, played by `guided.reviews`). Once both are used one returns after a rest, as practice only.
- `skills` says what a lesson teaches, `needs` what comes before it, and a step's `skill` which topic it practises. Between lessons that are equally ready, the order is the list in `lessons.ts`.

## Rules it keeps
- The homework answer is spoken or typed by the child, never offered as a choice, and never said by Eko before the child gets it. `npm run test:lesson` checks every lesson file for this, and works out every answer a second way.
- Three hints per step. After that Eko suggests asking a grown-up.
- Every spoken or typed message goes through the safety check first. Worrying words pause the lesson and are not kept. Eko says it is a computer, that it can't get help and that nobody has been told, and points to a trusted adult. Talk of self-harm, abuse or threats also shows the helplines, which stay on screen. The box says we have not called the numbers yet.
- Teal ears mean the microphone is really on, not that it is about to be. Eko never talks while listening.

## What is saved
- The step the child is on, and for each step: hints, wrong tries, times they asked for the answer, solved or not. Days, not times. Saved on the phone after every step.
- Never anything the child said or typed. Only whether an answer was spoken.
- A safety pause is saved as the step the child was on, so the parent page shows an ordinary short session.
- The parent page is built only from those counts. It has an erase button.

## Known gaps
- No lesson is signed, and nobody has called the helpline numbers. The full list before a child uses the app is in [the gates](../school/council/2026-12-24-full-mvp-test-build.md#9-the-gates).
- The word check for danger works from a list and can miss things. There is no help button that works without words.
- The app shows the religion waiting line, but a phone build still carries the hidden drafts inside its files. Only the preview page leaves them out.
- Children don't see grade labels. The starting level decides which lessons come first ([meeting Eko](meeting-eko.md)).
- One child per phone. Progress stays on the phone. The server side (migrations `0006` and `0007`) and the app's side (`src/sync/`) are built and tested, but nothing is deployed and no screen uses them ([the backend](../backend/README.md)).
- Android backups are switched off for the app. iPhone backups are not handled yet.
- The answer key ships inside the app. Grading moves to the server with live lessons.
- A safety pause reaches no reviewer. The locked queue is written but not live (`docs/safety/flag-review.md`). So the pause says plainly that nobody is told.
- Eko talks and listens in English, Arabic and French with the phone's built-in voices. How good they are, above all in Arabic, is untested on real phones.
- The app's Arabic and French words, and the lessons in those languages, have not been read by a language teacher.
- **Older Android phones, roughly before Android 13, can't recognise speech on the phone itself.** On those Eko talks but the child taps and types.
- The child can't talk over Eko. A tap on the microphone stops Eko first.
- How well phones understand children in Egypt is untested, and it decides whether talking first works.
- Checked in a browser at phone size. The Android app was built and opened in an emulator on 24 December 2026: it starts, and setup and Today show. Talking was tested with a pretend microphone only. Not yet run on a real phone, and the emulator has no speech service, so listening has never been tried for real.

## Commands
```
npm run web                              # try it in a browser
npm run test:lesson                      # the rules, saving, parent summary
npm run test:family-db                   # who can see what in the database
npm run check:release                    # what a children's build would still contain
npm run build:preview -- preview.html    # the whole app as one web page, without religion and held lessons
```
