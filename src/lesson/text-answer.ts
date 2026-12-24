// Marks answers that are words, not numbers: "evaporation", "الفاعل", "un nom".
// Plain rules, no AI. Used by the lesson engine and by the content checks.

import { checkLeak, normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { parseNumericKey } from '../../supabase/functions/_shared/tutor/numbers.ts';
import type { Lang } from './types.ts';

/** Small words that don't change an answer, per language: "the sun" and "sun" are the same answer. */
const ENGLISH = ['the', 'a', 'an'];
const FRENCH = ['le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd'];
const ARTICLES: Record<Lang, Set<string>> = { en: new Set(ENGLISH), fr: new Set(FRENCH), ar: new Set() };
/** Outside a lesson nobody knows the language, so all of them are dropped. */
const ALL_ARTICLES = new Set([...ENGLISH, ...FRENCH]);
const articlesOf = (lang?: Lang) => (lang ? ARTICLES[lang] : ALL_ARTICLES);

/** Two spellings of one word: "cœur" and "coeur", "مسئول" (Egypt) and "مسؤول". */
const oneSpelling = (text: string) =>
  text
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .replace(/ؤ([\u064B-\u0652]*و)/g, 'ئ$1');

/** Every word, with its case, accents, Arabic vowel marks and the Arabic "ال" taken off. */
function plainWords(text: string): string[] {
  const words = normalizeText(oneSpelling(text).replace(/['’`]/g, ' '))
    // A full stop ends a sentence here. Only the point inside a number stays.
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .split(' ')
    .filter(Boolean);
  // "الولد" and "ولد" are the same answer. Short words keep their "ال" ("الم").
  return words.map((w) => (/^ال[\u0621-\u064A]{3,}$/.test(w) ? w.slice(2) : w));
}

/**
 * An answer with its case, accents, Arabic vowel marks, articles and the
 * Arabic "ال" taken off, so small differences in writing don't count as wrong.
 * `lang` is the lesson's: "un" is an article in French and a prefix in English.
 */
export const loose = (text: string, lang?: Lang): string => plainWords(text).filter((w) => !articlesOf(lang).has(w)).join(' ');

/** Where a phrase stands in a text, counted in words. */
interface Span {
  from: number;
  to: number;
}

/** A phrase and a text as lists of words. When the phrase is itself an article ("an"), no article is dropped. */
function wordLists(text: string, phrase: string, lang?: Lang): { want: string[]; said: { w: string; at: number }[] } {
  const small = articlesOf(lang);
  const all = plainWords(phrase);
  const want = all.filter((w) => !small.has(w));
  const said = plainWords(text).map((w, at) => ({ w, at }));
  return want.length > 0 ? { want, said: said.filter(({ w }) => !small.has(w)) } : { want: all, said };
}

function spansOf({ want, said }: ReturnType<typeof wordLists>, same: (heard: string, wanted: string, first: boolean) => boolean): Span[] {
  if (want.length === 0) return [];
  return said.flatMap(({ at }, i) => (i + want.length <= said.length && want.every((w, k) => same(said[i + k].w, w, k === 0)) ? [{ from: at, to: said[i + want.length - 1].at + 1 }] : []));
}

/** Where `phrase` stands in `text` as whole words, letter for letter. */
const exactSpans = (text: string, phrase: string, lang?: Lang): Span[] => spansOf(wordLists(text, phrase, lang), (a, b) => a === b);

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

/** Where `phrase` stands in `text`. In Arabic its first word may carry a joined "و", "ف", "ب", "ل" or "ك". */
function phraseSpans(text: string, phrase: string, lang?: Lang): Span[] {
  const exact = exactSpans(text, phrase, lang);
  if (exact.length > 0 || !/[\u0621-\u064A]/.test(phrase)) return exact;
  return spansOf(wordLists(text, phrase, lang), (heard, wanted, first) => arabicForms(heard).slice(0, first ? 2 : 1).includes(arabicForms(wanted)[0]));
}

/** True if `phrase` is in `text`: "بالماء" holds "الماء". */
export const hasPhrase = (text: string, phrase: string, lang?: Lang): boolean => phraseSpans(text, phrase, lang).length > 0;

/**
 * Turns "is" into "is not" and the like. "no" and "can't" are answers in their
 * own right. "لا" and "non" are too, when they are part of an option.
 */
const NOT = /^(not|never|isnt|arent|dont|doesnt|didnt|wasnt|werent|wont|hasnt|havent|hadnt|pas|jamais|aucune?|[وف]?(ليس|ليست|لست|لسنا|مش|مو|لم|لن|مفيش|مافيش))$/;
/** Egyptian "it doesn't": "مابيكبرش", "مينفعش". */
const NOT_VERB = /^(ما|م)[\u0621-\u064A]{3,}ش$/;
const ENDS_IN_SHEEN = /^(مشمش|مدهش|مفتش|منعش|موحش|مناقش)$/;
const NO = /^(ne|n|non|nan|ni|[وف]?لا|كلا)$/;
export const denies = (w: string) => NOT.test(w) || (NOT_VERB.test(w) && !ENDS_IN_SHEEN.test(w));
export const negative = (w: string) => denies(w) || NO.test(w);
/** "five or six", "a or an" is not an answer yet. */
export const EITHER = /^(or|ou|او|ولا|يا|اما)$/;

/** A word answer, marked. `text` is the answer it held, as the lesson spells it. */
export type Marked = { type: 'right' | 'wrong'; text: string } | { type: 'unclear' } | null;

/**
 * Marks a word answer against the right answers and the wrong ones the lesson
 * has a reply for. Null: it holds none of them.
 *
 * The longest answer is the one that was given: "has visited" is not
 * "visited", and "المفعول به" is not "المفعول". A "not" outside the answer
 * makes it unclear ("not light"), and a "never" that is the answer does not.
 * What was heard may be a mistake of ours, so `spoken` also asks for just one.
 */
export function markText(text: string, accept: string[], wrong: string[], { lang, spoken = false }: { lang?: Lang; spoken?: boolean } = {}): Marked {
  const all = [...accept.map((a) => ({ a, right: true })), ...wrong.map((a) => ({ a, right: false }))].flatMap(({ a, right }) => phraseSpans(text, a, lang).map((s) => ({ ...s, a, right })));
  const size = (s: Span) => s.to - s.from;
  const inside = (h: Span, list: Span[]) => list.some((o) => o.from <= h.from && o.to >= h.to && size(o) > size(h));
  const hits = all.filter((h) => !inside(h, all));
  if (hits.length === 0) return null;
  const outside = plainWords(text).map((w, i, list) => (hits.some((h) => i >= h.from && i < h.to) ? '' : list[i + 1] === 't' ? `${w}t` : w));
  if (outside.some(negative)) return { type: 'unclear' };
  // Any right answer in there will do, so the lesson's first wording is named.
  const right = hits.some((h) => h.right) ? all.find((h) => h.right && !inside(h, all.filter((o) => !o.right))) : undefined;
  const missed = hits.filter((h) => !h.right).sort((x, y) => size(y) - size(x));
  if (right && missed.length > 0 && (spoken || outside.some((w) => EITHER.test(w)))) return { type: 'unclear' };
  if (right) return { type: 'right', text: right.a };
  return spoken && new Set(missed.map((h) => h.a)).size > 1 ? { type: 'unclear' } : { type: 'wrong', text: missed[0].a };
}

interface Keyed {
  answer_key: string;
  accept?: string[];
  think_prompt?: string;
}

export const answersOf = (q: Keyed): string[] => [q.answer_key, ...(q.accept ?? [])];

/** True if what the child wrote or said gives one of the right answers. */
export const isRightText = (said: string, q: Keyed, lang?: Lang): boolean => markText(said, answersOf(q), [], { lang })?.type === 'right';

/**
 * An answer such as "an" is in half of all sentences. A line gives it away
 * when it stands alone, in quotes or at the end ("So we say an."), with no
 * other small word beside it ("a or an?"), or when it fills the question's
 * own blank: "an orange" for "I have ___ orange".
 */
function givesArticle(line: string, key: string, prompt: string, lang?: Lang): boolean {
  const [k] = plainWords(key);
  const alone = new Set(line.split(/[.,;:!?"“”«»()\n،؛؟]+/).flatMap((part) => {
    const words = plainWords(part);
    const last = words.at(-1);
    return last !== undefined && articlesOf(lang).has(last) ? [last] : [];
  }));
  if (alone.has(k) && alone.size === 1 && !new RegExp(`\\b(or|ou)\\s+["“«]?\\s*${k}\\b`, 'i').test(line)) return true;
  const next = /_{2,}\s*(\S+)/.exec(prompt)?.[1];
  return next !== undefined && ` ${plainWords(line).join(' ')} `.includes(` ${k} ${plainWords(next).join(' ')} `);
}

/**
 * True if a line of Eko's gives the answer away. Numbers match in any spelling
 * (11/12, eleven twelfths, 0.92). Words match as whole words only, so
 * "بالماء" in a line does not count as "ماء".
 */
export function mentionsKey(line: string, q: Keyed, lang?: Lang): boolean {
  if (parseNumericKey(q.answer_key) !== null) return checkLeak(line, q.answer_key).leaked;
  return answersOf(q).some((a) => (loose(a, lang) === '' ? givesArticle(line, a, q.think_prompt ?? '', lang) : exactSpans(line, a, lang).length > 0));
}
