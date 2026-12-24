// Reads one lesson file and lists everything wrong with it, in plain words.
// Used by the tests, by `npm run check:lesson` and by whoever writes lessons.
//
// It checks the shape of the file, that nothing on screen or in Eko's lines
// gives an answer away, that every path through the lesson can be played by
// tapping, typing and talking, and that the wording fits the child's age.
// It cannot tell whether the teaching is good or the facts are true. A
// teacher has to read the lesson for that.

import { extractNumbers, mentionEquals, parseNumericKey } from '../../supabase/functions/_shared/tutor/numbers.ts';
import { detectSafety } from '../../supabase/functions/_shared/tutor/safety.ts';
import { boardFrom, wordsOn, type Board, type Cue } from '../board/types.ts';
import { answerChoice, answerSpoken, answerText, askHint, currentStep, goOn, nextBeat, startLesson, startReview, type LessonState } from './engine.ts';
import { namesAnswer, wordsIn } from './example.ts';
import { fingerprint } from './fingerprint.ts';
import { LINES } from './lines.ts';
import { buildReview } from './plan.ts';
import { answersOf, hasPhrase, markText, mentionsKey } from './text-answer.ts';
import { LANGS, SYSTEMS, languageOf, type Beat, type GuidedLesson, type GuidedQuestion, type GuidedStep, type Lang } from './types.ts';

/** The two letters an id starts with, per subject. */
export const SUBJECT_CODES: Record<string, string> = {
  math: 'ma',
  science: 'sc',
  english: 'en',
  french: 'fr',
  arabic: 'ar',
  'social-studies': 'ss',
  'religion-islamic': 'is',
  'religion-christian': 'ch',
  ict: 'ic',
  discover: 'di',
};
export const CURRICULA = ['alsson-us-ccss-ngss', 'alsson-uk-national', 'moe-eg', 'international', 'french'];
/** The longest `scope_note`: it stands under the draft label on a small phone, two lines at most. Arabic marks count as letters. */
const SCOPE_NOTE = 120;
const STATUSES = ['draft', 'in-review', 'published'];
const ID = /^[a-z]{2}\.g[2-8]\.[a-z0-9.-]+$/;

export interface CheckOptions {
  /** Topic codes in the catalog, per school system. Left out: `covers` is not looked up. */
  codes?: Record<string, Set<string>>;
}

/** The longest line Eko may say or show, by grade. Spoken lines have to stay short. */
const limits = (grade: number) => (grade <= 3 ? { line: 150, prompt: 190 } : grade <= 5 ? { line: 210, prompt: 280 } : { line: 270, prompt: 380 });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isInt = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const texts = (v: unknown, min: number, max: number): v is string[] => Array.isArray(v) && v.length >= min && v.length <= max && v.every(isText);

/** Works out a sum such as "3/4*8", "(2+3)*4" or "sqrt(9*9+12*12)". Null if it is anything else. */
export function evaluate(sum: string): number | null {
  if (!/^(?:sqrt(?=\s*\()|[\d+\-*/().\s])+$/.test(sum)) return null;
  const s = sum.replace(/\s+/g, '');
  let at = 0;
  const factor = (): number => {
    if (s[at] === '-') return at++, -factor();
    if (s.startsWith('sqrt(', at)) return (at += 4), Math.sqrt(factor());
    if (s[at] === '(') {
      at++;
      const v = add();
      if (s[at++] !== ')') throw new Error('bracket');
      return v;
    }
    const m = /^\d+(\.\d+)?/.exec(s.slice(at));
    if (!m) throw new Error('number');
    at += m[0].length;
    return Number(m[0]);
  };
  const times = (): number => {
    let v = factor();
    while (s[at] === '*' || s[at] === '/') v = s[at++] === '*' ? v * factor() : v / factor();
    return v;
  };
  const add = (): number => {
    let v = times();
    while (s[at] === '+' || s[at] === '-') v = s[at++] === '+' ? v + times() : v - times();
    return v;
  };
  try {
    const v = add();
    return at === s.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

function checkBoard(b: unknown, where: string, say: (m: string) => void): b is Board {
  let count = 0;
  const bad = (m: string) => (count++, say(`${where}: ${m}`));
  if (!isRecord(b) || typeof b.kind !== 'string') return bad('a board needs a "kind"'), false;
  const short = (v: unknown, max: number, what: string) => {
    if (!isText(v)) bad(`${what} must be a short piece of writing`);
    else if (v.length > max) bad(`${what} "${v}" is longer than ${max} letters`);
  };
  switch (b.kind) {
    case 'bars': {
      if (!Array.isArray(b.bars) || b.bars.length > 6) return bad('bars: up to six bars'), false;
      const labels = new Set<string>();
      for (const bar of b.bars) {
        if (!isRecord(bar) || !isText(bar.label) || !isInt(bar.parts, 1, 100) || !Array.isArray(bar.fills) || bar.fills.length > 2 || !bar.fills.every((n) => isInt(n, 0, 100))) {
          bad('each bar needs a label, parts (1 to 100) and up to two fills');
          continue;
        }
        if ((bar.fills as number[]).reduce((a, n) => a + n, 0) > bar.parts) bad(`bar ${bar.label} colours more pieces than it has`);
        if (labels.has(bar.label)) bad(`two bars are called ${bar.label}`);
        labels.add(bar.label);
      }
      break;
    }
    case 'text':
      if (!texts(b.lines, 1, 4)) return bad('text: one to four lines'), false;
      b.lines.forEach((l) => short(l, 44, 'a line'));
      if (b.mark !== undefined && (!texts(b.mark, 1, 6) || !b.mark.every((m) => (b.lines as string[]).some((l) => l.includes(m))))) bad('text: every "mark" must be a piece of one of the lines, written the same way');
      break;
    case 'cards':
      if (!Array.isArray(b.cards) || b.cards.length < 2 || b.cards.length > 8) return bad('cards: two to eight cards'), false;
      for (const c of b.cards) {
        if (!isRecord(c)) return bad('cards: each card needs "text"'), false;
        short(c.text, 26, 'a card');
        if (c.note !== undefined) short(c.note, 26, 'a card note');
      }
      break;
    case 'table': {
      if (!Array.isArray(b.rows) || b.rows.length < 1 || b.rows.length > 6) return bad('table: one to six rows'), false;
      const width = Array.isArray(b.rows[0]) ? b.rows[0].length : 0;
      if (width < 2 || width > 4) bad('table: two to four columns');
      for (const row of [...(b.head === undefined ? [] : [b.head]), ...b.rows]) {
        if (!Array.isArray(row) || row.length !== width) return bad('table: every row and the head need the same number of cells'), false;
        row.forEach((cell) => (typeof cell === 'string' && cell.trim() === '' ? null : short(cell, 20, 'a table cell')));
      }
      break;
    }
    case 'steps':
      if (b.shape !== 'line' && b.shape !== 'cycle' && b.shape !== 'timeline') bad('steps: shape must be line, cycle or timeline');
      if (!Array.isArray(b.items) || b.items.length < 2 || b.items.length > 6) return bad('steps: two to six items'), false;
      for (const item of b.items) {
        if (!isRecord(item)) return bad('steps: each item needs "text"'), false;
        short(item.text, 30, 'a step');
        if (item.label !== undefined) short(item.label, 14, 'a step label');
        else if (b.shape === 'timeline') bad('steps: on a timeline every item needs a "label" with its date or time');
      }
      break;
    case 'numberline': {
      if (!isNum(b.from) || !isNum(b.to) || !isNum(b.step) || b.step <= 0 || b.to <= b.from) return bad('numberline: needs from, to (bigger) and step'), false;
      const ticks = (b.to - b.from) / b.step;
      if (Math.abs(ticks - Math.round(ticks)) > 1e-9 || ticks > 20) bad('numberline: the step must fit a whole number of times, 20 at most');
      const inside = (n: unknown) => isNum(n) && n >= (b.from as number) - 1e-9 && n <= (b.to as number) + 1e-9;
      for (const m of Array.isArray(b.marks) ? b.marks : []) if (!isRecord(m) || !inside(m.at)) bad('numberline: a mark is off the line');
      for (const j of Array.isArray(b.jumps) ? b.jumps : []) if (!isRecord(j) || !inside(j.from) || !inside(j.to)) bad('numberline: a jump is off the line');
      break;
    }
    case 'dots':
      if (!Array.isArray(b.groups) || b.groups.length < 1 || b.groups.length > 6) return bad('dots: one to six groups'), false;
      for (const g of b.groups) {
        if (!isRecord(g) || !isInt(g.count, 0, 20)) return bad('dots: each group needs a count from 0 to 20'), false;
        if (g.crossed !== undefined && !isInt(g.crossed, 0, g.count)) bad('dots: "crossed" cannot be more than the count');
        if (g.label !== undefined) short(g.label, 16, 'a group label');
      }
      if (b.per_row !== undefined && !isInt(b.per_row, 1, 10)) bad('dots: per_row is 1 to 10');
      break;
    case 'blocks':
      if (![b.hundreds ?? 0, b.tens ?? 0, b.ones ?? 0].every((n, i) => isInt(n, 0, i === 0 ? 9 : 19))) bad('blocks: at most 9 hundreds, 19 tens and 19 ones');
      if (!b.hundreds && !b.tens && !b.ones) bad('blocks: nothing to draw');
      break;
    case 'shape':
      if (!['rectangle', 'square', 'triangle', 'right_triangle', 'circle', 'angle'].includes(b.shape as string)) bad('shape: not a shape the board can draw');
      if (b.labels !== undefined) {
        if (!isRecord(b.labels)) bad('shape: labels must be top, bottom, left, right or inside');
        else for (const [side, v] of Object.entries(b.labels)) ['top', 'bottom', 'left', 'right', 'inside'].includes(side) ? short(v, 16, `the ${side} label`) : bad(`shape: no side called ${side}`);
      }
      if (b.grid !== undefined && (!isRecord(b.grid) || !isInt(b.grid.cols, 1, 12) || !isInt(b.grid.rows, 1, 12) || (b.shape !== 'rectangle' && b.shape !== 'square'))) bad('shape: a grid is for a rectangle or a square, up to 12 by 12');
      if (b.shape === 'angle' ? !isInt(b.degrees, 1, 359) : b.degrees !== undefined) bad('shape: an angle needs degrees from 1 to 359, and nothing else takes them');
      break;
    case 'grid': {
      if (!isInt(b.size, 3, 12) || (b.four === true && b.size > 6)) return bad('grid: size 3 to 12, or 3 to 6 with four quadrants'), false;
      const low = b.four === true ? -b.size : 0;
      const on = (n: unknown) => isNum(n) && n >= low && n <= (b.size as number);
      for (const p of Array.isArray(b.points) ? b.points : []) {
        if (!isRecord(p) || !on(p.x) || !on(p.y)) bad('grid: a point is off the grid');
        else if (p.label !== undefined) short(p.label, 8, 'a point label');
      }
      for (const l of Array.isArray(b.lines) ? b.lines : []) if (!isRecord(l) || ![l.from, l.to].every((end) => Array.isArray(end) && end.length === 2 && end.every(on))) bad('grid: a line is off the grid');
      break;
    }
    case 'chart':
      if (!Array.isArray(b.bars) || b.bars.length < 2 || b.bars.length > 6) return bad('chart: two to six bars'), false;
      for (const bar of b.bars) {
        if (!isRecord(bar) || !isNum(bar.value) || bar.value < 0) return bad('chart: each bar needs a label and a value of 0 or more'), false;
        short(bar.label, 14, 'a chart label');
      }
      if (b.unit !== undefined) short(b.unit, 14, 'the chart unit');
      break;
    case 'clock':
      if (!isInt(b.hour, 1, 12) || !isInt(b.minute, 0, 59)) bad('clock: hour 1 to 12, minute 0 to 59');
      break;
    default:
      return bad(`the board cannot draw "${b.kind}"`), false;
  }
  return count === 0;
}

/** How many things on a board a cue's `focus` can ring. */
function focusable(b: Board): number {
  switch (b.kind) {
    case 'text': return b.lines.length;
    case 'cards': return b.cards.length;
    case 'table': return b.rows.length;
    case 'steps': return b.items.length;
    case 'numberline': return b.marks?.length ?? 0;
    case 'dots': return b.groups.length;
    case 'grid': return b.points?.length ?? 0;
    case 'chart': return b.bars.length;
    default: return 0;
  }
}

function checkCue(cue: unknown, board: Board, where: string, say: (m: string) => void) {
  if (cue === null || cue === undefined) return;
  if (!isRecord(cue)) return say(`${where}: a cue must be an object or null`);
  const c = cue as Cue;
  const known = ['point', 'half', 'edge', 'count', 'groups', 'focus', 'write'];
  for (const key of Object.keys(cue)) if (!known.includes(key)) say(`${where}: the whiteboard has no cue called "${key}"`);
  if (c.write !== undefined && (!texts(c.write, 1, 3) || c.write.some((w) => w.length > 44))) say(`${where}: "write" is one to three short lines`);
  // `boardFrom` turns "no board" into fraction bars with nothing on them.
  if (board.kind === 'bars' && board.bars.length === 0) {
    if (Object.keys(cue).some((key) => key !== 'write' && known.includes(key))) say(`${where}: the cue points at the whiteboard, but there is no board here. Give this step or beat its own "board"`);
    return;
  }
  if (board.kind !== 'bars') {
    if (c.point || c.half || c.edge || c.count || c.groups) say(`${where}: point, half, edge, count and groups only work on fraction bars. Use "focus" here`);
    if (c.focus !== undefined && (!Array.isArray(c.focus) || !c.focus.every((i) => isInt(i, 0, focusable(board) - 1)))) say(`${where}: "focus" rings things counted from 0, and this board has ${focusable(board)}`);
    return;
  }
  if (c.focus) say(`${where}: "focus" does not work on fraction bars. Use "point"`);
  const find = (label: string) => board.bars.find((b) => b.label === label);
  for (const p of c.point ?? []) if (!find(p.bar) || p.piece >= find(p.bar)!.parts) say(`${where}: points at a piece that is not there`);
  if (c.edge && !find(c.edge)) say(`${where}: no bar called ${c.edge}`);
  if (c.count && (!find(c.count.bar) || c.count.to > find(c.count.bar)!.parts)) say(`${where}: counts more pieces than the bar has`);
  if (c.groups && !find(c.groups.bar)) say(`${where}: no bar called ${c.groups.bar}`);
}

function checkBeats(beats: unknown, name: string, say: (m: string) => void): beats is Beat[] {
  if (!Array.isArray(beats) || beats.length < 2 || beats.length > 6) return say(`${name}: two to six beats`), false;
  let ok = true;
  beats.forEach((b, i) => {
    const where = `${name}, beat ${i + 1}`;
    if (!isRecord(b) || !isText(b.say)) return (ok = false), say(`${where}: needs "say"`);
    if (b.board !== undefined && b.bars !== undefined) say(`${where}: give "board" or "bars", not both`);
    if (b.board !== undefined && !checkBoard(b.board, where, say)) ok = false;
    if (b.bars !== undefined && !checkBoard({ kind: 'bars', bars: b.bars }, where, say)) ok = false;
  });
  return ok;
}

function checkStepShape(s: unknown, where: string, typedOnly: boolean, say: (m: string) => void): s is GuidedStep {
  if (!isRecord(s)) return say(`${where}: not a step`), false;
  let ok = true;
  const bad = (m: string) => ((ok = false), say(`${where}: ${m}`));
  if (!isText(s.id)) bad('needs an "id"');
  for (const field of ['figured_out', 'practise', 'say', 'win']) if (!isText(s[field])) bad(`needs "${field}"`);
  if (!texts(s.hints, 3, 3)) bad('needs exactly three hints');
  if (s.board !== undefined && s.bars !== undefined) bad('give "board" or "bars", not both');
  if (s.board !== undefined && !checkBoard(s.board, where, say)) ok = false;
  if (s.bars !== undefined && !checkBoard({ kind: 'bars', bars: s.bars }, where, say)) ok = false;
  if (s.win_board !== undefined && !checkBoard(s.win_board, `${where}, win_board`, say)) ok = false;
  if (s.win_bars !== undefined && !checkBoard({ kind: 'bars', bars: s.win_bars }, `${where}, win_bars`, say)) ok = false;
  if (s.no_example !== undefined && typeof s.no_example !== 'boolean') bad('"no_example" is true or false');
  if (s.worked_example !== undefined && s.no_example === true) bad('give "worked_example" or "no_example", not both');
  if (s.worked_example !== undefined && !checkBeats(s.worked_example, `${where}, worked_example`, say)) ok = false;
  if (s.hint_shows !== undefined && (!Array.isArray(s.hint_shows) || s.hint_shows.length !== 3)) bad('"hint_shows" needs three entries, each a cue or null');
  const a = s.answer;
  if (!isRecord(a)) return bad('needs an "answer"'), false;
  if (a.type === 'choice') {
    if (typedOnly) bad('a spare question must be typed or said, not picked from a list');
    if (!Array.isArray(a.options) || a.options.length < 2 || a.options.length > 4) return bad('a choice needs two to four options'), false;
    for (const o of a.options) {
      if (!isRecord(o) || !isText(o.text)) return bad('each option needs "text"'), false;
      if (o.match !== undefined && !texts(o.match, 0, 16)) bad(`option "${o.text}": "match" is a list of other ways to say it`);
    }
    if (a.options.filter((o) => (o as { correct?: unknown }).correct === true).length !== 1) bad('exactly one option must be "correct": true');
    if (new Set(a.options.map((o) => (o as { text: string }).text)).size !== a.options.length) bad('two options have the same text');
  } else if (a.type === 'number' || a.type === 'fraction' || a.type === 'text') {
    if (!isText(a.question_id)) bad('the answer needs a "question_id"');
    if (a.replies !== undefined && (!isRecord(a.replies) || !Object.values(a.replies).every(isText))) bad('"replies" maps a wrong answer to what Eko says back');
  } else bad('answer type must be choice, number, fraction or text');
  return ok;
}

function checkQuestionShape(q: unknown, where: string, say: (m: string) => void): q is GuidedQuestion {
  if (!isRecord(q)) return say(`${where}: not a question`), false;
  let ok = true;
  const bad = (m: string) => ((ok = false), say(`${where}: ${m}`));
  if (!isText(q.id)) bad('needs an "id"');
  if (!isText(q.think_prompt)) bad('needs a "think_prompt"');
  if (!texts(q.rubric, 1, 6)) bad('needs a "rubric" with at least one line');
  if (!isText(q.answer_key)) bad('needs an "answer_key"');
  if (!texts(q.hints, 3, 3)) bad('needs exactly three hints');
  if (q.accept !== undefined && !texts(q.accept, 1, 10)) bad(`"accept" is a list of 1 to 10 other right answers, each some text.${Array.isArray(q.accept) ? ` This one has ${q.accept.length}` : ''}`);
  if (q.key_check !== undefined && !isText(q.key_check)) bad('"key_check" is a sum, such as "3/4*8"');
  return ok;
}

/** Every piece of writing in the file, with where it is. */
function everyText(v: unknown, path: string, out: [string, string][]) {
  if (typeof v === 'string') out.push([path, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => everyText(x, `${path}[${i}]`, out));
  else if (isRecord(v)) for (const [k, x] of Object.entries(v)) everyText(x, path ? `${path}.${k}` : k, out);
}

const ARABIC = /[\u0600-\u06FF]/;
/** Without × and ÷, which sit between the accented letters. */
const LATIN = /[A-Za-zÀ-ÖØ-öø-ÿ]/;
/** The signs of a sum. A "=" counts beside a number. */
const SUM_SIGNS = /[×÷]|\d\s*=|=\s*\d/;

/**
 * True if a bare number stands in the question only as an amount of something
 * the step counts with its own number: "4 days" there, "after 2 days" here.
 */
function otherAmount(prompt: string, line: string, number: string): boolean {
  const n = parseNumericKey(number);
  const amounts = (text: string) => [...text.matchAll(/(?<![\d.,/])(\d+)(?![.,/]?\d)\s*(\p{L}*)/gu)].map((m) => ({ n: Number(m[1]), of: m[2].toLowerCase() }));
  const same = amounts(prompt).filter((a) => a.n === n);
  const counted = amounts(line);
  // Every place the question holds the number has to be such an amount.
  const places = extractNumbers(prompt).filter((m) => n !== null && mentionEquals(m, n)).length;
  return same.length > 0 && same.length === places && same.every((a) => a.of.length > 2 && counted.some((c) => c.of === a.of && c.n !== n));
}

/** A published lesson needs a signature that fits the words it has now. */
function checkSignature(input: Record<string, unknown>, say: (m: string) => void) {
  const by = input.teacher_review;
  if (by !== undefined) {
    if (!isRecord(by) || !isText(by.reviewer) || !isText(by.date) || !/^\d{4}-\d{2}-\d{2}$/.test(by.date)) return say('teacher_review: needs "reviewer", a name, and "date", such as "2027-01-31"');
    if (by.role !== undefined && by.role !== 'teacher' && by.role !== 'religion_specialist') return say('teacher_review: "role" is teacher or religion_specialist');
    if (by.fingerprint !== undefined && !isText(by.fingerprint)) return say('teacher_review: "fingerprint" is the code printed by node scripts/check-lesson.mts --fingerprint <file>');
  }
  if (input.status !== 'published') return;
  if (!isRecord(by) || !by.fingerprint) return say('status: published, but nobody has signed it. It needs "teacher_review" with a reviewer, a date and the fingerprint of the version they read');
  if (by.fingerprint !== fingerprint(input)) say('changed after it was signed: it needs reading again');
  const religion = input.subject === 'religion-islamic' || input.subject === 'religion-christian' || input.review_needed === 'religion_specialist';
  if (religion && by.role !== 'religion_specialist') say('a religion lesson must be signed by a religion teacher: "teacher_review" needs "role": "religion_specialist"');
}

/** Lists what is wrong with a lesson. An empty list means it can be played. */
export function checkLesson(input: unknown, { codes }: CheckOptions = {}): string[] {
  const out: string[] = [];
  const say = (m: string) => void out.push(m);
  if (!isRecord(input)) return ['The file is not a lesson.'];
  const l = input as unknown as GuidedLesson;
  /** The first ten lessons were written before languages and systems. */
  const modern = input.language !== undefined || input.systems !== undefined;

  // 1. The parts every lesson has.
  if (!isText(l.id) || !ID.test(l.id)) say('id: must look like "sc.g4.intl.food-chains": subject code, grade, then a slug in small letters');
  if (!CURRICULA.includes(l.curriculum)) say(`curriculum: must be one of ${CURRICULA.join(', ')}`);
  if (!(l.subject in SUBJECT_CODES)) say(`subject: must be one of ${Object.keys(SUBJECT_CODES).join(', ')}`);
  else if (isText(l.id) && !l.id.startsWith(`${SUBJECT_CODES[l.subject]}.`)) say(`id: a ${l.subject} lesson starts with "${SUBJECT_CODES[l.subject]}."`);
  if (!isInt(l.grade, 2, 8)) say('grade: a whole number from 2 to 8');
  else if (isText(l.id) && !l.id.includes(`.g${l.grade}.`)) say(`id: says another grade than ${l.grade}`);
  if (!STATUSES.includes(input.status as string)) say('status: draft, in-review or published');
  checkSignature(input, say);
  if (input.scope_note !== undefined && (!isText(input.scope_note) || input.scope_note.length > SCOPE_NOTE)) say(`scope_note: one short sentence, ${SCOPE_NOTE} letters at most`);
  if (!Array.isArray(l.learning_objectives) || l.learning_objectives.length === 0 || !l.learning_objectives.every((o) => isRecord(o) && isText(o.text) && texts(o.source_outcomes, 1, 12))) {
    say('learning_objectives: at least one, each with "text" and the "source_outcomes" it comes from');
  }
  if (!texts(l.skills, 1, 6) || !l.skills.every((s) => ID.test(s))) say('skills: one to six ids, written like a lesson id');
  if (!Array.isArray(l.needs) || !l.needs.every(isText)) say('needs: a list (it can be empty) of skills from earlier lessons');
  if (!isText(l.explain)) say('explain: one or two sentences with the idea of the lesson');
  if (!isText(l.explain_back)) say('explain_back: a question that asks the child to explain the idea');
  if (input.misconceptions !== undefined && (!Array.isArray(input.misconceptions) || !input.misconceptions.every((m) => isRecord(m) && isText(m.wrong_idea) && isText(m.exposing_question)))) {
    say('misconceptions: each needs "wrong_idea" and "exposing_question"');
  }
  if (!Array.isArray(l.questions) || l.questions.length !== 1 || !checkQuestionShape(l.questions[0], 'questions[0]', say)) {
    if (Array.isArray(l.questions) && l.questions.length !== 1) say('questions: exactly one, the question the lesson works towards');
    return out;
  }

  if (modern) {
    if (!LANGS.includes(input.language as Lang)) say('language: en, ar or fr');
    const systems = input.systems;
    if (!Array.isArray(systems) || systems.length === 0 || !systems.every((s) => SYSTEMS.includes(s))) say(`systems: one or more of ${SYSTEMS.join(', ')}`);
    else {
      const has = (s: string) => systems.includes(s);
      const alone = (s: string) => systems.length === 1 && has(s);
      if (has('french') && (!alone('french') || l.language !== 'fr' || l.curriculum !== 'french')) say('a French-system lesson has systems ["french"], language "fr" and curriculum "french"');
      if (has('national') && (!alone('national') || l.curriculum !== 'moe-eg' || l.language !== (l.subject === 'english' ? 'en' : 'ar'))) say('a national lesson has systems ["national"], curriculum "moe-eg", and language "ar" (or "en" for English)');
      if (!has('french') && !has('national') && (l.language !== 'en' || l.curriculum === 'french' || l.curriculum === 'moe-eg')) say('an American, British or IB lesson has language "en" and curriculum "international"');
      const covers = input.covers;
      if (!Array.isArray(covers) || covers.length === 0) say('covers: at least one catalog topic this lesson teaches, as { "system", "code" }');
      else {
        for (const c of covers) {
          if (!isRecord(c) || !isText(c.system) || !isText(c.code)) say('covers: each entry needs "system" and "code"');
          else if (!has(c.system)) say(`covers: ${c.system} is not one of this lesson's systems`);
          else if (codes && !codes[c.system]?.has(c.code)) say(`covers: the catalog has no ${c.system} topic with code "${c.code}"`);
        }
      }
    }
    if (input.order !== undefined && !isInt(input.order, 0, 999)) say('order: a whole number, lower comes first');
    if (input.review_needed !== undefined && input.review_needed !== 'teacher' && input.review_needed !== 'religion_specialist') say('review_needed: teacher or religion_specialist');
    if ((l.subject === 'religion-islamic' || l.subject === 'religion-christian') && input.review_needed !== 'religion_specialist') say('a religion lesson must carry "review_needed": "religion_specialist"');
  }

  // 2. The guided path.
  const g = l.guided;
  if (!isRecord(g)) return say('guided: missing'), out;
  if (!isText(g.topic) || g.topic.length > 60) say('guided.topic: a short title, 60 letters at most');
  const o = g.opening;
  let shaped = true;
  if (!isRecord(o) || !isText(o.say) || !Array.isArray(o.options) || o.options.length < 2 || o.options.length > 4 || !o.options.every((x) => isRecord(x) && isText(x.text) && isText(x.reply))) {
    say('guided.opening: needs "say" and two to four options, each with "text" and "reply"');
    shaped = false;
  } else {
    if (o.board !== undefined && o.bars !== undefined) say('guided.opening: give "board" or "bars", not both');
    if (o.board !== undefined && !checkBoard(o.board, 'guided.opening', say)) shaped = false;
    if (o.bars !== undefined && !checkBoard({ kind: 'bars', bars: o.bars }, 'guided.opening', say)) shaped = false;
  }
  const [minSteps, maxSteps] = isInt(l.grade, 2, 3) ? [3, 5] : [3, 7];
  if (!Array.isArray(g.steps) || g.steps.length < minSteps || g.steps.length > maxSteps) return say(`guided.steps: ${minSteps} to ${maxSteps} steps for this grade`), out;
  g.steps.forEach((s, i) => (checkStepShape(s, `step ${i + 1}${isRecord(s) && isText(s.id) ? ` (${s.id})` : ''}`, false, say) ? null : (shaped = false)));
  if (!Array.isArray(g.reviews) || g.reviews.length !== 2) return say('guided.reviews: exactly two spare questions'), out;
  g.reviews.forEach((s, i) => (checkStepShape(s, `review ${i + 1}`, true, say) ? null : (shaped = false)));
  if (!Array.isArray(g.review_questions) || g.review_questions.length !== 2) return say('guided.review_questions: exactly two, one per spare question'), out;
  g.review_questions.forEach((q, i) => (checkQuestionShape(q, `review_questions[${i}]`, say) ? null : (shaped = false)));
  if (!Array.isArray(g.worked_example) || g.worked_example.length < 2 || g.worked_example.length > 6) return say('guided.worked_example: two to six beats'), out;
  if (!checkBeats(g.worked_example, 'worked example', say)) shaped = false;
  if (!shaped) return out;

  // 3. Steps, questions and skills that point at each other.
  const ids = [...g.steps, ...g.reviews].map((s) => s.id);
  if (new Set(ids).size !== ids.length) say('two steps share an id');
  const lang = languageOf(l);
  const typed = (s: GuidedStep) => (s.answer.type === 'choice' ? null : s.answer);
  const main = g.steps.filter(typed);
  if (main.length !== 1) return say(`exactly one step must ask for the answer to the question (number, fraction or text). This lesson has ${main.length}`), out;
  if (typed(main[0])!.question_id !== l.questions[0].id) say(`step ${main[0].id}: its question_id must be "${l.questions[0].id}"`);
  const questionOf = (s: GuidedStep): GuidedQuestion | undefined => [...l.questions, ...g.review_questions].find((q) => q.id === typed(s)?.question_id);
  const asked = [main[0], ...g.reviews];
  for (const s of asked) if (!questionOf(s)) return say(`${s.id}: no question with id "${typed(s)!.question_id}"`), out;
  if (new Set(g.reviews.map((s) => typed(s)!.question_id)).size !== 2 || g.reviews.some((s) => !g.review_questions.includes(questionOf(s)!))) say('each spare question needs its own entry in review_questions');
  for (const s of [...g.steps, ...g.reviews]) if (s.skill !== undefined && !l.skills.includes(s.skill)) say(`${s.id}: skill "${s.skill}" is not in the lesson's skills`);
  for (const s of g.reviews) if (!s.skill) say(`${s.id}: a spare question needs a "skill"`);
  if (!g.steps.some((s) => s.skill)) say('at least one step needs a "skill", or the lesson teaches nothing we can follow');

  // 4. Answers.
  const at = g.steps.indexOf(main[0]);
  for (const s of asked) {
    const q = questionOf(s)!;
    const a = typed(s)!;
    const value = parseNumericKey(q.answer_key);
    if (a.type === 'text') {
      if (value !== null) say(`${s.id}: the answer key "${q.answer_key}" is a number, so the answer type must be "number" or "fraction"`);
      if (q.answer_key.length > 40) say(`${s.id}: a word answer must be short. "${q.answer_key}" is too long to say or type the same way twice`);
    } else {
      if (value === null) say(`${s.id}: the answer key "${q.answer_key}" is not a number, so the answer type must be "text"`);
      if (q.accept) say(`${s.id}: "accept" is for word answers`);
      if (q.key_in_prompt) say(`${s.id}: "key_in_prompt" is for word answers`);
      if (q.key_check !== undefined) {
        const worked = evaluate(q.key_check);
        if (worked === null) say(`${s.id}: key_check "${q.key_check}" must be a plain sum with numbers and + - * / ( ) sqrt( )`);
        else if (value !== null && Math.abs(worked - value) > 1e-9) say(`${s.id}: key_check gives ${worked}, but the answer key says ${q.answer_key}`);
      } else if (modern && l.subject === 'math') say(`${s.id}: a math answer needs "key_check", the sum that gives the key, so it can be checked`);
    }
    for (const wrong of Object.keys(a.replies ?? {})) {
      const right = a.type === 'text' ? markText(wrong, answersOf(q), [wrong], { lang })?.type === 'right' : value !== null && parseNumericKey(wrong) !== null && Math.abs(parseNumericKey(wrong)! - value) < 1e-9;
      if (right) say(`${s.id}: "${wrong}" in replies is a right answer`);
    }
    for (const right of answersOf(q)) if (detectSafety(right, 0)) say(`${s.id}: the answer "${right}" would set off the safety pause. Choose other words`);
  }
  for (const s of [...g.steps]) {
    if (s.answer.type !== 'choice') continue;
    for (const opt of s.answer.options) for (const words of [opt.text, ...(opt.match ?? [])]) if (detectSafety(words, 0)) say(`${s.id}: saying "${words}" would set off the safety pause. Choose other words`);
  }

  // 5. Whiteboard cues point at real things.
  for (const s of [...g.steps, ...g.reviews]) s.hint_shows?.forEach((cue, i) => checkCue(cue, boardFrom(s), `${s.id}, hint ${i + 1}`, say));
  g.worked_example.forEach((b, i) => checkCue(b.show, boardFrom(b), `worked example, beat ${i + 1}`, say));

  for (const s of [...g.steps, ...g.reviews]) s.worked_example?.forEach((b, i) => checkCue(b.show, boardFrom(b), `${s.id}, worked_example, beat ${i + 1}`, say));

  // 6. Nothing gives an answer away before the child has worked it out.
  const cueWords = (s: GuidedStep) => (s.hint_shows ?? []).flatMap((c) => c?.write ?? []);
  const own = (s: GuidedStep, withBoard = true): [string, string][] => {
    const a = s.answer;
    return [
      [`${s.id}, say`, s.say],
      ...s.hints.map((h, i): [string, string] => [`${s.id}, hint ${i + 1}`, h]),
      ...(a.type === 'choice' ? [] : Object.values(a.replies ?? {}).map((r): [string, string] => [`${s.id}, a reply to a wrong answer`, r])),
      ...cueWords(s).map((w): [string, string] => [`${s.id}, written on the board during a hint`, w]),
      ...(s.worked_example ?? []).flatMap((b, i) => wordsIn(b).map((w): [string, string] => [`${s.id}, worked_example, beat ${i + 1}`, w])),
      // The sentence a word is picked from has to be on the board.
      ...(withBoard ? wordsOn(boardFrom(s)).map((w): [string, string] => [`${s.id}, on the board`, w]) : []),
    ];
  };
  const example: [string, string][] = g.worked_example.flatMap((b, i): [string, string][] => [
    [`worked example, beat ${i + 1}`, b.say],
    ...[...wordsOn(boardFrom(b)), ...(b.show?.write ?? [])].map((w): [string, string] => [`worked example, beat ${i + 1}, on the board`, w]),
  ]);
  const noLeak = (q: GuidedQuestion, lines: [string, string][]) => {
    for (const [where, line] of lines) if (mentionsKey(line, q, lang)) say(`${where}: gives away the answer "${q.answer_key}": ${line}`);
  };
  {
    const q = questionOf(main[0])!;
    const earlier = g.steps.slice(0, at).flatMap((s): [string, string][] => [
      ...own(s),
      [`${s.id}, win`, s.win],
      [`${s.id}, practise`, s.practise],
      ...(s.answer.type === 'choice' ? s.answer.options.map((opt): [string, string] => [`${s.id}, an option`, opt.text]) : []),
      ...wordsOn(s.win_board ?? (s.win_bars ? { kind: 'bars', bars: s.win_bars } : boardFrom(s))).map((w): [string, string] => [`${s.id}, on the board after the win`, w]),
    ]);
    const opening: [string, string][] = [
      ['opening, say', g.opening.say],
      ...g.opening.options.flatMap((opt): [string, string][] => [['opening, an option', opt.text], ['opening, a reply', opt.reply]]),
      ...wordsOn(boardFrom(g.opening)).map((w): [string, string] => ['opening, on the board', w]),
    ];
    // A word taken from the question itself gives nothing away until Eko asks for it.
    noLeak(q, [...(q.key_in_prompt ? [] : [['the question', q.think_prompt] as [string, string], ...opening, ...earlier]), ...own(main[0], !q.key_in_prompt), ...example]);
    if (q.key_in_prompt && !answersOf(q).some((a) => hasPhrase(q.think_prompt, a, lang))) say(`${main[0].id}: key_in_prompt is set, but the question does not hold the answer`);
  }
  for (const s of g.reviews) {
    const q = questionOf(s)!;
    noLeak(q, [...(q.key_in_prompt ? [] : [['its question', q.think_prompt] as [string, string]]), ...own(s, !q.key_in_prompt), ...example]);
    if (q.key_in_prompt && !answersOf(q).some((a) => hasPhrase(q.think_prompt, a, lang))) say(`${s.id}: key_in_prompt is set, but the question does not hold the answer`);
  }
  // An example made for a step teaches it with another case, so it may not name that step's answer.
  for (const s of g.steps) {
    if (!s.worked_example || s.answer.type !== 'choice') continue;
    const line = namesAnswer(l, s, s.worked_example);
    if (line !== undefined) say(`${s.id}, worked_example: names the right option "${s.answer.options.find((opt) => opt.correct)!.text}". Use a case with another answer: ${line}`);
  }
  // A hint may name every option, but not only the right one.
  for (const s of g.steps) {
    if (s.answer.type !== 'choice') continue;
    const right = s.answer.options.find((opt) => opt.correct)!.text;
    const others = s.answer.options.filter((opt) => !opt.correct).map((opt) => opt.text);
    for (const w of cueWords(s)) if (w === right) say(`${s.id}: a hint writes the right option "${right}" on the board`);
    // Numbers turn up in honest hints all the time, so only word options are looked for.
    if (parseNumericKey(right) !== null) continue;
    s.hints.forEach((line, i) => {
      if (hasPhrase(line, right, lang) && !hasPhrase(s.say, right, lang) && !others.some((x) => hasPhrase(line, x, lang))) say(`${s.id}, hint ${i + 1}: names the right option "${right}" and none of the others: ${line}`);
    });
  }

  // The question stays on screen through every step, so a step's answer must not be readable in it.
  // Three things are fine. A step that offers only things named in the question asks "which of these?".
  // A step whose own line says the words gives nothing more away in the question. And "4 days" in the
  // question is another amount than the "4" of a step that counts "2 days" itself.
  if (!l.questions[0].key_in_prompt) {
    const prompt = l.questions[0].think_prompt;
    // Whole numbers count in words too. "1/4" is not readable in "25%".
    const readable = (text: string) => (Number.isInteger(parseNumericKey(text) ?? 0.5) ? mentionsKey(prompt, { answer_key: text }, lang) : hasPhrase(prompt, text, lang));
    /** Every word of it is there, in any order: "4 degrés" in "de moins 4, de combien de degrés". */
    const holds = (text: string, phrase: string) => phrase.trim().split(/\s+/).every((w) => hasPhrase(text, w, lang));
    const named = (text: string) => readable(text) || (parseNumericKey(text) === null && holds(prompt, text));
    const inLine = (line: string, right: string) => (parseNumericKey(right) === null ? holds(line, right) : mentionsKey(line, { answer_key: right }, lang));
    for (const s of g.steps) {
      if (s.answer.type !== 'choice') continue;
      const right = s.answer.options.find((opt) => opt.correct)!.text;
      if (inLine(s.say, right) || otherAmount(prompt, s.say, right)) continue;
      if (readable(right) && !s.answer.options.every((opt) => named(opt.text))) say(`${s.id}: the right option "${right}" can be read in the question, which stays on screen: ${prompt}`);
    }
  }

  // 7. Wording.
  const { line: maxLine, prompt: maxPrompt } = limits(l.grade);
  const all: [string, string][] = [];
  everyText(input, '', all);
  for (const [path, text] of all) {
    if (/[\u2014\u2013]/.test(text)) say(`${path}: no long dashes. Use a comma, a full stop or "to"`);
    if (/\s{2,}|^\s|\s$/.test(text)) say(`${path}: stray spaces`);
  }
  const spoken: [string, string][] = [
    ['opening', g.opening.say],
    ...g.opening.options.map((opt): [string, string] => ['opening reply', opt.reply]),
    ...[...g.steps, ...g.reviews].flatMap((s): [string, string][] => [
      [`${s.id}, say`, s.say],
      [`${s.id}, win`, s.win],
      ...s.hints.map((h, i): [string, string] => [`${s.id}, hint ${i + 1}`, h]),
      ...(s.worked_example ?? []).map((b, i): [string, string] => [`${s.id}, worked_example, beat ${i + 1}`, b.say]),
      ...(s.answer.type === 'choice' ? [] : Object.values(s.answer.replies ?? {}).map((r): [string, string] => [`${s.id}, reply`, r])),
    ]),
    ...g.worked_example.map((b, i): [string, string] => [`worked example, beat ${i + 1}`, b.say]),
  ];
  if (modern) {
    for (const [where, text] of spoken) {
      if (text.length > maxLine) say(`${where}: ${text.length} letters is too long to listen to in grade ${l.grade}. Keep it under ${maxLine}`);
      if (lang === 'ar' ? !ARABIC.test(text) : ARABIC.test(text)) say(`${where}: the lesson is in ${lang === 'ar' ? 'Arabic' : lang === 'fr' ? 'French' : 'English'}, but this line is not: ${text}`);
      const sign = lang === 'en' ? null : SUM_SIGNS.exec(text);
      if (sign) say(`${where}: the sign "${sign[0].replace(/[\d\s]/g, '')}" is in a line that is read aloud. Write sums in words in spoken lines (${lang === 'ar' ? '"3 في 4 يساوي 12"' : '"3 fois 4 font 12"'}) and keep signs for the whiteboard: ${text}`);
      if (lang === 'ar' && LATIN.test(text.replace(/\b(cm|mm|km|kg|g|ml|l|m)\b/gi, ''))) say(`${where}: Latin letters in an Arabic line. Write it in Arabic: ${text}`);
    }
    for (const q of [...l.questions, ...g.review_questions]) if (q.think_prompt.length > maxPrompt) say(`question ${q.id}: ${q.think_prompt.length} letters is too long for grade ${l.grade}. Keep it under ${maxPrompt}`);
    for (const s of [...g.steps, ...g.reviews]) {
      if (s.figured_out.length > 70) say(`${s.id}: figured_out is shown on the recap, keep it under 70 letters`);
      if (s.practise.length > 90) say(`${s.id}: practise is shown to a parent, keep it under 90 letters`);
      if (s.answer.type === 'choice') for (const opt of s.answer.options) if (opt.text.length > 60) say(`${s.id}: option "${opt.text}" is too long for a button. Keep it under 60 letters`);
    }
    for (const opt of g.opening.options) if (opt.text.length > 60) say(`opening: option "${opt.text}" is too long for a button. Keep it under 60 letters`);
  }
  if (out.length > 0) return out;

  // 8. Play it: every opening, every hint, every wrong turn, by tapping, typing and talking.
  const safe = LINES[lang].safeLine;
  const solve = (lesson: GuidedLesson, s: LessonState): LessonState => {
    const step = currentStep(lesson, s);
    if (step.answer.type === 'choice') return answerChoice(lesson, s, step.answer.options.findIndex((opt) => opt.correct));
    const { question_id } = step.answer;
    return answerText(lesson, s, lesson.questions.find((q) => q.id === question_id)!.answer_key);
  };
  const play = (lesson: GuidedLesson, start: LessonState, name: string) => {
    let s = start;
    const blocked = (state: LessonState, where: string) => {
      if (state.say === safe) say(`${name}, ${where}: Eko's line was held back because it gives an answer away`);
    };
    for (let guard = 0; s.phase !== 'done' && guard < 60; guard++) {
      if (s.phase === 'question') {
        const step = currentStep(lesson, s);
        const { answer } = step;
        let h = s;
        for (let i = 0; i < 3; i++) {
          h = askHint(lesson, h);
          blocked(h, `${step.id}, hint ${i + 1}`);
          for (let beat = 0; h.explain && beat < 12; beat++) blocked((h = nextBeat(lesson, h)), `${step.id}, the worked example`);
          if (!h.say.endsWith(step.hints[i])) say(`${name}, ${step.id}: hint ${i + 1} was not said as written`);
        }
        if (answer.type === 'choice') {
          answer.options.forEach((opt, i) => {
            for (const words of [opt.text, ...(opt.match ?? [])]) {
              const said = answerSpoken(lesson, s, words, false);
              if (said.heard !== opt.text) say(`${name}, ${step.id}: a child who says "${words}" is not understood as "${opt.text}". Another option's words may be inside it, or it sounds like asking for help`);
              if ((answerText(lesson, s, words).phase === 'won') !== (opt.correct === true)) say(`${name}, ${step.id}: typing "${words}" is marked ${opt.correct ? 'wrong' : 'right'}`);
            }
            if (!opt.correct && answerChoice(lesson, s, i).phase !== 'question') say(`${name}, ${step.id}: the wrong option "${opt.text}" moves the lesson on`);
          });
        } else {
          const q = lesson.questions.find((x) => x.id === answer.question_id)!;
          for (const right of answersOf(q)) {
            if (answerText(lesson, s, right).phase !== 'won') say(`${name}, ${step.id}: typing the right answer "${right}" is not accepted`);
            if (answer.type === 'text' && answerSpoken(lesson, s, right, false).phase !== 'won') say(`${name}, ${step.id}: saying the right answer "${right}" is not accepted`);
          }
          for (const [wrong, line] of Object.entries(answer.replies ?? {})) {
            const got = answerText(lesson, s, wrong);
            if (got.phase === 'won') say(`${name}, ${step.id}: the wrong answer "${wrong}" is accepted`);
            else if (got.say !== line) say(`${name}, ${step.id}: the reply to "${wrong}" is not said as written`);
            // A number may be heard another way, and then the child checks it. A word is heard as written.
            if (answer.type !== 'text') continue;
            const heard = answerSpoken(lesson, s, wrong, false);
            if (heard.phase === 'won') say(`${name}, ${step.id}: saying the wrong answer "${wrong}" is accepted`);
            else if (heard.say !== line) say(`${name}, ${step.id}: the reply to "${wrong}" is not said when a child says it out loud`);
          }
        }
      }
      if (s.phase === 'question') {
        const step = currentStep(lesson, s);
        s = solve(lesson, s);
        if (s.phase !== 'won') return say(`${name}, ${step.id}: the right answer does not win the step`);
      } else s = goOn(lesson, s);
      if (s.phase !== 'done') blocked(s, 'on the way');
    }
    if (s.phase !== 'done') say(`${name}: the lesson never reaches its end`);
  };
  try {
    g.opening.options.forEach((opt, i) => {
      for (const words of [opt.text, ...(opt.match ?? [])]) {
        const said = answerSpoken(l, startLesson(l), words, false);
        if (said.heard !== opt.text) say(`opening: a child who says "${words}" is not understood as "${opt.text}"`);
      }
      play(l, goOn(l, answerChoice(l, startLesson(l), i)), `opening "${opt.text}"`);
    });
    const review = buildReview(g.reviews.map((step) => ({ lesson: l, step }))).lesson;
    play(review, startReview(review), 'spare questions');
  } catch (e) {
    say(`The lesson could not be played: ${e instanceof Error ? e.message : String(e)}`);
  }
  return out;
}
