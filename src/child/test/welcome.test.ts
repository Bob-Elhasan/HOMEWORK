import test from 'node:test';
import assert from 'node:assert/strict';
import { ar } from '../../lib/words/ar.ts';
import { en } from '../../lib/words/en.ts';
import { fr } from '../../lib/words/fr.ts';
import { afterWelcome, WELCOME_MOOD, WELCOME_STEPS, welcomeLine, type WelcomeFor, type WelcomeStep } from '../welcome.ts';

const WORDS = { en, ar, fr };
const EVERYONE: WelcomeFor[] = [true, false].flatMap((test) => [true, false].map((child) => ({ test, child })));
/** The words behind a key such as "welcome.say.hello". */
const at = (words: object, key: string) => key.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], words);

test('Eko has something to say at every step, in every language, in every build', () => {
  for (const [lang, words] of Object.entries(WORDS)) {
    for (const who of EVERYONE) {
      for (const step of WELCOME_STEPS) {
        const key = welcomeLine(step, who);
        const line = at(words, key);
        assert.ok(typeof line === 'string' && line.trim().length > 0, `${lang}: ${key}`);
      }
    }
    assert.ok(at(words, 'app.nameAloud'), `${lang}: a way to say the name out loud`);
  }
  for (const step of WELCOME_STEPS) assert.ok(WELCOME_MOOD[step], step);
});

test('the introduction goes through every step once and stops at the last', () => {
  const walked: WelcomeStep[] = [WELCOME_STEPS[0]];
  while (afterWelcome(walked[walked.length - 1]) !== walked[walked.length - 1]) walked.push(afterWelcome(walked[walked.length - 1]));
  assert.deepEqual(walked, [...WELCOME_STEPS]);
  assert.equal(afterWelcome('last'), 'last');
});

test('in a test build Eko says it is for grown-ups and not yet for a child', () => {
  for (const child of [true, false]) assert.equal(welcomeLine('honest', { test: true, child }), 'welcome.say.honestTest');
  assert.equal(welcomeLine('honest', { test: false, child: false }), 'welcome.say.honest');
  assert.match(en.welcome.say.honestTest, /test version for grown-ups/);
  assert.match(en.welcome.say.honestTest, /no teacher has checked/);
  assert.match(en.welcome.say.honestTest, /don't hand me to a child/);
  assert.match(ar.welcome.say.honestTest, /نسخة تجريبية للكبار/);
  assert.match(ar.welcome.say.honestTest, /طفل/);
  assert.match(fr.welcome.say.honestTest, /version d'essai pour les adultes/);
  assert.match(fr.welcome.say.honestTest, /enfant/);
  // Either way Eko says what it is.
  for (const words of Object.values(WORDS)) for (const k of ['honest', 'honestTest'] as const) assert.match(words.welcome.say[k], /computer program|برنامج كمبيوتر|programme informatique/);
});

test('whoever is set up already is sent back to the lessons, and nobody else is', () => {
  assert.equal(welcomeLine('last', { test: true, child: true }), 'welcome.say.done');
  assert.equal(welcomeLine('last', { test: true, child: false }), 'welcome.say.setup');
});

test('the introduction promises nothing about where things are kept or where a voice goes', () => {
  // The same lines are said in the phone app, in the preview and on the web, and those three differ.
  for (const [lang, words] of Object.entries(WORDS)) {
    for (const [k, line] of Object.entries(words.welcome.say)) {
      assert.doesNotMatch(line, /\b(phone|browser|preview|recorded|saved|sent)\b|Claude|هاتف|متصفح|المعاينة|téléphone|navigateur|aperçu|enregistr/i, `${lang}: ${k}`);
    }
  }
});
