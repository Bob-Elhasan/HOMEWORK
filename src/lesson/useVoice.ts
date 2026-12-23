import { useCallback, useEffect, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import { spoken } from './spoken';

/**
 * Eko's voice, using the voice already on the phone: free, works offline and
 * sends nothing anywhere. `talking` drives the mouth.
 */
export function useVoice(age: number) {
  const [on, setOn] = useState(true);
  const [talking, setTalking] = useState(false);
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stop = useCallback(() => {
    run.current += 1;
    clearTimeout(timer.current);
    setTalking(false);
    Speech.stop();
  }, []);

  const speak = useCallback(
    (text: string) => {
      stop();
      if (!on) return;
      const mine = run.current;
      const done = () => {
        if (mine === run.current) setTalking(false);
      };
      Speech.speak(spoken(text), {
        language: 'en-US',
        pitch: age >= 1 ? 1 : 1.15,
        rate: 1,
        onStart: () => {
          if (mine === run.current) setTalking(true);
        },
        onDone: done,
        onStopped: done,
        onError: done,
      });
      // Some phones never report the end of a sentence.
      timer.current = setTimeout(done, text.length * 110 + 2500);
    },
    [age, on, stop],
  );

  const toggle = useCallback(() => {
    stop();
    setOn((v) => !v);
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { on, talking, speak, stop, toggle };
}
