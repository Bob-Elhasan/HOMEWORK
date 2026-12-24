import { StyleSheet, Text, View } from 'react-native';
import { color, font } from '../ui/theme';
import { Board as Bars } from './Board';
import { wordsOn, type Board, type Cue } from './types';

interface Props {
  board: Board;
  /** What Eko is pointing at or adding right now. */
  show?: Cue;
  /** The child may touch it. */
  touch?: boolean;
  /** The lesson's language. Arabic boards read from right to left. */
  lang?: 'en' | 'ar' | 'fr';
}

/** Eko's whiteboard, whatever it is showing. */
export function BoardView({ board, show, touch, lang = 'en' }: Props) {
  const rtl = lang === 'ar';
  if (board.kind === 'bars') return board.bars.length > 0 ? <Bars bars={board.bars} show={show} touch={touch} /> : null;
  // Plain words until each kind has its own drawing.
  return (
    <View style={styles.plain}>
      {wordsOn(board).map((line, i) => (
        <Text key={`${i}/${line}`} style={[styles.line, rtl && styles.rtl]}>{line}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  plain: { gap: 6, paddingVertical: 8 },
  line: { fontFamily: font.bold, fontSize: 18, lineHeight: 26, color: color.ink, textAlign: 'center' },
  rtl: { writingDirection: 'rtl' },
});
