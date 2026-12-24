// Builds the app for the web and packs it into one HTML file that opens from
// any address, so the founder can try the real app from a link.
// Usage: npm run build:preview -- <output.html>
//
// Religion lessons and lessons on hold are not hidden in the page. They are not
// in it at all. For the length of the export src/lesson/lessons.ts lists only
// the others, and then the full list is put back, also when the export fails.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isHeld } from '../src/lesson/held.ts';
import { allLessons, listing, OUT as LIST } from './build-lessons.mjs';

const out = process.argv[2] ?? 'dist/preview.html';
const dir = mkdtempSync(join(tmpdir(), 'preview-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));

const all = allLessons();
const religion = (l) => l.subject.startsWith('religion-') || l.body.review_needed === 'religion_specialist';
const held = (l) => isHeld(l.body);
const kept = all.filter((l) => !religion(l) && !held(l));
const leftOut = all.filter((l) => !kept.includes(l));

// A stop from the keyboard also ends the export, and then the list below is put back.
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {});
try {
  writeFileSync(LIST, listing(kept));
  const cache = join(dir, 'cache');
  mkdirSync(cache);
  // Expo writes these settings into the code it keeps for next time, so this build keeps its own.
  const env = { ...process.env, TMPDIR: cache, EXPO_PUBLIC_HOLDS_LEFT_OUT: '1', EXPO_PUBLIC_RELIGION_DRAFTS: '0' };
  execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', join(dir, 'web')], { stdio: ['ignore', 'ignore', 'inherit'], env });
} finally {
  writeFileSync(LIST, listing(all));
}

const html = readFileSync(join(dir, 'web', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);
if (scripts.length === 0) throw new Error('no script found in the web export');
const code = scripts
  .map((src) => readFileSync(join(dir, 'web', src), 'utf8'))
  .join('\n;')
  // Fonts travel inside the file.
  .replace(/(["'])(\/assets\/[^"']+\.ttf)\1/g, (_, q, path) => `${q}data:font/ttf;base64,${readFileSync(join(dir, 'web', decodeURI(path))).toString('base64')}${q}`)
  .replace(/<\/script/gi, '<\\/script');

writeFileSync(
  out,
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>HomeWork full MVP preview</title>
<meta name="claude:search" content="A playable preview of the HomeWork phone app, a study companion for grades 2 to 8 in Egypt. Pick a school system (American, British, IB, French or Egyptian National), a grade and a subject, see the year's topic map, and play first-draft lessons with Eko, a fennec fox tutor who talks learners through each step in English, Arabic or French, with a moving whiteboard. Never gives the answer. Bright teal sky, sand and orange fox, like Duolingo.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{height:100%}body{margin:0;overflow:hidden;background:#fff;color-scheme:light}#root{display:flex;height:100%;flex:1}</style>
</head>
<body>
<div id="root"></div>
<script>try{history.replaceState(null,'','/')}catch(e){}</script>
<script>${code}</script>
</body>
</html>
`,
);

// Look in the finished page for every lesson that should not be there.
const page = readFileSync(out, 'utf8');
const whole = (id, before = '') => new RegExp(`${before}(?<![a-z0-9.-])${id.replaceAll('.', '\\.')}(?![a-z0-9-]|\\.[a-z0-9])`);
/** Another lesson may name this id as a skill it needs. Then only a lesson with this id counts. */
const named = (id) => kept.some((l) => whole(id).test(JSON.stringify(l.body)));
const inPage = ({ id }) => whole(id, named(id) ? '\\bid\\\\?["\']?\\s*:\\s*\\\\?["\'`]' : '').test(page);
const found = leftOut.filter(inPage);
const missing = kept.filter((l) => !inPage(l));
if (found.length > 0 || missing.length > 0) {
  rmSync(out);
  if (found.length > 0) console.error(`These lessons must not be in the page, and were: ${found.map((l) => l.id).join(', ')}`);
  // Without this, a search that finds nothing would prove nothing.
  if (missing.length > 0) console.error(`These lessons should be in the page, and were not found: ${missing.map((l) => l.id).join(', ')}`);
  console.error(`The page was not kept: ${out}`);
  process.exit(1);
}
const count = (list) => `${list.length}${list.length > 0 ? ` (${list.map((l) => l.id).join(', ')})` : ''}`;
console.log(`Wrote ${out}
Lessons in the page: ${kept.length} of ${all.length}.
Left out: ${leftOut.length}. The page was searched for each of them, and none is there.
  Religion, waiting for a religion teacher: ${count(leftOut.filter(religion))}
  On hold after a reviewer's veto: ${count(leftOut.filter((l) => !religion(l)))}
  Religion lessons that are on hold as well: ${leftOut.filter((l) => religion(l) && held(l)).length}`);
