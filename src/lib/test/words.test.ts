import test from 'node:test';
import assert from 'node:assert/strict';
import { ar } from '../words/ar.ts';
import { en } from '../words/en.ts';
import { fr } from '../words/fr.ts';

type Flat = Map<string, string>;
function flat(v: object, at = '', out: Flat = new Map()): Flat {
  for (const [k, x] of Object.entries(v)) {
    if (typeof x === 'string') out.set(at + k, x);
    else flat(x, `${at}${k}.`, out);
  }
  return out;
}
const [EN, AR, FR] = [en, ar, fr].map((w) => flat(w));
// Arabic words one line for every number, so it has no `_one` and `_other`.
const plain = (key: string) => key.replace(/_(one|other)$/, '');
const keys = (words: Flat) => [...new Set([...words.keys()].map(plain))].sort();
const blanks = (text: string) => [...new Set([...text.matchAll(/{{(\w+)}}/g)].map((m) => m[1]))];

test('the three languages have the same words', () => {
  assert.deepEqual(keys(AR), keys(EN));
  assert.deepEqual(keys(FR), keys(EN));
  assert.deepEqual([...FR.keys()].sort(), [...EN.keys()].sort());
});

test('no language fills in a blank the app never gives it', () => {
  const given = new Map<string, Set<string>>();
  for (const [k, text] of EN) given.set(plain(k), new Set([...(given.get(plain(k)) ?? []), ...blanks(text), ...(/_(one|other)$/.test(k) ? ['count'] : [])]));
  for (const words of [AR, FR]) for (const [k, text] of words) for (const b of blanks(text)) assert.ok(given.get(plain(k))!.has(b), `${k}: ${b}`);
});

test('nothing anyone reads has a long dash', () => {
  for (const words of [EN, AR, FR]) for (const [k, text] of words) assert.doesNotMatch(text, /[\u2013\u2014]/, k);
});

test('where the phone app says something stays on the phone, the web preview has words of its own', () => {
  // `voice.phone` is shown only where the phone itself turns the voice into words.
  const promises = [...EN].filter(([k, text]) => /(stays|kept|words) on this phone|not sent anywhere/.test(text) && k !== 'voice.phone').map(([k]) => k);
  assert.deepEqual(promises.sort(), ['parents.privacy', 'setup.name.body', 'setup.subjects.religionNote']);
  for (const words of [EN, AR, FR]) for (const k of promises) assert.ok(words.get(`${k}Preview`), k);
  for (const words of [EN, AR, FR]) for (const [k, text] of words) if (k.endsWith('Preview')) assert.doesNotMatch(text, /this phone|هذا الهاتف|ce téléphone/, k);
});

test("the web version at its own address has words of its own, about neither the phone nor Claude", () => {
  // Shown where the page itself turns the voice into words (src/ui/Drafts.tsx, `said`).
  const pages = [...EN.keys()].filter((k) => k.endsWith('Page')).sort();
  assert.deepEqual(pages, ['parents.privacyPage', 'setup.name.bodyPage', 'voice.cannotPage', 'voice.needsDownloadPage']);
  for (const words of [EN, AR, FR]) {
    for (const k of [...pages, 'voice.page']) {
      const text = words.get(k);
      assert.ok(text, k);
      assert.doesNotMatch(text, /this phone|هذا الهاتف|ce téléphone|Claude|preview|aperçu|المعاينة/i, k);
    }
    // Every line the Claude preview says about the voice or the name has an own-address twin.
    for (const k of ['parents.privacy', 'setup.name.body']) assert.ok(words.get(`${k}Page`) && words.get(`${k}Preview`), k);
  }
});

test('Arabic never writes to the child as a boy or a girl', () => {
  // The usual slips: "you" verbs and pronouns with a gender, and common commands.
  const child = [...AR].filter(([k]) => /^(home|welcome|meet|check|lesson|talk|recap|topics)\./.test(k));
  const gendered = /(^|\s)(أنتَ?|أنتِ|اضغط|اضغطي|اكتب|اكتبي|حاول|حاولي|تريد|تريدين|يمكنك)(\s|[؟.،!]|$)/;
  for (const [k, text] of child) assert.doesNotMatch(text, gendered, k);
});
