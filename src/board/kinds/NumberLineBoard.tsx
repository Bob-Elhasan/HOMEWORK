import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { color } from '../../ui/theme';
import { heightOf, sizeToFit, strideOf, tallOf, ticksOf, tidy, widthOf } from './fit';
import { curve, EDGE, Ink, Stroke, type Drawing } from './ink';
import { Enter, Glide, Ring, useOrder } from './motion';

const DOT = 16;
const TICK = 7;

interface Tag {
  x: number;
  w: number;
  h: number;
  level: number;
}

/** Puts tags on the lowest level where they do not touch another. */
function levels(tags: { at: number; w: number; h: number }[], width: number): Tag[] {
  const placed: Tag[] = [];
  for (const { at, w, h } of tags) {
    const x = Math.max(0, Math.min(width - w, at - w / 2));
    let level = 0;
    while (placed.some((p) => p.level === level && x < p.x + p.w + 3 && p.x < x + w + 3)) level += 1;
    placed.push({ x, w, h, level });
  }
  return placed;
}

/** A number line. Jumps are drawn one hop after another. */
export function NumberLineBoard({ board, width, focus }: Drawing<'numberline'>) {
  const { from, to, step } = board;
  const marks = board.marks ?? [];
  const jumps = board.jumps ?? [];
  const ticks = ticksOf(from, to, step);

  // The numbers: as big as they can be with every tick numbered, or else every second, fifth, tenth.
  const names = ticks.map(tidy);
  const longest = (size: number) => Math.max(...names.map(widthOf)) * size;
  let size = 16;
  const pad = Math.max(12, longest(13) / 2 + 2);
  const gap = (width - pad * 2) / (ticks.length - 1);
  while (size > 12 && gap < longest(size) + 5) size -= 1;
  const stride = strideOf(ticks.length - 1, gap, longest(size));
  const first = Math.round(from / step);
  const whole = Math.abs(from / step - first) < 1e-6;
  const x = (n: number) => pad + ((n - from) / (to - from)) * (width - pad * 2);
  const marked = marks.filter((m) => m.label === undefined || m.label.trim() === '').map((m) => m.at);
  const own = marked.map((n) => ({ n, at: x(n), w: widthOf(tidy(n)) * size }));
  const clear = (n: number) => own.every((o) => o.n === n || Math.abs(o.at - x(n)) >= (o.w + widthOf(tidy(n)) * size) / 2 + 3);
  const shown = ticks.filter((n, i) => (whole ? (first + i) % stride === 0 : i % stride === 0) && clear(n));
  for (const n of [from, to]) if (!shown.includes(n) && clear(n) && shown.every((s) => Math.abs(x(s) - x(n)) >= longest(size) + 4)) shown.push(n);
  // A mark without a label shows its own number, on a tick or not.
  for (const { n } of own) if (!shown.includes(n)) shown.push(n);

  const label = (texts: string[], room: number) => sizeToFit(texts, room, 15, 11);
  const named = marks.flatMap((m, i) => (m.label?.trim() ? [{ i, at: x(m.at), text: m.label }] : []));
  const tagSize = label(named.map((m) => m.text), Math.min(150, width * 0.45));
  const tags = levels(named.map(({ at, text }) => {
    const w = Math.min(widthOf(text) * tagSize + 12, Math.min(162, width * 0.5));
    return { at, w, h: heightOf(text, w - 10, tagSize) + 2 };
  }), width);
  const tagH = Math.max(0, ...tags.map((t) => t.h)) + 4;
  const tagRows = tags.length > 0 ? Math.max(...tags.map((t) => t.level)) + 1 : 0;

  // Longer hops go higher, and a hop whose label would land on another's goes higher still.
  const spans = jumps.map((j) => Math.abs(j.to - j.from));
  const most = Math.max(...spans, step);
  const hopSize = label(jumps.map((j) => j.label ?? ''), Math.max(30, Math.min(...jumps.map((j) => Math.abs(x(j.to) - x(j.from))), 120)));
  const hopText = tallOf(hopSize, jumps.map((j) => j.label).join(''));
  const hops: { mid: number; w: number; high: number }[] = [];
  jumps.forEach((j, i) => {
    const w = j.label ? widthOf(j.label) * hopSize + 4 : 0;
    const mid = Math.max(w / 2, Math.min(width - w / 2, (x(j.from) + x(j.to)) / 2));
    let high = 20 + 26 * (spans[i] / most);
    while (high < 110 && hops.some((h) => Math.abs(h.mid - mid) < (h.w + w) / 2 + 2 && Math.abs(h.high - high) < hopText)) high += 4;
    hops.push({ mid, w, high });
  });

  const above = jumps.length > 0 ? Math.max(...hops.map((h) => h.high)) + DOT / 2 + (jumps.some((j) => j.label) ? hopText : 4) : tagRows * tagH + DOT / 2 + 6;
  const axis = Math.max(above, DOT / 2 + 4);
  const numbers = axis + TICK + 6;
  const under = numbers + tallOf(size, '0') + 4;
  const high = under + (jumps.length > 0 ? tagRows * tagH : 0);

  const keys = [...marks.map((_, i) => `mark${i}`), ...jumps.map((j) => `${j.from}>${j.to}`)];
  const delay = useOrder(keys, 380, 2000);

  return (
    <View style={{ height: high }}>
      <Svg width={width} height={high} style={StyleSheet.absoluteFill}>
        <Stroke points={[[2, axis], [width - 2, axis]]} width={EDGE + 1} ms={420} />
        {ticks.map((n, i) => {
          const tall = shown.includes(n) ? TICK + 1 : TICK - 2;
          return <Stroke key={n} points={[[x(n), axis - tall], [x(n), axis + tall]]} delay={(i / ticks.length) * 400} ms={120} />;
        })}
        {jumps.map((j, i) => {
          const lift = marks.length > 0 ? DOT / 2 + 2 : 5;
          const base = axis - lift;
          const top = hops[i].high + DOT / 2 - lift;
          return (
            <Stroke
              key={`${j.from}>${j.to}`}
              points={curve([x(j.from), base], [(x(j.from) + x(j.to)) / 2, base - top * 2], [x(j.to), base])}
              tint={color.tealDeep} width={3} head ms={420} delay={250 + delay(`${j.from}>${j.to}`)}
            />
          );
        })}
      </Svg>
      {shown.map((n) => {
        const w = Math.max(longest(size), widthOf(tidy(n)) * size) + 8;
        return (
          <View key={n} style={{ position: 'absolute', left: x(n) - w / 2, top: numbers, width: w }}>
            <Ink text={tidy(n)} size={size} tint={marked.includes(n) ? color.tealDeep : color.ink} />
          </View>
        );
      })}
      {jumps.map((j, i) => j.label && (
        <Enter key={`${j.from}>${j.to}/${j.label}`} delay={550 + delay(`${j.from}>${j.to}`)} style={{ position: 'absolute', left: hops[i].mid - hops[i].w / 2 - 6, width: hops[i].w + 12, top: axis - hops[i].high - DOT / 2 - hopText }}>
          <Ink text={j.label} size={hopSize} tint={color.tealDeep} />
        </Enter>
      ))}
      {marks.map((m, i) => (
        <Glide key={i} x={x(m.at) - DOT / 2} y={axis - DOT / 2} w={DOT} h={DOT} delay={delay(`mark${i}`)} style={styles.dot}>
          <Ring focus={focus} index={i} out={8} round={20} small={0.6} />
        </Glide>
      ))}
      {/* Stems go behind every tag, so that none runs through a word. */}
      {jumps.length === 0 && named.map(({ i, at }, k) => {
        const long = 6 + tags[k].level * tagH;
        return <Enter key={`stem${i}`} delay={delay(`mark${i}`)} style={[styles.stem, { left: at - 1, top: axis - DOT / 2 - long, height: long }]} />;
      })}
      {named.map(({ i, text }, k) => {
        const { x: left, w, h, level } = tags[k];
        const below = jumps.length > 0;
        const top = below ? under + level * tagH : axis - DOT / 2 - 6 - (level + 1) * tagH + 4 + (tagH - 4 - h);
        return (
          <Enter key={`${i}/${text}`} delay={delay(`mark${i}`) + 100} style={{ position: 'absolute', left, top, width: w, height: h }}>
            <View style={styles.tag}><Ink text={text} size={tagSize} /></View>
          </Enter>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { borderRadius: DOT / 2, borderWidth: EDGE, borderColor: color.ink, backgroundColor: color.amber },
  stem: { position: 'absolute', width: 2, backgroundColor: color.ink },
  tag: { flex: 1, justifyContent: 'center', paddingHorizontal: 4, borderRadius: 7, backgroundColor: color.sand },
});
