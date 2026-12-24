import i18next from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { LANGS, type Lang } from '../lesson/types';
import { applyLayoutDirection } from './rtl';
import { ar } from './words/ar';
import { en } from './words/en';
import { fr } from './words/fr';

/** The languages the app's own screens come in. A lesson has its own language. */
export type AppLanguage = Lang;
export const SUPPORTED_LANGUAGES: readonly AppLanguage[] = LANGS;

/** Each language in its own words, so it can be found by someone who reads no other. */
export const LANGUAGE_NAMES: Record<AppLanguage, string> = { en: 'English', ar: 'العربية', fr: 'Français' };

const resources = { en: { translation: en }, ar: { translation: ar }, fr: { translation: fr } };

let initialized = false;

export function initI18n(language: AppLanguage = 'en') {
  if (initialized) return i18next;
  i18next.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  initialized = true;
  return i18next;
}

/** Switches the app's words and its reading direction. The child's profile remembers the choice. */
export function setAppLanguage(language: AppLanguage): void {
  applyLayoutDirection(language);
  if (i18next.language !== language) void i18next.changeLanguage(language);
}

/** The app's language right now. */
export function useAppLanguage(): AppLanguage {
  const { i18n } = useTranslation();
  return LANGS.find((l) => l === i18n.language) ?? 'en';
}

export default i18next;
