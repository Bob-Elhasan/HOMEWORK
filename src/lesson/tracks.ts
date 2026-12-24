// Which lessons are for this child: by school system, subject and grade, and
// what each subject offers today. Pure functions, built on the learning path.
//
// National English and international English share a subject id but are
// different lessons, so lessons are always chosen by system as well as subject.

import { isReligion } from '../catalog/catalog.ts';
import { THIS_BUILD, type Build } from '../lib/build.ts';
import { knownFingerprint } from './fingerprint.ts';
import { HOLDS, isHeld, type Holds } from './held.ts';
import { planToday, type Spare, type TodayPlan } from './plan.ts';
import { openRun, type Progress } from './progress.ts';
import { languageOf, systemsOf, type GuidedLesson, type System } from './types.ts';

const isReligionLesson = (l: GuidedLesson) => isReligion(l.subject) || needsReligionTeacher(l);

/**
 * A teacher has read this exact lesson and signed it: it is published, the
 * signature has a name and a date, and not a word has changed since. A religion
 * lesson needs a specialist's signature. Anything short of that is a draft.
 */
export function isSigned(lesson: GuidedLesson): boolean {
  const { status, teacher_review: by } = lesson;
  if (status !== 'published' || !by?.reviewer?.trim() || !by.date?.trim() || !by.fingerprint) return false;
  if (isReligionLesson(lesson) && by.role !== 'religion_specialist') return false;
  return by.fingerprint === knownFingerprint(lesson);
}

/**
 * May this lesson be shown at all? One on hold never is. A signed one is, in
 * every build. A draft is shown only in the test build, and a religion draft
 * only if that is switched on as well.
 */
export function isListed(lesson: GuidedLesson, build: Build = THIS_BUILD, holds: Holds = HOLDS): boolean {
  if (isHeld(lesson, holds)) return false;
  if (isSigned(lesson)) return true;
  return build.test && (build.religionDrafts || !isReligionLesson(lesson));
}
/** For good: it says who has to read the lesson, before it is signed and after. */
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

/** Easier lessons from this many grades down are still offered, as in the quick check. Never in religion. */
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
 * Religion is never adapted: the child's own grade and nothing else.
 */
export function pathFor(lessons: GuidedLesson[], child: Learner, subject: string): GuidedLesson[] {
  const down = isReligion(subject) ? 0 : GRADES_DOWN;
  const near = lessonsFor(lessons, child.system, subject).filter((l) => l.grade <= child.grade && l.grade >= child.grade - down);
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
  const planned = planToday(usable, p, today, {
    grade: child.grade,
    ...(math && { startLevel: Math.min(child.check?.startLevel ?? MATH_START, child.grade) }),
  });
  // No spare questions either, so religion never joins a warm-up or a mixed review.
  const plan = isReligion(subject) ? { ...planned, review: [], askForHelp: [] } : planned;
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
