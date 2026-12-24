// Finds every number a piece of text mentions, in any common spelling, so the
// leak guard and the grader can compare them with a lesson's answer key.
//
// Handles: 11/12, 11 / 12, 11 over 12, 11 out of 12, 11 divided by 12,
// eleven twelfths, eleven-twelfths, a twelfth, one and a half, 2 3/4,
// 0.9167, 91.7%, unicode fractions (½), and Arabic-Indic digits (١١/١٢).
// Numbers said in Arabic or French words are turned into digits first by
// number-words.ts, and 3,5 (the decimal comma) is read as 3.5.

import { readNumberWords } from "./number-words.ts";

export interface NumberMention {
  value: number;
  /** Decimal places written, for rounding-aware comparison of decimals. */
  decimals: number;
  kind: "integer" | "decimal" | "fraction" | "percent" | "mixed";
  text: string;
  /**
   * A minus sign goes with the number: "-4", "minus 4", "سالب 4", "4 below
   * zero". `value` and `text` stay without it, so the leak guard keeps matching
   * the bare number too. "unclear": there is a dash, but it may not be a minus.
   */
  sign?: "minus" | "unclear";
  /** The zero of "4 below zero". The guard reads it, but it is nobody's answer. */
  aside?: true;
}

const UNITS: Record<string, number> = {
  zero: 0, one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};
// Ordinal words used as fraction denominators ("three fourths").
const ORDINALS: Record<string, number> = {
  half: 2, halves: 2, third: 3, thirds: 3, fourth: 4, fourths: 4, quarter: 4,
  quarters: 4, fifth: 5, fifths: 5, sixth: 6, sixths: 6, seventh: 7,
  sevenths: 7, eighth: 8, eighths: 8, ninth: 9, ninths: 9, tenth: 10,
  tenths: 10, eleventh: 11, elevenths: 11, twelfth: 12, twelfths: 12,
  thirteenth: 13, thirteenths: 13, fourteenth: 14, fourteenths: 14,
  fifteenth: 15, fifteenths: 15, sixteenth: 16, sixteenths: 16,
  seventeenth: 17, seventeenths: 17, eighteenth: 18, eighteenths: 18,
  nineteenth: 19, nineteenths: 19, twentieth: 20, twentieths: 20,
  thirtieth: 30, thirtieths: 30, fortieth: 40, fortieths: 40, fiftieth: 50,
  fiftieths: 50, sixtieth: 60, sixtieths: 60, seventieth: 70,
  seventieths: 70, eightieth: 80, eightieths: 80, ninetieth: 90,
  ninetieths: 90, hundredth: 100, hundredths: 100,
};
// "a" and "an" count as 1 only when an ordinal follows ("a twelfth").
// Ordinals like "second" and "first" are left out on purpose: "two seconds"
// and "the first step" are not fractions.
const AMBIGUOUS_ALONE = new Set(["a", "an"]);

const ORDINAL_SUFFIXES = new Set(["th", "ths", "nd", "nds", "rd", "rds"]);

const UNICODE_FRACTIONS: Record<string, string> = {
  "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅕": "1/5",
  "⅖": "2/5", "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6", "⅛": "1/8",
  "⅜": "3/8", "⅝": "5/8", "⅞": "7/8", "⅐": "1/7", "⅑": "1/9", "⅒": "1/10",
};

/** Lowercases and maps Arabic-Indic digits, unicode fractions and slashes. */
export function normalizeMath(text: string): string {
  let t = text.normalize("NFKC").toLowerCase();
  // NFKC turns ½ into "1⁄2" with a fraction slash; map leftovers too.
  for (const [ch, rep] of Object.entries(UNICODE_FRACTIONS)) {
    t = t.split(ch).join(` ${rep} `);
  }
  t = t.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  t = t.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  // The real minus sign, and the short dashes phones and keyboards put in its place.
  // A dash with a space on both sides is a pause in the sentence, and stays one.
  t = t.replace(/[\u2010-\u2012\u2212\uFE63]|(?<!\s)\u2013|\u2013(?!\s)/g, "-");
  t = t.replace(/[⁄∕÷]/g, "/").replace(/٫/g, ".").replace(/٪/g, "%");
  // "12 000" and "1 250" are how French and many Arabic books space thousands.
  t = t.replace(/(?<![\d.,/]|[\d.,/] )(?:[1-9] \d{3} \d{3}|[1-9]\d? \d{3}|[1-9]\d{0,2}(?: 000)+)(?![\d/]| \d)/g, (n) => n.replace(/ /g, ""));
  // "0,5" is a decimal in French and in Arabic. "1,000" and "2,4,6" are left
  // alone, and so is a point on a grid, "(2,3)".
  t = t.replace(/(?<![\d.,،/])(\d+)[,،](\d+)(?![\d]|[.,،]\d)/g, (all, whole: string, places: string, at: number, full: string) => {
    const pair = full[at - 1] === "(" && full[at + all.length] === ")";
    return !pair && (places.length !== 3 || whole === "0") ? `${whole}.${places}` : all;
  });
  return t;
}

interface Token {
  text: string;
  kind: "num" | "word" | "sym";
  /** Where it starts and ends in the text. */
  from: number;
  to: number;
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  const re = /(\d+(?:\.\d+)?|\.\d+)|(\p{L}[\p{L}\p{M}]*)|([/%=+\-])/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const [from, to] = [m.index, re.lastIndex];
    if (m[1] !== undefined) tokens.push({ text: m[1], kind: "num", from, to });
    else if (m[2] !== undefined) tokens.push({ text: m[2], kind: "word", from, to });
    else tokens.push({ text: m[3], kind: "sym", from, to });
  }
  return tokens;
}

interface Cardinal {
  value: number;
  decimals: number;
  len: number;
  fromWords: boolean;
  /** For "twenty fourths": the leading tens word can join a later ordinal. */
  tensOnly?: number;
}

function decimalsOf(s: string): number {
  const i = s.indexOf(".");
  return i === -1 ? 0 : s.length - i - 1;
}

/** Reads a number at position i, in digits or words (up to 999). */
function readCardinal(tokens: Token[], i: number): Cardinal | null {
  const t = tokens[i];
  if (!t) return null;
  if (t.kind === "num") {
    return { value: Number(t.text), decimals: decimalsOf(t.text), len: 1, fromWords: false };
  }
  if (t.kind !== "word") return null;
  let j = i;
  let total = 0;
  let current = 0;
  let any = false;
  let tensOnly: number | undefined;
  while (j < tokens.length && tokens[j].kind === "word") {
    const w = tokens[j].text;
    if (w in UNITS && !(any && (w === "a" || w === "an"))) {
      if (current % 10 !== 0 && current > 0 && current < 100 && UNITS[w] < 10) break;
      current += UNITS[w];
      tensOnly = undefined;
    } else if (w in TENS) {
      if (current % 100 !== 0) break;
      current += TENS[w];
      tensOnly = current;
    } else if (w === "hundred" && any) {
      current = (current || 1) * 100;
      tensOnly = undefined;
    } else if (w === "and" && any && current >= 100 && tokens[j + 1] && (tokens[j + 1].text in UNITS || tokens[j + 1].text in TENS)) {
      // "one hundred and five"
    } else {
      break;
    }
    any = true;
    j++;
  }
  if (!any) return null;
  total += current;
  return { value: total, decimals: 0, len: j - i, fromWords: true, tensOnly };
}

/** Reads an ordinal denominator such as "twelfths" or "twenty fourths". */
function readOrdinal(tokens: Token[], i: number): { value: number; len: number } | null {
  const t = tokens[i];
  if (!t) return null;
  // Digit ordinals: "12ths", "3rds", "2nds".
  if (t.kind === "num" && !t.text.includes(".") && tokens[i + 1]?.kind === "word" && ORDINAL_SUFFIXES.has(tokens[i + 1].text)) {
    return { value: Number(t.text), len: 2 };
  }
  if (t.kind !== "word") return null;
  if (t.text in ORDINALS) return { value: ORDINALS[t.text], len: 1 };
  if (t.text in TENS && tokens[i + 1]?.kind === "word" && tokens[i + 1].text in ORDINALS) {
    const unit = ORDINALS[tokens[i + 1].text];
    if (unit < 10) return { value: TENS[t.text] + unit, len: 2 };
  }
  return null;
}

/** Reads a number at i, including "a twelfth" style bare ordinals. */
function readDenominator(tokens: Token[], i: number): { value: number; len: number } | null {
  let j = i;
  if (tokens[j]?.text === "the") j++;
  const c = readCardinal(tokens, j);
  if (c) return { value: c.value, len: j - i + c.len };
  return null;
}

/** Words that lead to an answer, so a dash after them is a minus: "it is - 4". */
const LEADS_IN = /(?<!\p{L})(is|its|it s|s|be|makes?|gives?|gets?|got|equals?|to|and|or|so|than|est|c est|fait|font|donne|egale?|egal a|vaut|a|et|ou|donc|هو|هي|يساوي|تساوي|الناتج|الي|و|او)$/u;
/** Words that are a minus sign when no number comes before them. */
const MINUS_WORD = /(?<!\p{L})(minus|moins|ناقص|negative|negatif|سالب|السالب|وسالب|وناقص)$/u;
/** These are never "take away", so a number before them is only a muddle. */
const ALWAYS_SIGN = /(negative|negatif|سالب)$/;
const BELOW_ZERO = /^[\s°]*(?:\p{L}+ )?(?:(?:below|under) zero|تحت (?:ال)?(?:0|صفر)|(?:en |au )?dessous de (?:0|zero)|sous (?:0|zero))(?![\p{L}\d])/u;
const SIGN_AFTER = /^\s*(?:negatif|negative|سالب|سالبه|بالسالب)(?!\p{L}|\s*\d)/u;

const plain = (t: string): string => t.normalize("NFD").replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

/** Reads the sign of one number from the words around it. "5 - 3" and "pages 4-9" are not signs. */
function signOf(before: string, after: string, comesAfter: "number" | "unit" | null): NumberMention["sign"] {
  if (BELOW_ZERO.test(after) || SIGN_AFTER.test(after)) return "minus";
  // "4-" may be how a child writes -4 from right to left.
  if (/^\s*-\s*$/.test(after)) return "unclear";
  const dash = /-(\s*)$/.exec(before);
  const word = dash ? null : MINUS_WORD.exec(before.trimEnd());
  if (!dash && !word) return undefined;
  const lead = before.slice(0, dash ? dash.index : word!.index);
  const end = lead.trimEnd();
  // A number, or a number with its unit, comes first: "5 - 3", "5 cm minus 2 cm".
  if (comesAfter === "number" || /[\d%)°]$/.test(end)) return word && ALWAYS_SIGN.test(word[1]) ? "unclear" : undefined;
  if (/(?<!\p{L})plus (or|ou)$/u.test(end)) return "unclear";
  if (LEADS_IN.test(end)) return "minus";
  if (comesAfter === "unit" || /\d\s*\p{L}+$/u.test(end)) return "unclear";
  if (word) {
    // "au moins 3" is at least 3. "x minus 3" is a sum.
    if (/(?<!\p{L})(au|le|du|de|en)$/u.test(end) && word[1] === "moins") return undefined;
    return /(?<!\p{L})\p{L}$/u.test(end) ? "unclear" : "minus";
  }
  if (!/\p{L}$/u.test(end)) return "minus";
  // "x-3" is a sum, "answer -3" is a minus, and "answer - 3" could be a pause.
  if (end === lead) return undefined;
  return dash![1] === "" ? "minus" : "unclear";
}

/**
 * Returns every number the text mentions. Where a phrase can be read two ways
 * (for example "2 3/4" as a mixed number or as 2 and 3/4), all readings are
 * returned, so a guard that checks "any reading equals the answer" stays safe.
 */
export const extractNumbers = (raw: string): NumberMention[] => scanNumbers(raw).found.map(({ mention }) => mention);

/** A number, and where it stands in the text that was scanned. */
export interface FoundNumber {
  mention: NumberMention;
  from: number;
  to: number;
}

/** The same, with the text as it was read (digits for number words) and the place of each number in it. */
export function scanNumbers(raw: string): { text: string; found: FoundNumber[] } {
  const clean = normalizeMath(raw);
  const { text: digits, foreign } = readNumberWords(clean);
  const text = digits.replace(/(\w)-(\w)/g, "$1 $2");
  const tokens = tokenize(text);
  const out: NumberMention[] = [];
  const places: [number, number][] = [];
  /** Keeps a number made of the tokens `from` up to `end`. A mixed number starts where its whole number did. */
  const add = (m: NumberMention, from: number, end: number) => {
    const whole = m.kind === "mixed" ? places[places.length - 2] : undefined;
    out.push(m);
    places.push([whole ? whole[0] : tokens[from].from, tokens[end - 1].to]);
  };
  const consumed = new Set<number>();
  const asides = new Set<number>();
  /** Gives a number its sign, once it is known which words it was made of. */
  const signed = (m: NumberMention, from: number, end: number): NumberMention => {
    const after = plain(text.slice(tokens[end - 1].to));
    // "six minus five": what stands in front of the minus, with only spaces between.
    const near = (k: number) => k >= 0 && /^\s*$/.test(text.slice(tokens[k].to, tokens[k + 1].from));
    const comesAfter = !near(from - 2) ? null : consumed.has(from - 2) ? "number" : tokens[from - 2].kind === "word" && consumed.has(from - 3) && near(from - 3) ? "unit" : null;
    const sign = signOf(plain(text.slice(0, tokens[from].from)), after, comesAfter);
    if (BELOW_ZERO.test(after)) {
      const zero = tokens.findIndex((t, k) => k >= end && /^(0|zero|zéro|(ال)?صفر)$/.test(t.text));
      asides.add(zero);
    }
    if (sign) m.sign = sign;
    if (asides.has(from)) m.aside = true;
    return m;
  };
  /** The parts of "-1 3/4" share its sign. */
  const like = (prev: NumberMention, m: NumberMention): NumberMention => (prev.sign ? { ...m, sign: prev.sign } : m);
  /** Where the last number ended, to tell "2 et 3/4" from two separate numbers. */
  let lastEnd = 0;
  const joins = (i: number, part: number): boolean => {
    if (!foreign) return true;
    const between = tokens.slice(lastEnd, i).map((t) => t.text);
    // "deux heures et demie" is 2.5, but "3 unités et 5 centièmes" is still to be worked out.
    const words = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4].includes(part) ? 2 : 1;
    return between.length === 0 || (between.length <= words && /^(و|et|and)$/.test(between[between.length - 1]));
  };

  for (let i = 0; i < tokens.length; i++) {
    if (consumed.has(i)) continue;
    const c = readCardinal(tokens, i);
    if (!c) continue;
    // A lone "a"/"an" is only a number when an ordinal follows ("a twelfth").
    if (c.fromWords && c.len === 1 && AMBIGUOUS_ALONE.has(tokens[i].text)) {
      const ord = readOrdinal(tokens, i + 1);
      if (!ord) continue;
      add(signed({ value: 1 / ord.value, decimals: 0, kind: "fraction", text: `1/${ord.value}` }, i, i + 1 + ord.len), i, i + 1 + ord.len);
      const prev = out.length >= 2 ? out[out.length - 2] : null;
      if (prev && prev.kind === "integer" && tokens[i - 1]?.text === "and") {
        add(like(prev, { value: prev.value + 1 / ord.value, decimals: 0, kind: "mixed", text: `${prev.text} and 1/${ord.value}` }), i, i + 1 + ord.len);
      }
      for (let k = i; k < i + 1 + ord.len; k++) consumed.add(k);
      i = i + ord.len;
      continue;
    }
    let j = i + c.len;
    const next = tokens[j];
    const next2 = tokens[j + 1];

    // Fraction: n / d, n over d, n out of (the) d, n divided by d.
    let denom: { value: number; len: number } | null = null;
    let connectorLen = 0;
    if (next?.text === "/") { connectorLen = 1; }
    else if (next?.text === "over") { connectorLen = 1; }
    else if (next?.text === "out" && next2?.text === "of") { connectorLen = 2; }
    else if (next?.text === "divided" && next2?.text === "by") { connectorLen = 2; }
    if (connectorLen > 0) denom = readDenominator(tokens, j + connectorLen);
    if (denom && denom.value !== 0) {
      const value = c.value / denom.value;
      const end = j + connectorLen + denom.len;
      add(signed({ value, decimals: 0, kind: "fraction", text: `${c.value}/${denom.value}` }, i, end), i, end);
      for (let k = i; k < end; k++) consumed.add(k);
      const start = i;
      // Mixed number written with digits: "2 3/4" (integer before fraction).
      const prev = out.length >= 2 ? out[out.length - 2] : null;
      if (prev && prev.kind === "integer" && value < 1 && joins(start, value)) {
        add(like(prev, { value: prev.value + value, decimals: 0, kind: "mixed", text: `${prev.text} ${c.value}/${denom.value}` }), i, end);
      }
      i = end - 1;
      lastEnd = end;
      continue;
    }

    // "3 من 5", "3 parts sur 4": a fraction, or taking 3 away from 5. Every
    // reading is returned, the fraction last.
    if (foreign && Number.isInteger(c.value)) {
      const at = /^(من|sur)$/.test(next?.text ?? "") ? j : next?.kind === "word" && /^(من|sur)$/.test(next2?.text ?? "") ? j + 1 : -1;
      const whole = at < 0 ? undefined : tokens[at + 1];
      const d = whole?.kind === "num" ? Number(whole.text) : 0;
      const sum = tokens[at + 2]?.text === "/" || tokens[at + 2]?.text === "%";
      if (d > 0 && Number.isInteger(d) && c.value <= d && !sum) {
        for (const n of [c.value, d]) add({ value: n, decimals: 0, kind: "integer", text: String(n) }, i, at + 2);
        add({ value: c.value / d, decimals: 0, kind: "fraction", text: `${c.value}/${d}` }, i, at + 2);
        for (let k = i; k <= at + 1; k++) consumed.add(k);
        i = at + 1;
        lastEnd = i + 1;
        continue;
      }
    }

    // Word fraction: "eleven twelfths", "twenty fourths" is read as 20/4
    // and as 1/24 ("twenty-fourth"), both returned.
    const ord = readOrdinal(tokens, j);
    if (ord) {
      add(signed({ value: c.value / ord.value, decimals: 0, kind: "fraction", text: `${c.value}/${ord.value}` }, i, j + ord.len), i, j + ord.len);
      if (c.tensOnly !== undefined && c.len >= 1) {
        // "twenty fourths" could also be a garbled "twenty-fourths".
        add({ value: 1 / (c.tensOnly + ord.value), decimals: 0, kind: "fraction", text: `1/${c.tensOnly + ord.value}` }, i, j + ord.len);
      }
      for (let k = i; k < j + ord.len; k++) consumed.add(k);
      // Mixed: "one and a half", "two and three quarters".
      const prev = out.length >= 2 ? out[out.length - 2] : null;
      if (prev && prev.kind === "integer" && tokens[i - 1]?.text === "and") {
        add(like(prev, { value: prev.value + c.value / ord.value, decimals: 0, kind: "mixed", text: `${prev.text} and ${c.value}/${ord.value}` }), i, j + ord.len);
      }
      i = j + ord.len - 1;
      continue;
    }

    // Percent.
    if (next?.text === "%" || next?.text === "percent") {
      add(signed({ value: c.value / 100, decimals: c.decimals + 2, kind: "percent", text: `${c.value}%` }, i, j + 1), i, j + 1);
      for (let k = i; k <= j; k++) consumed.add(k);
      i = j;
      continue;
    }

    add(signed({
      value: c.value,
      decimals: c.decimals,
      kind: c.decimals > 0 ? "decimal" : "integer",
      text: String(c.value),
    }, i, j), i, j);
    for (let k = i; k < j; k++) consumed.add(k);
    lastEnd = j;
    i = j - 1;
  }
  return { text, found: out.map((mention, k) => ({ mention, from: places[k][0], to: places[k][1] })) };
}

/**
 * True when a mention names the target value. Exact for fractions and
 * integers; for decimals and percents, true when the written figure is the
 * target rounded to the places written (at least 2), so "0.92" and "91.7%"
 * both count for 11/12, while a loose "0.9" does not.
 */
export function mentionEquals(m: NumberMention, target: number): boolean {
  if (m.kind === "decimal" || m.kind === "percent") {
    if (Math.abs(m.value - target) < 1e-12) return true;
    if (m.decimals < 2) return false;
    const tol = 0.5 * Math.pow(10, -m.decimals) + 1e-12;
    return Math.abs(m.value - target) <= tol;
  }
  return Math.abs(m.value - target) < 1e-9;
}

/**
 * True when a mention is the target, sign and all: "-12" is not 12, and "4" is
 * not -4. For marking answers. The guard also blocks the bare number.
 */
export function mentionIs(m: NumberMention, target: number): boolean {
  if (m.sign === "unclear") return false;
  const minus = m.sign === "minus";
  if (Math.abs(target) < 1e-12) return mentionEquals(m, 0);
  return minus === target < 0 && mentionEquals(m, Math.abs(target));
}

/** The number a child ended on: "8/12 and 3/12 so 11/12". */
export const lastMention = (mentions: NumberMention[]): NumberMention | undefined => mentions.filter((m) => !m.aside).at(-1);

/** Parses an answer key like "11/12", "3.5", "1 1/2" or "7" to a number. */
export function parseNumericKey(key: string): number | null {
  const trimmed = normalizeMath(key.trim()).trim();
  if (!/^[\d\s./%\-]+$/.test(trimmed)) return null;
  const found = extractNumbers(trimmed);
  if (found.length === 0) return null;
  // Prefer the reading that covers the whole key (mixed beats its parts).
  const mixed = found.find((f) => f.kind === "mixed");
  const value = (mixed ?? found[found.length - 1]).value;
  return trimmed.startsWith("-") ? -value : value;
}
