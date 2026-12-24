import test from 'node:test';
import assert from 'node:assert/strict';
import { extractNumbers } from '../../../supabase/functions/_shared/tutor/numbers.ts';
import { spoken } from '../spoken.ts';

test('fractions are read aloud as words in each language', () => {
  for (const [text, en, ar, fr] of [
    ['1/2', 'one half', 'نصف', 'un demi'],
    ['2/3', 'two thirds', 'ثلثان', 'deux tiers'],
    ['3/4', 'three fourths', 'ثلاثة أرباع', 'trois quarts'],
    ['2/5', 'two fifths', 'خُمسان', 'deux cinquièmes'],
    ['1/8', 'one eighth', 'ثُمن', 'un huitième'],
    ['11/12', 'eleven twelfths', 'أحد عشر على اثني عشر', 'onze douzièmes'],
    ['3/20', '3 over 20', 'ثلاثة على 20', 'trois sur 20'],
  ]) assert.deepEqual([spoken(text), spoken(text, 'ar'), spoken(text, 'fr')], [en, ar, fr], text);
});

test('a whole number and a fraction are joined, and other text is left alone', () => {
  assert.equal(spoken('أكلنا 1 3/4 كعكة', 'ar'), 'أكلنا 1 وثلاثة أرباع كعكة');
  assert.equal(spoken('On a mangé 2 1/2 pizzas.', 'fr'), 'On a mangé 2 et demi pizzas.');
  assert.equal(spoken('3 في 4', 'ar'), '3 في 4');
  assert.equal(spoken('3 fois 4', 'fr'), '3 fois 4');
});

test('what the voice says is understood again, so the leak guard sees the same number', () => {
  for (const lang of ['ar', 'fr'] as const) for (let d = 2; d <= 12; d++) for (let n = 1; n < d; n++) {
    assert.ok(extractNumbers(spoken(`${n}/${d}`, lang)).some((m) => Math.abs(m.value - n / d) < 1e-9), `${lang} ${n}/${d}: ${spoken(`${n}/${d}`, lang)}`);
  }
});
