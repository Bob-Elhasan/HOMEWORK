import { detectIntent } from '../../supabase/functions/_shared/tutor/intent.ts';
import { hear } from '../voice/hear.ts';
import { extractNumbers, mentionEquals, normalizeMath } from '../../supabase/functions/_shared/tutor/numbers.ts';
import type { CheckItem, Outcome } from './check.ts';

/** The last number said, with its sign: "minus five" is -5. */
function lastNumber(raw: string) {
  const text = normalizeMath(raw).replace(/[−–]/g, '-').replace(/\b(minus|negative)\b/g, '-').replace(/%|\bpercent\b/g, '');
  const said = extractNumbers(text).at(-1);
  if (!said) return undefined;
  // The sign counts only in front of the whole answer: "6 - 5" is not -5.
  const negative = /(^|[^\da-z\s)]|\b(?:is|its|it's|be|say|think|answer)\b)\s*-\s*[\da-z./ ]+$/.test(text.trim()) || /^-/.test(text.trim());
  return { ...said, negative };
}

/** Marks what a child said, typed or tapped. Null means it held no answer, which is never a miss. */
export function markAnswer(item: CheckItem, said: string): Outcome | null {
  const text = said.trim();
  if (item.choices.includes(text)) return text === item.answer ? 'correct' : 'wrong';
  if (detectIntent(text)) return 'dont_know';
  const number = lastNumber(text);
  if (!number) return null;
  if (item.pick) {
    const choice = item.choices.find((c) => {
      const n = lastNumber(c)!;
      return n.text === number.text && n.negative === number.negative;
    });
    return choice === undefined ? null : choice === item.answer ? 'correct' : 'wrong';
  }
  const key = lastNumber(item.answer)!;
  return number.negative === key.negative && mentionEquals(number, key.value) ? 'correct' : 'wrong';
}

/**
 * Marks what the microphone heard. Stricter than typing: anything that isn't
 * clearly one of the item's answers is null, because it may be a mishearing.
 */
export function markSpoken(item: CheckItem, said: string): Outcome | null {
  const heard = hear(said, { type: item.answer.includes('/') ? 'fraction' : 'number' });
  if (heard.type === 'stuck' || heard.type === 'tell_me' || heard.type === 'show_me') return 'dont_know';
  if (heard.type !== 'number') return null;
  // `hear` drops the sign. "Six minus five" is a sum, not minus five.
  const [before, ...after] = said.toLowerCase().split(/\b(?:is|makes|equals|gives|get|got|so)\b|=/).at(-1)!.split(/\b(?:minus|negative)\b|[-−–](?=\s*\d)/);
  const negative = after.length > 0;
  if (negative && extractNumbers(normalizeMath(before)).length) return null;
  const number = lastNumber(heard.text)!;
  const choice = item.choices.find((c) => {
    const n = lastNumber(c)!;
    return n.negative === negative && mentionEquals(number, n.value);
  });
  return choice === undefined ? null : markAnswer(item, choice);
}
