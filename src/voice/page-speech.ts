// Eko's voice in a web page, as plain logic that can be tested without a
// browser (speaker-page.ts gives it the real one). It speaks with the device's
// own voice, so Eko's words go nowhere.
//
// Most of what is here exists because of iPhones, iPads and Macs, whose
// browser has rules and gaps of its own:
//  - A page may speak only after it has spoken once from inside a touch.
//  - A line that follows a cancel too closely can lose its "began" and "ended".
//  - Its list of voices starts with joke voices (own-voice.ts).

import { ownVoice, type Voice } from './own-voice.ts';
import type { SpeakOptions } from './speaker.ts';

/** One line for the browser to say. */
export interface Line {
  lang: string;
  voice: Voice | null;
  volume: number;
  pitch: number;
  rate: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

/** The parts of a browser's speech that are used here. */
export interface Synth {
  /** Something is being said right now. */
  readonly speaking: boolean;
  /** Something is waiting behind the line being said. */
  readonly pending: boolean;
  getVoices(): Voice[];
  speak(line: Line): void;
  cancel(): void;
  addEventListener?: (type: 'voiceschanged', then: () => void, how?: { once: boolean }) => void;
}

export interface Browser {
  synth: () => Synth | undefined;
  line: (text: string) => Line;
  /** The language to speak right now, such as "en-US". */
  lang: () => string;
}

/** With no voice to speak with, how long the words stay on the screen. */
const readingTime = (text: string) => 1200 + text.length * 55;
/** A voice that has not started by now is not coming. */
const NO_VOICE_MS = 4000;
/** A browser fills in its list of voices a moment after the page opens. */
const VOICES_MS = 1200;
/** How often the browser is asked whether it is still talking. */
const LOOK_MS = 250;
/** After a line was cut off, the browser gets this long before the next one. */
const SETTLE_MS = 250;
/** The first touches open the voice. One touch can count as two tries, so this is about three touches. */
const PRIME_TRIES = 6;
/** The silent line takes no time. One that is not over by now is forgotten. */
const PRIME_MS = 1000;

export function createPageSpeaker({ synth, line: newLine, lang }: Browser) {
  let latest = 0;
  /** Held on to, because some browsers forget a line they are still speaking. */
  let current: Line | undefined;
  /** The silent line that opens the voice, while it is on its way. */
  let priming: Line | undefined;
  /** The page has been heard to speak, so nothing needs opening any more. */
  let open = false;
  let tries = 0;
  let cutAt = -Infinity;
  let askedForVoices = false;

  function voices(s: Synth): Promise<Voice[]> {
    const now = s.getVoices();
    if (now.length > 0 || askedForVoices) return Promise.resolve(now);
    askedForVoices = true;
    return new Promise((done) => {
      const give = () => done(s.getVoices());
      // An old browser has no way to say that the list is there, so the wait does it.
      s.addEventListener?.('voiceschanged', give, { once: true });
      setTimeout(give, VOICES_MS);
    });
  }

  /** Cuts off what is being said. Never a cancel when nothing is there: see the top of this file. */
  function cut(s: Synth) {
    if (!s.speaking && !s.pending) return;
    s.cancel();
    priming = undefined;
    cutAt = Date.now();
  }

  return {
    /**
     * Opens the voice. Call it from inside the end of a touch, a click or a key
     * press: it says nothing, quietly, and after that Eko may speak at any
     * time. True once there is nothing left to open.
     */
    prime(): boolean {
      const s = synth();
      if (!s || open || tries >= PRIME_TRIES) return true;
      // Something is on its way already, so this touch has nothing to add.
      if (s.speaking || s.pending) return false;
      // Even the silent line goes to a voice of the device's own, never to one on a server.
      const voice = ownVoice(s.getVoices(), lang());
      // No such voice for this language: Eko will not speak in it, so there is nothing to open.
      if (voice === null) return false;
      tries += 1;
      const nothing = newLine(' ');
      nothing.volume = 0;
      nothing.lang = voice?.lang ?? lang();
      if (voice) nothing.voice = voice;
      const over = () => {
        if (priming === nothing) priming = undefined;
      };
      nothing.onstart = () => {
        open = true;
      };
      nothing.onend = () => {
        open = true;
        over();
      };
      nothing.onerror = over;
      priming = nothing;
      setTimeout(over, PRIME_MS);
      s.speak(nothing);
      return false;
    },

    async speak(text: string, { age, onStart, onEnd }: SpeakOptions) {
      const mine = ++latest;
      const asked = Date.now();
      const s = synth();
      const voice = s ? ownVoice(await voices(s), lang()) : null;
      if (mine !== latest) return;
      let started = false;
      let ended = false;
      let wait: ReturnType<typeof setTimeout> | undefined;
      let look: ReturnType<typeof setInterval> | undefined;
      let line: Line | undefined;
      const tidy = () => {
        clearTimeout(wait);
        clearInterval(look);
        if (line && current === line) current = undefined;
      };
      /** No voice: the words stay on the screen for as long as reading them takes. */
      const silent = () => {
        if (started || ended || mine !== latest) return;
        ended = true;
        tidy();
        // A voice that turns up late must not talk over the child.
        if (s) cut(s);
        setTimeout(
          () => {
            if (mine === latest) onEnd();
          },
          Math.max(0, readingTime(text) - (Date.now() - asked)),
        );
      };
      if (!s || voice === null) return silent();
      const settle = SETTLE_MS - (Date.now() - cutAt);
      if (settle > 0) {
        await new Promise((go) => setTimeout(go, settle));
        if (mine !== latest) return;
      }

      const said = newLine(text);
      line = said;
      current = said;
      said.lang = voice?.lang ?? lang();
      if (voice) said.voice = voice;
      said.pitch = age >= 1 ? 1 : 1.15;
      said.rate = 1;
      const begin = () => {
        if (started || ended || mine !== latest) return;
        started = true;
        open = true;
        clearTimeout(wait);
        onStart();
      };
      const end = () => {
        // Stopped on purpose: whoever stopped it carries on.
        if (ended || mine !== latest) return;
        ended = true;
        tidy();
        onEnd();
      };
      said.onstart = begin;
      said.onend = end;
      // A line that broke off is over. One that never began is read instead.
      said.onerror = () => (started ? end() : silent());
      wait = setTimeout(silent, NO_VOICE_MS);

      // The browser is also asked whether it is talking, because it does not
      // always say that a line began or ended. An ending is only believed from a
      // browser that was seen to say "talking" for this very line.
      let talked = false;
      let quiet = 0;
      look = setInterval(() => {
        if (ended || mine !== latest) return clearInterval(look);
        if (s.speaking && !s.pending && !priming) {
          talked = true;
          quiet = 0;
          begin();
        } else if (talked && !s.speaking && !s.pending) {
          quiet += 1;
          if (quiet >= 2) end();
        } else quiet = 0;
      }, LOOK_MS);
      s.speak(said);
    },

    stop() {
      latest += 1;
      const mine = current;
      current = undefined;
      const s = synth();
      // The silent first line is left alone. It is over in a moment, and cutting
      // it off would put a cancel right in front of Eko's first words.
      if (s && (mine || !priming)) cut(s);
    },
  };
}

export type PageSpeaker = ReturnType<typeof createPageSpeaker>;
