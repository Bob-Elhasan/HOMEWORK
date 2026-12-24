import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { color } from '../../ui/theme';
import { fitsIn, heightOf, keysOf, linesOf, widthOf } from './fit';
import { curve, EDGE, Ink, Stroke, TALL, type Drawing, type Point } from './ink';
import { Enter, Ring, useOrder } from './motion';

type Item = Drawing<'steps'>['board']['items'][number];

interface Plan {
  items: Item[];
  keys: string[];
  delay: (key: string) => number;
  width: number;
  rtl: boolean;
  focus?: number[];
}

/** Things in order: one after the other, going round, or along time. */
export function StepsBoard({ board, width, lang, focus }: Drawing<'steps'>) {
  const { items, shape } = board;
  const keys = keysOf(items.map((i) => i.text));
  const delay = useOrder(keys, 220, 1100);
  const plan: Plan = { items, keys, delay, width, rtl: lang === 'ar', focus };
  if (shape === 'cycle') return <Cycle {...plan} />;
  if (shape === 'timeline') return <Timeline {...plan} />;
  return <Line {...plan} />;
}

const ARROW = 24;
const BOX_PAD = 8;
const smaller = (size: number) => Math.max(11, size - 3);
const boxHeight = (item: Item, inner: number, size: number) => heightOf(item.text, inner, size) + (item.label ? heightOf(item.label, inner, smaller(size)) : 0) + BOX_PAD * 2;
const labelsOf = (items: Item[]) => items.flatMap((i) => (i.label ? [i.label] : []));

/** A box with a thing in it, used by the line and the cycle. */
function Box({ item, size, w, h, delay }: { item: Item; size: number; w: number; h: number; delay: number }) {
  return (
    <View style={[styles.box, { width: w, minHeight: h }]}>
      {item.label && <Ink text={item.label} size={smaller(size)} tint={color.tealDeep} />}
      <Ink text={item.text} size={size} delay={delay} />
    </View>
  );
}

/** Boxes side by side with arrows between them if they fit, or else one under the other. */
function Line(plan: Plan) {
  const { items, keys, delay, width, rtl, focus } = plan;
  const n = items.length;
  const w = Math.min(170, Math.floor((width - ARROW * (n - 1)) / n));
  const inner = w - BOX_PAD * 2;
  let size = 19;
  while (size >= 14 && !(fitsIn(items.map((i) => i.text), inner, size, 2) && fitsIn(labelsOf(items), inner, smaller(size), 1))) size -= 1;
  if (size < 14) return <Down {...plan} />;
  const h = Math.max(50, ...items.map((i) => boxHeight(i, inner, size)));
  return (
    <View style={[styles.across, rtl && styles.back]}>
      {items.map((item, i) => (
        <View key={keys[i]} style={[styles.link, rtl && styles.back]}>
          {i > 0 && (
            <Svg width={ARROW} height={16}>
              <Stroke points={rtl ? [[ARROW - 4, 8], [5, 8]] : [[4, 8], [ARROW - 5, 8]]} tint={color.tealDeep} width={3} head ms={220} delay={delay(keys[i])} />
            </Svg>
          )}
          <Enter delay={delay(keys[i]) + (i > 0 ? 120 : 0)}>
            <Box item={item} size={size} w={w} h={h} delay={delay(keys[i])} />
            <Ring focus={focus} index={i} out={5} round={14} />
          </Enter>
        </View>
      ))}
    </View>
  );
}

const RAIL = 26;

/** One under the other along a rail: `label` on one side (a date), the thing on the other. */
function Down({ items, keys, delay, width, rtl, focus, time }: Plan & { time?: boolean }) {
  const labels = labelsOf(items);
  const at = (size: number) => {
    const small = smaller(size);
    const side = labels.length > 0 ? Math.min(width * 0.32, Math.max(...labels.map((l) => widthOf(l) * small)) + 4) : 0;
    const inner = width - side - RAIL - 14;
    const rows = items.map((i) => Math.max(heightOf(i.text, inner, size), i.label ? heightOf(i.label, side, small) : 0) + 8);
    return { size, small, side, inner, rows, tall: rows.reduce((a, r) => a + r, 0) };
  };
  let plan = at(18);
  while (plan.size > 11 && plan.tall > TALL) plan = at(plan.size - 1);
  const { size, small, side, inner } = plan;
  // Spare room goes between the rows, but not so much that they fall apart.
  const rows = plan.rows.map((r) => r + Math.min(12, Math.max(0, TALL - plan.tall) / items.length));
  const wide = Math.max(...items.map((i) => (linesOf(i.text, inner, size) > 1 ? inner : widthOf(i.text) * size)));
  const align = rtl ? 'right' : 'left';
  return (
    <View style={styles.down}>
      {items.map((item, i) => (
        <View key={keys[i]} style={[styles.stop, rtl && styles.back, { height: rows[i], zIndex: focus?.includes(i) ? 1 : 0 }]}>
          {side > 0 && (
            <Enter delay={delay(keys[i])} style={{ width: side }}>
              {item.label && <Ink text={item.label} size={small} tint={color.tealDeep} align={rtl ? 'left' : 'right'} />}
            </Enter>
          )}
          <View style={styles.rail}>
            {i > 0 && (
              <View style={{ position: 'absolute', left: 0, top: -rows[i - 1] / 2 }}>
                <Svg width={RAIL} height={rows[i - 1] / 2 + rows[i] / 2}>
                  <Stroke
                    points={[[RAIL / 2, 8], [RAIL / 2, rows[i - 1] / 2 + rows[i] / 2 - 9]]}
                    tint={color.tealDeep} width={3} head={!time} ms={220} delay={delay(keys[i])}
                  />
                </Svg>
              </View>
            )}
            <Enter delay={delay(keys[i])} style={styles.knot} />
          </View>
          <Enter delay={delay(keys[i]) + 80} small={0.85} style={{ width: Math.ceil(wide) + 6, maxWidth: inner + 6 }}>
            <Ink text={item.text} size={size} align={align} />
          </Enter>
          <Ring focus={focus} index={i} out={-1} small={0.94} />
        </View>
      ))}
    </View>
  );
}

/** Dates over a line and what happened under it, if there is room. Down the board if not. */
function Timeline(plan: Plan) {
  const { items, keys, delay, width, rtl, focus } = plan;
  const w = Math.min(150, Math.floor(width / items.length));
  const inner = w - 8;
  let size = 18;
  const lines = items.length <= 3 ? 3 : 2;
  while (size >= 14 && !(fitsIn(items.map((i) => i.text), inner, size, lines) && fitsIn(labelsOf(items), inner, smaller(size) + 1, 2))) size -= 1;
  if (size < 14) return <Down {...plan} time />;
  const top = Math.max(...labelsOf(items).map((l) => heightOf(l, inner, smaller(size) + 1)));
  return (
    <View style={[styles.across, rtl && styles.back, { alignItems: 'stretch' }]}>
      {items.map((item, i) => (
        <View key={keys[i]} style={[styles.when, { width: w, zIndex: items.length - i }]}>
          <Enter delay={delay(keys[i])} style={{ height: top, justifyContent: 'flex-end', maxWidth: inner }}>
            {item.label && <Ink text={item.label} size={smaller(size) + 1} tint={color.tealDeep} />}
          </Enter>
          <View style={styles.beam}>
            {i > 0 && (
              <View style={[{ position: 'absolute', top: 0 }, rtl ? { left: w / 2 } : { right: w / 2 }]}>
                <Svg width={w} height={20}>
                  <Stroke points={rtl ? [[w - 8, 10], [8, 10]] : [[8, 10], [w - 8, 10]]} tint={color.tealDeep} width={3} ms={260} delay={delay(keys[i])} />
                </Svg>
              </View>
            )}
            <Enter delay={delay(keys[i])} style={styles.knot} />
          </View>
          <Enter delay={delay(keys[i]) + 80} small={0.85} style={{ maxWidth: inner }}>
            <Ink text={item.text} size={size} />
          </Enter>
          <Ring focus={focus} index={i} out={1} />
        </View>
      ))}
    </View>
  );
}

/** Where the things of a cycle sit, from -1 to 1 each way, going round clockwise from the top. */
const AROUND: Record<number, Point[]> = {
  2: [[-1, 0], [1, 0]],
  3: [[0, -1], [1, 1], [-1, 1]],
  4: [[-1, -1], [1, -1], [1, 1], [-1, 1]],
  5: [[0, -1], [1, 0], [0.86, 1], [-0.86, 1], [-1, 0]],
  6: [[-0.86, -1], [0.86, -1], [1, 0], [0.86, 1], [-0.86, 1], [-1, 0]],
};

/** Boxes in a ring, with an arrow from each to the next. */
function Cycle({ items, keys, delay, width, rtl, focus }: Plan) {
  const n = items.length;
  // An Arabic cycle goes round the other way, the way the page reads.
  const spots = AROUND[n].map(([x, y]): Point => [rtl ? -x : x, y]);
  const rows = n === 2 ? 1 : n <= 4 ? 2 : 3;
  const most = n === 2 ? (width - 60) / 2 : n === 5 || n === 6 ? (0.86 * width - 26) / 1.86 : (width - 44) / 2;
  const gap = rows === 3 ? 22 : 34;
  const at = (size: number) => {
    const one = Math.max(...items.flatMap((i) => [widthOf(i.text) * size, i.label ? widthOf(i.label) * smaller(size) : 0]));
    const w = Math.floor(Math.min(most, 170, Math.max(84, one + BOX_PAD * 2 + 4)));
    const h = Math.max(40, ...items.map((i) => boxHeight(i, w - BOX_PAD * 2, size)));
    const texts = items.map((i) => i.text);
    return { size, w, h, tall: rows * h + (rows - 1) * gap, fits: fitsIn(texts, w - BOX_PAD * 2, size, 3) };
  };
  let plan = at(18);
  while (plan.size > 11 && !(plan.fits && plan.tall <= TALL)) plan = at(plan.size - 1);
  const { size, w, h } = plan;
  const high = n === 2 ? Math.max(h, 104) : plan.tall + (rows === 2 ? 12 : 0);
  const across = Math.min(width, n === 2 ? w * 2 + 90 : w * 2 + 120);
  const centers = spots.map(([x, y]): Point => [width / 2 + (x * (across - w)) / 2, high / 2 + (y * (high - h)) / 2]);
  const inside = ([x, y]: Point, [cx, cy]: Point, room: number) => Math.abs(x - cx) < w / 2 + room && Math.abs(y - cy) < h / 2 + room;
  const arrow = (i: number): Point[] => {
    const a = centers[i];
    const b = centers[(i + 1) % n];
    const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Bend away from the middle of the ring, so that the arrows go round.
    const bend = n === 2 ? 60 : Math.min(30, long * 0.2);
    let out: Point = [mid[0] - width / 2, mid[1] - high / 2];
    if (n === 2) out = [0, i === 0 ? -1 : 1];
    const l = Math.hypot(out[0], out[1]) || 1;
    const points = curve(a, [mid[0] + (out[0] / l) * bend, mid[1] + (out[1] / l) * bend], b, 60);
    return points.filter((p) => !inside(p, a, 4) && !inside(p, b, 6));
  };
  return (
    <View style={{ height: high }}>
      <Svg width={width} height={high} style={StyleSheet.absoluteFill}>
        {items.map((_, i) => {
          const points = arrow(i);
          const to = keys[(i + 1) % n];
          // The last arrow closes the ring once everything else is there.
          const wait = i === n - 1 ? Math.max(...keys.map(delay)) + 220 : delay(to);
          return points.length > 1 && <Stroke key={`${keys[i]}>${to}`} points={points} tint={color.tealDeep} width={3} head ms={260} delay={wait} />;
        })}
      </Svg>
      {items.map((item, i) => (
        <Enter key={keys[i]} delay={delay(keys[i]) + 80} style={{ position: 'absolute', left: centers[i][0] - w / 2, top: centers[i][1] - h / 2 }}>
          <Box item={item} size={size} w={w} h={h} delay={delay(keys[i])} />
          <Ring focus={focus} index={i} out={5} round={14} />
        </Enter>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  across: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 4 },
  back: { flexDirection: 'row-reverse' },
  link: { flexDirection: 'row', alignItems: 'center' },
  box: { justifyContent: 'center', padding: BOX_PAD - EDGE, borderWidth: EDGE, borderColor: color.ink, borderRadius: 9, backgroundColor: color.sky },
  down: { alignSelf: 'center' },
  stop: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  rail: { width: RAIL, height: '100%', alignItems: 'center', justifyContent: 'center' },
  knot: { width: 14, height: 14, borderRadius: 7, borderWidth: EDGE, borderColor: color.ink, backgroundColor: color.amber },
  when: { alignItems: 'center', paddingVertical: 4 },
  beam: { alignSelf: 'stretch', height: 20, alignItems: 'center', justifyContent: 'center' },
});
