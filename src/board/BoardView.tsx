import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { directionProps } from '../lib/rtl';
import { useStill } from '../lib/useStill';
import { Board as Bars } from './Board';
import { BlocksBoard } from './kinds/BlocksBoard';
import { CardsBoard } from './kinds/CardsBoard';
import { ChartBoard } from './kinds/ChartBoard';
import { ClockBoard } from './kinds/ClockBoard';
import { DotsBoard } from './kinds/DotsBoard';
import { GridBoard } from './kinds/GridBoard';
import type { BoardLang } from './kinds/ink';
import { MotionContext, Written } from './kinds/motion';
import { NumberLineBoard } from './kinds/NumberLineBoard';
import { ShapeBoard } from './kinds/ShapeBoard';
import { StepsBoard } from './kinds/StepsBoard';
import { TableBoard } from './kinds/TableBoard';
import { TextBoard } from './kinds/TextBoard';
import { wordsOn, type Board, type Cue } from './types';

interface Props {
  board: Board;
  /** What Eko is pointing at or adding right now. */
  show?: Cue;
  /** The child may touch it. */
  touch?: boolean;
  /** The lesson's language. Arabic boards read from right to left. */
  lang?: BoardLang;
}

function draw(board: Exclude<Board, { kind: 'bars' }>, width: number, lang: BoardLang, focus?: number[]): ReactNode {
  const rest = { width, lang, focus };
  switch (board.kind) {
    case 'text': return <TextBoard board={board} {...rest} />;
    case 'cards': return <CardsBoard board={board} {...rest} />;
    case 'table': return <TableBoard board={board} {...rest} />;
    case 'steps': return <StepsBoard key={board.shape} board={board} {...rest} />;
    case 'numberline': return <NumberLineBoard key={`${board.from}/${board.to}/${board.step}`} board={board} {...rest} />;
    case 'dots': return <DotsBoard board={board} {...rest} />;
    case 'blocks': return <BlocksBoard board={board} {...rest} />;
    case 'shape': return <ShapeBoard key={`${board.shape}/${board.degrees}/${board.grid?.cols}/${board.grid?.rows}`} board={board} {...rest} />;
    case 'grid': return <GridBoard key={`${board.size}/${board.four}`} board={board} {...rest} />;
    case 'chart': return <ChartBoard board={board} {...rest} />;
    case 'clock': return <ClockBoard board={board} {...rest} />;
  }
}

/** Eko's whiteboard, whatever it is showing. */
export function BoardView({ board, show, touch, lang = 'en' }: Props) {
  const still = useStill();
  const [width, setWidth] = useState(0);
  // Whether the board has changed since it came on screen, and which cue came
  // with the change. Kept in step during render, as the bars do.
  const id = JSON.stringify(board);
  const cue = JSON.stringify(show ?? null);
  const seen = useRef({ id, cue, arrive: false });
  if (seen.current.id !== id) seen.current = { id, cue, arrive: true };
  const { arrive } = seen.current;

  if (board.kind === 'bars') return board.bars.length > 0 ? <Bars bars={board.bars} show={show} touch={touch} arrive={arrive} /> : null;

  // The drawing changes first, then Eko points and writes.
  const after = arrive && seen.current.cue === cue ? 900 : 200;
  const words = wordsOn(board).filter((w) => w.trim() !== '').join(', ');
  return (
    <MotionContext.Provider value={{ still, arrive, after }}>
      {/* Each drawing turns itself round for Arabic, so the page around it must not do it again. */}
      <View {...directionProps('en')} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
        <View accessible={words !== ''} accessibilityRole="image" accessibilityLabel={words || undefined}>
          {width > 0 && draw(board, width, lang, show?.focus)}
        </View>
        {show?.write && (
          <View key={`${id}/${cue}`} style={styles.writing}>
            {show.write.map((line, i) => (
              <Written key={`${i}/${line}`} text={line} still={still} delay={after + 200 + i * 700} />
            ))}
          </View>
        )}
      </View>
    </MotionContext.Provider>
  );
}

const styles = StyleSheet.create({
  writing: { paddingTop: 10 },
});
