const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const PIECES: Record<number, string> = {
  2: 'half', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth',
};

/** Writes fractions the way a person says them: "2/3" becomes "two thirds". */
export function spoken(text: string, lang: 'en' | 'ar' | 'fr' = 'en'): string {
  // Arabic and French voices read "2/3" as written for now.
  if (lang !== 'en') return text;
  return text.replace(/(\d+)\/(\d+)/g, (_, top: string, bottom: string) => {
    const piece = PIECES[Number(bottom)];
    const count = NUMBERS[Number(top)] ?? top;
    if (!piece) return `${top} over ${bottom}`;
    if (Number(top) === 1) return `${count} ${piece}`;
    return `${count} ${piece === 'half' ? 'halves' : `${piece}s`}`;
  });
}
