// Checks lesson files and says what is wrong with each, in plain words.
// Usage: npm run check:lesson -- content/national/arabic/g3/a-lesson.json
//        npm run check:lesson            (every lesson)
import { readdirSync, readFileSync } from 'node:fs';
import { parseCsv } from '../src/catalog/csv.ts';
import { checkLesson, SUBJECT_CODES } from '../src/lesson/check-lesson.ts';

const TRACKS: Record<string, string> = { international: 'intl', french: 'fr', national: 'nat' };

export function allLessonFiles(): string[] {
  return readdirSync('content', { recursive: true, encoding: 'utf8' })
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => f.endsWith('.json') && f !== 'schema.json' && !f.startsWith('placement/'))
    .map((f) => `content/${f}`)
    .sort();
}

export function catalogCodes(): Record<string, Set<string>> {
  const codes: Record<string, Set<string>> = {};
  const [head, ...rows] = parseCsv(readFileSync('data/catalog/export/curriculum_topics_by_grade.csv', 'utf8'));
  const [system, code] = [head.indexOf('system'), head.indexOf('topic_code')];
  for (const row of rows) (codes[row[system]] ??= new Set()).add(row[code]);
  return codes;
}

/** Where a new lesson's file has to sit, so people and scripts can find it. */
function checkPlace(file: string, lesson: { id?: unknown; subject?: unknown; grade?: unknown }): string[] {
  const m = /^content\/(international|french|national)\/([a-z-]+)\/g([2-8])\/([a-z0-9-]+)\.json$/.exec(file);
  if (!m) return file.startsWith('content/alsson-us-ccss-ngss/') ? [] : ['The file must sit at content/<international|french|national>/<subject>/g<grade>/<slug>.json'];
  const [, track, subject, grade] = m;
  const problems: string[] = [];
  if (lesson.subject !== subject) problems.push(`The file is in ${subject}/ but the lesson says subject "${lesson.subject}"`);
  if (String(lesson.grade) !== grade) problems.push(`The file is in g${grade}/ but the lesson says grade ${lesson.grade}`);
  const want = `${SUBJECT_CODES[subject]}.g${grade}.${TRACKS[track]}.`;
  if (typeof lesson.id !== 'string' || !lesson.id.startsWith(want)) problems.push(`The id must start with "${want}"`);
  return problems;
}

if (import.meta.main) {
  const files = process.argv.slice(2).length > 0 ? process.argv.slice(2) : allLessonFiles();
  const codes = catalogCodes();
  const seen = new Map<string, string>();
  let failed = 0;
  for (const file of files) {
    let problems: string[];
    try {
      const lesson = JSON.parse(readFileSync(file, 'utf8'));
      problems = [...checkPlace(file.replaceAll('\\', '/').replace(/^\.\//, ''), lesson), ...checkLesson(lesson, { codes })];
      if (typeof lesson.id === 'string') {
        if (seen.has(lesson.id)) problems.push(`Its id is already used by ${seen.get(lesson.id)}`);
        seen.set(lesson.id, file);
      }
    } catch (e) {
      problems = [`Could not be read as JSON: ${e instanceof Error ? e.message : String(e)}`];
    }
    if (problems.length === 0) continue;
    failed += 1;
    console.error(`\n${file}`);
    for (const p of problems) console.error(`  - ${p}`);
  }
  if (failed > 0) {
    console.error(`\n${failed} of ${files.length} lesson file(s) need fixing.`);
    process.exit(1);
  }
  console.log(`OK: ${files.length} lesson file(s) pass the lesson check.`);
}
