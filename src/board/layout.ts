// Works out where every coloured piece sits, and where it comes from, so the
// whiteboard can move it there. Pure numbers, no drawing.

import type { FractionBar } from '../lesson/types.ts';

/** Hundredths are too thin to move or outline one by one, so they go in tens. */
const FINE = 24;
export const unitOf = (parts: number) => (parts > FINE ? 10 : 1);

export interface Chunk {
  key: string;
  row: number;
  /** Fractions of the bar's width. */
  from: number;
  width: number;
  /** Which of the bar's fills it belongs to: its colour. */
  fill: number;
}

export type Entrance =
  /** Already there. */
  | { type: 'still' }
  /** Slides over from another bar. */
  | { type: 'move'; row: number; from: number; width: number }
  /** Appears, in turn. */
  | { type: 'grow' };

export interface Placed extends Chunk {
  enter: Entrance;
}

export interface Scene {
  chunks: Placed[];
  /** Per bar: where the cuts are, and whether they are being made now. */
  cuts: { row: number; at: number; fresh: boolean }[];
}

export function chunksOf(bars: FractionBar[]): Chunk[] {
  return bars.flatMap((bar, row) => {
    const unit = unitOf(bar.parts);
    let used = 0;
    return bar.fills.flatMap((n, fill) => {
      const list: Chunk[] = [];
      for (let left = n; left > 0; left -= unit) {
        const size = Math.min(unit, left);
        list.push({ key: `${bar.label}/${fill}/${list.length}`, row, from: used / bar.parts, width: size / bar.parts, fill });
        used += size;
      }
      return list;
    });
  });
}

const colored = (b: FractionBar) => b.fills.map((n) => n / b.parts);
const sameColour = (a: FractionBar, b: FractionBar) => {
  const [x, y] = [colored(a), colored(b)];
  return x.length === y.length && x.every((n, i) => Math.abs(n - y[i]) < 1e-9);
};

export function scene(before: FractionBar[], now: FractionBar[]): Scene {
  const old = new Map(before.map((b) => [b.label, b]));
  const goneRows = new Set(before.flatMap((b, i) => (now.some((n) => n.label === b.label) ? [] : [i])));
  // Pieces of bars that are leaving, ready to be moved into bars that are new.
  const loose = chunksOf(before).filter((c) => goneRows.has(c.row));
  const chunks = chunksOf(now).map((c): Placed => {
    const bar = now[c.row];
    const was = old.get(bar.label);
    if (was && sameColour(was, bar)) return { ...c, enter: { type: 'still' } };
    const source = was ? undefined : loose.shift();
    return { ...c, enter: source ? { type: 'move', row: source.row, from: source.from, width: source.width } : { type: 'grow' } };
  });
  const cuts = now.flatMap((bar, row) => {
    const unit = unitOf(bar.parts);
    const was = old.get(bar.label);
    const had = (at: number) => !was || Array.from({ length: was.parts / unitOf(was.parts) }, (_, i) => (i * unitOf(was.parts)) / was.parts).some((x) => Math.abs(x - at) < 1e-9);
    return Array.from({ length: Math.ceil(bar.parts / unit) - 1 }, (_, i) => {
      const at = ((i + 1) * unit) / bar.parts;
      return { row, at, fresh: !had(at) };
    });
  });
  return { chunks, cuts };
}
