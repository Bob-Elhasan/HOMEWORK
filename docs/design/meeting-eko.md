# Eko's introduction, setup, meeting Eko and the quick check

Status: **test build, 2026-12-24.** For grown-ups to try. No child should use it yet: see [the gates](../school/council/2026-12-24-full-mvp-test-build.md#9-the-gates). It follows the council's [voice flow](onboarding-voice-flow.md) and [placement spec](placement-spec.md), except where listed below.

## What happens
0. **Eko introduces itself.** This is the first thing anyone meets (added 24 December 2026, at the founder's request). After one tap, Eko says who it is, what StudyBuddy is for, that it does not hand over answers, that you can talk, tap or type, and that it draws when a picture helps. A small drawing appears with that line. In the test build Eko then says that it is a test version for grown-ups, that AI wrote the lessons and no teacher has checked them, and asks not to be handed to a child. The lines follow one another by themselves, with the words on screen. "Next" moves on sooner, and the cross or "Skip" leaves. Eko only talks here: the microphone stays shut, because no parent has been asked yet. It comes back whenever nothing is set up, once on a device that was set up before it existed, and from "Hear Eko's introduction again" on the parent page.
1. **A parent sets it up:** name or nickname, school system, grade, subjects, microphone yes or no, who sees what, then hands over the phone. Nothing is saved until the last step. In the test build the first and last screens say it is not for children, and the web preview asks grown-ups not to let a child speak to it.
2. **The child meets Eko:** Eko says it is a computer, checks it can say the name, checks the grade, explains privacy, and asks what the class is on.
3. **A lesson comes first.** The quick check waits on Today until one math lesson is done. A child who isn't sure what the class is on goes to the check right away.
4. **The quick check:** at most five questions, starting one grade below the child's, then one worked out together with hints, which is never scored. Two shorter checks follow on later days. It is only for American, British and IB children in grades 4 to 6 who take math.

The child is never told right, wrong, a score or a level. The parent sees the starting level, and that it is an early estimate until all three checks are done.

## Where it lives
| Part | File |
|---|---|
| Rules for the level | `src/path/check.ts` |
| Marking an answer | `src/path/answer.ts` |
| 70 draft questions, levels 2 to 7 | `content/placement/american-math-number.json` |
| What is saved about the child | `src/child/child.ts`, `src/child/child-store.ts` |
| Understanding yes, no and topics | `src/child/hear.ts` |
| Eko talking outside a lesson | `src/ui/TalkScreen.tsx` |
| Eko's introduction: its steps, and whether it was heard | `src/child/welcome.ts`, `src/child/welcome-store.ts` |
| Screens | `app/welcome.tsx`, `app/setup.tsx`, `app/meet.tsx`, `app/check.tsx` |

Tests: `npm run test:lesson`. They work out every check answer a second way and play the spec's own examples.

## Talking first
- With the microphone allowed, the child answers out loud. Buttons and typing come out when Eko misheard, nobody answered, or the child taps "Tap instead".
- The parent's yes or no is saved with the child and is the only switch for the microphone. It can be changed on the parent page.
- In the check, a spoken answer counts only if it is clearly one of the listed answers. Anything else is asked again.
- After every spoken answer, right or wrong, Eko shows what it heard, and "That's not what I said" takes it back.

## What is saved, on this phone only
Name, how to say it, school system, grade, subjects, the app's language, the microphone choice, whether the child has met Eko, and for each check question: right, wrong or "I don't know". Never what the child said or typed. A safety pause leaves no trace. One more thing is kept that is about nobody: whether Eko's introduction has been heard on this device.

An answer Eko can't make out is asked again and never counted as wrong. The check reads numbers by the same rules as lessons: "28 cm2" and "28 because 7x4" are 28, and "5 or 28" is asked again.

**The web preview is different.** Its data stays in the browser, but speech goes to Claude to be turned into words, and Eko's lines, with the child's name in them, go to a voice service that reads them aloud. The screens there say so.

## Different from the spec
- **No time limit.** The spec caps the check by time. We don't time children, so the five-question cap does that job.
- **The privacy words.** The council's notice says a trained person may help. In this test version nobody is there. So Eko says it is a computer, that it can't get help and that nobody has been told, and points to a trusted adult. The helpline box says we have not called the numbers yet. Put the approved words back (`docs/safety/distress-script.md`, section 4) when the review queue is live, and change the parent's page with them.
- **Fewer questions.** Ten scored questions a level. The spec asks for at least twelve.

## Known gaps
- No teacher has reviewed the questions, so the check is only in the test build.
- Choosing a companion from Eko's family isn't built.
- The check is grades 4 to 6, math, English only. Setup and meeting Eko work in English, Arabic and French. The Arabic and French words still need a language teacher.
- No lock on the parent pages, and one child per phone.
- Eko's introduction is written for whoever opens the app first, which today is a grown-up. No teacher, parent or child has heard it. The name is said as "Study Buddy" in English and French and spelled in Arabic letters for the Arabic voice.
- The check doesn't restart after a long break (the spec says 30 days).
