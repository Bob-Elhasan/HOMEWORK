import test from 'node:test';
import assert from 'node:assert/strict';
import { SYSTEMS } from '../../lesson/types.ts';
import { LESSONS } from '../../lesson/test/all-lessons.ts';
import { defaultSubjects, gradeLabel, groupTopics, isReligion, subjectsFor, themesFor, topicMap, topicsFor } from '../catalog.ts';

test('every system has its own name for every grade, and something to teach', () => {
  assert.deepEqual([gradeLabel('british', 4), gradeLabel('french', 5), gradeLabel('french', 6), gradeLabel('national', 7), gradeLabel('ib', 3)], ['Year 5', 'CM2', '6e', 'Preparatory 1', 'Grade 3']);
  for (const system of SYSTEMS) for (let g = 2; g <= 8; g += 1) assert.ok(defaultSubjects(system, g).length > 0, `${system} ${g}`);
});

test("the school's main language and math come first, and religion is never a default", () => {
  assert.deepEqual(subjectsFor('american', 5), ['english', 'math', 'science']);
  assert.deepEqual(subjectsFor('french', 4), ['french', 'math', 'science']);
  assert.deepEqual(subjectsFor('national', 4).slice(0, 2), ['arabic', 'math']);
  assert.ok(subjectsFor('national', 4).some(isReligion));
  assert.ok(!defaultSubjects('national', 4).some(isReligion));
  assert.ok(subjectsFor('national', 3).includes('discover') && !subjectsFor('national', 4).includes('discover'));
});

test('topics keep the order of the year, under their term and strand', () => {
  const rows = topicMap([], 'national', 'math', 4);
  const groups = groupTopics(rows);
  assert.equal(groups.flatMap((g) => g.rows).length, topicsFor('national', 'math', 4).length);
  assert.deepEqual(groups.map((g) => g.term), [...groups.map((g) => g.term)].sort());
  assert.ok(groups.every((g) => g.strand && g.rows.length > 0));
  assert.equal(themesFor('ib', 4).length, 6);
  assert.equal(themesFor('ib', 7).length, 0);
});

test('a topic has a lesson only when one names it for this system and grade', () => {
  const [base] = LESSONS;
  const [first, second] = topicsFor('national', 'arabic', 4);
  const lesson = { ...base, subject: 'arabic' as const, grade: 4, systems: ['national' as const], covers: [{ system: 'national' as const, code: first.code }] };
  const ready = (l: typeof lesson, grade = 4) => topicMap([l], 'national', 'arabic', grade).filter((r) => r.lessons.length > 0).map((r) => r.topic.code);
  assert.deepEqual(ready(lesson), [first.code]);
  assert.notEqual(first.code, second.code);
  assert.deepEqual(ready({ ...lesson, grade: 5 }), []);
  assert.deepEqual(topicMap([lesson], 'american', 'english', 4).filter((r) => r.lessons.length > 0), []);
});
