const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const PIECES: Record<number, string> = {
  2: 'half', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth',
};

const NUMBERS_FR = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'];
const PIECES_FR: Record<number, string> = {
  2: 'demi', 3: 'tiers', 4: 'quart', 5: 'cinquième', 6: 'sixième', 7: 'septième', 8: 'huitième', 9: 'neuvième', 10: 'dixième', 11: 'onzième', 12: 'douzième', 100: 'centième', 1000: 'millième',
};

function fractionFr(top: number, bottom: number): string {
  const piece = PIECES_FR[bottom];
  const count = NUMBERS_FR[top] ?? String(top);
  if (!piece || top === 0) return `${count} sur ${NUMBERS_FR[bottom] ?? bottom}`;
  return `${count} ${piece}${top > 1 && !piece.endsWith('s') ? 's' : ''}`;
}

const NUMBERS_AR = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر'];
/** One piece, two pieces, three to ten pieces. The damma tells the voice "a fifth" from "five". */
const PIECES_AR: Record<number, [string, string, string]> = {
  2: ['نصف', 'نصفان', 'أنصاف'], 3: ['ثلث', 'ثلثان', 'أثلاث'], 4: ['ربع', 'ربعان', 'أرباع'], 5: ['خُمس', 'خُمسان', 'أخماس'], 6: ['سُدس', 'سُدسان', 'أسداس'],
  7: ['سُبع', 'سُبعان', 'أسباع'], 8: ['ثُمن', 'ثُمنان', 'أثمان'], 9: ['تُسع', 'تُسعان', 'أتساع'], 10: ['عُشر', 'عُشران', 'أعشار'],
};

function fractionAr(top: number, bottom: number): string {
  const piece = PIECES_AR[bottom];
  const count = NUMBERS_AR[top] ?? String(top);
  // From eleven up the word for the pieces changes form, so it is said with "على".
  if (!piece || top === 0 || top > 10) return `${count} على ${bottom === 12 ? 'اثني عشر' : (NUMBERS_AR[bottom] ?? bottom)}`;
  return top === 1 ? piece[0] : top === 2 ? piece[1] : `${count} ${piece[2]}`;
}

type Speech = 'en' | 'ar' | 'fr';

/** Unit signs, as lessons write them. The Arabic ones are read with the Latin ones, in any lesson. */
const UNITS: Record<string, 'cm2' | 'cm3' | 'm2' | 'm3' | 'g/cm3' | 'm/s' | 'km/h' | 'C' | 'deg'> = {
  'cm²': 'cm2', 'سم²': 'cm2', 'cm³': 'cm3', 'سم³': 'cm3', 'm²': 'm2', 'م²': 'm2', 'm³': 'm3', 'م³': 'm3',
  'g/cm³': 'g/cm3', 'جم/سم³': 'g/cm3', 'm/s': 'm/s', 'م/ث': 'm/s', 'km/h': 'km/h', 'كم/س': 'km/h', '°C': 'C', '°م': 'C', '°': 'deg',
};
/** One of them, and several. */
const UNITS_EN_FR: Record<'en' | 'fr', Record<string, [string, string]>> = {
  en: {
    cm2: ['square centimetre', 'square centimetres'], cm3: ['cubic centimetre', 'cubic centimetres'], m2: ['square metre', 'square metres'], m3: ['cubic metre', 'cubic metres'],
    'g/cm3': ['gram per cubic centimetre', 'grams per cubic centimetre'], 'm/s': ['metre per second', 'metres per second'], 'km/h': ['kilometre per hour', 'kilometres per hour'], C: ['degree Celsius', 'degrees Celsius'], deg: ['degree', 'degrees'],
  },
  fr: {
    cm2: ['centimètre carré', 'centimètres carrés'], cm3: ['centimètre cube', 'centimètres cubes'], m2: ['mètre carré', 'mètres carrés'], m3: ['mètre cube', 'mètres cubes'],
    'g/cm3': ['gramme par centimètre cube', 'grammes par centimètre cube'], 'm/s': ['mètre par seconde', 'mètres par seconde'], 'km/h': ['kilomètre par heure', 'kilomètres par heure'], C: ['degré Celsius', 'degrés Celsius'], deg: ['degré', 'degrés'],
  },
};
/** Arabic counts change the word: on its own and after 100, after 3 to 10, and after 11 to 99. */
const UNITS_AR: Record<string, [string, string, string]> = {
  cm2: ['سنتيمتر مربع', 'سنتيمترات مربعة', 'سنتيمترًا مربعًا'], cm3: ['سنتيمتر مكعب', 'سنتيمترات مكعبة', 'سنتيمترًا مكعبًا'], m2: ['متر مربع', 'أمتار مربعة', 'مترًا مربعًا'], m3: ['متر مكعب', 'أمتار مكعبة', 'مترًا مكعبًا'],
  'g/cm3': ['جرام لكل سنتيمتر مكعب', 'جرامات لكل سنتيمتر مكعب', 'جرامًا لكل سنتيمتر مكعب'], 'm/s': ['متر في الثانية', 'أمتار في الثانية', 'مترًا في الثانية'], 'km/h': ['كيلومتر في الساعة', 'كيلومترات في الساعة', 'كيلومترًا في الساعة'],
  C: ['درجة مئوية', 'درجات مئوية', 'درجة مئوية'], deg: ['درجة', 'درجات', 'درجة'],
};

function unitWords(unit: string, count: string | undefined, lang: Speech): string {
  const n = count === undefined ? undefined : Number(count.replace(',', '.'));
  if (lang !== 'ar') {
    const one = n !== undefined && (lang === 'fr' ? n < 2 : n === 1);
    return UNITS_EN_FR[lang][unit][one ? 0 : 1];
  }
  const last = n !== undefined && Number.isInteger(n) ? n % 100 : 0;
  return UNITS_AR[unit][last >= 3 && last <= 10 ? 1 : last >= 11 ? 2 : 0];
}

const UNIT = /(?:(?<![\d.,])(\d+(?:[.,]\d+)?)\s*|(?<![\p{L}\d/]))(g\/cm³|جم\/سم³|cm[²³]|سم[²³]|m[²³]|م[²³]|km\/h|كم\/س|m\/s|م\/ث|°\s?[Cم]|°)(?![\p{L}\d²³/])/gu;
const units = (text: string, lang: Speech): string =>
  text.replace(UNIT, (_, count: string | undefined, sign: string) => `${count === undefined ? '' : `${count} `}${unitWords(UNITS[sign.replace(/\s/g, '')], count, lang)}`);

/**
 * Fractions, the way a person says them: "2/3" becomes "two thirds",
 * "ثلثان" or "deux tiers". "1 3/4" becomes "1 وثلاثة أرباع" and "1 et trois quarts".
 */
function fractions(text: string, lang: Speech): string {
  if (lang === 'ar') return text.replace(/(\d+ )?(\d+)\/(\d+)/g, (_, whole: string | undefined, top: string, bottom: string) => `${whole ? `${whole}و` : ''}${fractionAr(Number(top), Number(bottom))}`);
  if (lang === 'fr') return text.replace(/(\d+ )?(\d+)\/(\d+)/g, (_, whole: string | undefined, top: string, bottom: string) => `${whole ? `${whole}et ` : ''}${whole && top === '1' && bottom === '2' ? 'demi' : fractionFr(Number(top), Number(bottom))}`);
  return text.replace(/(\d+)\/(\d+)/g, (_, top: string, bottom: string) => {
    const piece = PIECES[Number(bottom)];
    const count = NUMBERS[Number(top)] ?? top;
    if (!piece) return `${top} over ${bottom}`;
    if (Number(top) === 1) return `${count} ${piece}`;
    return `${count} ${piece === 'half' ? 'halves' : `${piece}s`}`;
  });
}

/** A line the way the voice should read it: fractions and unit signs in words, "20 m²" as "20 square metres". */
export const spoken = (text: string, lang: Speech = 'en'): string => units(fractions(text, lang), lang);
