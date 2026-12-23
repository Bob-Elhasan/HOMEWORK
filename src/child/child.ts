// What a parent sets up, and where the child starts. Kept on this phone only.
// It holds a first name or nickname, a grade, the microphone choice and the
// answers to the quick check. Nothing the child says is ever in here.

import { startingPoint, type CheckAnswer, type CheckLog } from '../path/check.ts';

/** The grades the ten lessons are written for. */
export const GRADES = [4, 5, 6] as const;
export type Grade = (typeof GRADES)[number];

export interface Child {
  name: string;
  /** How Eko should say the name, if the spelling misleads the voice. */
  sayAs?: string;
  grade: Grade;
  /** A parent said yes to the microphone. Off until they do. */
  voice: boolean;
  /** Has met Eko and heard who sees what. */
  met: boolean;
  check?: CheckLog;
}

export const MAX_NAME = 24;

/** What the lesson plan needs to know about a child. */
export const planFor = ({ grade, check }: Child) => ({ grade, startLevel: startingPoint(check)?.level });

/** Applies the parent's answers. A new grade needs a new check, and a new name a new hello. */
export function setUp(old: Child | null, input: Pick<Child, 'name' | 'grade' | 'voice'>): Child {
  const name = input.name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);
  const sameName = old?.name === name;
  return {
    name,
    ...(sameName && old.sayAs && { sayAs: old.sayAs }),
    grade: input.grade,
    voice: input.voice,
    met: sameName && old.met,
    ...(old?.check && old.grade === input.grade && { check: old.check }),
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

function readAnswer(v: unknown): CheckAnswer | undefined {
  if (!isRecord(v) || typeof v.item !== 'string' || !isCount(v.level) || !isCount(v.session)) return undefined;
  if (v.role !== 'scored' && v.role !== 'closing') return undefined;
  if (v.outcome !== 'correct' && v.outcome !== 'wrong' && v.outcome !== 'dont_know') return undefined;
  return { item: v.item, level: v.level, role: v.role, outcome: v.outcome, session: v.session };
}

/** A damaged check is dropped whole: half of one would give a wrong starting point. */
function readCheck(v: unknown, grade: Grade): CheckLog | undefined {
  if (!isRecord(v) || v.grade !== grade || !isCount(v.misheard) || !Array.isArray(v.answers) || !Array.isArray(v.days)) return undefined;
  const answers = v.answers.map(readAnswer);
  if (!answers.every((a) => a !== undefined) || !v.days.every((d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d))) return undefined;
  const l = v.lesson;
  const lesson = isRecord(l) && isCount(l.level) && typeof l.signal === 'number' && typeof l.allAlone === 'boolean'
    ? { level: l.level, signal: l.signal, allAlone: l.allAlone }
    : undefined;
  return { grade, ...(lesson && { lesson }), answers, misheard: v.misheard, days: v.days };
}

export function parseChild(text: string | null): Child | null {
  let v: unknown;
  try {
    v = JSON.parse(text ?? 'null');
  } catch {
    return null;
  }
  if (!isRecord(v) || typeof v.name !== 'string' || !v.name.trim()) return null;
  const grade = GRADES.find((g) => g === v.grade);
  if (!grade) return null;
  const check = readCheck(v.check, grade);
  return {
    name: v.name.slice(0, MAX_NAME),
    ...(typeof v.sayAs === 'string' && v.sayAs && { sayAs: v.sayAs.slice(0, MAX_NAME) }),
    grade,
    // Anything but a clear yes is a no.
    voice: v.voice === true,
    met: v.met === true,
    ...(check && { check }),
  };
}
