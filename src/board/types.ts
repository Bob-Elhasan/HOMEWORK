/** Something the whiteboard does on top of the bars. Bars are named by label, pieces count from 0. */
export interface Cue {
  /** A ring around single pieces. */
  point?: { bar: string; piece: number }[];
  /** A dashed line at the middle of every bar. */
  half?: boolean;
  /** A dashed line down from where this bar's colour stops. */
  edge?: string;
  /** Numbers appear on the pieces one by one. Must stop short of the answer. */
  count?: { bar: string; to: number };
  /** Frames every `of` pieces of a bar as one group. */
  groups?: { bar: string; of: number };
  /** Short lines written under the bars. */
  write?: string[];
}
