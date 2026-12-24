// Knows when someone started talking and when they stopped, from the sound
// alone. Plain arithmetic, no AI, so it can be tested without a microphone.
// Used where the page itself listens (recognizer-page.ts). A phone's own
// recognizer does this by itself.
//
// Nothing here keeps sound. The pieces are held until `take` hands them over,
// once, and then they are gone.

/** What the speech model wants: 16,000 numbers a second. */
export const MODEL_RATE = 16000;

export interface EndpointOptions {
  /** Numbers a second, as the microphone gives them. */
  rate: number;
  /** Nobody said anything for this long: give up. */
  silenceMs?: number;
  /** Quiet for this long after talking: they are done. */
  pauseMs?: number;
  /** Nobody talks for longer than this in one go. */
  longestMs?: number;
  /** Kept from just before the first word, so its first sound is not cut off. */
  beforeMs?: number;
  /** Kept after the last word. */
  afterMs?: number;
}

/** waiting: nothing said yet. talking: someone is. done: they stopped. nothing: nobody spoke. */
export type Heard = 'waiting' | 'talking' | 'done' | 'nothing';

/** How loud a piece of sound is, from 0 (silence) to 1. */
export function loudness(piece: Float32Array): number {
  if (piece.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < piece.length; i++) sum += piece[i]! * piece[i]!;
  return Math.sqrt(sum / piece.length);
}

/** A room is never silent. Below this, it is the room. */
const QUIET = 0.008;
/** Talking is this many times louder than the room. */
const OVER_ROOM = 3.5;
/** A cough or a tap is shorter than this. */
const START_MS = 90;

export function createEndpointer({ rate, silenceMs = 9000, pauseMs = 1100, longestMs = 20000, beforeMs = 350, afterMs = 250 }: EndpointOptions) {
  const pieces: Float32Array[] = [];
  /** Where each piece starts, in milliseconds since the microphone opened. */
  const starts: number[] = [];
  let now = 0;
  let room = QUIET;
  let loudSince: number | undefined;
  let firstWord: number | undefined;
  let lastWord = 0;
  let state: Heard = 'waiting';

  return {
    /** Give it the next piece of sound. It answers where things stand. */
    push(piece: Float32Array): Heard {
      if (state === 'done' || state === 'nothing') return state;
      const ms = (piece.length / rate) * 1000;
      pieces.push(piece);
      starts.push(now);
      const level = loudness(piece);
      const loud = level > Math.max(QUIET, room * OVER_ROOM);
      // The room is learnt from the quiet pieces only, and slowly.
      if (!loud) room = room * 0.9 + level * 0.1;
      if (loud) {
        loudSince ??= now;
        if (now + ms - loudSince >= START_MS) {
          firstWord ??= loudSince;
          lastWord = now + ms;
          state = 'talking';
        }
      } else {
        loudSince = undefined;
      }
      now += ms;
      if (state === 'waiting') {
        // Before anyone talks, only the last moment is worth holding on to.
        while (pieces.length > 1 && starts[1]! < now - beforeMs) {
          pieces.shift();
          starts.shift();
        }
        if (now >= silenceMs) state = 'nothing';
      } else if (now - lastWord >= pauseMs || now - firstWord! >= longestMs) {
        state = 'done';
      }
      return state;
    },

    /** What was said, from just before the first word to just after the last. Empty if nobody spoke. Only once. */
    take(): Float32Array {
      if (firstWord === undefined) {
        pieces.length = 0;
        return new Float32Array(0);
      }
      const from = firstWord - beforeMs;
      const to = lastWord + afterMs;
      const kept = pieces.filter((piece, i) => starts[i]! + (piece.length / rate) * 1000 > from && starts[i]! < to);
      const out = new Float32Array(kept.reduce((n, piece) => n + piece.length, 0));
      let at = 0;
      for (const piece of kept) {
        out.set(piece, at);
        at += piece.length;
      }
      pieces.length = 0;
      starts.length = 0;
      return out;
    },
  };
}

export type Endpointer = ReturnType<typeof createEndpointer>;

/**
 * The same sound at 16,000 numbers a second. Microphones give 44,100 or
 * 48,000. Going down, each new number is the average of the ones it replaces,
 * which is enough for speech.
 */
export function toModelRate(sound: Float32Array, rate: number): Float32Array {
  if (rate === MODEL_RATE) return sound;
  const step = rate / MODEL_RATE;
  const out = new Float32Array(Math.floor(sound.length / step));
  for (let i = 0; i < out.length; i++) {
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.min(sound.length, Math.floor((i + 1) * step)));
    let sum = 0;
    for (let j = from; j < to; j++) sum += sound[j]!;
    out[i] = sum / (to - from);
  }
  return out;
}

/** The model stumbles on a clip shorter than this, so short answers get silence added. */
const SHORTEST_S = 1;

export function padded(sound: Float32Array): Float32Array {
  const least = MODEL_RATE * SHORTEST_S;
  if (sound.length >= least) return sound;
  const out = new Float32Array(least);
  out.set(sound, Math.floor((least - sound.length) / 2));
  return out;
}
