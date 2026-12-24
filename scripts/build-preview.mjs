// Builds the app for the web and packs it into one HTML file that opens from
// any address, so the founder can try the real app from a link. This is the
// page that lives inside Claude. The web version with its own address is
// scripts/build-site.mjs.
// Usage: npm run build:preview -- <output.html>
//
// Religion lessons and lessons on hold are not hidden in the page. They are not
// in it at all, see scripts/web-export.mjs.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { exportApp, lessonReport, wrongLessons } from './web-export.mjs';

const out = process.argv[2] ?? 'dist/preview.html';
const { code, ...lessons } = exportApp();

writeFileSync(
  out,
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>StudyBuddy full MVP preview</title>
<meta name="claude:search" content="A playable preview of the StudyBuddy phone app, a study companion for grades 2 to 8 in Egypt. Pick a school system (American, British, IB, French or Egyptian National), a grade and a subject, see the year's topic map, and play first-draft lessons with Eko, a fennec fox tutor who talks learners through each step in English, Arabic or French, with a moving whiteboard. Never gives the answer. Bright teal sky, sand and orange fox, like Duolingo.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{height:100%}body{margin:0;overflow:hidden;background:#fff;color-scheme:light}#root{display:flex;height:100%;flex:1}</style>
</head>
<body>
<div id="root"></div>
<script>try{history.replaceState(null,'','/')}catch(e){}</script>
<script>${code.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>
`,
);

const wrong = wrongLessons(readFileSync(out, 'utf8'), lessons);
if (wrong) {
  rmSync(out);
  console.error(`${wrong}\nThe page was not kept: ${out}`);
  process.exit(1);
}
console.log(`Wrote ${out}\n${lessonReport(lessons)}`);
