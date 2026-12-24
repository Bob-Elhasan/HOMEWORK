// The curriculum map the app carries (topics.json): which subjects a school
// system teaches in a grade, the year's topics, and which lessons teach them.
// Topic headings only, never book text. Pure functions.

import data from './topics.json' with { type: 'json' };
import { systemsOf, type GuidedLesson, type System } from '../lesson/types.ts';

/** [code, title, title in English when the title is not, strand, term] */
type Row = [string, string, string, number, string];

interface CatalogData {
  labels: Record<string, Record<string, string>>;
  strands: string[];
  topics: Record<string, Record<string, Record<string, Row[]>>>;
}

const CATALOG = data as unknown as CatalogData;

export interface Topic {
  code: string;
  title: string;
  /** Only when the title is in another language. */
  titleEn?: string;
  strand: string;
  /** '1' or '2' where the year's books are split by term. */
  term?: string;
}

export const FIRST_GRADE = 2;
export const LAST_GRADE = 8;

/** Every subject a child can take. Screens list a system's subjects in the order `subjectsFor` gives. */
export const SUBJECTS = ['arabic', 'english', 'french', 'math', 'science', 'discover', 'social-studies', 'ict', 'religion-islamic', 'religion-christian'] as const;
export type Subject = (typeof SUBJECTS)[number];

/** A family picks one of these, or neither. Never chosen for them. */
export const RELIGIONS: readonly Subject[] = ['religion-islamic', 'religion-christian'];
export const isReligion = (subject: string) => RELIGIONS.some((r) => r === subject);

/** The six themes IB primary schools build their own units around. Not a subject. */
const THEMES = 'transdisciplinary';

const toTopic = ([code, title, titleEn, strand, term]: Row): Topic => ({
  code,
  title,
  ...(titleEn && { titleEn }),
  strand: CATALOG.strands[strand] ?? '',
  ...(term && { term }),
});

/** The grade's own name in a school system: Grade 5, Year 6, CM2, Primary 5. */
export const gradeLabel = (system: System, grade: number): string => CATALOG.labels[system]?.[grade] ?? `Grade ${grade}`;

/** The grades in which a system teaches a subject. */
export function gradesFor(system: System, subject: string): number[] {
  return Object.keys(CATALOG.topics[system]?.[subject] ?? {}).map(Number).sort((a, b) => a - b);
}

/** The language each kind of school teaches in. It comes first in every list, then math. */
const MAIN_LANGUAGE: Record<System, Subject> = { american: 'english', british: 'english', ib: 'english', french: 'french', national: 'arabic' };

/** The subjects a system teaches in a grade: the school's main language, math, then the rest. */
export function subjectsFor(system: System, grade: number): Subject[] {
  const first = [MAIN_LANGUAGE[system], 'math'];
  const rank = (s: Subject) => (first.indexOf(s) + 1 || first.length + 1);
  return SUBJECTS.filter((s) => (CATALOG.topics[system]?.[s]?.[grade]?.length ?? 0) > 0).sort((a, b) => rank(a) - rank(b));
}

export const isSubject = (v: unknown): v is Subject => SUBJECTS.some((s) => s === v);

/** What a new profile starts with: everything on offer except religion, which a parent picks. */
export const defaultSubjects = (system: System, grade: number): Subject[] => subjectsFor(system, grade).filter((s) => !isReligion(s));

/** The year's topics, in book order. */
export function topicsFor(system: System, subject: string, grade: number): Topic[] {
  return (CATALOG.topics[system]?.[subject]?.[grade] ?? []).map(toTopic);
}

/** IB primary years only: the six themes. Empty everywhere else. */
export const themesFor = (system: System, grade: number): Topic[] => topicsFor(system, THEMES, grade);

/** IB publishes broad strands, not a topic list. Each school writes its own units. */
export const hasTopicList = (system: System) => system !== 'ib';

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export interface TopicRow {
  topic: Topic;
  /** Lessons that teach it. Empty means there is none yet. */
  lessons: GuidedLesson[];
}

/**
 * The year's topics, each with the lessons that teach it. A lesson teaches a
 * topic when it is for this system, subject and grade and names the topic's code.
 * Where two topics of one year share a code, the lesson must also name the
 * topic's title, so a lesson is never credited to a topic it does not teach.
 */
export function topicMap(lessons: GuidedLesson[], system: System, subject: string, grade: number): TopicRow[] {
  const topics = topicsFor(system, subject, grade);
  const mine = lessons.filter((l) => l.subject === subject && l.grade === grade && systemsOf(l).includes(system));
  const shared = new Set(topics.map((t) => t.code).filter((code, i, all) => all.indexOf(code) !== i));
  return topics.map((topic) => ({
    topic,
    lessons: mine.filter((l) => {
      if (!l.covers?.some((c) => c.system === system && c.code === topic.code)) return false;
      if (!shared.has(topic.code)) return true;
      const named = l.learning_objectives.flatMap((o) => o.source_outcomes).map(plain);
      return named.some((n) => n.includes(plain(topic.title)));
    }),
  }));
}

/** Topics under one heading of the year. */
export interface TopicGroup {
  strand: string;
  term?: string;
  rows: TopicRow[];
}

/** The year's rows under their term and strand headings, in book order. */
export function groupTopics(rows: TopicRow[]): TopicGroup[] {
  const groups = new Map<string, TopicGroup>();
  for (const row of rows) {
    const { strand, term } = row.topic;
    const key = `${term ?? ''}/${strand}`;
    const group = groups.get(key) ?? { strand, ...(term && { term }), rows: [] };
    group.rows.push(row);
    groups.set(key, group);
  }
  return [...groups.values()];
}
