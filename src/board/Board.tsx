import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { FractionBar } from '../lesson/types';
import { useStill } from '../lib/useStill';
import { color, font, pieceColors } from '../ui/theme';
import { scene, unitOf } from './layout';
import type { Cue } from './types';

const GAP = 12;
const EDGE = 2;
const native = Platform.OS !== 'web';

/** Runs from 0 to 1 once, after `delay`. Jumps to the end if movement is off. */
function useRun(delay: number, ms: number, still: boolean, easing = Easing.out(Easing.cubic)) {
  const [v] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) {
      v.setValue(1);
      return;
    }
    const run = Animated.timing(v, { toValue: 1, duration: ms, delay, easing, useNativeDriver: native });
    run.start();
    return () => run.stop();
  }, [v, still]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One coloured piece: already there, sliding over, or growing in. */
function Piece({ to, start, delay, still, tint }: { to: Box; start?: Box | 'grow'; delay: number; still: boolean; tint: string }) {
  const v = useRun(delay, start === 'grow' ? 260 : 620, still || !start, Easing.inOut(Easing.cubic));
  const box = { position: 'absolute', left: to.x, top: to.y, width: to.w, height: to.h, backgroundColor: tint } as const;
  if (!start) return <View style={box} />;
  const transform =
    start === 'grow'
      ? [{ scaleY: v }]
      : [
          { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [start.x - to.x, 0] }) },
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [start.y - to.y, 0] }) },
        ];
  return <Animated.View style={[box, { transform }]} />;
}

function Cut({ x, y, h, delay, fresh, still }: { x: number; y: number; h: number; delay: number; fresh: boolean; still: boolean }) {
  const v = useRun(delay, 240, still || !fresh);
  return <Animated.View style={{ position: 'absolute', left: x - EDGE / 2, top: y, width: EDGE, height: h, backgroundColor: color.ink, transformOrigin: 'top', transform: [{ scaleY: v }] }} />;
}

/** Fades and pops in. Used by everything Eko adds with the marker. */
function Pop({ box, delay = 0, still, children, style }: { box: Partial<Box>; delay?: number; still: boolean; children?: ReactNode; style?: object }) {
  const v = useRun(delay, 260, still, Easing.out(Easing.back(1.6)));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }, style]}>
      {children}
    </Animated.View>
  );
}

function DashedLine({ x, top, bottom, still, label }: { x: number; top: number; bottom: number; still: boolean; label?: string }) {
  const v = useRun(150, 420, still);
  const dashes = Math.ceil((bottom - top) / 9);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: x - 1.5, top, width: 3, height: bottom - top, opacity: v }}>
      {Array.from({ length: dashes }, (_, i) => (
        <View key={i} style={styles.dash} />
      ))}
      {label && <Text style={styles.lineLabel}>{label}</Text>}
    </Animated.View>
  );
}

/** A line written with the marker, from the first letter to the last. */
function Written({ text, delay, still }: { text: string; delay: number; still: boolean }) {
  const [shown, setShown] = useState(still ? text.length : 0);
  useEffect(() => {
    if (still) {
      setShown(text.length);
      return;
    }
    let n = 0;
    let timer: ReturnType<typeof setInterval>;
    const wait = setTimeout(() => {
      timer = setInterval(() => {
        n += 1;
        setShown(n);
        if (n >= text.length) clearInterval(timer);
      }, 45);
    }, delay);
    return () => {
      clearTimeout(wait);
      clearInterval(timer);
    };
  }, [text, delay, still]);
  return (
    <Text style={styles.written} accessibilityLabel={text}>
      {text.slice(0, shown)}
      <Text style={styles.unwritten}>{text.slice(shown)}</Text>
    </Text>
  );
}

interface Props {
  bars: FractionBar[];
  show?: Cue;
  /** Lets the child tap pieces to count them. */
  touch?: boolean;
}

/**
 * Eko's whiteboard. Give it the bars as they should be now and it moves them
 * there from how they were: cuts are drawn, pieces slide together or appear.
 */
export function Board({ bars, show, touch }: Props) {
  const { t } = useTranslation();
  const still = useStill();
  const [width, setWidth] = useState(0);
  // What was on the board before this. Kept in step during render, so the first
  // frame of a change already starts from the old picture.
  const current = useRef({ id: 0, before: bars, now: bars });
  if (JSON.stringify(current.current.now) !== JSON.stringify(bars)) {
    current.current = { id: current.current.id + 1, before: current.current.now, now: bars };
  }
  const { id, before } = current.current;
  // The board keeps its old height until the pieces have landed, so none of
  // them slides in from under Eko.
  const [landed, setLanded] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setLanded(id), 1300);
    return () => clearTimeout(timer);
  }, [id]);
  const { chunks, cuts } = scene(before, bars);

  const labelWidth = bars.some((b) => b.label.length > 4) ? 70 : 42;
  const height = bars.length > 3 ? 26 : 36;
  const pitch = height + GAP;
  const inner = Math.max(0, width - labelWidth - EDGE * 2);
  const box = (row: number, from: number, w: number): Box => ({ x: labelWidth + EDGE + from * inner, y: row * pitch + EDGE, w: w * inner, h: height - EDGE * 2 });
  const rowOf = (label: string) => bars.findIndex((b) => b.label === label);
  const pieceBox = (label: string, piece: number) => box(rowOf(label), piece / bars[rowOf(label)].parts, 1 / bars[rowOf(label)].parts);
  const cueKey = `${id}/${JSON.stringify(show ?? null)}`;

  const edgeBar = show?.edge ? bars[rowOf(show.edge)] : undefined;
  const bottom = bars.length * pitch - GAP;
  const tall = landed === id || still ? bars.length : Math.max(bars.length, before.length);
  // Bars change first, then Eko points.
  const after = id > 0 && before !== bars ? 500 : 200;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ height: tall * pitch - GAP }}>
        {width > 0 && (
          <>
            {bars.map((bar, row) => (
              <View
                key={bar.label}
                accessible
                accessibilityRole="image"
                accessibilityLabel={t('lesson.barLabel', { label: bar.label, filled: bar.fills.reduce((a, b) => a + b, 0), parts: bar.parts })}
                style={[styles.row, { top: row * pitch, height }]}
              >
                <Text style={[styles.label, { width: labelWidth }]} numberOfLines={1}>{bar.label}</Text>
                <View style={styles.track} />
              </View>
            ))}
            <View key={`pieces-${id}`} style={StyleSheet.absoluteFill} pointerEvents="none">
              {chunks.map((c, i) => {
                const { enter } = c;
                const start = enter.type === 'still' ? undefined : enter.type === 'grow' ? 'grow' : box(enter.row, enter.from, enter.width);
                // The first picture of a lesson is simply there.
                return <Piece key={c.key} to={box(c.row, c.from, c.width)} start={id === 0 ? undefined : start} delay={i * 55} still={still} tint={pieceColors[c.fill]} />;
              })}
              {cuts.map((c, i) => (
                <Cut key={`${c.row}/${c.at}`} x={box(c.row, c.at, 0).x} y={c.row * pitch} h={height} delay={120 + i * 30} fresh={c.fresh && id > 0} still={still} />
              ))}
            </View>
            {bars.map((bar, row) => (
              <View key={bar.label} pointerEvents="none" style={[styles.frame, { left: labelWidth, top: row * pitch, height, width: width - labelWidth }]} />
            ))}
            {touch && <TapToCount key={`touch-${id}`} bars={bars} box={box} />}
            {show && (
              <View key={cueKey} style={StyleSheet.absoluteFill} pointerEvents="none">
                {show.groups &&
                  Array.from({ length: Math.ceil(Math.max(bars[rowOf(show.groups.bar)].parts) / show.groups.of) }, (_, i) => {
                    const { bar, of } = show.groups!;
                    const { parts } = bars[rowOf(bar)];
                    const from = i * of;
                    const b = box(rowOf(bar), from / parts, Math.min(of, parts - from) / parts);
                    return <Pop key={i} still={still} delay={after + i * 260} box={{ x: b.x - 1, y: b.y - 5, w: b.w + 2, h: b.h + 10 }} style={styles.group} />;
                  })}
                {show.point?.map(({ bar, piece }, i) => {
                  const b = pieceBox(bar, piece);
                  return <Pop key={`${bar}/${piece}`} still={still} delay={after + i * 350} box={{ x: b.x - 4, y: b.y - 5, w: b.w + 8, h: b.h + 10 }} style={styles.ring} />;
                })}
                {show.half && <DashedLine x={box(0, 0.5, 0).x} top={-6} bottom={bottom + 6} still={still} label={t('lesson.half')} />}
                {edgeBar && (
                  <DashedLine x={box(0, edgeBar.fills.reduce((a, b) => a + b, 0) / edgeBar.parts, 0).x} top={rowOf(edgeBar.label) * pitch - 4} bottom={bottom + 6} still={still} />
                )}
                {show.count &&
                  Array.from({ length: show.count.to }, (_, i) => {
                    const b = pieceBox(show.count!.bar, i);
                    return (
                      <Pop key={i} still={still} delay={after + 150 + i * 280} box={b} style={styles.center}>
                        <Text style={[styles.number, b.w < 22 && styles.numberSmall]}>{i + 1}</Text>
                      </Pop>
                    );
                  })}
              </View>
            )}
          </>
        )}
      </View>
      {show?.write && (
        <View key={`write-${cueKey}`} style={styles.writing}>
          {show.write.map((line, i) => (
            <Written key={line} text={line} still={still} delay={after + 200 + i * 700} />
          ))}
        </View>
      )}
    </View>
  );
}

/** Tap a piece and it gets the next number. Tap it again to rub it out. */
function TapToCount({ bars, box }: { bars: FractionBar[]; box: (row: number, from: number, w: number) => Box }) {
  const [tapped, setTapped] = useState<string[]>([]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" importantForAccessibility="no-hide-descendants" aria-hidden>
      {bars.flatMap((bar, row) =>
        // Hundredths are too thin for a finger.
        unitOf(bar.parts) > 1
          ? []
          : Array.from({ length: bar.parts }, (_, i) => {
              const b = box(row, i / bar.parts, 1 / bar.parts);
              const id = `${row}/${i}`;
              const n = tapped.indexOf(id);
              return (
                <Pressable
                  key={id}
                  focusable={false}
                  hitSlop={{ top: 6, bottom: 6 }}
                  onPress={() => setTapped((list) => (n >= 0 ? list.filter((x) => x !== id) : [...list, id]))}
                  style={[styles.center, { position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h }, n >= 0 && styles.tapped]}
                >
                  {n >= 0 && <Text style={[styles.number, b.w < 22 && styles.numberSmall]}>{n + 1}</Text>}
                </Pressable>
              );
            }),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  label: { fontFamily: font.bold, fontSize: 15, color: color.ink },
  track: { flex: 1, height: '100%', borderRadius: 4, backgroundColor: color.bg },
  frame: { position: 'absolute', borderWidth: EDGE, borderColor: color.ink, borderRadius: 4 },
  center: { alignItems: 'center', justifyContent: 'center' },
  ring: { borderWidth: 4, borderColor: color.tealDeep, borderRadius: 9 },
  group: { borderWidth: 3, borderColor: color.tealDeep, borderRadius: 7 },
  dash: { width: 3, height: 5, marginBottom: 4, borderRadius: 1, backgroundColor: color.tealDeep },
  lineLabel: { position: 'absolute', top: -15, left: -18, width: 40, textAlign: 'center', fontFamily: font.bold, fontSize: 12, color: color.tealDeep },
  number: { fontFamily: font.bold, fontSize: 17, lineHeight: 21, color: color.ink },
  numberSmall: { fontSize: 12, lineHeight: 15 },
  tapped: { backgroundColor: 'rgba(255,255,255,0.45)' },
  writing: { paddingTop: 10 },
  written: { fontFamily: font.title, fontSize: 21, lineHeight: 28, color: color.tealDeep, textAlign: 'center' },
  unwritten: { opacity: 0, color: 'transparent' },
});
