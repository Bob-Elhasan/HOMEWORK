// Turns numbers said in Arabic or French words into digits, so that
// numbers.ts can read them the way it reads "11/12" or "3.5".
//
//   "خمسة وعشرون" -> "25"      "تلاتة ونص" -> "3 و 1/2"    "ثلاثة أرباع" -> "3/4"
//   "quatre-vingt-douze" -> "92"   "trois quarts" -> "3/4"   "zéro virgule cinq" -> "0.5"
//
// English text comes back exactly as it went in. Some words are both French
// and English ("six", "cent", "quarts", "un"), so those are read as French
// only when the rest of the sentence is French, or when nothing else was said.

import { plainArabic } from "./arabic.ts";

const HAS_ARABIC = /[\u0600-\u06FF]/;

// ---------------------------------------------------------------- Arabic

const AR_ONES: Record<string, number> = {
  صفر: 0, زيرو: 0, واحد: 1, واحده: 1, اثنان: 2, اثنين: 2, اثنتان: 2, اثنتين: 2, اتنين: 2, اتنان: 2,
  ثلاثه: 3, ثلاث: 3, تلاته: 3, تلات: 3, تلته: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6,
  سبعه: 7, سبع: 7, ثمانيه: 8, ثماني: 8, ثمان: 8, تمانيه: 8, تماني: 8, تمان: 8, تمنيه: 8, تسعه: 9, تسع: 9,
  عشره: 10, عشر: 10,
};
const AR_TEENS: Record<string, number> = {
  حداشر: 11, احداشر: 11, حضاشر: 11, اتناشر: 12, اطناشر: 12, اثناشر: 12, تلتاشر: 13, تلاتاشر: 13, تلطاشر: 13, تلتعشر: 13,
  اربعتاشر: 14, اربعطاشر: 14, خمستاشر: 15, خمسطاشر: 15, ستاشر: 16, سطاشر: 16, سبعتاشر: 17, سبعطاشر: 17,
  تمنتاشر: 18, تمانتاشر: 18, تمنطاشر: 18, ثمنتاشر: 18, تسعتاشر: 19, تسعطاشر: 19,
};
/** First words of "أحد عشر" and "اثنا عشر" that are not numbers by themselves. */
const AR_TEEN_START: Record<string, number> = { احد: 1, احدي: 1, اثنا: 2, اثني: 2, اثنتا: 2, اثنتي: 2, اتنا: 2 };
const AR_TENS: Record<string, number> = {
  عشرون: 20, عشرين: 20, ثلاثون: 30, ثلاثين: 30, تلاتين: 30, تلاتون: 30, اربعون: 40, اربعين: 40, خمسون: 50, خمسين: 50,
  ستون: 60, ستين: 60, سبعون: 70, سبعين: 70, ثمانون: 80, ثمانين: 80, تمانين: 80, تمنين: 80, تسعون: 90, تسعين: 90,
};
const AR_HUNDREDS: Record<string, number> = { ميه: 100, مايه: 100, ميتان: 200, ميتين: 200, مايتان: 200, مايتين: 200 };
for (const [stems, value] of [["ثلاث ثلث تلت تلات تلتو", 300], ["اربع ربع ربعو", 400], ["خمس خمسو", 500], ["ست ستو", 600], ["سبع سبعو", 700], ["ثمان ثماني ثمن تمن تمان تمنو", 800], ["تسع تسعو", 900]] as const) {
  for (const stem of stems.split(" ")) for (const end of ["ميه", "مايه"]) AR_HUNDREDS[stem + end] = value;
}
const AR_SCALES: Record<string, number> = { الف: 1000, الفا: 1000, الاف: 1000, تلاف: 1000, مليون: 1e6, مليونا: 1e6, ملايين: 1e6 };
const AR_TWO_SCALES: Record<string, number> = { الفان: 2000, الفين: 2000, مليونان: 2e6, مليونين: 2e6 };

/** One part: نصف، ثلث، ربع. */
const AR_PART: Record<string, number> = { نصف: 2, نص: 2, ثلث: 3, تلت: 3, ربع: 4, سدس: 6, ثمن: 8, تمن: 8 };
/** Two parts, written as one word: ثلثان. */
const AR_TWO_PARTS: Record<string, number> = { نصفان: 2, نصفين: 2, ثلثان: 3, ثلثين: 3, ثلثا: 3, ثلثي: 3, تلتين: 3, تلتان: 3, ربعان: 4, ربعين: 4, سدسان: 6, سدسين: 6, ثمنان: 8, ثمنين: 8, خمسان: 5, سبعان: 7, تسعان: 9, عشران: 10 };
/** Several parts, after a number: ثلاثة أرباع. */
const AR_PARTS: Record<string, number> = { انصاف: 2, اثلاث: 3, اتلات: 3, ارباع: 4, تربع: 4, ترباع: 4, اخماس: 5, اسداس: 6, اسباع: 7, اثمان: 8, اتساع: 9, اعشار: 10 };
/** Without vowel marks خمس is both "five" (خَمس) and "a fifth" (خُمس). */
const AR_FIVE_OR_FIFTH: Record<string, number> = { خمس: 5, سبع: 7, تسع: 9, عشر: 10 };
const AR_TWO_FIFTHS: Record<string, number> = { خمسين: 5, سبعين: 7, تسعين: 9, عشرين: 10 };
const DAMMA = "\u064F";

const AR_PREFIXES = ["", "و", "ف", "ب", "ل", "وب", "ول", "ال", "وال", "بال", "فال", "لل", "ولل"];
const has = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

// ---------------------------------------------------------------- French

const FR_ONES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9 };
const FR_TEENS: Record<string, number> = { dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16 };
const FR_TENS: Record<string, number> = { vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, septante: 70, huitante: 80, octante: 80, nonante: 90 };
const FR_BIG = ["cent", "cents", "mille", "million", "millions", "vingts", "zero"];
const FR_NUMBER_WORDS = new Set([...Object.keys(FR_ONES), ...Object.keys(FR_TEENS), ...Object.keys(FR_TENS), ...FR_BIG]);
/** Also English words or names, so they need a French sentence around them. */
const FR_UNSURE = new Set(["un", "une", "six", "sept", "cent", "cents", "million", "millions", "zero"]);
const FR_PARTS: Record<string, number> = {
  demi: 2, demie: 2, demis: 2, demies: 2, tiers: 3, quart: 4, quarts: 4, cinquieme: 5, sixieme: 6, septieme: 7, huitieme: 8, neuvieme: 9, dixieme: 10,
  onzieme: 11, douzieme: 12, treizieme: 13, quatorzieme: 14, quinzieme: 15, seizieme: 16, vingtieme: 20, trentieme: 30, quarantieme: 40,
  cinquantieme: 50, soixantieme: 60, centieme: 100, millieme: 1000,
};
for (const k of Object.keys(FR_PARTS)) if (k.endsWith("ieme")) FR_PARTS[`${k}s`] = FR_PARTS[k];
/** Words where "demi" is part of a name, not a half: une demi-droite. */
const FR_DEMI_NAMES = /^(droites?|cercles?|finales?|tours?|plans?|freres?|soeurs?|pension|mesures?)$/;
/** After "un", these show it is the number and not the article "a". */
const FR_AFTER_ONE = /^(plus|fois|moins|et|ou|sur|virgule|egale?|egalent|font|fait|je|pour|pourcent|divise|seule?)$/;
const FR_SENTENCE = /[éèêëàâçùûîïôœ]|(?<!\p{L})(le|les|des|du|est|et|je|il|elle|que|avec|dans|combien|fait|font|fois|moins|sont|euh|reste|egale?|donne|crois|pense|sur)(?!\p{L})/u;
const FR_SMALL_TALK = new Set("euh heu hum ben bah alors donc c est je crois pense que ca fait la reponse le nombre peut etre il y en ai trouve oui non".split(" "));
const FR_GATE = /(?<!\p{L})(zero|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingts?|trente|quarante|cinquante|soixante|septante|huitante|octante|nonante|cents?|mille|millions?|virgule|demie?s?|tiers|quarts?|sur|divise|pourcent|\p{L}+iemes?)(?!\p{L})/u;

const plainFrench = (word: string): string => word.replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** True when the text is Arabic, or French as far as one sentence can show it. */
const isArabicOrFrench = (text: string): boolean => HAS_ARABIC.test(text) || FR_SENTENCE.test(text);

// ---------------------------------------------------------------- Reading

interface Atom {
  /** w: word, n: number in digits, s: space or a hyphen inside words, x: anything else. */
  kind: "w" | "n" | "s" | "x";
  text: string;
  /** The word without accents or vowel marks. */
  plain: string;
  value: number;
  /** The number came from words, not digits. */
  said?: boolean;
}

function split(text: string): Atom[] {
  const atoms: Atom[] = [];
  for (const m of text.matchAll(/([\p{L}\p{M}\u0640]+)|(\d+(?:\.\d+)?|\.\d+)|(\s+|(?<=\p{L}\p{M}*)-(?=\p{L}))|(.)/gu)) {
    const kind = m[1] !== undefined ? "w" : m[2] !== undefined ? "n" : m[3] !== undefined ? "s" : "x";
    const plain = kind !== "w" ? "" : HAS_ARABIC.test(m[0]) ? plainArabic(m[0]) : plainFrench(m[0]);
    atoms.push({ kind, text: m[0], plain, value: kind === "n" ? Number(m[0]) : NaN });
  }
  return atoms;
}

/** The next word or number, or -1 if a comma, a full stop or the end comes first. */
function after(a: Atom[], i: number): number {
  let j = i + 1;
  if (a[j]?.kind === "s") j++;
  return a[j] && (a[j].kind === "w" || a[j].kind === "n") ? j : -1;
}
function before(a: Atom[], i: number): number {
  let j = i - 1;
  if (a[j]?.kind === "s") j--;
  return a[j] && (a[j].kind === "w" || a[j].kind === "n") ? j : -1;
}
const wordAt = (a: Atom[], i: number): string => (i >= 0 && a[i].kind === "w" ? a[i].plain : "");

interface Read {
  value: number;
  /** The last atom used. */
  end: number;
}

/** The word that "and" joins on: "وعشرون", "و عشرون", "والعشرون". */
function arAnd(a: Atom[], i: number): { word: string; at: number } | null {
  let j = after(a, i);
  let w = wordAt(a, j);
  if (w === "و") {
    j = after(a, j);
    w = `و${wordAt(a, j)}`;
  }
  if (!w.startsWith("و") || w.length < 3) return null;
  w = w.slice(1);
  return { word: /^ال\p{L}{3,}/u.test(w) ? w.slice(2) : w, at: j };
}

function arUnder100(a: Atom[], word: string, i: number): Read | null {
  if (has(AR_TEENS, word)) return { value: AR_TEENS[word], end: i };
  const next = after(a, i);
  const unit = has(AR_ONES, word) ? AR_ONES[word] : undefined;
  const start = has(AR_TEEN_START, word) ? AR_TEEN_START[word] : unit !== undefined && unit >= 3 && unit <= 9 ? unit : undefined;
  if (start !== undefined && /^(عشر|عشره)$/.test(wordAt(a, next))) return { value: 10 + start, end: next };
  const joined = arAnd(a, i);
  const one = unit ?? (word === "احدي" || word === "احد" ? 1 : undefined);
  if (joined && one !== undefined && one >= 1 && one <= 9 && has(AR_TENS, joined.word)) return { value: AR_TENS[joined.word] + one, end: joined.at };
  if (unit !== undefined) return { value: unit, end: i };
  return has(AR_TENS, word) ? { value: AR_TENS[word], end: i } : null;
}

function arUnder1000(a: Atom[], word: string, i: number): Read | null {
  let hundreds: Read | null = null;
  const next = after(a, i);
  if (has(AR_HUNDREDS, word)) hundreds = { value: AR_HUNDREDS[word], end: i };
  else if (has(AR_ONES, word) && AR_ONES[word] >= 3 && AR_ONES[word] <= 9 && /^(ميه|مايه)$/.test(wordAt(a, next))) hundreds = { value: AR_ONES[word] * 100, end: next };
  if (!hundreds) return arUnder100(a, word, i);
  const joined = arAnd(a, hundreds.end);
  const plus = joined ? arUnder100(a, joined.word, joined.at) : null;
  return plus && plus.value > 0 ? { value: hundreds.value + plus.value, end: plus.end } : hundreds;
}

function arCardinal(a: Atom[], word: string, i: number): Read | null {
  let total = 0;
  let end = -1;
  let at = i;
  let w = word;
  let limit = Infinity;
  for (;;) {
    let part: Read | null = null;
    if (has(AR_TWO_SCALES, w)) part = { value: AR_TWO_SCALES[w], end: at };
    else if (has(AR_SCALES, w)) part = { value: AR_SCALES[w], end: at };
    else {
      const small = arUnder1000(a, w, at);
      const next = small ? after(a, small.end) : -1;
      part = small && has(AR_SCALES, wordAt(a, next)) && small.value > 0 ? { value: small.value * AR_SCALES[wordAt(a, next)], end: next } : small;
    }
    // "خمسة وثلاثة" is two numbers. Only thousands and millions carry on.
    if (!part || part.value >= limit) break;
    total += part.value;
    end = part.end;
    if (part.value < 1000) break;
    limit = part.value >= 1e6 ? 1e6 : 1000;
    const joined = arAnd(a, end);
    if (!joined) break;
    w = joined.word;
    at = joined.at;
  }
  return end < 0 ? null : { value: total, end };
}

function frUnder20(a: Atom[], i: number): Read | null {
  const w = wordAt(a, i);
  if (has(FR_ONES, w)) return { value: FR_ONES[w], end: i };
  if (!has(FR_TEENS, w)) return null;
  const next = after(a, i);
  const unit = FR_ONES[wordAt(a, next)] ?? 0;
  return w === "dix" && unit >= 7 ? { value: 10 + unit, end: next } : { value: FR_TEENS[w], end: i };
}

function frUnder100(a: Atom[], i: number): Read | null {
  const w = wordAt(a, i);
  let base: Read | null = has(FR_TENS, w) ? { value: FR_TENS[w], end: i } : null;
  let top = w === "soixante" ? 19 : 9;
  const next = after(a, i);
  // "quatre vingt-cinquièmes" is 4/25, "quatre-vingts" is 80.
  const pieces = a[next + 1]?.text === "-" && a[next - 1]?.text === " " && /ieme/.test(wordAt(a, next + 2));
  if (w === "quatre" && /^vingts?$/.test(wordAt(a, next)) && !pieces) {
    base = { value: 80, end: next };
    top = 19;
  }
  if (!base) return frUnder20(a, i);
  let j = after(a, base.end);
  if (wordAt(a, j) === "et") {
    const k = after(a, j);
    if (!/^(un|une|onze)$/.test(wordAt(a, k))) return base;
    j = k;
  }
  const rest = j < 0 ? null : frUnder20(a, j);
  return rest && rest.value <= top ? { value: base.value + rest.value, end: rest.end } : base;
}

function frUnder1000(a: Atom[], i: number): Read | null {
  const isCent = (k: number) => /^cents?$/.test(wordAt(a, k)) && !/^(pour|per)$/.test(wordAt(a, before(a, k)));
  let hundreds: Read | null = null;
  if (isCent(i)) hundreds = { value: 100, end: i };
  else {
    const unit = frUnder20(a, i);
    const next = unit ? after(a, unit.end) : -1;
    if (!unit || unit.value < 2 || unit.value > 9 || !isCent(next)) return frUnder100(a, i);
    hundreds = { value: unit.value * 100, end: next };
  }
  const j = after(a, hundreds.end);
  const rest = j < 0 ? null : frUnder100(a, j);
  return rest ? { value: hundreds.value + rest.value, end: rest.end } : hundreds;
}

function frCardinal(a: Atom[], i: number): Read | null {
  if (wordAt(a, i) === "zero") return { value: 0, end: i };
  let total = 0;
  let end = -1;
  let at = i;
  let limit = Infinity;
  while (at >= 0) {
    const small = wordAt(a, at) === "mille" ? { value: 1, end: before(a, at) } : frUnder1000(a, at);
    if (!small) break;
    const next = wordAt(a, at) === "mille" ? at : after(a, small.end);
    const scale = wordAt(a, next) === "mille" ? 1000 : /^millions?$/.test(wordAt(a, next)) ? 1e6 : 1;
    if (scale >= limit && scale > 1) break;
    total += small.value * scale;
    end = scale > 1 ? next : small.end;
    if (scale === 1) break;
    limit = scale;
    at = after(a, end);
  }
  return end < 0 ? null : { value: total, end };
}

/** True if a lone "un" or "une" is the number one, not the article. */
function frOneCounts(a: Atom[], i: number, alone: boolean, french: boolean): boolean {
  if (alone) return true;
  const prev = wordAt(a, before(a, i));
  const next = after(a, i);
  if (/^(plus|fois|moins)$/.test(wordAt(a, next)) || (next < 0 && /^(plus|fois|moins)$/.test(prev))) return true;
  // "l'un", "d'un", "quelqu'un"
  if (!french || (/['’]/.test(a[i - 1]?.text ?? "") && /^(l|d|quelqu)$/.test(a[i - 2]?.plain ?? ""))) return false;
  if (next < 0) return true;
  if (FR_AFTER_ONE.test(wordAt(a, next))) return true;
  // "une part sur quatre"
  const sur = after(a, next);
  if (wordAt(a, sur) !== "sur") return false;
  const last = after(a, sur);
  return last >= 0 && (a[last].kind === "n" || FR_NUMBER_WORDS.has(wordAt(a, last)));
}

const num = (value: number): Atom => ({ kind: "n", text: String(value), plain: "", value, said: true });
const fraction = (top: number, bottom: number): Atom => ({ kind: "x", text: ` ${top}/${bottom} `, plain: "", value: top / bottom });
const word = (text: string): Atom => ({ kind: "w", text, plain: text, value: NaN });
const space: Atom = { kind: "s", text: " ", plain: "", value: NaN };

/** An Arabic fraction in one word: "نصف", "ثلثان", "خُمس". */
function arFraction(a: Atom[], i: number): { atom: Atom; and: boolean } | null {
  const raw = a[i].text;
  const full = a[i].plain;
  const next = wordAt(a, after(a, i));
  for (const p of AR_PREFIXES) {
    if (!full.startsWith(p)) continue;
    let w = full.slice(p.length);
    const and = /^[وف]/.test(p);
    const the = p.endsWith("ال") || p === "لل" || p === "ولل";
    const owned = /^(نصف|ثلث|ربع)(ها|ه|هم)$/.exec(w);
    if (owned) w = owned[1];
    if (has(AR_TWO_PARTS, w)) return { atom: fraction(2, AR_TWO_PARTS[w]), and };
    // خُمس and "خمس الكعكة" are a fifth. "خمس تفاحات" is five.
    const damma = raw.normalize("NFC").replace(/\u0651/g, "").includes(`${w[0]}${DAMMA}`);
    if (has(AR_TWO_FIFTHS, w) && damma) return { atom: fraction(2, AR_TWO_FIFTHS[w]), and };
    if (has(AR_FIVE_OR_FIFTH, w) && (damma || (!the && /^ال\p{L}{3,}/u.test(next)))) return { atom: fraction(1, AR_FIVE_OR_FIFTH[w]), and };
    if (!has(AR_PART, w)) continue;
    // "النص" is "the text", and "ما ثمن الكتاب" asks for a price.
    if (w === "نص" && the) return null;
    if ((w === "ثمن" || w === "تمن") && !damma) {
      const price = the || /^(ما|كم|هو|يكون|ادفع|احسب|حساب|نفس)$/.test(wordAt(a, before(a, i))) || a.slice(i + 1, i + 8).some((x) => x.kind === "n" || (x.kind === "w" && has(AR_ONES, x.plain)));
      if (price) return null;
    }
    // Egyptian "تلت تفاحات" is three apples, and "تلت تربع" is three quarters.
    if (w === "تلت" && /^(ت\p{L}+|ايام|اشهر|شهور|سنين|بنات|ولاد|كتب|اقلام|\p{L}+ات)$/u.test(next)) return { atom: num(3), and };
    return { atom: fraction(1, AR_PART[w]), and };
  }
  return null;
}

/** First pass: number words become digits, and one-word fractions become "1/2". */
function readCardinals(a: Atom[], french: boolean): Atom[] {
  const out: Atom[] = [];
  const words = a.filter((x) => x.kind === "w").map((x) => x.plain);
  const alone = (words.length === 1 || words.some((w) => !FR_UNSURE.has(w))) && !words.includes("cents") && !a.some((x) => x.kind === "n") && words.every((w) => FR_NUMBER_WORDS.has(w) || FR_SMALL_TALK.has(w));
  const push = (atom: Atom, and: boolean, end: number) => {
    if (and) out.push(word("و"), space);
    out.push(atom);
    return end;
  };
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    if (x.kind === "n") {
      // "3 آلاف", "3 mille"
      const next = after(a, i);
      const w = wordAt(a, next);
      const scale = has(AR_SCALES, w) ? AR_SCALES[w] : w === "mille" ? 1000 : french && /^millions?$/.test(w) ? 1e6 : 0;
      if (scale > 0 && w !== "الفا") {
        out.push(num(x.value * scale));
        i = next;
      } else out.push(x);
      continue;
    }
    if (x.kind !== "w") {
      out.push(x);
      continue;
    }
    if (HAS_ARABIC.test(x.text)) {
      const w = x.plain;
      if (/^(بالميه|بالمايه|فالميه|بالميا)$/.test(w) || (/^(الميه|المايه|الميا)$/.test(w) && /^(في|ف)$/.test(wordAt(a, before(a, i))))) {
        const last = out.findLastIndex((o) => o.kind === "n");
        if (last >= 0 && out.slice(last + 1).every((o) => o.kind === "s" || /^(في|ف)$/.test(o.plain))) {
          out.length = last + 1;
          out.push({ kind: "x", text: "%", plain: "", value: NaN });
          continue;
        }
      }
      const part = arFraction(a, i);
      if (part) {
        push(part.atom, part.and, i);
        continue;
      }
      const prev = wordAt(a, before(a, i));
      const skip = w === "لست" || w === "ولست" || w === "الميه" || (/^و?احد/.test(w) && /^(كل|اي|لكل)$/.test(prev)) || (prev === "يوم" && /^ال(ا[ثت]نين)$/.test(w));
      let read: Read | null = null;
      let and = false;
      for (const p of skip ? [] : AR_PREFIXES) {
        if (!w.startsWith(p) || w.length - p.length < 2) continue;
        read = arCardinal(a, w.slice(p.length), i);
        and = /^[وف]/.test(p);
        if (read) break;
      }
      if (read) i = push(num(read.value), and, read.end);
      else out.push(x);
      continue;
    }
    // "dix-septièmes", "vingt-cinquièmes": one word for the pieces, not two numbers.
    const hyphen = a[i + 1]?.text === "-" || out.findLast((o) => o.kind !== "s")?.said === true;
    const next = after(a, i);
    const unit = FR_PARTS[wordAt(a, next)] ?? 0;
    const tens = FR_TENS[x.plain] ?? (x.plain === "dix" && unit >= 7 ? 10 : 0);
    if (hyphen && tens > 0 && unit >= 5 && unit <= 9 && /ieme/.test(wordAt(a, next))) {
      out.push({ ...word("parts"), value: tens + unit });
      i = next;
      continue;
    }
    const read = FR_NUMBER_WORDS.has(x.plain) && !(x.plain === "vingts") ? frCardinal(a, i) : null;
    if (!read) {
      out.push(x);
      continue;
    }
    const used = a.slice(i, read.end + 1).filter((o) => o.kind === "w").map((o) => o.plain);
    const partNext = FR_PARTS[wordAt(a, after(a, read.end))] !== undefined;
    const lone = used.length === 1 && /^une?$/.test(used[0]);
    const ok = lone ? partNext || frOneCounts(a, i, alone, french) : used.some((w) => !FR_UNSURE.has(w)) || french || alone;
    if (!ok) out.push(x);
    else i = push(num(read.value), false, read.end);
  }
  return out;
}

const COMMA = /^(virgule|فاصله|فصله|فاصل|نقطه)$/;

/** Second pass: decimals, percents and fractions made of a number and a word. */
function readParts(a: Atom[], french: boolean): Atom[] {
  const out: Atom[] = [];
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const isPoint = (k: number) => COMMA.test(wordAt(a, k)) || (wordAt(a, k) === "point" && (x.said === true || a[after(a, k)]?.said === true));
    const comma = COMMA.test(wordAt(a, i)) ? i : x.kind === "n" && Number.isInteger(x.value) ? after(a, i) : -1;
    const first = comma >= 0 && isPoint(comma) ? after(a, comma) : -1;
    if (first >= 0 && a[first].kind === "n" && Number.isInteger(a[first].value)) {
      // "zéro virgule zéro cinq" is 0.05, "trois virgule quatorze" is 3.14.
      let places = a[first].text;
      let end = first;
      for (let k = after(a, end); a[end].text.length === 1 && k >= 0 && a[k].kind === "n" && Number.isInteger(a[k].value); k = after(a, end)) {
        places += a[k].text;
        end = k;
      }
      out.push({ kind: "n", text: `${comma === i ? 0 : x.text}.${places}`, plain: "", value: NaN, said: true });
      i = end;
      continue;
    }
    if (x.kind !== "n") {
      const w = wordAt(a, i);
      const prev = wordAt(a, before(a, i));
      const named = FR_DEMI_NAMES.test(wordAt(a, after(a, i)));
      if (/^demie?$/.test(w) && prev === "et" && !named) out.push(fraction(1, 2));
      else if (/^(tiers|quart)$/.test(w) && /^(le|du|au|et)$/.test(prev)) out.push(fraction(1, FR_PARTS[w]));
      else out.push(w === "من" ? word("من") : x);
      continue;
    }
    const next = after(a, i);
    const w = wordAt(a, next);
    const whole = Number.isInteger(x.value);
    if (/^pourcents?$/.test(w) || (w === "pour" && /^cents?$/.test(wordAt(a, after(a, next))))) {
      out.push(x, { kind: "x", text: "%", plain: "", value: NaN });
      i = w === "pour" ? after(a, next) : next;
      continue;
    }
    const parts = has(AR_PARTS, w) ? AR_PARTS[w] : w === "parts" && a[next].value > 0 ? a[next].value : has(FR_PARTS, w) && (x.said || french || /ieme/.test(w)) ? FR_PARTS[w] : 0;
    if (whole && parts > 0) {
      if (/^demi/.test(w) && FR_DEMI_NAMES.test(wordAt(a, after(a, next)))) {
        out.push(word("demi"));
        i = next;
        continue;
      }
      out.push(fraction(x.value, parts));
      i = next;
      continue;
    }
    // "3 على 4", "3 sur 4". A division, "نقسم 54 على 20" or "12 على 3", is a
    // sum to work out and not an answer, so it stays two numbers.
    let over = w === "علي" || w === "sur" ? next : -1;
    if (a.slice(0, i).some((o) => o.kind === "w" && /قسم|قسيم|^divis/.test(o.plain))) over = -1;
    const bottom = over >= 0 ? after(a, over) : -1;
    if (whole && bottom >= 0 && a[bottom].kind === "n" && Number.isInteger(a[bottom].value) && a[bottom].value > 0) {
      const d = a[bottom].value;
      if (x.value % d !== 0 || x.value === d) {
        out.push(fraction(x.value, d));
        i = bottom;
        continue;
      }
    }
    out.push(x);
  }
  return out;
}

/**
 * Rewrites Arabic and French number words as digits. Expects text from
 * `normalizeMath`. `foreign` is false for English, which is never changed.
 */
export function readNumberWords(text: string): { text: string; foreign: boolean } {
  const foreign = isArabicOrFrench(text);
  if (!foreign && !FR_GATE.test(plainFrench(text))) return { text, foreign };
  const french = FR_SENTENCE.test(text);
  const digits = readParts(readCardinals(split(text), french), french).map((x) => x.text).join("");
  return { text: digits, foreign: foreign || digits !== text };
}

export const numberWordsToDigits = (text: string): string => readNumberWords(text).text;
