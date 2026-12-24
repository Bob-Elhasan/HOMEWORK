// Marks an answer in the quick math check. Numbers are read by the same rules
// as in lessons (src/voice/read-number.ts), so "28 cm2" and "28 because 7x4"
// are 28, and "5 or 28" and "not 28" are no answer yet.

import { detectIntent } from '../../supabase/functions/_shared/tutor/intent.ts';
import { mentionIs, type NumberMention } from '../../supabase/functions/_shared/tutor/numbers.ts';
import { beforeReason } from '../lesson/text-answer.ts';
import { hear } from '../voice/hear.ts';
import { readNumber, valueOf } from '../voice/read-number.ts';
import type { CheckItem, Outcome } from './check.ts';

/** "25%" and "25 percent" are 25 here: the question already says what is counted. */
const noPercent = (text: string) => text.replace(/[%٪]|\bper ?cent\b/gi, ' ');

/** The one number that was clearly given as the answer. */
const numberIn = (item: CheckItem, text: string): NumberMention | undefined =>
  // Anything but a whole number may be given as a fraction: "seventeen and a half".
  readNumber(noPercent(text), { fraction: !/^-?\d+%?$/.test(item.answer) }).answer;

/** The choice that was named. "One half" is worth the same as "4/8", but where the child picks one it is not that choice. */
const choiceNamed = (item: CheckItem, given: NumberMention) =>
  item.choices.find((c) => {
    const own = numberIn(item, c)!;
    return item.pick && c.includes('/') ? own.text === given.text && own.sign === given.sign : mentionIs(given, valueOf(own));
  });

/** What was said in front of a "because", if that holds an answer. A reason may say anything: "28 because my teacher told me". */
function answerPart(item: CheckItem, text: string): string {
  const head = beforeReason(text);
  return head !== null && numberIn(item, head) ? head : text;
}

/** Marks what a child typed or tapped. Null means it held no clear answer. Then Eko asks again, and it is never a miss. */
export function markAnswer(item: CheckItem, said: string): Outcome | null {
  const text = answerPart(item, said.trim());
  if (item.choices.includes(text)) return text === item.answer ? 'correct' : 'wrong';
  if (detectIntent(text)) return 'dont_know';
  const given = numberIn(item, text);
  if (!given) return null;
  const choice = choiceNamed(item, given);
  if (choice !== undefined) return choice === item.answer ? 'correct' : 'wrong';
  return item.pick ? null : 'wrong';
}

/**
 * Marks what the microphone heard. Stricter than typing: anything that isn't
 * clearly one of the item's answers is null, because it may be a mishearing.
 */
export function markSpoken(item: CheckItem, said: string): Outcome | null {
  const heard = hear(noPercent(answerPart(item, said)), { type: item.answer.includes('/') ? 'fraction' : 'number' });
  if (heard.type === 'stuck' || heard.type === 'tell_me' || heard.type === 'show_me') return 'dont_know';
  const given = heard.type === 'number' ? numberIn(item, heard.text) : undefined;
  const choice = given && choiceNamed(item, given);
  return choice === undefined ? null : choice === item.answer ? 'correct' : 'wrong';
}
