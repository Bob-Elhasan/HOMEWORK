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
