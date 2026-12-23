import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { color, font } from './theme';

interface Props {
  label: string;
  onPress: () => void;
  /** primary: the one next step. answer: a choice. quiet: helpers. */
  kind?: 'primary' | 'answer' | 'quiet';
  long?: boolean;
  disabled?: boolean;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = 'answer', long, disabled, selected, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[kind],
        long && styles.long,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Text style={[styles.text, kind === 'quiet' && styles.quietText, long && styles.longText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  primary: { minHeight: 54, paddingHorizontal: 20, backgroundColor: color.amber, borderBottomWidth: 5, borderBottomColor: color.amberDeep },
  answer: { minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: color.bg, borderWidth: 2, borderBottomWidth: 5, borderColor: color.line },
  quiet: { minHeight: 44, paddingHorizontal: 10, borderWidth: 2, borderColor: color.line, borderRadius: 12 },
  long: { alignItems: 'flex-start' },
  selected: { borderColor: color.tealDeep },
  disabled: { opacity: 0.4 },
  pressed: { transform: [{ translateY: 2 }] },
  text: { fontFamily: font.bold, fontSize: 17, lineHeight: 22, color: color.ink, textAlign: 'center' },
  quietText: { fontSize: 14, lineHeight: 18, color: color.mute },
  longText: { fontSize: 16, textAlign: 'auto' },
});
