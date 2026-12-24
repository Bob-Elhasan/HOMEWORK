import * as Speech from 'expo-speech';
import { SPEAK_AS, voiceLang } from './lang';

export interface SpeakOptions {
  /** 0 = grades 2 to 3, 0.5 = main, 1 = grades 6 to 8. */
  age: number;
  onStart: () => void;
  /** Finished, stopped or failed. */
  onEnd: () => void;
}

/** The voice already on the phone: free, works offline and sends nothing anywhere. */
export const speaker = {
  speak(text: string, { age, onStart, onEnd }: SpeakOptions) {
    Speech.speak(text, {
      language: SPEAK_AS[voiceLang()],
      pitch: age >= 1 ? 1 : 1.15,
      rate: 1,
      onStart,
      onDone: onEnd,
      onStopped: onEnd,
      onError: onEnd,
    });
  },
  stop() {
    void Speech.stop();
  },
};
