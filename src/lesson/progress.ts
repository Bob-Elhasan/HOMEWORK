// What the phone remembers: how far a child got, and how each step went.
// Pure functions. Storage lives in progress-store.ts.
//
// Only step counts and days are kept. Nothing a child says or types is saved, and a
// safety pause leaves no trace: it is saved as the step the child was on, so a
// parent sees an ordinary short session (docs/safety/distress-script.md, 5).

import { recap, solvedAlone, type LessonState, type Recap, type StepLog } from './engine.ts';
import { kindOf } from '../path/skills.ts';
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
  /** Spare questions answered later, oldest first. Each log has one row, named after the question. */
  reviews: SavedRun[];
}

export interface Progress {
  version: 1;
  lessons: Record<string, LessonProgress>;
  /** The lesson that matches what the class is on, if a parent said. */
  classLesson?: string;
}

export const EMPTY: Progress = { version: 1, lessons: {} };

/** True until a child has done something that was saved. */
export const isNewHere = (p: Progress) => Object.keys(p.lessons).length === 0;
/** The first run plus this many recent ones are kept. */
const RECENT_RUNS = 9;
const RECENT_REVIEWS = 20;

const at = (p: Progress, id: string): LessonProgress => p.lessons[id] ?? { finished: [], reviews: [] };
const put = (p: Progress, id: string, row: LessonProgress): Progress => ({ ...p, lessons: { ...p.lessons, [id]: row } });

/** Saves where the child is. Call it after every change. */
export function record(p: Progress, lessonId: string, s: LessonState, today: string): Progress {
  const row = at(p, lessonId);
  if (s.phase === 'done') {
    const [first, ...rest] = [...row.finished, { on: today, log: s.log }];
    return put(p, lessonId, { finished: [first, ...rest.slice(-RECENT_RUNS)], reviews: row.reviews });
  }
  const phase = s.phase === 'paused' ? s.resumePhase : s.phase;
  // Nothing worth keeping before the first question.
  if ((phase !== 'question' && phase !== 'won') || s.index < 0) return p;
  return put(p, lessonId, { ...row, open: { on: today, log: s.log, phase, index: s.index, hintLevel: s.hintLevel } });
}

export function dropOpen(p: Progress, lessonId: string): Progress {
  const { finished, reviews } = at(p, lessonId);
  return put(p, lessonId, { finished, reviews });
}

export function setClassLesson(p: Progress, lessonId: string | undefined): Progress {
  const { classLesson: _, ...rest } = p;
  return lessonId ? { ...rest, classLesson: lessonId } : rest;
}

/** Saves one spare question: solved, or not solved after every hint. Stopping earlier says nothing. */
export function recordReview(p: Progress, lessonId: string, row: StepLog, today: string): Progress {
  const old = at(p, lessonId);
  if (kindOf(row) === 'open') return p;
  return put(p, lessonId, { ...old, reviews: [...old.reviews, { on: today, log: [row] }].slice(-RECENT_REVIEWS) });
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
      ? { id: r.id, hints: r.hints, wrongTries: r.wrongTries, askedForAnswer: r.askedForAnswer, solved: r.solved, ...(r.spoken === true && { spoken: true as const }) }
      : undefined,
  );
  return rows.every((r) => r !== undefined) ? rows : undefined;
}

function readRun(v: unknown): SavedRun | undefined {
  if (!isRecord(v) || typeof v.on !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v.on)) return undefined;
  const log = readLog(v.log);
  return log && { on: v.on, log };
}

const readRuns = (v: unknown): SavedRun[] => (Array.isArray(v) ? v : []).map(readRun).filter((r) => r !== undefined);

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
    const finished = readRuns(row.finished);
    const reviews = readRuns(row.reviews).filter((r) => r.log.length === 1);
    const open = readOpen(row.open);
    lessons[id] = open ? { open, finished, reviews } : { finished, reviews };
  }
  const all: Progress = { version: 1, lessons };
  return typeof data.classLesson === 'string' ? setClassLesson(all, data.classLesson) : all;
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
  /** Spare questions answered on later days. */
  reviews: { total: number; alone: number };
  practise: string[];
}

export interface ParentSummary {
  /** Most recent first. */
  lessons: LessonSummary[];
  /** Warm-up questions on lessons not started yet, which have no row of their own. */
  warmUps: { total: number; alone: number };
  finished: number;
  alone: number;
  solved: number;
  hints: number;
  practise: string[];
}

/** Spare questions seen for the first time. A repeat is practice, and proves nothing. */
export const freshReviews = ({ reviews }: LessonProgress): SavedRun[] =>
  reviews.filter((r, i) => reviews.findIndex((x) => x.log[0].id === r.log[0].id) === i);

/** A later review is fresher news than the lesson itself. */
function toPractise(lesson: GuidedLesson, r: Recap, last?: SavedRun): string[] {
  if (!last) return r.withHelp.map((s) => s.practise);
  const asked = lesson.guided.reviews.find((s) => s.id === last.log[0].id);
  return solvedAlone(last.log[0]) || !asked ? [] : [asked.practise];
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
      const { reviews } = at(p, lesson.id);
      const fresh = freshReviews(at(p, lesson.id));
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
          reviews: { total: fresh.length, alone: fresh.filter((x) => solvedAlone(x.log[0])).length },
          practise: toPractise(lesson, r, reviews.at(-1)),
        },
      ];
    })
    .sort((a, b) => b.on.localeCompare(a.on));
  const sum = (f: (l: LessonSummary) => number) => lessons.reduce((n, l) => n + f(l), 0);
  const early = all.filter((l) => !lessons.some((x) => x.lesson === l)).flatMap((l) => freshReviews(at(p, l.id)));
  return {
    lessons,
    warmUps: { total: early.length, alone: early.filter((x) => solvedAlone(x.log[0])).length },
    finished: lessons.filter((l) => l.finished).length,
    alone: sum((l) => l.recap.alone.length),
    solved: sum((l) => l.solved),
    hints: sum((l) => l.recap.hints),
    practise: [...new Set(lessons.flatMap((l) => l.practise))],
  };
}
