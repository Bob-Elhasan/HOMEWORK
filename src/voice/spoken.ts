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

/**
 * Writes fractions the way a person says them: "2/3" becomes "two thirds",
 * "ثلثان" or "deux tiers". "1 3/4" becomes "1 وثلاثة أرباع" and "1 et trois quarts".
 */
export function spoken(text: string, lang: 'en' | 'ar' | 'fr' = 'en'): string {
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
