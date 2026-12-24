// Joins the lessons and saved progress to the learning path (src/path/), and
// packs what it picks into what the Today screen shows.

import { planSession, type MainReason } from '../path/next.ts';
import { daysBetween, kindOf, RULES, skillsFrom, type Skill, type Try } from '../path/skills.ts';
import type { StepLog } from './engine.ts';
import { freshReviews, openRun, type Progress } from './progress.ts';
import type { GuidedLesson, GuidedStep } from './types.ts';

/** One spare question, and the lesson it belongs to. */
export interface Spare {
  lesson: GuidedLesson;
  step: GuidedStep;
}

export interface TodayPlan {
  next?: GuidedLesson;
  /** `helps_with`: it teaches something the lesson in `helpsWith` needs. */
  reason?: MainReason | 'helps_with';
  helpsWith?: GuidedLesson;
  finishedToday: boolean;
  /** Spare questions to ask today: gaps the next lesson needs first, then older skills. */
  review: Spare[];
  /** In a parent's words: where more of the same isn't helping. */
  askForHelp: string[];
}

/** Everything the log shows about each skill. Replays and repeated questions are left out. */
export function skillsOf(lessons: GuidedLesson[], p: Progress): Map<string, Skill> {
  const toTry = (steps: GuidedStep[], row: StepLog, on: string): Try[] => {
    const step = steps.find((s) => s.id === row.id);
    return step?.skill ? [{ skill: step.skill, on, kind: kindOf(row), pickOne: step.answer.type === 'choice' && !row.spoken }] : [];
  };
  const rows = lessons.flatMap((l) => (p.lessons[l.id] ? [{ guided: l.guided, row: p.lessons[l.id] }] : []));
  return skillsFrom([
    // Spare questions come before the day's lesson.
    ...rows.flatMap(({ guided, row }) => freshReviews(row).flatMap((r) => toTry(guided.reviews, r.log[0], r.on))),
    ...rows.flatMap(({ guided, row }) => {
      const first = row.finished[0] ?? row.open;
      return first ? first.log.flatMap((r) => toTry(guided.steps, r, first.on)) : [];
    }),
  ]);
}

/**
 * The spare question to ask for a skill today. New ones first. Once they are all
 * seen, one comes back after a rest: good practice, though it proves nothing.
 */
function spareFor(skill: string, lessons: GuidedLesson[], p: Progress, today: string): Spare | undefined {
  const spares = lessons.flatMap((lesson) => {
    const seen = p.lessons[lesson.id]?.reviews ?? [];
    return lesson.guided.reviews
      .filter((step) => step.skill === skill)
      .map((step) => ({ spare: { lesson, step }, days: seen.filter((r) => r.log[0].id === step.id).map((r) => r.on) }));
  });
  const unseen = spares.find((s) => s.days.length === 0);
  if (unseen) return unseen.spare;
  if (!spares.length) return undefined;
  const [oldest] = [...spares].sort((a, b) => a.days.at(-1)!.localeCompare(b.days.at(-1)!));
  const days = spares.flatMap((s) => s.days).sort();
  const rest = RULES.checkAfter[Math.min(days.length, RULES.checkAfter.length - 1)];
  return daysBetween(days.at(-1)!, today) >= rest ? oldest.spare : undefined;
}

/** The child's grade, and the starting point if the quick check has one. */
export interface PlanFor {
  grade: number;
  startLevel?: number;
}

export function planToday(lessons: GuidedLesson[], p: Progress, today: string, { grade, startLevel }: PlanFor): TodayPlan {
  const find = (id: string | undefined) => lessons.find((l) => l.id === id);
  const spares = new Map(
    [...new Set(lessons.flatMap((l) => l.skills))].flatMap((skill) => {
      const spare = spareFor(skill, lessons, p, today);
      return spare ? [[skill, spare] as const] : [];
    }),
  );
  const [open] = lessons
    .flatMap((l) => {
      const run = openRun(p, l);
      return run ? [{ lessonId: l.id, on: run.on }] : [];
    })
    .sort((a, b) => b.on.localeCompare(a.on));

  const plan = planSession({
    lessons,
    skills: skillsOf(lessons, p),
    finished: new Set(lessons.filter((l) => p.lessons[l.id]?.finished.length).map((l) => l.id)),
    open,
    classLesson: p.classLesson,
    askable: new Set(spares.keys()),
    grade,
    startLevel,
    today,
  });

  const main = find(plan.main?.lessonId);
  const first = find(plan.repairs.find((r) => r.with === 'lesson')?.lessonId);
  const ask = [...plan.repairs.filter((r) => r.with === 'question').map((r) => r.skill), ...plan.warmUp];
  return {
    next: first ?? main,
    reason: first ? 'helps_with' : plan.main?.reason,
    helpsWith: first && main,
    finishedToday: lessons.some((l) => p.lessons[l.id]?.finished.some((r) => r.on === today)),
    review: ask.map((skill) => spares.get(skill)!),
    askForHelp: plan.askForHelp.flatMap((skill) => {
      const steps = lessons.flatMap((l) => [...l.guided.reviews, ...l.guided.steps]);
      return steps.find((s) => s.skill === skill)?.practise ?? [];
    }),
  };
}

/** Packs the spare questions into a short lesson of their own. */
export function buildReview(spares: Spare[]): { lesson: GuidedLesson; from: string[] } {
  const steps = spares.map(({ lesson, step: { answer, ...step } }): GuidedStep => ({
    // Its own example if it has one, or else the lesson's shared one.
    worked_example: lesson.guided.worked_example,
    ...step,
    answer: answer.type === 'choice' ? answer : { ...answer, question_id: `${lesson.id}/${answer.question_id}` },
  }));
  const lessons = [...new Set(spares.map((s) => s.lesson))];
  return {
    // Which lesson each step came from.
    from: spares.map((s) => s.lesson.id),
    lesson: {
      ...lessons[0],
      id: 'review',
      grade: Math.max(...lessons.map((l) => l.grade)),
      questions: lessons.flatMap((l) => l.guided.review_questions.map((q) => ({ ...q, id: `${l.id}/${q.id}` }))),
      guided: { ...lessons[0].guided, steps, reviews: [], review_questions: [] },
    },
  };
}
