import test from 'node:test';
import assert from 'node:assert/strict';
import { newCheck } from '../../path/check.ts';
import { parseChild, setUp, type Child } from '../child.ts';

const check = { ...newCheck(5), days: ['2027-01-05'], answers: [{ item: 'x', level: 4, role: 'scored' as const, outcome: 'wrong' as const, session: 1 }] };
const nour: Child = { name: 'Nour', sayAs: 'Noor', grade: 5, voice: true, met: true, check };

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

test('changing the grade asks the check again, and changing the name says hello again', () => {
  assert.deepEqual(setUp(nour, { name: ' Nour ', grade: 5, voice: false }), { ...nour, voice: false });
  assert.deepEqual(setUp(nour, { name: 'Nour', grade: 6, voice: true }), { name: 'Nour', sayAs: 'Noor', grade: 6, voice: true, met: true });
  assert.deepEqual(setUp(nour, { name: 'Omar', grade: 5, voice: true }), { name: 'Omar', grade: 5, voice: true, met: false, check });
  assert.deepEqual(setUp(null, { name: 'Omar  Ali', grade: 4, voice: false }), { name: 'Omar Ali', grade: 4, voice: false, met: false });
});
