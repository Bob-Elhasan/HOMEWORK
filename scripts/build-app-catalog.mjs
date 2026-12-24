// Packs the curriculum catalog into one small file the app can carry:
// src/catalog/topics.json. Topic headings only, never book text.
// Usage: npm run build:app-catalog            (rewrite the file)
//        npm run build:app-catalog -- --check (fail if it is out of date)
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = 'data/catalog/export/curriculum_topics_by_grade.csv';
const OUT = 'src/catalog/topics.json';

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') (cell += '"'), i++;
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') row.push(cell), (cell = '');
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length > 0) rows.push([...row, cell]);
  return rows;
}

const [head, ...rows] = parseCsv(readFileSync(SRC, 'utf8'));
const col = Object.fromEntries(head.map((h, i) => [h, i]));
const labels = {};
const strands = [];
const topics = {};
for (const r of rows) {
  const [system, subject, grade] = [r[col.system], r[col.subject], r[col.year]];
  (labels[system] ??= {})[grade] = r[col.grade_label];
  let strand = strands.indexOf(r[col.strand]);
  if (strand < 0) strand = strands.push(r[col.strand]) - 1;
  // [code, title, title in English if the title is not, strand, term]
  (((topics[system] ??= {})[subject] ??= {})[grade] ??= []).push([r[col.topic_code], r[col.topic], r[col.topic_en], strand, r[col.term]]);
}
const text = `${JSON.stringify({ labels, strands, topics })}\n`;

if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8') !== text) {
    console.error(`${OUT} is out of date. Run: npm run build:app-catalog`);
    process.exit(1);
  }
  console.log(`OK: ${OUT} matches the catalog (${rows.length} topics).`);
} else {
  writeFileSync(OUT, text);
  console.log(`Wrote ${OUT}: ${rows.length} topics, ${Math.round(text.length / 1024)} KB.`);
}
