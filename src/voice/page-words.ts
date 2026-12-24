// What the page's own ears wrote, looked over before anyone acts on it. Plain
// text rules, so they can be tested without a microphone. Used only where the
// page itself listens (recognizer-page.ts).

/**
 * The most the speech model may write for this much sound. It writes about
 * six pieces a second. Left to itself it rounds a short answer down to
 * nothing, so a lone word always gets room.
 */
export const mostPieces = (seconds: number) => Math.max(12, Math.ceil(seconds * 6.5));

const LOOP = /^(\S+)(?: \1){2,}$/u;

/**
 * A small speech model that loses its way says one thing over and over
 * ("2, 2, 2, 2,"). A child does that too ("no no no"), and means it once.
 * So a word said three times or more counts once. A number said that way is
 * more likely the model than the child, and counts as not heard: a mishearing
 * must never turn into a wrong answer.
 */
export function clearWords(text: string): string {
  const said = text.trim();
  const plain = said
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  const loop = LOOP.exec(plain);
  if (!loop) return said;
  return /\p{N}/u.test(loop[1]!) ? '' : loop[1]!;
}
