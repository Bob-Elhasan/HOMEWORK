import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { checkLesson } from '../check-lesson.ts';
import { fingerprint } from '../fingerprint.ts';
import { CODES, FILES, LESSONS } from './all-lessons.ts';

const [first] = LESSONS;
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
/** The same content with the keys of every object the other way round. */
const backwards = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(backwards) : typeof v === 'object' && v !== null ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, backwards(x)])) : v;

test('formatting, the status and the signature do not change a fingerprint', () => {
  const is = fingerprint(first);
  assert.match(is, /^[0-9a-f]{16}$/);
  assert.equal(fingerprint(backwards(first) as object), is);
  assert.equal(fingerprint({ ...first, status: 'published', teacher_review: { reviewer: 'x', date: '2027-01-05', fingerprint: is } }), is);
  assert.equal(fingerprint({ ...first, scope_note: undefined }), is, 'a missing part and an undefined one are the same');
});

test('the method itself never changes, or every signature would be cancelled', () => {
  assert.equal(fingerprint({ b: [1, 'الماء', null, true], a: { d: 0.5, c: 'é' } }), 'e565756c46f5d57b');
});

test('any change of content changes the fingerprint, anywhere in the file', () => {
  // Every piece of writing, number and yes/no in one lesson, changed one at a time.
  const seen = new Set([fingerprint(first)]);
  let changes = 0;
  const walk = (node: any) => {
    for (const k of Object.keys(node)) {
      const old = node[k];
      if (typeof old === 'object' && old !== null) walk(old);
      else {
        node[k] = typeof old === 'string' ? `${old}.` : typeof old === 'number' ? old + 1 : !old;
        seen.add(fingerprint(all));
        changes += 1;
        node[k] = old;
      }
    }
  };
  const { status: _, teacher_review: __, ...all } = copy(first);
  walk(all);
  assert.ok(changes > 100);
  assert.equal(seen.size, changes + 1);
  // The order of a list counts, and so does a part added or taken out.
  assert.notEqual(fingerprint({ ...all, needs: ['a', 'b'] }), fingerprint({ ...all, needs: ['b', 'a'] }));
  assert.notEqual(fingerprint({ ...all, scope_note: 'x' }), fingerprint(all));
  assert.equal(new Set(LESSONS.map((l) => fingerprint(l))).size, LESSONS.length);
});

test('the lesson check passes a signed lesson and fails one changed since', () => {
  const l = LESSONS.find((x) => x.subject === 'arabic')!;
  const teacher_review = { reviewer: 'A teacher', date: '2027-01-05', fingerprint: fingerprint(l) };
  const signed = { ...l, status: 'published', teacher_review };
  const check = (x: object) => checkLesson(copy(x), { codes: CODES });
  assert.deepEqual(check(signed), []);
  assert.deepEqual(check({ ...signed, explain: `${l.explain} نعم.` }), ['changed after it was signed: it needs reading again']);
  assert.match(check({ ...l, status: 'published' }).join(), /nobody has signed it/);
  assert.match(check({ ...signed, teacher_review: { ...teacher_review, fingerprint: undefined } }).join(), /nobody has signed it/);
  assert.match(check({ ...signed, teacher_review: { ...teacher_review, date: 'last week' } }).join(), /teacher_review/);
  const religion = LESSONS.find((x) => x.subject === 'religion-christian')!;
  const by = (role?: string) => check({ ...religion, status: 'published', teacher_review: { ...teacher_review, role, fingerprint: fingerprint(religion) } });
  assert.match(by('teacher').join(), /religion teacher/);
  assert.match(by().join(), /religion teacher/);
  assert.deepEqual(by('religion_specialist'), []);
});

test('a scope note is short', () => {
  assert.deepEqual(checkLesson({ ...copy(first), scope_note: 'Covers dates and order only.' }, { codes: CODES }), []);
  for (const scope_note of ['x'.repeat(121), '', 4]) assert.match(checkLesson({ ...copy(first), scope_note }, { codes: CODES }).join(), /scope_note/);
});

test('--fingerprint prints one line for each file and checks nothing', () => {
  const files = FILES.slice(0, 2);
  const r = spawnSync(process.execPath, ['scripts/check-lesson.mts', '--fingerprint', ...files], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, files.map((f) => `${fingerprint(JSON.parse(readFileSync(f, 'utf8')))}  ${f}\n`).join(''));
});
