// How answers are marked: signs, small words, "no" words, parts of an answer.
// Each test plays a real lesson, with the answer changed where one is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractNumbers } from '../../../supabase/functions/_shared/tutor/numbers.ts';
import { checkLesson } from '../check-lesson.ts';
import { answerChoice, answerSpoken, answerText, askHint, currentStep, goOn, startLesson, type LessonState } from '../engine.ts';
import { LINES } from '../lines.ts';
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
  // A sum or a range has no minus sign in it, and a sum with no result is no answer yet.
  both(l, { '8 - 4': 'unclear', '8 minus 4': 'unclear', 'eight minus four': 'unclear', 'pages 2-4': 'unclear', '8\u22124': 'unclear', '8 - 4 = 4': 'FOUR' });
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

const AREA = 'international/math/g3/area-of-a-rectangle';
const TREE = 'french/science/g2/est-ce-vivant';

test('the little 2 or 3 of a unit is not a second number', () => {
  const l = withAnswer(AREA, { key: '24', sum: '6*4', replies: { '2': 'TWO', '3': 'THREE' } });
  both(l, { '24 m²': 'right', '24 m2': 'right', '24m2': 'right', '24 m^2': 'right', '24 cm2': 'right', '24 cm³': 'right', '24 سم²': 'right', '٢٤ سم٢': 'right', '24 جم/سم3': 'right', '24 g/cm3': 'right', '25 cm2': 'wrong', '2': 'TWO', '3 cm²': 'THREE' });
});

test('an answer with its reason or its sum', () => {
  const l = withAnswer(AREA, { key: '28', sum: '7*4', replies: { '4': 'FOUR', '11': 'ADDED' } });
  both(l, {
    '28 because 7x4': 'right', '28 car 7 fois 4': 'right', '28 لأن 7 في 4': 'right', '28 لِأَنَّ 7 في 4': 'right', '28 عشان 7 في 4': 'right', "28 parce que 7 x 4 = 28": 'right', '28 because 2 + 3 = 5': 'right', 'because 7 x 4 = 28': 'right',
    '7 x 4 = 28': 'right', '28 = 7 x 4': 'right', '7 times 4 is 28': 'right', '7 fois 4 font 28': 'right', '7 في 4 يساوي 28': 'right', '7+7=14, 14+14=28': 'right', '20 and 8 so 28': 'right', '7 groups of 4 is 28': 'right', '14 + 14 = 28 not': 'unclear',
    '11 because 7 + 4': 'ADDED', '7 + 4 = 11': 'ADDED', '27 because 7x4': 'wrong',
    // No result yet, or an answer and another sum.
    '7x4': 'unclear', '7 plus 4': 'unclear', '28, 2+3=5': 'unclear',
  });
});

test('two answers at once are no answer yet: numbers and fractions', () => {
  const l = withAnswer(AREA, { key: '6', sum: '2*3', replies: { '5': 'FIVE' } });
  both(l, {
    '5 or 6': 'unclear', '6 or 5': 'unclear', '5 6': 'unclear', '5, 6': 'unclear', "it's 5 or 6": 'unclear', '1,2,3,4,5,6': 'unclear', '5 ou 6': 'unclear', '5 أو 6': 'unclear', '6 no wait 7': 'unclear', 'maybe 5 maybe 6': 'unclear', 'between 5 and 6': 'unclear',
    'more than 6': 'unclear', '6 or more': 'unclear', 'plus de 6': 'unclear', 'أكثر من 6': 'unclear', 'half of 6': 'unclear',
    '6 6': 'right', '6': 'right', '5': 'FIVE', '7': 'wrong',
    // Six of the eight pieces, written as a fraction.
    '6/8': 'unclear',
  });
  const half = load('alsson-us-ccss-ngss/math/g5/fractions/add-unlike-denominators');
  both(half, { '11/12': 'right', '10/12 or 11/12': 'unclear', '8/12 and 3/12 so 11/12': 'right', '8/12 + 3/12 = 11/12': 'right', '11/12 because 8+3=11': 'right', 'not 11/12': 'unclear', '10/12 11/12': 'unclear', '5/12': 'wrong' });
});

test('"not 12" is no answer, at every kind of step', () => {
  both(withAnswer(PYTHAGORAS, { key: '12' }), { 'not 12': 'unclear', "it isn't 12": 'unclear', "it can't be 12": 'unclear', 'pas 12': 'unclear', "ce n'est pas 12": 'unclear', 'je pense que ce n\'est pas 12': 'unclear', 'مش 12': 'unclear', 'ليس 12': 'unclear', 'msh 12': 'unclear', '11 not 12': 'unclear', 'مفيش غير 12': 'right', 'no, 12': 'right' });
});

test('digits inside a word are letters: franco-Arabic', () => {
  const l = withAnswer(AREA, { key: '2', sum: '1+1', replies: { '3': 'THREE', '7': 'SEVEN' } });
  both(l, { '2ol el egaba': 'unclear', '3ayez': 'unclear', '7aga': 'unclear', 'a7a': 'unclear', '2cm': 'right', '2kg': 'right', '2 x 1 = 2': 'right', '2x1=2': 'right', '3cm': 'THREE', '2': 'right' });
  // A right answer with a word stuck to it is asked again, whatever else is there.
  both(withAnswer(AREA, { key: '12' }), { '12cookies in 3 bags': 'unclear', '12squares': 'right' });
  assert.equal(typed(withAnswer(PYTHAGORAS, { key: '0.5' }), '1/2cup'), 'right');
  assert.equal(typed(withAnswer(PYTHAGORAS, { key: '3.5' }), '3.5hours'), 'right');
});

test('two answers at once: words', () => {
  both(load('national/english/g3/whose-is-it'), { 'her': 'right', 'his or her': 'unclear', 'his her': 'unclear', 'her, not his': 'unclear' });
  both(load(PLANTS), { 'light because plants need water': 'right', 'air and light': 'unclear', 'light and air': 'unclear', "light and that's it": 'right', 'light or something': 'unclear', 'I looked and it is light': 'right' });
  both(withAnswer('national/religion-islamic/g3/adl', { replies: { 'الظلم': 'ظلم' } }), { 'العدل': 'right', 'بالعدل': 'right', 'الكرم والعدل': 'unclear', 'العدل والكرم': 'unclear', 'العدل أم الظلم': 'unclear', 'الظلم': 'ظلم' });
  // Two wrong ones are no miss either.
  both(withAnswer(PLANTS, { replies: { water: 'WATER', soil: 'SOIL' } }), { 'water, soil': 'unclear', 'water': 'WATER' });
});

test('the whole sentence is not the word that was asked for', () => {
  const l = withAnswer('national/arabic/g4/mubtada-khabar', { key: 'واسعة', replies: {} });
  l.questions[0].think_prompt = 'في الجملة: «الحديقةُ واسعةٌ». ما الخبر؟';
  l.questions[0].key_in_prompt = true;
  both(l, { 'الحديقة واسعة': 'unclear', 'واسعة': 'right', 'الخبر واسعة': 'right', 'الخبر هو واسعة': 'right', 'في الجملة الحديقة واسعة ما الخبر': 'unclear' });
  const verb = withAnswer('french/french/g2/trouver-le-verbe', { key: 'ferme', accept: ['fermer'], replies: {} });
  verb.questions[0].think_prompt = 'Voici une phrase : « Adam ferme la porte. » Quel mot est le verbe ?';
  both(verb, { 'Adam ferme la porte': 'unclear', 'ferme la porte': 'unclear', 'le verbe est ferme': 'right', "c'est ferme": 'right' });
  // A blank filled in is an answer.
  both(withAnswer('national/english/g5/how-often', { replies: { never: 'NEVER' } }), { 'always': 'right', 'Omar always reads before bed': 'right' });
});

test('"without", "except" and "the opposite of" turn an answer around', () => {
  both(load('international/science/g4/grass-holds-soil'), { 'roots': 'right', 'no roots': 'unclear', 'without roots': 'unclear', 'the opposite of roots': 'unclear', 'everything except the roots': 'unclear' });
  both(load(TREE), { 'le palmier': 'right', 'sans le palmier': 'unclear', 'tout sauf le palmier': 'unclear', 'le contraire du palmier': 'unclear' });
  both(load('national/religion-islamic/g3/adl'), { 'بدون العدل': 'unclear', 'عكس العدل': 'unclear', 'كله ما عدا العدل': 'unclear' });
  // A whole sentence that ends on the answer is fine.
  both(withAnswer('french/french/g3/contraire-avec-un-prefixe', { replies: {} }), { 'le contraire de poli est impoli': 'right' });
});

test('a one-letter answer is an answer', () => {
  const l = withAnswer('national/arabic/g6/hamza-mutawassita', { key: 'ئ', accept: ['الياء'], replies: { 'الواو': 'واو' } });
  assert.equal(typed(l, 'ئ'), 'right');
  assert.equal(typed(l, 'ؤ'), 'wrong');
  assert.equal(typed(l, '؟'), 'unclear');
  assert.equal(typed(load(PLANTS), 'x'), 'unclear');
});

test('an answer that starts with a small word: "لماذا" is not "ل" and "ماذا"', () => {
  both(withAnswer('national/arabic/g3/adawat-al-istifham', { key: 'لماذا', replies: { 'ماذا': 'ماذا هنا' } }), { 'لماذا': 'right', 'ماذا': 'ماذا هنا' });
});

test('choices: two options, all of them, another number, "not", a reason', () => {
  const l = load(PLANTS);
  const [step] = l.guided.steps;
  const at = goOn(l, answerChoice(l, startLesson(l), 0));
  const run = (options: [string, string[]?][], cases: Record<string, Mark>) => {
    step.answer = { type: 'choice', options: options.map(([text, match], i) => ({ text, match, correct: i === 0 })) };
    for (const [text, want] of Object.entries(cases)) {
      assert.equal(marked(l, at, answerText(l, at, text)), want, `typed: ${text}`);
      assert.equal(marked(l, at, answerSpoken(l, at, text, false)), want, `said: ${text}`);
    }
  };
  run([['The salt'], ['The sand'], ['Both of them']], {
    'the salt': 'right', 'the sand': 'wrong', 'the salt or the sand': 'unclear', 'the salt, the sand, both of them': 'unclear', 'not the salt': 'unclear', 'without the salt': 'unclear', 'no the salt': 'unclear', 'the salt or something': 'unclear',
    'the salt because the sand stays on top': 'right', 'the sand because the salt is gone': 'wrong',
  });
  run([['6'], ['8'], ['12']], { '6': 'right', '5 or 6': 'unclear', '5 6': 'unclear', '6 or 8': 'unclear', 'not 6': 'unclear', '-6': 'unclear', '3 and 3 is 6': 'right', '6 because 3 + 3': 'right', '6aloo': 'unclear', '8': 'wrong' });
  run([['No, it is too small', ['no', 'too small']], ['Yes, it works', ['yes', 'they are']]], { 'no too small': 'right', 'no, it is too small': 'right', 'they are too small': 'right', 'no they are': 'unclear', 'yes': 'wrong', 'yes no': 'unclear' });
  // Where the options are reasons, "because" ends nothing.
  run([['Because it is false'], ['Because it is short']], { 'because it is false': 'right', 'Because it is false, because it is short': 'unclear' });
});

test('a stuck child is sent to a grown-up, even where the answer is a very common word', () => {
  const l = withAnswer('national/arabic/g3/adawat-al-istifham', { key: 'من', replies: {} });
  const stuck: LessonState = { ...atAnswer(l), hintLevel: 3 };
  assert.equal(answerText(l, stuck, 'هل').say, LINES.ar.outOfHints);
  const one = withAnswer(PYTHAGORAS, { key: '1', replies: {} });
  assert.equal(answerText(one, { ...atAnswer(one), hintLevel: 3 }, '7').say, LINES.en.outOfHints);
  // Only that line. "Say it like this: ..." names a fraction, and may not be said where that is the answer.
  const [sample] = extractNumbers(LINES.en.misheard.fraction);
  const same = withAnswer('alsson-us-ccss-ngss/math/g5/fractions/add-unlike-denominators', { key: sample.text });
  assert.equal(answerSpoken(same, atAnswer(same), 'mumble', false).say, LINES.en.safeLine);
  mainOf(l).hints[0] = 'السؤال عن الشخص يبدأ بكلمة من.';
  assert.equal(askHint(l, atAnswer(l)).say, LINES.ar.safeLine);
});
