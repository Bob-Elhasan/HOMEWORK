// Picks the voice Eko speaks with at the app's own web address: one that
// belongs to the device. Some browsers also offer voices that send the words
// to a server to be read aloud, and Eko's lines can hold a child's name.

/** The part of a browser's voice that matters here. */
export interface Voice {
  lang: string;
  /** True if the device itself does the speaking. */
  localService: boolean;
}

const same = (a: string, b: string) => a.replace('_', '-').toLowerCase() === b.toLowerCase();
const sameLanguage = (a: string, b: string) => a.slice(0, 2).toLowerCase() === b.slice(0, 2).toLowerCase();

/**
 * The device's own voice for this language.
 * - A voice: use it.
 * - null: the browser says which voices are its own, and none of them speaks
 *   this language. Stay silent and show the words instead.
 * - undefined: the browser doesn't say which are its own (some phones list
 *   every voice as not local, though the phone does the speaking). Let it pick.
 */
export function ownVoice<V extends Voice>(voices: V[], lang: string): V | null | undefined {
  if (!voices.some((v) => v.localService)) return undefined;
  const mine = voices.filter((v) => v.localService && sameLanguage(v.lang, lang));
  return mine.find((v) => same(v.lang, lang)) ?? mine[0] ?? null;
}
