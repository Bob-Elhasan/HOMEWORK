import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWarmUp, classTopics, isListed, lessonsFor, planDay, planSubject, warmUpFor, type Learner } from '../tracks.ts';
import { planToday } from '../plan.ts';
import { startLesson } from '../engine.ts';
import { EMPTY, record, setClassLesson, type Progress } from '../progress.ts';
import { systemsOf, type GuidedLesson, type Lang, type System } from '../types.ts';
import { FILES, LESSONS } from './all-lessons.ts';

const DAY = '2027-01-05';
// The first ten lessons, which never change. New files must not move these tests.
const TEN = LESSONS.filter((_, i) => FILES[i].startsWith('content/alsson-us-ccss-ngss/'));
const [base] = TEN;

/** A made-up lesson with its own skill, on top of a real one that plays. */
function lesson(id: string, subject: string, grade: number, systems: System[], language: Lang = 'en', more: Partial<GuidedLesson> = {}): GuidedLesson {
  const skill = `skill.${id}`;
  const mark = <T extends { skill?: string }>(s: T): T => ({ ...s, ...(s.skill && { skill }) });
  return {
    ...base,
    id,
    subject: subject as GuidedLesson['subject'],
    grade,
    systems,
    language,
    skills: [skill],
    needs: [],
    guided: { ...base.guided, topic: id, steps: base.guided.steps.map(mark), reviews: base.guided.reviews.map(mark) },
    ...more,
  };
}
const finish = (p: Progress, l: GuidedLesson, on = DAY): Progress => {
  const s = startLesson(l);
  return record(p, l.id, { ...s, phase: 'done', log: s.log.map((r) => ({ ...r, solved: true })) }, on);
};
const begin = (p: Progress, l: GuidedLesson) => record(p, l.id, { ...startLesson(l), phase: 'question', index: 0 }, DAY);
const next = (all: GuidedLesson[], p: Progress, child: Learner, subject: string) => planSubject(all, p, DAY, child, subject);

const intlEnglish = lesson('en.intl', 'english', 4, ['american', 'british', 'ib']);
const natEnglish = lesson('en.nat', 'english', 4, ['national']);
const natArabic = lesson('ar.nat', 'arabic', 4, ['national'], 'ar');
const natArabic3 = lesson('ar.nat3', 'arabic', 3, ['national'], 'ar');
const natArabic5 = lesson('ar.nat5', 'arabic', 5, ['national'], 'ar');
const natMath = lesson('ma.nat', 'math', 4, ['national'], 'ar');
const natReligion = lesson('is.nat', 'religion-islamic', 4, ['national'], 'ar', { review_needed: 'religion_specialist' });
const ALL = [intlEnglish, natArabic3, natArabic, natArabic5, natEnglish, natMath, natReligion];
const nadia: Learner = { system: 'national', grade: 4, subjects: ['arabic', 'math', 'english', 'science', 'religion-islamic'] };

test('lessons are chosen by school system as well as subject', () => {
  assert.deepEqual(lessonsFor(ALL, 'national', 'english'), [natEnglish]);
  assert.deepEqual(lessonsFor(ALL, 'british', 'english'), [intlEnglish]);
  assert.deepEqual(lessonsFor(ALL, 'french', 'english'), []);
  for (const l of lessonsFor(LESSONS, 'american', 'math')) assert.ok(systemsOf(l).includes('american'));
});

test('lessons waiting for a specialist can be left out of a real build', () => {
  assert.equal(isListed(natReligion, false), false);
  assert.equal(isListed(natArabic, false), true);
  assert.equal(isListed(natReligion, true), true);
});

test("the child's own grade comes first, then easier work, and never anything above", () => {
  assert.equal(next(ALL, EMPTY, nadia, 'arabic').plan.next, natArabic);
  let p = finish(EMPTY, natArabic);
  assert.equal(next(ALL, p, nadia, 'arabic').plan.next, natArabic3);
  p = finish(p, natArabic3);
  assert.deepEqual([next(ALL, p, nadia, 'arabic').status, next(ALL, p, nadia, 'arabic').plan.next], ['done', undefined]);
  // Even one left open, or picked as the class topic.
  assert.notEqual(next(ALL, setClassLesson(begin(EMPTY, natArabic5), natArabic5.id), nadia, 'arabic').plan.next, natArabic5);
});

test('a subject with nothing for this grade says so', () => {
  assert.equal(next(ALL, EMPTY, nadia, 'science').status, 'none');
  const older = next(ALL, EMPTY, { ...nadia, grade: 6 }, 'arabic');
  assert.deepEqual([older.status, older.plan.next], ['none', undefined]);
});

test('a lesson left part way is the one to carry on', () => {
  const two = lesson('ar.nat-two', 'arabic', 4, ['national'], 'ar');
  const { plan } = next([...ALL, two], begin(EMPTY, two), nadia, 'arabic');
  assert.deepEqual([plan.next, plan.reason], [two, 'carry_on']);
});

test('international math still follows the path and the check', () => {
  const child = (grade: number, startLevel?: number): Learner => ({ system: 'american', grade, subjects: ['math'], check: { startLevel } });
  const upTo = (grade: number) => TEN.filter((l) => l.grade <= grade);
  for (const startLevel of [undefined, 4, 5]) {
    const now = next(TEN, EMPTY, child(5, startLevel), 'math').plan;
    assert.deepEqual(now, planToday(upTo(5), EMPTY, DAY, { grade: 5, startLevel }));
  }
  assert.equal(next(TEN, EMPTY, child(5, 5), 'math').plan.next?.grade, 5);
  // A strong check never brings a lesson from the year above.
  assert.equal(next(TEN, EMPTY, child(5, 6), 'math').plan.next?.grade, 5);
  // New lessons for younger grades don't move where an unchecked child starts.
  const g3 = lesson('ma.g3', 'math', 3, ['american']);
  assert.equal(next([g3, ...TEN], EMPTY, child(5), 'math').plan.next, TEN[0]);
  assert.equal(next([g3, ...TEN], EMPTY, child(4, 3), 'math').plan.next, g3);
});

test('a warm-up has one language, takes turns between subjects, and gets to the rest', () => {
  const late = '2027-01-08';
  let p = [natArabic, natMath, natEnglish].reduce((q, l) => finish(q, l), EMPTY);
  const due = (q: Progress) => warmUpFor(planDay(ALL, q, late, nadia), nadia.grade).map((s) => s.lesson.id);
  assert.deepEqual(due(p), ['ar.nat', 'ma.nat']);
  // Once the Arabic ones are answered, the English one is next.
  for (const l of [natArabic, natMath]) {
    p = { ...p, lessons: { ...p.lessons, [l.id]: { ...p.lessons[l.id], reviews: [{ on: late, log: [{ id: l.guided.reviews[0].id, hints: 0, wrongTries: 0, askedForAnswer: 0, solved: true }] }] } } };
  }
  assert.deepEqual(due(p), ['en.nat']);
  assert.deepEqual(warmUpFor(planDay(ALL, EMPTY, DAY, nadia), 4), []);
});

test('a warm-up with a religion question keeps the draft tag', () => {
  const spare = (l: GuidedLesson) => ({ lesson: l, step: l.guided.reviews[0] });
  assert.equal(buildWarmUp([spare(natArabic), spare(natReligion)]).lesson.review_needed, 'religion_specialist');
  assert.equal(buildWarmUp([spare(natArabic)]).lesson.review_needed, undefined);
  assert.equal(buildWarmUp([spare(natArabic)]).lesson.language, 'ar');
});

test('class topics take one from each subject first, and none where there are none', () => {
  assert.deepEqual(classTopics(ALL, nadia, 2), [natArabic, natMath]);
  assert.deepEqual(classTopics(ALL, nadia), [natArabic, natMath, natEnglish, natReligion]);
  assert.deepEqual(classTopics(ALL, { ...nadia, system: 'french' }), []);
});
