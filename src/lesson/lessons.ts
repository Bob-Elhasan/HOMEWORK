import addUnlike from '../../content/alsson-us-ccss-ngss/math/g5/fractions/add-unlike-denominators.json';
import type { GuidedLesson } from './types.ts';

/** Lessons that ship inside the app until they load from our server. */
export const LESSONS: GuidedLesson[] = [addUnlike as unknown as GuidedLesson];

export const findLesson = (id: string | undefined) => LESSONS.find((l) => l.id === id);
