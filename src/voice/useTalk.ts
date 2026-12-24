import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { setVoiceLang, voiceLang, type VoiceLang } from './lang';
import { mic, useMic } from './mic';
import { speaker } from './speaker';
import { spoken } from './spoken';

interface Options {
  /** 0 = grades 2 to 3, 0.5 = main, 1 = grades 6 to 8. */
  age: number;
  /** The language Eko speaks and listens in on this screen. */
  lang?: VoiceLang;
  /** What the child said, as plain text. Pass it to `hear`. */
  onHeard: (text: string) => void;
  /** The microphone was open and nobody spoke. */
  onNothing: () => void;
}

interface Say {
  /** Open the microphone once Eko is done, where the phone allows that. */
  thenListen?: boolean;
  /** Words that help the phone hear the answer. */
  hints?: string[];
  /** Eko finished. Not called if something else was said first. */
  onEnd?: () => void;
}

/** With the sound off, how long a caption stays before things move on. */
const readingTime = (text: string) => 1200 + text.length * 55;

/** Eko's half and the child's half of a conversation, for any screen. */
export function useTalk({ age, lang = 'en', onHeard, onNothing }: Options) {
  const { status } = useMic();
  // Set while rendering, so the very first line is already in the right language.
  if (voiceLang() !== lang) {
    setVoiceLang(lang);
    // A phone can listen in one language and not in another.
    void mic.checkSupport();
  }
  const [sound, setSound] = useState(true);
  const [talking, setTalking] = useState(false);
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef({ onHeard, onNothing, hints: [] as string[] });
  latest.current = { ...latest.current, onHeard, onNothing };

  /** Eko goes quiet and the microphone closes. */
  const hush = useCallback(() => {
    run.current += 1;
    clearTimeout(timer.current);
    setTalking(false);
    speaker.stop();
    mic.cancel();
  }, []);

  const listen = useCallback(() => {
    hush();
    mic.listen({ hints: latest.current.hints, onHeard: (text) => latest.current.onHeard(text), onNothing: () => latest.current.onNothing() });
  }, [hush]);

  const say = useCallback(
    (text: string, { thenListen, hints = [], onEnd }: Say = {}) => {
      hush();
      latest.current.hints = hints;
      const mine = run.current;
      const done = () => {
        if (mine !== run.current) return;
        clearTimeout(timer.current);
        setTalking(false);
        run.current += 1;
        onEnd?.();
        if (thenListen && mic.handsFree) listen();
      };
      if (!sound) {
        timer.current = setTimeout(done, readingTime(text));
        return;
      }
      speaker.speak(spoken(text, lang), {
        age,
        onStart: () => {
          if (mine === run.current) setTalking(true);
        },
        onEnd: done,
      });
      // Some phones never report the end of a sentence.
      timer.current = setTimeout(done, text.length * 110 + 4000);
    },
    [age, lang, hush, listen, sound],
  );

  /** The big button: interrupt Eko and talk, or finish talking. */
  const tapMic = useCallback(() => {
    const now = mic.get().status;
    if (now === 'ready') listen();
    else if (now === 'listening' || now === 'opening') mic.finish();
  }, [listen]);

  const toggleSound = useCallback(() => {
    speaker.stop();
    setTalking(false);
    setSound((v) => !v);
  }, []);

  useEffect(() => {
    // Never listen or talk from the background.
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') hush();
    });
    return () => {
      sub.remove();
      hush();
    };
  }, [hush]);

  return { mic: status, canTalk: status !== 'off' && status !== 'unavailable', listening: status === 'listening', sound, talking, say, hush, tapMic, toggleSound };
}

export type Talk = ReturnType<typeof useTalk>;
