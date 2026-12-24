import type { Support } from './mic-core';

// What a phone's own list of languages means for one language. Plain logic,
// so it can be tested without a phone (test/support.test.ts).

const tidy = (locale: string) => locale.toLowerCase().replace(/_/g, '-');

/** The listed locale to use for a language: the one we would ask for, or else the same language from another country. */
export function pickLocale(wanted: string, list: string[]): string | undefined {
  const lang = tidy(wanted).split('-')[0];
  return list.find((l) => tidy(l) === tidy(wanted)) ?? list.find((l) => tidy(l).split('-')[0] === lang);
}

export interface Answer {
  support: Support;
  /** The locale to listen in, or to fetch. */
  listenAs: string;
}

/**
 * `installed`: ready on the phone now. `offered`: the phone can fetch them.
 * `failedBefore`: the phone named nothing, a try was made, and it failed.
 */
export function supportFor(wanted: string, installed: string[], offered: string[], failedBefore: boolean): Answer {
  const have = pickLocale(wanted, installed);
  if (have) return { support: 'yes', listenAs: have };
  const fetchable = pickLocale(wanted, offered);
  if (fetchable) return { support: 'needs_download', listenAs: fetchable };
  // It named other languages and not this one, so believe it.
  if (installed.length + offered.length > 0) return { support: 'no', listenAs: wanted };
  // It named nothing. Some phones can listen and cannot say in what, so one try is made.
  return { support: failedBefore ? 'no' : 'yes', listenAs: wanted };
}
