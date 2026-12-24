import { StyleSheet, View } from 'react-native';
import { color } from '../../ui/theme';
import { CARD_GAP, CARD_PAD, cardGrid, keysOf } from './fit';
import { EDGE, Ink, TALL, type Drawing } from './ink';
import { Enter, Ring, useOrder } from './motion';

/** Labelled cards. All one colour, so that colour never sorts them for the child. */
export function CardsBoard({ board, width, lang, focus }: Drawing<'cards'>) {
  const { cards } = board;
  const rtl = lang === 'ar';
  const { cols, card, size, note } = cardGrid(cards, width, TALL);
  const keys = keysOf(cards.map((c) => c.text));
  const delay = useOrder(keys);
  const rows = Array.from({ length: Math.ceil(cards.length / cols) }, (_, r) => cards.slice(r * cols, (r + 1) * cols));
  return (
    <View style={styles.rows}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, rtl && styles.back]}>
          {row.map((c, n) => {
            const i = r * cols + n;
            return (
              <Enter key={keys[i]} delay={delay(keys[i])} style={[styles.card, { width: card, zIndex: focus?.includes(i) ? 1 : 0 }]}>
                <Ink text={c.text} size={size} align={rtl ? 'right' : 'center'} />
                {c.note && (
                  <Enter key={c.note} delay={delay(keys[i])}>
                    <Ink text={c.note} size={note} soft align={rtl ? 'right' : 'center'} />
                  </Enter>
                )}
                <Ring focus={focus} index={i} out={7} round={15} />
              </Enter>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: CARD_GAP },
  row: { flexDirection: 'row', justifyContent: 'center', gap: CARD_GAP },
  back: { flexDirection: 'row-reverse' },
  card: { justifyContent: 'center', minHeight: 46, paddingHorizontal: CARD_PAD - EDGE, paddingVertical: CARD_PAD - EDGE, borderWidth: EDGE, borderColor: color.ink, borderRadius: 9, backgroundColor: color.sand },
});
