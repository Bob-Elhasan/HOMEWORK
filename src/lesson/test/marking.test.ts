// How answers are marked: signs, small words, "no" words, parts of an answer.
// Each test plays a real lesson, with the answer changed where one is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkLesson } from '../check-lesson.ts';
import { answerChoice, answerSpoken, answerText, currentStep, goOn, startLesson, type LessonState } from '../engine.ts';
import type { GuidedLesson, GuidedStep } from '../types.ts';

const load = (file: string) => JSON.parse(readFileSync(`content/${file}.json`, 'utf8')) as GuidedLesson;
const mainOf = (l: GuidedLesson): GuidedStep => l.guided.steps.find((s) => s.answer.type !== 'choice')!;

/** The lesson with another answer to its question. */
function withAnswer(file: string, change: { key?: string; sum?: string; accept?: string[]; replies?: Record<string, string> }): GuidedLesson {
  const l = load(file);
  const [q] = l.questions;
  const a = mainOf(l).answer;
  if (change.key !== undefined) q.answer_key = change.key;
  if (change.sum !== undefined) q.key_check = change.sum;
  if (change.accept) q.accept = change.accept;
  if (change.replies && a.type !== 'choice') a.replies = change.replies;
  return l;
}

/** The step that asks for the answer to the question. */
function atAnswer(l: GuidedLesson): LessonState {
  let s = goOn(l, answerChoice(l, startLesson(l), 0));
  for (;;) {
    const { answer } = currentStep(l, s);
    if (answer.type !== 'choice') return s;
    s = goOn(l, answerChoice(l, s, answer.options.findIndex((o) => o.correct)));
  }
}

type Mark = 'right' | 'wrong' | 'unclear' | string;
/** What came of it. A reply written in the lesson comes back as its own words. */
function marked(l: GuidedLesson, s: LessonState, next: LessonState): Mark {
  if (next.phase === 'won') return 'right';
  const { answer } = currentStep(l, s);
  const replies = answer.type === 'choice' ? [] : Object.values(answer.replies ?? {});
  if (next.log[s.index].wrongTries === s.log[s.index].wrongTries) return 'unclear';
  return replies.includes(next.say) ? next.say : 'wrong';
}
const typed = (l: GuidedLesson, text: string) => marked(l, atAnswer(l), answerText(l, atAnswer(l), text));
const said = (l: GuidedLesson, text: string) => marked(l, atAnswer(l), answerSpoken(l, atAnswer(l), text, false));
const both = (l: GuidedLesson, cases: Record<string, Mark>) => {
  for (const [text, want] of Object.entries(cases)) {
    assert.equal(typed(l, text), want, `typed: ${text}`);
    assert.equal(said(l, text), want, `said: ${text}`);
  }
};

const PYTHAGORAS = 'international/math/g8/pythagoras-longest-side';

test('a number answer respects its sign', () => {
  const twelve = withAnswer(PYTHAGORAS, { key: '12', replies: { '-9': 'NEGATIVE NINE', '9': 'NINE' } });
  both(twelve, {
    '12': 'right', '+12': 'right', 'twelve': 'right', 'it is 12': 'right', 'اتناشر': 'right',
    '-12': 'wrong', '\u221212': 'wrong', '- 12': 'wrong', 'negative 12': 'wrong', 'minus 12': 'wrong', 'minus twelve': 'wrong', 'it is -12': 'wrong', 'moins 12': 'wrong', 'moins douze': 'wrong', 'سالب 12': 'wrong', 'ناقص 12': 'wrong', 'سالب ١٢': 'wrong',
    '-9': 'NEGATIVE NINE', 'minus nine': 'NEGATIVE NINE', 'سالب تسعة': 'NEGATIVE NINE', '9': 'NINE',
  });
});

test('a negative answer', () => {
  const l = withAnswer(PYTHAGORAS, { key: '-4', sum: '3-7', replies: { '4': 'FOUR', '-10': 'MINUS TEN' } });
  both(l, {
    '-4': 'right', '\u22124': 'right', '- 4': 'right', 'negative 4': 'right', 'minus four': 'right', 'moins 4': 'right', 'moins quatre': 'right', 'سالب 4': 'right', 'ناقص أربعة': 'right', 'أربعة تحت الصفر': 'right', '4 degrees below zero': 'right', '3 - 7 = -4': 'right', '3 minus 7 is minus 4': 'right',
    '4': 'FOUR', 'four': 'FOUR', 'moins dix': 'MINUS TEN',
  });
  const decimal = withAnswer(PYTHAGORAS, { key: '\u22122.5' });
  both(decimal, { '-2.5': 'right', '-2,5': 'right', 'moins deux virgule cinq': 'right', 'minus two and a half': 'right', '2.5': 'wrong' });
  assert.equal(said(decimal, 'minus two point five'), 'right');
});

test('a dash that may not be a minus is asked about again', () => {
  const l = withAnswer(PYTHAGORAS, { key: '-4', sum: '3-7', replies: { '4': 'FOUR' } });
  both(l, { '4-': 'unclear', 'my answer - 4': 'unclear', 'plus or minus 4': 'unclear' });
  // A sum or a range has no minus sign in it. Typed, its last number counts, as before.
  for (const t of ['8 - 4', '8 minus 4', 'eight minus four', 'pages 2-4', '8\u22124']) {
    assert.equal(typed(l, t), 'FOUR', t);
    assert.equal(said(l, t), 'unclear', t);
  }
});

test('a lesson with a negative answer passes the check, and may not give it away', () => {
  const l = withAnswer(PYTHAGORAS, { key: '-4', sum: '3-7', replies: { '-90': 'Think about which way he walks.' } });
  assert.deepEqual(checkLesson(l), []);
  mainOf(l).hints[0] = 'It is 4 below zero.';
  assert.match(checkLesson(l).join('\n'), /gives away the answer "-4"/);
});

const PREFIX = 'international/english/g2/prefix-un';
const VISITED = 'national/english/g6/since-then';
const PLANTS = 'international/science/g2/what-plants-need';

test('small words are dropped in their own language only', () => {
  const l = load(PREFIX);
  const tied = 'That was before he pulled the laces. Now put our little part in front of it.';
  both(l, { 'untied': 'right', 'un tied': 'right', 'un-tied': 'right', 'the word is untied': 'right', 'tied': tied, 'the tied': tied, 'not tied': 'unclear' });
  // In a French lesson "un" is still an article.
  both(load('french/science/g5/separer-un-melange'), { "l'évaporation": 'right', 'une évaporation': 'right', 'evaporation': 'right' });
});

test('"a or an?" can be asked', () => {
  const l = withAnswer(PREFIX, { key: 'an', accept: ['an orange'], replies: { a: 'JUST A', the: 'JUST THE' } });
  l.questions[0].think_prompt = 'Sara eats ___ orange. Which word is missing, a or an?';
  l.questions[0].key_in_prompt = true;
  both(l, { 'an': 'right', "it's an": 'right', 'an orange': 'right', 'a': 'JUST A', 'A.': 'JUST A', 'the': 'JUST THE', 'a or an': 'unclear', 'not an': 'unclear' });
  assert.deepEqual(checkLesson(l), []);
  for (const hint of ['Say "an".', 'We say an orange.', 'The missing word is an.']) {
    mainOf(l).hints[0] = hint;
    assert.match(checkLesson(l).join('\n'), /gives away the answer "an"/, hint);
  }
  for (const hint of ['Is it a or an?', 'We say an egg and a bag. Listen to the first sound.', 'Say the word after an empty space.']) {
    mainOf(l).hints[0] = hint;
    assert.deepEqual(checkLesson(l), [], hint);
  }
});

test('a reply that is part of the right answer, and a longer one around another', () => {
  const visited = withAnswer(VISITED, { replies: { visited: 'PART', 'have visited': 'HAVE', visits: 'VISITS' } });
  both(visited, { 'has visited': 'right', 'Nour has visited': 'right', "she's visited": 'right', 'visited': 'PART', 'she visited': 'PART', 'have visited': 'HAVE', 'has not visited': 'unclear', "hasn't visited": 'unclear' });
  assert.deepEqual(checkLesson(visited), []);

  const carbon = withAnswer('international/science/g6/where-a-tree-gets-its-wood', { replies: { carbon: 'PART', oxygen: 'OXYGEN' } });
  both(carbon, { 'carbon dioxide': 'right', 'it is carbon dioxide': 'right', 'carbon': 'PART', 'its carbon': 'PART', 'oxygen': 'OXYGEN' });

  const adab = withAnswer('national/religion-islamic/g8/iffat-al-lisan', { replies: { 'الأدب': 'الجزء', 'الصدق': 'صدق' } });
  both(adab, { 'أدب اللسان': 'right', 'بأدب اللسان': 'right', 'عفة اللسان': 'right', 'الأدب': 'الجزء', 'أدب': 'الجزء', 'الصدق': 'صدق' });

  // The other way round: the right answer inside a wrong one.
  const object = withAnswer('national/arabic/g5/al-mafool-bih', { key: 'المفعول', replies: { 'المفعول به': 'أطول' } });
  both(object, { 'المفعول': 'right', 'المفعول به': 'أطول' });
});

test('a "no" word counts against an answer only when it is outside it', () => {
  both(load(PLANTS), { 'light': 'right', 'not light': 'unclear', "it isn't light": 'unclear', 'never light': 'unclear', 'light or water': 'unclear' });
  both(load('french/science/g6/germination-des-lentilles'), { 'la lumière': 'right', 'pas la lumière': 'unclear', "ce n'est pas la lumière": 'unclear' });
  both(load('national/arabic/g4/mubtada-khabar'), { 'واسعة': 'right', 'مش واسعة': 'unclear', 'ليست واسعة': 'unclear' });

  both(withAnswer('national/english/g5/how-often', { key: 'never', replies: { always: 'ALWAYS' } }), { 'never': 'right', 'it is never': 'right', 'not never': 'unclear', 'always': 'ALWAYS' });
  both(withAnswer('national/arabic/g3/adawat-al-istifham', { key: 'لا', accept: ['لا النافية'], replies: { 'لم': 'لم هنا' } }), { 'لا': 'right', 'لا النافية': 'right', 'لم': 'لم هنا' });
  both(withAnswer('french/french/g4/imparfait-avec-nous', { key: 'jamais', accept: ['ne jamais'], replies: { pas: 'PAS' } }), { 'jamais': 'right', 'ne jamais': 'right', 'pas': 'PAS' });
});

test('"I don\'t know" is the answer only where the lesson says so', () => {
  both(withAnswer('national/arabic/g3/adawat-al-istifham', { key: 'لا أعرف', replies: { 'أعرف': 'بلا نفي' } }), { 'لا أعرف': 'right', 'أعرف': 'بلا نفي' });
  const asks = withAnswer(PLANTS, {});
  for (const t of ["I don't know", "I don't know, light?"]) for (const next of [answerText(asks, atAnswer(asks), t), answerSpoken(asks, atAnswer(asks), t, false)]) assert.equal(next.hintLevel, 1, t);
});

test('typed "I don\'t know" picks that option when there is one, as saying it does', () => {
  for (const [file, words] of [[PLANTS, "I don't know"], ['national/arabic/g4/mubtada-khabar', 'لا أعرف'], ['french/science/g5/separer-un-melange', 'Je ne sais pas']] as const) {
    const l = load(file);
    const first = l.guided.steps[0].answer;
    if (first.type !== 'choice') throw new Error('a choice comes first');
    const start = goOn(l, answerChoice(l, startLesson(l), 0));
    // No such option: it is a call for help.
    assert.equal(answerText(l, start, words).hintLevel, 1, words);
    assert.equal(answerText(l, start, words).log[0].wrongTries, 0, words);
    first.options.push({ text: words });
    assert.deepEqual(answerText(l, start, words), answerChoice(l, start, first.options.length - 1), words);
    // It may even be the right one.
    first.options.forEach((o, i) => (o.correct = i === first.options.length - 1));
    assert.equal(answerText(l, start, words).phase, 'won', words);
    assert.equal(answerSpoken(l, start, words).phase, 'won', words);
  }
});

test('French decimals: 3,05 wins, and 3,5 and 0,35 get their replies', () => {
  const l = load('french/math/g4/nombres-decimaux-centiemes');
  const { answer } = mainOf(l);
  const replies = answer.type === 'choice' ? {} : answer.replies!;
  both(l, {
    '3,05': 'right', '3.05': 'right', '3 virgule 05': 'right', 'trois virgule zéro cinq': 'right', "c'est 3,05": 'right', 'je crois que c\'est trois virgule zéro cinq': 'right',
    '3,5': replies['3.5'], 'trois virgule cinq': replies['3.5'], '3 virgule 5': replies['3.5'], '0,35': replies['0.35'], 'zéro virgule trente-cinq': replies['0.35'], 'zéro virgule trois cinq': replies['0.35'], '35': replies['35'], 'trente-cinq': replies['35'],
    '-3,05': 'wrong',
  });
  assert.deepEqual(checkLesson(l), []);
});
