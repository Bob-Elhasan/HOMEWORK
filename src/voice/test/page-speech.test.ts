import test, { mock, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import type { Voice } from '../own-voice.ts';
import { createPageSpeaker, type Line, type Synth } from '../page-speech.ts';

type Said = Line & { text: string };
interface Kind {
  voices?: Voice[];
  lang?: string;
  /** Like an iPhone: nothing is said until the page has spoken from inside a touch. */
  needsTouch?: boolean;
  /** Like Safari: a line that follows a cancel this closely is said, but nobody is told. 'always' never tells. */
  quietAfterCancelMs?: number | 'always';
  /** How long a line takes to say. */
  speechMs?: (text: string) => number;
}

/** A stand-in for a browser's speech, with the habits of the real ones. */
function browser({ voices = [{ lang: 'en-US', localService: true, name: 'Samantha' }], lang = 'en-US', needsTouch = false, quietAfterCancelMs = 0, speechMs = (text) => text.length * 50 }: Kind = {}) {
  const log: string[] = [];
  let queue: { line: Said; quiet: boolean }[] = [];
  let now: { line: Said; quiet: boolean } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let unlocked = !needsTouch;
  let inTouch = false;
  let cancelledAt = -Infinity;
  const pump = () => {
    if (now || queue.length === 0) return;
    const next = queue.shift()!;
    now = next;
    timer = setTimeout(() => {
      log.push(`said: ${next.line.text}`);
      if (!next.quiet) next.line.onstart?.();
      timer = setTimeout(() => {
        now = undefined;
        if (!next.quiet) next.line.onend?.();
        pump();
      }, speechMs(next.line.text));
    }, 20);
  };
  const synth: Synth = {
    get speaking() {
      return now !== undefined;
    },
    get pending() {
      return queue.length > 0;
    },
    getVoices: () => voices,
    speak(line) {
      const said = line as Said;
      if (!unlocked) {
        if (!inTouch) return void log.push(`ignored: ${said.text}`);
        unlocked = true;
      }
      queue.push({ line: said, quiet: quietAfterCancelMs === 'always' || Date.now() - cancelledAt < quietAfterCancelMs });
      pump();
    },
    cancel() {
      log.push('cancel');
      cancelledAt = Date.now();
      clearTimeout(timer);
      queue = [];
      now = undefined;
    },
  };
  const lines: Said[] = [];
  const speaker = createPageSpeaker({
    synth: () => synth,
    line: (text) => {
      const line: Said = { text, lang: '', voice: null, volume: 1, pitch: 1, rate: 1, onstart: null, onend: null, onerror: null };
      lines.push(line);
      return line;
    },
    lang: () => lang,
  });
  /** What a touch does: the page may speak while it lasts. */
  const touch = (during: () => void) => {
    inTouch = true;
    try {
      during();
    } finally {
      inTouch = false;
    }
  };
  return { speaker, log, lines, touch };
}

/** Lets the clock run, a little at a time, so that waiting code wakes up in order. */
async function pass(ms: number) {
  for (let t = 0; t < ms; t += 10) {
    mock.timers.tick(10);
    for (let i = 0; i < 6; i++) await Promise.resolve();
  }
}
const clock = (t: TestContext) => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  t.after(() => mock.timers.reset());
};
/** Says a line and notes when it began and ended, in milliseconds on the test's clock. */
function say(speaker: ReturnType<typeof browser>['speaker'], text: string) {
  const heard: { began?: number; ended?: number } = {};
  void speaker.speak(text, { age: 0.5, onStart: () => (heard.began = Date.now()), onEnd: () => (heard.ended = Date.now()) });
  return heard;
}

test('a line is said with a real voice of the device, and the app hears it begin and end', async (t) => {
  clock(t);
  const { speaker, log, lines } = browser({ voices: [{ lang: 'en-US', localService: true, name: 'Albert' }, { lang: 'en-US', localService: true, name: 'Samantha' }, { lang: 'en-US', localService: false, name: 'Network' }] });
  const heard = say(speaker, 'Hello there');
  await pass(1000);
  assert.deepEqual(log, ['said: Hello there']);
  assert.equal(lines[0]!.voice?.name, 'Samantha');
  assert.equal(lines[0]!.lang, 'en-US');
  assert.ok(heard.began !== undefined && heard.ended !== undefined && heard.ended > heard.began);
});

test('nothing is cancelled when nothing is being said', async (t) => {
  clock(t);
  const { speaker, log } = browser();
  const first = say(speaker, 'One');
  await pass(600);
  assert.ok(first.ended);
  speaker.stop();
  const second = say(speaker, 'Two');
  await pass(600);
  assert.deepEqual(log, ['said: One', 'said: Two']);
  assert.ok(second.ended);
});

test('a line that is stopped never reports its end, and the next line waits a moment after the cut', async (t) => {
  clock(t);
  // Like Safari: a line spoken within 200 ms of a cancel is said, but its beginning and end go unreported.
  const { speaker, log } = browser({ quietAfterCancelMs: 200 });
  const first = say(speaker, 'A long line that gets cut off');
  await pass(300);
  assert.ok(first.began);
  const cutAt = Date.now();
  speaker.stop();
  const second = say(speaker, 'Next');
  await pass(1500);
  assert.equal(first.ended, undefined);
  assert.deepEqual(log, ['said: A long line that gets cut off', 'cancel', 'said: Next']);
  assert.ok(second.began! - cutAt >= 250, `the next line began ${second.began! - cutAt} ms after the cut`);
  assert.ok(second.ended);
});

test('a browser that never says a line began or ended is still followed, and a long line is not cut off', async (t) => {
  clock(t);
  const { speaker, log } = browser({ quietAfterCancelMs: 'always', speechMs: () => 6000 });
  const heard = say(speaker, 'A long line');
  await pass(600);
  assert.ok(heard.began !== undefined && heard.began <= 400, 'heard to begin from the browser saying it is talking');
  await pass(5000);
  assert.equal(heard.ended, undefined);
  await pass(1200);
  assert.ok(heard.ended !== undefined && heard.ended >= 6000 && heard.ended <= 6900, `ended at ${heard.ended}`);
  assert.deepEqual(log, ['said: A long line']);
});

test('on an iPhone nothing is said before a touch, and the words stay on screen instead', async (t) => {
  clock(t);
  const { speaker, log } = browser({ needsTouch: true });
  const heard = say(speaker, 'Hello');
  await pass(3900);
  assert.equal(heard.ended, undefined);
  await pass(400);
  assert.equal(heard.began, undefined);
  assert.ok(heard.ended, 'the line is over once it could be read');
  assert.deepEqual(log, ['ignored: Hello']);
});

test('on an iPhone the first touch opens the voice, and the silent line is not cut off by Eko\'s first words', async (t) => {
  clock(t);
  const { speaker, log, touch } = browser({ needsTouch: true, quietAfterCancelMs: 200 });
  // A touch the phone does not count, such as the start of one.
  assert.equal(speaker.prime(), false);
  assert.deepEqual(log, ['ignored:  ']);
  // The end of the same touch counts. The app answers it by stopping and speaking.
  let heard: ReturnType<typeof say> | undefined;
  touch(() => {
    assert.equal(speaker.prime(), false);
    speaker.stop();
    heard = say(speaker, 'Hi, I am Eko');
  });
  await pass(1500);
  assert.deepEqual(log, ['ignored:  ', 'said:  ', 'said: Hi, I am Eko']);
  assert.ok(heard!.began && heard!.ended);
  // From here on there is nothing left to open.
  assert.equal(speaker.prime(), true);
  const later = say(speaker, 'Later, with no touch');
  await pass(1500);
  assert.ok(later.ended);
  assert.ok(!log.includes('cancel'));
});

test('a touch while Eko is talking adds nothing, and after a few tries the page stops trying', async (t) => {
  clock(t);
  const { speaker, log, touch } = browser();
  const heard = say(speaker, 'Talking already');
  await pass(100);
  touch(() => assert.equal(speaker.prime(), true, 'the line began, so the voice is open'));
  await pass(1500);
  assert.ok(heard.ended);
  assert.deepEqual(log, ['said: Talking already']);

  // A phone that never lets the silent line through.
  const stuck = browser({ needsTouch: true });
  for (let i = 0; i < 6; i++) assert.equal(stuck.speaker.prime(), false);
  assert.equal(stuck.speaker.prime(), true);
  assert.equal(stuck.log.length, 6);
});

test('the silent line that opens the voice never goes to a voice on a server', async (t) => {
  clock(t);
  const server = { lang: 'en-US', localService: false, name: 'On a server', default: true };
  const mixed = browser({ voices: [server, { lang: 'en-US', localService: true, name: 'Samantha' }], needsTouch: true });
  mixed.touch(() => mixed.speaker.prime());
  await pass(200);
  assert.equal(mixed.lines[0]!.voice?.name, 'Samantha');
  assert.equal(mixed.lines[0]!.volume, 0);
  assert.equal(mixed.lines[0]!.lang, 'en-US');

  // The device has voices of its own, and none for this language: Eko will not speak, so nothing is said at all.
  const none = browser({ voices: [server, { lang: 'fr-FR', localService: true, name: 'Thomas' }] });
  none.touch(() => assert.equal(none.speaker.prime(), false));
  await pass(200);
  assert.deepEqual(none.log, []);
  assert.equal(none.lines.length, 0);
});

test('with no voice of its own for the language, the words stay on screen for as long as reading takes', async (t) => {
  clock(t);
  const { speaker, log, lines } = browser({ lang: 'ar' });
  const text = 'مرحبًا! أنا إيكو.';
  const heard = say(speaker, text);
  await pass(1200 + text.length * 55 - 50);
  assert.equal(heard.ended, undefined);
  await pass(100);
  assert.ok(heard.ended);
  assert.equal(heard.began, undefined);
  assert.deepEqual(log, []);
  assert.equal(lines.length, 0);
});

test('a browser with no list of voices picks for itself, and is asked to wait for the list only once', async (t) => {
  clock(t);
  const { speaker, lines } = browser({ voices: [] });
  const first = say(speaker, 'One');
  await pass(1100);
  assert.equal(lines.length, 0, 'still waiting for the list');
  await pass(600);
  assert.equal(lines[0]!.voice, null);
  assert.equal(lines[0]!.lang, 'en-US');
  assert.ok(first.ended);
  const second = say(speaker, 'Two');
  await pass(100);
  assert.equal(lines.length, 2, 'no second wait');
  await pass(500);
  assert.ok(second.ended);
});
