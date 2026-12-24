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

test('unit signs are read as words, in the language of the line', () => {
  for (const [text, lang, want] of [
    ['It is 20 cm².', 'en', 'It is 20 square centimetres.'], ['1 cm³', 'en', '1 cubic centimetre'], ['12m² and 3.5 m³', 'en', '12 square metres and 3.5 cubic metres'], ['in g/cm³', 'en', 'in grams per cubic centimetre'], ['5 m/s, 60 km/h', 'en', '5 metres per second, 60 kilometres per hour'], ['25 °C, 25°C and 90°.', 'en', '25 degrees Celsius, 25 degrees Celsius and 90 degrees.'],
    ['La moitié donne 20 m².', 'fr', 'La moitié donne 20 mètres carrés.'], ['1,5 m²', 'fr', '1,5 mètre carré'], ['36 cm²', 'fr', '36 centimètres carrés'], ['une vitesse en m/s', 'fr', 'une vitesse en mètres par seconde'], ['2 cm³, 7 g/cm³, 60 km/h, 25 °C, 90°', 'fr', '2 centimètres cubes, 7 grammes par centimètre cube, 60 kilomètres par heure, 25 degrés Celsius, 90 degrés'],
    ['الحجم 5 سم³', 'ar', 'الحجم 5 سنتيمترات مكعبة'], ['20 سم²', 'ar', '20 سنتيمترًا مربعًا'], ['100 م²', 'ar', '100 متر مربع'], ['3 م³', 'ar', '3 أمتار مكعبة'], ['ما الكثافة بوحدة جم/سم³؟', 'ar', 'ما الكثافة بوحدة جرام لكل سنتيمتر مكعب؟'], ['2.5 جم/سم³', 'ar', '2.5 جرام لكل سنتيمتر مكعب'], ['90°', 'ar', '90 درجة'], ['25 °م', 'ar', '25 درجة مئوية'],
  ] as const) assert.equal(spoken(text, lang), want, text);
});

test('what only looks like a unit is left alone', () => {
  for (const text of ['a² + b² = c²', '5 cm and 3 m', 'x²', 'Tom² is here', '4 m/sec']) assert.equal(spoken(text), text);
  assert.equal(spoken('5 سم و 3 م', 'ar'), '5 سم و 3 م');
  assert.equal(spoken('v = d / t', 'fr'), 'v = d / t');
});
