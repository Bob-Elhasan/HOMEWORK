// When the drawn example is played at a step, and when it is not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLesson } from '../check-lesson.ts';
import { answerChoice, askForAnswer, askHint, currentStep, goOn, nextBeat, showMe, startLesson, type LessonState } from '../engine.ts';
import { exampleFor } from '../example.ts';
import { LINES } from '../lines.ts';
import { hasPhrase } from '../text-answer.ts';
import type { GuidedLesson } from '../types.ts';

const load = (file: string) => JSON.parse(readFileSync(`content/${file}.json`, 'utf8')) as GuidedLesson;
const HOW_OFTEN = 'national/english/g5/how-often';

/** The lesson with one word to find at its first step, and an example that says what it is told to. */
function lessonWith(line: string, file = HOW_OFTEN, label = 'days'): GuidedLesson {
  const l = load(file);
  const [step] = l.guided.steps;
  step.answer = { type: 'choice', options: [{ text: 'never', correct: true }, { text: 'sometimes' }, { text: 'always' }] };
  delete step.worked_example;
  delete step.no_example;
  l.guided.worked_example = [{ say: 'Let us try another one.', board: { kind: 'text', lines: ['Hana, 7', label] } }, { say: line }];
  return l;
}
const first = (l: GuidedLesson) => goOn(l, answerChoice(l, startLesson(l), 0));
const third = (l: GuidedLesson) => askHint(l, askHint(l, askHint(l, first(l))));
/** Everything Eko says from here to the end of the example. */
function lines(l: GuidedLesson, s: LessonState): string[] {
  const out = [s.say];
  while (s.explain) out.push((s = nextBeat(l, s)).say);
  return out;
}
function plays(l: GuidedLesson) {
  assert.equal(showMe(l, first(l)).explain?.beat, 0);
  assert.equal(third(l).explain?.then, 'hint');
  assert.equal(lines(l, third(l)).at(-1), currentStep(l, first(l)).hints[2]);
}
function doesNotPlay(l: GuidedLesson) {
  const { hints } = currentStep(l, first(l));
  // The third hint is just the written one.
  assert.equal(third(l).explain, undefined);
  assert.equal(third(l).say, hints[2]);
  // "Tell me" does not promise an example either.
  const { refusals } = LINES[l.language ?? 'en'];
  let t = first(l);
  for (const want of [refusals[0], refusals[1], refusals[1], refusals[0]]) assert.ok((t = askForAnswer(l, t)).say.startsWith(want), t.say);
  // "Show me" is the next hint each time, and then the hints are used up.
  let s = first(l);
  for (const [i, hint] of hints.entries()) {
    s = showMe(l, s);
    assert.deepEqual([s.say, s.explain, s.hintLevel, s.log[0].hints], [hint, undefined, i + 1, i + 1]);
  }
  const after = showMe(l, s);
  assert.equal(after.say, LINES[l.language ?? 'en'].outOfHints);
  assert.deepEqual(after.log, s.log);
}

test('an example that fits is still played at a step', () => plays(lessonWith('On all seven days she reads. The word for that is always.')));

test('an example that says the step\'s answer is not played', () => {
  doesNotPlay(lessonWith('Zero days means it does not happen at all. The word for that is never.'));
  // On its board too.
  doesNotPlay(lessonWith('Now you.', HOW_OFTEN, 'never, 0 days'));
  // A number in any spelling.
  const l = lessonWith('Six and two make eight.');
  l.guided.steps[0].answer = { type: 'choice', options: [{ text: '8', correct: true }, { text: '9' }] };
  doesNotPlay(l);
});

test('the real lesson never says "never" at the step that asks for it', () => {
  const l = load(HOW_OFTEN);
  l.guided.steps.forEach((step, index) => {
    if (step.answer.type !== 'choice') return;
    const right = step.answer.options.find((o) => o.correct)!.text;
    const at: LessonState = { ...first(l), index };
    for (const start of [showMe(l, at), askHint(l, askHint(l, askHint(l, at)))]) {
      if (start.explain) for (const line of lines(l, start).slice(0, -1)) assert.equal(hasPhrase(line, right), false, `${step.id}: ${line}`);
    }
  });
});

test('"no_example" and religion lessons play none at a step', () => {
  const fits = 'On all seven days she reads. The word for that is always.';
  const marked = lessonWith(fits);
  marked.guided.steps[0].no_example = true;
  doesNotPlay(marked);
  doesNotPlay({ ...lessonWith(fits), review_needed: 'religion_specialist' });
  const real = load('national/religion-islamic/g3/adl');
  // Typed answers too: the minutes of 24 December 2026 say "off at every step of a religion lesson".
  for (const step of real.guided.steps) if (!step.worked_example) assert.equal(exampleFor(real, step), undefined, step.id);
});

test('a step\'s own example is played, whatever the shared one says', () => {
  const l = { ...lessonWith('The word for that is never.'), review_needed: 'religion_specialist' as const };
  l.guided.steps[0].worked_example = [{ say: 'Here is one of its own.' }, { say: 'Seven days out of seven is always.' }];
  plays(l);
});

test('the question the lesson works towards plays the shared example as before', () => {
  for (const file of [HOW_OFTEN, 'international/math/g8/pythagoras-longest-side']) {
    const l = load(file);
    const main = l.guided.steps.find((s) => s.answer.type !== 'choice')!;
    if (!main.no_example && !main.worked_example) assert.equal(exampleFor(l, main), l.guided.worked_example, file);
  }
});

test('the lesson check reads a step\'s own example', () => {
  const check = (last: string, extra = {}) => {
    const l = lessonWith('On all seven days she reads. The word for that is always.');
    Object.assign(l.guided.steps[0], { worked_example: [{ say: 'Here is another one.' }, { say: last }], ...extra });
    return checkLesson(l).join('\n');
  };
  const FAULT = /worked_example: names the right option "never"/;
  assert.match(check('Zero days is never.'), FAULT);
  assert.doesNotMatch(check('Seven days out of seven is always.'), FAULT);
  assert.match(check('Seven days.', { no_example: true }), /not both/);
  assert.match(check(''), /worked_example, beat 2: needs "say"/);
});
