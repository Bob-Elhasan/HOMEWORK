// Checks every lesson file: the maths is right, nothing gives an answer away,
// and every path through it can be played.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { checkLeak } from '../../../supabase/functions/_shared/tutor/leak-filter.ts';
import { parseNumericKey } from '../../../supabase/functions/_shared/tutor/numbers.ts';
import { answerChoice, answerSpoken, answerText, askHint, currentStep, goOn, nextBeat, startLesson, startReview, type LessonState } from '../engine.ts';
import { buildReview } from '../plan.ts';
import type { Cue } from '../../board/types.ts';
import { checkLesson } from '../check-lesson.ts';
import type { FractionBar, GuidedLesson, GuidedStep } from '../types.ts';
import { CODES, FILES, LESSONS } from './all-lessons.ts';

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
/** The first ten lessons, all on fraction bars. The checks below know their answers by heart. */
const FIRST = LESSONS.filter((l) => l.id in WORKED);
const barsOf = (x: { bars?: FractionBar[] }) => x.bars ?? [];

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
      for (let i = 0, h = s; i < 3; i++) {
        lines.push((h = askHint(l, h)).say);
        while (h.explain) lines.push((h = nextBeat(l, h)).say);
        assert.ok(h.say.endsWith(currentStep(l, s).hints[i]), h.say);
      }
      if (answer.type === 'choice') {
        answer.options.forEach((o, i) => {
          for (const words of [o.text, ...(o.match ?? [])]) {
            const said = answerSpoken(l, s, words);
            assert.equal(said.heard, o.text, `${l.id}, ${currentStep(l, s).id}: said "${words}"`);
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

/** Everything a cue makes readable. */
const shown = (cue: Cue | null | undefined): string[] => [...(cue?.write ?? []), ...(cue?.count ? [String(cue.count.to)] : [])];
function fitsBars(cue: Cue | null | undefined, bars: FractionBar[], where: string) {
  if (!cue) return;
  const find = (label: string) => bars.find((b) => b.label === label) ?? assert.fail(`${where}: no bar ${label}`);
  for (const p of cue.point ?? []) assert.ok(p.piece < find(p.bar).parts, where);
  if (cue.edge) find(cue.edge);
  if (cue.count) assert.ok(cue.count.to <= find(cue.count.bar).parts, where);
  if (cue.groups) assert.equal(find(cue.groups.bar).parts % cue.groups.of === 0 || find(cue.groups.bar).fills[0] % cue.groups.of === 0, true, where);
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

test('every lesson passes the lesson check', () => {
  // All of them at once, so one lesson with a fault does not hide the next.
  const faults = LESSONS.map((l) => [l.id, checkLesson(l, { codes: CODES })] as const).filter(([, problems]) => problems.length > 0);
  assert.deepEqual(Object.fromEntries(faults), {});
});

test('lesson ids and files match', () => {
  LESSONS.forEach((l, i) => {
    if (l.id in WORKED) return;
    assert.match(FILES[i], new RegExp(`^content/(international|french|national)/${l.subject}/g${l.grade}/[a-z0-9-]+\\.json$`), l.id);
    const track = FILES[i].split('/')[1];
    assert.equal(l.id.split('.')[2], { international: 'intl', french: 'fr', national: 'nat' }[track], `${l.id} is in ${track}`);
  });
});

for (const l of FIRST) {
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
      for (const bars of [barsOf(s), s.win_bars ?? []]) {
        assert.equal(new Set(bars.map((b) => b.label)).size, bars.length, `${s.id}: two bars share a name`);
        for (const b of bars) assert.ok(b.fills.length <= 2 && amount([b]) <= 1, `${s.id}: bar ${b.label}`);
      }
    }
    const at = steps.findIndex(typed);
    const sofar = steps.slice(0, at);
    noLeak(
      keyOf(l, steps[at]),
      [l.questions[0].think_prompt, opening.say, ...opening.options.flatMap((o) => [o.text, o.reply]), ...sofar.flatMap((s) => [...before(s), s.win]), ...before(steps[at])],
      [...barsOf(opening), ...sofar.flatMap((s) => [...barsOf(s), ...(s.win_bars ?? [])]), ...barsOf(steps[at])],
    );
    for (const s of reviews) noLeak(keyOf(l, s), [questionOf(l, s).think_prompt, ...before(s)], barsOf(s));
  });

  test(`${l.id}: the whiteboard points at real pieces and never shows an answer`, () => {
    const { steps, reviews, worked_example } = l.guided;
    for (const s of steps) {
      s.hint_shows?.forEach((cue, i) => {
        fitsBars(cue, barsOf(s), `${s.id}, hint ${i + 1}`);
        const right = s.answer.type === 'choice' ? s.answer.options.find((o) => o.correct)!.text : keyOf(l, s);
        // A counted-out or written answer would be handing it over.
        for (const text of shown(cue)) assert.notEqual(text, right, `${s.id}, hint ${i + 1}`);
        if (typed(s)) noLeak(right, shown(cue), []);
        if (cue?.count && typed(s)?.type === 'fraction') assert.notEqual(String(cue.count.to), right.split('/')[0], s.id);
      });
    }
    const lines = worked_example.flatMap((b) => [b.say, ...shown(b.show)]);
    for (const b of worked_example) fitsBars(b.show, barsOf(b), b.say);
    // It can be played on any question, so it must hold none of the answers.
    for (const s of [...steps, ...reviews]) {
      if (typed(s)) noLeak(keyOf(l, s), lines, worked_example.flatMap(barsOf));
      else {
        const right = s.answer.type === 'choice' ? s.answer.options.find((o) => o.correct)!.text : '';
        if (/^\d+$|^\d+\/\d+$/.test(right)) noLeak(right, lines, []);
        else for (const line of lines) assert.ok(!line.includes(right) || /\d/.test(line.split(right)[1][0] ?? ""), line);
      }
    }
  });

  test(`${l.id}: every way through it works`, () => {
    const lines = l.guided.opening.options.flatMap((_, i) => playThrough(l, goOn(l, answerChoice(l, startLesson(l), i))));
    // The guard's stand-in line would mean a good line got blocked.
    for (const line of lines) assert.doesNotMatch(line, SAFE_LINE);
  });
}

test('review questions can be played together, whichever lessons they come from', () => {
  for (let i = 0; i < FIRST.length; i++) {
    const some = [0, 3, 7].map((n) => FIRST[(i + n) % FIRST.length]);
    const first = buildReview(some.map((lesson) => ({ lesson, step: lesson.guided.reviews[i % lesson.guided.reviews.length] }))).lesson;
    for (const line of playThrough(first, startReview(first))) assert.doesNotMatch(line, SAFE_LINE);
  }
});

/** Whole sentences, the way a child might say them. `null`: too unclear to count either way. */
const SAID: Record<string, [string, string, boolean | null][]> = {
  'ma.g4.fractions.equivalent': [['size', "um, Omar's is bigger", true], ['fit', 'I think two', true], ['swap', 'you swap each big one for two small ones', true], ['swap', 'you multiply by two', true], ['why', "it's the same length but you cut it", true]],
  'ma.g4.fractions.add-like': [['size', 'they are the same size', true], ['trap', "no that's too small", true], ['stay', "it doesn't change", true], ['why', 'because the pieces are the same size', true]],
  'ma.g4.fractions.times-whole': [['means', '2/5 four times', true], ['two', 'four fifths', true], ['two', 'four', true], ['trap', "no it's the same", true], ['why', "because it's bigger than 5", true]],
  'ma.g5.fractions.add-unlike': [['size', 'no, a third is bigger', true], ['size', 'yes they are the same', false], ['trap', "no because it's less than half", true], ['common', 'is it twelve?', true], ['why', 'because the pieces were different sizes', true], ['why', "they weren't the same size", true]],
  'ma.g5.fractions.subtract-unlike': [['trap', "no it can't be right", null], ['trap', "no that's too much", true], ['check', 'add one third back', true], ['check', 'do it again', false]],
  'ma.g5.fractions.as-division': [['enough', "no there's not enough", true], ['cut', 'four pieces', true], ['piece', 'a quarter', true], ['rule', 'two fifths', true]],
  'ma.g5.fractions.multiply': [['smaller', 'it gets smaller', true], ['cut', 'eight pieces', true], ['name', 'an eighth', true], ['why', 'because we only took half', true]],
  'ma.g5.fractions.divide-unit': [['ask', 'how many bows you can make', true], ['one', 'four bows', true], ['two', 'eight', true], ['why', 'because the pieces are smaller', true]],
  'ma.g5.decimals.add': [['bigger', 'zero point three', true], ['trap', 'no it is too short', true], ['hundredths', 'thirty hundredths', true], ['why', 'so you add tenths to tenths', true]],
  'ma.g6.percent.of-a-number': [['means', 'one hundred percent', true], ['fraction', 'a quarter', true], ['trap', 'no it depends on the price', true], ['pay', 'sixty pounds', true]],
};

test('ordinary spoken sentences are understood', () => {
  for (const l of FIRST) {
    for (const [id, words, right] of SAID[l.id]) {
      let s = goOn(l, answerChoice(l, startLesson(l), 0));
      while (currentStep(l, s).id !== id) s = goOn(l, solve(l, s));
      const next = answerSpoken(l, s, words, false);
      const got = next.phase === 'won' ? true : next.log[next.index].wrongTries ? false : null;
      assert.equal(got, right, `${l.id}, ${id}: "${words}"`);
    }
  }
});
