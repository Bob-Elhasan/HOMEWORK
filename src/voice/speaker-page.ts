import { SPEAK_AS, voiceLang } from './lang';
import { ownVoice } from './own-voice';
import type { SpeakOptions } from './speaker';

const synth = (): SpeechSynthesis | undefined => (typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis);

/** A browser fills in its list of voices a moment after the page opens. */
function voices(s: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const now = s.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((done) => {
    const give = () => done(s.getVoices());
    s.addEventListener('voiceschanged', give, { once: true });
    setTimeout(give, 1200);
  });
}

/** With no voice to speak with, how long the words stay on the screen. */
const readingTime = (text: string) => 1200 + text.length * 55;
/** A voice that has not started by now is not coming. */
const NO_VOICE_MS = 4000;

let latest = 0;
/** Held on to, because some browsers forget a line they are still speaking. */
let current: SpeechSynthesisUtterance | undefined;

// A phone only lets a page speak once someone has touched it, and some want
// the first words to come straight from that touch. The first touch anywhere
// says nothing, quietly, so that Eko may speak afterwards.
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    () => {
      const s = synth();
      if (!s || s.speaking || s.pending) return;
      const nothing = new SpeechSynthesisUtterance(' ');
      nothing.volume = 0;
      s.speak(nothing);
    },
    { once: true, capture: true },
  );
}

/** At the app's own web address Eko speaks with the device's own voice, so the words go nowhere. */
export const speaker = {
  async speak(text: string, { age, onStart, onEnd }: SpeakOptions) {
    const mine = ++latest;
    const asked = Date.now();
    const s = synth();
    const voice = s ? ownVoice(await voices(s), SPEAK_AS[voiceLang()]) : null;
    if (mine !== latest) return;
    let started = false;
    let ended = false;
    let wait: ReturnType<typeof setTimeout> | undefined;
    /** No voice: the words stay on the screen for as long as reading them takes. */
    const silent = () => {
      if (started || ended || mine !== latest) return;
      ended = true;
      clearTimeout(wait);
      // A voice that turns up late must not talk over the child.
      s?.cancel();
      setTimeout(
        () => {
          if (mine === latest) onEnd();
        },
        Math.max(0, readingTime(text) - (Date.now() - asked)),
      );
    };
    if (!s || voice === null) return silent();
    const line = new SpeechSynthesisUtterance(text);
    current = line;
    line.lang = voice?.lang ?? SPEAK_AS[voiceLang()];
    if (voice) line.voice = voice;
    line.pitch = age >= 1 ? 1 : 1.15;
    line.rate = 1;
    const end = () => {
      // Stopped on purpose: whoever stopped it carries on.
      if (ended || mine !== latest) return;
      ended = true;
      clearTimeout(wait);
      if (current === line) current = undefined;
      onEnd();
    };
    line.onstart = () => {
      started = true;
      clearTimeout(wait);
      if (mine === latest) onStart();
    };
    line.onend = end;
    // A line that broke off is over. One that never began is read instead.
    line.onerror = () => (started ? end() : silent());
    wait = setTimeout(silent, NO_VOICE_MS);
    s.speak(line);
  },
  stop() {
    latest += 1;
    current = undefined;
    synth()?.cancel();
  },
};
