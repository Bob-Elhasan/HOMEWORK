import test from 'node:test';
import assert from 'node:assert/strict';
import { ownVoice, type Voice } from '../own-voice.ts';

const v = (lang: string, localService: boolean, name = lang): Voice & { name: string } => ({ lang, localService, name });

test("a voice that sends the words to a server is never picked when the device has its own", () => {
  const voices = [v('en-US', false, 'network'), v('en-US', true, 'device'), v('fr-FR', true)];
  assert.equal(ownVoice(voices, 'en-US')?.name, 'device');
});

test('the same country comes first, then the same language', () => {
  const voices = [v('en-GB', true, 'british'), v('en_US', true, 'american'), v('ar-SA', true, 'saudi')];
  assert.equal(ownVoice(voices, 'en-US')?.name, 'american');
  // Arabic is asked for without a country, so the phone's own Arabic voice is taken.
  assert.equal(ownVoice(voices, 'ar')?.name, 'saudi');
  assert.equal(ownVoice([v('en-GB', true, 'british')], 'en-US')?.name, 'british');
});

test('no voice of its own in this language: stay silent, do not borrow one from a server', () => {
  const voices = [v('en-US', true), v('ar-EG', false, 'network arabic')];
  assert.equal(ownVoice(voices, 'ar'), null);
});

test('a browser that does not say which voices are its own picks for itself', () => {
  assert.equal(ownVoice([v('en-US', false), v('ar-EG', false)], 'ar'), undefined);
  assert.equal(ownVoice([], 'en-US'), undefined);
});

// What an iPhone or a Mac lists, roughly: joke voices and old robot voices first, in alphabetical order.
const apple = (lang: string, names: string[], usual?: string) => names.map((name) => ({ lang, localService: true, name, default: name === usual }));
const APPLE_ENGLISH = ['Albert', 'Bad News', 'Bahh', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Eddy (English (US))', 'Flo (English (US))', 'Fred', 'Good News', 'Grandma (English (US))', 'Grandpa (English (US))', 'Jester', 'Junior', 'Kathy', 'Nicky', 'Organ', 'Ralph', 'Reed (English (US))', 'Rocko (English (US))', 'Samantha', 'Sandy (English (US))', 'Shelley (English (US))', 'Superstar', 'Trinoids', 'Whisper', 'Wobble', 'Zarvox'];
const APPLE_FRENCH = ['Eddy (French (France))', 'Flo (French (France))', 'Grandma (French (France))', 'Jacques', 'Rocko (French (France))', 'Thomas'];

test('on an iPhone or a Mac Eko does not get a joke voice', () => {
  const english = apple('en-US', APPLE_ENGLISH, 'Samantha');
  const all = [...english, ...apple('en-GB', ['Daniel']), ...apple('fr-FR', APPLE_FRENCH), ...apple('fr-CA', ['Amélie']), ...apple('ar-001', ['Majed'])];
  assert.equal(ownVoice(all, 'en-US')?.name, 'Samantha');
  assert.equal(ownVoice(all, 'fr-FR')?.name, 'Thomas');
  assert.equal(ownVoice(all, 'ar')?.name, 'Majed');
  // On a device set to another language no English voice is marked as the usual one. Any real voice will do.
  assert.ok(['Nicky', 'Samantha'].includes(ownVoice(apple('en-US', APPLE_ENGLISH), 'en-US')?.name ?? ''));
  // A real voice from another country is better than a joke voice from the right one.
  assert.equal(ownVoice([...apple('en-US', ['Albert', 'Zarvox']), ...apple('en-GB', ['Daniel'])], 'en-US')?.name, 'Daniel');
});

test('the usual voice of the device wins, then a fuller recording of a voice', () => {
  assert.equal(ownVoice(apple('en-US', ['Nicky', 'Samantha', 'Zoe'], 'Zoe'), 'en-US')?.name, 'Zoe');
  assert.equal(ownVoice(apple('en-US', ['Samantha', 'Samantha (Enhanced)']), 'en-US')?.name, 'Samantha (Enhanced)');
  // Names nobody has heard of are taken in the order the device lists them.
  assert.equal(ownVoice(apple('en-US', ['Microsoft David - English (United States)', 'Microsoft Zira - English (United States)']), 'en-US')?.name, 'Microsoft David - English (United States)');
});

test('a joke voice is still better than silence, and a server voice still is not', () => {
  assert.equal(ownVoice(apple('en-US', ['Albert']), 'en-US')?.name, 'Albert');
  const mac = [...apple('en-US', ['Albert', 'Samantha']), { lang: 'en-US', localService: false, name: 'Google US English', default: false }];
  assert.equal(ownVoice(mac, 'en-US')?.name, 'Samantha');
  assert.equal(ownVoice([{ lang: 'fr-FR', localService: false, name: 'Google français' }, ...apple('en-US', ['Samantha'])], 'fr-FR'), null);
});
