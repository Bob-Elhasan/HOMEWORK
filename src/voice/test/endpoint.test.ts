import test from 'node:test';
import assert from 'node:assert/strict';
import { createEndpointer, loudness, MODEL_RATE, padded, toModelRate, type Heard } from '../endpoint.ts';

const RATE = 48000;
/** One piece of sound as a browser hands it over: 2,048 numbers. */
const PIECE = 2048;

/** A steady hum at this loudness, or a quiet room. */
function sound(ms: number, level: number): Float32Array {
  const out = new Float32Array(Math.round((ms / 1000) * RATE));
  for (let i = 0; i < out.length; i++) out[i] = level * Math.SQRT2 * Math.sin((2 * Math.PI * 220 * i) / RATE);
  return out;
}
const room = (ms: number) => sound(ms, 0.002);
const voice = (ms: number) => sound(ms, 0.08);

function join(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Feeds the sound in pieces and stops where the endpointer does. */
function listen(all: Float32Array, options = {}) {
  const ear = createEndpointer({ rate: RATE, ...options });
  let state: Heard = 'waiting';
  let fed = 0;
  while (fed < all.length && state !== 'done' && state !== 'nothing') {
    state = ear.push(all.subarray(fed, fed + PIECE));
    fed += PIECE;
  }
  return { state, heardMs: (fed / RATE) * 1000, said: ear.take(), ear };
}

test('loudness is zero for silence and the level for a hum', () => {
  assert.equal(loudness(new Float32Array(100)), 0);
  assert.ok(Math.abs(loudness(voice(100)) - 0.08) < 0.002);
});

test('a short answer ends about a second after the last word', () => {
  const { state, heardMs, said } = listen(join(room(600), voice(700), room(3000)));
  assert.equal(state, 'done');
  // 600 + 700 of sound, then the pause.
  assert.ok(heardMs > 2300 && heardMs < 2600, String(heardMs));
  const saidMs = (said.length / RATE) * 1000;
  // The word, a little before it and a little after it. Not the whole wait.
  assert.ok(saidMs > 900 && saidMs < 1500, String(saidMs));
  assert.ok(loudness(said) > 0.04);
});

test('nobody speaking gives up, with nothing to hand over', () => {
  const { state, heardMs, said } = listen(room(12000));
  assert.equal(state, 'nothing');
  assert.ok(heardMs >= 9000 && heardMs < 9100, String(heardMs));
  assert.equal(said.length, 0);
});

test('a tap on the table is not a word', () => {
  const { state } = listen(join(room(500), voice(40), room(1500)), { silenceMs: 2000 });
  assert.equal(state, 'nothing');
});

test('a breath in the middle of a sentence does not end it', () => {
  const { state, said } = listen(join(room(300), voice(600), room(600), voice(600), room(2000)));
  assert.equal(state, 'done');
  const saidMs = (said.length / RATE) * 1000;
  assert.ok(saidMs > 1800 && saidMs < 2500, String(saidMs));
});

test('in a noisy room, talking still stands out and still ends', () => {
  const noisy = (ms: number) => sound(ms, 0.02);
  const { state } = listen(join(noisy(1500), sound(800, 0.2), noisy(2500)));
  assert.equal(state, 'done');
});

test('someone who never stops is cut off', () => {
  const { state, heardMs } = listen(voice(30000), { longestMs: 5000 });
  assert.equal(state, 'done');
  assert.ok(heardMs < 5300, String(heardMs));
});

test('what was said can be taken once only', () => {
  const { ear, said } = listen(join(room(300), voice(700), room(2000)));
  assert.ok(said.length > 0);
  assert.equal(ear.take().length, 0);
});

test('sound is brought down to what the model wants', () => {
  const second = voice(1000);
  const down = toModelRate(second, RATE);
  assert.equal(down.length, MODEL_RATE);
  // Still the same hum, about as loud.
  assert.ok(Math.abs(loudness(down) - 0.08) < 0.01);
  assert.equal(toModelRate(down, MODEL_RATE), down);
  assert.equal(toModelRate(voice(1000).subarray(0, 44100), 44100).length, MODEL_RATE);
});

test('a very short answer gets silence around it', () => {
  const short = new Float32Array(4000).fill(0.1);
  const out = padded(short);
  assert.equal(out.length, MODEL_RATE);
  assert.equal(out[0], 0);
  assert.ok(Math.abs(out[MODEL_RATE / 2]! - 0.1) < 1e-6);
  const long = new Float32Array(MODEL_RATE * 2);
  assert.equal(padded(long), long);
});
