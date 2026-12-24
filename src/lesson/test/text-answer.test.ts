import test from 'node:test';
import assert from 'node:assert/strict';
import { hasPhrase, isRightText, loose, mentionsKey } from '../text-answer.ts';

const yes = (pairs: [string, string][]) => pairs.forEach(([said, key]) => assert.equal(hasPhrase(said, key), true, `${said} / ${key}`));
const no = (pairs: [string, string][]) => pairs.forEach(([said, key]) => assert.equal(hasPhrase(said, key), false, `${said} / ${key}`));

test('Arabic: small differences in writing and joined little words are forgiven', () => {
  yes([
    ['واسعة', 'واسعةٌ'], ['الواسعه', 'واسعة'], ['أعتقد إنها الفاعل', 'فاعل'], ['بالماء', 'الماء'], ['والماء', 'ماء'], ['للماء', 'الماء'], ['وبالقلم', 'القلم'], ['فالقلم', 'قلم'], ['كالأسد', 'الأسد'], ['بقلم', 'قلم'],
    ['في الشتا', 'الشتاء'], ['المسئول', 'المسؤول'], ['مسؤُول', 'مسئول'], ['القاهره', 'القاهرة'], ['مستشفي', 'مستشفى'], ['اسلام', 'إسلام'], ['بالمفعول به', 'المفعول به'],
  ]);
});

test('Arabic: another word is still another word', () => {
  no([
    ['فكرة', 'كرة'], ['فنار', 'نار'], ['وضوء', 'ضوء'], ['بخيل', 'خيل'], ['وزير', 'زير'], ['كتاب', 'تاب'], ['ولد', 'لد'], ['مكتبة', 'كتب'], ['القلم', 'بالقلم'], ['سأل', 'سؤال'], ['سئال', 'سؤال'], ['المفعول', 'المفعول به'], ['ما', 'ماء'], ['الفعل', 'الفاعل'], ['', 'ماء'],
  ]);
});

test('French: articles, elision, accents and œ', () => {
  yes([["c'est l'eau", 'eau'], ["L’évaporation", 'évaporation'], ['evaporation', "l'évaporation"], ['le coeur', 'cœur'], ['CŒUR', 'le coeur'], ["c'est un nom", 'un nom'], ['du sujet', 'le sujet']]);
  // Singular and plural may be the very thing a lesson asks about.
  no([['les chats', 'chat'], ['chat', 'les chats'], ['sujets', 'sujet'], ['beau', 'eau'], ['nombre', 'nom']]);
});

test('English is as before', () => {
  yes([['the Sun.', 'sun'], ['it is evaporation', 'evaporation']]);
  no([['sunny', 'sun'], ['lights', 'light']]);
  assert.equal(loose('The sun, 3.5'), 'sun 3.5');
});

test('the leak check stays strict: whole words only', () => {
  const q = (answer_key: string, accept?: string[]) => ({ answer_key, accept });
  for (const [line, key] of [['الخبر هو واسعة.', 'واسعة'], ['نرى المَاءَ هنا', 'ماء'], ["C'est l'eau.", 'eau'], ['Le cœur bat.', 'coeur'], ['معه خمسة وعشرون', '25'], ['Il en a vingt-cinq.', '25']]) assert.equal(mentionsKey(line, q(key)), true, line);
  for (const [line, key] of [['كتبنا بقلم أزرق', 'قلم'], ['عندي فكرة', 'كرة'], ['في الشتا', 'شتاء'], ['les chats', 'chat']]) assert.equal(mentionsKey(line, q(key)), false, line);
  assert.equal(isRightText('بالقلم', q('قلم')), true);
});
