import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useStill } from '../lib/useStill';
import rig, { type EkoParams, type Mood } from './rig';

const VIEW_BOX = '-325 -620 650 650';
const EASE_MS = 280;
const FRAME_MS = 33;
const MOUTH_MS = 95;
const BLINK_MS = 120;
const TALK_SHAPES = ['ah', 'ss', 'eh', 'closed', 'oh', 'ee', 'closed', 'oo'] as const;

interface Props {
  mood: Mood;
  /** 0 = grades 2 to 3, 0.5 = main, 1 = grades 6 to 8. */
  age?: number;
  talking?: boolean;
  /** Only ever `mic status === 'listening'`: teal ears mean the microphone is really open. */
  listening?: boolean;
  size: number;
}

export function ageForGrade(grade: number): number {
  if (grade <= 3) return 0;
  return grade <= 5 ? 0.5 : 1;
}

/**
 * Eko on screen. It redraws only while something moves (a pose change, a
 * blink, talking) so cheap phones stay cool.
 */
export function Eko({ mood: asked, age = 0.5, talking = false, listening = false, size }: Props) {
  const mood = listening ? 'listen' : asked;
  const current = useRef<EkoParams>({ ...rig.pose(mood, age), hear: listening ? 1 : 0 });
  const [xml, setXml] = useState(() => rig.svg(current.current, { viewBox: VIEW_BOX }));
  const still = useStill();

  useEffect(() => {
    const target: EkoParams = { ...rig.pose(mood, age), hear: listening ? 1 : 0 };
    const draw = (p: EkoParams) => setXml(rig.svg(p, { viewBox: VIEW_BOX }));
    if (still) {
      current.current = target;
      draw(target);
      return;
    }
    const from = { ...current.current };
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const t = Math.min(1, elapsed / EASE_MS);
      if (t === 1 && !talking) clearInterval(timer);
      const eased = 1 - (1 - t) ** 3;
      const next: EkoParams = {};
      for (const key in target) next[key] = (from[key] ?? 0) + (target[key] - (from[key] ?? 0)) * eased;
      current.current = next;
      const mouth = talking ? rig.MOUTHS[TALK_SHAPES[Math.floor(elapsed / MOUTH_MS) % TALK_SHAPES.length]] : null;
      // Poses drawn mid-word have an open mouth; close it when Eko is quiet.
      draw(mouth ? { ...next, ...mouth } : { ...next, mO: mood === 'cheer' ? next.mO : 0 });
    }, talking ? MOUTH_MS : FRAME_MS);
    return () => clearInterval(timer);
  }, [mood, age, talking, listening, still]);

  useEffect(() => {
    if (still || talking) return;
    let open: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      const quiet = { ...current.current, mO: mood === 'cheer' ? current.current.mO : 0 };
      setXml(rig.svg({ ...quiet, open: 0.05 }, { viewBox: VIEW_BOX }));
      open = setTimeout(() => setXml(rig.svg(quiet, { viewBox: VIEW_BOX })), BLINK_MS);
    }, 3800);
    return () => {
      clearInterval(timer);
      clearTimeout(open);
    };
  }, [mood, still, talking]);

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: size, height: size }}>
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  );
}
