// Reads short spoken or typed replies while a child meets Eko.
import { detectIntent } from '../../supabase/functions/_shared/tutor/intent.ts';
import { normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';

const NO = /\b(no|nope|nah|not|wrong|isn t|aint)\b/;
const YES = /\b(yes|yeah|yep|yup|yea|right|correct|sure|ok|okay|got it|that s me|i am|start|ready|perfect|good)\b/;

const clean = (text: string) => normalizeText(text.replace(/['’]/g, ' '));

/** True for yes, false for no, null when it is neither. "That's not right" is a no. */
export function yesOrNo(text: string): boolean | null {
  const t = clean(text);
  return NO.test(t) ? false : YES.test(t) ? true : null;
}

/** The topic a child named, 'unsure', or null when it could be more than one. */
export function whichTopic<T extends { topic: string }>(text: string, topics: T[]): T | 'unsure' | null {
  const t = ` ${clean(text)} `;
  const named = topics.filter(({ topic }) => t.includes(` ${clean(topic)} `));
  if (named.length === 1) return named[0];
  return named.length === 0 && (detectIntent(text) === 'stuck' || /\b(not sure|none|don t know|nothing)\b/.test(t)) ? 'unsure' : null;
}
