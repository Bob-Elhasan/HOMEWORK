// Prints lessons as a reading copy: every line Eko says, every drawing, every
// answer and hint, in the order a child meets them. For teachers and reviewers,
// who should not have to read JSON.
// Usage: npm run read:lesson -- <lesson files...>          (prints)
//        npm run read:lesson -- --out <folder> [files...]  (one file per track and subject; no files = every lesson)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { wordsOn, type Board } from '../src/board/types.ts';
import { allLessonFiles } from './check-lesson.mts';

const CATALOG = JSON.parse(readFileSync(new URL('../src/catalog/topics.json', import.meta.url), 'utf8'));

function topicTitle(system: string, subject: string, code: string): string {
  const grades = CATALOG.topics?.[system]?.[subject] ?? {};
  for (const rows of Object.values(grades) as [string, string, string][][]) {
    const row = rows.find((r) => r[0] === code);
    if (row) return row[2] && row[2] !== row[1] ? `${row[1]} (${row[2]})` : row[1];
  }
  return '(not found in the catalog)';
}

function drawing(board?: Board, bars?: unknown): string {
  if (bars) return `  - Board: fraction bars ${JSON.stringify(bars)}`;
  if (!board) return '';
  const words = wordsOn(board);
  const rest = JSON.stringify({ ...board, kind: undefined });
  return `  - Board (${board.kind}): ${words.length ? words.join(' | ') : rest}`;
}

const cue = (show?: { focus?: number[]; write?: string[] }) => (show?.write?.length ? `  - Written on the board: ${show.write.join(' / ')}` : '');

function answerOf(step: any, questions: any[]): string[] {
  const a = step.answer;
  if (a.type === 'choice') return a.options.map((o: any) => `  - ${o.correct ? '[RIGHT]' : '[wrong]'} ${o.text}${o.match?.length ? `  (also heard as: ${o.match.join(', ')})` : ''}`);
  const q = questions.find((x) => x.id === a.question_id);
  const out = [`  - The child says or types the answer (${a.type}). Right answer: ${q?.answer_key}${q?.accept?.length ? `, also accepted: ${q.accept.join(', ')}` : ''}`];
  for (const [wrong, reply] of Object.entries(a.replies ?? {})) out.push(`  - If the child answers "${wrong}", Eko says: ${reply}`);
  return out;
}

function stepLines(step: any, n: number, questions: any[]): string[] {
  return [
    `**Step ${n}.** Eko: ${step.say}`,
    drawing(step.board, step.bars),
    ...answerOf(step, questions),
    ...step.hints.map((h: string, i: number) => `  - Hint ${i + 1}: ${h}${step.hint_shows?.[i]?.write?.length ? `  (writes: ${step.hint_shows[i].write.join(' / ')})` : ''}`),
    `  - When right, Eko: ${step.win}`,
    drawing(step.win_board, step.win_bars).replace('Board', 'Board after'),
    '',
  ];
}

export function readingCopy(file: string): { key: string; text: string } {
  const l = JSON.parse(readFileSync(file, 'utf8'));
  const g = l.guided;
  const questions = [...(l.questions ?? []), ...(g.review_questions ?? [])];
  const q = l.questions[0];
  const systems: string[] = l.systems ?? ['american'];
  const lines = [
    `## Grade ${l.grade}: ${g.topic}`,
    '',
    `- File: \`${file.replace(/^.*content\//, 'content/')}\`  (id \`${l.id}\`)`,
    `- For: ${systems.join(', ')} schools. Language: ${l.language ?? 'en'}. Status: ${l.status}${l.review_needed ? `, waiting for: ${l.review_needed.replace('_', ' ')}` : ''}.`,
    ...(l.covers ?? []).map((c: any) => `- Covers ${c.system} \`${c.code}\`: ${topicTitle(c.system, l.subject, c.code)}`),
    `- What the lesson teaches: ${l.explain}`,
    '',
    `**The question.** ${q.think_prompt}`,
    `- Right answer: **${q.answer_key}**${q.accept?.length ? `, also accepted: ${q.accept.join(', ')}` : ''}${q.key_check ? `  (worked out as ${q.key_check})` : ''}`,
    '',
    `**Warm-up guess.** Eko: ${g.opening.say}`,
    drawing(g.opening.board, g.opening.bars),
    ...g.opening.options.map((o: any) => `  - "${o.text}": Eko replies: ${o.reply}`),
    '',
    ...g.steps.flatMap((s: any, i: number) => stepLines(s, i + 1, questions)),
    '**If the child is still stuck, Eko shows a different example:**',
    ...g.worked_example.flatMap((b: any) => [`- Eko: ${b.say}`, drawing(b.board, b.bars), cue(b.show)]),
    '',
    '**Spare questions, asked on later days:**',
    ...g.reviews.flatMap((s: any, i: number) => {
      const rq = questions.find((x) => x.id === s.answer.question_id);
      return [`*Spare question ${i + 1}.* ${rq?.think_prompt ?? ''}${rq?.key_check ? `  (worked out as ${rq.key_check})` : ''}`, ...stepLines(s, i + 1, questions)];
    }),
    '---',
    '',
  ];
  const track = systems.includes('national') ? 'national' : systems.includes('french') ? 'french' : 'international';
  return { key: `${track}-${l.subject}`, text: lines.filter((x) => x !== '').join('\n').replace(/\n(\*\*|## |\*Spare|---)/g, '\n\n$1') + '\n' };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--out');
  const out = at >= 0 ? args.splice(at, 2)[1] : null;
  const files = (args.length ? args : allLessonFiles()).slice().sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const packs = new Map<string, string[]>();
  for (const file of files) {
    const { key, text } = readingCopy(file);
    packs.set(key, [...(packs.get(key) ?? []), text]);
  }
  for (const [key, texts] of packs) {
    const body = `# Lessons to review: ${key.replace('-', ', ')}\n\nFirst drafts. No teacher has checked them yet. Each lesson is shown the way a child meets it: the question, Eko's lines, the drawings, the answers Eko accepts, the three hints (the third is always a different example, never the answer), and the spare questions for later days.\n\n${texts.join('\n')}`;
    if (out) {
      mkdirSync(out, { recursive: true });
      writeFileSync(join(out, `${key}.md`), body);
      console.log(`Wrote ${join(out, `${key}.md`)} (${texts.length} lessons)`);
    } else console.log(body);
  }
}
