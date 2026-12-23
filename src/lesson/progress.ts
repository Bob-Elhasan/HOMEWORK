// What the phone remembers: how far a child got, and how each step went.
// Pure functions. Storage lives in progress-store.ts.
//
// Only step counts and days are kept. Nothing a child types is saved, and a
// safety pause leaves no trace: it is saved as the step the child was on, so a
// parent sees an ordinary short session (docs/safety/distress-script.md, 5).

import { recap, type LessonState, type Recap, type StepLog } from './engine.ts';
import type { GuidedLesson } from './types.ts';

export interface SavedRun {
  /** The day, never the time. */
  on: string;
  log: StepLog[];
}

export interface OpenRun extends SavedRun {
  phase: 'question' | 'won';
  index: number;
  hintLevel: number;
}

export interface LessonProgress {
  open?: OpenRun;
  /** Oldest first. */
  finished: SavedRun[];
}

export interface Progress {
  version: 1;
  lessons: Record<string, LessonProgress>;
}

export const EMPTY: Progress = { version: 1, lessons: {} };
/** The first run plus this many recent ones are kept. */
const RECENT_RUNS = 9;

const at = (p: Progress, id: string): LessonProgress => p.lessons[id] ?? { finished: [] };
const put = (p: Progress, id: string, row: LessonProgress): Progress => ({ ...p, lessons: { ...p.lessons, [id]: row } });

/** Saves where the child is. Call it after every change. */
export function record(p: Progress, lessonId: string, s: LessonState, today: string): Progress {
  const row = at(p, lessonId);
  if (s.phase === 'done') {
    const [first, ...rest] = [...row.finished, { on: today, log: s.log }];
    return put(p, lessonId, { finished: [first, ...rest.slice(-RECENT_RUNS)] });
  }
  const phase = s.phase === 'paused' ? s.resumePhase : s.phase;
  // Nothing worth keeping before the first question.
  if ((phase !== 'question' && phase !== 'won') || s.index < 0) return p;
  return put(p, lessonId, { ...row, open: { on: today, log: s.log, phase, index: s.index, hintLevel: s.hintLevel } });
}

export function dropOpen(p: Progress, lessonId: string): Progress {
  return put(p, lessonId, { finished: at(p, lessonId).finished });
}

/** The run to carry on, or undefined if there is none or the lesson has changed since. */
export function openRun(p: Progress, lesson: GuidedLesson): OpenRun | undefined {
  const { open } = at(p, lesson.id);
  return open && fits(lesson, open) && open.index < lesson.guided.steps.length ? open : undefined;
}

const fits = (lesson: GuidedLesson, run: SavedRun) =>
  run.log.length === lesson.guided.steps.length && lesson.guided.steps.every((s, i) => s.id === run.log[i].id);

const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function readLog(v: unknown): StepLog[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const rows = v.map((r) =>
    isRecord(r) && typeof r.id === 'string' && count(r.hints) && count(r.wrongTries) && count(r.askedForAnswer) && typeof r.solved === 'boolean'
      ? { id: r.id, hints: r.hints, wrongTries: r.wrongTries, askedForAnswer: r.askedForAnswer, solved: r.solved }
      : undefined,
  );
  return rows.every((r) => r !== undefined) ? rows : undefined;
}

function readRun(v: unknown): SavedRun | undefined {
  if (!isRecord(v) || typeof v.on !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v.on)) return undefined;
  const log = readLog(v.log);
  return log && { on: v.on, log };
}

function readOpen(v: unknown): OpenRun | undefined {
  const run = readRun(v);
  if (!run || !isRecord(v) || (v.phase !== 'question' && v.phase !== 'won') || !count(v.index) || !count(v.hintLevel) || v.hintLevel > 3) return undefined;
  const { phase, index, hintLevel } = v;
  // Every step before this one is solved, and this one only if it was won.
  if (!run.log[index] || !run.log.every((r, i) => r.solved === (i < index || (i === index && phase === 'won')))) return undefined;
  return { ...run, phase, index, hintLevel };
}

/** Reads a saved file. Damaged parts are dropped, so a bad save can never block a lesson. */
export function parseProgress(text: string | null): Progress {
  let data: unknown;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    return EMPTY;
  }
  if (!isRecord(data) || data.version !== 1 || !isRecord(data.lessons)) return EMPTY;
  const lessons: Record<string, LessonProgress> = {};
  for (const [id, row] of Object.entries(data.lessons)) {
    if (!isRecord(row)) continue;
    const finished = (Array.isArray(row.finished) ? row.finished : []).map(readRun).filter((r) => r !== undefined);
    const open = readOpen(row.open);
    lessons[id] = open ? { open, finished } : { finished };
  }
  return { version: 1, lessons };
}

export interface LessonSummary {
  lesson: GuidedLesson;
  finished: boolean;
  /** Finished before, and part way through another go. */
  again: boolean;
  on: string;
  /** The latest finished run, or the open one if none is finished. */
  recap: Recap;
  solved: number;
  total: number;
  /** Steps done alone on the very first run, when there has been more than one. */
  firstAlone?: number;
}

export interface ParentSummary {
  /** Most recent first. */
  lessons: LessonSummary[];
  finished: number;
  alone: number;
  solved: number;
  hints: number;
  practise: string[];
}

/** Built only from logged steps: what was done alone, what needed help. */
export function parentSummary(all: GuidedLesson[], p: Progress): ParentSummary {
  const lessons = all
    .flatMap((lesson): LessonSummary[] => {
      const runs = at(p, lesson.id).finished.filter((r) => fits(lesson, r));
      const open = openRun(p, lesson);
      const run = runs.at(-1) ?? open;
      if (!run) return [];
      const r = recap(lesson, run.log);
      return [
        {
          lesson,
          finished: runs.length > 0,
          again: runs.length > 0 && !!open,
          on: run.on,
          recap: r,
          solved: r.alone.length + r.withHelp.length,
          total: lesson.guided.steps.length,
          firstAlone: runs.length > 1 ? recap(lesson, runs[0].log).alone.length : undefined,
        },
      ];
    })
    .sort((a, b) => b.on.localeCompare(a.on));
  const sum = (f: (l: LessonSummary) => number) => lessons.reduce((n, l) => n + f(l), 0);
  return {
    lessons,
    finished: lessons.filter((l) => l.finished).length,
    alone: sum((l) => l.recap.alone.length),
    solved: sum((l) => l.solved),
    hints: sum((l) => l.recap.hints),
    practise: [...new Set(lessons.flatMap((l) => l.recap.withHelp.map((s) => s.practise)))],
  };
}
