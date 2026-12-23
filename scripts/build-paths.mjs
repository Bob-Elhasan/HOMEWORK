// Puts every mapped topic into learning-path order: data/catalog/paths/path-map.csv.
// Rules and limits: docs/design/learning-paths.md. `--check` fails if the file is out of date.
//
// `comes_after` is only an order (the book's, or the framework's list).
// `needs` is a real dependency: the app may step a child back to it. It is
// filled only where we have a reason, and `needs_basis` says which. Written as
// code@grade, because some frameworks reuse a code in every grade.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../data/catalog', import.meta.url));
const OUT = join(ROOT, 'paths/path-map.csv');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const body = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quoted) {
      if (c === '"' && body[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));

/** Which kind of path a topic belongs to, or why it can't be on one. */
export function shapeOf(t) {
  if (t.subject.startsWith('religion-')) return 'book_order';
  if (t.subject === 'transdisciplinary' || t.strand === 'Assessment objective') return 'not_a_topic';
  if (t.subject === 'math') return 'staircase';
  if (t.subject === 'arabic') return /-[GS]$/.test(t.topic_code) ? 'staircase' : 'spiral';
  if (t.subject === 'english' || t.subject === 'french') return 'spiral';
  if (t.subject === 'social-studies') return 'story';
  return 'explore';
}

/** Some frameworks set one shared list for several grades. It is one path, not one per grade. */
export function bandOf(t) {
  if (t.system === 'american' && t.subject === 'science' && Number(t.year) >= 6) return '6-8';
  if (t.system === 'british') {
    if (t.topic_code.includes('-KS3-')) return '6-8';
    if (t.topic_code.includes('-Y34-')) return '2-3';
    if (t.topic_code.includes('-Y56-')) return '4-5';
  }
  return '';
}

export function buildPaths(topics, mathNeeds) {
  const errors = [];
  const seen = new Set();
  const rows = [];
  for (const t of topics) {
    const shared = bandOf(t);
    const track = `${t.system}.${t.subject}`;
    const key = shared ? `${track}|${t.topic_code}|${t.topic}` : `${track}|${t.year}|${t.topic_code}|${t.topic}`;
    if (seen.has(key)) {
      if (!shared) errors.push(`duplicate topic: ${key}`);
      continue;
    }
    seen.add(key);
    rows.push({
      track,
      from: Number(t.year),
      grades: shared || t.year,
      term: t.term,
      shape: shapeOf(t),
      topic_code: t.topic_code,
      topic: t.topic,
      topic_en: t.topic_en,
      strand: t.strand,
      confidence: t.confidence,
      needs: [],
      needs_basis: '',
    });
  }

  const byTrack = Map.groupBy(rows, (r) => r.track);
  for (const [track, list] of byTrack) {
    for (const r of list) {
      if (r.shape === 'not_a_topic' || r.shape === 'book_order') continue;
      if (track === 'american.math') {
        r.needs = mathNeeds[r.topic_code] ?? [];
        r.needs_basis = r.needs.length ? 'draft_math_map' : '';
        continue;
      }
      if (!['american.science', 'french.math', 'ib.math', 'ib.science'].includes(track)) continue;
      // The same topic, last met in an earlier grade.
      const earlier = list.filter((x) => x.topic === r.topic && x.from < r.from).at(-1);
      if (earlier) {
        r.needs = [`${earlier.topic_code}@${earlier.grades}`];
        r.needs_basis = 'same_topic_earlier_grade';
      }
    }

    // Order inside a grade: as listed, except that a topic waits for what it needs.
    const placed = [];
    const isPlaced = (code) => placed.some((p) => p.topic_code === code);
    const waiting = [...list];
    if (track === 'american.math') {
      for (const code of Object.keys(mathNeeds)) if (!list.some((r) => r.topic_code === code)) errors.push(`math map: unknown topic ${code}`);
      for (const r of list) for (const n of r.needs) {
        const target = list.find((x) => x.topic_code === n);
        if (!target) errors.push(`${r.topic_code} needs unknown topic ${n}`);
        else if (target.from > r.from) errors.push(`${r.topic_code} needs ${n} from a later grade`);
      }
      if (errors.length) continue;
      while (waiting.length) {
        const grade = Math.min(...waiting.map((r) => r.from));
        const i = waiting.findIndex((r) => r.from === grade && r.needs.every(isPlaced));
        if (i < 0) { errors.push(`${track}: topics in grade ${grade} need each other in a circle`); break; }
        placed.push(...waiting.splice(i, 1));
      }
      for (const r of placed) r.needs = r.needs.map((n) => `${n}@${list.find((x) => x.topic_code === n).grades}`);
    } else placed.push(...waiting);

    const last = new Map();
    let step = 0;
    for (const r of placed) {
      if (r.shape === 'not_a_topic') continue;
      const prev = last.get(r.from);
      r.step = prev ? ++step : (step = 1);
      r.comes_after = prev?.topic_code ?? '';
      last.set(r.from, r);
    }
    byTrack.set(track, placed);
  }
  return { rows: [...byTrack.values()].flat(), errors };
}

const COLS = ['track', 'grades', 'step', 'shape', 'topic_code', 'topic', 'topic_en', 'term', 'strand', 'comes_after', 'needs', 'needs_basis', 'confidence'];
export const toCsv = (rows) =>
  `\uFEFF${COLS.join(',')}\n${rows.map((r) => COLS.map((c) => csvCell(Array.isArray(r[c]) ? r[c].join('; ') : (r[c] ?? ''))).join(',')).join('\n')}\n`;

export function load() {
  const topics = parseCsv(readFileSync(join(ROOT, 'export/curriculum_topics_by_grade.csv'), 'utf8'));
  const { needs } = JSON.parse(readFileSync(join(ROOT, 'paths/american-math-needs.json'), 'utf8'));
  return buildPaths(topics, needs);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { rows, errors } = load();
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  const csv = toCsv(rows);
  if (process.argv.includes('--check')) {
    if (readFileSync(OUT, 'utf8') !== csv) {
      console.error('path-map.csv is out of date. Run npm run build:paths.');
      process.exit(1);
    }
  } else writeFileSync(OUT, csv);
  const count = (f) => Object.entries(Object.groupBy(rows, f)).map(([k, v]) => `${k} ${v.length}`).join(', ');
  console.log(`${rows.length} stops. ${count((r) => r.shape)}. With a known "needs": ${rows.filter((r) => r.needs.length).length}`);
}
