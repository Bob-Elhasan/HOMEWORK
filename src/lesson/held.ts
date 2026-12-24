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
  // The council of 24 December 2026. The reviewers named here are the school's AI
  // personas, not human teachers. A lifted hold only lets the founder see the
  // lesson: it does not make it ready for a child. Their words are in
  // docs/school/council/2026-12-24-findings/ (the files that start with reread-).
  'ma.g2.nat.addition-regrouping': { by: "Dr. Shereen Kamel, Head of Math", reason: "The place-value table showed ones before tens, so 27 looked like 72.", lifted: { by: "Dr. Shereen Kamel, Head of Math", on: '2026-12-24', fingerprint: '1b1acf5e5ea8c800' } },
  'ma.g3.fr.multiplier-en-decomposant': { by: "Dr. Shereen Kamel, Head of Math", reason: "A hint said the answer.", lifted: { by: "Dr. Shereen Kamel, Head of Math", on: '2026-12-24', fingerprint: '5c340e164dc362de' } },
  'sc.g8.intl.the-gas-that-got-away': { by: "Dr. Medhat Shafik, Head of Science", reason: "A child could copy a sealed, fizzing experiment at home.", lifted: { by: "Dr. Medhat Shafik, Head of Science", on: '2026-12-24', fingerprint: '28692717a2a2b248' } },
  'sc.g8.fr.masse-et-transformation-chimique': { by: "Dr. Medhat Shafik, Head of Science, and Dr. Ola Tantawy, Grade 8 head", reason: "Gas in a closed container: a child could copy it at home. Two vetoes, so both had to lift.", lifted: { by: "Dr. Medhat Shafik, Head of Science, and Dr. Ola Tantawy, Grade 8 head", on: '2026-12-24', fingerprint: 'db8eb6117505684e' } },
  'ss.g6.nat.farming-water': { by: "Dr. Hoda Sabry, Head of Social Studies", reason: "Lines gave answers away.", lifted: { by: "Dr. Hoda Sabry, Head of Social Studies", on: '2026-12-24', fingerprint: 'c80a48ec672f1f45' } },
  'ss.g7.nat.africa-rain-plants': { by: "Dr. Hoda Sabry, Head of Social Studies", reason: "Lines gave answers away.", lifted: { by: "Dr. Hoda Sabry, Head of Social Studies", on: '2026-12-24', fingerprint: '6d88ebd91aecd6c2' } },
  'ss.g8.nat.fatimid-timeline': { by: "Dr. Hoda Sabry, Head of Social Studies", reason: "Lines gave answers away, and the heading promised more than the lesson teaches.", lifted: { by: "Dr. Hoda Sabry, Head of Social Studies (with the label in her own words)", on: '2026-12-24', fingerprint: 'ad20b4dd0ee07aa2' } },
  'en.g2.nat.my-family': { by: "Dr. Inas Ghoneim, Ethics", reason: "Eko claimed a father of his own, and a question asked about the child's own parents.", lifted: { by: "Dr. Inas Ghoneim, Ethics", on: '2026-12-24', fingerprint: '74ce34cf57bc266e' } },
  'is.g7.nat.al-hilm': { by: "Dr. Ibrahim El-Feky, Head of Islamic Religion", reason: "It repeated the words of a hadith without saying so.", lifted: { by: "Dr. Ibrahim El-Feky, Head of Islamic Religion", on: '2026-12-24', fingerprint: '26f13de2f37da334' } },
  'ch.g5.nat.washing-feet-humility': { by: "Dr. Nabil Guirguis, Head of Christian Religion", reason: "Its wording about the Lord was wrong.", lifted: { by: "Dr. Nabil Guirguis, Head of Christian Religion", on: '2026-12-24', fingerprint: '3578feccab3b4635' } },
  'ch.g2.nat.thanking-ten-men': { by: "Dr. Inas Ghoneim, Ethics", reason: "A line linked being loved to being healed.", lifted: { by: "Dr. Inas Ghoneim, Ethics (Dr. Nabil Guirguis also agreed to send it)", on: '2026-12-24', fingerprint: '9d5d8ed7f2213bec' } },
  'ch.g3.nat.david-and-jonathan': { by: "Dr. Inas Ghoneim, Ethics", reason: "It asked for a name the story never told, and a hint read as a judgement on an absent parent.", lifted: { by: "Dr. Inas Ghoneim, Ethics (Dr. Nabil Guirguis also agreed to send it)", on: '2026-12-24', fingerprint: '13a4366498eb5885' } },
  'ch.g4.nat.welcoming-elisha': { by: "Dr. Inas Ghoneim, Ethics", reason: "It spoke about the child's own family and gave the mother the table to lay.", lifted: { by: "Dr. Inas Ghoneim, Ethics (Dr. Nabil Guirguis also agreed to send it)", on: '2026-12-24', fingerprint: '697fe3b6629ca997' } },
  // Not vetoed, and its text was cleared, but it goes to nobody until the source is settled.
  'ch.g8.nat.forgive-without-violence': { by: "Dr. Nabil Guirguis, Head of Christian Religion", reason: "Not to be handed to anyone until the source book and its year are confirmed in writing." },
};

/** On hold: vetoed, and not lifted for the version there is now. */
export function isHeld(lesson: { id: string }, holds: Holds = HOLDS): boolean {
  if (!Object.hasOwn(holds, lesson.id)) return false;
  const { lifted } = holds[lesson.id];
  return !lifted || lifted.fingerprint !== knownFingerprint(lesson);
}
