import type { Lesson, LessonQuestion } from '../../supabase/functions/_shared/tutor/types.ts';
import type { Board } from '../board/types.ts';
import type { Cue } from '../board/types.ts';

/** The language Eko speaks in a lesson. The app's own buttons can be in another one. */
export type Lang = 'en' | 'ar' | 'fr';
export const LANGS: readonly Lang[] = ['en', 'ar', 'fr'];

/** The five school systems in the catalog. */
export type System = 'american' | 'british' | 'ib' | 'french' | 'national';
export const SYSTEMS: readonly System[] = ['american', 'british', 'ib', 'french', 'national'];

/** One row of a fraction-bar drawing: `fills` colours that many pieces per colour. */
export interface FractionBar {
  label: string;
  parts: number;
  fills: number[];
}

export interface ChoiceOption {
  text: string;
  correct?: boolean;
  /** Other ways a child might type or say this option. */
  match?: string[];
}

/** One moment of an explanation: Eko says this while the whiteboard changes to that. */
export interface Beat {
  say: string;
  /** Fraction bars. Lessons on other things use `board`. */
  bars?: FractionBar[];
  board?: Board;
  show?: Cue;
}

export interface GuidedStep {
  id: string;
  /** One of the lesson's `skills`. Left out on steps that only set the scene. */
  skill?: string;
  /** Shown on the recap, worded as something the child worked out. */
  figured_out: string;
  /** Plain words for a parent when this step needed hints. */
  practise: string;
  say: string;
  bars?: FractionBar[];
  board?: Board;
  answer:
    | { type: 'choice'; options: ChoiceOption[] }
    /** Checked against a question's private answer key. */
    | { type: 'fraction'; question_id: string; replies?: Record<string, string> }
    | { type: 'number'; question_id: string; unit?: string; replies?: Record<string, string> }
    /** A word or a short phrase. The question's `answer_key` and `accept` say what counts. */
    | { type: 'text'; question_id: string; replies?: Record<string, string> };
  hints: [string, string, string];
  /** What the whiteboard points at while each hint is said. */
  hint_shows?: [Cue | null, Cue | null, Cue | null];
  win: string;
  win_bars?: FractionBar[];
  win_board?: Board;
  /** An example made for this step. Without one the lesson's shared example is used, where it fits (see example.ts). */
  worked_example?: Beat[];
  /** The lesson's shared example is about something else, or helps too much here. The step plays none. */
  no_example?: boolean;
}

/** A homework question as a guided lesson stores it. */
export interface GuidedQuestion extends LessonQuestion {
  /** Text answers only: other spellings that are just as right. Private, like the key. */
  accept?: string[];
  /**
   * Text answers only: the answer is a word taken from the question itself
   * ("which word is the verb?"), so seeing it there gives nothing away.
   */
  key_in_prompt?: boolean;
  /** Number answers: the sum that gives the key, such as "3/4*8". Checked by the tests. */
  key_check?: string;
}

/** The scripted path through a lesson, played without any AI. */
export interface Guided {
  topic: string;
  opening: { say: string; bars?: FractionBar[]; board?: Board; options: { text: string; reply: string; match?: string[] }[] };
  steps: GuidedStep[];
  /** The same idea with another case, drawn and told step by step. Never the homework's own. */
  worked_example: Beat[];
  /** Spare questions, asked days later to check the lesson stuck. */
  reviews: GuidedStep[];
  /** What `reviews` asks. Kept apart so the live tutor doesn't treat them as homework. */
  review_questions: GuidedQuestion[];
}

/** A topic in the curriculum catalog that a lesson teaches. */
export interface Covers {
  system: System;
  /** The catalog's `topic_code`. */
  code: string;
}

/** A human's signature under one exact version of a lesson. */
export interface TeacherReview {
  reviewer: string;
  /** The day, as 2027-01-31. */
  date: string;
  /** A religion lesson only counts as signed by a `religion_specialist`. */
  role?: 'teacher' | 'religion_specialist';
  /** The lesson's fingerprint when it was read (fingerprint.ts). */
  fingerprint?: string;
}

export type GuidedLesson = Omit<Lesson, 'questions'> & {
  questions: GuidedQuestion[];
  skills: string[];
  /** Skills this lesson relies on, taught by earlier lessons. */
  needs: string[];
  guided: Guided;
  /** Left out in the first ten lessons, which are in English. */
  language?: Lang;
  /** The school systems it is offered to. Left out: American only. */
  systems?: System[];
  /** The catalog topics it teaches, so the topic map can show it. */
  covers?: Covers[];
  /** Where it comes among lessons of the same subject and grade. Lower first. */
  order?: number;
  /** In every lesson file. Only `published` with a signature that still fits counts as signed (tracks.ts). */
  status?: 'draft' | 'in-review' | 'published';
  /** Who read and signed it, and which version. */
  teacher_review?: TeacherReview;
  /** Shown beside the draft label when the lesson teaches only a part of its topic. In the lesson's language. */
  scope_note?: string;
  /** Who has to read it before a child sees it. It stays on a religion lesson after that. */
  review_needed?: 'teacher' | 'religion_specialist';
};

export const languageOf = (lesson: Pick<GuidedLesson, 'language'>): Lang => lesson.language ?? 'en';
export const systemsOf = (lesson: Pick<GuidedLesson, 'systems'>): System[] => lesson.systems ?? ['american'];
