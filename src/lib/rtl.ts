import { I18nManager, Platform, type ViewProps } from 'react-native';
import type { AppLanguage } from './i18n';

// Languages that read right-to-left.
const RTL_LANGUAGES: ReadonlySet<AppLanguage> = new Set<AppLanguage>(['ar']);

export function isRtlLanguage(language: AppLanguage): boolean {
  return RTL_LANGUAGES.has(language);
}

const web = Platform.OS === 'web';

/**
 * Makes everything inside a view read in the language's direction, whatever the
 * rest of the app does: an Arabic lesson can sit inside an English app. Rows
 * turn round, and `start` and `end` swap sides, at once and without a restart.
 */
export function directionProps(language: AppLanguage): ViewProps {
  const dir = isRtlLanguage(language) ? 'rtl' : 'ltr';
  // The web build reads `dir`, which React Native's own types leave out.
  return web ? ({ dir } as ViewProps) : { style: { direction: dir } };
}

/**
 * Lines text up with the side its screen starts from, even when a line is in
 * the other script. Phones swap `left` by themselves inside a right-to-left view.
 */
export const startAlign = (language: AppLanguage) => (web && isRtlLanguage(language) ? 'right' : 'left');

/**
 * The parts outside our own views. On the web that is the document. On a phone it
 * is the system's own pieces, such as the way screens slide, and those only turn
 * round the next time the app starts.
 */
export function applyLayoutDirection(language: AppLanguage): void {
  const rtl = isRtlLanguage(language);
  if (web) {
    if (typeof document === 'undefined') return;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  } else if (I18nManager.isRTL !== rtl) {
    I18nManager.allowRTL(rtl);
    I18nManager.forceRTL(rtl);
  }
}
