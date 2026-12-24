import { Platform } from 'react-native';
import { TEST_BUILD } from '../lib/build';
import { LISTEN_AS, voiceLang } from './lang';
import type { EndReason, Recognizer } from './mic-core';
import { supportFor } from './support';

type Speech = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

/** Children stop to think. Give them longer than an adult would need. */
const PAUSE_MS = 1800;
const LONGEST_MS = 25_000;

let cached: Speech | null | undefined;
export function speech(): Speech | null {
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
/** Languages the phone could not say anything about beforehand, and then failed on. */
const failedIn = new Set<string>();
/** The locale the phone has for each language, which is not always the one we would ask for. */
const listenAs: Partial<Record<string, string>> = {};
let problem: string | undefined;

/** Android 13. Below it the phone may hand a voice to a server whatever we ask for. */
const FIRST_PRIVATE_ANDROID = 33;

/**
 * Which of the phone's speech services is believed about what it can hear.
 *
 * A build for children keeps the rule it has always had: only Android System
 * Intelligence, the part of Android that Google documents as having no way to
 * the internet of its own. Phones without it tap and type.
 *
 * The test build for grown-ups believes whatever on-device recognizer the
 * phone has. Most makers' phones do not carry that one service, and a
 * grown-up has to be able to try talking. "On-device" is then the phone
 * maker's word, which nobody here has checked. Letting children use it is a
 * privacy decision for the founder and a lawyer, not something to slip in.
 */
const WHOM_TO_ASK = TEST_BUILD ? {} : { androidRecognitionServicePackage: 'com.google.android.as' };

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
    if (Number(Platform.Version) < FIRST_PRIVATE_ANDROID) return 'no';
    const { installedLocales, locales } = await s.getSupportedLocales(WHOM_TO_ASK).catch(() => ({ installedLocales: [] as string[], locales: [] as string[] }));
    // Asked again whenever the language changes: a phone can have English and not Arabic.
    // In the test build a phone that names no language at all gets one try,
    // with its own on-device recognizer. In a build for children it gets none.
    const lang = voiceLang();
    const answer = supportFor(LISTEN_AS[lang], installedLocales, locales, !TEST_BUILD || failedIn.has(lang));
    listenAs[lang] = answer.listenAs;
    return answer.support;
  },

  problem: () => problem,

  async download() {
    await speech()?.androidTriggerOfflineModelDownload({ locale: listenAs[voiceLang()] ?? LISTEN_AS[voiceLang()] });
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
    problem = undefined;
    if (!s) return mine('', 'failed');
    subs.push(
      s.addListener('audiostart', () => {
        if (!over) onOpen();
      }),
      s.addListener('result', ({ results }) => {
        text = results[0]?.transcript ?? text;
      }),
      s.addListener('error', ({ error }) => {
        problem = error;
        if (error === 'language-not-supported') failedIn.add(voiceLang());
        // The phone itself said no, so the app goes to tapping instead of asking again.
        if (error === 'not-allowed' || error === 'service-not-allowed' || error === 'language-not-supported') why = 'denied';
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
          lang: listenAs[voiceLang()] ?? LISTEN_AS[voiceLang()],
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
