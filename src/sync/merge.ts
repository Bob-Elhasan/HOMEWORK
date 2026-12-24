// Joins the phone's progress with the copy on the server. Pure functions.
//
// A finished lesson is never lost. When both sides say something about the same
// day, the phone wins. Joining twice gives the same result as joining once.

import type { LessonProgress, OpenRun, Progress, SavedRun } from '../lesson/progress.ts';

/** The same limits as src/lesson/progress.ts: the first run, 9 recent ones, and 20 reviews. */
const RECENT_RUNS = 9;
const RECENT_REVIEWS = 20;

const keyOf = (r: SavedRun) => JSON.stringify([r.on, r.log.map((s) => [s.id, s.hints, s.wrongTries, s.askedForAnswer, s.solved, s.spoken === true])]);

/** Both lists in day order. A run on both sides counts once, and the phone's own order is kept. */
function mergeRuns(phone: SavedRun[], saved: SavedRun[]): SavedRun[] {
  const server = [...saved];
  const onServer = server.map(keyOf);
  const onPhone = phone.map(keyOf);
  const out: SavedRun[] = [];
  let i = 0;
  let j = 0;
  while (i < phone.length || j < server.length) {
    const serverOnly = j < server.length && !onPhone.includes(onServer[j], i);
    if (serverOnly && (i === phone.length || server[j].on <= phone[i].on)) {
      out.push(server[j++]);
    } else if (i < phone.length) {
      // Take the phone's run, and cross off the server's copy of it.
      const same = onServer.indexOf(onPhone[i], j);
      if (same === j) j++;
      else if (same > j) {
        onServer.splice(same, 1);
        server.splice(same, 1);
      }
      out.push(phone[i++]);
    }
  }
  return out;
}

/** True if `other` holds a finished run that `mine` never saw, from after `mine` was left open. */
const finishedElsewhere = (open: OpenRun, mine: SavedRun[], other: SavedRun[], sameDay: boolean) => {
  const known = mine.map(keyOf);
  return other.some((r) => !known.includes(keyOf(r)) && (sameDay ? r.on >= open.on : r.on > open.on));
};

function mergeOpen(phone: LessonProgress, server: LessonProgress): OpenRun | undefined {
  const mine = phone.open && !finishedElsewhere(phone.open, phone.finished, server.finished, false) ? phone.open : undefined;
  const theirs = server.open && !finishedElsewhere(server.open, server.finished, phone.finished, true) ? server.open : undefined;
  return mine && (!theirs || mine.on >= theirs.on) ? mine : theirs;
}

function mergeLesson(phone: LessonProgress, server: LessonProgress): LessonProgress {
  const [first, ...rest] = mergeRuns(phone.finished, server.finished);
  const open = mergeOpen(phone, server);
  return {
    ...(open && { open }),
    finished: first ? [first, ...rest.slice(-RECENT_RUNS)] : [],
    reviews: mergeRuns(phone.reviews, server.reviews).slice(-RECENT_REVIEWS),
  };
}

const NONE: LessonProgress = { finished: [], reviews: [] };

export function mergeProgress(phone: Progress, server: Progress): Progress {
  const ids = [...new Set([...Object.keys(phone.lessons), ...Object.keys(server.lessons)])];
  const lessons = Object.fromEntries(ids.map((id) => [id, mergeLesson(phone.lessons[id] ?? NONE, server.lessons[id] ?? NONE)]));
  // No class topic on a phone in use means the parent cleared it. On a new phone it means nothing yet.
  const isNew = Object.keys(phone.lessons).length === 0;
  const classLesson = phone.classLesson ?? (isNew ? server.classLesson : undefined);
  return { version: 1, lessons, ...(classLesson && { classLesson }) };
}

const ID = /^[a-z0-9][a-z0-9._-]{0,79}$/;
/** Religion lessons stay on the phone, because they would tell the server the child's faith. */
export const mayLeavePhone = (lessonId: string) => ID.test(lessonId) && !/^(is|ch)\./.test(lessonId);

const isDay = (on: string) => {
  const d = new Date(`${on}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(on);
};
const MOST = 999;
const cleanRun = <T extends SavedRun>(r: T): T => ({
  ...r,
  log: r.log.map((s) => ({ ...s, hints: Math.min(s.hints, 3), wrongTries: Math.min(s.wrongTries, MOST), askedForAnswer: Math.min(s.askedForAnswer, MOST) })),
});
const canSend = (r: SavedRun) => isDay(r.on) && r.log.length > 0 && r.log.length <= 50;

/**
 * What goes to the server: counts and days, without religion lessons. Anything
 * the server would refuse is left out, so one odd row can't block the backup.
 */
export function forServer(p: Progress): Progress {
  const lessons: Record<string, LessonProgress> = {};
  for (const [id, { open, finished, reviews }] of Object.entries(p.lessons)) {
    if (!mayLeavePhone(id)) continue;
    const row: LessonProgress = {
      ...(open && canSend(open) && { open: cleanRun(open) }),
      finished: finished.filter(canSend).map(cleanRun),
      reviews: reviews.filter(canSend).map(cleanRun),
    };
    if (row.open || row.finished.length > 0 || row.reviews.length > 0) lessons[id] = row;
  }
  const { classLesson } = p;
  return { version: 1, lessons, ...(classLesson && mayLeavePhone(classLesson) && { classLesson }) };
}
