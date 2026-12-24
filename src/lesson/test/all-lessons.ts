// Node can't import JSON the way the app bundler does, so tests read the files.
// The order comes from lessons.ts, which is what the app plays.
import { readFileSync } from 'node:fs';
import { parseCsv } from '../../catalog/csv.ts';
import type { GuidedLesson } from '../types.ts';

const source = readFileSync('src/lesson/lessons.ts', 'utf8');
const files = new Map([...source.matchAll(/^import (\w+) from '..\/..\/(content\/.+\.json)';$/gm)].map((m) => [m[1], m[2]]));
const order = source.match(/LESSONS = \[([^\]]+)\]/)![1].split(',').map((n) => n.trim()).filter(Boolean);

export const FILES = order.map((name) => files.get(name)!);
export const LESSONS = FILES.map((f) => JSON.parse(readFileSync(f, 'utf8')) as GuidedLesson);

/** Every topic code in the catalog, per school system, to check what a lesson says it covers. */
export const CODES: Record<string, Set<string>> = {};
{
  const [head, ...rows] = parseCsv(readFileSync('data/catalog/export/curriculum_topics_by_grade.csv', 'utf8'));
  const [system, code] = [head.indexOf('system'), head.indexOf('topic_code')];
  for (const row of rows) (CODES[row[system]] ??= new Set()).add(row[code]);
}
