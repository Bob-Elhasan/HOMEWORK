// Works out what a child meant from the words the microphone heard. Plain
// rules, no AI. Works anywhere, not only inside a lesson.
//
// The one promise: anything unclear comes back as `unsure`, never as a wrong
// answer. A mishearing is Eko's mistake, so nothing may count it against a child.

import { detectIntent } from '../../supabase/functions/_shared/tutor/intent.ts';
import { normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { extractNumbers, normalizeMath, type NumberMention } from '../../supabase/functions/_shared/tutor/numbers.ts';
import { detectSafety } from '../../supabase/functions/_shared/tutor/safety.ts';
import type { SafetyFlag } from '../../supabase/functions/_shared/tutor/types.ts';
import { hasPhrase } from '../lesson/text-answer.ts';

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
  /** A word or short phrase. `accept`: every right answer. `wrong`: wrong answers Eko has a reply for. */
  | { type: 'text'; accept: string[]; wrong?: string[] }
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

const SHOW_ME = /\b(show me|explain|draw it|teach me|(don t|dont|do not) (get|understand) (it|this|that))\b/;
const REPEAT = /^(what|pardon|sorry|huh)$|\b(say|read|tell me) (it |that |the question )?again\b|\brepeat\b|\bone more time\b/;
const NOT_SURE = /\b(not sure|no clue)\b/;
const GO_ON = /^(ok|okay|yes|yeah|yep|next|ready|go|sure|continue|carry on|let s go|lets go|i m ready|im ready|done|got it)\b/;
/** Turns "is" into "is not" and the like. "no" and "can't" are answers in their own right. */
const NEGATIVE = /^(not|never|isnt|arent|dont|doesnt|didnt|wasnt|werent|wont)$/;
const FILLER = /^(um|umm|uh|er|erm|hmm|well|so|i|think|guess|maybe|its|it|is|the|answer|say|like|a)$/;
/** How phones often write a number a child said on its own. */
const SOUNDS_LIKE: Record<string, string> = { won: '1', to: '2', too: '2', tree: '3', free: '3', for: '4', fore: '4', ate: '8', tan: '10' };
const PLACES: Record<string, number> = { first: 0, top: 0, second: 1, middle: 1, third: 2 };

const words = (text: string) => normalizeText(text.replace(/['’]/g, '')).replace(/[.%]+(?=\s|$)/g, (m) => (m.includes('%') ? '%' : '')).split(' ').filter(Boolean);

/** A single number word that the phone may have written as something else. */
function soundsLike(list: string[]): string | null {
  const left = list.filter((w) => !FILLER.test(w));
  return left.length === 1 ? (SOUNDS_LIKE[left[0]] ?? null) : null;
}

interface Hit {
  option: number;
  from: number;
  to: number;
}

function findHits(heard: string[], options: HearOption[]): Hit[] {
  const hits: Hit[] = [];
  options.forEach((option, i) => {
    for (const phrase of [option.text, ...(option.match ?? [])]) {
      const p = words(phrase);
      if (!p.length) continue;
      for (let at = 0; at + p.length <= heard.length; at++) {
        if (p.every((w, k) => heard[at + k] === w)) hits.push({ option: i, from: at, to: at + p.length });
      }
    }
  });
  // "not the same size" hides the "same" inside it.
  return hits.filter((h) => !hits.some((o) => o.from <= h.from && o.to >= h.to && o.to - o.from > h.to - h.from));
}

/** For typed words: the longest phrase wins. Returns -1 if none fits. */
export function matchTyped(text: string, options: HearOption[]): number {
  const [best] = findHits(words(text), options).sort((a, b) => b.to - b.from - (a.to - a.from));
  return best?.option ?? -1;
}

/** For spoken words: only when it clearly means one option. Returns -1 if unsure. */
export function matchSpoken(text: string, options: HearOption[]): number {
  let heard = words(text);
  if (options.some((o) => /^\d+$/.test(o.text))) {
    const digit = soundsLike(heard);
    if (digit) heard = [digit];
  }
  const hits = findHits(heard, options);
  const found = new Set(hits.map((h) => h.option));
  if (found.size === 0) {
    const place = heard.join(' ').match(/\b(first|top|second|middle|third|last|bottom) (one|answer|choice)\b/);
    if (!place) return -1;
    const index = PLACES[place[1]] ?? options.length - 1;
    return index < options.length ? index : -1;
  }
  const denied = heard.some((w, i) => NEGATIVE.test(w) && !hits.some((h) => i >= h.from && i < h.to));
  return found.size === 1 && !denied ? hits[0].option : -1;
}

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
  const list = normalizeMath(text).replace(/-/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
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

const LEADS_TO_ANSWER = /\b(is|makes|equals|gives|get|got|so)\b|=/;
const write = (m: NumberMention) => (m.kind === 'decimal' ? String(m.value) : m.text.replace(' and ', ' '));

function hearNumber(text: string, fraction: boolean): Heard {
  const digits = fraction ? null : soundsLike(words(text));
  const found = extractNumbers(digits ?? spokenMath(text));
  if (fraction) {
    const last = found.filter((m) => m.kind !== 'integer').at(-1);
    if (last) return { type: 'number', text: write(last) };
    // "eleven twelfths" often comes back as "11 12".
    return found.length === 2 ? { type: 'unsure', guess: `${found[0].text}/${found[1].text}` } : { type: 'unsure' };
  }
  if (found.length === 0) return { type: 'unsure' };
  const last = found.at(-1)!;
  if (new Set(found.map((m) => m.value)).size === 1 || LEADS_TO_ANSWER.test(text.toLowerCase())) return { type: 'number', text: write(last) };
  return { type: 'unsure', guess: last.kind === 'fraction' || last.kind === 'mixed' ? undefined : write(last) };
}

/**
 * A spoken word answer counts only when it is clearly one of the answers the
 * lesson knows, right or wrong. Anything else may be a mishearing, so it is
 * `unsure` and never a miss.
 */
function hearText(text: string, accept: string[], wrong: string[]): Heard {
  const right = accept.filter((a) => hasPhrase(text, a));
  const missed = wrong.filter((w) => hasPhrase(text, w));
  if (words(text).some((w) => NEGATIVE.test(w))) return { type: 'unsure' };
  if (right.length > 0 && missed.length === 0) return { type: 'text', text: right[0], right: true };
  if (missed.length === 1 && right.length === 0) return { type: 'text', text: missed[0], right: false };
  return { type: 'unsure' };
}

/** Reads one spoken reply. */
export function hear(text: string, expect: Expect, turn = 0): Heard {
  const flag = detectSafety(text, turn);
  if (flag) return { type: 'safety', flag };
  const plain = normalizeText(text).replace(/'/g, ' ');
  if (!plain) return { type: 'unsure' };
  if (expect.type === 'go_on') return GO_ON.test(plain) ? { type: 'go_on' } : REPEAT.test(plain) ? { type: 'repeat' } : { type: 'unsure' };

  const intent = detectIntent(text);
  if (intent === 'answer_request') return { type: 'tell_me' };
  if (REPEAT.test(plain)) return { type: 'repeat' };
  if (SHOW_ME.test(plain)) return { type: 'show_me' };
  if (expect.type === 'choice') {
    const index = matchSpoken(text, expect.options);
    if (index >= 0) return { type: 'choice', index };
  }
  if (intent === 'stuck' || NOT_SURE.test(plain)) return { type: 'stuck' };
  if (expect.type === 'text') return hearText(text, expect.accept, expect.wrong ?? []);
  return expect.type === 'choice' ? { type: 'unsure' } : hearNumber(text, expect.type === 'fraction');
}
