// Picks what a child does next, and says why.
// Rules: docs/design/learning-paths.md, section 6. Pure functions.

import { daysBetween, type Skill } from './skills.ts';

/** How long a half-finished lesson waits before the path moves on. */
const CARRY_ON_DAYS = 7;
/** Most skills repaired before the main lesson, so class work keeps its place. */
const MAX_REPAIRS = 2;

export interface PathLesson {
  id: string;
  /** Skills it teaches or uses. */
  skills: string[];
  /** Skills it relies on, from earlier lessons. */
  needs: string[];
  grade: number;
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
  /** Skills with a spare question to ask today. */
  askable: Set<string>;
  grade: number;
  /** The grade of work the quick check found. Easier lessons wait until later. */
  startLevel?: number;
  today: string;
}

/** Each reason can be told to a parent in one sentence. */
export type MainReason = 'carry_on' | 'class_topic' | 'next_on_path';
export type RepairReason = 'still_learning' | 'slipped' | 'not_seen_yet';

/** One spare question if there is one, else the lesson that teaches the skill. */
export interface Repair {
  skill: string;
  reason: RepairReason;
  with: 'question' | 'lesson';
  lessonId?: string;
}

export interface Plan {
  /** Skills to check with one spare question each. */
  warmUp: string[];
  repairs: Repair[];
  main?: { lessonId: string; reason: MainReason };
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
  const all = lessons.filter((l) => !finished.has(l.id));
  const fromStart = all.filter((l) => l.grade >= (input.startLevel ?? 0));
  const left = fromStart.length > 0 ? fromStart : all;
  // A need counts as missing only when we have seen the child struggle with it.
  const ready = left.find((l) => !l.needs.some((n) => skills.get(n)?.shaky));
  const next = ready ?? left[0];
  return next && { lessonId: next.id, reason: 'next_on_path' };
}

function repairsFor(main: PathLesson, input: PathInput): Repair[] {
  const { lessons, skills, askable, finished, today } = input;
  return main.needs
    .flatMap((id): Repair[] => {
      const skill = skills.get(id);
      // Fine as it is, resting, or already worked on today.
      if (skill && (!skill.shaky || skill.stuck || skill.last === today)) return [];
      const reason = !skill ? 'not_seen_yet' : skill.state === 'slipped' ? 'slipped' : 'still_learning';
      if (askable.has(id)) return [{ skill: id, reason, with: 'question' }];
      // Not having seen a skill is no reason to send anyone back a whole lesson.
      if (!skill) return [];
      // Replaying a finished lesson proves nothing, so it is never the repair.
      const teacher = lessons.find((l) => l.id !== main.id && l.skills.includes(id));
      return teacher && !finished.has(teacher.id) ? [{ skill: id, reason, with: 'lesson', lessonId: teacher.id }] : [];
    })
    .slice(0, MAX_REPAIRS);
}

export function planSession(input: PathInput): Plan {
  const { lessons, skills, askable, today, grade } = input;
  const main = pickMain(input);
  const lesson = lessons.find((l) => l.id === main?.lessonId);
  // Someone part way through a lesson goes straight back to it.
  const repairs = lesson && main?.reason !== 'carry_on' ? repairsFor(lesson, input) : [];
  const repaired = new Set(repairs.map((r) => r.skill));

  const warmUp = [...skills]
    .filter(([id, s]) => s.due !== undefined && s.due <= today && !repaired.has(id) && askable.has(id))
    // Slipped first, then whichever has waited longest.
    .sort(([, a], [, b]) => Number(b.state === 'slipped') - Number(a.state === 'slipped') || a.due!.localeCompare(b.due!))
    .slice(0, warmUps(grade))
    .map(([id]) => id);

  return {
    warmUp,
    repairs,
    main,
    askForHelp: [...skills].filter(([, s]) => s.stuck).map(([id]) => id),
  };
}
