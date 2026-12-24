import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Text, type StyleProp, type ViewStyle } from 'react-native';
import { color, font } from '../../ui/theme';
import { dirOf, tallOf } from './fit';

const native = Platform.OS !== 'web';
const bounce = Easing.out(Easing.back(1.6));
const smooth = Easing.inOut(Easing.cubic);

export interface Motion {
  /** Movement is off on this phone. */
  still: boolean;
  /** New things pop in. False for the first picture of a lesson, which is simply there. */
  arrive: boolean;
  /** How long Eko waits before pointing or writing: longer if the drawing itself just changed. */
  after: number;
}

export const MotionContext = createContext<Motion>({ still: true, arrive: false, after: 0 });

/** Runs from 0 to 1 once, after `delay`. Jumps to the end if movement is off. */
export function useRun(delay: number, ms: number, still: boolean, easing = Easing.out(Easing.cubic), driver = native) {
  const [v] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) {
      v.setValue(1);
      return;
    }
    const run = Animated.timing(v, { toValue: 1, duration: ms, delay, easing, useNativeDriver: driver });
    run.start();
    return () => run.stop();
  }, [v, still]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/** The same, for a thing that belongs to the drawing: it only runs if the board changed. */
export function useArrival(delay: number, ms: number, easing = Easing.out(Easing.cubic), driver = native) {
  const { still, arrive } = useContext(MotionContext);
  const [there] = useState(!arrive);
  return useRun(delay, ms, still || there, easing, driver);
}

/** Pops in where it stands. Give it a `key` that lasts as long as the thing does. */
export function Enter({ delay = 0, small = 0.6, style, children }: { delay?: number; small?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const v = useArrival(delay, 280, bounce);
  const seen = v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' });
  return <Animated.View style={[style, { opacity: seen, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [small, 1] }) }] }]}>{children}</Animated.View>;
}

/** A number that slides to its new value whenever it changes. */
export function useSlide(to: number, ms = 480, from = to) {
  const { still } = useContext(MotionContext);
  const [v] = useState(() => new Animated.Value(still ? to : from));
  useEffect(() => {
    if (still) {
      v.setValue(to);
      return;
    }
    const run = Animated.timing(v, { toValue: to, duration: ms, easing: smooth, useNativeDriver: native });
    run.start();
    return () => run.stop();
  }, [v, to, still, ms]);
  return v;
}

/** Pops in at a place on the board, and slides if that place moves. */
export function Glide({ x, y, w, h, delay = 0, style, children }: { x: number; y: number; w: number; h: number; delay?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const left = useSlide(x);
  const top = useSlide(y);
  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transform: [{ translateX: left }, { translateY: top }] }}>
      <Enter delay={delay} style={[{ width: w, height: h }, style]}>{children}</Enter>
    </Animated.View>
  );
}

/**
 * When each new thing pops in: one after another, all within about a second.
 * Things that were already on the board stay as they are.
 */
export function useOrder(keys: string[], step = 110, total = 900): (key: string) => number {
  const id = JSON.stringify(keys);
  const ref = useRef<{ id: string; keys: string[]; order: Map<string, number> }>(undefined);
  if (ref.current?.id !== id) {
    const old = new Set(ref.current?.keys);
    ref.current = { id, keys, order: new Map(keys.filter((k) => !old.has(k)).map((k, i) => [k, i])) };
  }
  const { order } = ref.current;
  const gap = Math.min(step, total / Math.max(1, order.size));
  return (key) => (order.get(key) ?? 0) * gap;
}

/** Eko's ring around one thing on the board. Put it inside the thing. */
export function Ring({ focus, index, out = 4, round = 11, small = 0.88 }: { focus?: number[]; index: number; out?: number; round?: number; small?: number }) {
  const at = focus?.indexOf(index) ?? -1;
  return at < 0 ? null : <RingLine key={JSON.stringify(focus)} at={at} out={out} round={round} small={small} />;
}

function RingLine({ at, out, round, small }: { at: number; out: number; round: number; small: number }) {
  const { still, after } = useContext(MotionContext);
  const v = useRun(after + at * 300, 260, still, bounce);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: -out, right: -out, top: -out, bottom: -out,
        borderWidth: 3, borderColor: color.tealDeep, borderRadius: round,
        opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [small, 1] }) }],
      }}
    />
  );
}

/**
 * Where a line may stop while it is being written. Arabic letters join, and a
 * cut in the middle of a word would pull them apart, so Arabic goes word by word.
 */
const stopsIn = (text: string): number[] =>
  dirOf(text) === 'rtl' ? [...[...text.matchAll(/\s+/g)].map((m) => m.index + m[0].length), text.length] : Array.from({ length: text.length }, (_, i) => i + 1);

/** A line written with the marker, from the first letter to the last. */
export function Written({ text, delay, still }: { text: string; delay: number; still: boolean }) {
  const [shown, setShown] = useState(still ? text.length : 0);
  useEffect(() => {
    if (still) {
      setShown(text.length);
      return;
    }
    const stops = stopsIn(text);
    let n = 0;
    let timer: ReturnType<typeof setInterval>;
    const wait = setTimeout(() => {
      timer = setInterval(() => {
        setShown(stops[n]);
        n += 1;
        if (n >= stops.length) clearInterval(timer);
      }, dirOf(text) === 'rtl' ? 230 : 45);
    }, delay);
    return () => {
      clearTimeout(wait);
      clearInterval(timer);
    };
  }, [text, delay, still]);
  return (
    <Text
      style={{ fontFamily: font.title, fontSize: 21, lineHeight: Math.max(28, tallOf(21, text)), color: color.tealDeep, textAlign: 'center', writingDirection: dirOf(text) }}
      accessibilityLabel={text}
    >
      {text.slice(0, shown)}
      <Text style={{ opacity: 0, color: 'transparent' }}>{text.slice(shown)}</Text>
    </Text>
  );
}
