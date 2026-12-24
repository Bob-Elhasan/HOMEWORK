import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { color } from '../../ui/theme';
import { keysOf, tallOf, tidy, widthOf, type Rect } from './fit';
import { Ink, Stroke, TALL, type Drawing, type Point } from './ink';
import { Enter, Glide, Ring, useOrder } from './motion';

const DOT = 14;
const LABEL = 15;

const touching = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** A coordinate grid with points and straight lines. */
export function GridBoard({ board, width, focus }: Drawing<'grid'>) {
  const { size, four } = board;
  const points = board.points ?? [];
  const lines = board.lines ?? [];
  const low = four ? -size : 0;
  const cells = size - low;
  // With one quarter the numbers sit outside the grid. With four they sit along the axes.
  const gutter = four ? 16 : 22;
  const foot = four ? 9 : 20;
  const head = four ? 15 : 9;
  const unit = Math.floor(Math.min((width - gutter * 2) / cells, (TALL - foot - head) / cells));
  const side = unit * cells;
  const left = Math.round((width - side) / 2);
  const x = (n: number) => left + (n - low) * unit;
  const y = (n: number) => head + (size - n) * unit;
  const high = head + side + foot;
  const type = unit >= 22 ? 13 : 11;
  const stride = unit >= widthOf(four ? '\u22126' : String(size)) * type + 2 ? 1 : 2;
  const numbers = Array.from({ length: cells + 1 }, (_, i) => low + i).filter((n) => n % stride === 0);
  let mesh = '';
  for (let n = low; n <= size; n += 1) mesh += `M${x(n)} ${y(low)}V${y(size)}M${x(low)} ${y(n)}H${x(size)}`;

  const keys = keysOf(points.map((p, i) => p.label ?? `point ${i}`));
  const lineKeys = keysOf(lines.map((l) => `${l.from}>${l.to}`));
  const delay = useOrder([...keys, ...lineKeys], 220);

  // Each label takes the corner of its point where it covers the least.
  const taken: Rect[] = points.map((p) => ({ x: x(p.x) - DOT / 2, y: y(p.y) - DOT / 2, w: DOT, h: DOT }));
  const along = lines.flatMap((l) => Array.from({ length: 25 }, (_, i): Rect => ({
    x: x(l.from[0] + ((l.to[0] - l.from[0]) * i) / 24) - 2, y: y(l.from[1] + ((l.to[1] - l.from[1]) * i) / 24) - 2, w: 4, h: 4,
  })));
  const figures = numbers.flatMap((n): Rect[] => [
    { x: x(n) - 6, y: y(0) + 3, w: 12, h: 14 },
    { x: x(0) - 18, y: y(n) - 7, w: 14, h: 14 },
  ]);
  const tags = points.map((p) => {
    if (!p.label) return undefined;
    const w = widthOf(p.label) * LABEL + 6;
    const h = tallOf(LABEL, p.label);
    const r = DOT / 2 + 4;
    const [cx, cy] = [x(p.x), y(p.y)];
    const spots = [[cx + r, cy - h], [cx - r - w, cy - h], [cx + r, cy], [cx - r - w, cy], [cx - w / 2, cy - r - h], [cx - w / 2, cy + r], [cx + r + 1, cy - h / 2], [cx - r - w - 1, cy - h / 2]];
    const best = spots
      .map(([sx, sy], i) => {
        const box = { x: sx, y: sy, w, h };
        const off = Math.max(0, -sx) + Math.max(0, sx + w - width) + Math.max(0, -sy) + Math.max(0, sy + h - high);
        const cost = off * 200 + i * 2 + taken.reduce((a, t) => a + touching(box, t) * 4, 0) + along.reduce((a, t) => a + touching(box, t), 0) + figures.reduce((a, t) => a + touching(box, t) * 0.7, 0);
        return { box, cost };
      })
      .reduce((a, b) => (b.cost < a.cost ? b : a)).box;
    taken.push(best);
    return best;
  });

  const axis = (from: Point, to: Point) => <Stroke points={[from, to]} head={four} ms={450} />;
  return (
    <View style={{ height: high }}>
      <Svg width={width} height={high} style={StyleSheet.absoluteFill}>
        <Path d={mesh} stroke={color.line} strokeWidth={1.5} />
        {axis([x(low), y(0)], [x(size) + (four ? 14 : 7), y(0)])}
        {axis([x(0), y(low)], [x(0), y(size) - (four ? 14 : 7)])}
        {lines.map((l, i) => (
          <Stroke key={lineKeys[i]} points={[[x(l.from[0]), y(l.from[1])], [x(l.to[0]), y(l.to[1])]]} tint={color.tealDeep} width={3} delay={300 + delay(lineKeys[i])} ms={500} />
        ))}
      </Svg>
      {numbers.map((n) => (
        <View key={n} style={StyleSheet.absoluteFill}>
          {!(four && n === 0) && (
            <View style={[styles.under, { left: x(n) - 14, top: y(0) + 3 }]}><Ink text={tidy(n)} size={type} tint={color.mute} /></View>
          )}
          {!(four && n === 0) && (
            <View style={[styles.beside, { left: x(0) - 32, top: y(n) - tallOf(type, '0') / 2 }]}><Ink text={tidy(n)} size={type} tint={color.mute} align="right" /></View>
          )}
        </View>
      ))}
      {points.map((p, i) => (
        <Glide key={keys[i]} x={x(p.x) - DOT / 2} y={y(p.y) - DOT / 2} w={DOT} h={DOT} delay={200 + delay(keys[i])} style={styles.dot}>
          <Ring focus={focus} index={i} out={8} round={20} small={0.6} />
        </Glide>
      ))}
      {tags.map((t, i) => t && (
        <Enter key={`${keys[i]}/${t.x}/${t.y}`} delay={300 + delay(keys[i])} style={[styles.tag, { left: t.x, top: t.y, width: t.w, height: t.h }]}>
          <Ink text={points[i].label!} size={LABEL} />
        </Enter>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  under: { position: 'absolute', width: 28 },
  beside: { position: 'absolute', width: 28 },
  dot: { borderRadius: DOT / 2, borderWidth: 2, borderColor: color.ink, backgroundColor: color.amber },
  tag: { position: 'absolute', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.82)' },
});
