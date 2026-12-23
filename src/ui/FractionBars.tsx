import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { FractionBar } from '../lesson/types';
import { color, font, pieceColors } from './theme';

const MAX_CUTS = 24;

/** The simple whiteboard: one row per amount, cut into equal pieces. */
export function FractionBars({ bars }: { bars: FractionBar[] }) {
  const { t } = useTranslation();
  // Same width for every label, so the bars line up.
  const labelWidth = bars.some((b) => b.label.length > 4) ? 66 : 40;
  return (
    <View style={styles.board}>
      {bars.map((bar) => {
        const filled = bar.fills.reduce((a, b) => a + b, 0);
        // Hundredths are too thin to outline one by one, so mark every tenth.
        const every = bar.parts > MAX_CUTS ? 10 : 1;
        const pieces = bar.fills.flatMap((n, i) => Array<string>(n).fill(pieceColors[i]));
        return (
          <View
            key={bar.label}
            style={styles.row}
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('lesson.barLabel', { label: bar.label, filled, parts: bar.parts })}
          >
            <Text style={[styles.label, { width: labelWidth }]}>{bar.label}</Text>
            <View style={styles.bar}>
              {Array.from({ length: bar.parts }, (_, i) => (
                <View key={i} style={[styles.piece, i > 0 && i % every === 0 && styles.cut, { backgroundColor: pieces[i] ?? color.bg }]} />
              ))}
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
  label: { fontFamily: font.bold, fontSize: 15, color: color.ink },
  bar: { flex: 1, height: 24, flexDirection: 'row', borderRadius: 7, overflow: 'hidden', borderWidth: 2, borderColor: color.ink },
  piece: { flex: 1 },
  cut: { borderStartWidth: 2, borderStartColor: color.ink },
});
