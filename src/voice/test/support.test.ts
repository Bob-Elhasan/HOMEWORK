import test from 'node:test';
import assert from 'node:assert/strict';
import { pickLocale, supportFor } from '../support.ts';

test('a language that is on the phone is ready, and the phone is asked for exactly that one', () => {
  assert.deepEqual(supportFor('ar-EG', ['en-US', 'ar-EG'], ['fr-FR'], false), { support: 'yes', listenAs: 'ar-EG' });
});

test('Arabic from another country is used when Egyptian Arabic is not on the phone', () => {
  assert.deepEqual(supportFor('ar-EG', ['en-US', 'ar-SA'], [], false), { support: 'yes', listenAs: 'ar-SA' });
  assert.equal(pickLocale('fr-FR', ['fr_CA']), 'fr_CA');
  assert.equal(pickLocale('en-US', ['en-GB', 'en-US']), 'en-US');
});

test('a language the phone can fetch needs its speech pack first', () => {
  assert.deepEqual(supportFor('fr-FR', ['en-US'], ['fr-FR', 'ar-EG'], false), { support: 'needs_download', listenAs: 'fr-FR' });
});

test('a phone that names other languages and not this one cannot listen in it', () => {
  assert.equal(supportFor('ar-EG', ['en-US'], ['fr-FR'], false).support, 'no');
  // Spanish in the United States is not English.
  assert.equal(supportFor('en-US', ['es-US'], [], false).support, 'no');
});

test('a phone that names nothing gets one try, and no second one after it failed', () => {
  assert.equal(supportFor('en-US', [], [], false).support, 'yes');
  assert.equal(supportFor('en-US', [], [], true).support, 'no');
});
