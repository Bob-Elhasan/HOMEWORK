import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blockPlan, cardGrid, chunksOf, dotPlan, fitsIn, keysOf, piecesOf, scaleOf, strideOf, tablePlan, ticksOf, tidy, widthOf } from '../kinds/fit.ts';

const marked = (line: string, marks: string[]) => piecesOf(line, marks).filter((p) => p.as === 'mark').map((p) => p.text);

test('a mark underlines whole words when there are any, and pieces of words when there are not', () => {
  assert.deepEqual(marked('Une dame ne danse pas', ['ne', 'pas']), ['ne', 'pas']);
  assert.deepEqual(marked('243', ['4']), ['4']);
  assert.deepEqual(marked('الحديقةُ واسعةٌ', ['الحديقة']), ['الحديقةُ']);
});

test('blanks are cut out of the line', () => {
  assert.deepEqual(piecesOf('The cat ___ here.').map((p) => p.as), ['plain', 'blank', 'plain']);
});

test('plain writing is not cut up, and cutting a line loses no letters', () => {
  assert.equal(chunksOf('The cat sleeps.'), undefined);
  for (const [line, mark] of [['The cat sleeps on the mat.', 'sleeps'], ['الكتاب على المكتب', 'كتاب'], ['نقرأ كلمة blue sky معًا', 'كلمة']]) {
    const back = chunksOf(line, [mark])!.flatMap((c) => c.pieces).map((p) => p.text).join('').replaceAll('\u200D', '');
    assert.equal(back, line);
  }
});

test('Arabic letters keep their joined shape across a cut, and only if they join', () => {
  const pieces = (line: string, mark: string) => chunksOf(line, [mark])!.flatMap((c) => c.pieces).map((p) => p.text);
  assert.deepEqual(pieces('بيتنا', 'نا'), ['بيت\u200D', '\u200Dنا']);
  assert.deepEqual(pieces('دار', 'ار'), ['د', 'ار']);
});

test('English words inside an Arabic line stay in their own order', () => {
  const chunk = chunksOf('كلمة blue sky هنا', ['كلمة'])!.find((c) => c.dir === 'ltr');
  assert.equal(chunk?.pieces.map((p) => p.text).join(''), 'blue sky ');
});

test('two things that read alike get different names', () => {
  assert.deepEqual(keysOf(['a', 'b', 'a']), ['a', 'b', 'a#1']);
});

test('number line', () => {
  assert.deepEqual(ticksOf(0, 1, 0.1).slice(0, 4), [0, 0.1, 0.2, 0.3]);
  assert.equal(tidy(-3), '\u22123');
  assert.equal(strideOf(20, 12, 20), 2);
});

test('a chart scale puts bars on lines when it can', () => {
  assert.deepEqual(scaleOf([14, 12, 4]), { top: 14, step: 2, lines: 7 });
  assert.equal(scaleOf([0, 0]).top, 1);
});

test('counters and blocks stay on the board at its narrowest', () => {
  for (let groups = 1; groups <= 6; groups += 1) {
    for (const per of [undefined, 1, 4, 10]) {
      for (const count of [0, 7, 20]) {
        const p = dotPlan(Array.from({ length: groups }, () => ({ count, label: 'basket number 1' })), per, 264, 214);
        for (const g of p.groups) for (const dot of g.dots) assert.ok(dot.x >= 0 && dot.x + p.d <= 264.5, `${groups} groups of ${count}, ${per} in a row`);
        assert.ok(p.height <= 240 || per === 1, `${groups} groups of ${count}, ${per} in a row: ${p.height} tall`);
      }
    }
  }
  const b = blockPlan(9, 19, 19, 264, 200);
  assert.ok(b.width <= 264 && b.height <= 200);
  assert.deepEqual([b.hundreds.length, b.tens.length, b.ones.length], [9, 19, 19]);
});

test('ordinary cards and tables stay low, and no word is cut', () => {
  const cards = ['happy', 'unhappy', 'lock', 'unlock', 'under', 'uncle'].map((text) => ({ text }));
  const grid = cardGrid(cards, 264, 222);
  assert.ok(fitsIn(cards.map((c) => c.text), grid.card - 18, grid.size));
  const rows = [['المكان', 'المجموعة 1', 'المجموعة 2'], ['المتحف', '5', '9'], ['الحديقة', '8', '4']];
  const plan = tablePlan(rows, 260, 222);
  assert.ok(plan.cols.reduce((a, w) => a + w, 0) <= 260.5);
  assert.ok(plan.rows.reduce((a, h) => a + h, 0) <= 222);
  assert.ok(widthOf('المجموعة') * plan.size <= plan.cols[1]);
});
