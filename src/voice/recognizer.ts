import { Platform } from 'react-native';
import { LISTEN_AS, voiceLang } from './lang';
import type { EndReason, Recognizer } from './mic-core';

type Speech = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

/** Children stop to think. Give them longer than an adult would need. */
const PAUSE_MS = 1800;
const LONGEST_MS = 25_000;

let cached: Speech | null | undefined;
function speech(): Speech | null {
  if (cached === undefined) {
    try {
      cached = (require('expo-speech-recognition') as typeof import('expo-speech-recognition')).ExpoSpeechRecognitionModule;
    } catch {
      // Not in this build, for example inside Expo Go.
      cached = null;
    }
  }
  return cached;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let end: ((text: string, why: EndReason) => void) | undefined;

/**
 * The phone's own speech recognition, on the phone only. A phone that would
 * have to send a child's voice to a server counts as "no", and the child taps
 * or types instead. Nothing is recorded to a file.
 */
export const recognizer: Recognizer = {
  handsFree: true,
  where: 'phone',

  async support() {
    const s = speech();
    if (!s?.supportsOnDeviceRecognition()) return 'no';
    if (Platform.OS !== 'android') return 'yes';
    const { installedLocales, locales } = await s.getSupportedLocales({ androidRecognitionServicePackage: 'com.google.android.as' });
    // Asked again whenever the language changes: a phone can have English and not Arabic.
    const lang = voiceLang();
    if (installedLocales.some((l) => l.startsWith(lang))) return 'yes';
    return locales.some((l) => l.startsWith(lang)) ? 'needs_download' : 'no';
  },

  async download() {
    await speech()?.androidTriggerOfflineModelDownload({ locale: LISTEN_AS[voiceLang()] });
  },

  start(hints, { onOpen, onEnd }) {
    const s = speech();
    let text = '';
    let why: EndReason = 'done';
    let over = false;
    const subs: { remove: () => void }[] = [];
    end = (words, reason) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      subs.forEach((sub) => sub.remove());
      onEnd(words, reason);
    };
    const mine = end;
    if (!s) return mine('', 'failed');
    subs.push(
      s.addListener('audiostart', () => {
        if (!over) onOpen();
      }),
      s.addListener('result', ({ results }) => {
        text = results[0]?.transcript ?? text;
      }),
      s.addListener('error', ({ error }) => {
        if (error === 'not-allowed' || error === 'service-not-allowed') why = 'denied';
        else if (error !== 'no-speech' && error !== 'speech-timeout') why = 'failed';
      }),
      s.addListener('end', () => mine(text, why)),
    );
    timer = setTimeout(() => s.stop(), LONGEST_MS);
    s.requestMicrophonePermissionsAsync()
      .then(({ granted }) => {
        if (over) return;
        if (!granted) return mine('', 'denied');
        s.start({
          lang: LISTEN_AS[voiceLang()],
          requiresOnDeviceRecognition: true,
          interimResults: true,
          maxAlternatives: 1,
          contextualStrings: hints,
          androidIntentOptions: {
            EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: PAUSE_MS,
            // The safety check has to see the real words. They are never shown.
            EXTRA_MASK_OFFENSIVE_WORDS: false,
          },
          // Keeps Eko's voice at full volume after the microphone closes.
          iosCategory: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker', 'allowBluetooth'], mode: 'default' },
        });
      })
      .catch(() => mine('', 'failed'));
  },

  finish() {
    speech()?.stop();
  },

  cancel() {
    end?.('', 'done');
    speech()?.abort();
  },
};
