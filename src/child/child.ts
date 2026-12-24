// What a parent sets up, and where the child starts. Kept on this phone only.
// It holds a first name or nickname, the school system, grade and subjects, the
// app's language, the microphone choice and the answers to the quick check.
// Nothing the child says is ever in here.

import { defaultSubjects, isReligion, subjectsFor, type Subject } from '../catalog/catalog.ts';
import { LANGS, SYSTEMS, type Lang, type System } from '../lesson/types.ts';
import { startingPoint, type CheckAnswer, type CheckLog } from '../path/check.ts';

/** Our own grade numbers. Each school system has its own names for them (src/catalog/catalog.ts). */
export const GRADES = [2, 3, 4, 5, 6, 7, 8] as const;
export type Grade = (typeof GRADES)[number];

export interface Child {
  name: string;
  /** How Eko should say the name, if the spelling misleads the voice. */
  sayAs?: string;
  system: System;
  grade: Grade;
  /** What the child takes, in listing order. Always something the system teaches in this grade. */
  subjects: Subject[];
  /** The app's own language. A lesson has its own. */
  lang: Lang;
  /** A parent said yes to the microphone. Off until they do. */
  voice: boolean;
  /** Has met Eko and heard who sees what. */
  met: boolean;
  check?: CheckLog;
}

export const MAX_NAME = 24;

/** The quick check asks about math in the first ten lessons, so only these children take it. */
export const CHECK_GRADES: readonly number[] = [4, 5, 6];
const CHECK_SYSTEMS: readonly System[] = ['american', 'british', 'ib'];
export const takesCheck = ({ system, grade, subjects }: Pick<Child, 'system' | 'grade' | 'subjects'>) =>
  CHECK_SYSTEMS.includes(system) && CHECK_GRADES.includes(grade) && subjects.includes('math');

/**
 * What this kind of school usually teaches and the app does not have, so a
 * parent hears it at setup. "religion" stands for both. National schools have
 * their whole list.
 */
export function notInApp(system: System, grade: Grade): (Subject | 'religion')[] {
  if (system === 'national') return [];
  const here = subjectsFor(system, grade);
  return [
    ...(['arabic', 'english', 'french', 'social-studies', 'ict'] as const).filter((s) => !here.includes(s)),
    ...(here.some(isReligion) ? [] : (['religion'] as const)),
  ];
}

/** What the lesson plan needs to know about a child. */
export const planFor = (child: Child) => ({
  system: child.system,
  grade: child.grade,
  subjects: child.subjects,
  ...(takesCheck(child) && { check: { startLevel: startingPoint(child.check)?.level } }),
});

/**
 * The subjects after a change of school or grade: everything on offer there,
 * minus what the parent had switched off. Religion is kept only where the parent
 * had picked it, and is never switched on by the app.
 */
export function carrySubjects(old: Pick<Child, 'system' | 'grade' | 'subjects'> | null, system: System, grade: Grade): Subject[] {
  if (!old) return defaultSubjects(system, grade);
  const off = subjectsFor(old.system, old.grade).filter((s) => !old.subjects.includes(s));
  const kept = subjectsFor(system, grade).filter((s) => (isReligion(s) ? old.subjects.includes(s) : !off.includes(s)));
  return kept.some((s) => !isReligion(s)) ? kept : defaultSubjects(system, grade);
}

/** Applies the parent's answers. A new grade needs a new check, and a new name a new hello. */
export function setUp(old: Child | null, input: Pick<Child, 'name' | 'system' | 'grade' | 'subjects' | 'lang' | 'voice'>): Child {
  const name = input.name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);
  const sameName = old?.name === name;
  const { system, grade, subjects, lang, voice } = input;
  return {
    name,
    ...(sameName && old.sayAs && { sayAs: old.sayAs }),
    system,
    grade,
    subjects,
    lang,
    voice,
    met: sameName && old.met,
    ...(old?.check && old.grade === grade && takesCheck(input) && { check: old.check }),
  };
}

/** Test build only: a made-up child, so a grown-up can look around without setting anything up. The microphone stays off. */
export const sampleChild = (name: string, lang: Lang): Child => ({ name, system: 'american', grade: 5, subjects: defaultSubjects('american', 5), lang, voice: false, met: true });

/** For looking around the test build: another class without a new setup. */
export const moveTo = (child: Child, system: System, grade: Grade): Child =>
  setUp(child, { ...child, system, grade, subjects: carrySubjects(child, system, grade) });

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
  // Saves from before there were five systems are all American and in English.
  const system = SYSTEMS.find((s) => s === v.system) ?? 'american';
  const saved = v.subjects;
  const subjects = Array.isArray(saved) ? subjectsFor(system, grade).filter((s) => saved.includes(s)) : [];
  const check = readCheck(v.check, grade);
  return {
    name: v.name.slice(0, MAX_NAME),
    ...(typeof v.sayAs === 'string' && v.sayAs && { sayAs: v.sayAs.slice(0, MAX_NAME) }),
    system,
    grade,
    subjects: subjects.length > 0 ? subjects : defaultSubjects(system, grade),
    lang: LANGS.find((l) => l === v.lang) ?? 'en',
    // Anything but a clear yes is a no.
    voice: v.voice === true,
    met: v.met === true,
    ...(check && { check }),
  };
}
