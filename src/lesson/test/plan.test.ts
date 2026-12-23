import test from 'node:test';
import assert from 'node:assert/strict';
import { startReview, type StepLog } from '../engine.ts';
import { buildReview, planToday } from '../plan.ts';
import { EMPTY, parentSummary, parseProgress, record, recordReview, type Progress } from '../progress.ts';
import { startLesson } from '../engine.ts';
import { LESSONS } from './all-lessons.ts';

const [A, B, C, D] = LESSONS;
const row = (id: string, hints = 0): StepLog => ({ id, hints, wrongTries: 0, askedForAnswer: 0, solved: true });
const finish = (p: Progress, l = A, on = '2027-01-05', hints = 0) => {
  const s = startLesson(l);
  return record(p, l.id, { ...s, phase: 'done', log: s.log.map((r) => ({ ...r, solved: true, hints })) }, on);
};
const begin = (p: Progress, l = A, on = '2027-01-05') => record(p, l.id, { ...startLesson(l), phase: 'question' }, on);
const reviewed = (p: Progress, on: string, id = 'review-1', hints = 0, l = A) => recordReview(p, l.id, row(id, hints), on);
const due = (p: Progress, day: string) => planToday(LESSONS, p, day).review.map((l) => l.id);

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
  assert.deepEqual([due(p, '2027-01-13'), due(p, '2027-01-14')], [[], [A.id]]);
  p = reviewed(p, '2027-01-14', 'review-2');
  assert.deepEqual([due(p, '2027-02-03'), due(p, '2027-02-04')], [[], [A.id]]);
});

test('needing help brings it back sooner, and a repeated question proves nothing', () => {
  const p = finish(EMPTY);
  assert.deepEqual(due(reviewed(p, '2027-01-07', 'review-1', 1), '2027-01-09'), [A.id]);
  const repeated = reviewed(reviewed(p, '2027-01-07'), '2027-01-14', 'review-1');
  assert.deepEqual(due(repeated, '2027-01-21'), [A.id]);
  assert.deepEqual(parentSummary(LESSONS, repeated).lessons[0].reviews, { total: 1, alone: 1 });
});

test('a phone clock set back never breaks the plan', () => {
  assert.deepEqual(due(finish(EMPTY), '2020-01-01'), []);
});

test('at most three questions, longest overdue first', () => {
  let p = finish(EMPTY, D, '2027-01-01');
  for (const l of [A, B, C]) p = finish(p, l, '2027-01-04');
  assert.deepEqual(due(p, '2027-01-10'), [D.id, A.id, B.id]);
});

test('a review asks a new question each time and saves only its counts', () => {
  let p = finish(finish(EMPTY), B);
  const first = buildReview([A, B], p);
  assert.deepEqual(first.from, [A.id, B.id]);
  assert.match(startReview(first.lesson).say, new RegExp(A.guided.topic));
  p = recordReview(p, A.id, row('review-1'), '2027-01-07');
  assert.notEqual(buildReview([A], p).lesson.guided.steps[0].id, first.lesson.guided.steps[0].id);
  p = parseProgress(JSON.stringify(p));
  assert.deepEqual(p.lessons[A.id].reviews, [{ on: '2027-01-07', log: [row('review-1')] }]);
  assert.equal(recordReview(p, A.id, { ...row('review-2'), solved: false }, '2027-01-07'), p);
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
