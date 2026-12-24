import test from 'node:test';
import assert from 'node:assert/strict';
import { startLesson } from '../../lesson/engine.ts';
import { LESSONS } from '../../lesson/test/all-lessons.ts';
import { capital, ideasForChild, ideasForParent } from '../ideas.ts';

const lesson = LESSONS.find((l) => l.id === 'ma.g5.fractions.add-unlike')!;
const fresh = startLesson(lesson).log;
const { steps } = lesson.guided;

test('each idea is alone, with help or not yet', () => {
  const log = fresh.map((r, i) => (i === 0 ? { ...r, solved: true } : i === 1 ? { ...r, solved: true, hints: 2 } : r));
  const child = ideasForChild(lesson, log);
  assert.deepEqual(child.alone, [capital(steps[0].figured_out)]);
  assert.deepEqual(child.withHelp, [capital(steps[1].figured_out)]);
  assert.equal(child.notYet.length, new Set(steps.slice(2).map((s) => s.practise)).size);
  // A step that is still open is never named by what it teaches, which could be its answer.
  for (const s of steps.slice(2)) assert.ok(!child.notYet.includes(capital(s.figured_out)));
  // A wrong try or asking for the answer first is help, not "alone", and is never spelled out.
  assert.deepEqual(ideasForChild(lesson, fresh.map((r) => ({ ...r, solved: true, wrongTries: 1 }))).alone, []);
});

test('a parent sees each idea once, by its weakest step', () => {
  const same = { ...lesson, guided: { ...lesson.guided, steps: steps.map((s) => ({ ...s, practise: 'adding fractions' })) } };
  const solved = fresh.map((r) => ({ ...r, solved: true }));
  assert.deepEqual(ideasForParent(same, solved), { alone: ['Adding fractions'], withHelp: [], notYet: [] });
  assert.deepEqual(ideasForParent(same, solved.map((r, i) => (i === 1 ? { ...r, hints: 1 } : r))), { alone: [], withHelp: ['Adding fractions'], notYet: [] });
  assert.deepEqual(ideasForParent(same, solved.map((r, i) => (i === 2 ? { ...r, solved: false } : r))).notYet, ['Adding fractions']);
});
