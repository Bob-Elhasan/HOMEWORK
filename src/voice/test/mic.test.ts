import test from 'node:test';
import assert from 'node:assert/strict';
import { createMic, type EndReason, type Recognizer } from '../mic-core.ts';

function fake() {
  const calls: string[] = [];
  let on: Parameters<Recognizer['start']>[1];
  const recognizer: Recognizer = {
    handsFree: true,
    where: 'phone',
    support: async () => 'yes',
    download: async () => {},
    start: (_h, handlers) => {
      calls.push('start');
      on = handlers;
    },
    finish: () => calls.push('finish'),
    cancel: () => calls.push('cancel'),
    problem: () => undefined,
  };
  const mic = createMic(recognizer);
  return { mic, calls, open: () => on.onOpen(), close: () => on.onClose(), end: (text: string, why: EndReason = 'done') => on.onEnd(text, why) };
}
const quiet = { onHeard: () => assert.fail('heard'), onNothing: () => assert.fail('nothing') };

test('the microphone never opens until a parent allows it', async () => {
  const { mic, calls } = fake();
  await mic.checkSupport();
  assert.equal(mic.get().status, 'off');
  assert.equal(mic.listen(quiet), false);
  mic.setAllowed(false);
  assert.equal(mic.listen(quiet), false);
  assert.deepEqual(calls, []);
  mic.setAllowed(true);
  assert.equal(mic.listen(quiet), true);
});

test('listening shows only while the microphone is really open', async () => {
  const { mic, open, end } = fake();
  await mic.checkSupport();
  mic.setAllowed(true);
  const heard: string[] = [];
  mic.listen({ onHeard: (t) => heard.push(t), onNothing: quiet.onNothing });
  assert.equal(mic.get().status, 'opening');
  open();
  assert.equal(mic.get().status, 'listening');
  assert.equal(mic.listen(quiet), false);
  end(' eight ');
  assert.equal(mic.get().status, 'ready');
  assert.deepEqual(heard, ['eight']);
});

test('once the microphone is closed it stops showing as listening, even with the words still coming', async () => {
  const { mic, open, close, end } = fake();
  await mic.checkSupport();
  mic.setAllowed(true);
  const heard: string[] = [];
  mic.listen({ onHeard: (t) => heard.push(t), onNothing: quiet.onNothing });
  // Closing before it ever opened changes nothing.
  close();
  assert.equal(mic.get().status, 'opening');
  open();
  assert.equal(mic.get().status, 'listening');
  close();
  assert.equal(mic.get().status, 'opening');
  // Still busy, so a second listener has to wait.
  assert.equal(mic.listen(quiet), false);
  end('three quarters');
  assert.equal(mic.get().status, 'ready');
  assert.deepEqual(heard, ['three quarters']);
});

test('switching it off mid-sentence closes it and drops the words', async () => {
  const { mic, calls, open, end } = fake();
  await mic.checkSupport();
  mic.setAllowed(true);
  mic.listen(quiet);
  open();
  mic.setAllowed(false);
  assert.equal(calls.at(-1), 'cancel');
  assert.equal(mic.get().status, 'off');
  end('too late');
  assert.equal(mic.get().status, 'off');
});

test('silence and failures are "nothing", and a refusal by the phone turns to tapping', async () => {
  const { mic, end } = fake();
  await mic.checkSupport();
  mic.setAllowed(true);
  let nothing = 0;
  const l = { onHeard: quiet.onHeard, onNothing: () => nothing++ };
  mic.listen(l);
  end('');
  mic.listen(l);
  end('', 'denied');
  assert.equal(nothing, 2);
  assert.equal(mic.get().status, 'unavailable');
});
