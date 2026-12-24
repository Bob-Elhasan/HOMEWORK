import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLeak } from '../../../supabase/functions/_shared/tutor/leak-filter.ts';
import { answerChoice, answerSpoken, answerText, askForAnswer, askHint, boardOf, currentStep, goOn, nextBeat, noReply, notWhatISaid, recap, skipExample, startLesson, type LessonState } from '../engine.ts';
import { LESSONS } from './all-lessons.ts';
import { spoken } from '../../voice/spoken.ts';
import type { GuidedLesson } from '../types.ts';

const lesson = LESSONS.find((l) => l.id === 'ma.g5.fractions.add-unlike')!;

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

test('a misheard reply costs nothing, and brings up answers to tap', () => {
  let s = answerSpoken(lesson, reach('size'), 'purple monkey', false);
  assert.equal(s.phase, 'question');
  assert.equal(s.tapHelp, true);
  assert.deepEqual(s.log[s.index], { id: 'size', hints: 0, wrongTries: 0, askedForAnswer: 0, solved: false });
  assert.equal(s.heard, undefined);
  s = answerSpoken(lesson, reach('final'), 'eleven', false);
  assert.equal(s.tapHelp, false);
  s = answerSpoken(lesson, s, 'mumble', false);
  assert.equal(s.tapHelp, true);
  assert.equal(s.log[s.index].wrongTries, 0);
  s = noReply(lesson, reach('final'));
  assert.equal(s.log[s.index].wrongTries, 0);
  assert.equal(answerSpoken(lesson, reach('final'), '11 12', false).draft, '11/12');
});

test('"that\'s not what I said" takes a spoken wrong answer back completely', () => {
  const before = reach('final');
  const wrong = answerSpoken(lesson, before, 'five twelfths', false);
  assert.equal(wrong.heard, '5/12');
  assert.equal(wrong.log[wrong.index].wrongTries, 1);
  const back = notWhatISaid(lesson, wrong);
  assert.deepEqual(back.log, before.log);
  assert.equal(back.hintLevel, before.hintLevel);
  assert.equal(notWhatISaid(lesson, back), back);
});

test('a spoken answer counts as the child\'s own only when no list was showing', () => {
  assert.equal(answerSpoken(lesson, reach('size'), 'different', false).log[0].spoken, true);
  assert.equal(answerSpoken(lesson, reach('size'), 'different', true).log[0].spoken, undefined);
  assert.equal(answerChoice(lesson, reach('size'), 1).log[0].spoken, undefined);
});

test('worked example: on request, on the third hint, and always back to the question', () => {
  let s = answerSpoken(lesson, reach('final'), 'can you show me', false);
  assert.equal(s.log[s.index].hints, 1);
  assert.equal(s.explain?.beat, 0);
  assert.notDeepEqual(boardOf(lesson, s).board, s.board);
  while (s.explain) s = nextBeat(lesson, s);
  assert.equal(s.say, currentStep(lesson, s).say);
  assert.deepEqual(boardOf(lesson, s).board, { kind: 'bars', bars: currentStep(lesson, s).bars });

  s = askHint(lesson, askHint(lesson, askHint(lesson, reach('final'))));
  assert.equal(s.explain?.then, 'hint');
  assert.equal(skipExample(lesson, s).say, currentStep(lesson, s).hints[2]);
  assert.equal(answerText(lesson, s, '11/12').phase, 'won');
  assert.equal(answerText(lesson, s, '11/12').explain, undefined);
});

test('a worrying thing said out loud pauses the lesson and is not kept', () => {
  const p = answerSpoken(lesson, reach('size'), 'I want to kill myself');
  assert.equal(p.phase, 'paused');
  assert.doesNotMatch(JSON.stringify(p), /kill/);
});
