import { useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { color } from '../../ui/theme';
import { EDGE, Ink, type Drawing } from './ink';
import { Enter, useSlide } from './motion';

const HALF = 720;

/** A clock face. When the time changes, the hands turn to the new time the short way round. */
export function ClockBoard({ board, width }: Drawing<'clock'>) {
  const d = Math.min(200, width);
  const r = d / 2;
  const time = (board.hour % 12) * 60 + board.minute;
  // Counts on past twelve, so that ten to one goes forward to ten past one.
  const total = useRef(time);
  const now = ((total.current % HALF) + HALF) % HALF;
  if (now !== time) {
    let turn = time - now;
    if (turn > HALF / 2) turn -= HALF;
    if (turn < -HALF / 2) turn += HALF;
    total.current += turn;
  }
  const v = useSlide(total.current, 1100);
  const on = (n: number, out: number): [number, number] => [r + out * Math.sin((n * Math.PI) / 30), r - out * Math.cos((n * Math.PI) / 30)];
  const ticks = (list: number[], from: number) => list.map((n) => `M${on(n, from).join(' ')}L${on(n, r - 5).join(' ')}`).join('');
  const minutes = Array.from({ length: 60 }, (_, i) => i);
  const hand = (long: number, wide: number, tint: string, around: string) => (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: v.interpolate({ inputRange: [0, HALF], outputRange: ['0deg', around] }) }] }]}>
      <View style={{ position: 'absolute', left: r - wide / 2, top: r - long, width: wide, height: long + 12, borderRadius: wide / 2, backgroundColor: tint }} />
    </Animated.View>
  );
  return (
    <Enter small={0.8} style={{ width: d, height: d, alignSelf: 'center' }}>
      <Svg width={d} height={d} style={StyleSheet.absoluteFill}>
        <Circle cx={r} cy={r} r={r - 1} fill={color.sand} stroke={color.ink} strokeWidth={EDGE} />
        <Circle cx={r} cy={r} r={r - 30} fill={color.bg} />
        <Path d={ticks(minutes.filter((n) => n % 5 !== 0), r - 8)} stroke={color.mute} strokeWidth={1} />
        <Path d={ticks(minutes.filter((n) => n % 5 === 0), r - 11)} stroke={color.ink} strokeWidth={EDGE} />
      </Svg>
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = on((i + 1) * 5, r - 21);
        return <View key={i} style={{ position: 'absolute', left: x - 14, top: y - 10, width: 28 }}><Ink text={String(i + 1)} size={16} /></View>;
      })}
      {hand(r * 0.46, 8, color.amberDeep, '360deg')}
      {hand(r * 0.68, 5, color.tealDeep, '4320deg')}
      <View style={[styles.pin, { left: r - 7, top: r - 7 }]} />
    </Enter>
  );
}

const styles = StyleSheet.create({
  pin: { position: 'absolute', width: 14, height: 14, borderRadius: 7, borderWidth: EDGE, borderColor: color.ink, backgroundColor: color.amber },
});
