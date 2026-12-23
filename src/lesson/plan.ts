// Decides what the Today screen offers: the next lesson, and a few questions
// from older lessons. Kept in one place because the learning path design will
// replace these simple rules.

import { solvedAlone } from './engine.ts';
import { freshReviews, openRun, type LessonProgress, type Progress } from './progress.ts';
import type { GuidedLesson, GuidedStep } from './types.ts';

/** Days until a lesson comes back. The gap grows with each new question solved alone. */
const GAPS = [2, 7, 21, 60];
const REVIEW_SIZE = 3;
const DAY_MS = 86_400_000;

export interface TodayPlan {
  /** The lesson to carry on, or else the first one not finished yet. */
  next?: GuidedLesson;
  finishedToday: boolean;
  /** Lessons due for a spare question, the longest overdue first. */
  review: GuidedLesson[];
}

/** Days left until the review. Zero or less means it is due. */
function daysLeft(row: LessonProgress, today: string): number {
  const last = [row.finished.at(-1)!.on, row.reviews.at(-1)?.on ?? ''].sort().at(-1)!;
  const fresh = freshReviews(row);
  const streak = fresh.length - 1 - fresh.findLastIndex((r) => !solvedAlone(r.log[0]));
  const gap = GAPS[Math.min(streak, GAPS.length - 1)];
  return gap - (Date.parse(today) - Date.parse(last)) / DAY_MS;
}

export function planToday(lessons: GuidedLesson[], p: Progress, today: string): TodayPlan {
  const finished = (l: GuidedLesson) => !!p.lessons[l.id]?.finished.length;
  const open = lessons
    .flatMap((lesson) => {
      const run = openRun(p, lesson);
      return run ? [{ lesson, on: run.on }] : [];
    })
    .sort((a, b) => b.on.localeCompare(a.on));
  return {
    next: open[0]?.lesson ?? lessons.find((l) => !finished(l)),
    finishedToday: lessons.some((l) => p.lessons[l.id]?.finished.some((r) => r.on === today)),
    review: lessons
      .filter((l) => finished(l) && l.guided.reviews.length > 0)
      .map((lesson) => ({ lesson, left: daysLeft(p.lessons[lesson.id], today) }))
      .filter(({ left }) => left <= 0)
      .sort((a, b) => a.left - b.left)
      .slice(0, REVIEW_SIZE)
      .map(({ lesson }) => lesson),
  };
}

/** The spare question after the one asked last time. */
function nextSpare(lesson: GuidedLesson, p: Progress): GuidedStep {
  const { reviews } = lesson.guided;
  const last = p.lessons[lesson.id]?.reviews.at(-1)?.log[0].id;
  return reviews[(reviews.findIndex((r) => r.id === last) + 1) % reviews.length];
}

/** Packs one spare question from each lesson into a short lesson of its own. */
export function buildReview(lessons: GuidedLesson[], p: Progress): { lesson: GuidedLesson; from: string[] } {
  const parts = lessons.map((lesson) => ({ lesson, step: nextSpare(lesson, p) }));
  const steps = parts.map(({ lesson, step: { answer, ...step } }): GuidedStep => ({
    ...step,
    answer: answer.type === 'choice' ? answer : { ...answer, question_id: `${lesson.id}/${answer.question_id}` },
  }));
  return {
    // Which lesson each step came from.
    from: lessons.map((l) => l.id),
    lesson: {
      ...lessons[0],
      id: 'review',
      grade: Math.max(...lessons.map((l) => l.grade)),
      questions: lessons.flatMap((l) => l.guided.review_questions.map((q) => ({ ...q, id: `${l.id}/${q.id}` }))),
      guided: { ...lessons[0].guided, steps, reviews: [], review_questions: [] },
    },
  };
}
