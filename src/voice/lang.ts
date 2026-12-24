// Which language Eko is speaking and listening in right now. A lesson sets it
// to its own language, and every other screen to the app's language.

export type VoiceLang = 'en' | 'ar' | 'fr';

let current: VoiceLang = 'en';

export const voiceLang = () => current;
export const setVoiceLang = (lang: VoiceLang) => {
  current = lang;
};

/** For the phone's own voice. Arabic is left open so the phone picks the Arabic voice it has. */
export const SPEAK_AS: Record<VoiceLang, string> = { en: 'en-US', ar: 'ar', fr: 'fr-FR' };
/** For the phone's own speech recognition. */
export const LISTEN_AS: Record<VoiceLang, string> = { en: 'en-US', ar: 'ar-EG', fr: 'fr-FR' };
