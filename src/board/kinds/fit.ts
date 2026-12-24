// Sizes and places worked out before anything is drawn: how big letters can
// be, where numbers go on a line, how large a counter or a block is. Pure
// numbers, no drawing.

const ARABIC = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
/** Marks that sit on a letter and take no room of their own: Arabic vowel marks, accents typed apart. */
const STACKED = /[\u0300-\u036F\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/;

/** Which way a piece of writing reads. Any Arabic letter makes it right to left. */
export const dirOf = (text: string): 'rtl' | 'ltr' => (ARABIC.test(text) ? 'rtl' : 'ltr');

/** Arabic needs taller lines than Latin letters: its marks sit above and below. */
export const tallOf = (size: number, text: string) => Math.round(size * (ARABIC.test(text) ? 1.62 : 1.28));

const NARROW = new Set("iljtfrI.,:;!'|()[]-".split(''));
const WIDE = new Set('mwMW@%'.split(''));

/**
 * Roughly how wide a piece of writing is, in letter heights, for the bold
 * fonts the board uses. It leans wide, so that what it says fits does fit.
 */
export function widthOf(text: string): number {
  let w = 0;
  for (const ch of text) {
    if (STACKED.test(ch)) continue;
    if (ch === ' ' || ch === '\u00A0') w += 0.28;
    else if (ARABIC.test(ch)) w += 0.56;
    else if (NARROW.has(ch)) w += 0.38;
    else if (WIDE.has(ch)) w += 0.94;
    else if (ch >= 'A' && ch <= 'Z') w += 0.72;
    else w += 0.62;
  }
  return w;
}

const longestWord = (text: string) => Math.max(0, ...text.split(/\s+/).map(widthOf));

/** How much of `lines` lines a wrapped piece really fills: a line is rarely full to the last letter. */
const WRAPPED = 0.84;

/** True if every piece fits `width` at this letter size, on up to `lines` lines, with no word cut in two. */
export function fitsIn(texts: string[], width: number, size: number, lines = 1): boolean {
  return texts.every((text) => {
    const whole = widthOf(text) * size;
    if (lines === 1) return whole <= width;
    return longestWord(text) * size <= width && whole <= width * lines * WRAPPED;
  });
}

/** The biggest whole letter size from `max` down to `min` at which every piece fits. `min` if none does: then it wraps. */
export function sizeToFit(texts: string[], width: number, max: number, min: number, lines = 1): number {
  for (let size = max; size > min; size -= 1) if (fitsIn(texts, width, size, lines)) return size;
  return min;
}

/** How many lines a piece will take at a letter size. A guess that leans high. */
export function linesOf(text: string, width: number, size: number): number {
  const whole = widthOf(text) * size;
  return whole <= width ? 1 : Math.ceil(whole / (width * WRAPPED));
}

export interface Piece {
  text: string;
  as: 'plain' | 'mark' | 'blank';
}

/** Cuts a line of writing into plain pieces, pieces to underline, and blanks ("___"). */
export function piecesOf(line: string, marks: string[] = []): Piece[] {
  const as: Piece['as'][] = Array.from({ length: line.length }, () => 'plain');
  for (const mark of marks) {
    if (!mark) continue;
    for (let at = line.indexOf(mark); at >= 0; at = line.indexOf(mark, at + mark.length)) {
      let end = at + mark.length;
      // A vowel mark belongs to the letter under it, so it is underlined with it.
      while (end < line.length && STACKED.test(line[end])) end += 1;
      as.fill('mark', at, end);
    }
  }
  for (const m of line.matchAll(/_{3,}/g)) as.fill('blank', m.index, m.index + m[0].length);
  const pieces: Piece[] = [];
  for (let i = 0; i < line.length; i += 1) {
    const last = pieces[pieces.length - 1];
    if (last && last.as === as[i]) last.text += line[i];
    else pieces.push({ text: line[i], as: as[i] });
  }
  return pieces;
}

/** A name for each thing on the board that stays the same while the thing does, even if two read alike. */
export function keysOf(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    return n === 0 ? name : `${name}#${n}`;
  });
}

/** A number as a child reads it: no stray decimals, and a real minus sign. */
export const tidy = (n: number): string => String(Math.round(n * 1e6) / 1e6).replace('-', '\u2212');

/** The numbers under a number line. */
export function ticksOf(from: number, to: number, step: number): number[] {
  const count = Math.round((to - from) / step);
  return Array.from({ length: count + 1 }, (_, i) => Math.round((from + i * step) * 1e6) / 1e6);
}

/** Every how many ticks a number is written, so that numbers `widest` wide, `gap` apart, do not touch. */
export function strideOf(steps: number, gap: number, widest: number): number {
  const roomy = (s: number) => gap * s >= widest + 4;
  const all = [1, 2, 3, 4, 5, 6, 10, 20];
  // First choice: a stride that lands on the last tick too.
  return all.find((s) => roomy(s) && steps % s === 0) ?? all.find(roomy) ?? 20;
}

/** The scale up the side of a bar chart: where it tops out and how far apart the lines are. */
export function scaleOf(values: number[]): { top: number; step: number; lines: number } {
  const max = Math.max(...values, 0);
  if (max <= 0) return { top: 1, step: 1, lines: 1 };
  const whole = (v: number, s: number) => Math.abs(v / s - Math.round(v / s)) < 1e-9;
  // Whole numbers stay on a whole number scale.
  const wholes = values.every((v) => whole(v, 1));
  const steps: number[] = [];
  for (let e = wholes ? 0 : -2; e <= 6; e += 1) for (const m of [1, 2, 2.5, 5]) if (!wholes || whole(m * 10 ** e, 1)) steps.push(m * 10 ** e);
  const linesAt = (s: number) => Math.ceil(max / s - 1e-9);
  // First choice: every bar ends on a line, and there are about five lines.
  const exact = steps.filter((s) => values.every((v) => whole(v, s)) && linesAt(s) >= 2 && linesAt(s) <= 10);
  const step = exact.length > 0 ? exact.reduce((best, s) => (Math.abs(linesAt(s) - 5) < Math.abs(linesAt(best) - 5) ? s : best)) : (steps.find((s) => linesAt(s) <= 6) ?? steps[steps.length - 1]);
  const lines = linesAt(step);
  return { top: Math.round(lines * step * 1e6) / 1e6, step, lines };
}

export interface CardGrid {
  cols: number;
  /** Width of one card. */
  card: number;
  /** Letter size. */
  size: number;
}

const CARD_GAP = 8;
const CARD_PAD = 8;
const COLUMNS: Record<number, number[]> = { 2: [2, 1], 3: [3, 1], 4: [4, 2, 1], 5: [3, 2, 1], 6: [3, 2, 1], 7: [4, 2, 1], 8: [4, 2, 1] };

/** How many cards go side by side, so the writing on them stays readable. */
export function cardGrid(cards: { text: string; note?: string }[], width: number): CardGrid {
  const texts = cards.flatMap((c) => [c.text, ...(c.note ? [c.note] : [])]);
  const tries = COLUMNS[cards.length] ?? [2, 1];
  const inner = (cols: number) => (width - CARD_GAP * (cols - 1)) / cols - CARD_PAD * 2;
  const cols = tries.find((c) => fitsIn(texts, inner(c), 14, 2)) ?? tries[tries.length - 1];
  return { cols, card: Math.floor((width - CARD_GAP * (cols - 1)) / cols), size: sizeToFit(texts, inner(cols), cards.length <= 4 ? 19 : 17, 13, 2) };
}

export interface DotSize {
  /** Width of one counter, the space between two, and the space around a group. */
  d: number;
  gap: number;
  pad: number;
  /** Counters in a row, group by group. */
  per: number[];
  /** Width and height of each group's frame. */
  frames: { w: number; h: number }[];
}

const DOT_SIZES = [26, 24, 22, 20, 18, 16, 14, 12, 10, 9, 8, 7, 6];
export const GROUP_GAP = 8;

/**
 * The biggest counters that let every group sit inside `width` and `height`.
 * Without `per_row`, counters go in rows of five, the way ten frames do.
 */
export function dotSize(groups: { count: number }[], perRow: number | undefined, width: number, height: number, under: number): DotSize {
  const plan = (d: number): DotSize => {
    const gap = Math.max(2, Math.round(d * 0.22));
    const pad = d >= 12 ? 6 : 4;
    const per = groups.map((g) => Math.max(1, Math.min(perRow ?? 5, g.count)));
    const frames = groups.map((g, i) => {
      const rows = Math.max(1, Math.ceil(g.count / per[i]));
      return { w: per[i] * d + (per[i] - 1) * gap + pad * 2, h: rows * d + (rows - 1) * gap + pad * 2 };
    });
    return { d, gap, pad, per, frames };
  };
  const tall = (p: DotSize) => {
    // Groups go side by side until the width is used up, then start a new row.
    let total = 0;
    let rowW = 0;
    let rowH = 0;
    for (const f of p.frames) {
      if (f.w > width) return Infinity;
      if (rowW > 0 && rowW + GROUP_GAP + f.w > width) {
        total += rowH + under + GROUP_GAP;
        rowW = 0;
        rowH = 0;
      }
      rowW += (rowW > 0 ? GROUP_GAP : 0) + f.w;
      rowH = Math.max(rowH, f.h);
    }
    return total + rowH + under;
  };
  for (const d of DOT_SIZES) if (tall(plan(d)) <= height) return plan(d);
  return plan(DOT_SIZES[DOT_SIZES.length - 1]);
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BlockPlan {
  /** The side of a single one. */
  unit: number;
  hundreds: Rect[];
  tens: Rect[];
  ones: Rect[];
  width: number;
  height: number;
}

const UNITS = [12, 11, 10, 9, 8, 7, 6, 5, 4.5, 4, 3.5, 3];

/**
 * Where every base ten block sits: hundreds on the left, then tens, then ones,
 * all standing on the same floor, as big as the board allows.
 */
export function blockPlan(hundreds: number, tens: number, ones: number, width: number, height: number): BlockPlan {
  const plan = (u: number, flatRows: number, rodRows: number): BlockPlan => {
    const gap = Math.max(2, Math.round(u * 0.45));
    const between = Math.max(10, Math.round(u * 1.6));
    const flat = u * 10;
    const flatCols = Math.ceil(hundreds / flatRows);
    const rodCols = Math.ceil(tens / rodRows);
    const oneRows = Math.min(5, Math.max(1, ones));
    const oneCols = Math.ceil(ones / 5);
    const hW = hundreds > 0 ? flatCols * flat + (flatCols - 1) * gap : 0;
    const hH = hundreds > 0 ? flatRows * flat + (flatRows - 1) * gap : 0;
    const tW = tens > 0 ? rodCols * u + (rodCols - 1) * gap : 0;
    const tH = tens > 0 ? rodRows * flat + (rodRows - 1) * gap : 0;
    const oW = ones > 0 ? oneCols * u + (oneCols - 1) * gap : 0;
    const oH = ones > 0 ? oneRows * u + (oneRows - 1) * gap : 0;
    const parts = [hW, tW, oW].filter((w) => w > 0);
    const total = parts.reduce((a, w) => a + w, 0) + between * Math.max(0, parts.length - 1);
    const floor = Math.max(hH, tH, oH);
    let x = 0;
    const h: Rect[] = [];
    const t: Rect[] = [];
    const o: Rect[] = [];
    if (hundreds > 0) {
      for (let i = 0; i < hundreds; i += 1) h.push({ x: x + (i % flatCols) * (flat + gap), y: floor - hH + Math.floor(i / flatCols) * (flat + gap), w: flat, h: flat });
      x += hW + between;
    }
    if (tens > 0) {
      for (let i = 0; i < tens; i += 1) t.push({ x: x + (i % rodCols) * (u + gap), y: floor - tH + Math.floor(i / rodCols) * (flat + gap), w: u, h: flat });
      x += tW + between;
    }
    // Ones stack up from the floor in columns of five.
    for (let i = 0; i < ones; i += 1) o.push({ x: x + Math.floor(i / 5) * (u + gap), y: floor - u - (i % 5) * (u + gap), w: u, h: u });
    return { unit: u, hundreds: h, tens: t, ones: o, width: total, height: floor };
  };
  let last = plan(UNITS[UNITS.length - 1], 3, 2);
  for (const u of UNITS) {
    for (const flatRows of [1, 2, 3]) {
      if (flatRows > Math.max(1, hundreds)) continue;
      for (const rodRows of [1, 2]) {
        if (rodRows > 1 && tens <= 10) continue;
        const p = plan(u, flatRows, rodRows);
        if (p.width <= width && p.height <= height) return p;
        last = p;
      }
    }
  }
  return last;
}

/** Where the things of a cycle sit, as angles in degrees: 0 points right, 90 points down. */
export function anglesOf(n: number, rtl: boolean): number[] {
  // Two things sit side by side. More start at the top and go round, the way the language reads.
  const start = n === 2 ? (rtl ? 0 : 180) : -90;
  return Array.from({ length: n }, (_, i) => start + (rtl ? -1 : 1) * i * (360 / n));
}
