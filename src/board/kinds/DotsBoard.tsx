import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { color } from '../../ui/theme';
import { dotPlan } from './fit';
import { EDGE, Ink, Stroke, TALL, type Drawing } from './ink';
import { Glide, Ring, useOrder } from './motion';

/** Counters in groups. The ones taken away are crossed out, last ones first. */
export function DotsBoard({ board, width, focus }: Drawing<'dots'>) {
  const { groups } = board;
  const plan = dotPlan(groups, board.per_row, width, TALL - 8);
  const { d } = plan;
  const name = (g: number, i: number) => `${g}/${i}`;
  const delay = useOrder(groups.flatMap((g, n) => Array.from({ length: g.count }, (_, i) => name(n, i))), 80);
  const open = groups.length === 1 && !groups[0].label && groups[0].count > 0;
  const cross = Math.max(1.5, Math.min(3, d / 7));
  return (
    <View style={{ height: plan.height }}>
      {plan.groups.map(({ frame, label }, g) => (
        <Glide key={`group${g}`} x={frame.x} y={frame.y} w={frame.w} h={frame.h} delay={delay(name(g, 0))} style={!open && styles.group}>
          {label && (
            <View style={{ position: 'absolute', left: label.x - frame.x - (open ? 0 : EDGE), top: label.y - frame.y - EDGE, width: label.w }}>
              <Ink text={groups[g].label!} size={plan.label} />
            </View>
          )}
        </Glide>
      ))}
      {plan.groups.flatMap(({ dots }, g) => dots.map((p, i) => {
        const gone = i >= groups[g].count - (groups[g].crossed ?? 0);
        return (
          <Glide key={name(g, i)} x={p.x} y={p.y} w={d} h={d} delay={delay(name(g, i))}>
            <View style={{ width: d, height: d, borderRadius: d / 2, borderWidth: d < 12 ? 1 : EDGE, borderColor: gone ? color.mute : color.ink, backgroundColor: gone ? color.line : color.amber }} />
            {gone && (
              <Svg width={d} height={d} style={StyleSheet.absoluteFill}>
                <Stroke points={[[2, 2], [d - 2, d - 2]]} tint={color.tealDeep} width={cross} ms={160} delay={delay(name(g, i)) + 350 + (i % 5) * 90} />
                <Stroke points={[[d - 2, 2], [2, d - 2]]} tint={color.tealDeep} width={cross} ms={160} delay={delay(name(g, i)) + 450 + (i % 5) * 90} />
              </Svg>
            )}
          </Glide>
        );
      }))}
      {/* Rings go last, over the counters. */}
      {plan.groups.map(({ frame }, g) => (
        <View key={`ring${g}`} pointerEvents="none" style={{ position: 'absolute', left: frame.x, top: frame.y, width: frame.w, height: frame.h }}>
          <Ring focus={focus} index={g} out={4} round={14} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderWidth: EDGE, borderColor: color.line, borderRadius: 10, backgroundColor: color.bg },
});
