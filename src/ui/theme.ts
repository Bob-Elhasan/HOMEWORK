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

export const MAX_WIDTH = 560;
