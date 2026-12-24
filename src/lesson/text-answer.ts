// Marks answers that are words, not numbers: "evaporation", "الفاعل", "un nom".
// Plain rules, no AI. Used by the lesson engine and by the content checks.

import { checkLeak, normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { parseNumericKey } from '../../supabase/functions/_shared/tutor/numbers.ts';

/** Small words that don't change an answer: "the sun" and "sun" are the same answer. */
const ARTICLES = new Set(['the', 'a', 'an', 'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd']);

/** Two spellings of one word: "cœur" and "coeur", "مسئول" (Egypt) and "مسؤول". */
const oneSpelling = (text: string) =>
  text
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .replace(/ؤ([\u064B-\u0652]*و)/g, 'ئ$1');

/**
 * An answer with its case, accents, Arabic vowel marks, articles and the
 * Arabic "ال" taken off, so small differences in writing don't count as wrong.
 */
export function loose(text: string): string {
  const words = normalizeText(oneSpelling(text).replace(/['’`]/g, ' '))
    // A full stop ends a sentence here. Only the point inside a number stays.
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .split(' ')
    .filter((w) => w && !ARTICLES.has(w))
    // "الولد" and "ولد" are the same answer. Short words keep their "ال" ("الم").
    .map((w) => (/^ال[\u0621-\u064A]{3,}$/.test(w) ? w.slice(2) : w));
  return words.join(' ');
}

/** True if `phrase` is in `text` as whole words, letter for letter. */
function holdsWords(text: string, phrase: string): boolean {
  const p = loose(phrase) || normalizeText(phrase);
  return p !== '' && ` ${loose(text)} `.includes(` ${p} `);
}

/** Small words Arabic writes joined to the next one: "and", "so", "with", "for", "like", with or without "ال". */
const JOINED = /^(?:[وف]?(?:[بك]?ال|لل|[بل])|[وف])(?=\p{L}{3})|^ك(?=\p{L}{4})/u;
/** Words that only look as if they start with one: "فكرة" is an idea, not "so, a ball". */
const NOT_JOINED = new Set(['فكره', 'فنار', 'وضوء', 'وزير', 'بخيل', 'فريق', 'وراء', 'كبيره', 'كتابه']);

/** The same Arabic word as a child may say or write it: "بالماء" is also "ماء", and "شتا" is "شتاء". */
export function arabicForms(word: string): string[] {
  if (!/^[\u0621-\u064A]+$/.test(word)) return [word];
  const bare = NOT_JOINED.has(word) ? word : word.replace(JOINED, '');
  return [word, bare].map((w) => (w.length > 3 ? w.replace(/اء$/, 'ا') : w));
}

/**
 * True if `phrase` is in `text`. In Arabic the first word may carry a joined
 * "و", "ف", "ب", "ل" or "ك": "بالماء" holds "الماء".
 */
export function hasPhrase(text: string, phrase: string): boolean {
  if (holdsWords(text, phrase)) return true;
  if (!/[\u0621-\u064A]/.test(phrase)) return false;
  const want = loose(phrase).split(' ').map((w) => arabicForms(w)[0]);
  const said = loose(text).split(' ').map(arabicForms);
  return want[0] !== '' && said.some((_, at) => want.every((w, k) => (k === 0 ? said[at].includes(w) : said[at + k]?.[0] === w)));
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
 * (11/12, eleven twelfths, 0.92). Words match as whole words only, so
 * "بالماء" in a line does not count as "ماء".
 */
export function mentionsKey(line: string, q: Keyed): boolean {
  if (parseNumericKey(q.answer_key) !== null) return checkLeak(line, q.answer_key).leaked;
  return answersOf(q).some((a) => holdsWords(line, a));
}
