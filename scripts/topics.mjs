// Prints the catalog's topics for one system, subject and grade, for whoever writes a lesson.
// Usage: node scripts/topics.mjs national arabic 3
//        node scripts/topics.mjs american math        (every grade)
import { readFileSync } from 'node:fs';

const [system, subject, grade] = process.argv.slice(2);
const { labels, strands, topics } = JSON.parse(readFileSync('src/catalog/topics.json', 'utf8'));
if (!topics[system]?.[subject]) {
  console.log('Usage: node scripts/topics.mjs <system> <subject> [grade]');
  for (const s of Object.keys(topics)) console.log(`  ${s}: ${Object.keys(topics[s]).join(', ')}`);
  process.exit(1);
}
for (const g of Object.keys(topics[system][subject])) {
  if (grade && g !== grade) continue;
  console.log(`\n# ${system} ${subject}, grade ${g} (${labels[system][g]})`);
  let last = -1;
  for (const [code, title, en, strand, term] of topics[system][subject][g]) {
    if (strand !== last) console.log(`\n  ${strands[strand]}${term ? ` (term ${term})` : ''}`);
    last = strand;
    console.log(`    ${code}  ${title}${en ? `  [${en}]` : ''}`);
  }
}
