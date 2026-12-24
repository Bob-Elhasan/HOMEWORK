// Written by scripts/build-lessons.mjs from the files under content/. Do not edit by hand.
import maG2IntlHundredsTensOnes from '../../content/international/math/g2/hundreds-tens-ones.json';
import maG3IntlAreaOfARectangle from '../../content/international/math/g3/area-of-a-rectangle.json';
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
import maG6IntlOneStepEquations from '../../content/international/math/g6/one-step-equations.json';
import maG7IntlSubtractingNegativeNumbers from '../../content/international/math/g7/subtracting-negative-numbers.json';
import maG8IntlPythagorasLongestSide from '../../content/international/math/g8/pythagoras-longest-side.json';
import scG2IntlWhatPlantsNeed from '../../content/international/science/g2/what-plants-need.json';
import scG3IntlWhenAPondDries from '../../content/international/science/g3/when-a-pond-dries.json';
import scG4IntlGrassHoldsSoil from '../../content/international/science/g4/grass-holds-soil.json';
import scG4IntlGettingSaltBack from '../../content/international/science/g4/getting-salt-back.json';
import scG5IntlWhereTheSugarGoes from '../../content/international/science/g5/where-the-sugar-goes.json';
import scG5IntlHowBigIsTheShadow from '../../content/international/science/g5/how-big-is-the-shadow.json';
import scG6IntlWhereATreeGetsItsWood from '../../content/international/science/g6/where-a-tree-gets-its-wood.json';
import scG7IntlTheBoxAtSteadySpeed from '../../content/international/science/g7/the-box-at-steady-speed.json';
import scG8IntlTheGasThatGotAway from '../../content/international/science/g8/the-gas-that-got-away.json';
import enG2IntlPrefixUn from '../../content/international/english/g2/prefix-un.json';
import enG3IntlMainIdea from '../../content/international/english/g3/main-idea.json';
import enG4IntlRelativeClauses from '../../content/international/english/g4/relative-clauses.json';
import enG5IntlInference from '../../content/international/english/g5/inference.json';
import enG6IntlConnotation from '../../content/international/english/g6/connotation.json';
import enG7IntlDanglingModifiers from '../../content/international/english/g7/dangling-modifiers.json';
import enG8IntlRelevantEvidence from '../../content/international/english/g8/relevant-evidence.json';
import maG2FrCentainesDizainesUnites from '../../content/french/math/g2/centaines-dizaines-unites.json';
import maG3FrMultiplierEnDecomposant from '../../content/french/math/g3/multiplier-en-decomposant.json';
import maG4FrNombresDecimauxCentiemes from '../../content/french/math/g4/nombres-decimaux-centiemes.json';
import maG5FrProportionnaliteCahiers from '../../content/french/math/g5/proportionnalite-cahiers.json';
import maG6FrAireTriangleRectangle from '../../content/french/math/g6/aire-triangle-rectangle.json';
import maG7FrEcartDeTemperaturesRelatifs from '../../content/french/math/g7/ecart-de-temperatures-relatifs.json';
import maG8FrEquationInconnueDesDeuxCotes from '../../content/french/math/g8/equation-inconnue-des-deux-cotes.json';
import scG2FrEstCeVivant from '../../content/french/science/g2/est-ce-vivant.json';
import scG3FrCircuitElectrique from '../../content/french/science/g3/circuit-electrique.json';
import scG4FrChaineAlimentaire from '../../content/french/science/g4/chaine-alimentaire.json';
import scG5FrSeparerUnMelange from '../../content/french/science/g5/separer-un-melange.json';
import scG6FrGerminationDesLentilles from '../../content/french/science/g6/germination-des-lentilles.json';
import scG7FrVitesseMoyenne from '../../content/french/science/g7/vitesse-moyenne.json';
import scG8FrMasseEtTransformationChimique from '../../content/french/science/g8/masse-et-transformation-chimique.json';
import frG2FrTrouverLeVerbe from '../../content/french/french/g2/trouver-le-verbe.json';
import frG3FrContraireAvecUnPrefixe from '../../content/french/french/g3/contraire-avec-un-prefixe.json';
import frG4FrImparfaitAvecNous from '../../content/french/french/g4/imparfait-avec-nous.json';
import frG5FrAccordSujetVerbe from '../../content/french/french/g5/accord-sujet-verbe.json';
import frG6FrTrouverLeLieuAvecDesIndices from '../../content/french/french/g6/trouver-le-lieu-avec-des-indices.json';
import frG7FrReconnaitreUnTempsCompose from '../../content/french/french/g7/reconnaitre-un-temps-compose.json';
import frG8FrSubordonneeCirconstancielle from '../../content/french/french/g8/subordonnee-circonstancielle.json';
import maG2NatAdditionRegrouping from '../../content/national/math/g2/addition-regrouping.json';
import maG3NatRectanglePerimeter from '../../content/national/math/g3/rectangle-perimeter.json';
import maG4NatTimesAsMany from '../../content/national/math/g4/times-as-many.json';
import maG5NatAddingUnlikeFractions from '../../content/national/math/g5/adding-unlike-fractions.json';
import maG6NatMean from '../../content/national/math/g6/mean.json';
import maG7NatLinearEquation from '../../content/national/math/g7/linear-equation.json';
import maG8NatPythagoras from '../../content/national/math/g8/pythagoras.json';
import scG4NatShadowsAndSun from '../../content/national/science/g4/shadows-and-sun.json';
import scG5NatGerminationFairTest from '../../content/national/science/g5/germination-fair-test.json';
import scG6NatWaterLeavesThePlant from '../../content/national/science/g6/water-leaves-the-plant.json';
import scG7NatDensity from '../../content/national/science/g7/density.json';
import scG8NatLevers from '../../content/national/science/g8/levers.json';
import enG2NatMyFamily from '../../content/national/english/g2/my-family.json';
import enG3NatWhoseIsIt from '../../content/national/english/g3/whose-is-it.json';
import enG4NatCompareAnimals from '../../content/national/english/g4/compare-animals.json';
import enG5NatHowOften from '../../content/national/english/g5/how-often.json';
import enG6NatSinceThen from '../../content/national/english/g6/since-then.json';
import enG7NatIfItRains from '../../content/national/english/g7/if-it-rains.json';
import enG8NatMustBeKept from '../../content/national/english/g8/must-be-kept.json';
import arG2NatLamShamsiyaQamariya from '../../content/national/arabic/g2/lam-shamsiya-qamariya.json';
import arG3NatAdawatAlIstifham from '../../content/national/arabic/g3/adawat-al-istifham.json';
import arG4NatMubtadaKhabar from '../../content/national/arabic/g4/mubtada-khabar.json';
import arG5NatAlMafoolBih from '../../content/national/arabic/g5/al-mafool-bih.json';
import arG6NatHamzaMutawassita from '../../content/national/arabic/g6/hamza-mutawassita.json';
import arG7NatNaibAlFail from '../../content/national/arabic/g7/naib-al-fail.json';
import arG8NatAtTamyiz from '../../content/national/arabic/g8/at-tamyiz.json';
import ssG4NatClassVote from '../../content/national/social-studies/g4/class-vote.json';
import ssG5NatBeforeWriting from '../../content/national/social-studies/g5/before-writing.json';
import ssG6NatFarmingWater from '../../content/national/social-studies/g6/farming-water.json';
import ssG7NatAfricaRainPlants from '../../content/national/social-studies/g7/africa-rain-plants.json';
import ssG8NatFatimidTimeline from '../../content/national/social-studies/g8/fatimid-timeline.json';
import isG2NatSabr from '../../content/national/religion-islamic/g2/sabr.json';
import isG3NatAdl from '../../content/national/religion-islamic/g3/adl.json';
import isG4NatAlItimadAlaAlNafs from '../../content/national/religion-islamic/g4/al-itimad-ala-al-nafs.json';
import isG5NatAlTawadu from '../../content/national/religion-islamic/g5/al-tawadu.json';
import isG6NatKhidmatAlMujtama from '../../content/national/religion-islamic/g6/khidmat-al-mujtama.json';
import isG7NatAlHilm from '../../content/national/religion-islamic/g7/al-hilm.json';
import isG8NatIffatAlLisan from '../../content/national/religion-islamic/g8/iffat-al-lisan.json';
import chG2NatThankingTenMen from '../../content/national/religion-christian/g2/thanking-ten-men.json';
import chG3NatDavidAndJonathan from '../../content/national/religion-christian/g3/david-and-jonathan.json';
import chG4NatWelcomingElisha from '../../content/national/religion-christian/g4/welcoming-elisha.json';
import chG5NatWashingFeetHumility from '../../content/national/religion-christian/g5/washing-feet-humility.json';
import chG6NatNehemiahRebuildsWall from '../../content/national/religion-christian/g6/nehemiah-rebuilds-wall.json';
import chG7NatOthersFirst from '../../content/national/religion-christian/g7/others-first.json';
import chG8NatForgiveWithoutViolence from '../../content/national/religion-christian/g8/forgive-without-violence.json';
import icG4NatKhawarizmiyyat from '../../content/national/ict/g4/khawarizmiyyat.json';
import icG5NatKalimatAlMurur from '../../content/national/ict/g5/kalimat-al-murur.json';
import icG6NatKalimatAlBahth from '../../content/national/ict/g6/kalimat-al-bahth.json';
import icG7NatAlMiftahAlAsasi from '../../content/national/ict/g7/al-miftah-al-asasi.json';
import icG8NatAlTasayyud from '../../content/national/ict/g8/al-tasayyud.json';
import diG2NatMoonlight from '../../content/national/discover/g2/moonlight.json';
import diG3NatDrippingTap from '../../content/national/discover/g3/dripping-tap.json';
import type { GuidedLesson } from './types.ts';

/** Lessons that ship inside the app until they load from our server: by track, subject, grade, then teaching order. */
export const LESSONS = [
  maG2IntlHundredsTensOnes,
  maG3IntlAreaOfARectangle,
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
  maG6IntlOneStepEquations,
  maG7IntlSubtractingNegativeNumbers,
  maG8IntlPythagorasLongestSide,
  scG2IntlWhatPlantsNeed,
  scG3IntlWhenAPondDries,
  scG4IntlGrassHoldsSoil,
  scG4IntlGettingSaltBack,
  scG5IntlWhereTheSugarGoes,
  scG5IntlHowBigIsTheShadow,
  scG6IntlWhereATreeGetsItsWood,
  scG7IntlTheBoxAtSteadySpeed,
  scG8IntlTheGasThatGotAway,
  enG2IntlPrefixUn,
  enG3IntlMainIdea,
  enG4IntlRelativeClauses,
  enG5IntlInference,
  enG6IntlConnotation,
  enG7IntlDanglingModifiers,
  enG8IntlRelevantEvidence,
  maG2FrCentainesDizainesUnites,
  maG3FrMultiplierEnDecomposant,
  maG4FrNombresDecimauxCentiemes,
  maG5FrProportionnaliteCahiers,
  maG6FrAireTriangleRectangle,
  maG7FrEcartDeTemperaturesRelatifs,
  maG8FrEquationInconnueDesDeuxCotes,
  scG2FrEstCeVivant,
  scG3FrCircuitElectrique,
  scG4FrChaineAlimentaire,
  scG5FrSeparerUnMelange,
  scG6FrGerminationDesLentilles,
  scG7FrVitesseMoyenne,
  scG8FrMasseEtTransformationChimique,
  frG2FrTrouverLeVerbe,
  frG3FrContraireAvecUnPrefixe,
  frG4FrImparfaitAvecNous,
  frG5FrAccordSujetVerbe,
  frG6FrTrouverLeLieuAvecDesIndices,
  frG7FrReconnaitreUnTempsCompose,
  frG8FrSubordonneeCirconstancielle,
  maG2NatAdditionRegrouping,
  maG3NatRectanglePerimeter,
  maG4NatTimesAsMany,
  maG5NatAddingUnlikeFractions,
  maG6NatMean,
  maG7NatLinearEquation,
  maG8NatPythagoras,
  scG4NatShadowsAndSun,
  scG5NatGerminationFairTest,
  scG6NatWaterLeavesThePlant,
  scG7NatDensity,
  scG8NatLevers,
  enG2NatMyFamily,
  enG3NatWhoseIsIt,
  enG4NatCompareAnimals,
  enG5NatHowOften,
  enG6NatSinceThen,
  enG7NatIfItRains,
  enG8NatMustBeKept,
  arG2NatLamShamsiyaQamariya,
  arG3NatAdawatAlIstifham,
  arG4NatMubtadaKhabar,
  arG5NatAlMafoolBih,
  arG6NatHamzaMutawassita,
  arG7NatNaibAlFail,
  arG8NatAtTamyiz,
  ssG4NatClassVote,
  ssG5NatBeforeWriting,
  ssG6NatFarmingWater,
  ssG7NatAfricaRainPlants,
  ssG8NatFatimidTimeline,
  isG2NatSabr,
  isG3NatAdl,
  isG4NatAlItimadAlaAlNafs,
  isG5NatAlTawadu,
  isG6NatKhidmatAlMujtama,
  isG7NatAlHilm,
  isG8NatIffatAlLisan,
  chG2NatThankingTenMen,
  chG3NatDavidAndJonathan,
  chG4NatWelcomingElisha,
  chG5NatWashingFeetHumility,
  chG6NatNehemiahRebuildsWall,
  chG7NatOthersFirst,
  chG8NatForgiveWithoutViolence,
  icG4NatKhawarizmiyyat,
  icG5NatKalimatAlMurur,
  icG6NatKalimatAlBahth,
  icG7NatAlMiftahAlAsasi,
  icG8NatAlTasayyud,
  diG2NatMoonlight,
  diG3NatDrippingTap,
] as unknown as GuidedLesson[];

export const findLesson = (id: string | undefined) => LESSONS.find((l) => l.id === id);
