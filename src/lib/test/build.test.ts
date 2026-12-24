import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { CHILDREN, religionWaits, TEST_BUILD } from '../build.ts';

const release = (env: Record<string, string> = {}) => {
  const { EXPO_PUBLIC_RELIGION_DRAFTS: _, ...clean } = process.env;
  const r = spawnSync(process.execPath, ['scripts/check-release.mts'], { encoding: 'utf8', env: { ...clean, ...env } });
  return { failed: r.status !== 0, says: r.stdout + r.stderr };
};

test('the release check fails while this is a test build, and says what is still inside', () => {
  const { failed, says } = release();
  assert.equal(failed, TEST_BUILD, says);
  if (TEST_BUILD) for (const what of ['TEST_BUILD is true', 'no teacher has signed', 'skips setup', 'class switch', '2 days ahead']) assert.match(says, new RegExp(what));
  assert.match(says, /Lessons children would see: \d+ of \d+/);
});

test('the release check never lets the religion switch through', () => {
  const { failed, says } = release({ EXPO_PUBLIC_RELIGION_DRAFTS: '1' });
  assert.equal(failed, true);
  assert.match(says, /EXPO_PUBLIC_RELIGION_DRAFTS is 1/);
});

test('religion drafts wait unless both switches are on', () => {
  assert.equal(religionWaits(CHILDREN), true);
  assert.equal(religionWaits({ test: true, religionDrafts: false }), true);
  assert.equal(religionWaits({ test: false, religionDrafts: true }), true);
  assert.equal(religionWaits({ test: true, religionDrafts: true }), false);
});
