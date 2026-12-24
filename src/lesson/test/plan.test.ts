import test from 'node:test';
import assert from 'node:assert/strict';
import { startReview, type StepLog } from '../engine.ts';
import { buildReview, planToday as planFor, skillsOf } from '../plan.ts';
import { EMPTY, parentSummary, parseProgress, record, recordReview, setClassLesson, type Progress } from '../progress.ts';
import { startLesson } from '../engine.ts';
import { FILES, LESSONS as EVERY } from './all-lessons.ts';

// The first ten lessons: one path in math. How lessons split by school and subject is in tracks.test.ts.
const LESSONS = EVERY.filter((_, i) => FILES[i].startsWith('content/alsson-us-ccss-ngss/'));

const [A, B, C, D] = LESSONS;
const planToday = (lessons: typeof LESSONS, p: Progress, day: string, startLevel?: number) => planFor(lessons, p, day, { grade: 5, startLevel });
const row = (id: string, hints = 0): StepLog => ({ id, hints, wrongTries: 0, askedForAnswer: 0, solved: true });
const finish = (p: Progress, l = A, on = '2027-01-05', hints = 0) => {
  const s = startLesson(l);
  return record(p, l.id, { ...s, phase: 'done', log: s.log.map((r) => ({ ...r, solved: true, hints })) }, on);
};
const begin = (p: Progress, l = A, on = '2027-01-05') => record(p, l.id, { ...startLesson(l), phase: 'question' }, on);
const reviewed = (p: Progress, on: string, id = 'review-1', hints = 0, l = A) => recordReview(p, l.id, row(id, hints), on);
const spare = (lesson: typeof A, i = 0) => ({ lesson, step: lesson.guided.reviews[i] });
const due = (p: Progress, day: string) => planToday(LESSONS, p, day).review.map((r) => r.lesson.id);

test('next is the first unfinished lesson, or the one already under way', () => {
  assert.equal(planToday(LESSONS, EMPTY, '2027-01-05').next, A);
  assert.equal(planToday(LESSONS, finish(EMPTY), '2027-01-05').next, B);
  assert.equal(planToday(LESSONS, begin(finish(EMPTY), D), '2027-01-05').next, D);
  assert.equal(planToday(LESSONS, begin(begin(EMPTY, B, '2027-01-03'), C, '2027-01-04'), '2027-01-05').next, C);
  const all = LESSONS.reduce((p, l) => finish(p, l), EMPTY);
  assert.equal(planToday(LESSONS, all, '2027-01-05').next, undefined);
  assert.equal(planToday(LESSONS, all, '2027-01-05').finishedToday, true);
  assert.equal(planToday(LESSONS, all, '2027-01-06').finishedToday, false);
});

test('a finished lesson comes back after 2 days, then after longer gaps', () => {
  let p = finish(EMPTY);
  assert.deepEqual([due(p, '2027-01-05'), due(p, '2027-01-06'), due(p, '2027-01-07')], [[], [], [A.id]]);
  p = reviewed(p, '2027-01-07');
  assert.deepEqual([due(p, '2027-01-11'), due(p, '2027-01-12')], [[], [A.id]]);
});

test('needing help brings it back sooner', () => {
  assert.deepEqual(due(reviewed(finish(EMPTY), '2027-01-07', 'review-1', 1), '2027-01-09'), [A.id]);
});

test('once the spare questions run out, one comes back after a rest and proves nothing', () => {
  let p = reviewed(reviewed(finish(EMPTY), '2027-01-07'), '2027-01-14', 'review-2');
  assert.deepEqual([due(p, '2027-02-03'), due(p, '2027-02-04')], [[], [A.id]]);
  const before = skillsOf(LESSONS, p);
  p = reviewed(p, '2027-02-04');
  assert.deepEqual(skillsOf(LESSONS, p), before);
  assert.deepEqual(due(p, '2027-02-05'), []);
  assert.deepEqual(parentSummary(LESSONS, p).lessons[0].reviews, { total: 2, alone: 2 });
});

test('a phone clock set back never breaks the plan', () => {
  assert.deepEqual(due(finish(EMPTY), '2020-01-01'), []);
});

test('at most two questions in Grade 5, longest overdue first', () => {
  let p = finish(EMPTY, D, '2027-01-01');
  for (const l of [A, B, C]) p = finish(p, l, '2027-01-04');
  assert.deepEqual(due(p, '2027-01-10'), [D.id, A.id]);
});

test('a review asks a new question each time and saves only its counts', () => {
  let p = finish(finish(EMPTY), B);
  const first = buildReview([spare(A), spare(B)]);
  assert.deepEqual(first.from, [A.id, B.id]);
  assert.match(startReview(first.lesson).say, new RegExp(A.guided.topic));
  p = recordReview(p, A.id, row('review-1'), '2027-01-07');
  assert.equal(planToday(LESSONS, p, '2027-01-14').review.find((r) => r.lesson === A)?.step.id, 'review-2');
  p = parseProgress(JSON.stringify(p));
  assert.deepEqual(p.lessons[A.id].reviews, [{ on: '2027-01-07', log: [row('review-1')] }]);
  assert.equal(recordReview(p, A.id, { ...row('review-2'), solved: false }, '2027-01-07'), p);
});

test("a spare question keeps its own example, and gets its lesson's shared one only without", () => {
  const own = [{ say: 'Another case.' }, { say: 'And its end.' }];
  const { lesson } = buildReview([{ lesson: A, step: { ...A.guided.reviews[0], worked_example: own } }, spare(B)]);
  assert.deepEqual(lesson.guided.steps.map((s) => s.worked_example), [own, B.guided.worked_example]);
});

test('a question given up after every hint counts as a miss, and stopping sooner counts as nothing', () => {
  const p = finish(EMPTY, A, '2027-01-05', 1);
  assert.equal(recordReview(p, A.id, { ...row('review-1', 2), solved: false }, '2027-01-07'), p);
  const gaveUp = parseProgress(JSON.stringify(recordReview(p, A.id, { ...row('review-1', 3), solved: false }, '2027-01-07')));
  assert.equal(gaveUp.lessons[A.id].reviews.length, 1);
  assert.deepEqual(due(gaveUp, '2027-01-08'), []);
  assert.deepEqual(parentSummary(LESSONS, gaveUp).lessons[0].reviews, { total: 1, alone: 0 });
});

test('the latest review decides what is worth practising', () => {
  const p = finish(EMPTY, A, '2027-01-05', 1);
  assert.ok(parentSummary(LESSONS, p).practise.length > 0);
  assert.deepEqual(parentSummary(LESSONS, reviewed(p, '2027-01-07')).practise, []);
  assert.deepEqual(parentSummary(LESSONS, reviewed(p, '2027-01-07', 'review-1', 2)).practise, [A.guided.reviews[0].practise]);
});

test('starting a lesson again keeps its reviews', () => {
  const p = finish(begin(reviewed(finish(EMPTY), '2027-01-07')));
  assert.equal(p.lessons[A.id].reviews.length, 1);
});

test('doing a lesson again is practice, not proof', () => {
  const shaky = finish(EMPTY, A, '2027-01-05', 1);
  assert.deepEqual(skillsOf(LESSONS, finish(shaky, A, '2027-01-06')), skillsOf(LESSONS, shaky));
});

// The three children in the design, on the real lessons. D is adding fractions
// with different bottoms, and relies on A and B.
const onClassTopic = (p: Progress) => planToday(LESSONS, setClassLesson(p, D.id), '2027-01-06');

test('a child who has the earlier skills goes straight to the class topic', () => {
  const plan = onClassTopic(finish(finish(EMPTY), B));
  assert.deepEqual([plan.next, plan.reason, plan.review], [D, 'class_topic', []]);
});

test('a child missing an earlier skill repairs it first and still gets the class topic', () => {
  const plan = onClassTopic(finish(finish(EMPTY, A, '2027-01-05', 2), B));
  assert.deepEqual([plan.next, plan.reason, plan.review], [D, 'class_topic', [spare(A)]]);
});

test('a child new to the app gets one question on each skill the class topic relies on', () => {
  const plan = onClassTopic(EMPTY);
  assert.deepEqual([plan.next, new Set(plan.review.map((r) => r.lesson))], [D, new Set([A, B])]);
});

test('a class topic is never swapped for an earlier lesson just because a skill is new', () => {
  for (const lesson of LESSONS) {
    const plan = planToday(LESSONS, setClassLesson(EMPTY, lesson.id), '2027-01-06');
    assert.deepEqual([plan.next, plan.reason], [lesson, 'class_topic']);
  }
});

test('the quick check sets where the path starts, and easier lessons wait until the end', () => {
  const next = (p: Progress, start?: number) => planToday(LESSONS, p, '2027-01-06', start).next;
  assert.deepEqual([next(EMPTY, 3), next(EMPTY, 4), next(EMPTY, 5)?.grade, next(EMPTY, 6)?.grade], [A, A, 5, 6]);
  const above = LESSONS.filter((l) => l.grade >= 5).reduce((p, l) => finish(p, l), EMPTY);
  assert.equal(next(above, 5), A);
  assert.equal(next(EMPTY, 7), A, 'no lesson that hard yet');
  assert.equal(planToday(LESSONS, setClassLesson(EMPTY, A.id), '2027-01-06', 6).next, A, 'the class topic still wins');
});

test('a parent sees warm-ups on lessons not started yet', () => {
  assert.deepEqual(parentSummary(LESSONS, reviewed(EMPTY, '2027-01-07')).warmUps, { total: 1, alone: 1 });
  assert.deepEqual(parentSummary(LESSONS, reviewed(finish(EMPTY), '2027-01-07')).warmUps, { total: 0, alone: 0 });
});

test('a skill that will not stick is left to rest, and a parent is told', () => {
  let p = finish(EMPTY, A, '2027-01-05', 3);
  p = reviewed(reviewed(p, '2027-01-07', 'review-1', 3), '2027-01-09', 'review-2', 3);
  const plan = planToday(LESSONS, p, '2027-01-10');
  assert.equal(plan.askForHelp.length, 1);
  assert.ok(!plan.review.some((r) => r.lesson === A));
});

test('the class topic is saved, survives a reload, and can be cleared', () => {
  const p = setClassLesson(finish(EMPTY), D.id);
  assert.deepEqual(parseProgress(JSON.stringify(p)), p);
  assert.equal(setClassLesson(p, undefined).classLesson, undefined);
  assert.equal(planToday(LESSONS, setClassLesson(EMPTY, 'gone'), '2027-01-05').next, A);
});

// Plays the real lessons for four months: something to do, no endless review, every lesson reached.
test('no way of answering gets a child trapped', () => {
  for (const hints of [0, 1, 3]) {
    let p = EMPTY;
    let asked = 0;
    for (let d = 0; d < 120; d++) {
      const day = new Date(Date.parse('2027-01-05') + d * 86_400_000).toISOString().slice(0, 10);
      for (let i = 0; i < 2; i++) {
        for (const { lesson, step } of planToday(LESSONS, p, day).review) {
          p = reviewed(p, day, step.id, hints, lesson);
          asked++;
        }
      }
      const { next } = planToday(LESSONS, p, day);
      if (next) p = finish(p, next, day, hints);
    }
    assert.ok(LESSONS.every((l) => p.lessons[l.id]?.finished.length === 1), `${hints} hints: every lesson once`);
    assert.ok(asked < 100, `${hints} hints: ${asked} review questions in 120 days`);
  }
});
