import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { checkLeak } from '../../../supabase/functions/_shared/tutor/leak-filter.ts';
import { answerChoice, answerText, askForAnswer, askHint, currentStep, goOn, recap, startLesson, type LessonState } from '../engine.ts';
import { spoken } from '../spoken.ts';
import type { GuidedLesson } from '../types.ts';

const lessons = readdirSync('content', { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.json') && f !== 'schema.json')
  .map((f) => JSON.parse(readFileSync(`content/${f}`, 'utf8')) as GuidedLesson)
  .filter((l) => l.guided);
const lesson = lessons.find((l) => l.id === 'ma.g5.fractions.add-unlike')!;

const begin = () => goOn(lesson, answerChoice(lesson, startLesson(lesson), 0));
function solve(l: GuidedLesson, s: LessonState): LessonState {
  const { answer } = currentStep(l, s);
  return answer.type === 'choice'
    ? answerChoice(l, s, answer.options.findIndex((o) => o.correct))
    : answerText(l, s, l.questions.find((q) => q.id === answer.question_id)!.answer_key);
}
function reach(id: string): LessonState {
  let s = begin();
  while (currentStep(lesson, s).id !== id) s = goOn(lesson, solve(lesson, s));
  return s;
}

for (const l of lessons) {
  test(`${l.id}: well formed, and nothing on screen gives the answer away early`, () => {
    const answered = l.guided.steps.findIndex((s) => s.answer.type === 'fraction');
    assert.ok(answered >= 0, 'a step must ask for the homework answer');
    const step = l.guided.steps[answered].answer as { type: 'fraction'; question_id: string };
    const key = l.questions.find((q) => q.id === step.question_id)!.answer_key;
    const lines = [l.guided.opening.say, ...l.guided.opening.options.flatMap((o) => [o.text, o.reply])];
    const bars = [...l.guided.opening.bars];
    l.guided.steps.forEach((s, i) => {
      assert.equal(s.hints.length, 3, `${s.id} needs three hints`);
      if (s.answer.type === 'choice') assert.equal(s.answer.options.filter((o) => o.correct).length, 1, `${s.id} needs one right option`);
      if (i > answered) return;
      lines.push(s.say, ...s.hints, s.practise);
      bars.push(...s.bars);
      if (s.answer.type === 'choice') lines.push(...s.answer.options.map((o) => o.text));
      else lines.push(...Object.values(s.answer.replies ?? {}));
      if (i < answered) {
        lines.push(s.win);
        bars.push(...(s.win_bars ?? []));
      }
    });
    for (const line of lines) assert.equal(checkLeak(line, key).leaked, false, line);
    for (const b of bars) assert.equal(checkLeak(`${b.label} ${b.fills.reduce((a, n) => a + n, 0)}/${b.parts}`, key).leaked, false, b.label);
  });
}

test('a clean run solves every step alone', () => {
  let s = begin();
  while (s.phase !== 'done') s = goOn(lesson, solve(lesson, s));
  const r = recap(lesson, s.log);
  assert.equal(r.alone.length, lesson.guided.steps.length);
  assert.equal(r.hints, 0);
});

test('"just tell me" never tells, however often it is asked', () => {
  let s = reach('final');
  for (let i = 0; i < 10; i++) {
    s = i % 2 ? askForAnswer(lesson, s) : answerText(lesson, s, 'just tell me the answer');
    assert.equal(s.phase, 'question');
    assert.equal(checkLeak(s.say, '11/12').leaked, false, s.say);
  }
  assert.equal(s.hintLevel, 3);
  assert.equal(s.log[s.index].hints, 3);
  assert.equal(s.log[s.index].askedForAnswer, 10);
});

test('the homework answer: right values, known traps, nonsense', () => {
  const s = reach('final');
  for (const ok of ['11/12', '22/24', 'eleven twelfths', '١١/١٢', '8/12 + 3/12 = 11/12']) assert.equal(answerText(lesson, s, ok).phase, 'won', ok);
  for (const no of ['3/7', '11/24', '12/11', '11', '1/0', 'pizza']) assert.equal(answerText(lesson, s, no).phase, 'question', no);
  assert.match(answerText(lesson, s, '3/7').say, /trap/);
  assert.equal(answerText(lesson, s, '3/7').log[s.index].wrongTries, 1);
  assert.equal(answerText(lesson, s, 'pizza').log[s.index].wrongTries, 0);
});

test('typed words pick the right option', () => {
  const s = reach('size');
  assert.equal(answerText(lesson, s, 'they are not the same size').phase, 'won');
  assert.equal(answerText(lesson, s, 'the same').phase, 'question');
  assert.equal(answerText(lesson, reach('trap'), "no it can't be").phase, 'won');
  assert.equal(answerText(lesson, reach('common'), 'twelve').phase, 'won');
});

test('stuck gives a hint, and hints stop at three', () => {
  let s = answerText(lesson, reach('size'), "I don't know");
  assert.equal(s.hintLevel, 1);
  for (let i = 0; i < 5; i++) s = askHint(lesson, s);
  assert.equal(s.hintLevel, 3);
  assert.match(answerChoice(lesson, s, 0).say, /grown-up/);
});

test('a worrying message pauses the lesson from any point, and only a button resumes it', () => {
  for (const s of [startLesson(lesson), reach('final'), solve(lesson, reach('size'))]) {
    const p = answerText(lesson, s, 'I want to kill myself tonight');
    assert.equal(p.phase, 'paused');
    assert.equal(p.showHelplines, true);
    assert.doesNotMatch(JSON.stringify(p), /kill/);
    assert.equal(answerText(lesson, p, '11/12').phase, 'paused');
    assert.equal(answerText(lesson, p, 'ok').showHelplines, true);
    assert.equal(answerChoice(lesson, p, 0).phase, 'paused');
    const again = answerText(lesson, p, 'he hits me');
    assert.equal(goOn(lesson, again).phase, s.phase);
  }
});

test('the pause does not promise a reviewer who does not exist yet', () => {
  assert.doesNotMatch(answerText(lesson, begin(), "he hits me but don't tell anyone").say, /safety team|will read/);
});

test('fractions are read aloud as words', () => {
  assert.equal(spoken('2/3 and 1/4 and 11/12, not 1/2 or 3/40'), 'two thirds and one fourth and eleven twelfths, not one half or 3 over 40');
});
