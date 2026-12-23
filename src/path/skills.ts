// What a child can do, skill by skill, worked out from logged tries.
// Rules: docs/design/learning-paths.md, sections 4 and 5. Pure functions.
//
// Nothing here is saved: it is rebuilt from the log each time. It describes
// skills, never the child, and it knows days, never times or speed.

/** Working values. The pilot sets the real ones. */
export const RULES = {
  /** Fresh questions solved alone, in a row, before a skill counts as "can do". */
  inARow: 2,
  /** Days after "can do" when a fresh question checks it again. */
  checkAfter: [2, 7, 21, 60],
  /** A check this many days later shows that it stayed. */
  stayedAfter: 7,
  /** Days before a skill still being learned comes back. */
  practiseAfter: 2,
  /** After this much without "can do", stop repeating and try another way. */
  stuckDays: 3,
  stuckTries: 10,
  /** Days a stuck skill rests. */
  restDays: 7,
} as const;

export type Kind = 'alone' | 'helped' | 'missed' | 'open';

/** One fresh question, answered once. A replayed question must not be passed in. */
export interface Try {
  skill: string;
  /** YYYY-MM-DD */
  on: string;
  kind: Kind;
  /** Pick-one answers can be guessed, so they can't prove a skill by themselves. */
  pickOne: boolean;
}

export type State = 'learning' | 'can_do' | 'stayed' | 'slipped';

export interface Skill {
  state: State;
  /** Bring it back on or after this day. Absent once every check is passed. */
  due?: string;
  /** The day of the latest try. */
  last: string;
  /** Not there yet, and the latest try needed help. Worth a repair before building on it. */
  shaky: boolean;
  /** Repeating isn't working. Explain another way, step back, or ask a grown-up. */
  stuck: boolean;
}

interface Counts {
  hints: number;
  wrongTries: number;
  askedForAnswer: number;
  solved: boolean;
}

export function kindOf(r: Counts): Kind {
  if (r.hints >= 3) return 'missed';
  if (!r.solved) return 'open';
  return r.hints === 0 && r.wrongTries === 0 && r.askedForAnswer === 0 ? 'alone' : 'helped';
}

const DAY = 86_400_000;
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** One skill's tries, oldest first. */
function follow(tries: Try[]): Skill {
  let state: State = 'learning';
  let due: string | undefined;
  let row: Try[] = [];
  let sinceCanDo = '';
  let missedOn = '';
  // Since the skill was last started or lost.
  let count = 0;
  let days = new Set<string>();

  const nextCheck = (today: string) => {
    // A late check stands in for the earlier ones it missed.
    const gap = RULES.checkAfter.find((n) => addDays(sinceCanDo, n) > today);
    return gap === undefined ? undefined : addDays(sinceCanDo, gap);
  };

  for (const t of tries) {
    if (t.kind === 'open') continue;

    if (state === 'can_do' || state === 'stayed') {
      if (t.kind === 'alone') {
        if (due && t.on >= due) {
          if (daysBetween(sinceCanDo, t.on) >= RULES.stayedAfter) state = 'stayed';
          due = nextCheck(t.on);
        }
      } else if (t.kind === 'helped') {
        if (due && t.on >= due) due = addDays(t.on, RULES.practiseAfter);
      } else if (missedOn === t.on) {
        state = 'slipped';
        row = [];
        count = 0;
        days = new Set();
        due = addDays(t.on, RULES.practiseAfter);
      } else {
        // One miss proves nothing. Ask one more.
        missedOn = t.on;
        due = t.on;
      }
      continue;
    }

    count += 1;
    days.add(t.on);
    row = t.kind === 'alone' ? [...row, t] : [];
    if (row.length >= RULES.inARow && row.some((r) => !r.pickOne)) {
      state = 'can_do';
      sinceCanDo = t.on;
      missedOn = '';
      due = nextCheck(t.on);
    } else {
      due = addDays(t.on, RULES.practiseAfter);
    }
  }

  const last = tries.at(-1)!.on;
  const shaky = (state === 'learning' || state === 'slipped') && row.length === 0;
  const stuck = shaky && (days.size >= RULES.stuckDays || count >= RULES.stuckTries);
  if (stuck) due = addDays(last, RULES.restDays);
  return { state, due, last, shaky, stuck };
}

/** Every skill with evidence. Tries on the same day keep the order they came in. */
export function skillsFrom(tries: Try[]): Map<string, Skill> {
  const bySkill = new Map<string, Try[]>();
  for (const t of [...tries].sort((a, b) => a.on.localeCompare(b.on))) {
    if (t.kind === 'open') continue;
    bySkill.set(t.skill, [...(bySkill.get(t.skill) ?? []), t]);
  }
  return new Map([...bySkill].map(([id, list]) => [id, follow(list)]));
}
