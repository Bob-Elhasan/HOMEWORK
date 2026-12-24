import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { color } from '../../ui/theme';
import { heightOf, sizeToFit, tallOf, widthOf } from './fit';
import { arc, EDGE, Ink, Stroke, thinInk, type Drawing, type Point } from './ink';
import { Enter, useOrder } from './motion';

const HIGH = 206;
type Side = 'top' | 'bottom' | 'left' | 'right' | 'inside';

interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  align?: 'left' | 'right';
}

/** A flat shape, drawn in one stroke, with its labels on the outside. */
export function ShapeBoard({ board, width }: Drawing<'shape'>) {
  const { shape, grid } = board;
  const labels = board.labels ?? {};
  const sides = (['top', 'bottom', 'left', 'right', 'inside'] as Side[]).filter((s) => labels[s]?.trim());
  const has = (s: Side) => sides.includes(s);
  const text = (s: Side) => labels[s] ?? '';
  const delay = useOrder(sides.map((s) => `${s}/${text(s)}`), 180);
  const wait = (s: Side) => 520 + delay(`${s}/${text(s)}`);

  const aside = (['left', 'right'] as Side[]).filter(has).map(text);
  const room = Math.min(110, width * 0.28);
  const size = Math.min(17, sizeToFit(aside, room - 4, 17, 11, 2), sizeToFit((['top', 'bottom'] as Side[]).filter(has).map(text), width, 17, 12));
  const sideW = (s: Side) => (has(s) ? Math.min(room, Math.max(widthOf(text(s)) * size + 4, 20)) : 0);
  const line = (s: Side) => tallOf(size, text(s)) + 4;
  const degrees = board.degrees ?? 90;
  // In a narrow angle there is no room for writing, so it goes past the ends.
  const beyond = shape === 'angle' && degrees < 40 && has('inside');
  const L = has('left') ? sideW('left') + 8 : 3;
  const R = (has('right') ? sideW('right') + 8 : 3) + (beyond ? Math.min(room, widthOf(text('inside')) * size + 4) + 6 : 0);
  let T = has('top') ? line('top') : 3;
  const B = has('bottom') ? line('bottom') : 3;
  const aw = width - L - R;
  const ah = HIGH - T - B;

  let w: number;
  let h: number;
  let outline: Point[];
  let around: Point[] | undefined;
  const lines: Point[][] = [];
  let inside: Spot | undefined;
  let hub: Point | undefined;
  const fit = (ratio: number, most: number) => {
    w = Math.min(aw, ah * ratio, most);
    h = w / ratio;
  };
  w = 0;
  h = 0;
  if (shape === 'rectangle' || shape === 'square') {
    fit(shape === 'square' ? 1 : grid ? Math.max(0.35, Math.min(5, grid.cols / grid.rows)) : 1.65, shape === 'square' ? 180 : 290);
    outline = [[0, 0], [w, 0], [w, h], [0, h], [0, 0]];
    if (grid) {
      for (let c = 1; c < grid.cols; c += 1) lines.push([[(c * w) / grid.cols, 0], [(c * w) / grid.cols, h]]);
      for (let r = 1; r < grid.rows; r += 1) lines.push([[0, (r * h) / grid.rows], [w, (r * h) / grid.rows]]);
    }
    inside = { x: 6, y: 0, w: w - 12, h };
  } else if (shape === 'triangle') {
    fit(1.3, 230);
    outline = [[0, h], [w / 2, 0], [w, h], [0, h]];
    inside = { x: w * 0.27, y: h * 0.42, w: w * 0.46, h: h * 0.54 };
  } else if (shape === 'right_triangle') {
    fit(1.35, 240);
    outline = [[0, 0], [0, h], [w, h], [0, 0]];
    const s = 14;
    lines.push([[0, h - s], [s, h - s], [s, h]]);
    inside = { x: 8, y: h * 0.5, w: w * 0.42, h: h * 0.5 - 12 };
  } else if (shape === 'circle') {
    fit(1, 190);
    outline = arc(w / 2, h / 2, w / 2, -90, 270);
    inside = { x: w * 0.14, y: h * 0.14, w: w * 0.72, h: h * 0.72 };
  } else {
    // One arm lies flat, the other opens up from it. The turn between them is coloured.
    const curveOf = (r: number) => arc(0, 0, r, 0, -degrees);
    const end = curveOf(1)[curveOf(1).length - 1];
    const all: Point[] = [[0, 0], [1, 0], end, ...curveOf(0.3)];
    const lowX = Math.min(...all.map((p) => p[0]));
    const lowY = Math.min(...all.map((p) => p[1]));
    const spanX = Math.max(...all.map((p) => p[0])) - lowX;
    const spanY = Math.max(...all.map((p) => p[1])) - lowY;
    const arm = Math.min((aw - 10) / spanX, (ah - 10) / spanY, 150);
    w = spanX * arm + 10;
    h = spanY * arm + 10;
    const put = ([x, y]: Point): Point => [(x - lowX) * arm + 5, (y - lowY) * arm + 5];
    hub = put([0, 0]);
    outline = [put([1, 0]), hub, put(end)];
    around = [hub, ...curveOf(0.3).map(put)];
    const iw = Math.min(room, widthOf(text('inside')) * size + 4);
    const ih = heightOf(text('inside') || ' ', iw, size);
    const half = ((degrees / 2) * Math.PI) / 180;
    const far = beyond ? arm + 6 + iw / 2 : Math.min(arm * 0.85, Math.max(0.3 * arm + 8 + (iw * Math.abs(Math.cos(half)) + ih * Math.sin(half)) / 2, degrees < 90 ? (ih / 2 + 6 + iw / 2 * Math.tan(half)) / Math.sin(half) : 0));
    inside = { x: hub[0] + far * Math.cos(half) - iw / 2, y: hub[1] - far * Math.sin(half) - ih / 2, w: iw, h: ih };
  }

  // Writing inside a flat angle reaches above its arms.
  const up = shape === 'angle' && has('inside') ? Math.max(0, -inside!.y) : 0;
  T += up;
  const high = h + T + B;
  const x0 = L + (aw - w) / 2;
  const move = (points: Point[]): Point[] => points.map(([x, y]) => [x + x0, y + T]);
  const spot = (s: Side): Spot => {
    const sw = sideW(s);
    const sh = heightOf(text(s), sw || width, size);
    // On a slanted side, a label sits next to the middle of that side.
    const slant = shape === 'triangle' ? w / 4 : shape === 'right_triangle' ? w / 2 : 0;
    const middle = shape === 'angle' ? T + (hub?.[1] ?? h / 2) - sh / 2 : T + h / 2 + (slant > 0 ? 2 - sh : -sh / 2);
    const y = Math.max(0, Math.min(high - sh, middle));
    const ww = widthOf(text(s)) * size + 8;
    const over = shape === 'right_triangle' && s === 'top' ? x0 : x0 + w / 2;
    const x = Math.max(0, Math.min(width - ww, over - ww / 2));
    switch (s) {
      case 'top': return { x, y: 0, w: ww, h: line(s) };
      case 'bottom': return { x, y: T + h + 4, w: ww, h: line(s) };
      case 'left': return { x: x0 - 8 - sw + (shape === 'triangle' ? slant : 0), y, w: sw, h: sh, align: 'right' };
      case 'right': return { x: Math.min(width - sw, x0 + w + 8 - slant), y, w: sw, h: sh, align: 'left' };
      default: return {
        x: Math.max(0, Math.min(width - inside!.w, inside!.x + x0)), y: Math.max(0, Math.min(high - inside!.h, inside!.y + T)), w: inside!.w, h: inside!.h,
      };
    }
  };
  const inSize = shape === 'angle' ? size : sizeToFit([text('inside')], inside?.w ?? 0, 19, 11, 2);

  return (
    <View style={{ height: high }}>
      <Svg width={width} height={high} style={StyleSheet.absoluteFill}>
        {around && <Stroke points={move(around)} fill={color.sand} tint="transparent" delay={350} ms={350} />}
        {around && <Stroke points={move(around.slice(1))} tint={color.tealDeep} width={3} delay={450} ms={420} />}
        <Stroke points={move(outline)} fill={shape === 'angle' ? undefined : color.sand} width={shape === 'angle' ? 3 : EDGE} ms={800} />
        {lines.map((l, i) => (
          <Stroke key={i} points={move(l)} tint={grid ? thinInk : color.ink} width={grid ? 1.5 : EDGE} delay={600 + i * 50} ms={240} />
        ))}
      </Svg>
      {hub && <Enter style={[styles.hub, { left: x0 + hub[0] - 5, top: T + hub[1] - 5 }]} />}
      {sides.map((s) => {
        const { x, y, w: sw, h: sh, align } = spot(s);
        return (
          <Enter key={`${s}/${text(s)}`} delay={wait(s)} style={{ position: 'absolute', left: x, top: y, width: sw, height: sh, justifyContent: 'center', alignItems: grid && s === 'inside' ? 'center' : undefined }}>
            <View style={grid && s === 'inside' ? styles.plate : undefined}>
              <Ink text={text(s)} size={s === 'inside' ? inSize : size} align={align ?? 'center'} />
            </View>
          </Enter>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  hub: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: color.ink },
  plate: { backgroundColor: color.sand, borderRadius: 6, paddingHorizontal: 6 },
});
