import type { Lesson } from '../../supabase/functions/_shared/tutor/types.ts';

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

export interface GuidedStep {
  id: string;
  /** Shown on the recap, worded as something the child worked out. */
  figured_out: string;
  /** Plain words for a parent when this step needed hints. */
  practise: string;
  say: string;
  bars: FractionBar[];
  answer:
    | { type: 'choice'; options: ChoiceOption[] }
    /** Checked against a question's private answer key. */
    | { type: 'fraction'; question_id: string; replies?: Record<string, string> };
  hints: [string, string, string];
  win: string;
  win_bars?: FractionBar[];
}

/** The scripted path through a lesson, played without any AI. */
export interface Guided {
  topic: string;
  opening: { say: string; bars: FractionBar[]; options: { text: string; reply: string }[] };
  steps: GuidedStep[];
}

export type GuidedLesson = Lesson & { guided: Guided };
