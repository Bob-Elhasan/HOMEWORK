// Builds the app for the web and packs it into one HTML file that opens from
// any address, so the founder can try the real app from a link.
// Usage: npm run build:preview -- <output.html>
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2] ?? 'dist/preview.html';
const dir = mkdtempSync(join(tmpdir(), 'preview-'));
execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', dir], { stdio: ['ignore', 'ignore', 'inherit'] });

const html = readFileSync(join(dir, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map((m) => m[1]);
if (scripts.length === 0) throw new Error('no script found in the web export');
const code = scripts
  .map((src) => readFileSync(join(dir, src), 'utf8'))
  .join('\n;')
  // Fonts travel inside the file.
  .replace(/(["'])(\/assets\/[^"']+\.ttf)\1/g, (_, q, path) => `${q}data:font/ttf;base64,${readFileSync(join(dir, decodeURI(path))).toString('base64')}${q}`)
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
console.log(`Wrote ${out}`);
