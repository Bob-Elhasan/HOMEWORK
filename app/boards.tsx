import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoardView } from '../src/board/BoardView';
import { boardFrom, NO_BOARD, type Board, type Cue } from '../src/board/types';
import { findLesson } from '../src/lesson/lessons';
import { languageOf } from '../src/lesson/types';
import { TEST_BUILD } from '../src/lib/build';
import { color, font, MAX_WIDTH } from '../src/ui/theme';

// For the people who make the app: every kind of whiteboard at a glance.
// Nothing links here. /boards?set=limits shows the fullest boards the lesson
// check allows, /boards?set=changes shows one board turning into the next, and
// /boards?lesson=<id> shows every board of a lesson, with each of its cues.

interface Example {
  name: string;
  lang?: 'en' | 'ar' | 'fr';
  /** Tapping "Next" goes through these. */
  frames: { board: Board; show?: Cue }[];
}

const one = (name: string, board: Board, show?: Cue, lang?: Example['lang']): Example => ({ name, lang, frames: [{ board, show }] });
const ar = (name: string, board: Board, show?: Cue) => one(name, board, show, 'ar');

const KINDS: Example[] = [
  one('bars', { kind: 'bars', bars: [{ label: 'Omar', parts: 4, fills: [3] }, { label: 'Lina', parts: 8, fills: [2, 3] }] }, { point: [{ bar: 'Omar', piece: 1 }] }),
  one('text', { kind: 'text', lines: ['The cat sleeps on the mat.', 'The cat ___ on the mat.'], mark: ['sleeps'] }),
  one('text, with a cue', { kind: 'text', lines: ['3 + 4 = ___'] }, { focus: [0], write: ['Start at 3 and hop 4'] }),
  ar('text, Arabic', { kind: 'text', lines: ['الحديقةُ واسعةٌ', 'البيتُ ___'], mark: ['واسعةٌ'] }, { focus: [0], write: ['نبدأ من جهة اليمين'] }),
  ar('text, marks inside words', { kind: 'text', lines: ['الكتاب على المكتب', 'مدرسة ومدرسون'], mark: ['كتاب', 'ون'] }),
  one('cards', { kind: 'cards', cards: [{ text: 'ice', note: 'solid' }, { text: 'water', note: 'liquid' }, { text: 'steam', note: 'gas' }] }, { focus: [1] }),
  one('cards, six', { kind: 'cards', cards: ['happy', 'unhappy', 'lock', 'unlock', 'under', 'uncle'].map((text) => ({ text })) }),
  ar('cards, Arabic', { kind: 'cards', cards: [{ text: 'داود' }, { text: 'يوناثان', note: 'ابن الملك' }, { text: 'سكين من الحجر' }, { text: 'إناء من الفخار' }] }, { focus: [0, 3] }),
  one('table', { kind: 'table', head: ['', 'Tray A', 'Tray B'], rows: [['Slope', 'same', 'same'], ['Water', '1 cup', '1 cup'], ['Cover', 'grass', 'bare']] }, { focus: [2] }),
  one('table, French', { kind: 'table', head: ['centaines', 'dizaines', 'unités'], rows: [['2', '4', '3']] }, { write: ['200 + 40 + 3'] }, 'fr'),
  ar('table, Arabic', { kind: 'table', head: ['المكان', 'المجموعة 1', 'المجموعة 2'], rows: [['المتحف', '5', '9'], ['الحديقة', '8', '4'], ['المكتبة', '2', '2']] }, { focus: [1] }),
  one('steps, line', { kind: 'steps', shape: 'line', items: [{ text: 'roots spread' }, { text: 'soil held' }, { text: 'less erosion' }] }, { focus: [1] }),
  one('steps, a long line', { kind: 'steps', shape: 'line', items: ['Mix the flour and the water', 'Leave it to rest', 'Roll it flat', 'Bake it for ten minutes'].map((text) => ({ text })) }, { focus: [2] }),
  one('steps, cycle', { kind: 'steps', shape: 'cycle', items: ['egg', 'larva', 'pupa', 'butterfly'].map((text) => ({ text })) }, { focus: [1] }),
  one('steps, timeline', { kind: 'steps', shape: 'timeline', items: [{ label: '1859', text: 'digging starts' }, { label: '1869', text: 'the canal opens' }, { label: '1956', text: 'Egypt runs it' }] }),
  ar('steps, line, Arabic', { kind: 'steps', shape: 'line', items: [{ text: 'رأى تعبه' }, { text: 'ساعده' }, { text: 'سأل عنه' }] }, { focus: [0] }),
  ar('steps, cycle, Arabic', { kind: 'steps', shape: 'cycle', items: ['تبخر', 'تكاثف', 'هطول'].map((text) => ({ text })) }),
  ar('steps, timeline, Arabic', { kind: 'steps', shape: 'timeline', items: [{ label: 'أولًا', text: 'ما قبل التاريخ' }, { label: '3200 ق.م تقريبًا', text: 'معرفة الكتابة' }, { label: 'بعدها', text: 'العصور التاريخية' }] }, { focus: [1] }),
  one('numberline', { kind: 'numberline', from: 0, to: 20, step: 2, marks: [{ at: 6 }], jumps: [{ from: 6, to: 14, label: '+8' }] }, { focus: [0] }),
  one('numberline, names', { kind: 'numberline', from: 0, to: 1, step: 0.25, marks: [{ at: 0.5, label: 'half' }, { at: 0.75, label: 'Omar' }] }),
  one('numberline, hops', { kind: 'numberline', from: 0, to: 15, step: 1, jumps: [0, 3, 6, 9].map((from) => ({ from, to: from + 3, label: '+3' })) }),
  ar('numberline, Arabic', { kind: 'numberline', from: -5, to: 5, step: 1, marks: [{ at: -3, label: 'درجة الليل' }, { at: 2, label: 'درجة النهار' }] }, { focus: [1] }),
  one('dots', { kind: 'dots', groups: [{ count: 4, label: 'bag 1' }, { count: 4, label: 'bag 2' }, { count: 4, label: 'bag 3' }] }, { focus: [1] }),
  one('dots, rows', { kind: 'dots', groups: [{ count: 18 }], per_row: 6 }),
  one('dots, taken away', { kind: 'dots', groups: [{ count: 12, crossed: 5 }] }),
  ar('dots, Arabic', { kind: 'dots', groups: [{ count: 6, label: 'سلة ليلى' }, { count: 3, label: 'سلة عمر' }] }, { write: ['نعدّ معًا'] }),
  one('blocks', { kind: 'blocks', hundreds: 2, tens: 3, ones: 5 }, { write: ['200 + 30 + 5'] }),
  one('blocks, tens and ones', { kind: 'blocks', tens: 4, ones: 13 }),
  one('shape, rectangle', { kind: 'shape', shape: 'rectangle', labels: { top: '6 cm', left: '4 cm' }, grid: { cols: 6, rows: 4 } }),
  one('shape, triangle', { kind: 'shape', shape: 'triangle', labels: { left: '5 cm', right: '5 cm', bottom: '6 cm' } }),
  one('shape, right triangle', { kind: 'shape', shape: 'right_triangle', labels: { left: '3 cm', bottom: '4 cm', right: '?' } }),
  one('shape, angle', { kind: 'shape', shape: 'angle', degrees: 60, labels: { inside: '?' } }),
  one('shape, wide angle', { kind: 'shape', shape: 'angle', degrees: 130, labels: { inside: 'A' } }),
  one('shape, circle', { kind: 'shape', shape: 'circle', labels: { inside: '1/2 + 1/2' } }),
  ar('shape, square, Arabic', { kind: 'shape', shape: 'square', labels: { top: '5 سم', left: '5 سم', inside: 'المساحة؟' } }),
  one('grid', { kind: 'grid', size: 6, points: [{ x: 2, y: 3, label: 'A' }, { x: 5, y: 1, label: 'B' }], lines: [{ from: [0, 0], to: [4, 4] }] }, { focus: [0] }),
  one('grid, four quarters', { kind: 'grid', size: 5, four: true, points: [{ x: -3, y: 2, label: 'cat' }, { x: 4, y: -4, label: 'dog' }], lines: [{ from: [-3, 2], to: [4, -4] }] }),
  one('chart', { kind: 'chart', bars: [{ label: 'Mon', value: 4 }, { label: 'Tue', value: 7 }, { label: 'Wed', value: 2 }, { label: 'Thu', value: 5 }], unit: 'books' }, { focus: [1] }),
  ar('chart, Arabic', { kind: 'chart', bars: [{ label: 'المتحف', value: 14 }, { label: 'الحديقة', value: 12 }, { label: 'المكتبة', value: 4 }], unit: 'صوت' }, { focus: [0] }),
  one('clock', { kind: 'clock', hour: 3, minute: 30 }, { write: ['half past ___'] }),
  one('clock, quarter to', { kind: 'clock', hour: 9, minute: 45 }),
];

const cell = 'photosynthesis food';
const LIMITS: Example[] = [
  one('text, four full lines', { kind: 'text', lines: ["A camel's wide feet help it to walk on sand.", 'A camel is well made for hot desert life now', 'Long lashes keep the sand out of its two eye', 'It can go for many days without a cool drink'], mark: ['wide feet', 'drink'] }, { focus: [1] }),
  ar('text, four full lines, Arabic', { kind: 'text', lines: ['ذَهَبَ الأولادُ إلى الحديقةِ الواسعةِ صباحًا', 'رأى عمرُ طائرًا جميلًا فوقَ الشجرةِ العاليةِ', 'قالت ليلى إنَّ السماءَ صافيةٌ في هذا اليومِ', 'عادَ الجميعُ إلى البيتِ قبلَ غروبِ الشمسِ'], mark: ['الواسعةِ', 'صافيةٌ في'] }, { focus: [1] }),
  one('cards, eight full', { kind: 'cards', cards: Array.from({ length: 8 }, (_, i) => ({ text: `the tall giraffe eats lea${i}`, note: `lives in the open savann${i}` })) }, { focus: [2, 7] }),
  one('cards, two full', { kind: 'cards', cards: [{ text: 'the tall giraffe eats leaf', note: 'lives in the open savannah' }, { text: 'electromagnetic radiations' }] }),
  ar('cards, eight, Arabic', { kind: 'cards', cards: ['أداة للحصاد', 'حبوب قمح', 'كلمات منقوشة', 'جدار قديم', 'نقش على جدار', 'أخبار من أيامه', 'اسم ملك', 'الوجه القبلي'].map((text) => ({ text, note: 'من مصر القديمة' })) }, { focus: [0] }),
  one('table, full', { kind: 'table', head: ['', 'needs of the plant', 'needs of an animal', 'needs of a big rock'], rows: Array.from({ length: 6 }, (_, i) => [`${cell}${i}`, cell, 'yes', 'no']) }, { focus: [0, 5] }),
  ar('table, six rows, Arabic', { kind: 'table', head: ['الدليل', 'الزمن', 'هل وجد؟'], rows: ['أدوات من الحجر', 'أوانٍ من الفخار', 'معرفة الكتابة', 'كلمات منقوشة', 'نقش على جدار', 'سكين من الحجر'].map((t) => [t, 'العصور التاريخية', 'نعم']) }, { focus: [3] }),
  one('steps, line of six full', { kind: 'steps', shape: 'line', items: Array.from({ length: 6 }, (_, i) => ({ text: `the water runs down the hill ${i}`, label: `at ${i} o'clock` })) }, { focus: [2] }),
  one('steps, cycle of six full', { kind: 'steps', shape: 'cycle', items: Array.from({ length: 6 }, (_, i) => ({ text: `the water runs down the hill ${i}` })) }, { focus: [2] }),
  one('steps, cycle of five', { kind: 'steps', shape: 'cycle', items: ['seed', 'roots', 'young plant', 'flower', 'fruit'].map((text) => ({ text, label: 'week' })) }),
  one('steps, cycle of two', { kind: 'steps', shape: 'cycle', items: [{ text: 'breathe in' }, { text: 'breathe out' }] }, { focus: [0] }),
  ar('steps, cycle of six, Arabic', { kind: 'steps', shape: 'cycle', items: ['بذرة صغيرة في التربة', 'جذور تمتد في الأرض', 'ساق وأوراق خضراء', 'أزهار ملونة', 'ثمار ناضجة', 'بذور جديدة'].map((text) => ({ text })) }),
  ar('steps, timeline of six, Arabic', { kind: 'steps', shape: 'timeline', items: ['توحيد مصر على يد الملك مينا', 'بناء الهرم الأكبر', 'طرد الهكسوس من البلاد', 'حكم رمسيس الثاني', 'دخول الإسكندر الأكبر مصر', 'بناء مدينة القاهرة'].map((text, i) => ({ text, label: `${3200 - i * 500} ق.م` })) }, { focus: [4] }),
  one('numberline, 21 ticks', { kind: 'numberline', from: 1980, to: 2000, step: 1, marks: [{ at: 1985 }, { at: 1986, label: 'a long name here' }, { at: 1988, label: 'another name' }, { at: 1999, label: 'the last one of all' }] }, { focus: [0, 3] }),
  one('numberline, ten hops', { kind: 'numberline', from: 0, to: 20, step: 1, jumps: [...Array.from({ length: 10 }, (_, i) => ({ from: i * 2, to: i * 2 + 2, label: '+2' })), { from: 20, to: 0, label: 'all the way back' }], marks: [{ at: 0, label: 'start' }, { at: 20, label: 'end' }] }),
  one('dots, six groups of 20', { kind: 'dots', groups: Array.from({ length: 6 }, (_, i) => ({ count: 20, label: `basket number ${i}`, crossed: i })) }, { focus: [0, 5] }),
  one('dots, rows of ten', { kind: 'dots', groups: [{ count: 12 }, { count: 12 }, { count: 12 }, { count: 12 }, { count: 12 }], per_row: 10 }),
  one('dots, an empty group', { kind: 'dots', groups: [{ count: 0, label: 'left' }, { count: 7, label: 'right' }] }),
  one('blocks, the most', { kind: 'blocks', hundreds: 9, tens: 19, ones: 19 }),
  one('blocks, one', { kind: 'blocks', ones: 7 }),
  one('shape, full labels', { kind: 'shape', shape: 'rectangle', labels: { top: 'the longest side', bottom: 'the bottom side', left: 'the shorter side', right: 'another one here', inside: 'area in the midd' }, grid: { cols: 12, rows: 12 } }),
  one('shape, thin grid', { kind: 'shape', shape: 'rectangle', labels: { top: '12 cm', right: '1 cm' }, grid: { cols: 12, rows: 1 } }),
  one('shape, full triangle', { kind: 'shape', shape: 'triangle', labels: { top: 'the very top', bottom: 'the bottom side', left: 'the shorter side', right: 'another one here', inside: 'area?' } }),
  one('shape, right triangle, full', { kind: 'shape', shape: 'right_triangle', labels: { top: 'top', bottom: 'the bottom side', left: 'the shorter side', right: 'the longest side', inside: 'area?' } }),
  one('shape, 15 degrees', { kind: 'shape', shape: 'angle', degrees: 15, labels: { inside: 'sharp' } }),
  one('shape, 90 degrees', { kind: 'shape', shape: 'angle', degrees: 90, labels: { inside: '?', left: 'wall', bottom: 'floor' } }),
  one('shape, 180 degrees', { kind: 'shape', shape: 'angle', degrees: 180, labels: { inside: 'straight' } }),
  one('shape, 300 degrees', { kind: 'shape', shape: 'angle', degrees: 300, labels: { inside: 'B' } }),
  one('grid, 12', { kind: 'grid', size: 12, points: [{ x: 12, y: 12, label: 'the cave' }, { x: 11, y: 12, label: 'the tree' }, { x: 0, y: 0, label: 'home' }, { x: 3, y: 7 }], lines: [{ from: [0, 0], to: [12, 12] }] }, { focus: [3] }),
  one('grid, four of 6', { kind: 'grid', size: 6, four: true, points: [{ x: -6, y: -6, label: 'the cave' }, { x: 0, y: 3, label: 'A' }, { x: 1.5, y: 0, label: 'B' }] }),
  one('chart, six long names', { kind: 'chart', bars: ['Saturday club', 'Wednesday', 'Mathematics', 'basketball', 'reading a book', 'art'].map((label, i) => ({ label, value: 3 + i * 7 })), unit: 'children' }, { focus: [2] }),
  one('chart, odd values', { kind: 'chart', bars: [{ label: 'Cairo', value: 21.4 }, { label: 'Aswan', value: 38.65 }, { label: 'Giza', value: 0 }], unit: 'degrees' }),
  one('chart, big values', { kind: 'chart', bars: [{ label: 'Nile', value: 6650 }, { label: 'Amazon', value: 6400 }], unit: 'km' }),
];

const CHANGES: Example[] = [
  { name: 'dots taken away', frames: [{ board: { kind: 'dots', groups: [{ count: 5 }] } }, { board: { kind: 'dots', groups: [{ count: 9 }] } }, { board: { kind: 'dots', groups: [{ count: 9, crossed: 4 }] }, show: { write: ['9 - 4'] } }] },
  { name: 'hops along a line', frames: [{ board: { kind: 'numberline', from: 0, to: 20, step: 2, marks: [{ at: 6 }] } }, { board: { kind: 'numberline', from: 0, to: 20, step: 2, marks: [{ at: 14 }], jumps: [{ from: 6, to: 14, label: '+8' }] } }] },
  { name: 'trading ten ones for a rod', frames: [{ board: { kind: 'blocks', tens: 2, ones: 13 } }, { board: { kind: 'blocks', tens: 3, ones: 3 } }] },
  { name: 'a table filling up', frames: [{ board: { kind: 'table', head: ['', 'A', 'B'], rows: [['Water', 'yes', '']] } }, { board: { kind: 'table', head: ['', 'A', 'B'], rows: [['Water', 'yes', 'no'], ['Light', 'yes', 'yes']] }, show: { focus: [0] } }] },
  { name: 'time passing', frames: [{ board: { kind: 'clock', hour: 11, minute: 50 } }, { board: { kind: 'clock', hour: 12, minute: 20 } }] },
  { name: 'a chart growing', frames: [{ board: { kind: 'chart', bars: [{ label: 'A', value: 2 }, { label: 'B', value: 6 }] } }, { board: { kind: 'chart', bars: [{ label: 'A', value: 5 }, { label: 'B', value: 6 }, { label: 'C', value: 1 }] } }] },
  { name: 'one kind after another', frames: [{ board: { kind: 'text', lines: ['Half of a cake'] } }, { board: { kind: 'bars', bars: [{ label: 'cake', parts: 2, fills: [1] }] } }, { board: { kind: 'bars', bars: [{ label: 'cake', parts: 4, fills: [2] }] } }] },
];

/** Every board of a lesson, once for each cue that points at it. */
function inLesson(id: string): Example[] {
  const lesson = findLesson(id);
  if (!lesson) return [];
  const { opening, steps, worked_example: worked } = lesson.guided;
  const lang = languageOf(lesson);
  const list: Example[] = [one('opening', boardFrom(opening), undefined, lang)];
  for (const s of steps) {
    const board = boardFrom(s);
    list.push(one(s.id, board, undefined, lang));
    s.hint_shows?.forEach((cue, i) => cue && list.push(one(`${s.id}, hint ${i + 1}`, board, cue, lang)));
    s.worked_example?.forEach((b, i) => list.push(one(`${s.id}, example ${i + 1}`, boardFrom(b), b.show, lang)));
    if (s.win_board || s.win_bars) list.push(one(`${s.id}, solved`, boardFrom({ board: s.win_board, bars: s.win_bars }), undefined, lang));
  }
  worked.forEach((b, i) => list.push(one(`worked example ${i + 1}`, boardFrom(b), b.show, lang)));
  return list;
}

function Frame({ example }: { example: Example }) {
  // It starts empty, so that the drawing arrives the way it does in a lesson.
  const [at, setAt] = useState(-1);
  useEffect(() => {
    if (at >= 0) return;
    const timer = setTimeout(() => setAt(0), 150);
    return () => clearTimeout(timer);
  }, [at]);
  const { frames } = example;
  const last = at >= frames.length - 1;
  return (
    <View style={styles.example}>
      <View style={styles.top}>
        <Text style={styles.name}>{example.name}</Text>
        <Pressable accessibilityRole="button" onPress={() => setAt(last ? -1 : at + 1)} hitSlop={10}>
          <Text style={styles.again}>{last ? 'Again' : 'Next'}</Text>
        </Pressable>
      </View>
      <View style={styles.card} testID="board">
        <BoardView board={frames[at]?.board ?? NO_BOARD} show={frames[at]?.show} lang={example.lang} />
      </View>
    </View>
  );
}

/** Boards show answers, so this page is in the test build only. */
export default function BoardsRoute() {
  return TEST_BUILD ? <BoardsScreen /> : <Redirect href="/" />;
}

function BoardsScreen() {
  const insets = useSafeAreaInsets();
  const { set, lesson } = useLocalSearchParams<{ set?: string; lesson?: string }>();
  const examples = lesson ? inLesson(lesson) : set === 'limits' ? LIMITS : set === 'changes' ? CHANGES : KINDS;
  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
      {examples.map((e) => <Frame key={e.name} example={e} />)}
    </ScrollView>
  );
}

// The same margins as the lesson screen, so boards get the same width here.
const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 14, gap: 16 },
  example: { gap: 4 },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontFamily: font.body, fontSize: 13, color: color.mute },
  again: { fontFamily: font.bold, fontSize: 13, color: color.tealDeep },
  card: { borderWidth: 2, borderColor: color.line, borderRadius: 18, padding: 12 },
});
