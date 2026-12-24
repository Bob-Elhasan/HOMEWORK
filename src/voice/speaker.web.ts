import * as Speech from 'expo-speech';
import { borrow, type PageSpeech } from './claude-page';
import { SPEAK_AS, voiceLang } from './lang';
import type { SpeakOptions } from './speaker';

let page: PageSpeech | null = null;
const wait = new Promise<void>((done) => setTimeout(done, 1500));
/** The page can take a while to answer, so the first line doesn't wait for long. */
const asked = Promise.race([
  borrow<PageSpeech>('tts').then((p) => {
    page = p;
  }),
  wait,
]);
let latest = 0;

/** In the preview, Claude's voice if the page has one, else the browser's. */
export const speaker = {
  async speak(text: string, { age, onStart, onEnd }: SpeakOptions) {
    const mine = ++latest;
    await asked;
    if (mine !== latest) return;
    if (page) {
      onStart();
      try {
        await page.speak(text, { voice: age >= 1 ? 'rounded' : 'airy', language: voiceLang() });
        return onEnd();
      } catch {
        // Stopped on purpose, or the page could not speak.
        if (mine !== latest) return;
      }
    }
    Speech.speak(text, { language: SPEAK_AS[voiceLang()], pitch: age >= 1 ? 1 : 1.15, onStart, onDone: onEnd, onStopped: onEnd, onError: onEnd });
  },
  stop() {
    latest += 1;
    void Promise.resolve(page?.stop()).catch(() => {});
    void Speech.stop();
  },
};
