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

/** Letters by width in Nunito ExtraBold, in letter heights. Every other sign counts as 0.62. */
const WIDTHS: [number, string][] = [
  [0.28, "ijI.,!:;'|"], [0.34, 'l/'], [0.4, 'ftrJ()[]'], [0.5, 'csz-?\u00E7'], [0.57, 'aekvxyFLE\u00E9\u00E8\u00EA\u00E0\u00E2'],
  [0.7, 'BCKPRSVXTYZ'], [0.79, 'ADGHNOQU'], [0.92, 'mwM%@'], [1.14, 'W'],
];
/** Arabic letters by width in Baloo Bhaijaan 2: at the end of a joined piece, and joined to a letter after them. */
const ARABIC_WIDTHS: [string, number, number][] = [
  ['\u0628\u062A\u062B', 0.92, 0.33], ['\u0626\u064A\u0649', 0.77, 0.33], ['\u0646\u0644', 0.72, 0.32], ['\u062C\u062D\u062E', 0.67, 0.66], ['\u0633\u0634', 1.22, 0.79], ['\u0635\u0636', 1.31, 0.89],
  ['\u0637\u0638', 0.77, 0.69], ['\u0639\u063A', 0.64, 0.55], ['\u0641', 0.91, 0.5], ['\u0642', 0.76, 0.5], ['\u0643', 0.81, 0.46], ['\u0645', 0.67, 0.59], ['\u0647', 0.54, 0.66],
  ['\u0627\u0623\u0625\u0622', 0.3, 0.3], ['\u062F\u0630', 0.58, 0.58], ['\u0631\u0632', 0.44, 0.44], ['\u0648\u0624', 0.52, 0.52],
];
const LATIN_WIDTH = new Map(WIDTHS.flatMap(([w, chars]) => [...chars].map((ch): [string, number] => [ch, w])));
const ARABIC_WIDTH = new Map(ARABIC_WIDTHS.flatMap(([chars, end, joined]) => [...chars].map((ch): [string, [number, number]] => [ch, [end, joined]])));

/** Arabic letters that join the letter after them. */
const JOINS = /[\u0626\u0628\u062A-\u062E\u0633-\u063F\u0641-\u0647\u0649\u064A\u0640]/;
const LETTER = /[\u0620-\u064A]/;

/** How wide a piece of writing is, in letter heights, for the bold fonts the board uses. It leans a little wide. */
export function widthOf(text: string): number {
  const chars = [...text].filter((ch) => !STACKED.test(ch));
  return chars.reduce((w, ch, i) => {
    if (ch === ' ' || ch === '\u00A0') return w + 0.28;
    const arabic = ARABIC_WIDTH.get(ch);
    if (arabic) return w + (JOINS.test(ch) && LETTER.test(chars[i + 1] ?? '') ? arabic[1] : arabic[0]);
    return w + (LATIN_WIDTH.get(ch) ?? 0.62);
  }, 0);
}

const longestWord = (text: string) => Math.max(0, ...text.split(/\s+/).map(widthOf));

/** How much of `lines` lines a wrapped piece really fills: a line is rarely full to the last letter. */
const WRAPPED = 0.87;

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
    const spots: [number, number][] = [];
    for (let at = line.indexOf(mark); at >= 0; at = line.indexOf(mark, at + mark.length)) {
      let end = at + mark.length;
      // A vowel mark belongs to the letter under it, so it is underlined with it.
      while (end < line.length && STACKED.test(line[end])) end += 1;
      spots.push([at, end]);
    }
    // "ne" means the word "ne", not the end of "une". Without such a word it is a piece of one.
    const letter = (ch: string | undefined) => ch !== undefined && /[\p{L}\p{N}\p{M}]/u.test(ch);
    const words = spots.filter(([at, end]) => !(letter(line[at]) && letter(line[at - 1])) && !(letter(line[end - 1]) && letter(line[end])));
    for (const [at, end] of words.length > 0 ? words : spots) as.fill('mark', at, end);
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

/** How tall a piece is once it has wrapped. */
export const heightOf = (text: string, width: number, size: number) => linesOf(text, width, size) * tallOf(size, text);

export interface Chunk {
  dir: 'rtl' | 'ltr';
  pieces: Piece[];
}

/**
 * A line cut where it may wrap, for writing with marks or blanks. Undefined
 * for plain writing. Pieces cut inside an Arabic word keep their joined shapes.
 */
export function chunksOf(line: string, marks?: string[]): Chunk[] | undefined {
  const pieces = piecesOf(line, marks);
  if (pieces.every((p) => p.as === 'plain')) return undefined;
  const base = dirOf(line);
  const chunks: Chunk[] = [];
  let word: Piece[] = [];
  const close = () => {
    if (word.length === 0) return;
    const text = word.map((p) => p.text).join('');
    const dir = ARABIC.test(text) ? 'rtl' : /\p{L}/u.test(text) ? 'ltr' : base;
    const last = chunks[chunks.length - 1];
    // Words that read the other way keep their own order, so they stay together.
    if (dir !== base && last?.dir === dir) last.pieces.push(...word);
    else chunks.push({ dir, pieces: word });
    word = [];
  };
  let before = '';
  pieces.forEach((p, n) => {
    for (const bit of p.as === 'blank' ? [p.text] : (p.text.match(/\s+|[^\s]+\s*/g) ?? [])) {
      let text = bit;
      // The bare letters on each side of a cut, without their vowel marks.
      const prev = [...before].reverse().find((ch) => !STACKED.test(ch)) ?? '';
      const next = pieces[n + 1]?.text[0] ?? '';
      const first = [...bit].find((ch) => !STACKED.test(ch)) ?? '';
      if (JOINS.test(prev) && LETTER.test(first)) text = `\u200D${text}`;
      const tail = [...bit].reverse().find((ch) => !STACKED.test(ch)) ?? '';
      if (p.text.endsWith(bit) && JOINS.test(tail) && LETTER.test(next)) text = `${text}\u200D`;
      word.push({ text, as: p.as });
      before = bit;
      if (/\s$/.test(bit)) close();
    }
  });
  close();
  return chunks;
}

export interface CardGrid {
  cols: number;
  /** Width of one card. */
  card: number;
  /** Letter sizes of the word and of the note under it. */
  size: number;
  note: number;
}

export const CARD_GAP = 8;
export const CARD_PAD = 9;
const COLUMNS: Record<number, number[]> = { 2: [2], 3: [3, 2], 4: [4, 2], 5: [3, 2], 6: [3, 2], 7: [4, 3, 2], 8: [4, 2] };

/** How many cards go side by side and how big the writing is, so that all of it can be read and the board stays low. */
export function cardGrid(cards: { text: string; note?: string }[], width: number, height: number): CardGrid {
  const at = (cols: number, size: number): CardGrid & { tall: number; fits: boolean } => {
    const card = Math.min(210, Math.floor((width - CARD_GAP * (cols - 1)) / cols));
    const inner = card - CARD_PAD * 2;
    const note = Math.max(11, size - 3);
    const tall = (c: { text: string; note?: string }) => heightOf(c.text, inner, size) + (c.note ? heightOf(c.note, inner, note) : 0) + CARD_PAD * 2;
    let total = -CARD_GAP;
    for (let i = 0; i < cards.length; i += cols) total += CARD_GAP + Math.max(...cards.slice(i, i + cols).map(tall));
    const fits = total <= height && cards.every((c) => fitsIn([c.text], inner, size, 2) && fitsIn(c.note ? [c.note] : [], inner, note, 2));
    return { cols, card, size, note, tall: total, fits };
  };
  const tries = COLUMNS[cards.length] ?? [2];
  for (let size = cards.length <= 4 ? 20 : 18; size >= 12; size -= 1) for (const cols of tries) if (at(cols, size).fits) return at(cols, size);
  return tries.map((cols) => at(cols, 11)).reduce((a, b) => (b.tall < a.tall ? b : a));
}

export interface TablePlan {
  size: number;
  cols: number[];
  rows: number[];
}

export const CELL_PAD = 8;

/** Letter size, column widths and row heights of a table (the head is the first row if there is one). */
export function tablePlan(rows: string[][], width: number, height: number): TablePlan {
  const count = rows[0].length;
  const at = (size: number): TablePlan & { fits: boolean; whole: boolean } => {
    const pad = CELL_PAD * 2;
    const column = (f: (text: string) => number) => Array.from({ length: count }, (_, c) => Math.max(26, ...rows.map((r) => f(r[c]) * size + pad)));
    const sum = (list: number[]) => list.reduce((a, n) => a + n, 0);
    const whole = column(widthOf);
    const least = column(longestWord);
    let cols: number[];
    if (sum(whole) <= width) {
      // Room to spare is shared out, but a tiny table does not stretch across a big screen.
      const spare = Math.min(width, Math.max(sum(whole) + count * 24, 300)) - sum(whole);
      cols = whole.map((w) => w + spare / count);
    } else {
      const share = Math.max(0, width - sum(least)) / Math.max(1, sum(whole) - sum(least));
      cols = least.map((w, c) => w + (whole[c] - w) * share);
      const over = sum(cols) / width;
      if (over > 1) cols = cols.map((w) => w / over);
    }
    const tall = rows.map((r) => Math.max(tallOf(size, 'a'), ...r.map((text, c) => heightOf(text, cols[c] - pad, size))) + 10);
    return { size, cols, rows: tall, whole: sum(least) <= width, fits: sum(least) <= width && sum(tall) <= height };
  };
  for (let size = 18; size > 11; size -= 1) if (at(size).fits) return at(size);
  // Too full to stay low: then at least no word is cut in two.
  for (let size = 11; size > 9; size -= 1) if (at(size).whole) return at(size);
  return at(9);
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DotPlan {
  /** Width of one counter. */
  d: number;
  label: number;
  height: number;
  groups: { frame: Rect; label?: Rect; dots: { x: number; y: number }[] }[];
}

const DOT_SIZES = [28, 26, 24, 22, 20, 18, 16, 14, 13, 12, 11, 10, 9, 8, 7, 6];
/** How many groups may stand side by side, so that none is left alone if it can be helped. */
const SIDE_BY_SIDE: Record<number, number[]> = { 1: [1], 2: [2, 1], 3: [3, 1], 4: [4, 2, 1], 5: [5, 3, 2, 1], 6: [6, 3, 2, 1] };

/**
 * Where every counter goes: the biggest counters that let all groups and their
 * labels sit inside `width` and `height`. Without `per_row`, counters go in
 * rows of five, the way ten frames do.
 */
export function dotPlan(groups: { count: number; label?: string }[], perRow: number | undefined, width: number, height: number): DotPlan {
  const plan = (d: number, side: number, label: number, lines: number): DotPlan & { fits: boolean } => {
    const gap = Math.max(2, Math.round(d * 0.22));
    const pad = groups.length === 1 && !groups[0].label && groups[0].count > 0 ? 2 : d >= 12 ? 7 : 5;
    const between = 10;
    const cells = groups.map((g) => {
      const per = Math.max(1, Math.min(perRow ?? 5, g.count));
      const rows = Math.max(1, Math.ceil(g.count / per));
      const w = per * d + (per - 1) * gap + pad * 2;
      const h = rows * d + (rows - 1) * gap + pad * 2;
      const text = g.label ?? '';
      const need = text === '' ? 0 : lines === 1 ? widthOf(text) * label + 2 : Math.max(longestWord(text) * label, (widthOf(text) * label) / (2 * WRAPPED)) + 2;
      return { per, w, h, text, wide: Math.max(w, need) };
    });
    const out: DotPlan['groups'] = [];
    let y = 0;
    let fits = true;
    for (let at = 0; at < groups.length; at += side) {
      const row = cells.slice(at, at + side);
      const total = row.reduce((a, c) => a + c.wide, 0) + between * (row.length - 1);
      if (total > width) fits = false;
      const tall = Math.max(...row.map((c) => c.h));
      const under = Math.max(0, ...row.map((c) => (c.text ? heightOf(c.text, c.wide, label) + 3 : 0)));
      let x = (width - total) / 2;
      row.forEach((c, i) => {
        const frame = { x: x + (c.wide - c.w) / 2, y: y + tall - c.h, w: c.w, h: c.h };
        out.push({
          frame,
          label: c.text ? { x, y: y + tall + 3, w: c.wide, h: under - 3 } : undefined,
          dots: Array.from({ length: groups[at + i].count }, (_, n) => ({ x: frame.x + pad + (n % c.per) * (d + gap), y: frame.y + pad + Math.floor(n / c.per) * (d + gap) })),
        });
        x += c.wide + between;
      });
      y += tall + under + between;
    }
    return { d, label, height: y - between, groups: out, fits: fits && y - between <= height };
  };
  const sides = SIDE_BY_SIDE[groups.length] ?? [3, 2, 1];
  const best = (side: number) => {
    for (const d of DOT_SIZES) for (const lines of [1, 2]) for (const label of [15, 13, 11]) {
      const p = plan(d, side, label, lines);
      if (p.fits) return p;
    }
    return undefined;
  };
  // Side by side is easier to compare, as long as the counters stay big enough to count.
  const plans = sides.flatMap((side) => best(side) ?? []);
  const biggest = Math.max(...plans.map((p) => p.d));
  const good = plans.find((p) => p.d >= Math.min(17, biggest * 0.8));
  if (good) return good;
  return plan(6, 2, 11, 2);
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

const UNITS = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4.5, 4, 3.5, 3];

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

