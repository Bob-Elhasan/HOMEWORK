// Turns the lesson files under content/ into SQL that loads them into the
// `lessons` table as drafts. It only writes a file. It never connects to anything.
// Usage: node scripts/seed-lessons.mjs lessons.sql
//
// Loading again is safe: a lesson that has not changed is left alone, and one
// that has changed becomes a new version, back in draft until it is reviewed.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = process.argv[2];
if (!out) {
  console.error('Say where to write the file: node scripts/seed-lessons.mjs lessons.sql');
  process.exit(1);
}
const content = fileURLToPath(new URL('../content/', import.meta.url));
const lessons = readdirSync(content, { recursive: true, encoding: 'utf8' })
  .map((f) => f.replaceAll('\\', '/'))
  .filter((f) => f.endsWith('.json') && f !== 'schema.json' && !f.startsWith('placement/'))
  .sort()
  .map((f) => JSON.parse(readFileSync(content + f, 'utf8')));

const quote = (text) => `'${text.replaceAll("'", "''")}'`;
writeFileSync(
  out,
  lessons
    .map((l) => `insert into public.lessons (body) values (${quote(JSON.stringify(l))}::jsonb)\non conflict (id) do update set body = excluded.body where lessons.body is distinct from excluded.body;\n`)
    .join(''),
);
console.log(`Wrote ${lessons.length} lessons to ${out}. All of them load as drafts.`);
