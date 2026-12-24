// Lessons a reviewer vetoed. A lesson on hold is in no build, the test build too.
//
// Only the reviewer who vetoed a lesson can lift its hold, and only for the
// exact version they read. So never take a line out. Add `lifted`, with the
// fingerprint of that version:
//   node scripts/check-lesson.mts --fingerprint content/<the lesson's file>
// If the lesson changes after that, the hold comes back by itself.

import { knownFingerprint } from './fingerprint.ts';

export interface Hold {
  /** Who vetoed it. */
  by: string;
  reason: string;
  /** Who read the corrected version, the day, and which version it was. */
  lifted?: { by: string; on: string; fingerprint: string };
}
export type Holds = Readonly<Record<string, Hold>>;

/**
 * Set by scripts/build-preview.mjs alone. The preview page leaves these lessons
 * out of the file itself, so their names and the reviewers' words stay out too.
 */
export const HOLDS_LEFT_OUT = process.env.EXPO_PUBLIC_HOLDS_LEFT_OUT === '1';

export const HOLDS: Holds = process.env.EXPO_PUBLIC_HOLDS_LEFT_OUT === '1' ? {} : {
  // One line for each vetoed lesson goes here. How: docs/content/lesson-format.md, section 12.
};

/** On hold: vetoed, and not lifted for the version there is now. */
export function isHeld(lesson: { id: string }, holds: Holds = HOLDS): boolean {
  if (!Object.hasOwn(holds, lesson.id)) return false;
  const { lifted } = holds[lesson.id];
  return !lifted || lifted.fingerprint !== knownFingerprint(lesson);
}
