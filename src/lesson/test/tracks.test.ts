import test from 'node:test';
import assert from 'node:assert/strict';
import { classTopics, isListed, lessonsFor, lessonsInGrade, planDay, planSubject, warmUpFor, type Learner } from '../tracks.ts';
import { planToday } from '../plan.ts';
import { startLesson } from '../engine.ts';
import { EMPTY, record, setClassLesson, type Progress } from '../progress.ts';
import { systemsOf, type GuidedLesson, type Lang, type System } from '../types.ts';
import { subjectsFor } from '../../catalog/catalog.ts';
import { CHILDREN } from '../../lib/build.ts';
import { GRADES } from '../../child/child.ts';
import { HELD } from '../held.ts';
import { SYSTEMS } from '../types.ts';
import { FILES, LESSONS } from './all-lessons.ts';

const DAY = '2027-01-05';
// The first ten lessons, which never change. New files must not move these tests.
// Signed here, so what is being tested does not depend on the kind of build.
const TEN = LESSONS.filter((_, i) => FILES[i].startsWith('content/alsson-us-ccss-ngss/')).map((l) => ({ ...l, status: 'reviewed' }));
const [base] = TEN;

/** A made-up lesson with its own skill, on top of a real one that plays. */
function lesson(id: string, subject: string, grade: number, systems: System[], language: Lang = 'en', more: Partial<GuidedLesson> = {}): GuidedLesson {
  const skill = `skill.${id}`;
  const mark = <T extends { skill?: string }>(s: T): T => ({ ...s, ...(s.skill && { skill }) });
  return {
    ...base,
    review_needed: undefined,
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
const natReligion = lesson('is.nat', 'religion-islamic', 4, ['national'], 'ar');
const natReligion3 = lesson('is.nat3', 'religion-islamic', 3, ['national'], 'ar');
const ALL = [intlEnglish, natArabic3, natArabic, natArabic5, natEnglish, natMath, natReligion3, natReligion];
const nadia: Learner = { system: 'national', grade: 4, subjects: ['arabic', 'math', 'english', 'science', 'religion-islamic'] };

test('lessons are chosen by school system as well as subject', () => {
  assert.deepEqual(lessonsFor(ALL, 'national', 'english'), [natEnglish]);
  assert.deepEqual(lessonsFor(ALL, 'british', 'english'), [intlEnglish]);
  assert.deepEqual(lessonsFor(ALL, 'french', 'english'), []);
  for (const l of lessonsFor(LESSONS, 'american', 'math')) assert.ok(systemsOf(l).includes('american'));
});

const TEST = { test: true, religionDrafts: false };
const WITH_RELIGION = { test: true, religionDrafts: true };
const draft = (l: GuidedLesson, more: object = {}) => ({ ...l, status: 'draft', ...more });

test("in a children's build a lesson is listed only once a human has signed it", () => {
  assert.equal(isListed(natArabic, CHILDREN), true);
  for (const status of ['draft', 'in-review', 'published', '', undefined]) assert.equal(isListed({ ...natArabic, status }, CHILDREN), false, status);
  // Still waiting for someone, whatever its status says.
  assert.equal(isListed({ ...natArabic, review_needed: 'teacher' }, CHILDREN), false);
  // The religion switch does nothing in a children's build.
  assert.equal(isListed(draft(natReligion), { test: false, religionDrafts: true }), false);
});

test('no lesson is signed today, so in a children\'s build every subject says it has none', () => {
  const listed = LESSONS.filter((l) => isListed(l, CHILDREN));
  assert.deepEqual(listed.map((l) => l.id), []);
  for (const system of SYSTEMS) {
    for (const grade of GRADES) {
      const child: Learner = { system, grade, subjects: subjectsFor(system, grade) };
      const plans = planDay(listed, EMPTY, DAY, child);
      assert.ok(plans.length > 0 && plans.every((p) => p.status === 'none' && !p.plan.next), `${system} ${grade}`);
      assert.deepEqual(classTopics(listed, child), []);
    }
  }
});

test('the test build lists drafts, but religion drafts only when they are switched on too', () => {
  assert.equal(isListed(draft(natArabic), TEST), true);
  for (const more of [{}, { review_needed: 'religion_specialist' }]) {
    assert.equal(isListed(draft(natReligion, more), TEST), false);
    assert.equal(isListed(draft(natReligion, more), WITH_RELIGION), true);
  }
  // Every religion file there is, and nothing else, waits behind the second switch.
  const waiting = LESSONS.filter((l) => !(l.id in HELD) && !isListed(l, TEST));
  assert.deepEqual([...new Set(waiting.map((l) => l.subject))].sort(), ['religion-christian', 'religion-islamic']);
  assert.equal(waiting.length, LESSONS.filter((l) => l.subject.startsWith('religion') && !(l.id in HELD)).length);
});

test('a held lesson is listed in no build at all', () => {
  const held = { [natArabic.id]: 'a reviewer vetoed it' };
  for (const build of [CHILDREN, TEST, WITH_RELIGION]) for (const l of [natArabic, draft(natArabic)]) assert.equal(isListed(l, build, held), false);
  assert.equal(isListed(natMath, CHILDREN, held), true);
});

test('the held list names real lessons and gives a reason', () => {
  for (const [id, why] of Object.entries(HELD)) {
    assert.ok(LESSONS.some((l) => l.id === id), id);
    assert.ok(why.trim().length > 5, id);
    for (const build of [CHILDREN, TEST, WITH_RELIGION]) assert.equal(isListed(LESSONS.find((l) => l.id === id)!, build), false);
  }
});

test("religion is never adapted: the child's own grade only, and nothing to repeat", () => {
  const religion = (all: GuidedLesson[], p: Progress, day = DAY) => planSubject(all, p, day, nadia, 'religion-islamic');
  assert.equal(religion(ALL, EMPTY).plan.next, natReligion);
  const done = finish(EMPTY, natReligion);
  assert.deepEqual([religion(ALL, done).status, religion(ALL, done).plan.next], ['done', undefined]);
  // With nothing for this grade it says so, though a younger grade has one.
  assert.deepEqual([religion([natReligion3], EMPTY).status, religion([natReligion3], EMPTY).plan.next], ['none', undefined]);
  // Days later its spare questions stay out of the warm-up, on their own and beside other subjects.
  const later = '2027-01-08';
  assert.deepEqual(religion(ALL, done, later).plan.review, []);
  const mixed = warmUpFor(planDay(ALL, finish(done, natMath), later, nadia), nadia.grade);
  assert.deepEqual(mixed.map((s) => s.lesson.id), [natMath.id]);
  // It can still be looked at by grade.
  assert.deepEqual(lessonsInGrade(ALL, 'national', 'religion-islamic', 3), [natReligion3]);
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

test('class topics take one from each subject first, and none where there are none', () => {
  assert.deepEqual(classTopics(ALL, nadia, 2), [natArabic, natMath]);
  assert.deepEqual(classTopics(ALL, nadia), [natArabic, natMath, natEnglish, natReligion]);
  assert.deepEqual(classTopics(ALL, { ...nadia, system: 'french' }), []);
});
