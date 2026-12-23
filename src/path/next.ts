// Picks what a child does next, and says why.
// Rules: docs/design/learning-paths.md, section 6. Pure functions.

import { daysBetween, isSolid, NEW, type Skill } from './skills.ts';

/** How long a half-finished lesson waits before the path moves on. */
const CARRY_ON_DAYS = 7;
/** Most skills repaired before the main lesson, so class work keeps its place. */
const MAX_REPAIRS = 2;

export interface PathLesson {
  id: string;
  grade: number;
  /** Skills it teaches. */
  skills: string[];
  /** Skills it relies on, from earlier lessons. */
  needs: string[];
}

export interface PathInput {
  /** In path order. */
  lessons: PathLesson[];
  skills: Map<string, Skill>;
  finished: Set<string>;
  /** A lesson stopped part way, and the day. */
  open?: { lessonId: string; on: string };
  /** What the class is on, if the family said. */
  classLesson?: string;
  /** Spare questions this child has never seen, per skill. */
  fresh: Map<string, number>;
  grade: number;
  today: string;
}

/** Each reason can be told to a parent in one sentence. */
export type MainReason = 'carry_on' | 'class_topic' | 'next_on_path';
export type RepairReason = 'still_learning' | 'slipped' | 'not_seen_yet';

/** One fresh question if there is one, else the lesson that teaches the skill. */
export interface Repair {
  skill: string;
  reason: RepairReason;
  with: 'question' | 'lesson';
  lessonId?: string;
}

export interface Plan {
  /** Skills to check with one fresh question each. */
  warmUp: string[];
  repairs: Repair[];
  main?: { lessonId: string; reason: MainReason };
  /** Every skill in the main lesson is already solid: offer to move on. Never skip silently. */
  mayMoveOn: boolean;
  /** Skills where repeating isn't working. Suggest a grown-up or teacher. */
  askForHelp: string[];
}

const warmUps = (grade: number) => (grade <= 3 ? 1 : grade <= 5 ? 2 : 3);

function pickMain(input: PathInput): Plan['main'] {
  const { lessons, open, classLesson, finished, skills, today } = input;
  const known = (id: string | undefined) => lessons.some((l) => l.id === id);
  if (open && known(open.lessonId) && daysBetween(open.on, today) <= CARRY_ON_DAYS) {
    return { lessonId: open.lessonId, reason: 'carry_on' };
  }
  if (classLesson && known(classLesson) && !finished.has(classLesson)) return { lessonId: classLesson, reason: 'class_topic' };
  const left = lessons.filter((l) => !finished.has(l.id));
  // A need counts as missing only when we have seen the child struggle with it.
  const ready = left.find((l) => l.needs.every((n) => !skills.has(n) || isSolid(skills.get(n))));
  const next = ready ?? left[0];
  return next && { lessonId: next.id, reason: 'next_on_path' };
}

function repairsFor(main: PathLesson, input: PathInput): Repair[] {
  const { lessons, skills, fresh, finished } = input;
  return main.needs
    .flatMap((skill): Repair[] => {
      const { state, stuck } = skills.get(skill) ?? NEW;
      if (state === 'can_do' || state === 'stayed' || stuck) return [];
      const reason = state === 'slipped' ? 'slipped' : state === 'learning' ? 'still_learning' : 'not_seen_yet';
      if ((fresh.get(skill) ?? 0) > 0) return [{ skill, reason, with: 'question' }];
      const teacher = lessons.find((l) => l.id !== main.id && l.skills.includes(skill));
      // Nothing to repair it with, or a skill we never saw in a lesson they finished: carry on.
      if (!teacher || (state === 'new' && finished.has(teacher.id))) return [];
      return [{ skill, reason, with: 'lesson', lessonId: teacher.id }];
    })
    .slice(0, MAX_REPAIRS);
}

export function planSession(input: PathInput): Plan {
  const { lessons, skills, fresh, today, grade } = input;
  const main = pickMain(input);
  const lesson = lessons.find((l) => l.id === main?.lessonId);
  // Someone part way through a lesson goes straight back to it.
  const repairs = lesson && main?.reason !== 'carry_on' ? repairsFor(lesson, input) : [];
  const repaired = new Set(repairs.map((r) => r.skill));

  const warmUp = [...skills]
    .filter(([id, s]) => s.due !== undefined && s.due <= today && !repaired.has(id) && (fresh.get(id) ?? 0) > 0)
    // Slipped first, then whichever has waited longest.
    .sort(([, a], [, b]) => Number(b.state === 'slipped') - Number(a.state === 'slipped') || a.due!.localeCompare(b.due!))
    .slice(0, warmUps(grade))
    .map(([id]) => id);

  return {
    warmUp,
    repairs,
    main,
    mayMoveOn: main?.reason !== 'carry_on' && !!lesson && lesson.skills.length > 0 && lesson.skills.every((s) => isSolid(skills.get(s))),
    askForHelp: [...skills].filter(([, s]) => s.stuck).map(([id]) => id),
  };
}
