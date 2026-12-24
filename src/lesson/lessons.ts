// Written by scripts/build-lessons.mjs from the files under content/. Do not edit by hand.
import maG4FractionsEquivalent from '../../content/alsson-us-ccss-ngss/math/g4/fractions/equivalent.json';
import maG4FractionsAddLike from '../../content/alsson-us-ccss-ngss/math/g4/fractions/add-like.json';
import maG4FractionsTimesWhole from '../../content/alsson-us-ccss-ngss/math/g4/fractions/times-whole.json';
import maG5FractionsAddUnlike from '../../content/alsson-us-ccss-ngss/math/g5/fractions/add-unlike-denominators.json';
import maG5FractionsSubtractUnlike from '../../content/alsson-us-ccss-ngss/math/g5/fractions/subtract-unlike.json';
import maG5FractionsAsDivision from '../../content/alsson-us-ccss-ngss/math/g5/fractions/as-division.json';
import maG5FractionsMultiply from '../../content/alsson-us-ccss-ngss/math/g5/fractions/multiply.json';
import maG5FractionsDivideUnit from '../../content/alsson-us-ccss-ngss/math/g5/fractions/divide-unit.json';
import maG5DecimalsAdd from '../../content/alsson-us-ccss-ngss/math/g5/decimals/add-decimals.json';
import maG6PercentOfANumber from '../../content/alsson-us-ccss-ngss/math/g6/percent/percent-of-a-number.json';
import scG2IntlWhatPlantsNeed from '../../content/international/science/g2/what-plants-need.json';
import arG4NatMubtadaKhabar from '../../content/national/arabic/g4/mubtada-khabar.json';
import type { GuidedLesson } from './types.ts';

/** Lessons that ship inside the app until they load from our server: by track, subject, grade, then teaching order. */
export const LESSONS = [
  maG4FractionsEquivalent,
  maG4FractionsAddLike,
  maG4FractionsTimesWhole,
  maG5FractionsAddUnlike,
  maG5FractionsSubtractUnlike,
  maG5FractionsAsDivision,
  maG5FractionsMultiply,
  maG5FractionsDivideUnit,
  maG5DecimalsAdd,
  maG6PercentOfANumber,
  scG2IntlWhatPlantsNeed,
  arG4NatMubtadaKhabar,
] as unknown as GuidedLesson[];

export const findLesson = (id: string | undefined) => LESSONS.find((l) => l.id === id);
