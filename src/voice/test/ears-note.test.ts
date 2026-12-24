import test from 'node:test';
import assert from 'node:assert/strict';
import { begun, BELIEVED_MS, failed, left, noRoom, planFor, readNote, STOPPED, worked, writeNote, type Note } from '../ears-note.ts';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;
const plan = (note: Note, now = NOW) => planFor(note, now).plan;
/** What the browser would hold after these steps, read back the way the page reads it. */
const kept = (note: Note) => readNote(writeNote(note));

test('a browser that has never fetched the speech pack is asked, and never started by itself', () => {
  assert.equal(plan(readNote(null)), 'ask');
  assert.equal(plan(readNote('')), 'ask');
  assert.equal(plan(readNote('not a note')), 'ask');
  assert.equal(plan(readNote('{"ok":"yes","open":-3,"no":7}')), 'ask');
});

test('a browser that fetched the pack with the first version of the site still starts by itself', () => {
  assert.equal(plan(readNote('1')), 'auto');
});

test('after a start that worked, the engine starts by itself on the next visit', () => {
  let note = begun(readNote(null), NOW);
  assert.equal(plan(kept(note)), 'ask', 'still fetching: a visit in another tab is not started by itself');
  note = worked(NOW + 60_000);
  assert.equal(plan(kept(note), NOW + 30 * DAY), 'auto');
});

test('an engine that takes the page down twice in a row is not started again, so the page can be opened', () => {
  let note = worked(NOW);
  // First visit: the engine starts, and the page dies before it answers.
  note = begun(kept(note), NOW + DAY);
  assert.equal(plan(kept(note), NOW + DAY), 'auto', 'once can be bad luck');
  // Second visit: the same again.
  note = begun(kept(note), NOW + DAY + 1000);
  const third = planFor(kept(note), NOW + DAY + 2000);
  assert.deepEqual(third, { plan: 'no', why: STOPPED });
});

test('leaving the page while the engine is busy is not held against the device', () => {
  let note = worked(NOW);
  for (let visit = 0; visit < 5; visit++) {
    note = begun(kept(note), NOW + visit);
    note = left(kept(note));
  }
  assert.equal(plan(kept(note), NOW + 10), 'auto');
  assert.equal(left(readNote(null)).open, 0, 'never below nothing');
});

test('a device with no room for the engine is told once, and not asked to fetch 60 MB again', () => {
  let note = begun(readNote(null), NOW);
  note = failed(kept(note), 'no available backend found. ERR: [wasm] RangeError: Out of memory', NOW + 5);
  assert.deepEqual(planFor(kept(note), NOW + 10), { plan: 'no', why: 'no available backend found. ERR: [wasm] RangeError: Out of memory' });
  for (const why of ['RangeError: WebAssembly.Memory(): could not allocate memory', 'no_engine_room (Out of memory)', 'std::bad_alloc', "Can't create a session. failed to allocate a buffer of size 20243286"]) assert.ok(noRoom(why), why);
});

test('a connection that drops is never held against the device', () => {
  for (const why of ['TypeError: Failed to fetch', 'TypeError: Load failed', 'NetworkError when attempting to fetch resource.', 'Could not locate file: "/asr/models/x/config.json".', 'Error (503) occurred while trying to load file']) {
    let note = readNote(null);
    for (let go = 0; go < 6; go++) note = failed(kept(begun(kept(note), NOW + go)), why, NOW + go);
    assert.equal(plan(kept(note), NOW + 10), 'ask', why);
    assert.equal(kept(note).open, 0, why);
  }
});

test('a failure nobody can name cannot go round for ever: the second in a row ends it, and says why', () => {
  let note = failed(begun(readNote(null), NOW), 'worker_failed', NOW);
  assert.equal(plan(kept(note), NOW + 1), 'ask');
  note = failed(begun(kept(note), NOW + 2), 'worker_failed', NOW + 3);
  assert.deepEqual(planFor(kept(note), NOW + 4), { plan: 'no', why: 'worker_failed' });
});

test('a start that works wipes the slate', () => {
  let note = failed(begun(readNote(null), NOW), 'something odd', NOW);
  note = begun(kept(note), NOW + 1);
  note = worked(NOW + 2);
  note = begun(kept(note), NOW + 3);
  assert.equal(plan(kept(note), NOW + 4), 'auto');
});

test('a "cannot" is believed for a week. Then one more try is allowed, and one more failure brings it back', () => {
  const noRoomNote = failed(begun(readNote(null), NOW), 'Out of memory', NOW);
  assert.equal(plan(kept(noRoomNote), NOW + BELIEVED_MS - 1), 'no');
  assert.equal(plan(kept(noRoomNote), NOW + BELIEVED_MS), 'ask');

  let died = begun(begun(worked(NOW), NOW + 1), NOW + 2);
  assert.equal(plan(kept(died), NOW + 3), 'no');
  const later = NOW + 2 + BELIEVED_MS;
  assert.equal(plan(kept(died), later), 'auto', 'one more try');
  died = begun(kept(died), later);
  assert.equal(plan(kept(died), later + 1), 'no', 'and it died again');
  assert.equal(plan(kept(worked(later + 2)), later + 3), 'auto');
});
