import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clearWords, mostPieces } from '../page-words.ts';

test('a lone word gets room to be written, a long answer gets more', () => {
  assert.equal(mostPieces(0.4), 12);
  assert.equal(mostPieces(1), 12);
  assert.equal(mostPieces(4), 26);
  assert.ok(mostPieces(20) > mostPieces(10));
});

test('an ordinary answer comes through as it was written', () => {
  for (const said of ['Seven.', 'Three quarters,', 'I do not know.', 'No, no.', 'two thousand two hundred', 'نعم', 'Oui, oui.']) assert.equal(clearWords(said), said);
  assert.equal(clearWords('  Seven. '), 'Seven.');
  assert.equal(clearWords(''), '');
});

test('a word said over and over counts once', () => {
  assert.equal(clearWords('No, no, no!'), 'no');
  assert.equal(clearWords('You, you, you, you, you, you,'), 'you');
  assert.equal(clearWords('لا لا لا'), 'لا');
});

test('a number said over and over is the model losing its way, not an answer', () => {
  assert.equal(clearWords('2, 2, 2, 2,'), '');
  assert.equal(clearWords('16 16 16'), '');
  // Twice is how a child corrects themselves or reads "22" aloud. That is left alone.
  assert.equal(clearWords('2, 2'), '2, 2');
});
