import test from 'node:test';
import assert from 'node:assert/strict';
import { whichTopic, yesOrNo } from '../hear.ts';

test('yes, no and neither', () => {
  for (const t of ['Yes', 'yeah!', "that's me", 'Yep, that’s right', 'ok']) assert.equal(yesOrNo(t), true, t);
  for (const t of ['no', 'Nope', "that's not right", 'wrong', "No, that isn't right"]) assert.equal(yesOrNo(t), false, t);
  for (const t of ['', 'purple', 'fractions']) assert.equal(yesOrNo(t), null, t);
});

test('a topic counts only when it is clear which one', () => {
  const topics = [{ topic: 'Adding fractions' }, { topic: 'Adding decimals' }];
  assert.equal(whichTopic("we're adding decimals now", topics), topics[1]);
  assert.equal(whichTopic('adding', topics), null);
  assert.equal(whichTopic('adding fractions and adding decimals', topics), null);
  for (const t of ["I don't know", 'not sure', 'none of them']) assert.equal(whichTopic(t, topics), 'unsure', t);
});

test('yes, no and neither, in Arabic', () => {
  for (const t of ['أيوه', 'ايوة', 'نعم', 'آه', 'صح', 'تمام يا إيكو', 'ماشي', 'أيوه ده أنا', 'مظبوط', 'فهمت', 'لا مشكلة', 'مفيش مشكلة', 'طبعًا']) assert.equal(yesOrNo(t), true, t);
  for (const t of ['لا', 'لأ', 'لاء', 'لا طبعًا', 'مش صح', 'مش أنا', 'غلط', 'خطأ', 'ليس صحيحًا', 'كلا']) assert.equal(yesOrNo(t), false, t);
  // "سلام" holds the letters of "لا", and "صحراء" those of "صح".
  for (const t of ['بنفسجي', 'الكسور', 'سلام', 'صحراء', 'أهلًا']) assert.equal(yesOrNo(t), null, t);
});

test('yes, no and neither, in French', () => {
  for (const t of ['oui', 'Ouais !', "d'accord", "c'est ça", "c'est moi", 'exact', 'bien sûr', "j'ai compris", 'pas de problème', 'pourquoi pas']) assert.equal(yesOrNo(t), true, t);
  for (const t of ['non', "non, c'est pas ça", "ce n'est pas moi", 'pas vraiment', "c'est faux"]) assert.equal(yesOrNo(t), false, t);
  for (const t of ['violet', 'les fractions', 'bonjour']) assert.equal(yesOrNo(t), null, t);
});

test('a topic in Arabic or French counts only when it is clear which one', () => {
  const ar = [{ topic: 'جمع الكسور' }, { topic: 'المبتدأ والخبر' }];
  assert.equal(whichTopic('بناخد جمع الكسور دلوقتي', ar), ar[0]);
  assert.equal(whichTopic('مبتدأ والخبر', ar), ar[1]);
  assert.equal(whichTopic('جمع', ar), null);
  for (const t of ['مش عارف', 'مش متأكدة', 'ولا واحد', 'لا أعرف']) assert.equal(whichTopic(t, ar), 'unsure', t);
  const fr = [{ topic: 'Les fractions' }, { topic: "L'accord du verbe" }];
  assert.equal(whichTopic('on fait des fractions', fr), fr[0]);
  assert.equal(whichTopic("l'accord du verbe je crois", fr), fr[1]);
  assert.equal(whichTopic('les fractions et l’accord du verbe', fr), null);
  for (const t of ['je sais pas', 'aucune', 'je suis pas sûr']) assert.equal(whichTopic(t, fr), 'unsure', t);
});
