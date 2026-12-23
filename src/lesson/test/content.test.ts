// Checks every lesson file: the maths is right, nothing gives an answer away,
// and every path through it can be played.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { checkLeak } from '../../../supabase/functions/_shared/tutor/leak-filter.ts';
import { parseNumericKey } from '../../../supabase/functions/_shared/tutor/numbers.ts';
import { answerChoice, answerText, askHint, currentStep, goOn, startLesson, startReview, type LessonState } from '../engine.ts';
import { buildReview } from '../plan.ts';
import type { FractionBar, GuidedLesson, GuidedStep } from '../types.ts';
import { FILES, LESSONS } from './all-lessons.ts';

/** Every answer again, worked out here from the question and not from the file. */
const WORKED: Record<string, [number, number, number]> = {
  'ma.g4.fractions.equivalent': [(3 / 4) * 8, (2 / 3) * 6, (1 / 2) * 10],
  'ma.g4.fractions.add-like': [3 / 8 + 4 / 8, 2 / 6 + 3 / 6, 3 / 10 + 6 / 10],
  'ma.g4.fractions.times-whole': [4 * (2 / 5), 3 * (3 / 4), 5 * (2 / 3)],
  'ma.g5.fractions.add-unlike': [2 / 3 + 1 / 4, 1 / 2 + 1 / 5, 1 / 3 + 1 / 2],
  'ma.g5.fractions.subtract-unlike': [3 / 4 - 1 / 3, 4 / 5 - 1 / 2, 5 / 6 - 1 / 4],
  'ma.g5.fractions.as-division': [3 / 4, 5 / 6, 3 / 8],
  'ma.g5.fractions.multiply': [(1 / 2) * (3 / 4), (1 / 3) * (1 / 2), (1 / 2) * (4 / 5)],
  'ma.g5.fractions.divide-unit': [3 / (1 / 4), 2 / (1 / 5), 4 / (1 / 3)],
  'ma.g5.decimals.add': [0.3 + 0.25, 0.6 + 0.12, 0.4 + 0.35],
  'ma.g6.percent.of-a-number': [80 * 0.25, 30 * 0.1, 200 * 0.2],
};
const SAFE_LINE = /slow down/;

const typed = (s: GuidedStep) => (s.answer.type === 'choice' ? null : s.answer);
const questionOf = (l: GuidedLesson, s: GuidedStep) => [...l.questions, ...l.guided.review_questions].find((q) => q.id === typed(s)!.question_id)!;
const keyOf = (l: GuidedLesson, s: GuidedStep) => questionOf(l, s).answer_key;
const amount = (bars: FractionBar[]) => bars.reduce((n, b) => n + b.fills.reduce((a, x) => a + x, 0) / b.parts, 0);
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

function noLeak(key: string, lines: string[], bars: FractionBar[]) {
  for (const line of lines) assert.equal(checkLeak(line, key).leaked, false, `${key} is given away by: ${line}`);
  for (const b of bars) assert.equal(checkLeak(`${b.label} ${b.fills.reduce((a, n) => a + n, 0)}/${b.parts}`, key).leaked, false, `${key} is given away by bar ${b.label}`);
}
function before(s: GuidedStep): string[] {
  const { answer } = s;
  return [s.say, ...s.hints, s.practise, ...(answer.type === 'choice' ? answer.options.map((o) => o.text) : Object.values(answer.replies ?? {}))];
}
function solve(l: GuidedLesson, s: LessonState): LessonState {
  const step = currentStep(l, s);
  return step.answer.type === 'choice' ? answerChoice(l, s, step.answer.options.findIndex((o) => o.correct)) : answerText(l, s, keyOf(l, step));
}
/** Takes every hint and every wrong turn on the way, and returns all the lines Eko said. */
function playThrough(l: GuidedLesson, s: LessonState): string[] {
  const lines = [s.say];
  while (s.phase !== 'done') {
    if (s.phase === 'question') {
      const { answer } = currentStep(l, s);
      for (let i = 0, h = s; i < 3; i++) lines.push((h = askHint(l, h)).say);
      if (answer.type === 'choice') {
        answer.options.forEach((o, i) => {
          for (const words of [o.text, ...(o.match ?? [])]) {
            assert.equal(answerText(l, s, words).phase, o.correct ? 'won' : 'question', `${l.id}, ${currentStep(l, s).id}: "${words}"`);
          }
          if (!o.correct) assert.equal(answerChoice(l, s, i).phase, 'question');
        });
      } else {
        for (const [value, line] of Object.entries(answer.replies ?? {})) assert.equal(answerText(l, s, value).say, line, `${l.id}: ${value}`);
      }
    }
    s = s.phase === 'won' ? goOn(l, s) : solve(l, s);
    if (s.phase !== 'done') lines.push(s.say);
  }
  return lines;
}

test('every lesson file with a guided path is in the app, once', () => {
  const all = readdirSync('content', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.json') && f !== 'schema.json' && !f.startsWith('placement/'));
  assert.deepEqual([...FILES].sort(), all.map((f) => `content/${f}`).sort());
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
});

test('a lesson only relies on skills an earlier lesson teaches', () => {
  const taught = new Set<string>();
  for (const l of LESSONS) {
    for (const need of l.needs) assert.ok(taught.has(need), `${l.id} needs ${need}`);
    for (const step of [...l.guided.steps, ...l.guided.reviews]) assert.ok(!step.skill || l.skills.includes(step.skill), `${l.id}: ${step.id}`);
    for (const skill of l.skills) taught.add(skill);
  }
});

for (const l of LESSONS) {
  test(`${l.id}: the answers are right`, () => {
    const { steps, reviews } = l.guided;
    const main = steps.filter(typed);
    assert.equal(main.length, 1, 'one step asks for the homework answer');
    assert.equal(typed(main[0])!.question_id, l.questions[0].id);
    const asked = [...main, ...reviews];
    assert.equal(asked.length, 3);
    asked.forEach((s, i) => {
      const value = parseNumericKey(keyOf(l, s))!;
      assert.ok(near(value, WORKED[l.id][i]), `${s.id}: ${value}`);
      // Where the answer is a fraction, the bars after the win show it.
      if (typed(s)!.type === 'fraction') assert.ok(near(amount(s.win_bars!), value), `${s.id}: bars show ${amount(s.win_bars!)}`);
      assert.ok(s.skill, `${s.id} needs a skill`);
    });
  });

  test(`${l.id}: well formed, and nothing on screen gives an answer away early`, () => {
    const { opening, steps, reviews } = l.guided;
    for (const s of [...steps, ...reviews]) {
      assert.equal(s.hints.length, 3);
      if (s.answer.type === 'choice') assert.equal(s.answer.options.filter((o) => o.correct).length, 1, `${s.id} needs one right option`);
      for (const bars of [s.bars, s.win_bars ?? []]) {
        assert.equal(new Set(bars.map((b) => b.label)).size, bars.length, `${s.id}: two bars share a name`);
        for (const b of bars) assert.ok(b.fills.length <= 2 && amount([b]) <= 1, `${s.id}: bar ${b.label}`);
      }
    }
    const at = steps.findIndex(typed);
    const sofar = steps.slice(0, at);
    noLeak(
      keyOf(l, steps[at]),
      [l.questions[0].think_prompt, opening.say, ...opening.options.flatMap((o) => [o.text, o.reply]), ...sofar.flatMap((s) => [...before(s), s.win]), ...before(steps[at])],
      [...opening.bars, ...sofar.flatMap((s) => [...s.bars, ...(s.win_bars ?? [])]), ...steps[at].bars],
    );
    for (const s of reviews) noLeak(keyOf(l, s), [questionOf(l, s).think_prompt, ...before(s)], s.bars);
  });

  test(`${l.id}: every way through it works`, () => {
    const lines = l.guided.opening.options.flatMap((_, i) => playThrough(l, goOn(l, answerChoice(l, startLesson(l), i))));
    // The guard's stand-in line would mean a good line got blocked.
    for (const line of lines) assert.doesNotMatch(line, SAFE_LINE);
  });
}

test('review questions can be played together, whichever lessons they come from', () => {
  for (let i = 0; i < LESSONS.length; i++) {
    const some = [0, 3, 7].map((n) => LESSONS[(i + n) % LESSONS.length]);
    const first = buildReview(some.map((lesson) => ({ lesson, step: lesson.guided.reviews[i % lesson.guided.reviews.length] }))).lesson;
    for (const line of playThrough(first, startReview(first))) assert.doesNotMatch(line, SAFE_LINE);
  }
});
