# Setup, meeting Eko and the quick check

Status: **first version, 2026-12-23.** For grown-ups to try. No child should use it yet. It follows the council's [voice flow](onboarding-voice-flow.md) and [placement spec](placement-spec.md), except where listed below.

## What happens
1. **A parent sets it up:** name or nickname, grade, microphone yes or no, who sees what, then hands over the phone. Nothing is saved until the last step.
2. **The child meets Eko:** Eko says it is a computer, checks it can say the name, checks the grade, explains privacy, and asks what the class is on.
3. **A lesson comes first.** The quick check waits on Today until one lesson is done. A child who isn't sure what the class is on goes to the check right away.
4. **The quick check:** at most five questions, starting one grade below the child's, then one worked out together with hints, which is never scored. Two shorter checks follow on later days.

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
| Screens | `app/setup.tsx`, `app/meet.tsx`, `app/check.tsx` |

Tests: `npm run test:lesson`. They work out every check answer a second way and play the spec's own examples.

## Talking first
- With the microphone allowed, the child answers out loud. Buttons and typing come out when Eko misheard, nobody answered, or the child taps "Tap instead".
- The parent's yes or no is saved with the child and is the only switch for the microphone. It can be changed on the parent page.
- In the check, a spoken answer counts only if it is clearly one of the listed answers. Anything else is asked again.
- After every spoken answer, right or wrong, Eko shows what it heard, and "That's not what I said" takes it back.

## What is saved, on this phone only
Name, how to say it, grade, the microphone choice, whether the child has met Eko, and for each check question: right, wrong or "I don't know". Never what the child said or typed. A safety pause leaves no trace.

An answer Eko can't make out is asked again and never counted as wrong.

## Different from the spec
- **No time limit.** The spec caps the check by time. We don't time children, so the five-question cap does that job.
- **The privacy words.** The council's notice says a trained person may help. In this test version nobody is there, so Eko says it can't get help and points to a trusted adult. Put the approved words back (`docs/safety/distress-script.md`, section 4) when the review queue is live, and change the parent's page with them.
- **Fewer questions.** Ten scored questions a level. The spec asks for at least twelve.

## Known gaps
- No teacher has reviewed the questions.
- Choosing a companion from Eko's family isn't built.
- Grades 4 to 6, math, English only.
- No lock on the parent pages, and one child per phone.
- The check doesn't restart after a long break (the spec says 30 days).
