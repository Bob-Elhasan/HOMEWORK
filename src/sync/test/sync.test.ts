import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY, type LessonProgress, type OpenRun, type Progress, type SavedRun } from '../../lesson/progress.ts';
import { childRow, createClient } from '../client.ts';
import { forServer, mergeProgress } from '../merge.ts';
import { clientFor, syncProgress } from '../sync.ts';

const run = (on: string, hints = 0, id = 'size'): SavedRun => ({ on, log: [{ id, hints, wrongTries: 0, askedForAnswer: 0, solved: true }] });
const open = (on: string, hintLevel = 0): OpenRun => ({ on, log: [{ id: 'size', hints: 0, wrongTries: 0, askedForAnswer: 0, solved: false }], phase: 'question', index: 0, hintLevel });
const of = (row: Partial<LessonProgress>, id = 'a'): Progress => ({ version: 1, lessons: { [id]: { finished: [], reviews: [], ...row } } });
const days = (p: Progress) => p.lessons.a.finished.map((r) => r.on);

test('a finished lesson is never lost, from either side', () => {
  const phone: Progress = { version: 1, lessons: { ...of({ finished: [run('2027-01-03')] }).lessons, ...of({ finished: [run('2027-01-01')] }, 'b').lessons } };
  const server: Progress = { version: 1, lessons: { ...of({ finished: [run('2027-01-01'), run('2027-01-03')] }).lessons, ...of({ finished: [run('2027-01-02')] }, 'c').lessons } };
  const m = mergeProgress(phone, server);
  assert.deepEqual(days(m), ['2027-01-01', '2027-01-03']);
  assert.deepEqual(Object.keys(m.lessons), ['a', 'b', 'c']);
  assert.deepEqual(mergeProgress(EMPTY, server), server);
  assert.deepEqual(mergeProgress(phone, EMPTY), phone);
});

test('on the same day the phone has the last word, and its own order is kept', () => {
  const D = '2027-01-01';
  const m = mergeProgress(of({ finished: [run(D, 1), run(D, 0)] }), of({ finished: [run(D, 1), run(D, 3), run(D, 0)] }));
  assert.deepEqual(m.lessons.a.finished.map((r) => r.log[0].hints), [1, 3, 0]);
  assert.equal(mergeProgress(of({ finished: [run(D, 2)] }), of({ finished: [run(D, 3)] })).lessons.a.finished.at(-1)!.log[0].hints, 2);
  // Two runs that look alike are still two runs.
  assert.equal(mergeProgress(of({ finished: [run(D), run(D)] }), of({ finished: [run(D)] })).lessons.a.finished.length, 2);
});

test('the first run and the newest ones are kept, like on the phone', () => {
  const all = Array.from({ length: 14 }, (_, i) => run(`2027-01-${String(i + 1).padStart(2, '0')}`));
  const m = mergeProgress(of({ finished: all.slice(4) }), of({ finished: all.slice(0, 10) }));
  assert.deepEqual(days(m), [all[0], ...all.slice(5)].map((r) => r.on));
  const reviews = Array.from({ length: 25 }, (_, i) => run(`2027-02-${String(i + 1).padStart(2, '0')}`));
  assert.deepEqual(mergeProgress(of({ reviews: reviews.slice(10) }), of({ reviews: reviews.slice(0, 20) })).lessons.a.reviews, reviews.slice(5));
});

test('the lesson left open: newer wins, the phone wins a tie, and a finished one does not come back', () => {
  const openOf = (p: Partial<LessonProgress>, s: Partial<LessonProgress>) => mergeProgress(of(p), of(s)).lessons.a.open;
  assert.equal(openOf({ open: open('2027-01-02', 1) }, { open: open('2027-01-02', 2) })?.hintLevel, 1);
  assert.equal(openOf({ open: open('2027-01-02', 1) }, { open: open('2027-01-03', 2) })?.hintLevel, 2);
  assert.equal(openOf({}, { open: open('2027-01-03', 2) })?.hintLevel, 2);
  assert.equal(openOf({ finished: [run('2027-01-03')] }, { open: open('2027-01-03') }), undefined);
  assert.equal(openOf({ open: open('2027-01-02') }, { finished: [run('2027-01-03')] }), undefined);
  // Both sides know the finished run, so this is a second go.
  assert.ok(openOf({ finished: [run('2027-01-03')] }, { finished: [run('2027-01-03')], open: open('2027-01-03') }));
});

test('the class topic: the phone decides, and a new phone takes the saved one', () => {
  const server = { ...of({ finished: [run('2027-01-01')] }), classLesson: 's' };
  assert.equal(mergeProgress({ ...EMPTY, classLesson: 'p' }, server).classLesson, 'p');
  assert.equal(mergeProgress(EMPTY, server).classLesson, 's');
  assert.equal(mergeProgress(of({ finished: [run('2027-01-01')] }), server).classLesson, undefined);
});

test('merging random histories: nothing finished is lost, and merging again changes nothing', () => {
  let seed = 7;
  const pick = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const side = (): Progress => {
    const p: Progress = { version: 1, lessons: {} };
    for (const id of ['a', 'b', 'c'].slice(pick(3))) {
      const runs = () => Array.from({ length: pick(5) }, () => run(`2027-01-0${1 + pick(4)}`, pick(2))).sort((x, y) => x.on.localeCompare(y.on));
      p.lessons[id] = { ...(pick(2) === 0 && { open: open(`2027-01-0${1 + pick(4)}`, pick(3)) }), finished: runs(), reviews: runs() };
    }
    return p;
  };
  for (let n = 0; n < 2000; n++) {
    const [phone, server] = [side(), side()];
    const m = mergeProgress(phone, server);
    for (const s of [phone, server]) {
      for (const [id, row] of Object.entries(s.lessons)) {
        const kept = m.lessons[id].finished.map((r) => JSON.stringify(r));
        for (const r of row.finished) assert.ok(kept.includes(JSON.stringify(r)));
      }
    }
    assert.deepEqual(mergeProgress(m, m), m);
    assert.deepEqual(mergeProgress(m, server).lessons, m.lessons);
  }
});

test('religion lessons and anything the server would refuse stay on the phone', () => {
  const lots = { ...run('2027-01-01'), log: [{ id: 'size', hints: 0, wrongTries: 5000, askedForAnswer: 0, solved: true }] };
  const sent = forServer({
    version: 1,
    classLesson: 'is.g4.nat.x',
    lessons: { ...of({ finished: [run('2027-01-01')] }, 'is.g4.nat.x').lessons, ...of({ open: open('2027-01-01') }, 'ch.g4.nat.x').lessons, ...of({}, 'empty').lessons, ...of({ finished: [lots, run('2027-02-31')] }).lessons },
  });
  assert.deepEqual(Object.keys(sent.lessons), ['a']);
  assert.equal(sent.classLesson, undefined);
  assert.deepEqual(sent.lessons.a.finished.map((r) => r.log[0].wrongTries), [999]);

  const row = childRow({ name: 'Nour', system: 'national', grade: 4, subjects: ['arabic', 'religion-christian'], lang: 'ar' });
  assert.deepEqual(row, { nickname: 'Nour', curriculum: 'national', grade: 4, subjects: ['arabic'], app_language: 'ar' });
});

const URL_ = 'https://example.test';
const never: typeof fetch = () => assert.fail('nothing may leave the phone');
const token = async () => 'jwt';

test('without the two settings, or without a parent signed in, nothing leaves the phone', async () => {
  for (const s of [{}, { url: URL_ }, { anonKey: 'k' }, { url: 'http://example.test', anonKey: 'k' }]) {
    const c = createClient({ ...s, token, fetch: never });
    assert.equal(c.on, false);
    assert.deepEqual(await syncProgress(c, 'kid', () => EMPTY), { status: 'off' });
    assert.deepEqual(await c.eraseChild('kid'), { status: 'off' });
    assert.deepEqual(await c.lessons('ib', 4), { status: 'off' });
  }
  assert.equal(clientFor(token).on, false, 'this build has no server');
  const out = createClient({ url: URL_, anonKey: 'k', token: async () => null, fetch: never });
  assert.deepEqual(await syncProgress(out, 'kid', () => EMPTY), { status: 'signed_out' });
});

const answer = (status: number, body: unknown) => new Response(body === null ? null : JSON.stringify(body), { status });

test('a sync joins both sides, and tries again when another phone got there first', async () => {
  const calls: { url: string; body: any }[] = [];
  const other = of({ finished: [run('2027-01-02')] }, 'b');
  const religion = of({ finished: [run('2027-01-01')] }, 'is.x').lessons;
  let phone = of({ finished: [run('2027-01-01')] });
  const replies = [
    () => answer(200, { revision: 1, progress: EMPTY }),
    () => {
      // The child finishes a lesson while the phone is waiting.
      phone = { version: 1, lessons: { ...phone.lessons, ...of({ finished: [run('2027-01-03')] }, 'c').lessons, ...religion } };
      return answer(200, { saved: false, revision: 2, progress: other });
    },
    () => answer(200, { saved: true, revision: 3 }),
  ];
  const c = createClient({
    url: `${URL_}/`,
    anonKey: 'k',
    token,
    fetch: async (url, init) => {
      calls.push({ url: String(url), body: JSON.parse(String(init!.body)) });
      assert.equal((init!.headers as Record<string, string>).Authorization, 'Bearer jwt');
      return replies.shift()!();
    },
  });
  const r = await syncProgress(c, 'kid', () => phone);
  assert.ok(r.status === 'ok');
  assert.deepEqual(Object.keys(r.value.lessons).sort(), ['a', 'b', 'c', 'is.x']);
  assert.deepEqual(calls.map((x) => x.url), ['load_progress', 'save_progress', 'save_progress'].map((n) => `${URL_}/rest/v1/rpc/${n}`));
  assert.equal(calls[2].body.p_revision, 2);
  assert.deepEqual(Object.keys(calls[2].body.p_progress.lessons).sort(), ['a', 'b', 'c']);
});

test('what can go wrong is told apart', async () => {
  const reply = (f: typeof fetch) => createClient({ url: URL_, anonKey: 'k', token, fetch: f, timeoutMs: 20 }).loadProgress('kid');
  assert.deepEqual(await reply(async () => answer(403, { message: 'no consent: progress' })), { status: 'refused', reason: 'no consent: progress' });
  assert.deepEqual(await reply(async () => answer(401, {})), { status: 'signed_out' });
  assert.deepEqual(await reply(async () => answer(503, {})), { status: 'offline' });
  assert.deepEqual(await reply(async () => { throw new TypeError('no network'); }), { status: 'offline' });
  assert.deepEqual(await reply((_, init) => new Promise((_ok, no) => init!.signal!.addEventListener('abort', () => no(new Error('aborted'))))), { status: 'offline' });
  // A damaged copy can't break the phone.
  assert.deepEqual(await reply(async () => answer(200, { revision: 4, progress: 'junk' })), { status: 'ok', value: { revision: 4, progress: EMPTY } });
});

test('a published lesson arrives exactly as it was signed', async () => {
  let asked = '';
  const c = createClient({ url: URL_, anonKey: 'k', token, fetch: async (u) => ((asked = decodeURIComponent(String(u))), answer(200, [{ body: { id: 'x', review_needed: 'religion_specialist' } }])) });
  assert.deepEqual(await c.lessons('national', 4), { status: 'ok', value: [{ id: 'x', review_needed: 'religion_specialist' }] });
  assert.ok(asked.includes('systems=cs.["national"]') && asked.includes('status=eq.published') && asked.includes('grade=eq.4'));
});
