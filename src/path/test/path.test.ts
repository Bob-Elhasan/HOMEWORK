import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planSession, type PathInput, type PathLesson } from '../next.ts';
import { addDays, kindOf, RULES, skillsFrom, type Kind, type Try } from '../skills.ts';

const D = '2027-01-28'; // Checks cross a month end.
const t = (day: number, kind: Kind, pickOne = false, skill = 's'): Try => ({ skill, on: addDays(D, day), kind, pickOne });
const s = (...tries: Try[]) => skillsFrom(tries).get('s')!;

test('a step log becomes one kind of evidence', () => {
  const row = { hints: 0, wrongTries: 0, askedForAnswer: 0, solved: true };
  assert.equal(kindOf(row), 'alone');
  assert.equal(kindOf({ ...row, hints: 2 }), 'helped');
  assert.equal(kindOf({ ...row, wrongTries: 1 }), 'helped');
  assert.equal(kindOf({ ...row, askedForAnswer: 1 }), 'helped');
  assert.equal(kindOf({ ...row, hints: 3 }), 'missed');
  assert.equal(kindOf({ ...row, solved: false, wrongTries: 1 }), 'open');
});

test('stopping part way is not failing', () => {
  assert.equal(skillsFrom([t(0, 'open')]).size, 0);
  assert.equal(s(t(0, 'alone'), t(0, 'open'), t(0, 'alone')).state, 'can_do');
});

test('two alone in a row is "can do", but guesses alone are not enough', () => {
  assert.equal(s(t(0, 'alone')).state, 'learning');
  assert.equal(s(t(0, 'alone'), t(0, 'helped'), t(0, 'alone')).state, 'learning');
  assert.equal(s(t(0, 'alone', true), t(0, 'alone', true), t(0, 'alone', true)).state, 'learning');
  assert.equal(s(t(0, 'alone', true), t(0, 'alone')).state, 'can_do');
});

test('checks come after 2, 7, 21 and 60 days, then stop', () => {
  const log = [t(0, 'alone'), t(0, 'alone')];
  for (const [i, gap] of RULES.checkAfter.entries()) {
    assert.equal(s(...log).due, addDays(D, gap));
    log.push(t(gap, 'alone'));
    assert.equal(s(...log).state, i === 0 ? 'can_do' : 'stayed');
  }
  assert.equal(s(...log).due, undefined);
});

test('a late check covers the ones it missed, with no backlog', () => {
  assert.equal(s(t(0, 'alone'), t(0, 'alone'), t(30, 'alone')).due, addDays(D, 60));
});

test('one miss asks again; two on one day means it slipped', () => {
  const base = [t(0, 'alone'), t(0, 'alone')];
  const one = s(...base, t(7, 'missed'));
  assert.deepEqual([one.state, one.due], ['can_do', addDays(D, 7)]);
  assert.equal(s(...base, t(7, 'missed'), t(7, 'alone')).state, 'stayed');
  assert.equal(s(...base, t(7, 'missed'), t(9, 'missed')).state, 'can_do');
  assert.equal(s(...base, t(7, 'missed'), t(7, 'missed')).state, 'slipped');
  assert.equal(s(...base, t(7, 'missed'), t(7, 'missed'), t(9, 'alone'), t(9, 'alone')).state, 'can_do');
});

test('right answers that could be guesses are not a struggle', () => {
  const guesses = s(...[0, 2, 4, 6].map((d) => t(d, 'alone', true)));
  assert.deepEqual([guesses.state, guesses.shaky, guesses.stuck], ['learning', false, false]);
});

test('a skill that will not stick rests instead of repeating', () => {
  const three = s(t(0, 'helped'), t(2, 'helped'), t(4, 'missed'));
  assert.deepEqual([three.stuck, three.due], [true, addDays(D, 4 + RULES.restDays)]);
  assert.equal(s(...Array.from({ length: 10 }, () => t(0, 'helped'))).stuck, true);
  assert.equal(s(t(0, 'helped'), t(2, 'helped'), t(4, 'alone'), t(4, 'alone')).stuck, false);
});

// ---------------------------------------------------------------------------

const lessons: PathLesson[] = [
  { id: 'equal', skills: ['equal'], needs: [], grade: 5 },
  { id: 'area', skills: ['area'], needs: [], grade: 5 },
  { id: 'add', skills: ['add'], needs: ['equal'], grade: 5 },
  { id: 'multiply', skills: ['multiply'], needs: ['add'], grade: 5 },
];
const ALL = new Set(lessons.flatMap((l) => l.skills));
const input = (over: Partial<PathInput>): PathInput => ({
  lessons, skills: new Map(), finished: new Set(), askable: ALL, grade: 5, today: D, ...over,
});
const solid = (id: string) => [t(0, 'alone', false, id), t(0, 'alone', false, id)];

test('a new child starts at the start of the path', () => {
  assert.deepEqual(planSession(input({})), {
    warmUp: [], repairs: [], main: { lessonId: 'equal', reason: 'next_on_path' }, askForHelp: [],
  });
});

test('a lesson left half way comes first, for a week', () => {
  const open = { lessonId: 'add', on: D };
  assert.equal(planSession(input({ open, classLesson: 'multiply', today: addDays(D, 7) })).main?.reason, 'carry_on');
  assert.equal(planSession(input({ open, classLesson: 'multiply', today: addDays(D, 8) })).main?.reason, 'class_topic');
});

test('the class topic stays, with the gap repaired beside it', () => {
  const plan = planSession(input({ classLesson: 'add', skills: skillsFrom([t(-1, 'missed', false, 'equal')]) }));
  assert.deepEqual(plan.main, { lessonId: 'add', reason: 'class_topic' });
  assert.deepEqual(plan.repairs, [{ skill: 'equal', reason: 'still_learning', with: 'question' }]);
});

test('a repair is asked once a day, and only after a real struggle', () => {
  const on = (day: number, kind: Kind) => planSession(input({ classLesson: 'add', skills: skillsFrom([t(day, kind, false, 'equal')]) })).repairs;
  assert.deepEqual([on(0, 'missed'), on(-1, 'alone')], [[], []]);
});

test('the path tries lessons that do not rest on a shaky skill first', () => {
  const over = { skills: skillsFrom([t(-1, 'helped', false, 'equal')]), finished: new Set(['equal']) };
  assert.equal(planSession(input(over)).main?.lessonId, 'area');
  assert.equal(planSession(input({ ...over, finished: new Set(['equal', 'area']) })).main?.lessonId, 'multiply');
});

test('an earlier skill never seen gets one question, not an assumption', () => {
  assert.deepEqual(planSession(input({ classLesson: 'add' })).repairs, [{ skill: 'equal', reason: 'not_seen_yet', with: 'question' }]);
});

test('with no spare questions, repair goes back to the lesson that teaches it', () => {
  const over = { classLesson: 'add', askable: new Set<string>(), skills: skillsFrom([t(-1, 'missed', false, 'equal')]) };
  assert.deepEqual(planSession(input(over)).repairs, [{ skill: 'equal', reason: 'still_learning', with: 'lesson', lessonId: 'equal' }]);
  assert.deepEqual(planSession(input({ ...over, finished: new Set(['equal']) })).repairs, [], 'a replay is no repair');
});

test('warm-up fits the age, puts slipped skills first, and only asks fresh questions', () => {
  const skills = skillsFrom([
    ...solid('equal'), ...solid('area'), ...solid('multiply'),
    t(2, 'missed', false, 'multiply'), t(2, 'missed', false, 'multiply'),
  ]);
  const plan = (grade: number, askable = ALL) =>
    planSession(input({ skills, grade, askable, finished: new Set(['equal', 'area', 'multiply']), today: addDays(D, 5) })).warmUp;
  assert.deepEqual(plan(3), ['multiply']);
  assert.deepEqual(plan(5), ['multiply', 'equal']);
  assert.deepEqual(plan(7), ['multiply', 'equal', 'area']);
  assert.deepEqual(plan(7, new Set()), []);
});

test('a stuck skill is not repaired again: it asks for a grown-up', () => {
  const skills = skillsFrom([0, 2, 4].map((d) => t(d, 'missed', false, 'equal')));
  const plan = planSession(input({ classLesson: 'add', skills, today: addDays(D, 5) }));
  assert.deepEqual([plan.repairs, plan.askForHelp, plan.main?.lessonId], [[], ['equal'], 'add']);
});

test('nothing left to teach still leaves the checks', () => {
  const plan = planSession(input({ finished: new Set(lessons.map((l) => l.id)), skills: skillsFrom(solid('add')), today: addDays(D, 2) }));
  assert.deepEqual([plan.main, plan.warmUp], [undefined, ['add']]);
});

// ---------------------------------------------------------------------------
// Pretend children. Each answer comes from a fixed-seed coin, so runs repeat.

function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** `start`: chance of solving a new skill alone. `gain`: how much of the rest each try adds. */
function simulate(child: { start: number; gain: number; gap?: string }, seed: number, days = 60) {
  const chance = new Map(lessons.flatMap((l) => l.skills).map((id) => [id, id === child.gap ? 0.05 : child.start]));
  const rand = random(seed);
  const log: Try[] = [];
  const finished = new Set<string>();
  const finishedOn = new Map<string, number>();
  const asked = new Map<string, number>();
  let repairs = 0;
  for (let d = 0; d < days; d += 2) {
    const ask = (skill: string) => {
      const p = chance.get(skill)!;
      log.push(t(d, rand() < p ? 'alone' : rand() < 0.5 ? 'helped' : 'missed', false, skill));
      chance.set(skill, p + (0.98 - p) * child.gain);
      asked.set(skill, (asked.get(skill) ?? 0) + 1);
    };
    const plan = planSession(input({ skills: skillsFrom(log), finished, askable: ALL, today: addDays(D, d) }));
    plan.warmUp.forEach(ask);
    plan.repairs.forEach((r) => { repairs += 1; ask(r.skill); });
    assert.ok(plan.main || finished.size === lessons.length, 'there is always something to learn');
    if (plan.main) {
      const lesson = lessons.find((l) => l.id === plan.main!.lessonId)!;
      for (let i = 0; i < 4; i++) lesson.skills.forEach(ask);
      finished.add(lesson.id);
      finishedOn.set(lesson.id, d);
    }
  }
  const skills = skillsFrom(log);
  return { skills, finished, finishedOn, repairs, asked: [...asked.values()].reduce((a, b) => a + b, 0) };
}

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const mean = (f: (seed: number) => number) => SEEDS.reduce((n, seed) => n + f(seed), 0) / SEEDS.length;

test('pretend children: everyone reaches every lesson, and nobody is trapped', () => {
  for (const child of [{ start: 0.9, gain: 0.5 }, { start: 0.4, gain: 0.2 }, { start: 0.1, gain: 0.02 }]) {
    for (const seed of SEEDS) assert.equal(simulate(child, seed).finished.size, lessons.length);
  }
});

test('pretend children: slower learners get more practice, quick ones less', () => {
  const quick = mean((seed) => simulate({ start: 0.95, gain: 0.5 }, seed).asked);
  const steady = mean((seed) => simulate({ start: 0.4, gain: 0.15 }, seed).asked);
  assert.ok(steady > quick * 1.15, `${steady.toFixed(1)} against ${quick.toFixed(1)}`);
});

test('pretend children: a gap from last year gets repaired', () => {
  const gap = { start: 0.9, gain: 0.35, gap: 'equal' };
  assert.ok(mean((seed) => simulate(gap, seed).repairs) > mean((seed) => simulate({ ...gap, gap: undefined }, seed).repairs));
  const closed = mean((seed) => Number(['can_do', 'stayed'].includes(simulate(gap, seed).skills.get('equal')!.state)));
  assert.ok(closed > 0.9, `closed for ${closed}`);
});

test('pretend children: a child who is not learning is flagged for help, not drilled', () => {
  const child = { start: 0.05, gain: 0 };
  assert.ok(mean((seed) => Number([...simulate(child, seed).skills.values()].some((k) => k.stuck))) > 0.95);
});
