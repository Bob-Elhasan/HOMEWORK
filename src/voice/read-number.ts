// Reads the one number a child gave as an answer, out of whatever stands around
// it: a unit ("28 cm²"), the sum it came from ("7 x 4 = 28"), the reason
// ("28 because 7x4"). Typed and spoken answers are read by the same rules.
//
// Two numbers with nothing to choose between them ("5 or 6"), a sum with no
// result, and "not 12" are no answer yet. They are asked again, never marked.

import { normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { numberWordsToDigits } from '../../supabase/functions/_shared/tutor/number-words.ts';
import { extractNumbers, normalizeMath, scanNumbers, type NumberMention } from '../../supabase/functions/_shared/tutor/numbers.ts';
import { EITHER, beforeReason, denies } from '../lesson/text-answer.ts';

const DIGIT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const digit = (w: string) => (w === 'oh' ? '0' : DIGIT_WORDS.includes(w) ? String(DIGIT_WORDS.indexOf(w)) : /^\d+$/.test(w) ? w : null);

/** Takes the whole number off the end: "is twenty one" gives 21 and leaves "is". */
function takeWhole(list: string[]): string {
  for (const n of [3, 2, 1]) {
    const tail = list.slice(-n);
    if (tail.length < n) continue;
    const [only, more] = extractNumbers(tail.join(' '));
    if (only?.kind === 'integer' && !more && tail.every((w) => extractNumbers(w).length === 1)) {
      list.splice(-n);
      return only.text;
    }
  }
  return '0';
}

/** "zero point five five" becomes "0.55", "point fifty five" too, and "half" becomes "a half". */
export function spokenMath(text: string): string {
  const digits = numberWordsToDigits(normalizeMath(text));
  // The dash in "twenty-one" goes. A minus sign becomes a word, so it is not lost below.
  const list = digits
    .replace(/(?<=[\p{L}\p{N}])-(?=[\p{L}\p{N}])/gu, ' ')
    .replace(/-(?=\s*[\d.])/g, (_, at: number, all: string) => (/(^|[^\s])$/.test(all.slice(0, at)) || all[at + 1] !== ' ' ? ' minus ' : '-')).replace(/\s+/g, ' ').trim().split(' ');
  const out: string[] = [];
  for (let i = 0; i < list.length; i++) {
    if (list[i] !== 'point') {
      if (/^(half|third|fourth|quarter)$/.test(list[i]) && !/^(a|an|\d+|one)$/.test(out.at(-1) ?? '')) out.push('a');
      out.push(list[i]);
      continue;
    }
    let j = i + 1;
    let places = '';
    while (j < list.length && digit(list[j]) !== null) places += digit(list[j++]);
    if (!places) {
      const rest = extractNumbers(list.slice(i + 1, i + 3).join(' '))[0];
      if (rest?.kind === 'integer') {
        places = rest.text;
        j = i + 1 + (extractNumbers(list[i + 2] ?? '').length ? 2 : 1);
      }
    }
    if (!places) {
      out.push('point');
      continue;
    }
    out.push(`${takeWhole(out)}.${places}`);
    i = j - 1;
  }
  return out.join(' ');
}

/** Units a child may write straight after a number, with no space. */
const UNIT = /^(mm|cm|dm|m|dam|hm|km|mg|cg|dg|g|kg|t|ml|cl|dl|l|s|sec|secs|min|mins|h|hr|hrs|n|c|f|le|egp|lb|lbs|livres?|pounds?|degres?|degrees?|metres?|meters?|litres?|liters?|grammes?|grams?|percent|squares?|cubes?|pieces?)$/;
const ORDINAL = /^(st|nd|rd|th|ths|rds|nds|e|er|ere|eme|emes|ieme|iemes)$/;
const bare = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

/**
 * The text with only the digits that are numbers. The little 2 of "cm²" and
 * "m2" goes. So does a digit inside a Latin word, because children write
 * Arabic sounds with them: "2ol", "3ayez", "7aga". "5cm" and "2x" stay.
 * `odd`: a word that starts with a digit was left out. It may have been a
 * number with a word stuck to it ("12cookies"), so nobody can be sure.
 */
export function numbersOnly(raw: string, unit = ''): { text: string; odd: boolean } {
  const own = new Set(bare(unit.toLowerCase()).split(/[^\p{L}]+/u).filter(Boolean));
  let odd = false;
  const text = raw
    .replace(/(\d)([²³])/g, (_, d: string, p: string) => (p === '²' ? `${d} × ${d}` : `${d} × ${d} × ${d}`))
    .replace(/[²³]/g, '')
    .replace(/(?<=(?:^|[^\p{L}])(?:mm|cm|dm|km|m|مم|سم|كم|م))\^?[23٢٣](?![\p{L}\d٠-٩.,٫])/giu, '');
  const kept = normalizeMath(text)
    // "8-4" is a sum, not two numbers side by side.
    .replace(/(?<=\d)\s*-\s*(?=\d)/g, ' minus ')
    .replace(/[\p{Script=Latin}\p{M}\d]+/gu, (w: string, at: number, all: string) => {
      if (!/\d/.test(w) || /^\d+$/.test(w) || /^\d+(x\d*)+$/.test(w)) return w;
      if (/^x\d+$/.test(w) && /\d\s*$/.test(all.slice(0, at))) return w;
      const [, digits, after] = /^(\d+)(\D+)$/.exec(w) ?? [];
      if (after !== undefined && (UNIT.test(bare(after)) || ORDINAL.test(bare(after)) || own.has(bare(after)))) return w;
      // The end of a longer number: "1/2cup", "3.5hours".
      if (digits !== undefined && /\d[/.,]$/.test(all.slice(0, at))) return `${digits} ${after}`;
      odd ||= /^\d/.test(w);
      return ' ';
    });
  return { text: kept, odd };
}

/** What stands between the two numbers of a sum: "x", "cm + ", "groups of". */
const SUM = /^[\s)]*(?:°|[\p{L}/]+[\s)]+){0,2}(?:[+\-−×÷*·x/]|x|times|plus|minus|by|multiplied by|divided by|over|fois|moins|multiplie par|divise par|في|ضرب|زائد|ناقص|علي|مقسوم علي|تقسيم)[\s(\-−]*$|^\s*(?:%\s*)?(?:\p{L}+\s+)?(?:of|de|d)\s*$/u;
/** What leads to a result. */
const LEADS = [
  /(?<!\p{L})(?:is|makes?|equals?|gives?|get|got|so|then|therefore|est|sont|fait|font|egale?|egalent|donnent?|donc|alors|trouve|reponse|reste)(?!\p{L})|=/u,
  /(?<!\p{L})[وف]?(?:يساوي|بيساوي|تساوي|يبقي|تبقي|يعني|الناتج|الاجابه|الجواب|الحل|اذن|اذا|طلع|طلعت|هو|هي|انها|انه|بقي|بقوا)(?!\p{L})/u,
];
/** "more than 6" is not 6. */
const NOT_QUITE = /(?<!\p{L})(?:(?:more|less|fewer|greater|bigger|smaller|higher|lower|larger) than|at least|at most|double|twice|(?:plus|moins) (?:grande? |petite? )?(?:de|que|d|qu)|au moins|au plus|(?:اكبر|اصغر|اقل|اكتر|اكثر|اعلي) من|علي الاقل|ضعف|without|except|sans|sauf|بدون|غير|عكس)\s*$/u;
const OR_SO = /^[\s\p{L}]{0,12}(?<!\p{L})(?:or|ou|او) (?:more|less|plus|moins|اكثر|اكتر|اقل)(?!\p{L})/u;

const CANNOT = /^(cant|cannot|couldnt|wouldnt|aint|msh|mesh|mish|mosh)$/;
/** After these the number is the answer, whatever came before. After "is" or "=" it may only be the result of the last sum. */
const SO = /(?<!\p{L})(?:so|then|therefore|donc|alors|[وف]?(?:اذن|اذا|يبقي|تبقي))(?!\p{L})/u;

export const valueOf = (m: NumberMention): number => (m.sign === 'minus' ? -m.value : m.value);
const same = (a: NumberMention, b: NumberMention) => Math.abs(valueOf(a) - valueOf(b)) < 1e-9;

/** `answer`: the number that was given. `guess`: it was not clear, but this one was said last. Neither: no number, or it was denied. */
export interface NumberGiven {
  answer?: NumberMention;
  guess?: NumberMention;
}

export function readNumber(raw: string, { fraction = false, unit }: { fraction?: boolean; unit?: string } = {}): NumberGiven {
  // A reason may hold any number, so the answer in front of it counts alone.
  const head = beforeReason(raw);
  if (head !== null) {
    const first = readPart(head, fraction, unit);
    if (first.answer) return first;
  }
  return readPart(raw, fraction, unit);
}

function readPart(raw: string, fraction: boolean, unit?: string): NumberGiven {
  const said = normalizeText(raw.replace(/['’]/g, '')).split(' ');
  const denied = said.some((w) => denies(w) || CANNOT.test(w));
  // "Only five" is still five: "مفيش غير خمسة".
  const only = denied && said.some((w) => /^(غير|الا)$/.test(w));
  if (denied && !only) return {};
  const kept = numbersOnly(raw, unit);
  const { text, found: every } = scanNumbers(spokenMath(kept.text));
  // "2 or 1/8" is two answers, not 2 1/8.
  const found = every.filter((n) => n.mention.kind !== 'mixed' || !text.slice(n.from, n.to).split(' ').some((w) => EITHER.test(w)));
  // "2 3/4" is read as 2, as 3/4 and as both together. The longest counts. "5 out of 10" in Arabic has readings that disagree.
  const longest = found.filter((n) => !n.mention.aside && !found.some((o) => o.from <= n.from && o.to >= n.to && o.to - o.from > n.to - n.from));
  const numbers = longest.filter((n, i) => longest[i + 1]?.from !== n.from).map((n) => ({ ...n, split: longest.filter((o) => o.from === n.from).length > 1 }));
  if (numbers.length === 0) return {};
  const gap = (i: number) => bare(text.slice(i === 0 ? 0 : numbers[i - 1].to, numbers[i].from));
  const leads = (i: number) => LEADS.some((r) => r.test(gap(i)));
  const sum = (i: number) => i > 0 && i < numbers.length && SUM.test(gap(i)) && !leads(i);
  const inSum = numbers.map((_, i) => sum(i) || sum(i + 1));
  const guess = numbers.at(-1)!.mention;

  let picked = numbers.map((_, i) => i).filter((i) => !inSum[i]);
  const either = said.some((w) => EITHER.test(w));
  // Fractions are often said with whole numbers around them: "4 days, so 8/5". In "2 or 1/8" the 2 is an answer too.
  if (fraction && !either && picked.some((i) => numbers[i].mention.kind !== 'integer')) picked = picked.filter((i) => numbers[i].mention.kind !== 'integer');
  const all = picked;
  if (!either) {
    // The last "is" or "so" with a number of its own behind it names the answer.
    const lead = picked.filter(leads).at(-1);
    if (lead !== undefined) {
      picked = picked.filter((i) => i >= lead);
      // "28, 2+3=5": the sum has its own numbers, so the 28 in front is another answer. In "7+7=14, 14+14=28" the 14 is on the way.
      const other = all.filter((i) => i < lead).at(-1);
      const onTheWay = other === undefined || inSum[other - 1];
      if (!onTheWay && other + 1 < lead && inSum[lead - 1] && !SO.test(gap(lead))) picked = all.filter((i) => i >= other);
    }
  }
  if (picked.length === 0) return { guess };
  const last = numbers[picked.at(-1)!];
  const clear = picked.every((i) => same(numbers[i].mention, last.mention)) && last.mention.sign !== 'unclear' && (fraction || !last.split) && !kept.odd;
  const unsure = (!only && NOT_QUITE.test(bare(text.slice(0, last.from)))) || OR_SO.test(bare(text.slice(last.to)));
  return clear && !unsure ? { answer: last.mention } : { guess: last.mention };
}
