// Plays a guided lesson with plain rules and no AI. Pure functions, so every
// path is testable without a phone. It shares the safety pause, the intent
// rules, the number reader and the leak guard with the live tutor brain.
//
// The answer key is on the device here, which is fine for a test build. Once
// lessons come from our server, grading moves there (docs/tutor/README.md).

import { detectIntent, saysFeeling, saysYes } from '../../supabase/functions/_shared/tutor/intent.ts';
import { normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { extractNumbers, mentionIs, parseNumericKey } from '../../supabase/functions/_shared/tutor/numbers.ts';
import { detectSafety, pausedReply, safetyLanguage, safetyReply } from '../../supabase/functions/_shared/tutor/safety.ts';
import { boardFrom, type Board, type Cue } from '../board/types.ts';
import { hear, matchSpoken, matchTyped, type Expect } from '../voice/hear.ts';
import { readNumber } from '../voice/read-number.ts';
import { exampleFor } from './example.ts';
import { LINES, type Lines } from './lines.ts';
import { answersOf, markText, mentionsKey, type Marked } from './text-answer.ts';
import { languageOf, type Beat, type GuidedLesson, type GuidedQuestion, type GuidedStep, type Lang } from './types.ts';

export type Phase = 'opening' | 'question' | 'won' | 'paused' | 'done';
export type EngineMood = 'hello' | 'talk' | 'hint' | 'again' | 'cheer' | 'rest';

export interface StepLog {
  id: string;
  hints: number;
  wrongTries: number;
  askedForAnswer: number;
  solved: boolean;
  /** Solved out loud with no options on screen, so it was not a guess from a list. */
  spoken?: true;
}

export interface LessonState {
  phase: Phase;
  resumePhase: Phase;
  index: number;
  hintLevel: number;
  log: StepLog[];
  say: string;
  mood: EngineMood;
  /** What the whiteboard shows. */
  board: Board;
  /** Counts messages, so the screen knows to speak even if the words repeat. */
  turn: number;
  /** The helpline numbers. Once on, they stay on until the lesson ends, whatever the child types next. */
  showHelplines: boolean;
  /** The language of `say` when it is not the lesson's: a worried child is answered in their own words' language. */
  sayLang?: Lang;
  /** Eko has just offered a hint or stopping, because the child said how the work feels. */
  offerStop?: true;
  /** What the whiteboard points at. */
  show?: Cue;
  /** The worked example is playing. `then` is what follows it. */
  explain?: { beat: number; then: 'ask' | 'hint' };
  /** Replies in a row that Eko did not catch. Never saved, never held against the child. */
  misheard: number;
  /** Talking isn't working for this question, so the answers to tap are shown. */
  tapHelp: boolean;
  /** What Eko understood, shown so the child can correct it. Only ever an option or a number. */
  heard?: string;
  /** From before a spoken wrong answer, for "that's not what I said". */
  undo?: { log: StepLog[]; hintLevel: number };
  /** A half-heard fraction, for the child to check in the boxes. */
  draft?: string;
}

/** Eko's stock lines, in the lesson's own language. */
const linesOf = (lesson: GuidedLesson): Lines => LINES[languageOf(lesson)];

export function startLesson(lesson: GuidedLesson): LessonState {
  const { opening, steps } = lesson.guided;
  return {
    phase: 'opening',
    resumePhase: 'opening',
    index: 0,
    hintLevel: 0,
    log: steps.map((s) => ({ id: s.id, hints: 0, wrongTries: 0, askedForAnswer: 0, solved: false })),
    say: opening.say,
    mood: 'hello',
    board: boardFrom(opening),
    turn: 1,
    showHelplines: false,
    misheard: 0,
    tapHelp: false,
  };
}

/** Straight to the first question, with no opening guess. */
export function startReview(lesson: GuidedLesson): LessonState {
  return goOn(lesson, { ...startLesson(lesson), phase: 'won', index: -1 });
}

/** Carries on from a saved spot. The step is asked again from the top. */
export function resumeLesson(
  lesson: GuidedLesson,
  saved: { phase: 'question' | 'won'; index: number; hintLevel: number; log: StepLog[] },
): LessonState {
  const { phase, index, hintLevel, log } = saved;
  const step = lesson.guided.steps[index];
  const won = phase === 'won';
  const s: LessonState = { ...startLesson(lesson), phase, index, hintLevel, log, board: won ? winBoard(step) : boardFrom(step) };
  return reply(lesson, s, `${linesOf(lesson).welcomeBack} ${won ? step.win : step.say}`, 'talk');
}

export const currentStep = (lesson: GuidedLesson, s: LessonState): GuidedStep => lesson.guided.steps[s.index];

/** The homework question on screen: the one this step answers, or the lesson's main one. */
export function currentQuestion(lesson: GuidedLesson, s: LessonState): GuidedQuestion {
  const answer = currentStep(lesson, s)?.answer;
  const id = answer && answer.type !== 'choice' ? answer.question_id : lesson.questions[0].id;
  const q = lesson.questions.find((x) => x.id === id);
  if (!q) throw new Error(`${lesson.id}: no question ${id}`);
  return q;
}

/** True if the line gives away a homework answer the child has not reached. */
function leaks(lesson: GuidedLesson, s: LessonState, line: string): boolean {
  const q = currentQuestion(lesson, s);
  const at = lesson.guided.steps.findIndex((step) => step.answer.type !== 'choice' && step.answer.question_id === q.id);
  if (at < 0 || s.log[at].solved) return false;
  // A word lifted from the question itself gives nothing away until Eko is asking for it.
  if (q.key_in_prompt && s.index !== at) return false;
  return mentionsKey(line, q, languageOf(lesson));
}

/** The board after a step is won. */
const winBoard = (step: GuidedStep): Board => step.win_board ?? (step.win_bars ? { kind: 'bars', bars: step.win_bars } : boardFrom(step));

function reply(lesson: GuidedLesson, s: LessonState, say: string, mood: EngineMood, change: Partial<LessonState> = {}): LessonState {
  const next: LessonState = {
    ...s,
    sayLang: undefined,
    offerStop: undefined,
    show: undefined,
    explain: undefined,
    heard: undefined,
    undo: undefined,
    draft: undefined,
    misheard: 0,
    ...change,
    mood,
    turn: s.turn + 1,
  };
  // The line that sends a stuck child to a grown-up is the same in every lesson, so it tells nothing, even where
  // the answer is a word as common as «من». The other stock lines stay guarded: one of them names a fraction.
  const always = say === linesOf(lesson).outOfHints;
  return { ...next, say: !always && leaks(lesson, next, say) ? linesOf(lesson).safeLine : say };
}

function logStep(s: LessonState, change: (row: StepLog) => Partial<StepLog>): StepLog[] {
  return s.log.map((row, i) => (i === s.index ? { ...row, ...change(row) } : row));
}

function giveHint(lesson: GuidedLesson, s: LessonState, lead = '', mood: EngineMood = 'hint'): LessonState {
  const level = Math.min(3, s.hintLevel + 1);
  const log = level > s.hintLevel ? logStep(s, (r) => ({ hints: r.hints + 1 })) : s.log;
  const next = { ...s, log, hintLevel: level };
  // Words didn't do it twice, so the last hint comes with a drawn example, where one fits.
  return level > s.hintLevel && level === 3 && hasExample(lesson, s) ? playBeat(lesson, next, 0, 'hint', lead) : sayHint(lesson, next, lead, mood);
}

function sayHint(lesson: GuidedLesson, s: LessonState, lead = '', mood: EngineMood = 'hint'): LessonState {
  const step = currentStep(lesson, s);
  const i = s.hintLevel - 1;
  return reply(lesson, s, `${lead} ${step.hints[i]}`.trim(), mood, { show: step.hint_shows?.[i] ?? undefined });
}

const workedExample = (lesson: GuidedLesson, s: LessonState): Beat[] => exampleFor(lesson, currentStep(lesson, s)) ?? [];
const hasExample = (lesson: GuidedLesson, s: LessonState) => workedExample(lesson, s).length > 0;

function playBeat(lesson: GuidedLesson, s: LessonState, beat: number, then: 'ask' | 'hint', lead = ''): LessonState {
  return reply(lesson, s, `${lead} ${workedExample(lesson, s)[beat].say}`.trim(), 'hint', { explain: { beat, then } });
}

/** The child asked to be shown. It is help, so it counts as at least one hint. With no example for this step, the next hint is the help. */
export function showMe(lesson: GuidedLesson, s: LessonState): LessonState {
  if (s.phase !== 'question') return s;
  if (!hasExample(lesson, s)) return s.hintLevel < 3 ? giveHint(lesson, s) : reply(lesson, s, linesOf(lesson).outOfHints, 'hint');
  return playBeat(lesson, { ...s, log: logStep(s, (r) => ({ hints: Math.max(1, r.hints) })) }, 0, 'ask');
}

/** Moves the worked example on. After the last moment it goes back to the child's own question. */
export function nextBeat(lesson: GuidedLesson, s: LessonState): LessonState {
  if (!s.explain) return s;
  const { beat, then } = s.explain;
  return beat + 1 < workedExample(lesson, s).length ? playBeat(lesson, s, beat + 1, then) : skipExample(lesson, s);
}

export function skipExample(lesson: GuidedLesson, s: LessonState): LessonState {
  if (!s.explain) return s;
  return s.explain.then === 'hint' ? sayHint(lesson, s) : reply(lesson, s, currentStep(lesson, s).say, 'talk');
}

/** What the whiteboard shows now. */
export function boardOf(lesson: GuidedLesson, s: LessonState): { board: Board; show?: Cue } {
  if (!s.explain) return { board: s.board, show: s.show };
  const beat = workedExample(lesson, s)[s.explain.beat];
  return { board: boardFrom(beat), show: beat.show };
}

export function askHint(lesson: GuidedLesson, s: LessonState): LessonState {
  return s.phase === 'question' ? giveHint(lesson, s) : s;
}

export function askForAnswer(lesson: GuidedLesson, s: LessonState): LessonState {
  if (s.phase !== 'question') return s;
  const log = logStep(s, (r) => ({ askedForAnswer: r.askedForAnswer + 1 }));
  // "Let's look at a different one together" is only true where there is one.
  const line = s.hintLevel < 2 ? s.hintLevel : hasExample(lesson, s) ? 2 : s.hintLevel === 2 ? 1 : 0;
  return giveHint(lesson, { ...s, log }, linesOf(lesson).refusals[line]);
}

function wrong(lesson: GuidedLesson, s: LessonState, targeted?: string): LessonState {
  const counted = { ...s, log: logStep(s, (r) => ({ wrongTries: r.wrongTries + 1 })) };
  if (targeted) return reply(lesson, counted, targeted, 'again');
  const L = linesOf(lesson);
  if (s.hintLevel >= 3) return reply(lesson, counted, L.outOfHints, 'again');
  return giveHint(lesson, counted, s.hintLevel === 0 ? L.notQuite : L.notThat, 'again');
}

function right(lesson: GuidedLesson, s: LessonState): LessonState {
  const step = currentStep(lesson, s);
  const log = logStep(s, () => ({ solved: true }));
  return reply(lesson, { ...s, log }, step.win, 'cheer', { phase: 'won', board: winBoard(step) });
}

/** The child tapped option `i`. */
export function answerChoice(lesson: GuidedLesson, s: LessonState, i: number): LessonState {
  if (s.phase === 'opening') {
    const option = lesson.guided.opening.options[i];
    return option ? reply(lesson, s, option.reply, 'talk', { phase: 'won', index: -1 }) : s;
  }
  if (s.phase !== 'question') return s;
  const { answer } = currentStep(lesson, s);
  if (answer.type !== 'choice' || !answer.options[i]) return s;
  return answer.options[i].correct ? right(lesson, s) : wrong(lesson, s);
}

/** Marks a typed word answer. Null: it is none of the answers this step knows, or the step wants something else. */
function markWords(lesson: GuidedLesson, s: LessonState, text: string): Marked {
  const { answer } = currentStep(lesson, s);
  if (answer.type !== 'text') return null;
  const q = currentQuestion(lesson, s);
  return markText(text, answersOf(q), Object.keys(answer.replies ?? {}), { lang: languageOf(lesson), prompt: q.key_in_prompt ? q.think_prompt : undefined });
}

function answerTyped(lesson: GuidedLesson, s: LessonState, text: string): LessonState {
  const { answer } = currentStep(lesson, s);
  if (answer.type === 'choice') return s;
  const L = linesOf(lesson);
  if (answer.type === 'text') {
    const marked = markWords(lesson, s, text);
    if (marked?.type === 'right') return right(lesson, s);
    if (marked?.type === 'wrong') return wrong(lesson, s, answer.replies?.[marked.text]);
    // "Not light" is unclear, and a single letter or a stray mark is a slip of the finger, unless the answer is a letter. Neither is a try.
    const slip = normalizeText(text).length < (answersOf(currentQuestion(lesson, s)).some((a) => normalizeText(a).length === 1) ? 1 : 2);
    return marked || slip ? reply(lesson, s, L.notUnderstoodTyped.text, 'again') : wrong(lesson, s);
  }
  const key = parseNumericKey(currentQuestion(lesson, s).answer_key);
  // "8/12 and 3/12 so 11/12" gives 11/12. "5 or 6", "not 5" and a sum with no result are asked about again, never marked.
  const { answer: given } = readNumber(text, { fraction: answer.type === 'fraction', unit: answer.type === 'number' ? answer.unit : undefined });
  if (key === null || !given) return reply(lesson, s, L.notUnderstoodTyped[answer.type], 'again');
  if (mentionIs(given, key)) return right(lesson, s);
  const known = Object.entries(answer.replies ?? {}).find(([value]) => {
    const n = parseNumericKey(value);
    return n !== null && mentionIs(given, n);
  });
  // "6/8" where "6" of the 8 pieces were asked for is no miss. The child is asked for just the number.
  if (!known && answer.type === 'number' && given.kind === 'fraction' && Number.isInteger(key)) return reply(lesson, s, L.notUnderstoodTyped.number, 'again');
  return wrong(lesson, s, known?.[1]);
}

/**
 * A safety reply. It never goes through the answer guard: a script that happens
 * to hold the lesson's answer word must not turn into a study prompt.
 * The helplines come up with every safety pause.
 */
function pauseWith(lesson: GuidedLesson, s: LessonState, say: string, lang: Lang): LessonState {
  const next = reply(lesson, s, '', 'rest', {
    phase: 'paused',
    resumePhase: s.phase === 'paused' ? s.resumePhase : s.phase,
    showHelplines: true,
    sayLang: lang === languageOf(lesson) ? undefined : lang,
  });
  return { ...next, say };
}

/** "I'm stupid", "I can't do this". Not when the words are the answer, or come with one. */
function isFeeling(lesson: GuidedLesson, s: LessonState, text: string): boolean {
  if (!saysFeeling(text)) return false;
  const { answer } = currentStep(lesson, s);
  if (answer.type === 'choice') {
    const option = answer.options[matchSpoken(text, answer.options)];
    return !option || ![option.text, ...(option.match ?? [])].some(saysFeeling);
  }
  if (answer.type !== 'text') return extractNumbers(text).length === 0;
  const known = markWords(lesson, s, text);
  return !(known?.type === 'right' || (known?.type === 'wrong' && saysFeeling(known.text)));
}

/** One kind line, and nothing is counted. */
const kindly = (lesson: GuidedLesson, s: LessonState): LessonState => reply(lesson, s, linesOf(lesson).feeling, 'talk', { offerStop: true });

/** The child typed something. Safety is always checked first. */
export function answerText(lesson: GuidedLesson, s: LessonState, text: string): LessonState {
  if (!text.trim() || s.phase === 'done') return s;

  // The words are never kept or shown again.
  const flag = detectSafety(text, s.turn);
  if (flag) {
    const lang = safetyLanguage(text, s.sayLang ?? languageOf(lesson));
    return pauseWith(lesson, s, safetyReply(flag, lesson.grade, lang, text), lang);
  }
  if (s.phase === 'paused') {
    const lang = safetyLanguage(text, s.sayLang ?? languageOf(lesson));
    return pauseWith(lesson, s, pausedReply(lesson.grade, lang, text, s.showHelplines), lang);
  }
  if (s.phase === 'opening') {
    const i = matchTyped(text, lesson.guided.opening.options);
    return i >= 0 ? answerChoice(lesson, s, i) : reply(lesson, s, linesOf(lesson).notUnderstood, 'again');
  }
  if (s.phase !== 'question') return s;

  const intent = detectIntent(text);
  if (intent === 'answer_request') return askForAnswer(lesson, s);
  if (isFeeling(lesson, s, text)) return kindly(lesson, s);
  if (s.offerStop && saysYes(text)) return giveHint(lesson, s);
  const { answer } = currentStep(lesson, s);
  if (intent === 'stuck' && answer.type === 'choice') {
    // "I don't know" may be one of the options. Then it is picked, as when it is said.
    const i = matchSpoken(text, answer.options);
    const words = i < 0 ? [] : [answer.options[i].text, ...(answer.options[i].match ?? [])];
    return words.some((w) => detectIntent(w) === 'stuck') ? answerChoice(lesson, s, i) : giveHint(lesson, s);
  }
  if (intent === 'stuck') {
    // "لا أعرف" may be the answer itself. Then it is not a call for help.
    const known = markWords(lesson, s, text);
    if (known?.type !== 'right' && known?.type !== 'wrong') return giveHint(lesson, s);
    if (detectIntent(known.text) !== 'stuck') return giveHint(lesson, s);
  }
  if (answer.type !== 'choice') return answerTyped(lesson, s, text);
  const i = matchTyped(text, answer.options);
  return i >= 0 ? answerChoice(lesson, s, i) : reply(lesson, s, linesOf(lesson).notUnderstood, 'again');
}

/** What kind of spoken reply fits right now. */
export function expects(lesson: GuidedLesson, s: LessonState): Expect {
  if (s.phase === 'opening') return { type: 'choice', options: lesson.guided.opening.options };
  if (s.phase !== 'question') return { type: 'go_on' };
  const { answer } = currentStep(lesson, s);
  if (answer.type === 'choice') return { type: 'choice', options: answer.options };
  if (answer.type === 'text') {
    const q = currentQuestion(lesson, s);
    return { type: 'text', accept: answersOf(q), wrong: Object.keys(answer.replies ?? {}), lang: languageOf(lesson), prompt: q.key_in_prompt ? q.think_prompt : undefined };
  }
  return { type: answer.type };
}

/**
 * The child said something. `optionsShown`: the choices were on screen.
 * Anything unclear asks again and is not logged at all.
 */
export function answerSpoken(lesson: GuidedLesson, s: LessonState, text: string, optionsShown = true): LessonState {
  if (s.phase === 'done') return s;
  // Safety words and a paused lesson are handled in one place.
  if (s.phase === 'paused') return answerText(lesson, s, text);
  const expect = expects(lesson, s);
  const h = hear(text, expect, s.turn);
  if (h.type === 'safety') return answerText(lesson, s, text);
  if (h.type === 'repeat') return { ...s, turn: s.turn + 1 };
  if (h.type === 'go_on') return goOn(lesson, s);
  if (s.phase === 'won') return s;
  if (h.type === 'tell_me' && s.phase === 'question') return askForAnswer(lesson, s);
  if (s.phase === 'question' && isFeeling(lesson, s, text)) return kindly(lesson, s);
  if (s.phase === 'question' && s.offerStop && saysYes(text)) return giveHint(lesson, s);
  if (h.type === 'show_me' && s.phase === 'question') return showMe(lesson, s);
  if (h.type === 'stuck' && s.phase === 'question') return giveHint(lesson, s);
  // Every opening guess ends with "Not sure".
  if (h.type === 'stuck') return answerChoice(lesson, s, lesson.guided.opening.options.length - 1);

  if (h.type === 'choice' && expect.type === 'choice') {
    const next = answerChoice(lesson, s, h.index);
    const heard = expect.options[h.index].text;
    return understood(s, next, heard, !optionsShown);
  }
  if (h.type === 'number' || h.type === 'text') return understood(s, answerTyped(lesson, s, h.text), h.text, true);
  const L = linesOf(lesson);
  if (h.type === 'unsure' && h.guess) return reply(lesson, s, L.checkDraft, 'talk', { tapHelp: true, draft: h.guess });

  const misheard = s.misheard + 1;
  const kind = expect.type === 'go_on' ? 'choice' : expect.type;
  const tapHelp = s.tapHelp || kind === 'choice' || misheard > 1;
  return reply(lesson, s, kind !== 'choice' && misheard > 1 ? L.misheardAgain : L.misheard[kind], 'again', { misheard, tapHelp });
}

function understood(before: LessonState, next: LessonState, heard: string, spoken: boolean): LessonState {
  if (next.phase !== 'question') return { ...next, heard, log: spoken && next.index >= 0 ? logStep(next, () => ({ spoken: true })) : next.log };
  return { ...next, heard, undo: { log: before.log, hintLevel: before.hintLevel } };
}

/** "That's not what I said": takes the spoken answer back, as if it never happened. */
export function notWhatISaid(lesson: GuidedLesson, s: LessonState): LessonState {
  if (s.phase !== 'question' || !s.undo) return s;
  return reply(lesson, { ...s, ...s.undo }, linesOf(lesson).myMistake, 'again', { misheard: 1, tapHelp: true });
}

/** The microphone was open and nobody spoke. */
export function noReply(lesson: GuidedLesson, s: LessonState): LessonState {
  if (s.phase !== 'opening' && s.phase !== 'question') return s;
  return reply(lesson, s, linesOf(lesson).noReply, 'talk', { tapHelp: true });
}

/** The child pressed Continue after a win, or "Back to the lesson" after a pause. */
export function goOn(lesson: GuidedLesson, s: LessonState): LessonState {
  if (s.phase === 'paused') {
    const line = s.resumePhase === 'question' ? currentStep(lesson, s).say : s.resumePhase === 'opening' ? lesson.guided.opening.say : linesOf(lesson).carryOn;
    return reply(lesson, s, line, 'talk', { phase: s.resumePhase });
  }
  if (s.phase !== 'won') return s;
  const index = s.index + 1;
  const step = lesson.guided.steps[index];
  if (!step) return { ...s, phase: 'done', mood: 'cheer', turn: s.turn + 1 };
  return reply(lesson, s, step.say, 'talk', { phase: 'question', index, hintLevel: 0, board: boardFrom(step), tapHelp: false });
}

export interface Recap {
  alone: GuidedStep[];
  withHelp: GuidedStep[];
  hints: number;
  askedForAnswer: number;
}

export const solvedAlone = (row: StepLog) => row.solved && row.hints === 0 && row.wrongTries === 0;

export function recap(lesson: GuidedLesson, log: StepLog[]): Recap {
  const rows = lesson.guided.steps.map((step, i) => ({ step, row: log[i] })).filter(({ row }) => row.solved);
  const alone = ({ row }: { row: StepLog }) => solvedAlone(row);
  return {
    alone: rows.filter(alone).map(({ step }) => step),
    withHelp: rows.filter((r) => !alone(r)).map(({ step }) => step),
    hints: log.reduce((n, r) => n + r.hints, 0),
    askedForAnswer: log.reduce((n, r) => n + r.askedForAnswer, 0),
  };
}
