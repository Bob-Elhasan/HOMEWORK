import { Animated, StyleSheet, View } from 'react-native';
import { color } from '../../ui/theme';
import { fitsIn, heightOf, keysOf, scaleOf, tallOf, tidy, widthOf } from './fit';
import { EDGE, Ink, type Drawing } from './ink';
import { Enter, Ring, useOrder, useSlide } from './motion';

const TYPE = 13;
const HIGH = 140;

/** One bar. It grows out of the axis, and moves to a new value if the value changes. */
function Bar({ long, wide, up, delay }: { long: number; wide: number; up: boolean; delay: number }) {
  const v = useSlide(long, 520);
  const shift = up ? { translateY: Animated.subtract(0, v) } : { translateX: v };
  const size = up ? { left: 0, bottom: -HIGH * 2, width: wide, height: HIGH * 2 + EDGE } : { top: 0, left: -900, height: wide, width: 900 };
  return (
    <Enter delay={delay} style={StyleSheet.absoluteFill}>
      <Animated.View style={[styles.bar, { position: 'absolute' }, size, { transform: [shift] }]} />
    </Enter>
  );
}

/**
 * A bar chart. The child reads the bars against the lines, so the values are
 * only written on the bars when one of them stops between two lines.
 */
export function ChartBoard({ board, width, focus }: Drawing<'chart'>) {
  const { bars, unit } = board;
  const keys = keysOf(bars.map((b) => b.label));
  const delay = useOrder(keys, 200);
  const { top, step, lines } = scaleOf(bars.map((b) => b.value));
  const ticks = Array.from({ length: lines + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6);
  const between = bars.some((b) => Math.abs(b.value / step - Math.round(b.value / step)) > 1e-9);
  const names = bars.map((b) => b.label);
  const n = bars.length;
  const tickW = Math.max(...ticks.map((t) => widthOf(tidy(t)))) * TYPE + 6;
  const line = tallOf(TYPE, '0');

  // Standing bars, unless their names are too long to fit under them.
  const wide = Math.min(110, (width - tickW - 4) / n);
  let size = 15;
  while (size > 11 && !fitsIn(names, wide - 6, size, 2)) size -= 1;
  const up = fitsIn(names, wide - 6, size, 2);
  if (up) {
    const plot = wide * n;
    const left = (width - tickW - plot) / 2 + tickW;
    const head = (unit ? tallOf(TYPE, unit) + 4 : 8) + (between ? 12 : 0);
    const bar = Math.min(52, wide * 0.62);
    const at = (v: number) => (v / top) * HIGH;
    const foot = Math.max(...names.map((t) => heightOf(t, wide - 4, size))) + 4;
    return (
      <View style={{ height: head + HIGH + foot }}>
        {unit && <View style={{ position: 'absolute', left: Math.max(0, left - tickW), top: 0 }}><Ink text={unit} size={TYPE} tint={color.mute} align="left" /></View>}
        {ticks.map((t) => (
          <View key={t} style={{ position: 'absolute', left: left - tickW, top: head + HIGH - at(t) - line / 2, width: tickW + plot, height: line, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: tickW - 5 }}><Ink text={tidy(t)} size={TYPE} tint={color.mute} align="right" /></View>
            <View style={[styles.line, { marginLeft: 5 }]} />
          </View>
        ))}
        {bars.map((b, i) => (
          <View key={keys[i]} style={{ position: 'absolute', left: left + i * wide, top: 0, width: wide, height: head + HIGH + foot }}>
            <View style={{ position: 'absolute', left: (wide - bar) / 2, top: 0, width: bar, height: head + HIGH, overflow: 'hidden' }}>
              <Bar long={at(b.value)} wide={bar} up delay={delay(keys[i])} />
            </View>
            {between && (
              <Enter key={b.value} delay={delay(keys[i]) + 300} style={{ position: 'absolute', left: 0, right: 0, top: head + HIGH - at(b.value) - line - 1 }}>
                <Ink text={tidy(b.value)} size={TYPE} />
              </Enter>
            )}
            <View style={{ position: 'absolute', left: 2, right: 2, top: head + HIGH + 4 }}><Ink text={b.label} size={size} /></View>
            <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, (wide - bar) / 2 - 8), right: Math.max(0, (wide - bar) / 2 - 8), top: head + HIGH - at(b.value) - (between ? line : 0), bottom: 0 }}>
              <Ring focus={focus} index={i} out={2} />
            </View>
          </View>
        ))}
        <View style={{ position: 'absolute', left, top: head + HIGH - 1, width: plot, height: EDGE, backgroundColor: color.ink }} />
      </View>
    );
  }

  // Lying bars, with their names in front of them.
  const room = Math.min(width * 0.4, Math.max(...names.map(widthOf)) * 14 + 4);
  size = 14;
  while (size > 11 && !fitsIn(names, room, size, 2)) size -= 1;
  const end = between ? widthOf(tidy(top)) * TYPE + 8 : tickW / 2;
  const plot = width - room - 8 - end;
  const row = Math.min(34, Math.max(...names.map((t) => heightOf(t, room, size)), 24) + 5);
  const head = unit ? tallOf(TYPE, unit) + 2 : 2;
  const every = ticks.length > 2 && plot / lines < tickW ? 2 : 1;
  const at = (v: number) => (v / top) * plot;
  const bar = Math.min(22, row - 6);
  return (
    <View style={{ height: head + row * n + line + 4 }}>
      {unit && <View style={{ position: 'absolute', right: 0, top: 0 }}><Ink text={unit} size={TYPE} tint={color.mute} align="right" /></View>}
      {ticks.map((t, i) => (
        <View key={t} style={{ position: 'absolute', left: room + 8 + at(t) - 20, top: head, width: 40, alignItems: 'center' }}>
          <View style={{ width: 1.5, height: row * n + 3, backgroundColor: color.line }} />
          {i % every === 0 && <Ink text={tidy(t)} size={TYPE} tint={color.mute} />}
        </View>
      ))}
      {bars.map((b, i) => (
        <View key={keys[i]} style={{ position: 'absolute', left: 0, right: 0, top: head + i * row, height: row, justifyContent: 'center', zIndex: focus?.includes(i) ? 1 : 0 }}>
          <View style={{ width: room }}><Ink text={b.label} size={size} align="right" /></View>
          <View style={{ position: 'absolute', left: room + 8, right: 0, top: (row - bar) / 2, height: bar, overflow: 'hidden' }}>
            <Bar long={at(b.value)} wide={bar} up={false} delay={delay(keys[i])} />
          </View>
          {between && (
            <Enter key={b.value} delay={delay(keys[i]) + 300} style={{ position: 'absolute', left: room + 8 + at(b.value) + 5, top: (row - line) / 2 }}>
              <Ink text={tidy(b.value)} size={TYPE} align="left" />
            </Enter>
          )}
          <Ring focus={focus} index={i} out={0} small={0.95} />
        </View>
      ))}
      <View style={{ position: 'absolute', left: room + 7, top: head, width: EDGE, height: row * n, backgroundColor: color.ink }} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: color.amber, borderWidth: EDGE, borderColor: color.ink, borderRadius: 4 },
  line: { flex: 1, height: 1.5, backgroundColor: color.line },
});
