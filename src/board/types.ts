import type { FractionBar } from '../lesson/types.ts';

/**
 * What Eko's whiteboard can draw. A lesson picks the kind that fits the idea.
 * Every kind is plain data, so a new lesson is a new file and not new code.
 * The limits in the comments are checked by `src/lesson/check-lesson.ts`.
 */
export type Board =
  /** Strips cut into equal pieces: fractions, decimals, percent. */
  | { kind: 'bars'; bars: FractionBar[] }
  /** One to four short lines of writing: a sentence, a sum, a word. `mark` underlines those exact pieces. "___" draws a blank. */
  | { kind: 'text'; lines: string[]; mark?: string[] }
  /** Up to eight labelled cards: words, things to sort, parts of something. */
  | { kind: 'cards'; cards: { text: string; note?: string }[] }
  /** A small table, up to four columns and six rows: sorting, comparing, place value, verb forms. */
  | { kind: 'table'; head?: string[]; rows: string[][] }
  /** Up to six things in order. line: one after the other. cycle: goes round. timeline: each with a date or time in `label`. */
  | { kind: 'steps'; shape: 'line' | 'cycle' | 'timeline'; items: { text: string; label?: string }[] }
  /** A number line with ticks every `step`, at most 21 ticks. `marks` are dots, `jumps` are hops drawn above. */
  | { kind: 'numberline'; from: number; to: number; step: number; marks?: { at: number; label?: string }[]; jumps?: { from: number; to: number; label?: string }[] }
  /** Counters in groups, up to 6 groups of up to 20: counting, equal groups, arrays (`per_row`), taking away (`crossed`). */
  | { kind: 'dots'; groups: { count: number; label?: string; crossed?: number }[]; per_row?: number }
  /** Base ten blocks: hundreds squares, tens rods and ones, at most 9 hundreds, 19 tens and 19 ones. */
  | { kind: 'blocks'; hundreds?: number; tens?: number; ones?: number }
  /** A flat shape with labels on its sides. `grid` cuts a rectangle into unit squares. `degrees` is for an angle. */
  | {
      kind: 'shape';
      shape: 'rectangle' | 'square' | 'triangle' | 'right_triangle' | 'circle' | 'angle';
      labels?: { top?: string; bottom?: string; left?: string; right?: string; inside?: string };
      grid?: { cols: number; rows: number };
      degrees?: number;
    }
  /** A coordinate grid from 0 to `size` (or -size to size with `four`), with points and straight lines. */
  | { kind: 'grid'; size: number; four?: boolean; points?: { x: number; y: number; label?: string }[]; lines?: { from: [number, number]; to: [number, number] }[] }
  /** A bar chart, up to six bars. */
  | { kind: 'chart'; bars: { label: string; value: number }[]; unit?: string }
  /** A clock face. */
  | { kind: 'clock'; hour: number; minute: number };

export type BoardKind = Board['kind'];

/** Something the whiteboard does on top of the drawing. Bars are named by label, pieces count from 0. */
export interface Cue {
  /** Bars only: a ring around single pieces. */
  point?: { bar: string; piece: number }[];
  /** Bars only: a dashed line at the middle of every bar. */
  half?: boolean;
  /** Bars only: a dashed line down from where this bar's colour stops. */
  edge?: string;
  /** Bars only: numbers appear on the pieces one by one. Must stop short of the answer. */
  count?: { bar: string; to: number };
  /** Bars only: frames every `of` pieces of a bar as one group. */
  groups?: { bar: string; of: number };
  /**
   * Every other kind: a ring around these, counted from 0. Lines of text, cards,
   * table rows, steps, marks on a number line, groups of dots, points on a
   * grid, bars of a chart.
   */
  focus?: number[];
  /** Short lines written under the drawing. */
  write?: string[];
}

export const NO_BOARD: Board = { kind: 'bars', bars: [] };

/** A step, an opening or a beat may give `board`, or just `bars` as the first lessons do. */
export const boardFrom = (x: { board?: Board; bars?: FractionBar[] }): Board => x.board ?? { kind: 'bars', bars: x.bars ?? [] };

/** Every piece of writing a board puts on screen, for the checks that nothing gives an answer away. */
export function wordsOn(board: Board): string[] {
  switch (board.kind) {
    case 'bars':
      return board.bars.map((b) => `${b.label} ${b.fills.reduce((a, n) => a + n, 0)}/${b.parts}`);
    case 'text':
      return board.lines;
    case 'cards':
      return board.cards.flatMap((c) => [c.text, ...(c.note ? [c.note] : [])]);
    case 'table':
      return [...(board.head ?? []), ...board.rows.flat()];
    case 'steps':
      return board.items.flatMap((i) => [i.text, ...(i.label ? [i.label] : [])]);
    case 'numberline':
      return [...(board.marks ?? []).map((m) => m.label ?? String(m.at)), ...(board.jumps ?? []).flatMap((j) => (j.label ? [j.label] : []))];
    case 'dots':
      return board.groups.flatMap((g) => (g.label ? [g.label] : []));
    case 'blocks':
      return [];
    case 'shape':
      return Object.values(board.labels ?? {});
    case 'grid':
      return (board.points ?? []).flatMap((p) => (p.label ? [p.label] : []));
    case 'chart':
      return board.bars.map((b) => `${b.label} ${b.value}`);
    case 'clock':
      return [];
  }
}
