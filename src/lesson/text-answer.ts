// Marks answers that are words, not numbers: "evaporation", "الفاعل", "un nom".
// Plain rules, no AI. Used by the lesson engine and by the content checks.

import { checkLeak, normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { parseNumericKey } from '../../supabase/functions/_shared/tutor/numbers.ts';

/** Small words that don't change an answer: "the sun" and "sun" are the same answer. */
const ARTICLES = new Set(['the', 'a', 'an', 'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd']);

/**
 * An answer with its case, accents, Arabic vowel marks, articles and the
 * Arabic "ال" taken off, so small differences in writing don't count as wrong.
 */
export function loose(text: string): string {
  const words = normalizeText(text.replace(/['’`]/g, ' '))
    // A full stop ends a sentence here. Only the point inside a number stays.
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .split(' ')
    .filter((w) => w && !ARTICLES.has(w))
    // "الولد" and "ولد" are the same answer. Short words keep their "ال" ("الم").
    .map((w) => (/^ال[\u0621-\u064A]{3,}$/.test(w) ? w.slice(2) : w));
  return words.join(' ');
}

/** True if `phrase` is in `text` as whole words. */
export function hasPhrase(text: string, phrase: string): boolean {
  const p = loose(phrase) || normalizeText(phrase);
  return p !== '' && ` ${loose(text)} `.includes(` ${p} `);
}

interface Keyed {
  answer_key: string;
  accept?: string[];
}

export const answersOf = (q: Keyed): string[] => [q.answer_key, ...(q.accept ?? [])];

/** True if what the child wrote or said holds one of the right answers. */
export const isRightText = (said: string, q: Keyed): boolean => answersOf(q).some((a) => hasPhrase(said, a));

/**
 * True if a line of Eko's gives the answer away. Numbers match in any spelling
 * (11/12, eleven twelfths, 0.92). Words match as whole words.
 */
export function mentionsKey(line: string, q: Keyed): boolean {
  if (parseNumericKey(q.answer_key) !== null) return checkLeak(line, q.answer_key).leaked;
  return answersOf(q).some((a) => hasPhrase(line, a));
}
