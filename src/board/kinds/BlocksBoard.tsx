import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { color } from '../../ui/theme';
import { blockPlan, type Rect } from './fit';
import { EDGE, thinInk, type Drawing } from './ink';
import { Glide, useOrder } from './motion';

const HIGH = 200;

/** One block: a flat, a rod or a one, cut into units. */
function Block({ box, unit, tint }: { box: Rect; unit: number; tint: string }) {
  const edge = unit < 6 ? 1 : EDGE;
  const cols = Math.round(box.w / unit);
  const rows = Math.round(box.h / unit);
  let cuts = '';
  for (let c = 1; c < cols; c += 1) cuts += `M${c * unit} 0V${box.h}`;
  for (let r = 1; r < rows; r += 1) cuts += `M0 ${r * unit}H${box.w}`;
  return (
    <View style={{ width: box.w, height: box.h, backgroundColor: tint, borderRadius: 2 }}>
      <Svg width={box.w} height={box.h} style={StyleSheet.absoluteFill}>
        {cuts !== '' && <Path d={cuts} stroke={cols > 1 ? thinInk : color.ink} strokeWidth={1} />}
      </Svg>
      <View style={[StyleSheet.absoluteFill, { borderWidth: edge, borderColor: color.ink, borderRadius: 2 }]} />
    </View>
  );
}

/** Base ten blocks: flats, rods and ones, all standing on the same floor. */
export function BlocksBoard({ board, width }: Drawing<'blocks'>) {
  const plan = blockPlan(board.hundreds ?? 0, board.tens ?? 0, board.ones ?? 0, width, HIGH);
  const left = Math.max(0, (width - plan.width) / 2);
  const groups = [
    { name: 'h', boxes: plan.hundreds, tint: color.sky },
    { name: 't', boxes: plan.tens, tint: color.amber },
    { name: 'o', boxes: plan.ones, tint: color.teal },
  ];
  const delay = useOrder(groups.flatMap((g) => g.boxes.map((_, i) => `${g.name}${i}`)));
  return (
    <View style={{ height: plan.height }}>
      {groups.flatMap((g) => g.boxes.map((b, i) => (
        <Glide key={`${g.name}${i}`} x={left + b.x} y={b.y} w={b.w} h={b.h} delay={delay(`${g.name}${i}`)}>
          <Block box={b} unit={plan.unit} tint={g.tint} />
        </Glide>
      )))}
    </View>
  );
}
