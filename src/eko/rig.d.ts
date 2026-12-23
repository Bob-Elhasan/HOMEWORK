// Types for rig.js, the locked Eko v2.3 character file. Keep rig.js identical
// to the design source; change the drawing there, not here.
export type Mood = 'neutral' | 'hello' | 'listen' | 'think' | 'talk' | 'hint' | 'cheer' | 'again' | 'rest';
export type EkoParams = Record<string, number>;

declare const Eko: {
  REST: EkoParams;
  MOUTHS: Record<'closed' | 'ah' | 'eh' | 'ee' | 'oh' | 'oo' | 'fv' | 'ss', EkoParams>;
  /** The numbers for a mood at an age: 0 = grades 2 to 3, 0.5 = main, 1 = grades 6 to 8. */
  pose(mood: Mood, age?: number): EkoParams;
  svg(params: EkoParams, options?: { viewBox?: string; shadow?: boolean }): string;
};
export default Eko;
