// Writes src/lesson/lessons.ts: one import per lesson file, in teaching order.
// Usage: npm run build:lessons            (rewrite the file)
//        npm run build:lessons -- --check (fail if it is out of date)
// scripts/build-preview.mjs uses the same code to list fewer lessons for one build.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

export const OUT = 'src/lesson/lessons.ts';
const TRACKS = ['alsson-us-ccss-ngss', 'international', 'french', 'national'];
const SUBJECTS = ['math', 'science', 'english', 'french', 'arabic', 'social-studies', 'religion-islamic', 'religion-christian', 'ict', 'discover'];

const rank = (list, v) => (list.indexOf(v) + 1 || list.length + 1);

/** Every lesson, in teaching order: its file and what the file says. */
export function allLessons() {
  return readdirSync('content', { recursive: true, encoding: 'utf8' })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => f.endsWith('.json') && f !== 'schema.json' && !f.startsWith('placement/'))
    .map((file) => {
      const body = JSON.parse(readFileSync(`content/${file}`, 'utf8'));
      const { id, subject, grade, order = 500 } = body;
      // The first ten lessons and the newer international math lessons are one path.
      const track = file.startsWith('alsson-us-ccss-ngss/') ? 'international' : file.split('/')[0];
      return { file, id, subject, grade, order, track, body };
    })
    .sort(
      (a, b) =>
        rank(TRACKS, a.track) - rank(TRACKS, b.track) ||
        rank(SUBJECTS, a.subject) - rank(SUBJECTS, b.subject) ||
        a.grade - b.grade ||
        a.order - b.order ||
        a.id.localeCompare(b.id),
    );
}

/** The text of lessons.ts for these lessons. */
export function listing(lessons) {
  const used = new Set();
  const nameOf = (id) => {
    let name = id.replace(/[^a-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''));
    while (used.has(name)) name += 'x';
    used.add(name);
    return name;
  };
  const named = lessons.map((l) => ({ ...l, name: nameOf(l.id) }));
  return `// Written by scripts/build-lessons.mjs from the files under content/. Do not edit by hand.
${named.map((l) => `import ${l.name} from '../../content/${l.file}';`).join('\n')}
import type { GuidedLesson } from './types.ts';

/** Lessons that ship inside the app until they load from our server: by track, subject, grade, then teaching order. */
export const LESSONS = [
${named.map((l) => `  ${l.name},`).join('\n')}
] as unknown as GuidedLesson[];

export const findLesson = (id: string | undefined) => LESSONS.find((l) => l.id === id);
`;
}

if (import.meta.main) {
  const lessons = allLessons();
  const text = listing(lessons);
  if (process.argv.includes('--check')) {
    if (readFileSync(OUT, 'utf8') !== text) {
      console.error(`${OUT} is out of date. Run: npm run build:lessons`);
      process.exit(1);
    }
    console.log(`OK: ${OUT} lists all ${lessons.length} lessons.`);
  } else {
    writeFileSync(OUT, text);
    console.log(`Wrote ${OUT} with ${lessons.length} lessons.`);
  }
}
