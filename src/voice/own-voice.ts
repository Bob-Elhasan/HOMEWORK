// Picks the voice Eko speaks with at the app's own web address: one that
// belongs to the device. Some browsers also offer voices that send the words
// to a server to be read aloud, and Eko's lines can hold a child's name.

/** The part of a browser's voice that matters here. */
export interface Voice {
  lang: string;
  /** True if the device itself does the speaking. */
  localService: boolean;
  /** The voice's own name, such as "Samantha". */
  name?: string;
  /** The voice the device uses when nobody chooses. */
  default?: boolean;
}

const same = (a: string, b: string) => a.replace('_', '-').toLowerCase() === b.toLowerCase();
const sameLanguage = (a: string, b: string) => a.slice(0, 2).toLowerCase() === b.slice(0, 2).toLowerCase();

// iPhones, iPads and Macs list joke voices and old robot voices beside the real
// ones, in alphabetical order. Taking the first English voice there gives a
// croak called Albert. These are stepped around unless there is nothing else.
const ODD = new Set([
  'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos', 'deranged', 'good news', 'hysterical', 'jester', 'organ', 'pipe organ',
  'princess', 'superstar', 'trinoids', 'whisper', 'wobble', 'zarvox', 'fred', 'junior', 'kathy', 'ralph',
  'eddy', 'flo', 'grandma', 'grandpa', 'jacques', 'reed', 'rocko', 'sandy', 'shelley',
]);
/** Voices known to read well, where a device has several. */
const GOOD = new Set([
  'samantha', 'alex', 'allison', 'ava', 'evan', 'joelle', 'nathan', 'nicky', 'noelle', 'susan', 'tom', 'zoe', 'karen', 'daniel', 'kate', 'moira', 'oliver', 'rishi', 'serena', 'tessa',
  'thomas', 'amélie', 'amelie', 'audrey', 'aurélie', 'aurelie', 'marie',
  'majed', 'maged', 'laila', 'mariam', 'tarik',
]);
/** "Eddy (English (US))" and "Samantha (Enhanced)" are Eddy and Samantha. */
const plainName = (name = '') => name.toLowerCase().split('(')[0]!.trim();

/** Higher is better. A joke voice loses to any real one, even from another country. */
function fit(voice: Voice, lang: string): number {
  const name = plainName(voice.name);
  return (
    (ODD.has(name) ? -200 : 0) +
    (same(voice.lang, lang) ? 100 : 0) +
    (voice.default ? 40 : 0) +
    (GOOD.has(name) ? 20 : 0) +
    // The fuller recording of a voice, where someone has fetched it.
    (/enhanced|premium/i.test(voice.name ?? '') ? 10 : 0)
  );
}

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
  // The best fit, and the earlier one where two fit equally.
  return mine.reduce<V | null>((best, v) => (best === null || fit(v, lang) > fit(best, lang) ? v : best), null);
}
