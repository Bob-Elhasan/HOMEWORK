// What came out of a lesson, idea by idea: done alone, done with help, or not
// yet. No counts, no hints used and nothing about asking for the answer: those
// become a score, and make a child afraid to ask.

import { solvedAlone, type StepLog } from '../lesson/engine.ts';
import type { GuidedLesson, GuidedStep } from '../lesson/types.ts';

export const HOW = ['alone', 'withHelp', 'notYet'] as const;
export type How = (typeof HOW)[number];

const howOf = (row: StepLog | undefined): How => (!row?.solved ? 'notYet' : solvedAlone(row) ? 'alone' : 'withHelp');

/** For the child: each step in the words of what was worked out. A step not reached yet uses its plain name, which gives no answer away. */
export function ideasForChild(lesson: GuidedLesson, log: StepLog[]): Record<How, string[]> {
  const steps = lesson.guided.steps.map((step, i) => ({ step, how: howOf(log[i]) }));
  const of = (how: How, words: (s: GuidedStep) => string) => [...new Set(steps.filter((s) => s.how === how).map((s) => capital(words(s.step))))];
  return { alone: of('alone', (s) => s.figured_out), withHelp: of('withHelp', (s) => s.figured_out), notYet: of('notYet', (s) => s.practise) };
}

/** For a parent: each idea once, in plain words. Where two steps share an idea, the weaker one counts. */
export function ideasForParent(lesson: GuidedLesson, log: StepLog[]): Record<How, string[]> {
  const ideas = new Map<string, How>();
  lesson.guided.steps.forEach((step, i) => {
    const how = howOf(log[i]);
    const idea = capital(step.practise);
    const before = ideas.get(idea);
    if (!before || HOW.indexOf(how) > HOW.indexOf(before)) ideas.set(idea, how);
  });
  const of = (how: How) => [...ideas].filter(([, h]) => h === how).map(([idea]) => idea);
  return { alone: of('alone'), withHelp: of('withHelp'), notYet: of('notYet') };
}

export const capital = (text: string) => text.slice(0, 1).toUpperCase() + text.slice(1);
