import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markAnswer, markSpoken } from '../answer.ts';
import { addAnswer, checkDue, endSession, newCheck, nextUp, pickItem, startingPoint, type CheckItem, type CheckLog, type Outcome } from '../check.ts';
import { LESSONS } from '../../lesson/test/all-lessons.ts';

const ITEMS: CheckItem[] = JSON.parse(readFileSync('content/placement/american-math-number.json', 'utf8')).items;
const LETTER: Record<string, Outcome> = { C: 'correct', W: 'wrong', D: 'dont_know' };

/** Answers a session with letters, and checks the levels asked on the way. */
function play(log: CheckLog, letters: string, levels: number[], day = '2027-01-05') {
  const asked: number[] = [];
  let next = log;
  for (const letter of letters) {
    const want = nextUp(next)!;
    assert.equal(want.role, 'scored', `after ${asked.length} questions`);
    asked.push(want.level);
    next = addAnswer(next, pickItem(ITEMS, next, want)!, LETTER[letter]);
  }
  assert.deepEqual(asked, levels);
  const end = nextUp(next);
  if (end) {
    assert.equal(end.role, 'closing');
    next = addAnswer(next, pickItem(ITEMS, next, end)!, 'correct');
  }
  assert.equal(nextUp(next), undefined);
  return { log: endSession(next, day), closing: end?.level };
}
const strong = { level: 4, signal: 0.5, allAlone: true };

test('the worked examples in the placement spec', () => {
  const cases: [string, number[], number | undefined, number, string, CheckLog['lesson']?][] = [
    ['CCCCW', [3, 3, 3, 4, 5], 3, 4, 'medium'],
    ['CWWCC', [3, 3, 3, 2, 2], undefined, 2, 'medium'],
    ['CDCCW', [3, 3, 3, 3, 4], 2, 3, 'medium'],
    ['CCCCC', [3, 3, 3, 5, 5], undefined, 5, 'low', strong],
    ['WWWD', [3, 3, 2, 2], 2, 2, 'low'],
  ];
  for (const [letters, levels, closing, level, confidence, lesson] of cases) {
    const end = play(newCheck(4, lesson), letters, levels);
    assert.equal(end.closing, closing, letters);
    assert.deepEqual(startingPoint(end.log), { level, confidence, settled: false }, letters);
  }
});

test('every path through the first check stays short, in range and ends', () => {
  for (const grade of [4, 5, 6]) {
    const walk = (log: CheckLog, depth: number) => {
      const want = nextUp(log);
      if (!want) {
        const { level } = startingPoint(endSession(log, '2027-01-05'))!;
        assert.ok(level >= grade - 2 && level <= grade + 1);
        assert.equal(log.answers.at(-1)!.outcome, 'correct', 'ends on a win');
        return;
      }
      assert.ok(want.level >= grade - 2 && want.level <= grade + 1 && depth <= 5);
      const item = pickItem(ITEMS, log, want)!;
      if (want.role === 'closing') return walk(addAnswer(log, item, 'correct'), depth);
      for (const o of ['correct', 'wrong', 'dont_know'] as const) walk(addAnswer(log, item, o), depth + 1);
    };
    walk(newCheck(grade), 0);
  }
});

test('two harder answers in the re-checks move a child up, one level at most', () => {
  const first = play(newCheck(4), 'CDCCW', [3, 3, 3, 3, 4]).log;
  const second = play(first, 'CCC', [3, 4, 4], '2027-01-07').log;
  // 2 right and 1 wrong at level 4 so far, which is not enough yet.
  assert.equal(startingPoint(second)!.level, 3);
  const third = play(second, 'CC', [4, 4], '2027-01-09').log;
  assert.deepEqual(startingPoint(third), { level: 4, confidence: 'medium', settled: true });
});

test('going down takes two wrong answers, and "I don\'t know" is not one', () => {
  const first = play(newCheck(4), 'CCCCW', [3, 3, 3, 4, 5]).log;
  const shy = play(play(first, 'DD', [4, 5]).log, 'DD', [4, 3]).log;
  assert.equal(startingPoint(shy)!.level, 4);
  const wrong = play(play(first, 'WW', [4, 5]).log, 'WC', [4, 3]).log;
  assert.equal(startingPoint(wrong)!.level, 3);
});

test('re-checks that agree settle it', () => {
  const first = play(newCheck(4), 'CCCCW', [3, 3, 3, 4, 5]).log;
  const last = play(play(first, 'CW', [4, 5]).log, 'WC', [5, 4]).log;
  assert.deepEqual(startingPoint(last), { level: 4, confidence: 'high', settled: true });
  assert.equal(checkDue(last, '2027-03-01'), false);
});

test('one session a day, and no starting point before the first is finished', () => {
  assert.equal(checkDue(undefined, '2027-01-05'), true);
  assert.equal(startingPoint(newCheck(4)), undefined);
  const { log } = play(newCheck(4), 'CCCCW', [3, 3, 3, 4, 5]);
  assert.deepEqual([checkDue(log, '2027-01-05'), checkDue(log, '2027-01-06')], [false, true]);
  assert.equal(checkDue(log, '2026-12-01'), false, 'a clock set back does not ask twice');
});

test('a question never repeats, and one just taught is avoided', () => {
  const played = LESSONS.filter((l) => l.grade === 5).flatMap((l) => l.learning_objectives.flatMap((o) => o.source_outcomes));
  let log = newCheck(6);
  const seen = new Set<string>();
  for (let i = 0; i < 10; i += 1) {
    const item = pickItem(ITEMS, log, { role: 'scored', level: 5 }, played)!;
    assert.ok(!seen.has(item.id));
    if (i === 0) assert.deepEqual(item.source_outcomes, ['CCSS.MATH.CONTENT.5.NBT.A']);
    seen.add(item.id);
    log = addAnswer(log, item, 'correct');
  }
  assert.equal(pickItem(ITEMS, log, { role: 'scored', level: 5 }), undefined);
});

// Every answer, worked out here a second way.
const WORKED: Record<string, number> = {
  'l2.01': 8 + 7, 'l2.02': 34 + 25, 'l2.03': 52 - 20, 'l2.04': 4 * 100 + 6, 'l2.05': 63 - 28, 'l2.06': 5 * 3, 'l2.07': 395 + 10,
  'l2.08': Math.max(298, 302, 289), 'l2.09': 47 + 38, 'l2.10': 14 - 6, 'l2.c01': 12 + 5, 'l2.c02': 20 - 6,
  'l3.01': 7 * 6, 'l3.02': 24 / 4, 'l3.03': 356 + 278, 'l3.04': 500 - 164, 'l3.05': 3 / 8, 'l3.06': Math.max(1 / 6, 1 / 3, 1 / 4),
  'l3.07': Math.round(268 / 100) * 100, 'l3.08': 8 * 5 - 12, 'l3.09': 54 / 6, 'l3.10': 4 * 70, 'l3.c01': 4 * 5, 'l3.c02': 18 / 3,
  'l4.01': 23 * 4, 'l4.02': 1 / 2, 'l4.03': 5 / 7, 'l4.04': 96 / 4, 'l4.05': Math.max(3 / 8, 3 / 10, 3 / 5), 'l4.06': Math.ceil(17 / 4),
  'l4.07': 7 / 10, 'l4.08': 4 * (2 / 9), 'l4.09': 15 * 6, 'l4.10': 5002 - 1468, 'l4.c01': 1 / 5 + 2 / 5, 'l4.c02': 30 * 3,
  'l5.01': 1 / 2 + 1 / 3, 'l5.02': 0.4 + 0.35, 'l5.03': 3 / 4 - 1 / 8, 'l5.04': 6.2 * 10, 'l5.05': 2 / 3, 'l5.06': (1 / 2) * (3 / 5),
  'l5.07': 4 / (1 / 2), 'l5.08': Math.max(0.58, 0.6, 0.09), 'l5.09': 144 / 12, 'l5.10': 2.5 * 4, 'l5.c01': 0.5 + 0.2, 'l5.c02': 1 / 2 / 2,
  'l6.01': 0.3 * 50, 'l6.02': 2 / 3 / (1 / 6), 'l6.03': 3 - 8, 'l6.04': (24 / 3) * 5, 'l6.05': (15 / 5) * 2, 'l6.06': Math.min(-7, -2, 3),
  'l6.07': [6, 5, 4, 3, 2, 1].find((n) => 12 % n === 0 && 18 % n === 0)!, 'l6.08': 0.6 * 0.2, 'l6.09': 150 / 3, 'l6.10': 7.2 / 0.9,
  'l6.c01': 0.5 * 80, 'l6.c02': (4 / 2) * 10,
  'l7.01': -6 + 10, 'l7.02': -3 * -5, 'l7.03': 200 * 0.85, 'l7.04': 5 - -3, 'l7.05': 1 / 2 / (1 / 4), 'l7.06': -1 / 2 + 1 / 4,
  'l7.07': ((100 - 80) / 80) * 100, 'l7.08': -24 / 6, 'l7.09': 3.5 * 5, 'l7.10': -2 - -9,
};
const value = (text: string) => {
  const [top, bottom = '1'] = text.replace('%', '').split('/');
  return Number(top) / Number(bottom);
};

test('every answer is right, listed once, and no other choice is worth the same', () => {
  assert.equal(Object.keys(WORKED).length, ITEMS.length);
  for (const item of ITEMS) {
    const want = WORKED[item.id.replace('pl.ma.us.number.', '')];
    const right = item.choices.filter((c) => Math.abs(value(c) - want) < 1e-9);
    assert.deepEqual(right, [item.answer], item.id);
    assert.equal(new Set(item.choices).size, item.choices.length, item.id);
  }
});

test('clues never say the answer, and no question comes from a lesson', () => {
  const asked = new Set(LESSONS.flatMap((l) => [...l.questions, ...l.guided.review_questions].map((q) => q.think_prompt)));
  for (const item of ITEMS) {
    assert.ok(!asked.has(item.ask), item.id);
    assert.equal(item.hints?.length ?? 0, item.kind === 'closing' ? 3 : 0, item.id);
    for (const h of item.hints ?? []) assert.ok(!h.match(/\d+(?:[./]\d+)?/g)?.includes(item.answer), `${item.id}: ${h}`);
  }
});

const at = (id: string) => ITEMS.find((i) => i.id === `pl.ma.us.number.${id}`)!;
test('answers are understood however they are said', () => {
  const cases: [string, string, Outcome | null][] = [
    ['l2.02', '59', 'correct'], ['l2.02', 'fifty nine', 'correct'], ['l2.02', "it's 34 plus 25 so fifty-nine", 'correct'], ['l2.02', 'sixty', 'wrong'],
    ['l3.05', 'three eighths', 'correct'], ['l3.05', '3 out of 8', 'correct'], ['l3.05', 'eight thirds', 'wrong'],
    ['l4.02', 'four eighths', 'correct'], ['l4.02', 'two eighths', 'wrong'], ['l4.02', 'one half', null],
    ['l6.03', 'minus five', 'correct'], ['l6.03', 'negative 5', 'correct'], ['l6.03', "it's -5", 'correct'], ['l6.03', 'five', 'wrong'], ['l6.03', '8 - 5', null], ['l6.03', '3 - 8 = -5', 'correct'],
    ['l6.06', 'minus seven', 'correct'], ['l6.06', '3', 'wrong'],
    ['l7.06', 'negative a quarter', 'correct'], ['l7.06', 'one quarter', 'wrong'], ['l7.07', '25', 'correct'], ['l7.07', 'twenty five percent', 'correct'],
    ['l7.09', '17.5', 'correct'], ['l7.09', 'seventeen and a half', 'correct'],
    ['l2.02', "I don't know", 'dont_know'], ['l2.02', 'just tell me', 'dont_know'], ['l2.02', 'purple', null], ['l2.02', '', null],
  ];
  for (const [id, said, want] of cases) assert.equal(markAnswer(at(id), said), want, `${id}: ${said}`);
  for (const item of ITEMS) for (const c of item.choices) assert.equal(markAnswer(item, c), c === item.answer ? 'correct' : 'wrong');
});

/** A question whose answer is 28, as in "a rectangle 7 cm by 4 cm". */
const AREA: CheckItem = { id: 'x', kind: 'scored', level: 3, source_outcomes: [], ask: 'x', choices: ['11', '22', '28', '5'], answer: '28' };

test('a unit or a reason never spoils a right answer, and an unclear answer is never marked', () => {
  const both: Record<string, Outcome | null> = {
    '28': 'correct', '28 cm2': 'correct', '28 cm²': 'correct', '28 cm^2': 'correct', '28cm': 'correct', '28 square centimetres': 'correct', '28 سم²': 'correct', "it's 28": 'correct',
    '28 because 7x4': 'correct', '28 because 7 x 4 = 28': 'correct', '7 x 4 = 28': 'correct', '28 because my teacher told me': 'correct', '28 car 7 fois 4': 'correct', '28 عشان 7 في 4': 'correct',
    '5 or 28': null, '28 or 5': null, 'not 28': null, "it isn't 28": null, '7 x 4': null, 'more than 28': null, '5, 28': null, 'مش 28': null, purple: null,
    '11': 'wrong', '11 because 7 + 4': 'wrong', '22 cm': 'wrong',
    "I don't know because it is hard": 'dont_know',
  };
  for (const [said, want] of Object.entries(both)) assert.deepEqual([markAnswer(AREA, said), markSpoken(AREA, said)], [want, want], said);
  const eighth: CheckItem = { ...AREA, choices: ['1/8', '2', '3/8'], answer: '1/8' };
  for (const said of ['1/8 or 2', '2 or 1/8', '1/8 or 3/8', 'not 1/8']) assert.deepEqual([markAnswer(eighth, said), markSpoken(eighth, said)], [null, null], said);
  // Not one of the choices: a miss when typed, and maybe a mishearing when spoken.
  assert.deepEqual([markAnswer(AREA, '30'), markSpoken(AREA, '30')], ['wrong', null]);
});

test('the same holds for every question in the check', () => {
  for (const item of ITEMS) {
    const other = item.choices.find((c) => c !== item.answer)!;
    for (const mark of [markAnswer, markSpoken]) {
      assert.equal(mark(item, `${item.answer} because I counted`), 'correct', `${item.id}: ${item.answer}`);
      assert.equal(mark(item, `${other} because I counted`), 'wrong', `${item.id}: ${other}`);
      for (const said of [`${other} or ${item.answer}`, `${item.answer} or ${other}`, `not ${item.answer}`]) assert.equal(mark(item, said), null, `${item.id}: ${said}`);
    }
  }
});
