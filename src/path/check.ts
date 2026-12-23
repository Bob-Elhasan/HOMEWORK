// The quick check that finds where a child starts, and the two short re-checks.
// Rules: docs/design/placement-spec.md, sections 5 to 9. Pure functions.
//
// Only the answers are saved. The level is worked out again from them each
// time, so a better rule later needs nothing new from the child. It gives a
// starting point in one strand. It never says a child can or can't do a skill.

import { kindOf } from './skills.ts';

export type Outcome = 'correct' | 'wrong' | 'dont_know';
export type Role = 'scored' | 'closing';

export interface CheckAnswer {
  item: string;
  level: number;
  role: Role;
  outcome: Outcome;
  /** 1 is the first check, 2 and 3 are the re-checks. */
  session: number;
}

export interface CheckLog {
  /** The child's grade when the check began. */
  grade: number;
  /** The lesson played just before it. `signal` is between -0.25 and 0.5. */
  lesson?: { level: number; signal: number; allAlone: boolean };
  answers: CheckAnswer[];
  /** Answers that were not heard well enough to count. */
  misheard: number;
  /** The day each session finished. */
  days: string[];
}

export interface CheckItem {
  id: string;
  kind: Role;
  level: number;
  source_outcomes: string[];
  ask: string;
  choices: string[];
  answer: string;
  /** The answer has to be one of the choices, not just worth the same. */
  pick?: boolean;
  /** Closing items only: three clues that lead to a win. */
  hints?: string[];
}

export interface StartingPoint {
  level: number;
  /** `high` only once the re-checks agree. */
  confidence: 'low' | 'medium' | 'high';
  settled: boolean;
}

const MAX_SCORED = 5;
export const SESSIONS = 3;

export const floorOf = (grade: number) => grade - 2;
export const ceilingOf = (grade: number) => grade + 1;

export const newCheck = (grade: number, lesson?: CheckLog['lesson']): CheckLog => ({
  grade,
  ...(lesson && { lesson }),
  answers: [],
  misheard: 0,
  days: [],
});

/** What a lesson's hints say about its level. Worth less than one question. */
export function lessonSignal(level: number, log: Parameters<typeof kindOf>[0][]): NonNullable<CheckLog['lesson']> {
  const value = (hints: number) => [0.5, 0.25, 0, -0.25][Math.min(hints, 3)];
  const mean = log.reduce((n, r) => n + value(r.hints), 0) / Math.max(1, log.length);
  return { level, signal: mean, allAlone: log.every((r) => kindOf(r) === 'alone') };
}

const isMiss = (a: CheckAnswer) => a.outcome !== 'correct';
const inSession = (log: CheckLog, n: number) => log.answers.filter((a) => a.session === n);
const scoredIn = (log: CheckLog, n: number) => inSession(log, n).filter((a) => a.role === 'scored');
const count = (list: CheckAnswer[], level: number, outcome: Outcome) => list.filter((a) => a.level === level && a.outcome === outcome).length;

/** How strongly the answers say the child is fine at this level. */
function evidence(log: CheckLog, level: number, list: CheckAnswer[]): number {
  const lesson = log.lesson?.level === level ? log.lesson.signal : 0;
  return count(list, level, 'correct') - count(list, level, 'wrong') - 0.5 * count(list, level, 'dont_know') + lesson;
}

/** The session in progress, or the next one. More than `SESSIONS` means all done. */
export const sessionOf = (log: CheckLog) => log.days.length + 1;

/** The level of the next scored question in the first check, or undefined to stop. */
function nextFirst(log: CheckLog): number | undefined {
  const { grade, lesson } = log;
  const all = scoredIn(log, 1);
  if (all.length >= MAX_SCORED) return undefined;
  let level = grade - 1;
  let misses = 0;
  for (let n = 0; n <= all.length; n += 1) {
    const before = all.slice(0, n);
    if (n === 3 && before.every((a) => !isMiss(a))) {
      level = lesson && lesson.level >= grade && lesson.allAlone ? ceilingOf(grade) : grade;
      misses = 0;
    } else if (n === 4 && level < ceilingOf(grade)) {
      const here = before.filter((a) => a.level === level);
      const strong = here.length > 0 && (here.every((a) => !isMiss(a)) || evidence(log, level, before) >= 2);
      // Never back up into a level that was already too hard.
      if (strong && before.filter((a) => a.level === level + 1 && isMiss(a)).length < 2) {
        level += 1;
        misses = 0;
      }
    }
    if (n === all.length) return level;
    if (isMiss(all[n])) {
      misses += 1;
      if (misses >= 2) {
        if (level === floorOf(grade)) return undefined;
        level -= 1;
        misses = 0;
      }
    }
  }
  return undefined;
}

function firstEstimate(log: CheckLog): number {
  const all = scoredIn(log, 1);
  const levels = [...new Set(all.map((a) => a.level))].sort((a, b) => b - a);
  const secure = levels.find((l) => count(all, l, 'correct') >= 1 && evidence(log, l, all) >= 1);
  return secure ?? levels.at(-1) ?? log.grade - 1;
}

/** The level after each finished session. A re-check moves it one level at most. */
function levelAfter(log: CheckLog, sessions: number): number {
  let level = firstEstimate(log);
  for (let n = 2; n <= sessions; n += 1) {
    const sofar = log.answers.filter((a) => a.role === 'scored' && a.session <= n);
    const again = sofar.filter((a) => a.session > 1);
    // Up is easier than down on purpose: a short check leans low.
    if (level < ceilingOf(log.grade) && count(again, level + 1, 'correct') >= 2 && evidence(log, level + 1, sofar) >= 2) level += 1;
    else if (level > floorOf(log.grade) && count(again, level, 'wrong') >= 2 && evidence(log, level, sofar) <= -1) level -= 1;
  }
  return level;
}

/** The level of the next question in a re-check, or undefined to stop. */
function nextAgain(log: CheckLog, session: number): number | undefined {
  const start = levelAfter(log, session - 1);
  const top = ceilingOf(log.grade);
  const up = Math.min(start + 1, top);
  const done = scoredIn(log, session);
  if (session === 2) {
    if (done.length < 2) return [start, up][done.length];
    // A third question only if the harder one went well.
    return done.length === 2 && start < top && !isMiss(done[1]) ? up : undefined;
  }
  const [a, b] = scoredIn(log, 2);
  const plan = b && !isMiss(b) ? [up, up] : a && isMiss(a) ? [start, Math.max(start - 1, floorOf(log.grade))] : [up, start];
  return plan[done.length];
}

/** What to ask next in this session, or undefined when it is finished. */
export function nextUp(log: CheckLog): { role: Role; level: number } | undefined {
  const session = sessionOf(log);
  if (session > SESSIONS) return undefined;
  if (inSession(log, session).some((a) => a.role === 'closing')) return undefined;
  const level = session === 1 ? nextFirst(log) : nextAgain(log, session);
  if (level !== undefined) return { role: 'scored', level };
  return closing(log);
}

/** The first check ends with one easy question, unless the last answer was already a win. */
function closing(log: CheckLog): { role: Role; level: number } | undefined {
  const last = inSession(log, sessionOf(log)).at(-1);
  if (sessionOf(log) > 1 || !last || last.role === 'closing' || !isMiss(last)) return undefined;
  return { role: 'closing', level: Math.max(floorOf(log.grade), levelAfter(log, sessionOf(log)) - 1) };
}

/** A question this child has never seen. Lessons already played are avoided where possible. */
export function pickItem(
  items: CheckItem[],
  log: CheckLog,
  want: { role: Role; level: number },
  played: string[] = [],
  random: () => number = Math.random,
): CheckItem | undefined {
  const seen = new Set(log.answers.map((a) => a.item));
  const fits = items.filter((i) => i.kind === want.role && i.level === want.level && !seen.has(i.id));
  const last = items.find((i) => i.id === log.answers.at(-1)?.item);
  const taught = (i: CheckItem) => i.source_outcomes.some((o) => played.some((p) => p === o || p.startsWith(`${o}.`)));
  const repeats = (i: CheckItem) => i.source_outcomes.some((o) => last?.source_outcomes.includes(o));
  const pool = [fits.filter((i) => !taught(i) && !repeats(i)), fits.filter((i) => !taught(i)), fits].find((p) => p.length > 0) ?? [];
  return pool[Math.floor(random() * pool.length)];
}

export function addAnswer(log: CheckLog, item: CheckItem, outcome: Outcome): CheckLog {
  const answer = { item: item.id, level: item.level, role: item.kind, outcome, session: sessionOf(log) };
  return { ...log, answers: [...log.answers, answer] };
}

export const endSession = (log: CheckLog, today: string): CheckLog => ({ ...log, days: [...log.days, today] });

/** Undefined until the first check is finished. */
export function startingPoint(log: CheckLog | undefined): StartingPoint | undefined {
  if (!log || log.days.length === 0 || scoredIn(log, 1).length === 0) return undefined;
  const level = levelAfter(log, log.days.length);
  const settled = log.days.length >= SESSIONS;
  return { level, settled, confidence: settled ? afterRechecks(log, level) : firstConfidence(log, level) };
}

function afterRechecks(log: CheckLog, level: number): 'medium' | 'high' {
  const again = log.answers.filter((a) => a.role === 'scored' && a.session > 1);
  const agree = again.filter((a) => (a.level <= level) === !isMiss(a)).length;
  return level === levelAfter(log, SESSIONS - 1) && again.length >= 4 && agree / again.length >= 0.75 ? 'high' : 'medium';
}

function firstConfidence(log: CheckLog, level: number): 'low' | 'medium' {
  const all = scoredIn(log, 1);
  const secure = (l: number) => count(all, l, 'correct') >= 1 && evidence(log, l, all) >= 1;
  const bounded = level === ceilingOf(log.grade) || (all.some((a) => a.level === level + 1) && !secure(level + 1));
  const backed = count(all, level, 'correct') >= 2 || secure(level - 1);
  return all.length >= 4 && log.misheard <= 1 && level <= log.grade && secure(level) && bounded && backed ? 'medium' : 'low';
}

/** Is a check or re-check due today? One a day at most. */
export const checkDue = (log: CheckLog | undefined, today: string) => !log || (sessionOf(log) <= SESSIONS && !(log.days.at(-1)! >= today));
