// Reads short spoken or typed replies while a child meets Eko, in English,
// Arabic (standard and Egyptian) and French.
import { arabic } from '../../supabase/functions/_shared/tutor/arabic.ts';
import { detectIntent } from '../../supabase/functions/_shared/tutor/intent.ts';
import { normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { hasPhrase } from '../lesson/text-answer.ts';

/** "No problem" and "why not" hold a "no" but mean yes. */
const YES_ANYWAY = [
  arabic('(?:لا|مفيش|مافيش) (?:مشكله|باس|مانع)|(?:ليه|لم|لماذا) لا'),
  /\bpas de (?:probleme|souci)s?\b|\bpourquoi pas\b/,
];
const NO = [
  /\b(no|nope|nah|not|wrong|isn t|aint)\b/,
  arabic('لا|لاء|كلا|مش|مو|ليس|ليست|لست|غلط|خطا|خاطي|خاطيه|ولا'),
  /\b(non|nan|pas|faux|fausse|incorrecte?|jamais)\b/,
];
const YES = [
  /\b(yes|yeah|yep|yup|yea|right|correct|sure|ok|okay|got it|that s me|i am|start|ready|perfect|good)\b/,
  arabic('نعم|ايوه|ايوا|اه|اها|اجل|صح|صحيح|مظبوط|مضبوط|بالظبط|بالضبط|تمام|ماشي|اوك|اوكي|اوكيه|اكيد|طبعا|موافق|موافقه|فهمت|حسنا|طيب|حاضر|يلا|هيا|جاهز|جاهزه|مستعد|مستعده|ممتاز|حلو|(?:ده|دي|هذا|هذه) انا|انا (?:هو|هي)'),
  /\b(oui|ouais|ouaip|si|d accord|dac|exact|exactement|correcte?|juste|vrai|bien sur|parfait|prete?|compris|c est (?:bien )?(?:ca|moi|bon)|on y va|allez|vas y|super|bien)\b/,
];
const NONE = [
  /\b(not sure|none|don t know|nothing)\b/,
  arabic('(?:مش|لست|غير) (?:متاكد|متاكده)|ولا (?:واحد|واحده|حاجه|درس|موضوع)|لا شيء|لا شي|مفيش|مافيش|مفيش حاجه|غير ذلك|حاجه تانيه'),
  /\b(aucune?|rien|pas sure?|autre chose|ni l un ni l autre)\b/,
];
const any = (rules: RegExp[], t: string) => rules.some((r) => r.test(t));

const clean = (text: string) => normalizeText(text.replace(/['’]/g, ' '));

/** True for yes, false for no, null when it is neither. "That's not right" is a no. */
export function yesOrNo(text: string): boolean | null {
  const t = clean(text);
  return any(YES_ANYWAY, t) ? true : any(NO, t) ? false : any(YES, t) ? true : null;
}

/** The topic a child named, 'unsure', or null when it could be more than one. */
export function whichTopic<T extends { topic: string }>(text: string, topics: T[]): T | 'unsure' | null {
  const t = ` ${clean(text)} `;
  const exact = topics.filter(({ topic }) => t.includes(` ${clean(topic)} `));
  // "كسور" for "الكسور", "fractions" for "les fractions".
  const named = exact.length > 0 ? exact : topics.filter(({ topic }) => hasPhrase(text, topic));
  if (named.length === 1) return named[0];
  return named.length === 0 && (detectIntent(text) === 'stuck' || any(NONE, t)) ? 'unsure' : null;
}
