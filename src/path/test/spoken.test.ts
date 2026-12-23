import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markSpoken } from '../answer.ts';
import type { CheckItem } from '../check.ts';

const items: CheckItem[] = JSON.parse(readFileSync(new URL('../../../content/placement/american-math-number.json', import.meta.url), 'utf8')).items;
const item = (answer: string) => items.find((i) => i.answer === answer)!;

test('every check question can be answered out loud, right or wrong', () => {
  for (const i of items) {
    // A phone writes "minus five" as "-5" or as words. In a fraction question a whole number may be asked again.
    for (const say of [(c: string) => c, (c: string) => `I think it's ${c.replace('-', 'minus ')}`]) {
      for (const c of i.choices) {
        const got = markSpoken(i, say(c));
        if (got === null && i.answer.includes('/') && !c.includes('/')) continue;
        assert.equal(got, c === i.answer ? 'correct' : 'wrong', `${i.id}: "${say(c)}"`);
      }
    }
  }
});

test('answers said in words', () => {
  const said: [string, string][] = [
    ['-5', 'minus five'], ['-5', 'negative five'], ['-5', 'six minus eleven is minus five'], ['0.75', 'zero point seven five'], ['0.7', 'point seven'],
    ['3/8', 'three eighths'], ['3/8', 'um, three over eight'], ['302', 'three hundred and two'], ['25%', 'twenty five percent'], ['-1/4', 'minus one quarter'], ['17.5', 'seventeen point five'], ['17.5', 'it is seventeen point five'],
  ];
  for (const [answer, words] of said) assert.equal(markSpoken(item(answer), words), 'correct', words);
  assert.equal(markSpoken(item('-5'), 'five'), 'wrong');
});

test('a possible mishearing is asked again, never marked wrong', () => {
  for (const words of ['', 'banana', 'nineteen', 'six minus five', 'eleven or minus eleven']) assert.equal(markSpoken(item('-5'), words), null, words);
});

test('"I don\'t know" out loud is a fine answer', () => {
  for (const words of ["I don't know", 'not sure', 'just tell me the answer']) assert.equal(markSpoken(item('-5'), words), 'dont_know', words);
});
