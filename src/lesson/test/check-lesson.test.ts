// What the lesson check says to a writer, and the leaks it looks for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLesson, evaluate } from '../check-lesson.ts';
import type { GuidedLesson } from '../types.ts';

const load = (file: string) => JSON.parse(readFileSync(`content/${file}.json`, 'utf8')) as GuidedLesson;
/** What the check says once the lesson is changed. */
function after(file: string, change: (l: GuidedLesson) => void): string {
  const l = load(file);
  change(l);
  return checkLesson(l).join('\n');
}

test('key_check knows square roots', () => {
  for (const [sum, want] of [['sqrt(9*9+12*12)', 15], ['sqrt( 25 ) - 2', 3], ['2*sqrt(16)', 8], ['-sqrt(4)', -2], ['sqrt(sqrt(16))', 2], ['sqrt (9)', 3], ['3/4*8', 6], ['3-7', -4]] as const) assert.equal(evaluate(sum), want, sum);
  for (const bad of ['sqrt', 'sqrt9', 'sqrt(-4)', 'sqrt(9', 'sqrt()', 'sqr(9)', 'root(9)', 'alert(1)', '']) assert.equal(evaluate(bad), null, bad);
  assert.match(after('international/math/g8/pythagoras-longest-side', (l) => (l.questions[0].key_check = 'sqrt(9*9+13*13)')), /key_check gives 15\.8/);
});

test('the pythagoras lessons work their answers out', () => {
  for (const f of ['international/math/g8/pythagoras-longest-side', 'national/math/g8/pythagoras']) {
    const l = load(f);
    for (const q of [...l.questions, ...l.guided.review_questions]) {
      assert.match(q.key_check!, /^sqrt\(/);
      assert.equal(evaluate(q.key_check!), Number(q.answer_key));
    }
  }
});

test("a step's right option must not be readable in the question on screen", () => {
  const lesson = 'international/math/g8/pythagoras-longest-side';
  const set = (right: string, others: string[], prompt: string, inPrompt = false) => (l: GuidedLesson) => {
    l.questions[0].think_prompt = prompt;
    if (inPrompt) l.questions[0].key_in_prompt = true;
    const { answer } = l.guided.steps[0];
    if (answer.type === 'choice') answer.options = [{ text: right, correct: true }, ...others.map((text) => ({ text }))];
  };
  const LEAK = /can be read in the question/;
  assert.match(after(lesson, set('A right angle', ['A curve'], 'He turns at a right angle. How far is it?')), LEAK);
  assert.match(after(lesson, set('5', ['7'], 'He has five maps. How far is it?')), LEAK);
  // Which of these? Another word that holds it. The same value written another way.
  assert.doesNotMatch(after(lesson, set('Sand', ['Salt'], 'He mixes salt and sand. How far is it?')), LEAK);
  assert.doesNotMatch(after(lesson, set('Sand', ['Salt'], 'He walks in sandals. How far is it?')), LEAK);
  assert.doesNotMatch(after(lesson, set('1/4', ['1/2'], 'He does 25% of it. How far is it?')), LEAK);
  assert.match(after('national/arabic/g3/adawat-al-istifham', (l) => (l.questions[0].think_prompt = 'سقى كريمٌ الزرع. ما الأداة التي نسأل بها عن السبب؟')), LEAK);
  // A word picked from the question's own sentence.
  assert.doesNotMatch(after('national/arabic/g4/mubtada-khabar', () => {}), LEAK);
});

test('messages say what is really wrong', () => {
  const arabic = after('national/arabic/g4/mubtada-khabar', (l) => (l.guided.steps[0].win = 'أحسنت، 3 × 4 = 12.'));
  assert.match(arabic, /the sign "×" is in a line that is read aloud\. Write sums in words/);
  assert.doesNotMatch(arabic, /Latin/);
  assert.match(after('national/arabic/g4/mubtada-khabar', (l) => (l.guided.steps[0].win = 'أحسنت، this is it.')), /Latin letters in an Arabic line/);
  assert.match(after('french/math/g4/nombres-decimaux-centiemes', (l) => (l.guided.steps[0].win = 'Oui, 12 ÷ 4.')), /the sign "÷".*3 fois 4 font 12/);

  const noBoard = after('international/science/g2/what-plants-need', (l) => Object.assign(l.guided.worked_example[0], { board: undefined, show: { focus: [0] } }));
  assert.match(noBoard, /worked example, beat 1: the cue points at the whiteboard, but there is no board here/);
  assert.doesNotMatch(noBoard, /fraction bars/);

  assert.match(after('international/science/g2/what-plants-need', (l) => (l.questions[0].accept = 'abcdefghijk'.split(''))), /"accept" is a list of 1 to 10 other right answers.*This one has 11/);
});

test('the question may hold words that give nothing away', () => {
  const lesson = 'international/math/g8/pythagoras-longest-side';
  const LEAK = /can be read in the question/;
  const step = (prompt: string, line: string, right: string, others: string[]) =>
    after(lesson, (l) => {
      l.questions[0].think_prompt = prompt;
      l.guided.steps[0].say = line;
      l.guided.steps[0].answer = { type: 'choice', options: [{ text: right, correct: true }, ...others.map((text) => ({ text }))] };
    });
  // The step's own line says it already.
  assert.doesNotMatch(step('She walks 0.3 km, then 0.25 km. How far is it?', 'Which is longer, 0.3 or 0.25?', '0.3', ['0.25', 'The same']), LEAK);
  assert.doesNotMatch(step('It rose from minus 9 degrees to 7 degrees. By how many?', 'From zero up to 7, how many degrees?', '7 degrees', ['3 degrees']), LEAK);
  assert.match(step('It rose from minus 9 degrees to 7 degrees. By how many?', 'And after zero, how much further?', '7 degrees', ['3 degrees']), LEAK);
  // Another amount of a thing the step counts itself.
  assert.doesNotMatch(step('He walks 2/5 of a mile a day. How far after 4 days?', 'How many fifths after 2 days?', '4', ['2', '10']), LEAK);
  assert.match(step('He walks 2/5 of a mile a day. How far after 4 days?', 'How many days does he walk?', '4', ['2', '10']), LEAK);
  assert.match(step('He has 3 packs of 100 stickers. How many is that?', 'The square has 10 strips of ten. How many squares are in it?', '100', ['10', '1000']), LEAK);
  // Which of these? Every option is made of words from the question.
  assert.doesNotMatch(step('In the yard Omar sees his shadow, and the sun is low. Where does it fall?', 'What does the torch stand for?', 'The sun', ['His shadow', 'The low yard']), LEAK);
  assert.match(step('In the yard Omar sees his shadow, and the sun is low. Where does it fall?', 'What does the torch stand for?', 'The sun', ['His shadow', 'The moon']), LEAK);
});

test('"no_example" is a yes or no on a step', () => {
  const lesson = 'international/math/g8/pythagoras-longest-side';
  const set = (value: unknown) => after(lesson, (l) => Object.assign(l.guided.steps[0], { no_example: value }));
  assert.equal(set(true), after(lesson, () => {}));
  assert.match(set('yes'), /"no_example" is true or false/);
});
