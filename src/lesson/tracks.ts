// Which lessons are for this child: by school system, subject and grade, and
// what each subject offers today. Pure functions, built on the learning path.
//
// National English and international English share a subject id but are
// different lessons, so lessons are always chosen by system as well as subject.

import { buildReview, planToday, type Spare, type TodayPlan } from './plan.ts';
import { openRun, type Progress } from './progress.ts';
import { languageOf, systemsOf, type GuidedLesson, type System } from './types.ts';

/**
 * Are lessons listed that are still waiting for a specialist (`review_needed`)?
 * True only because this is a test build for grown-ups. A build that children
 * use must set this to false.
 */
export const SHOW_UNREVIEWED: boolean = true;

export const isListed = (lesson: Pick<GuidedLesson, 'review_needed'>, showUnreviewed = SHOW_UNREVIEWED) => showUnreviewed || !lesson.review_needed;
export const needsReligionTeacher = (lesson: Pick<GuidedLesson, 'review_needed'>) => lesson.review_needed === 'religion_specialist';

/** What the plan needs to know about a child. */
export interface Learner {
  system: System;
  grade: number;
  /** In the order they are shown. */
  subjects: readonly string[];
  /** Set for children who take the math check. `startLevel` once it has an answer. */
  check?: { startLevel?: number };
}

/** Easier lessons from this many grades down are still offered, as in the quick check. */
const GRADES_DOWN = 2;
/** Where the math path starts while the check has no answer yet: the first ten lessons begin in Grade 4. */
const MATH_START = 4;

export const lessonsFor = (lessons: GuidedLesson[], system: System, subject: string): GuidedLesson[] =>
  lessons.filter((l) => l.subject === subject && systemsOf(l).includes(system) && isListed(l));

/** The lessons for one grade exactly, for looking through a year. */
export const lessonsInGrade = (lessons: GuidedLesson[], system: System, subject: string, grade: number) =>
  lessonsFor(lessons, system, subject).filter((l) => l.grade === grade);

const onMathPath = (child: Learner, subject: string) => subject === 'math' && child.check !== undefined;

/**
 * The lessons one subject can offer this child, in the order to play them. Never
 * above the child's grade. The math path climbs from easier work, because the
 * check says where to start. Everything else begins with the child's own grade.
 */
export function pathFor(lessons: GuidedLesson[], child: Learner, subject: string): GuidedLesson[] {
  const near = lessonsFor(lessons, child.system, subject).filter((l) => l.grade <= child.grade && l.grade >= child.grade - GRADES_DOWN);
  return onMathPath(child, subject) ? near : near.sort((a, b) => b.grade - a.grade);
}

export interface SubjectPlan {
  subject: string;
  /** `none`: no lesson for this grade is written yet. `done`: every lesson there is has been worked out. */
  status: 'next' | 'none' | 'done';
  plan: TodayPlan;
}

/** What one subject offers this child today. */
export function planSubject(lessons: GuidedLesson[], p: Progress, today: string, child: Learner, subject: string): SubjectPlan {
  const path = pathFor(lessons, child, subject);
  const math = onMathPath(child, subject);
  // A subject with nothing for this grade says so, instead of offering a younger child's lesson.
  const usable = math || path.some((l) => l.grade === child.grade) ? path : [];
  const plan = planToday(usable, p, today, {
    grade: child.grade,
    ...(math && { startLevel: Math.min(child.check?.startLevel ?? MATH_START, child.grade) }),
  });
  return { subject, status: plan.next ? 'next' : path.some((l) => l.grade === child.grade) ? 'done' : 'none', plan };
}

export const planDay = (lessons: GuidedLesson[], p: Progress, today: string, child: Learner): SubjectPlan[] =>
  child.subjects.map((s) => planSubject(lessons, p, today, child, s));

/** Two questions the next lesson needs, plus the older skills due that day (src/path/next.ts). */
const mostQuestions = (grade: number) => (grade <= 3 ? 3 : grade <= 5 ? 4 : 5);

/**
 * Today's warm-up. One sitting has one language, because Eko's voice, ears and
 * the reading direction all follow it. The rest come up once this one is done.
 * Subjects take turns, so a long list in one doesn't push out the others.
 */
export function warmUpFor(plans: SubjectPlan[], grade: number): Spare[] {
  const lists = plans.map(({ plan }) => plan.review).filter((r) => r.length > 0);
  if (lists.length === 0) return [];
  const lang = languageOf(lists[0][0].lesson);
  const same = lists.map((r) => r.filter((s) => languageOf(s.lesson) === lang));
  const turns = Math.max(...same.map((r) => r.length));
  return Array.from({ length: turns }, (_, i) => same.flatMap((r) => r[i] ?? []))
    .flat()
    .slice(0, mostQuestions(grade));
}

/** The warm-up as one short lesson. It keeps the draft tag if any of its questions carries one. */
export function buildWarmUp(spares: Spare[]): ReturnType<typeof buildReview> {
  const { lesson, from } = buildReview(spares);
  const { review_needed: _, ...rest } = lesson;
  const draft = spares.find((s) => needsReligionTeacher(s.lesson));
  return { from, lesson: draft ? { ...rest, review_needed: draft.lesson.review_needed } : rest };
}

/** What a class might be on right now: one lesson from each subject first, then the seconds. */
export function classTopics(lessons: GuidedLesson[], child: Learner, most = Infinity): GuidedLesson[] {
  const lists = child.subjects.map((s) => {
    const path = pathFor(lessons, child, s);
    // Math reaches one grade down, nearest the child's own first.
    return onMathPath(child, s) ? path.filter((l) => l.grade >= child.grade - 1).sort((a, b) => b.grade - a.grade) : path.filter((l) => l.grade === child.grade);
  });
  const turns = Math.max(0, ...lists.map((l) => l.length));
  const picked = Array.from({ length: turns }, (_, i) => lists.flatMap((l) => l[i] ?? []))
    .flat()
    .slice(0, most);
  return child.subjects.flatMap((s) => lessons.filter((l) => l.subject === s && picked.includes(l)));
}

/** How far a lesson is, for a list. */
export const stateOf = (p: Progress, lesson: GuidedLesson): 'open' | 'done' | null =>
  openRun(p, lesson) ? 'open' : p.lessons[lesson.id]?.finished.length ? 'done' : null;
