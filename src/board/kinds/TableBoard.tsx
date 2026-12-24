import { StyleSheet, View } from 'react-native';
import { color } from '../../ui/theme';
import { CELL_PAD, dirOf, tablePlan } from './fit';
import { EDGE, Ink, TALL, type Drawing } from './ink';
import { Enter, Ring, useOrder } from './motion';

const isNumber = (text: string) => !/\p{L}/u.test(text);

/** A small table. The words land cell by cell, and a cell that changes is written again. */
export function TableBoard({ board, width, lang, focus }: Drawing<'table'>) {
  const rtl = lang === 'ar';
  const all = board.head ? [board.head, ...board.rows] : board.rows;
  const { size, cols, rows } = tablePlan(all, width - EDGE * 2, TALL);
  const first = board.head ? 1 : 0;
  const key = (r: number, c: number) => `${r - first}/${c}/${all[r][c]}`;
  const delay = useOrder(all.flatMap((row, r) => row.map((_, c) => key(r, c))), 70);
  // Numbers and other short signs line up in the middle, words start at the edge.
  const middle = cols.map((_, c) => c > 0 && board.rows.every((row) => isNumber(row[c]) || row[c].length <= 4) || board.rows.every((row) => isNumber(row[c])));
  return (
    <Enter small={0.94} style={styles.frame}>
      {all.map((row, r) => (
        <View
          key={r - first}
          style={[
            styles.row,
            rtl && styles.back,
            { height: rows[r], zIndex: focus?.includes(r - first) ? 1 : 0 },
            r > 0 && styles.cut,
            r < first && styles.head,
          ]}
        >
          {row.map((text, c) => (
            <View key={c} style={[styles.cell, { width: cols[c] }, c > 0 && (rtl ? styles.cutRight : styles.cutLeft)]}>
              {text.trim() !== '' && (
                <Enter key={text} delay={delay(key(r, c))}>
                  <Ink text={text} size={size} soft={r >= first && c > 0 && !isNumber(text)} align={middle[c] ? 'center' : dirOf(text) === 'rtl' || rtl ? 'right' : 'left'} />
                </Enter>
              )}
            </View>
          ))}
          <Ring focus={focus} index={r - first} out={3} small={0.95} />
        </View>
      ))}
    </Enter>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', borderWidth: EDGE, borderColor: color.ink, borderRadius: 9, backgroundColor: color.bg },
  row: { flexDirection: 'row' },
  back: { flexDirection: 'row-reverse' },
  head: { backgroundColor: color.sky, borderTopLeftRadius: 7, borderTopRightRadius: 7 },
  cut: { borderTopWidth: 1, borderColor: color.mute },
  cell: { justifyContent: 'center', paddingHorizontal: CELL_PAD },
  cutLeft: { borderLeftWidth: 1, borderColor: color.mute },
  cutRight: { borderRightWidth: 1, borderColor: color.mute },
});
