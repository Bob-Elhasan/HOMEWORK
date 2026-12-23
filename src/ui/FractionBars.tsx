import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { FractionBar } from '../lesson/types';
import { color, font, pieceColors } from './theme';

/** The simple whiteboard: one row per amount, cut into equal pieces. */
export function FractionBars({ bars }: { bars: FractionBar[] }) {
  const { t } = useTranslation();
  return (
    <View style={styles.board}>
      {bars.map((bar) => {
        const filled = bar.fills.reduce((a, b) => a + b, 0);
        let seen = 0;
        const pieces = bar.fills.flatMap((n, i) => Array<string>(n).fill(pieceColors[i]));
        return (
          <View
            key={bar.label}
            style={styles.row}
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('lesson.barLabel', { label: bar.label, filled, parts: bar.parts })}
          >
            <Text style={styles.label}>{bar.label}</Text>
            <View style={styles.bar}>
              {Array.from({ length: bar.parts }, () => {
                const i = seen++;
                return <View key={i} style={[styles.piece, i > 0 && styles.cut, { backgroundColor: pieces[i] ?? color.bg }]} />;
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { width: 40, fontFamily: font.bold, fontSize: 15, color: color.ink },
  bar: { flex: 1, height: 24, flexDirection: 'row', borderRadius: 7, overflow: 'hidden', borderWidth: 2, borderColor: color.ink },
  piece: { flex: 1 },
  cut: { borderStartWidth: 2, borderStartColor: color.ink },
});
