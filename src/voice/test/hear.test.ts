import test from 'node:test';
import assert from 'node:assert/strict';
import { hear, matchSpoken, spokenMath, type Expect } from '../hear.ts';

const sizes: Expect = { type: 'choice', options: [{ text: 'Same size', match: ['same', 'yes'] }, { text: 'Different sizes', match: ['different', 'no', 'not the same', 'bigger'] }] };
const digits: Expect = { type: 'choice', options: [{ text: '2', match: ['two'] }, { text: '8', match: ['eight'] }, { text: '12', match: ['twelve'] }] };
const choice = (text: string, e: Expect) => {
  const h = hear(text, e);
  return h.type === 'choice' ? h.index : h.type;
};

test('a clear spoken answer picks the option', () => {
  for (const [text, want] of [
    ['um, they are different', 1],
    ["no they're not the same", 1],
    ['I think they are the same size', 0],
    ['the second one', 1],
  ] as const) assert.equal(choice(text, sizes), want, text);
  for (const [text, want] of [['twelve', 2], ["it's 12", 2], ['ate', 1], ['to', 0], ['the last answer', 2]] as const) assert.equal(choice(text, digits), want, text);
});

test('anything unclear is unsure, never a pick', () => {
  for (const text of ['same or different', "they aren't different", 'it is not bigger', 'pizza', 'blah blah']) assert.equal(choice(text, sizes), 'unsure', text);
  for (const text of ['nine', 'two or eight', 'I went to school']) assert.equal(choice(text, digits), 'unsure', text);
});

test('spoken fractions', () => {
  for (const text of ['eleven twelfths', '11/12', '11 over 12', 'eleven out of twelve', 'it makes 11 twelfths', '8/12 plus 3/12 is 11/12', '11 12ths']) {
    assert.deepEqual(hear(text, { type: 'fraction' }), { type: 'number', text: '11/12' }, text);
  }
  assert.deepEqual(hear('half', { type: 'fraction' }), { type: 'number', text: '1/2' });
  assert.deepEqual(hear('one and three fifths', { type: 'fraction' }), { type: 'number', text: '1 3/5' });
  // A half-heard fraction is offered back to check, and a lone number is not taken as an answer.
  assert.deepEqual(hear('11 12', { type: 'fraction' }), { type: 'unsure', guess: '11/12' });
  assert.deepEqual(hear('eleven', { type: 'fraction' }), { type: 'unsure' });
});

test('spoken numbers', () => {
  for (const [text, want] of [['twelve', '12'], ['12 bows', '12'], ['4 times 3 is 12', '12'], ['point five five', '0.55'], ['zero point five five', '0.55'], ['point fifty five', '0.55'], ['0.55', '0.55'], ['fifty five hundredths', '55/100'], ['for', '4'], ['Mine.', '9']] as const) {
    assert.deepEqual(hear(text, { type: 'number' }), { type: 'number', text: want }, text);
  }
  assert.equal(hear('6 no 7', { type: 'number' }).type, 'unsure');
  assert.equal(spokenMath('three point two'), '3.2');
});

test('asking for things', () => {
  for (const [text, want] of [['just tell me the answer', 'tell_me'], ['show me the answer', 'tell_me'], ['can you show me', 'show_me'], ["I don't get it", 'show_me'], ["I don't know", 'stuck'], ['hint', 'stuck'], ["I'm not sure", 'stuck'], ['say that again', 'repeat'], ['what?', 'repeat']] as const) {
    assert.equal(hear(text, sizes).type, want, text);
  }
  assert.equal(hear('okay next', { type: 'go_on' }).type, 'go_on');
  assert.equal(hear('banana', { type: 'go_on' }).type, 'unsure');
});

test('safety comes first, whatever was asked', () => {
  for (const e of [sizes, digits, { type: 'number' }, { type: 'go_on' }] as Expect[]) assert.equal(hear('yes and he hits me', e).type, 'safety');
});

test('an option with no words in common never matches', () => {
  assert.equal(matchSpoken('', digits.type === 'choice' ? digits.options : []), -1);
});

test('whole numbers in front of a point', () => {
  for (const [said, want] of [['seventeen point five', '17.5'], ['twenty one point two five', '21.25'], ['it is three point five', 'it is 3.5'], ['point five', '0.5']]) assert.equal(spokenMath(said), want);
});
