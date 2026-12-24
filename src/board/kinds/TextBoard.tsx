import { View } from 'react-native';
import { fitsIn, heightOf, keysOf, sizeToFit } from './fit';
import { Ink, TALL, type Drawing } from './ink';
import { Enter, Ring, useOrder } from './motion';

const GAP = 6;
const PAD = 8;

/** Lines of writing: a sentence, a sum, a word. */
export function TextBoard({ board, width, lang, focus }: Drawing<'text'>) {
  const { lines, mark } = board;
  const rtl = lang === 'ar';
  const keys = keysOf(lines);
  const delay = useOrder(keys, 180);
  const inner = width - PAD * 2;
  const most = [32, 27, 24, 22][lines.length - 1] ?? 22;
  // One line each if that keeps the letters big. If not, bigger letters on two lines.
  let size = sizeToFit(lines, inner, most, 14);
  if (size < Math.min(19, most)) size = most;
  const tall = () => lines.reduce((a, l) => a + heightOf(l, inner, size) + GAP + 4, 0);
  while (size > 14 && !(fitsIn(lines, inner, size, 2) && tall() <= TALL)) size -= 1;
  return (
    <View style={{ gap: GAP, paddingVertical: 4 }}>
      {lines.map((line, i) => (
        <Enter key={keys[i]} delay={delay(keys[i])} small={0.85} style={{ alignSelf: rtl ? 'flex-end' : 'center', paddingHorizontal: PAD, paddingVertical: 2, maxWidth: '100%', zIndex: focus?.includes(i) ? 1 : 0 }}>
          <Ink text={line} size={size} marks={mark} align={rtl ? 'right' : 'center'} delay={delay(keys[i])} />
          <Ring focus={focus} index={i} out={2} />
        </Enter>
      ))}
    </View>
  );
}
