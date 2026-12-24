import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { color, font } from './theme';

interface Chip<T> {
  value: T;
  label: string;
  /** Can be chosen, but there is little behind it. */
  faint?: boolean;
}

interface Props<T> {
  /** What the row is for, for a screen reader. */
  label: string;
  chips: Chip<T>[];
  /** One value for a choice, or a list where several can be on. */
  chosen: T | undefined | readonly T[];
  onPress: (value: T) => void;
}

/** Small buttons that wrap, big enough for a thumb. One choice, or several switches. */
export function Chips<T extends string | number>({ label, chips, chosen, onPress }: Props<T>) {
  const many = Array.isArray(chosen);
  return (
    <View accessibilityRole={many ? undefined : 'radiogroup'} accessibilityLabel={label} style={styles.row}>
      {chips.map(({ value, label: text, faint }) => {
        const on = many ? (chosen as readonly T[]).includes(value) : chosen === value;
        return (
          <Pressable
            key={value}
            accessibilityRole={many ? 'checkbox' : 'radio'}
            aria-checked={on}
            onPress={() => onPress(value)}
            style={({ pressed }) => [styles.chip, on && styles.on, pressed && styles.pressed]}
          >
            {many && <Text style={styles.tick}>{on ? '✓' : '+'}</Text>}
            <Text style={[styles.text, faint && !on && styles.faint]}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, minWidth: 48, borderWidth: 2, borderColor: color.line, borderRadius: 14, paddingHorizontal: 12 },
  on: { borderColor: color.tealDeep, backgroundColor: color.sky },
  pressed: { opacity: 0.6 },
  tick: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: color.ink, minWidth: 14 },
  text: { fontFamily: font.bold, fontSize: 15, lineHeight: 21, color: color.ink },
  faint: { color: color.mute },
});
