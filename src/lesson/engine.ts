// Plays a guided lesson with plain rules and no AI. Pure functions, so every
// path is testable without a phone. It shares the safety pause, the intent
// rules, the number reader and the leak guard with the live tutor brain.
//
// The answer key is on the device here, which is fine for a test build. Once
// lessons come from our server, grading moves there (docs/tutor/README.md).

import { detectIntent } from '../../supabase/functions/_shared/tutor/intent.ts';
import { checkLeak, normalizeText } from '../../supabase/functions/_shared/tutor/leak-filter.ts';
import { extractNumbers, mentionEquals, parseNumericKey } from '../../supabase/functions/_shared/tutor/numbers.ts';
import { detectSafety, pausedReply, safetyReply } from '../../supabase/functions/_shared/tutor/safety.ts';
import type { FractionBar, GuidedLesson, GuidedStep } from './types.ts';

export type Phase = 'opening' | 'question' | 'won' | 'paused' | 'done';
export type EngineMood = 'hello' | 'talk' | 'hint' | 'again' | 'cheer' | 'rest';

export interface StepLog {
  id: string;
  hints: number;
  wrongTries: number;
  askedForAnswer: number;
  solved: boolean;
}

export interface LessonState {
  phase: Phase;
  resumePhase: Phase;
  index: number;
  hintLevel: number;
  log: StepLog[];
  say: string;
  mood: EngineMood;
  bars: FractionBar[];
  /** Counts messages, so the screen knows to speak even if the words repeat. */
  turn: number;
  showHelplines: boolean;
}

const GREETING = "Hi, I'm Eko, your computer helper.";
const REFUSALS = [
  "You're closer than you think, so here's a clue instead.",
  'I think you can get this one. Bigger clue.',
  "Let's do it side by side.",
];
const OUT_OF_HINTS = "This one is tricky, and that's okay. Ask a grown-up to look at it with you, then have another go.";
const NOT_UNDERSTOOD = "I didn't get that. Try different words, or tap an answer.";
const NOT_UNDERSTOOD_TYPED = {
  fraction: "I didn't get that. Put your answer in the two boxes.",
  number: "I didn't get that. Put a number in the box.",
};
const SAFE_LINE = "Let's slow down. What is one small first step you could try?";

/** `greet` is for a child's very first time, so they hear that Eko is a computer. */
export function startLesson(lesson: GuidedLesson, greet = false): LessonState {
  const { opening, steps } = lesson.guided;
  return {
    phase: 'opening',
    resumePhase: 'opening',
    index: 0,
    hintLevel: 0,
    log: steps.map((s) => ({ id: s.id, hints: 0, wrongTries: 0, askedForAnswer: 0, solved: false })),
    say: greet ? `${GREETING} ${opening.say}` : opening.say,
    mood: 'hello',
    bars: opening.bars,
    turn: 1,
    showHelplines: false,
  };
}

/** Straight to the first question, with no opening guess. */
export function startReview(lesson: GuidedLesson, greet = false): LessonState {
  const s = goOn(lesson, { ...startLesson(lesson), phase: 'won', index: -1 });
  return greet ? { ...s, say: `${GREETING} ${s.say}` } : s;
}

/** Carries on from a saved spot. The step is asked again from the top. */
export function resumeLesson(
  lesson: GuidedLesson,
  saved: { phase: 'question' | 'won'; index: number; hintLevel: number; log: StepLog[] },
): LessonState {
  const { phase, index, hintLevel, log } = saved;
  const step = lesson.guided.steps[index];
  const won = phase === 'won';
  const s: LessonState = { ...startLesson(lesson), phase, index, hintLevel, log, bars: won ? (step.win_bars ?? step.bars) : step.bars };
  return reply(lesson, s, `Welcome back. ${won ? step.win : step.say}`, 'talk');
}

export const currentStep = (lesson: GuidedLesson, s: LessonState): GuidedStep => lesson.guided.steps[s.index];

/** The homework question on screen: the one this step answers, or the lesson's main one. */
export function currentQuestion(lesson: GuidedLesson, s: LessonState) {
  const answer = currentStep(lesson, s)?.answer;
  const id = answer && answer.type !== 'choice' ? answer.question_id : lesson.questions[0].id;
  const q = lesson.questions.find((x) => x.id === id);
  if (!q) throw new Error(`${lesson.id}: no question ${id}`);
  return q;
}

/** True if the line gives away a homework answer the child has not reached. */
function leaks(lesson: GuidedLesson, s: LessonState, line: string): boolean {
  const q = currentQuestion(lesson, s);
  const unsolved = lesson.guided.steps.some((step, i) => step.answer.type !== 'choice' && step.answer.question_id === q.id && !s.log[i].solved);
  return unsolved && checkLeak(line, q.answer_key).leaked;
}

function reply(lesson: GuidedLesson, s: LessonState, say: string, mood: EngineMood, change: Partial<LessonState> = {}): LessonState {
  const next = { ...s, showHelplines: false, ...change, mood, turn: s.turn + 1 };
  return { ...next, say: leaks(lesson, next, say) ? SAFE_LINE : say };
}

function logStep(s: LessonState, change: (row: StepLog) => Partial<StepLog>): StepLog[] {
  return s.log.map((row, i) => (i === s.index ? { ...row, ...change(row) } : row));
}

function giveHint(lesson: GuidedLesson, s: LessonState, lead = '', mood: EngineMood = 'hint'): LessonState {
  const step = currentStep(lesson, s);
  const level = Math.min(3, s.hintLevel + 1);
  const log = level > s.hintLevel ? logStep(s, (r) => ({ hints: r.hints + 1 })) : s.log;
  return reply(lesson, { ...s, log }, `${lead} ${step.hints[level - 1]}`.trim(), mood, { hintLevel: level });
}

export function askHint(lesson: GuidedLesson, s: LessonState): LessonState {
  return s.phase === 'question' ? giveHint(lesson, s) : s;
}

export function askForAnswer(lesson: GuidedLesson, s: LessonState): LessonState {
  if (s.phase !== 'question') return s;
  const log = logStep(s, (r) => ({ askedForAnswer: r.askedForAnswer + 1 }));
  return giveHint(lesson, { ...s, log }, REFUSALS[Math.min(s.hintLevel, 2)]);
}

function wrong(lesson: GuidedLesson, s: LessonState, targeted?: string): LessonState {
  const counted = { ...s, log: logStep(s, (r) => ({ wrongTries: r.wrongTries + 1 })) };
  if (targeted) return reply(lesson, counted, targeted, 'again');
  if (s.hintLevel >= 3) return reply(lesson, counted, OUT_OF_HINTS, 'again');
  return giveHint(lesson, counted, s.hintLevel === 0 ? 'Not quite.' : 'Not that one.', 'again');
}

function right(lesson: GuidedLesson, s: LessonState): LessonState {
  const step = currentStep(lesson, s);
  const log = logStep(s, () => ({ solved: true }));
  return reply(lesson, { ...s, log }, step.win, 'cheer', { phase: 'won', bars: step.win_bars ?? step.bars });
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

function answerTyped(lesson: GuidedLesson, s: LessonState, text: string): LessonState {
  const { answer } = currentStep(lesson, s);
  if (answer.type === 'choice') return s;
  const key = parseNumericKey(currentQuestion(lesson, s).answer_key);
  const mentions = extractNumbers(text);
  if (key === null || mentions.length === 0) return reply(lesson, s, NOT_UNDERSTOOD_TYPED[answer.type], 'again');
  // The last number is the answer: "8/12 and 3/12 so 11/12".
  const last = mentions[mentions.length - 1];
  if (mentionEquals(last, key)) return right(lesson, s);
  const known = Object.entries(answer.replies ?? {}).find(([value]) => {
    const n = parseNumericKey(value);
    return n !== null && mentionEquals(last, n);
  });
  return wrong(lesson, s, known?.[1]);
}

/** Longest match wins, so "not the same size" beats "same". */
function matchOption(text: string, options: { text: string; match?: string[] }[]): number {
  const clean = (t: string) => ` ${normalizeText(t.replace(/['’]/g, ''))} `;
  const heard = clean(text);
  let best = -1;
  let length = 0;
  options.forEach((option, i) => {
    for (const phrase of [option.text, ...(option.match ?? [])]) {
      const p = clean(phrase);
      if (heard.includes(p) && p.length > length) {
        best = i;
        length = p.length;
      }
    }
  });
  return best;
}

/** The child typed something. Safety is always checked first. */
export function answerText(lesson: GuidedLesson, s: LessonState, text: string): LessonState {
  if (!text.trim() || s.phase === 'done') return s;

  // The words are never kept or shown again. The empty message argument skips
  // the script's "a safety reviewer will read this" line, which is not true in
  // a test build with no reviewer.
  const flag = detectSafety(text, s.turn);
  if (flag) {
    return reply(lesson, s, safetyReply(flag, lesson.grade, 'en', ''), 'rest', {
      phase: 'paused',
      resumePhase: s.phase === 'paused' ? s.resumePhase : s.phase,
      showHelplines: flag.urgency === 'urgent',
    });
  }
  if (s.phase === 'paused') {
    return reply(lesson, s, pausedReply(lesson.grade, 'en', ''), 'rest', { showHelplines: s.showHelplines });
  }
  if (s.phase === 'opening') {
    const i = matchOption(text, lesson.guided.opening.options);
    return i >= 0 ? answerChoice(lesson, s, i) : reply(lesson, s, NOT_UNDERSTOOD, 'again');
  }
  if (s.phase !== 'question') return s;

  const intent = detectIntent(text);
  if (intent === 'answer_request') return askForAnswer(lesson, s);
  if (intent === 'stuck') return giveHint(lesson, s);

  const { answer } = currentStep(lesson, s);
  if (answer.type !== 'choice') return answerTyped(lesson, s, text);
  const i = matchOption(text, answer.options);
  return i >= 0 ? answerChoice(lesson, s, i) : reply(lesson, s, NOT_UNDERSTOOD, 'again');
}

/** The child pressed Continue after a win, or "Back to the lesson" after a pause. */
export function goOn(lesson: GuidedLesson, s: LessonState): LessonState {
  if (s.phase === 'paused') {
    const line = s.resumePhase === 'question' ? currentStep(lesson, s).say : s.resumePhase === 'opening' ? lesson.guided.opening.say : "Okay. Let's carry on.";
    return reply(lesson, s, line, 'talk', { phase: s.resumePhase });
  }
  if (s.phase !== 'won') return s;
  const index = s.index + 1;
  const step = lesson.guided.steps[index];
  if (!step) return { ...s, phase: 'done', mood: 'cheer', turn: s.turn + 1 };
  return reply(lesson, s, step.say, 'talk', { phase: 'question', index, hintLevel: 0, bars: step.bars });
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
