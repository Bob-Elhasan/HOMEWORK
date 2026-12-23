import type { Lesson } from '../../supabase/functions/_shared/tutor/types.ts';
import type { Cue } from '../board/types.ts';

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
  bars: FractionBar[];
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
  bars: FractionBar[];
  answer:
    | { type: 'choice'; options: ChoiceOption[] }
    /** Checked against a question's private answer key. */
    | { type: 'fraction'; question_id: string; replies?: Record<string, string> }
    | { type: 'number'; question_id: string; unit?: string; replies?: Record<string, string> };
  hints: [string, string, string];
  /** What the whiteboard points at while each hint is said. */
  hint_shows?: [Cue | null, Cue | null, Cue | null];
  win: string;
  win_bars?: FractionBar[];
  /** Set only when a warm-up mixes lessons. Otherwise the lesson's own is used. */
  worked_example?: Beat[];
}

/** The scripted path through a lesson, played without any AI. */
export interface Guided {
  topic: string;
  opening: { say: string; bars: FractionBar[]; options: { text: string; reply: string }[] };
  steps: GuidedStep[];
  /** The same idea with other numbers, drawn and told step by step. Never the homework's own. */
  worked_example: Beat[];
  /** Spare questions, asked days later to check the lesson stuck. */
  reviews: GuidedStep[];
  /** What `reviews` asks. Kept apart so the live tutor doesn't treat them as homework. */
  review_questions: Lesson['questions'];
}

export type GuidedLesson = Lesson & {
  skills: string[];
  /** Skills this lesson relies on, taught by earlier lessons. */
  needs: string[];
  guided: Guided;
};
