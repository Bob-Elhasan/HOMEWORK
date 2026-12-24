export const color = {
  bg: '#FFFFFF',
  ink: '#3B1C14',
  mute: '#735448',
  line: '#EADFD6',
  sky: '#9DEBE0',
  sand: '#FFE0A6',
  amber: '#FFA62B',
  amberDeep: '#DB7110',
  teal: '#17B8AC',
  tealDeep: '#075F5E',
  good: '#1E7A45',
} as const;

/** Piece colours on the whiteboard, in the order of a bar's `fills`. */
export const pieceColors = [color.amber, color.teal] as const;

export const font = {
  body: 'Nunito_600SemiBold',
  bold: 'Nunito_800ExtraBold',
  title: 'BalooBhaijaan2_800ExtraBold',
} as const;

/** Nunito has no Arabic letters, so Arabic text uses Baloo Bhaijaan 2 throughout. */
const arabicFont = {
  body: 'BalooBhaijaan2_500Medium',
  bold: 'BalooBhaijaan2_700Bold',
  title: 'BalooBhaijaan2_800ExtraBold',
} as const;

/** The fonts for text in a language: the app's own, or a lesson's. */
export const fontFor = (lang: string): { body: string; bold: string; title: string } => (lang === 'ar' ? arabicFont : font);

export const MAX_WIDTH = 560;
