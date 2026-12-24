import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useStill } from '../lib/useStill';
import type { Talk } from '../voice/useTalk';
import { Text } from './Text';
import { color, font } from './theme';

const SIZE = 84;

/** The main way to answer. It turns teal, like Eko's ears, only while the microphone is open. */
export function MicButton({ talk }: { talk: Talk }) {
  const { t } = useTranslation();
  if (!talk.canTalk) return null;
  const { listening } = talk;
  const label = t(listening ? 'talk.listening' : talk.mic === 'opening' ? 'talk.opening' : talk.talking ? 'talk.interrupt' : 'talk.ready');
  const ink = listening ? color.bg : color.ink;
  return (
    <View style={styles.wrap}>
      <View style={styles.spot}>
        {listening && <Ripples />}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={talk.tapMic}
          style={({ pressed }) => [styles.button, listening && styles.on, pressed && styles.pressed]}
        >
          <Svg width={38} height={38} viewBox="0 0 24 24">
            <Rect x={8.5} y={2} width={7} height={12.5} rx={3.5} fill={ink} />
            <Path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22" stroke={ink} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          </Svg>
        </Pressable>
      </View>
      <Text style={styles.label} accessibilityLiveRegion="polite">{label}</Text>
    </View>
  );
}

function Ripples() {
  const still = useStill();
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [v, still]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.ripple, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }] }]}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  spot: { width: SIZE, height: SIZE + 5, alignItems: 'center' },
  button: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color.amber, borderBottomWidth: 6, borderBottomColor: color.amberDeep },
  on: { backgroundColor: color.tealDeep, borderBottomColor: color.ink },
  pressed: { transform: [{ translateY: 2 }] },
  ripple: { position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: color.teal },
  label: { fontFamily: font.bold, fontSize: 15, lineHeight: 20, color: color.ink, textAlign: 'center' },
});
