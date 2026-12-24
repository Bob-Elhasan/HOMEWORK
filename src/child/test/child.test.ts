import test from 'node:test';
import assert from 'node:assert/strict';
import { newCheck } from '../../path/check.ts';
import { subjectsFor } from '../../catalog/catalog.ts';
import { carrySubjects, moveTo, notInApp, parseChild, planFor, setUp, takesCheck, type Child } from '../child.ts';

const check = { ...newCheck(5), days: ['2027-01-05'], answers: [{ item: 'x', level: 4, role: 'scored' as const, outcome: 'wrong' as const, session: 1 }] };
const nour: Child = { name: 'Nour', sayAs: 'Noor', system: 'american', grade: 5, subjects: ['english', 'math', 'science'], lang: 'en', voice: true, met: true, check };

test('a child is read back as saved', () => {
  assert.deepEqual(parseChild(JSON.stringify(nour)), nour);
});

test('the microphone stays off unless the saved answer is a clear yes', () => {
  for (const voice of [undefined, null, 'true', 1, false]) assert.equal(parseChild(JSON.stringify({ ...nour, voice }))!.voice, false);
});

test('a damaged file goes back to setup, and a damaged check is asked again', () => {
  for (const text of [null, '', '{', '[]', '"x"', '{"name":" ","grade":5}', '{"name":"Nour","grade":9}']) assert.equal(parseChild(text), null);
  for (const bad of [{ ...check, grade: 4 }, { ...check, answers: [{ item: 'x' }] }, { ...check, days: ['soon'] }, 7]) {
    const child = parseChild(JSON.stringify({ ...nour, check: bad }));
    assert.equal(child?.name, 'Nour');
    assert.equal(child?.check, undefined);
  }
});

test('a save from before there were five systems still loads', () => {
  const old = parseChild('{"name":"Nour","grade":5,"voice":true,"met":true}');
  assert.deepEqual(old, { name: 'Nour', system: 'american', grade: 5, subjects: ['english', 'math', 'science'], lang: 'en', voice: true, met: true });
});

test('religion is never switched on by the app, and subjects a grade does not teach are dropped', () => {
  const read = (more: object) => parseChild(JSON.stringify({ name: 'Nour', system: 'national', grade: 4, ...more }))!.subjects;
  assert.ok(subjectsFor('national', 4).includes('religion-islamic'));
  assert.ok(!read({}).some((s) => s.startsWith('religion')));
  assert.deepEqual(read({ subjects: ['religion-christian', 'math', 'discover', 'magic'] }), ['math', 'religion-christian']);
  assert.deepEqual(read({ subjects: [] }), read({}));
});

test('changing the grade asks the check again, and changing the name says hello again', () => {
  const { sayAs: _, check: __, ...plain } = nour;
  assert.deepEqual(setUp(nour, { ...nour, name: ' Nour ', voice: false }), { ...nour, voice: false });
  assert.deepEqual(setUp(nour, { ...nour, grade: 6 }), { ...plain, sayAs: 'Noor', grade: 6 });
  assert.deepEqual(setUp(nour, { ...nour, name: 'Omar' }), { ...plain, name: 'Omar', met: false, check });
  assert.deepEqual(setUp(null, { ...plain, name: 'Omar  Ali', grade: 4, voice: false }), { ...plain, name: 'Omar Ali', grade: 4, voice: false, met: false });
});

test('the quick check is only for international math in grades 4 to 6', () => {
  assert.equal(takesCheck(nour), true);
  assert.equal(takesCheck({ ...nour, system: 'ib' }), true);
  for (const other of [{ system: 'french' }, { system: 'national' }, { grade: 3 }, { grade: 7 }, { subjects: ['english'] }] as Partial<Child>[]) {
    const child = { ...nour, ...other };
    assert.equal(takesCheck(child), false);
    assert.equal(planFor(child).check, undefined);
  }
  assert.equal(moveTo(nour, 'british', 5).check, check);
  assert.equal(moveTo(nour, 'national', 5).check, undefined);
});

test('a new grade brings its own subjects, and what a parent switched off stays off', () => {
  const omar = { system: 'national', grade: 3, subjects: ['arabic', 'math', 'discover', 'religion-islamic'] } as const;
  const next = carrySubjects({ ...omar, subjects: [...omar.subjects] }, 'national', 4);
  assert.deepEqual(next, subjectsFor('national', 4).filter((s) => s !== 'english' && s !== 'religion-christian'));
  assert.ok(carrySubjects({ ...omar, subjects: ['religion-islamic'] }, 'french', 4).length > 0);
});

test('setup can say which school subjects the app does not have', () => {
  assert.deepEqual(notInApp('american', 5), ['arabic', 'french', 'social-studies', 'ict', 'religion']);
  assert.deepEqual(notInApp('french', 5), ['arabic', 'english', 'social-studies', 'ict', 'religion']);
  assert.deepEqual(notInApp('national', 5), []);
  for (const system of ['american', 'british', 'ib', 'french'] as const) for (const s of notInApp(system, 4)) assert.ok(!(subjectsFor(system, 4) as string[]).includes(s));
});
