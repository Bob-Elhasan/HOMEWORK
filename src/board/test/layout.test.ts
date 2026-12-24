import test from 'node:test';
import assert from 'node:assert/strict';
import { scene } from '../layout.ts';

const thirds = [{ label: '2/3', parts: 3, fills: [2] }, { label: '1/4', parts: 4, fills: [0, 1] }];
const twelfths = [{ label: '2/3', parts: 12, fills: [8] }, { label: '1/4', parts: 12, fills: [0, 3] }];
const total = [{ label: 'Total', parts: 12, fills: [8, 3] }];

test('cutting a bar smaller moves no colour, only adds the new cuts', () => {
  const s = scene(thirds, twelfths);
  assert.ok(s.chunks.every((c) => c.enter.type === 'still'));
  // 11 cuts, 2 of them already there.
  assert.equal(s.cuts.filter((c) => c.row === 0 && c.fresh).length, 9);
});

test('adding slides every piece into the total, in order and keeping its size', () => {
  const s = scene(twelfths, total);
  assert.equal(s.chunks.length, 11);
  assert.ok(s.chunks.every((c) => c.enter.type === 'move' && Math.abs(c.enter.width - c.width) < 1e-9));
  const last = s.chunks[10];
  assert.deepEqual([last.row, last.fill, last.enter.type === 'move' && last.enter.row], [0, 1, 1]);
});

test('more than one whole fills the first bar, then the next', () => {
  const days = [1, 2, 3, 4].map((d) => ({ label: `Day ${d}`, parts: 5, fills: [2] }));
  const s = scene(days, [{ label: 'Km 1', parts: 5, fills: [5] }, { label: 'Km 2', parts: 5, fills: [3] }]);
  assert.deepEqual(s.chunks.map((c) => c.row), [0, 0, 0, 0, 0, 1, 1, 1]);
  assert.ok(s.chunks.every((c) => c.enter.type === 'move'));
});

test('hundredths move in tens', () => {
  assert.equal(scene([], [{ label: 'x', parts: 100, fills: [30, 25] }]).chunks.length, 6);
});
