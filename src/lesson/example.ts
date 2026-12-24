// Which worked example may be played at a step.
//
// Each lesson has one shared example, written for the question the lesson works
// towards. At another step it may be about something else, or even say that
// step's answer ("The word for that is never"), so it has to pass a few checks.

import { boardFrom, wordsOn } from '../board/types.ts';
import { answersOf, hasPhrase, mentionsKey } from './text-answer.ts';
import { languageOf, type Beat, type GuidedLesson, type GuidedStep } from './types.ts';

/** Everything a child hears and reads in one beat. */
export const wordsIn = (b: Beat): string[] => [b.say, ...wordsOn(boardFrom(b)), ...(b.show?.write ?? []), ...(b.show?.count ? [String(b.show.count.to)] : [])];

/** The answers of a step: its right option, or the key and everything accepted beside it. */
function answersAt(lesson: GuidedLesson, { answer }: GuidedStep): string[] {
  if (answer.type === 'choice') return answer.options.filter((o) => o.correct).map((o) => o.text);
  const q = [...lesson.questions, ...lesson.guided.review_questions].find((x) => x.id === answer.question_id);
  return q ? answersOf(q) : [];
}

/** The line or label of an example that names the step's answer, if there is one. A joined little word hides nothing: "بالفتحة". */
export function namesAnswer(lesson: GuidedLesson, step: GuidedStep, example: Beat[]): string | undefined {
  const lang = languageOf(lesson);
  const answers = answersAt(lesson, step);
  return example.flatMap(wordsIn).find((line) => answers.some((a) => mentionsKey(line, { answer_key: a }, lang) || hasPhrase(line, a, lang)));
}

/** The example to play at a step. Undefined: none, and the written hints do the work. */
export function exampleFor(lesson: GuidedLesson, step: GuidedStep): Beat[] | undefined {
  if (step.no_example) return undefined;
  if (step.worked_example) return step.worked_example;
  // The council's ruling: no shared example at any step of a religion lesson,
  // typed answers included, until a qualified teacher of that religion has read it.
  if (lesson.review_needed === 'religion_specialist') return undefined;
  const shared = lesson.guided.worked_example;
  // It was written for this one.
  if (step.answer.type !== 'choice') return shared;
  return namesAnswer(lesson, step, shared) === undefined ? shared : undefined;
}
