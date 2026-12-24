// The part the two web builds share: export the app for the web and hand back
// its code as one piece of text, with the fonts inside it.
//   scripts/build-preview.mjs  packs it into one HTML file, for the page inside Claude.
//   scripts/build-site.mjs     makes a small web site of it, for the app's own address.
//
// Religion lessons and lessons on hold are not hidden. They are not in the
// export at all. For the length of the export src/lesson/lessons.ts lists only
// the others, and then the full list is put back, also when the export fails.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isHeld } from '../src/lesson/held.ts';
import { allLessons, listing, OUT as LIST } from './build-lessons.mjs';

const religion = (l) => l.subject.startsWith('religion-') || l.body.review_needed === 'religion_specialist';
const held = (l) => isHeld(l.body);
const plain = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * `env`: extra settings Expo writes into the app. `base`: the path the app
 * will live under, such as "/HOMEWORK", or "" at the top of an address.
 */
export function exportApp({ env = {}, base = '' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'web-export-'));
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }));

  const all = allLessons();
  const kept = all.filter((l) => !religion(l) && !held(l));
  const leftOut = all.filter((l) => !kept.includes(l));

  // A stop from the keyboard also ends the export, and then the list below is put back.
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {});
  try {
    writeFileSync(LIST, listing(kept));
    const cache = join(dir, 'cache');
    mkdirSync(cache);
    // Expo writes these settings into the code it keeps for next time, so this build keeps its own.
    const settings = { ...process.env, TMPDIR: cache, EXPO_PUBLIC_HOLDS_LEFT_OUT: '1', EXPO_PUBLIC_RELIGION_DRAFTS: '0', ...env };
    execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', join(dir, 'web')], { stdio: ['ignore', 'ignore', 'inherit'], env: settings });
  } finally {
    writeFileSync(LIST, listing(all));
  }

  /** The file behind an address in the export. */
  const file = (address) => join(dir, 'web', decodeURI(base && address.startsWith(`${base}/`) ? address.slice(base.length) : address));
  const html = readFileSync(join(dir, 'web', 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);
  if (scripts.length === 0) throw new Error('no script found in the web export');
  const code = scripts
    .map((src) => readFileSync(file(src), 'utf8'))
    .join('\n;')
    // Fonts travel inside the code.
    .replace(new RegExp(`(["'])(${plain(base)}/assets/[^"']+\\.ttf)\\1`, 'g'), (_, q, address) => `${q}data:font/ttf;base64,${readFileSync(file(address)).toString('base64')}${q}`);

  return { code, all, kept, leftOut };
}

/** Looks in the finished text for every lesson that should not be there, and for every one that should. */
export function searchLessons(text, { kept, leftOut }) {
  const whole = (id, before = '') => new RegExp(`${before}(?<![a-z0-9.-])${id.replaceAll('.', '\\.')}(?![a-z0-9-]|\\.[a-z0-9])`);
  /** Another lesson may name this id as a skill it needs. Then only a lesson with this id counts. */
  const named = (id) => kept.some((l) => whole(id).test(JSON.stringify(l.body)));
  const inText = ({ id }) => whole(id, named(id) ? '\\bid\\\\?["\']?\\s*:\\s*\\\\?["\'`]' : '').test(text);
  // Without `missing`, a search that finds nothing would prove nothing.
  return { found: leftOut.filter(inText), missing: kept.filter((l) => !inText(l)) };
}

/** Says what went wrong, or returns false if the text holds exactly the lessons it should. */
export function wrongLessons(text, lessons) {
  const { found, missing } = searchLessons(text, lessons);
  if (found.length === 0 && missing.length === 0) return false;
  return [
    found.length > 0 && `These lessons must not be in it, and were: ${found.map((l) => l.id).join(', ')}`,
    missing.length > 0 && `These lessons should be in it, and were not found: ${missing.map((l) => l.id).join(', ')}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function lessonReport({ all, kept, leftOut }) {
  const count = (list) => `${list.length}${list.length > 0 ? ` (${list.map((l) => l.id).join(', ')})` : ''}`;
  return `Lessons in it: ${kept.length} of ${all.length}.
Left out: ${leftOut.length}. It was searched for each of them, and none is there.
  Religion, waiting for a religion teacher: ${count(leftOut.filter(religion))}
  On hold after a reviewer's veto: ${count(leftOut.filter((l) => !religion(l)))}
  Religion lessons that are on hold as well: ${leftOut.filter((l) => religion(l) && held(l)).length}`;
}
