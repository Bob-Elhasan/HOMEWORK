import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Path } from 'react-native-svg';
import type { Board } from '../types';
import { color, fontFor } from '../../ui/theme';
import { chunksOf, dirOf, tallOf, type Piece } from './fit';
import { Enter, useArrival } from './motion';

export type BoardLang = 'en' | 'ar' | 'fr';

/** What every drawing is given. */
export interface Drawing<K extends Board['kind']> {
  board: Extract<Board, { kind: K }>;
  /** How wide the board is on this screen. */
  width: number;
  lang: BoardLang;
  /** The things Eko is pointing at. */
  focus?: number[];
}

/** The height a drawing keeps to, so Eko and the microphone fit under it. */
export const TALL = 222;

/** Bars are outlined in 2, and nothing else is drawn heavier. */
export const EDGE = 2;

interface InkProps {
  text: string;
  size: number;
  align?: 'left' | 'center' | 'right';
  tint?: string;
  soft?: boolean;
  /** Pieces to underline. */
  marks?: string[];
  delay?: number;
}

/** A piece of writing on the board, in the right font and direction. "___" becomes a blank. */
export function Ink({ text, size, align = 'center', tint = color.ink, soft, marks, delay = 0 }: InkProps) {
  const dir = dirOf(text);
  const face = fontFor(dir === 'rtl' ? 'ar' : 'en');
  const type = { fontFamily: soft ? face.body : face.bold, fontSize: size, lineHeight: tallOf(size, text), color: tint, writingDirection: dir } as const;
  const chunks = chunksOf(text, marks);
  // Plain writing is left to the phone, which wraps and orders it best.
  if (!chunks) return <Text allowFontScaling={false} style={[type, { textAlign: align }]}>{text}</Text>;
  const row = dir === 'rtl' ? 'row-reverse' : 'row';
  const start = dir === 'rtl' ? 'right' : 'left';
  const justify = align === 'center' ? 'center' : align === start ? 'flex-start' : 'flex-end';
  let n = 0;
  return (
    <View style={{ flexDirection: row, flexWrap: 'wrap', justifyContent: justify }}>
      {chunks.map((chunk, c) => (
        <View key={c} style={{ flexDirection: chunk.dir === 'rtl' ? 'row-reverse' : 'row' }}>
          {chunk.pieces.map((p, i) => (
            <InkPiece key={`${i}/${p.as}`} piece={p} type={{ ...type, writingDirection: chunk.dir }} size={size} delay={delay + (p.as === 'plain' ? 0 : 200 + 220 * n++)} />
          ))}
        </View>
      ))}
    </View>
  );
}

function InkPiece({ piece, type, size, delay }: { piece: Piece; type: { lineHeight: number; writingDirection: 'rtl' | 'ltr' }; size: number; delay: number }) {
  if (piece.as === 'blank') {
    return (
      <Enter delay={delay} style={{ width: size * 0.62 * Math.min(piece.text.length, 6), height: type.lineHeight, marginHorizontal: 2, justifyContent: 'flex-end' }}>
        <View style={{ height: 3, borderRadius: 2, backgroundColor: color.tealDeep, marginBottom: Math.round(size * 0.22) }} />
      </Enter>
    );
  }
  return (
    <View>
      {/* A space at the end of a Text takes no room, so it is a hard one. */}
      <Text allowFontScaling={false} style={type}>{piece.text.replace(/ /g, '\u00A0')}</Text>
      {piece.as === 'mark' && <Underline rtl={type.writingDirection === 'rtl'} delay={delay} />}
    </View>
  );
}

function Underline({ rtl, delay }: { rtl: boolean; delay: number }) {
  const v = useArrival(delay, 340);
  return <Animated.View style={[styles.underline, { transformOrigin: rtl ? 'right' : 'left', transform: [{ scaleX: v }] }]} />;
}

export type Point = [number, number];

const lengthOf = (points: Point[]) => points.reduce((a, p, i) => (i === 0 ? 0 : a + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])), 0);
const pathOf = (points: Point[]) => points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');

/** Points along a curve that bends towards `via`. */
export function curve(from: Point, via: Point, to: Point, n = 28): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const a = (1 - t) * (1 - t);
    const b = 2 * t * (1 - t);
    return [a * from[0] + b * via[0] + t * t * to[0], a * from[1] + b * via[1] + t * t * to[1]];
  });
}

/** Points along a circle, angles in degrees, 0 to the right and turning clockwise. */
export function arc(cx: number, cy: number, r: number, from: number, to: number): Point[] {
  const n = Math.max(6, Math.ceil(Math.abs(to - from) / 5));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

const DrawnPath = Animated.createAnimatedComponent(Path);

interface StrokeProps {
  points: Point[];
  tint?: string;
  width?: number;
  delay?: number;
  ms?: number;
  /** Colour inside, which comes in once the line is there. */
  fill?: string;
  /** An arrow head at the end. */
  head?: boolean;
}

/** A line drawn from its first point to its last, the way a hand would. Goes inside an Svg. */
export function Stroke({ points, tint = color.ink, width = EDGE, delay = 0, ms = 420, fill, head }: StrokeProps) {
  // The phone's own animator cannot drive an Svg dash.
  const v = useArrival(delay, ms, Easing.inOut(Easing.quad), false);
  const long = lengthOf(points) + 1;
  const end = points[points.length - 1];
  const late = v.interpolate({ inputRange: [0, 0.9, 1], outputRange: [0, 0, 1] });
  let tip: Point[] | undefined;
  if (head) {
    // Aim along the last stretch, not the last point, or a curve's head looks crooked.
    let back = points[0];
    for (let i = points.length - 2; i >= 0; i -= 1) if (Math.hypot(end[0] - points[i][0], end[1] - points[i][1]) >= 7) { back = points[i]; break; }
    const a = Math.atan2(end[1] - back[1], end[0] - back[0]);
    const side = (turn: number): Point => [end[0] - 8 * Math.cos(a + turn), end[1] - 8 * Math.sin(a + turn)];
    tip = [side(0.6), end, side(-0.6)];
  }
  return (
    <>
      {fill && <DrawnPath d={`${pathOf(points)}Z`} fill={fill} opacity={late} />}
      <DrawnPath
        d={pathOf(points)}
        fill="none"
        stroke={tint}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[long, long]}
        strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [long, 0] })}
        opacity={v.interpolate({ inputRange: [0, 0.02, 1], outputRange: [0, 1, 1] })}
      />
      {tip && <DrawnPath d={pathOf(tip)} fill="none" stroke={tint} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" opacity={late} />}
    </>
  );
}

/** Colours of see-through lines are not themed on purpose: they are the ink, thinned. */
export const thinInk = 'rgba(59,28,20,0.35)';

const styles = StyleSheet.create({
  underline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, borderRadius: 1, backgroundColor: color.amber },
});
