// Works out what a child meant from the words the microphone heard. Plain
// rules, no AI. Works anywhere, not only inside a lesson.
//
// The one promise: anything unclear comes back as `unsure`, never as a wrong
// answer. A mishearing is Eko's mistake, so nothing may count it against a child.
//
// Lessons are in English, Arabic or French, and children mix them ("okay, خمسة"),
// so every rule here looks for all three. Arabic patterns are written the way
// `normalizeText` leaves the words, see arabic.ts.

import { arabic } from '../../supabase/functions/_shared/tutor/arabic.ts';
import { detectIntent } from '../../supabase/functions/_shared/tutor/intent.ts';
import { normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { extractNumbers, mentionIs, normalizeMath, parseNumericKey, type NumberMention } from '../../supabase/functions/_shared/tutor/numbers.ts';
import { detectSafety } from '../../supabase/functions/_shared/tutor/safety.ts';
import type { SafetyFlag } from '../../supabase/functions/_shared/tutor/types.ts';
import { arabicForms, beforeReason, denies, givesReason, hasPhrase, markText, negative, turnedAround } from '../lesson/text-answer.ts';
import type { Lang } from '../lesson/types.ts';
import { numbersOnly, readNumber, valueOf } from './read-number.ts';

export { spokenMath } from './read-number.ts';

export interface HearOption {
  text: string;
  /** Other ways a child might say it. */
  match?: string[];
}

/** What kind of reply we are waiting for. `go_on`: only "okay" or "next". */
export type Expect =
  | { type: 'choice'; options: HearOption[] }
  | { type: 'number' }
  | { type: 'fraction' }
  /** A word or short phrase. `accept`: every right answer. `wrong`: wrong answers Eko has a reply for. `lang`: the lesson's language. `prompt`: the question, when the answer is a word of it. */
  | { type: 'text'; accept: string[]; wrong?: string[]; lang?: Lang; prompt?: string }
  | { type: 'go_on' };

export type Heard =
  /** Always handled first, whatever was asked. */
  | { type: 'safety'; flag: SafetyFlag }
  | { type: 'tell_me' | 'show_me' | 'stuck' | 'repeat' | 'go_on' }
  | { type: 'choice'; index: number }
  /** `text` is the number as digits, such as "11/12". */
  | { type: 'number'; text: string }
  /** A word answer that was clearly one of the expected ones. `text` is that answer as the lesson spells it. */
  | { type: 'text'; text: string; right: boolean }
  /** Not understood. `guess` is a likely number for the child to check. */
  | { type: 'unsure'; guess?: string };

const any = (rules: RegExp[], text: string) => rules.some((r) => r.test(text));

const SHOW_ME = /\b(show me|explain|draw it|teach me|(don t|dont|do not) (get|understand) (it|this|that))\b/;
const SHOW_ME_AR_FR = [
  arabic('(?:وريني|وريهالي|ورني|ورهالي|فهمني|فهميني|فهمهالي|علمني|علميني|اشرح|اشرحي|اشرحلي|اشرحيلي|اشرحها|اشرحهالي|ارني|اريني|ارسمها|ارسمهالي|ارسملي|ارسميلي|وضح لي|وضحلي|وضحهالي|(?:اديني|اعطني|هات|عايز|عايزه|عاوز|عاوزه|اريد|ممكن) (?:مثال|مثالا|مثل|شرح|الشرح))'),
  /\b(montre|montres|explique|expliques|dessine|apprends) (moi|nous)\b|\bfais (moi )?voir\b|\b(tu peux|peux tu|tu pourrais|pourrais tu) (m |me |le |l |la )*(montrer|expliquer|dessiner)\b|\b(donne|donne moi|je veux|je voudrais) (un|une) (exemple|explication)\b|^explique( (ca|le|la|encore))?( s il te plait| stp)?$/,
];
/** "I don't get it" in Arabic and French. Looked for after the options, because a lesson may offer it as one. */
const NOT_CLEAR = [
  arabic('(?:مش|مو|ما|لست|لا) ?(?:فاهم|فاهمه|فاهمين)|(?:ما ?|م)(?:فهمتش|بفهمش)|(?:لا|لم) افهم|ما فهمت|مش واضح|مش واضحه|غير واضح'),
  /\b(comprends|pige|capte) (pas|rien)\b|\b(pas|rien) compris\b|\bpas clair\b/,
];
const REPEAT = /^(what|pardon|sorry|huh)$|\b(say|read|tell me) (it |that |the question )?again\b|\brepeat\b|\bone more time\b/;
const REPEAT_AR_FR = [
  // "عيد" is also a feast and "أعد" is also "I count", so these need the words around them.
  arabic('(?:قول|قولي|قلها|قولها|قوليها|اقرا|اقراي|اقري|اقراها|اقريها|عيد|عيدي|اعد|اعيدي|كرر|كرري|قوللي|احكي)(?: لي)?(?: (?:السوال|الكلام|الجمله|ده|دي|كده))? (?:تاني|ثانيه|تانيه|مره تانيه|مره ثانيه|مره اخري|كمان مره|من الاول|من فضلك)|(?:عيد|عيدي|اعد|اعيدي|كرر|كرري|اقرا|اقري) (?:السوال|الكلام)|(?:عيدها|عيديها|عيدهالي|عيدلي|كررها|كرريها|اعدها)|(?:مش سامع|مش سامعه|ما ?سمعتش|مسمعتش|لم اسمع|ما سمعت)'),
  /^(ايه|ايه ده|ايه تاني|نعم ايه|ماذا|ماذا قلت|عفوا|افندم|قلت ايه|قلتي ايه|بتقول ايه|بتقولي ايه|تاني|تاني كده|مره تانيه|مره ثانيه|مره اخري|كمان مره|(من فضلك |لو سمحت |ممكن )(تاني|مره تانيه|مره اخري|كمان مره))$/,
  /^(quoi|pardon|hein|comment|comment ca|encore|encore une fois|une autre fois|tu (as|a) dit quoi|t as dit quoi|c etait quoi( la question)?|quelle (etait|est) la question)$|^(?:s il te plait )?(repete|repetes|repeter|redis|relis)( (moi|le|la|ca|encore|une fois|la question|la phrase|s il te plait|stp))*$|\b(tu peux|peux tu|tu pourrais|pourrais tu|est ce que tu peux) (me |le |la )*(repeter|redire|relire)\b|\b(redis|repete|relis) (moi|le|la|ca) |\b(dis|lis) (le |la |moi |ca )*(encore|a nouveau)\b|\b(pas|rien) (bien )?entendu\b/,
];
const asksForHelp = (plain: string) => any(REPEAT_AR_FR, plain) || any(SHOW_ME_AR_FR, plain);
const NOT_SURE = [
  /\b(not sure|no clue)\b/,
  arabic('(?:مش|لست|غير|مو) (?:متاكد|متاكده|واثق|واثقه)'),
  /\bpas (tres |trop |vraiment |du tout )?(sure?|certaine?)( du tout)?$|\bsuis pas (tres |trop )?(sure?|certaine?)\b/,
];
const GO_ON = [
  /^(ok|okay|yes|yeah|yep|next|ready|go|sure|continue|carry on|let s go|lets go|i m ready|im ready|done|got it)\b/,
  /^(?:و)?(?:نعم|ايوه|ايوا|اه|اها|تمام|ماشي|اوك|اوكي|اوكيه|طيب|حاضر|يلا|هيا|جاهز|جاهزه|انا جاهز|انا جاهزه|مستعد|مستعده|انا مستعد|انا مستعده|خلاص|خلصت|فهمت|التالي|اللي بعده|بعده|كمل|كملي|نكمل|لنكمل|موافق|موافقه|حسنا|اكيد|طبعا|لنبدا|نبدا|حلو|ممتاز)(?!\p{L})/u,
  /^(oui|ouais|ouaip|d accord|dac|vas y|allez|on y va|allons y|suivante?|la suite|continuons|on continue|prete?|je suis prete?|c est bon|c est parti|compris|j ai compris|bien sur|j ai fini|fini|parfait|super)\b/,
];
const FILLER = /^(um|umm|uh|er|erm|hmm|well|so|i|think|guess|maybe|its|it|is|the|answer|say|like|a)$/;
const FILLER_FR = /^(euh|heu|hum|hein|mmm?|bah|ben|bon|alors|donc|je|j|dirais|dis|crois|pense|que|qu|c|est|ca|fait|la|le|les|l|d|de|reponse|peut|etre|il|y|a|en|ai|trouve|voila|oui)$/;
const FILLER_AR = /^[وف]?(ام+|مم+|هم+|اه+|ايوه|يعني|اعتقد|اظن|انا|انه|انها|ان|هو|هي|هما|ده|دي|دا|هذا|هذه|ممكن|يمكن|ربما|الاجابه|اجابه|الجواب|الحل|تقريبا|طيب|بص|بصي|الرقم|العدد|بقي|يبقي|تبقي|خلاص|اكيد|الناتج|يساوي)$/;
const filler = (w: string) => FILLER.test(w) || FILLER_FR.test(w) || FILLER_AR.test(w);
/** How phones often write a number a child said on its own. */
const SOUNDS_LIKE: Record<string, string> = {
  won: '1', to: '2', too: '2', tree: '3', free: '3', for: '4', fore: '4', ate: '8', mine: '9', tan: '10',
  // French: deux, cinq, six, sept, vingt.
  eux: '2', sain: '5', saint: '5', scie: '6', cis: '6', cet: '7', cette: '7', vin: '20', vins: '20',
  // Arabic: number words written a little off.
  تنين: '2', تلاتا: '3', طلاته: '3', ثلاثا: '3', اربعا: '4', خمسا: '5', ستا: '6', سبعا: '7', تمانيا: '8', ثمانيا: '8', تمينه: '8', تسعا: '9', عشرا: '10',
};
const PLACES: Record<string, number> = { first: 0, top: 0, second: 1, middle: 1, third: 2 };

const ELISION = /(?<!\p{L})([cdjlmnst]|qu|jusqu|lorsqu|puisqu)['’](?=\p{L})/giu;
/** "l'eau" is two words, "don't" is one. */
const words = (text: string) =>
  normalizeText(text.replace(/œ/gi, 'oe').replace(ELISION, '$1 ').replace(/['’]/g, ''))
    .replace(/[.%]+(?=\s|$)/g, (m) => (m.includes('%') ? '%' : ''))
    .split(' ')
    .filter(Boolean);

/** A single number word that the phone may have written as something else. */
function soundsLike(list: string[]): string | null {
  const left = list.filter((w) => !filler(w));
  return left.length === 1 ? (SOUNDS_LIKE[left[0]] ?? null) : null;
}

interface Hit {
  option: number;
  from: number;
  to: number;
}

type Same = (heard: string, option: string, first: boolean) => boolean;
const exactly: Same = (a, b) => a === b;

const withoutAl = (w: string) => (/^ال[\u0621-\u064A]{3,}$/.test(w) ? w.slice(2) : w);
const SAME_WORD: Record<string, string> = { ايوه: 'نعم', ايوا: 'نعم', اه: 'نعم', اها: 'نعم', اجل: 'نعم', ouais: 'oui', ouaip: 'oui', nan: 'non' };
/** "بالماء" for "الماء", "شمس" for "الشمس", "أيوه" for "نعم". */
const nearly: Same = (a, b, first) => {
  const want = arabicForms(withoutAl(b))[0];
  const said = SAME_WORD[a] ?? a;
  return said === b || arabicForms(withoutAl(said)).slice(0, first ? 2 : 1).includes(want);
};
const FR_ARTICLE = /^(le|la|les|l|un|une|des|du|de|d)$/;
/** "Le sujet" may be said as "sujet". */
function withoutArticle(p: string[]): string[] {
  const at = p.findIndex((w) => !FR_ARTICLE.test(w));
  return at > 0 ? p.slice(at) : p;
}

function findHits(heard: string[], options: HearOption[]): Hit[] {
  const look = (same: Same, trim: (p: string[]) => string[]) => {
    const hits: Hit[] = [];
    options.forEach((option, i) => {
      for (const phrase of [option.text, ...(option.match ?? [])]) {
        const p = trim(words(phrase));
        if (!p.length) continue;
        for (let at = 0; at + p.length <= heard.length; at++) {
          if (p.every((w, k) => same(heard[at + k], w, k === 0))) hits.push({ option: i, from: at, to: at + p.length });
        }
      }
    });
    // "not the same size" hides the "same" inside it.
    return hits.filter((h) => !hits.some((o) => o.from <= h.from && o.to >= h.to && o.to - o.from > h.to - h.from));
  };
  const hits = look(exactly, (p) => p);
  // Only when nothing fits word for word, small Arabic and French differences are let go.
  return hits.length > 0 ? hits : look(nearly, withoutArticle);
}

/** True if a "no" word stands outside every option that was heard: "مش كفاية", "ce n'est pas l'eau". */
const saidNo = (heard: string[], hits: Hit[]) =>
  heard.some((w, i) => !hits.some((h) => i >= h.from && i < h.to) && (negative(w) || (/^[وف]?ما$/.test(w) && hits.some((h) => h.from === i + 1))));

const SAYS_YES = /^(yes|yeah|yep|yup|oui|ouais|ouaip|si|نعم|ايوه|ايوا|اه|اجل|بلي)$/;
const SAYS_NO = /^(no|nope|nah|non|nan|لا|كلا)$/;
/** The same, and "without roots", "the opposite of up", "water or something". "No light" too, unless the option itself is a "no". */
const deniedOutside = (heard: string[], hits: Hit[], options: HearOption[]) =>
  saidNo(heard, hits) || hits.some((h) => turnedAround(heard, h) || (heard[h.from - 1] === 'no' && !hits.some((o) => o.to === h.from) && opensWith(words(options[h.option].text)) !== 'no'));

/** Whether a reply or an option opens with a yes or a no. */
function opensWith(list: string[]): 'yes' | 'no' | null {
  for (const w of list) {
    if (SAYS_YES.test(w)) return 'yes';
    if (SAYS_NO.test(w)) return 'no';
    if (!filler(w)) return null;
  }
  return null;
}
/** A reply that opens with "no" never picks the "yes" option, unless that "no" is in the option's own words. */
function contradicts(heard: string[], hits: Hit[], options: HearOption[], picked: number): boolean {
  const option = options[picked];
  const rest = heard.map((w, i) => (hits.some((h) => h.option === picked && i >= h.from && i < h.to) ? '' : w));
  const [child, wants] = [opensWith(rest), opensWith(words(option.text))];
  return child !== null && wants !== null && child !== wants && detectIntent(option.text) !== 'stuck';
}

/** Options that are numbers with a minus among them: "4" and "-4" are two answers. Null if the options are not like that. */
function signedOption(text: string, options: HearOption[]): number | null {
  const values = options.map((o) => parseNumericKey(o.text));
  if (!values.some((v) => v !== null && v < 0) || extractNumbers(text).length === 0) return null;
  const { answer } = readNumber(text);
  return answer ? values.findIndex((v) => v !== null && mentionIs(answer, v)) : -1;
}

/** True if another number stands beside the option that was picked: "5 or 6", "5 6" for the option "6". "3 and 3 is 6" is fine. */
function anotherNumber(text: string, heard: string[], hits: Hit[], option: HearOption): boolean {
  const own = extractNumbers(option.text);
  if (own.length !== 1) return false;
  const value = valueOf(own[0]);
  const rest = heard.filter((_, i) => !hits.some((h) => i >= h.from && i < h.to)).join(' ');
  const { answer } = readNumber(text);
  // "-4" is not the option "4".
  if (answer && value !== 0 && parseNumericKey(option.text) !== null && Math.abs(valueOf(answer) + value) < 1e-9) return true;
  // "One" and "un" are also just little words.
  return extractNumbers(numbersOnly(rest).text).some((m) => (m.value !== 1 || /\b1\b/.test(rest)) && Math.abs(m.value - Math.abs(value)) > 1e-9) && !(answer && Math.abs(valueOf(answer) - value) < 1e-9);
}

const STARTS = /^(they|re|theyre|are|it|its|is|this|that|thats|there|c|est|ce|sont|ils|elles|هو|هي|هذا|هذه|هم)$/;

/** The one option the words name. -1: none, more than one, or it was denied. */
function onlyOption(text: string, heard: string[], options: HearOption[]): number {
  const all = findHits(heard, options);
  // "Not the same" hides the "same size" it runs into.
  const shown = all.filter((h) => !all.some((o) => o.from < h.to && o.to > h.from && o.to - o.from > h.to - h.from));
  // "They are" may be a way to say one option, and only the start of "they are different".
  const starts = (h: Hit) => heard.slice(h.from, h.to).every((w) => STARTS.test(w));
  const hits = shown.filter((h) => !starts(h) || !shown.some((o) => o.from >= h.to && !starts(o)));
  if (hits.length === 0 || new Set(hits.map((h) => h.option)).size > 1) return -1;
  const { option } = hits[0];
  return deniedOutside(heard, hits, options) || contradicts(heard, hits, options, option) || anotherNumber(text, heard, hits, options[option]) ? -1 : option;
}

/** Reads the whole reply. If that is unclear, the part in front of a "because" counts alone: "the salt, because the sand can't dissolve". */
function withReason(text: string, options: HearOption[], match: (part: string) => number): number {
  const whole = match(text);
  const head = whole < 0 && !givesReason(options.flatMap((o) => [o.text, ...(o.match ?? [])])) ? beforeReason(text) : null;
  return head === null ? whole : match(head);
}

/** For typed words. Returns -1 if no option fits, or more than one. */
export const matchTyped = (text: string, options: HearOption[]): number => withReason(text, options, (part) => signedOption(part, options) ?? onlyOption(part, words(part), options));

/** Which place a child named in Arabic or French. -1 counts from the end, 'middle' is the middle one. */
const PLACE_WORDS: Record<string, number | 'middle'> = {
  الاول: 0, الاولي: 0, اول: 0, فوق: 0, الثاني: 1, الثانيه: 1, التاني: 1, التانيه: 1, تاني: 1, ثاني: 1, الثالث: 2, الثالثه: 2, التالت: 2, التالته: 2, تالت: 2, ثالث: 2,
  الرابع: 3, الرابعه: 3, رابع: 3, الاخير: -1, الاخيره: -1, اخر: -1, تحت: -1, الوسط: 'middle', الوسطاني: 'middle', الاوسط: 'middle', النص: 'middle',
  premier: 0, premiere: 0, haut: 0, deuxieme: 1, second: 1, seconde: 1, troisieme: 2, quatrieme: 3, dernier: -1, derniere: -1, bas: -1, milieu: 'middle',
};
/** These name a place only with "one" or "the one" next to them: "تاني" alone is "again". */
const NEEDS_ONE = /^(اول|تاني|ثاني|تالت|ثالث|رابع|اخر|فوق|تحت|النص|haut|bas|milieu|second|seconde)$/;
const ONE = /^(واحد|واحده|اختيار|اجابه|اللي|le|la|celui|celle|reponse|choix)$/;
const PLACE_TALK = /^(واحد|واحده|اختيار|الاختيار|اجابه|الاجابه|اللي|في|celui|celle|reponse|choix|du|au|numero|option)$/;

/** "the second one", "التانية", "la dernière". Only when that is all the child said. */
function placeNamed(heard: string[], count: number): number {
  const english = heard.join(' ').match(/\b(first|top|second|middle|third|last|bottom) (one|answer|choice)\b/);
  let index: number | 'middle' = -2;
  if (english) index = PLACES[english[1]] ?? -1;
  else {
    const left = heard.filter((w) => !filler(w) && !PLACE_TALK.test(w));
    if (left.length !== 1 || !(left[0] in PLACE_WORDS)) return -1;
    if (NEEDS_ONE.test(left[0]) && !heard.some((w) => ONE.test(w))) return -1;
    index = PLACE_WORDS[left[0]];
  }
  if (index === 'middle') return count === 3 ? 1 : -1;
  if (index === -1) return count - 1;
  return index >= 0 && index < count ? index : -1;
}

/** "اتناشر" for the option "12". Only when every option holds one number at most. */
function numberNamed(text: string, options: HearOption[]): number {
  const { answer } = readNumber(text);
  const offered = options.map((o) => {
    if (words(o.text).length > 3) return null;
    const values = new Set(extractNumbers(o.text).map((m) => m.value));
    return values.size === 0 ? null : values.size === 1 ? [...values][0] : undefined;
  });
  if (!answer || offered.includes(undefined)) return -1;
  const fits = offered.flatMap((v, i) => (v !== null && v === valueOf(answer) ? [i] : []));
  return fits.length === 1 ? fits[0] : -1;
}

/** For spoken words: only when it clearly means one option. Returns -1 if unsure. */
export const matchSpoken = (text: string, options: HearOption[]): number =>
  withReason(text, options, (part) => {
    const signed = signedOption(part, options);
    if (signed !== null) return signed;
    let heard = words(part);
    if (options.some((o) => /^\d+$/.test(o.text))) {
      const digit = soundsLike(heard);
      if (digit) heard = [digit];
    }
    if (findHits(heard, options).length > 0) return onlyOption(part, heard, options);
    if (saidNo(heard, [])) return -1;
    const place = placeNamed(heard, options.length);
    return place >= 0 ? place : numberNamed(part, options);
  });

const write = (m: NumberMention) => `${m.sign === 'minus' ? '-' : ''}${m.kind === 'decimal' ? m.value : m.text.replace(' and ', ' ')}`;
/** One word that is a fraction only because a fraction was asked for: "خمس" is five or a fifth. */
const LONE_FRACTION: Record<string, string> = {
  خمس: '1/5', سبع: '1/7', تسع: '1/9', عشر: '1/10', ثمن: '1/8', تمن: '1/8', خمسين: '2/5', سبعين: '2/7', تسعين: '2/9', النص: '1/2',
  moitie: '1/2', demi: '1/2', demie: '1/2', tiers: '1/3', quart: '1/4',
};
function loneFraction(text: string): string {
  const left = words(text).filter((w) => !filler(w));
  const named = left.length === 1 ? LONE_FRACTION[left[0]] : undefined;
  // Phones write "trois quarts" as "3 quarts".
  return named ?? normalizeMath(text).replace(/(\d+) quarts?\b/g, '$1/4').replace(/(\d+) tiers\b/g, '$1/3');
}

function hearNumber(raw: string, fraction: boolean): Heard {
  const said = words(raw);
  // "1 250" may be one number or two. The child checks it.
  const spaced = said.some(denies) ? null : /(?<![\d ] ?)([1-9]\d?) (?!000)(\d{3})(?! ?\d)/.exec(raw);
  if (spaced && !fraction) return { type: 'unsure', guess: spaced[1] + spaced[2] };
  const { answer, guess } = readNumber(fraction ? loneFraction(raw) : (soundsLike(said) ?? raw), { fraction });
  // A lone whole number is not a fraction yet.
  if (answer && !(fraction && answer.kind === 'integer')) return { type: 'number', text: write(answer) };
  if (!fraction) return guess && guess.kind !== 'fraction' && guess.kind !== 'mixed' ? { type: 'unsure', guess: write(guess) } : { type: 'unsure' };
  if (guess?.sign === 'unclear') return { type: 'unsure', guess: write(guess) };
  // "eleven twelfths" often comes back as "11 12".
  const pair = guess ? extractNumbers(raw).filter((m) => !m.aside) : [];
  return pair.length === 2 && pair.every((m) => m.kind === 'integer') ? { type: 'unsure', guess: `${write(pair[0])}/${pair[1].text}` } : { type: 'unsure' };
}

/**
 * A spoken word answer counts only when it is clearly one of the answers the
 * lesson knows, right or wrong. Anything else may be a mishearing, so it is
 * `unsure` and never a miss.
 */
function hearText(text: string, accept: string[], wrong: string[], lang?: Lang, prompt?: string): Heard {
  const m = markText(text, accept, wrong, { lang, prompt });
  return m && m.type !== 'unclear' ? { type: 'text', text: m.text, right: m.type === 'right' } : { type: 'unsure' };
}

/** Reads one spoken reply. */
export function hear(text: string, expect: Expect, turn = 0): Heard {
  const flag = detectSafety(text, turn);
  if (flag) return { type: 'safety', flag };
  const plain = normalizeText(text).replace(/'/g, ' ');
  if (!plain) return { type: 'unsure' };
  if (expect.type === 'go_on') {
    if (any(NOT_CLEAR, plain)) return { type: 'unsure' };
    return any(GO_ON, plain) ? { type: 'go_on' } : REPEAT.test(plain) || any(REPEAT_AR_FR, plain) ? { type: 'repeat' } : { type: 'unsure' };
  }

  const intent = detectIntent(text);
  if (intent === 'answer_request') return { type: 'tell_me' };
  if (REPEAT.test(plain)) return { type: 'repeat' };
  if (SHOW_ME.test(plain)) return { type: 'show_me' };
  // An option may use the very words of a request ("علمني", "تاني", "Je ne sais
  // pas"), so the lesson's own words are looked for before those requests.
  const own = (phrases: string[]) => !asksForHelp(plain) || phrases.some((p) => asksForHelp(normalizeText(p)) && hasPhrase(text, p));
  if (expect.type === 'choice') {
    const index = matchSpoken(text, expect.options);
    if (index >= 0 && own([expect.options[index].text, ...(expect.options[index].match ?? [])])) return { type: 'choice', index };
  }
  const known = expect.type === 'text' ? [...expect.accept, ...(expect.wrong ?? [])] : [];
  const answer = expect.type === 'text' ? hearText(text, expect.accept, expect.wrong ?? [], expect.lang, expect.prompt) : null;
  // "لا أعرف" may be the very answer. Then it is not a call for help.
  if (answer?.type === 'text' && (intent !== 'stuck' || detectIntent(answer.text) === 'stuck') && own(known)) return answer;
  if (any(REPEAT_AR_FR, plain)) return { type: 'repeat' };
  if (any(SHOW_ME_AR_FR, plain) || any(NOT_CLEAR, plain)) return { type: 'show_me' };
  if (intent === 'stuck' || any(NOT_SURE, plain)) return { type: 'stuck' };
  if (answer) return answer;
  return expect.type === 'choice' ? { type: 'unsure' } : hearNumber(text, expect.type === 'fraction');
}
