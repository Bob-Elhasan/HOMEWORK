// Listening at the app's own web address. The page opens the microphone,
// notices when the talking stops (endpoint.ts) and works out the words itself,
// in a worker beside the page (page-ears.ts). The sound never leaves the
// device and none is kept: it sits in memory until it has become words.
//
// Not used on a phone, and not on the preview page inside Claude, where the
// page may not use the microphone itself (see recognizer-claude.ts).

import { createEndpointer, padded, toModelRate, type Endpointer } from './endpoint';
import { voiceLang } from './lang';
import type { EndReason, Recognizer } from './mic-core';
import { fetchedBefore, isReady, listPacks, load, words } from './page-ears';

type Handlers = Parameters<Recognizer['start']>[1];

interface Turn {
  on: Handlers;
  over: boolean;
  /** The microphone is shut and the words are on their way. */
  settling: boolean;
  stream?: MediaStream;
  source?: MediaStreamAudioSourceNode;
  node?: ScriptProcessorNode;
  ear?: Endpointer;
}

let context: AudioContext | undefined;
let problem: string | undefined;
/** One turn at a time. */
let turn: Turn | null = null;

const canListen = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof AudioContext !== 'undefined';

/** Sound may only start after a tap. Any tap that leads here counts. */
function wake(): AudioContext {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume().catch(() => {});
  return context;
}

/** Shuts the microphone, so the browser's own recording sign goes out. */
function shut(t: Turn) {
  if (t.node) t.node.onaudioprocess = null;
  t.source?.disconnect();
  t.node?.disconnect();
  t.stream?.getTracks().forEach((track) => track.stop());
  t.stream = undefined;
}

function end(t: Turn, text: string, why: EndReason) {
  if (t.over) return;
  t.over = true;
  shut(t);
  if (turn === t) turn = null;
  t.on.onEnd(text, why);
}

/** The talking is over: shut the microphone, then turn the sound into words. */
function settle(t: Turn) {
  if (t.over || t.settling) return;
  t.settling = true;
  const sound = t.ear?.take() ?? new Float32Array(0);
  const rate = context?.sampleRate ?? 48000;
  const lang = voiceLang();
  shut(t);
  if (sound.length === 0) return end(t, '', 'done');
  t.on.onClose();
  words(lang, padded(toModelRate(sound, rate)))
    .then((text) => end(t, text, 'done'))
    .catch((e: Error) => {
      problem = e.message;
      end(t, '', 'failed');
    });
}

export const recognizer: Recognizer = {
  handsFree: true,
  where: 'page',

  async support() {
    if (!canListen()) return 'no';
    const lang = voiceLang();
    const packs = await listPacks();
    if (!packs?.models[lang]) return 'no';
    if (isReady(lang)) return 'yes';
    // Fetched on an earlier visit: the browser still has it, so nobody needs to be asked again.
    if (await fetchedBefore(lang)) {
      try {
        await load(lang);
        return 'yes';
      } catch (e) {
        problem = (e as Error).message;
      }
    }
    return 'needs_download';
  },

  problem: () => problem,

  async download(onProgress) {
    wake();
    try {
      await load(voiceLang(), onProgress);
    } catch (e) {
      problem = (e as Error).message;
      throw e;
    }
  },

  start(_hints, on) {
    problem = undefined;
    const mine: Turn = { on, over: false, settling: false };
    turn = mine;
    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
      .then((stream) => {
        if (mine.over) return stream.getTracks().forEach((track) => track.stop());
        const audio = wake();
        mine.stream = stream;
        mine.source = audio.createMediaStreamSource(stream);
        // Old but everywhere. It hands over the sound in small pieces.
        mine.node = audio.createScriptProcessor(2048, 1, 1);
        mine.ear = createEndpointer({ rate: audio.sampleRate });
        mine.node.onaudioprocess = (e) => {
          if (mine.over || mine.settling) return;
          // A copy, because the browser uses the same piece of memory again.
          const state = mine.ear!.push(new Float32Array(e.inputBuffer.getChannelData(0)));
          if (state === 'done' || state === 'nothing') settle(mine);
        };
        mine.source.connect(mine.node);
        // It only runs when it leads somewhere. What it passes on is silence.
        mine.node.connect(audio.destination);
        on.onOpen();
      })
      .catch((e: { name?: string }) => {
        problem = e?.name ?? 'failed';
        // The person or the browser said no: go to tapping instead of asking again.
        end(mine, '', ['NotAllowedError', 'SecurityError', 'NotFoundError'].includes(e?.name ?? '') ? 'denied' : 'failed');
      });
  },

  finish() {
    if (turn) settle(turn);
  },

  cancel() {
    if (!turn) return;
    turn.over = true;
    shut(turn);
    turn = null;
  },
};
