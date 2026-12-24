import { SPEAK_AS, voiceLang } from './lang';
import { createPageSpeaker, type Line, type Synth } from './page-speech';

/**
 * At the app's own web address Eko speaks with the device's own voice, so the
 * words go nowhere. How it copes with each browser is in page-speech.ts.
 */
export const speaker = createPageSpeaker({
  synth: () => (typeof speechSynthesis === 'undefined' ? undefined : (speechSynthesis as unknown as Synth)),
  line: (text) => new SpeechSynthesisUtterance(text) as unknown as Line,
  lang: () => SPEAK_AS[voiceLang()],
});

// A browser fills in its list of voices only after it is asked for it. Asked
// now, the list is there by the first touch.
if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices();

// A phone only lets a page speak once it has spoken from inside a touch. So
// the first touches anywhere say nothing, quietly, and after that Eko may
// speak. An iPhone counts the end of a touch, a click and a key press, and
// not the start of a touch.
if (typeof document !== 'undefined') {
  const TOUCHES = ['touchend', 'pointerup', 'click', 'keydown'] as const;
  const onTouch = () => {
    if (speaker.prime()) TOUCHES.forEach((type) => document.removeEventListener(type, onTouch, true));
  };
  TOUCHES.forEach((type) => document.addEventListener(type, onTouch, { capture: true, passive: true }));
}
