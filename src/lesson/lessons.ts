import equivalent from '../../content/alsson-us-ccss-ngss/math/g4/fractions/equivalent.json';
import addLike from '../../content/alsson-us-ccss-ngss/math/g4/fractions/add-like.json';
import timesWhole from '../../content/alsson-us-ccss-ngss/math/g4/fractions/times-whole.json';
import addUnlike from '../../content/alsson-us-ccss-ngss/math/g5/fractions/add-unlike-denominators.json';
import subtractUnlike from '../../content/alsson-us-ccss-ngss/math/g5/fractions/subtract-unlike.json';
import asDivision from '../../content/alsson-us-ccss-ngss/math/g5/fractions/as-division.json';
import multiply from '../../content/alsson-us-ccss-ngss/math/g5/fractions/multiply.json';
import divideUnit from '../../content/alsson-us-ccss-ngss/math/g5/fractions/divide-unit.json';
import addDecimals from '../../content/alsson-us-ccss-ngss/math/g5/decimals/add-decimals.json';
import percentOf from '../../content/alsson-us-ccss-ngss/math/g6/percent/percent-of-a-number.json';
import type { GuidedLesson } from './types.ts';

/** Lessons that ship inside the app until they load from our server, in teaching order. */
export const LESSONS = [
  equivalent,
  addLike,
  timesWhole,
  addUnlike,
  subtractUnlike,
  asDivision,
  multiply,
  divideUnit,
  addDecimals,
  percentOf,
] as unknown as GuidedLesson[];

export const findLesson = (id: string | undefined) => LESSONS.find((l) => l.id === id);
