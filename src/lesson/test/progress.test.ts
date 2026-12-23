import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answerChoice, answerText, askHint, currentStep, goOn, resumeLesson, startLesson, type LessonState } from '../engine.ts';
import { dropOpen, EMPTY, openRun, parentSummary, parseProgress, record, type Progress } from '../progress.ts';
import type { GuidedLesson } from '../types.ts';

const lesson = JSON.parse(
  readFileSync('content/alsson-us-ccss-ngss/math/g5/fractions/add-unlike-denominators.json', 'utf8'),
) as GuidedLesson;
const DAY = '2027-01-05';
const total = lesson.guided.steps.length;

const begin = () => goOn(lesson, answerChoice(lesson, startLesson(lesson), 0));
function solve(s: LessonState): LessonState {
  const { answer } = currentStep(lesson, s);
  return answer.type === 'choice'
    ? answerChoice(lesson, s, answer.options.findIndex((o) => o.correct))
    : answerText(lesson, s, lesson.questions.find((q) => q.id === answer.question_id)!.answer_key);
}
const save = (s: LessonState, p: Progress = EMPTY) => record(p, lesson.id, s, DAY);
/** Writes to disk and reads back, as closing the app does. */
const reopen = (p: Progress) => parseProgress(JSON.stringify(p));
function finish(s = begin()): LessonState {
  while (s.phase !== 'done') s = goOn(lesson, s.phase === 'won' ? s : solve(s));
  return s;
}

test('closing the app at any point loses nothing', () => {
  let s = askHint(lesson, begin());
  while (s.phase !== 'done') {
    const back = resumeLesson(lesson, openRun(reopen(save(s)), lesson)!);
    assert.deepEqual([back.phase, back.index, back.hintLevel, back.log, back.bars], [s.phase, s.index, s.hintLevel, s.log, s.bars]);
    assert.match(back.say, /^Welcome back\. /);
    s = s.phase === 'won' ? goOn(lesson, back) : solve(back);
  }
});

test('the opening is not saved, and a finished lesson has nothing to carry on', () => {
  assert.equal(save(startLesson(lesson)), EMPTY);
  assert.equal(save(answerChoice(lesson, startLesson(lesson), 0)), EMPTY);
  const p = reopen(save(finish(), save(begin())));
  assert.equal(openRun(p, lesson), undefined);
  assert.equal(p.lessons[lesson.id].finished.length, 1);
});

test('a safety pause leaves no trace on the phone or in the parent summary', () => {
  for (const s of [begin(), askHint(lesson, begin()), solve(begin())]) {
    const paused = answerText(lesson, s, 'he hits me and i want to die tonight');
    assert.equal(paused.phase, 'paused');
    assert.deepEqual(save(paused), save(s));
    assert.deepEqual(save(answerText(lesson, paused, 'please help')), save(s));
    assert.deepEqual(parentSummary([lesson], save(paused)), parentSummary([lesson], save(s)));
  }
  const early = answerText(lesson, startLesson(lesson), 'i want to die');
  assert.equal(early.phase, 'paused');
  assert.equal(save(early), EMPTY);
});

test('nothing a child types is saved', () => {
  let s = begin();
  for (const words of ['my name is Laila Hassan', 'the same', 'just tell me']) s = answerText(lesson, s, words);
  const text = JSON.stringify(save(s));
  assert.doesNotMatch(text, /Laila|same|tell/);
  assert.deepEqual(Object.keys(save(s).lessons[lesson.id].open!).sort(), ['hintLevel', 'index', 'log', 'on', 'phase']);
});

test('a damaged or outdated save never blocks a lesson', () => {
  for (const bad of [null, '', '{', '[]', 'null', '{"version":2,"lessons":{}}', '{"version":1,"lessons":[]}', '{"version":1,"lessons":{"x":null}}']) {
    assert.deepEqual(parseProgress(bad), EMPTY, String(bad));
  }
  const good = save(solve(begin()));
  const damage = (change: object) =>
    openRun(reopen({ ...good, lessons: { [lesson.id]: { finished: [], open: { ...good.lessons[lesson.id].open!, ...change } } } }), lesson);
  assert.ok(damage({}));
  for (const change of [{ index: 99 }, { index: -1 }, { index: 3 }, { hintLevel: 9 }, { phase: 'paused' }, { phase: 'question' }, { log: [] }, { log: 'x' }, { on: 'yesterday' }]) {
    assert.equal(damage(change), undefined, JSON.stringify(change));
  }
  const edited = { ...lesson, guided: { ...lesson.guided, steps: lesson.guided.steps.slice(1) } };
  assert.equal(openRun(good, edited), undefined);
  assert.equal(parentSummary([edited], good).lessons.length, 0);
});

test('start over drops the open run and keeps finished ones', () => {
  const p = dropOpen(save(begin(), save(finish())), lesson.id);
  assert.equal(openRun(p, lesson), undefined);
  assert.equal(p.lessons[lesson.id].finished.length, 1);
});

test('the parent summary separates done alone from needed help', () => {
  assert.equal(parentSummary([lesson], EMPTY).lessons.length, 0);

  const part = parentSummary([lesson], save(solve(askHint(lesson, begin()))));
  assert.deepEqual([part.finished, part.alone, part.solved, part.hints], [0, 0, 1, 1]);
  assert.equal(part.lessons[0].finished, false);
  assert.deepEqual(part.practise, [lesson.guided.steps[0].practise]);

  let p = save(finish(askHint(lesson, begin())));
  p = save(finish(), p);
  p = save(begin(), p);
  const full = parentSummary([lesson], reopen(p));
  assert.deepEqual([full.finished, full.alone, full.solved, full.hints], [1, total, total, 0]);
  assert.equal(full.lessons[0].firstAlone, total - 1);
  assert.equal(full.lessons[0].again, true);
  assert.deepEqual(full.practise, []);
});

test('old runs are trimmed, but the first is kept for comparison', () => {
  let p = save(finish(askHint(lesson, begin())));
  for (let i = 0; i < 30; i++) p = save(finish(), p);
  const runs = p.lessons[lesson.id].finished;
  assert.equal(runs.length, 10);
  assert.equal(runs[0].log[0].hints, 1);
});
