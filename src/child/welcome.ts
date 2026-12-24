// Eko's introduction: the first thing anyone meets. It is said to whoever opens
// the app, usually a grown-up, before anything is set up. Eko only talks here:
// the microphone stays shut until a parent has said yes to it.

import type { Mood } from '../eko/rig';

/** `ready` waits for a tap, because a page may not speak before someone touches it. */
export const WELCOME_STEPS = ['ready', 'hello', 'what', 'how', 'talk', 'draw', 'honest', 'last'] as const;
export type WelcomeStep = (typeof WELCOME_STEPS)[number];

export interface WelcomeFor {
  /** A test build for grown-ups: Eko says so, and asks that no child gets it. */
  test: boolean;
  /** A child is already set up here, so this is someone hearing it again. */
  child: boolean;
}

/** Where Eko's words for a step are kept (src/lib/words). */
export function welcomeLine(step: WelcomeStep, { test, child }: WelcomeFor): string {
  if (step === 'honest') return `welcome.say.${test ? 'honestTest' : 'honest'}`;
  if (step === 'last') return `welcome.say.${child ? 'done' : 'setup'}`;
  return `welcome.say.${step}`;
}

/** The step after this one. The last one waits for a choice. */
export const afterWelcome = (step: WelcomeStep): WelcomeStep => WELCOME_STEPS[Math.min(WELCOME_STEPS.indexOf(step) + 1, WELCOME_STEPS.length - 1)];

export const WELCOME_MOOD: Record<WelcomeStep, Mood> = {
  ready: 'hello',
  hello: 'hello',
  what: 'talk',
  how: 'think',
  talk: 'listen',
  draw: 'talk',
  honest: 'neutral',
  last: 'cheer',
};
