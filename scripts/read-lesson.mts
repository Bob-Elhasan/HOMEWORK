// Prints lessons as a reading copy: every line Eko says, every drawing, every
// answer and hint, in the order a child meets them. For teachers and reviewers,
// who should not have to read JSON.
// Usage: npm run read:lesson -- <lesson files...>          (prints)
//        npm run read:lesson -- --out <folder> [files...]  (one file per track and subject; no files = every lesson)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { wordsOn, type Board } from '../src/board/types.ts';
import { exampleFor } from '../src/lesson/example.ts';
import { isHeld } from '../src/lesson/held.ts';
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

function stepLines(step: any, n: number, questions: any[], lesson?: any): string[] {
  return [
    `**Step ${n}.** Eko: ${step.say}`,
    drawing(step.board, step.bars),
    ...answerOf(step, questions),
    ...step.hints.map((h: string, i: number) => `  - Hint ${i + 1}: ${h}${step.hint_shows?.[i]?.write?.length ? `  (writes: ${step.hint_shows[i].write.join(' / ')})` : ''}`),
    ...(lesson && exampleFor(lesson, step) === undefined ? ['  - After the third hint: nothing more. The shared example is NOT played at this step.'] : []),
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
    // On every lesson, not only at the top: a single lesson can be printed or passed on by itself.
    ...(l.review_needed === 'religion_specialist' ? ['**Written by an AI. Not checked by a religion teacher. Do not share.**', ''] : []),
    `- File: \`${file.replace(/^.*content\//, 'content/')}\`  (id \`${l.id}\`)`,
    `- For: ${systems.join(', ')} schools. Language: ${l.language ?? 'en'}. Status: ${l.status}${l.review_needed ? `, waiting for: ${l.review_needed.replace('_', ' ')}` : ''}.`,
    ...(l.covers ?? []).map((c: any) => `- Covers ${c.system} \`${c.code}\`: ${topicTitle(c.system, l.subject, c.code)}`),
    ...(l.scope_note ? [`- Shown beside the draft label: ${l.scope_note}`] : []),
    `- What the lesson teaches: ${l.explain}`,
    '',
    `**The question.** ${q.think_prompt}`,
    `- Right answer: **${q.answer_key}**${q.accept?.length ? `, also accepted: ${q.accept.join(', ')}` : ''}${q.key_check ? `  (worked out as ${q.key_check})` : ''}`,
    '',
    `**Warm-up guess.** Eko: ${g.opening.say}`,
    drawing(g.opening.board, g.opening.bars),
    ...g.opening.options.map((o: any) => `  - "${o.text}": Eko replies: ${o.reply}`),
    '',
    ...g.steps.flatMap((s: any, i: number) => stepLines(s, i + 1, questions, l)),
    '**The shared example. Eko plays it after the third hint, except at the steps marked above:**',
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
  // Lessons on hold are left out. The reviewer who vetoed one names its file to read the new version.
  const held = (file: string) => isHeld(JSON.parse(readFileSync(file, 'utf8')));
  const files = (args.length ? args : allLessonFiles().filter((f) => !held(f))).slice().sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const packs = new Map<string, string[]>();
  for (const file of files) {
    const { key, text } = readingCopy(file);
    packs.set(key, [...(packs.get(key) ?? []), text]);
  }
  for (const [key, texts] of packs) {
    const warning = key.includes('religion') ? '**Written by an AI. Not checked by a religion teacher. Do not share.** For one qualified teacher of this religion only, to check against the Ministry book. Not for children or families.\n\n' : '';
    const body = `# Lessons to review: ${key.replace('-', ', ')}\n\n${warning}First drafts written by an AI. No teacher has checked them yet. Each lesson is shown the way a child meets it: the question, Eko's lines, the drawings, the answers Eko accepts, the three hints, and the spare questions for later days. The third hint should be a different worked case and never the answer: please check each one.\n\n${texts.join('\n')}`;
    if (out) {
      mkdirSync(out, { recursive: true });
      writeFileSync(join(out, `${key}.md`), body);
      console.log(`Wrote ${join(out, `${key}.md`)} (${texts.length} lessons)`);
    } else console.log(body);
  }
}
