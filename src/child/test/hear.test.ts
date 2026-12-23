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
