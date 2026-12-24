// Listening at the app's own web address. The page opens the microphone,
// notices when the talking stops (endpoint.ts) and works out the words itself,
// in a worker beside the page (page-ears.ts). The sound never leaves the
// device and none is kept: it sits in memory until it has become words.
//
// Not used on a phone app, and not on the preview page inside Claude, where
// the page may not use the microphone itself (see recognizer-claude.ts).

import { createEndpointer, padded, toModelRate, type Endpointer } from './endpoint';
import { voiceLang } from './lang';
import type { EndReason, Recognizer } from './mic-core';
import { lacks } from './page-can';
import { earsPlan, isReady, listPacks, load, words } from './page-ears';

type Handlers = Parameters<Recognizer['start']>[1];

interface Turn {
  on: Handlers;
  over: boolean;
  /** The microphone is shut and the words are on their way. */
  settling: boolean;
  stream?: MediaStream;
  /** Made for this one answer, and closed after it. */
  audio?: AudioContext;
  source?: MediaStreamAudioSourceNode;
  node?: ScriptProcessorNode;
  ear?: Endpointer;
  watch?: ReturnType<typeof setInterval>;
}

let problem: string | undefined;
/** One turn at a time. */
let turn: Turn | null = null;
/** Answers in a row for which the microphone gave no sound at all. */
let deaf = 0;
/** Answers in a row that the engine could not turn into words. */
let lost = 0;
/** After this many in a row, the page stops opening the microphone and people tap instead. */
const ENOUGH = 2;

/** How often the page looks whether sound is still coming in. */
const LOOK_MS = 500;
/** No sound for this long: the browser is asked again to let it through. */
const NUDGE_MS = 1500;
/** No sound for this long: it is not coming. A phone can stop handing sound over without saying so. */
const NO_SOUND_MS = 5000;

/** Shuts the microphone, so the browser's own recording sign goes out. */
function shut(t: Turn) {
  clearInterval(t.watch);
  if (t.node) t.node.onaudioprocess = null;
  t.source?.disconnect();
  t.node?.disconnect();
  t.stream?.getTracks().forEach((track) => {
    track.onended = null;
    track.stop();
  });
  t.stream = undefined;
  // Closed as well. On a phone that gives Eko's voice its normal loudness back.
  const audio = t.audio;
  t.audio = undefined;
  if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
}

function end(t: Turn, text: string, why: EndReason) {
  if (t.over) return;
  t.over = true;
  shut(t);
  if (turn === t) turn = null;
  t.on.onEnd(text, why);
}

/** It did not work. Once is tried again at the next answer. Twice in a row, and people tap instead. */
const gaveUp = (times: number): EndReason => (times >= ENOUGH ? 'denied' : 'failed');

/** The talking is over: shut the microphone, then turn the sound into words. */
function settle(t: Turn) {
  if (t.over || t.settling) return;
  t.settling = true;
  const sound = t.ear?.take() ?? new Float32Array(0);
  const rate = t.audio?.sampleRate ?? 48000;
  const lang = voiceLang();
  shut(t);
  if (sound.length === 0) return end(t, '', 'done');
  t.on.onClose();
  words(lang, padded(toModelRate(sound, rate)))
    .then((text) => {
      lost = 0;
      end(t, text, 'done');
    })
    .catch((e: Error) => {
      problem = e.message;
      lost += 1;
      end(t, '', gaveUp(lost));
    });
}

export const recognizer: Recognizer = {
  handsFree: true,
  where: 'page',

  async support() {
    const lack = lacks();
    if (lack) {
      problem = lack;
      return 'no';
    }
    const lang = voiceLang();
    const packs = await listPacks();
    if (!packs?.models[lang]) return 'no';
    if (isReady(lang)) return 'yes';
    const { plan, why } = await earsPlan(lang);
    if (plan === 'no') {
      problem = why;
      return 'no';
    }
    if (plan === 'ask') return 'needs_download';
    // It ran here before: the browser still has the files, so nobody needs to be asked again.
    try {
      await load(lang);
      return 'yes';
    } catch (e) {
      problem = (e as Error).message;
    }
    return (await earsPlan(lang)).plan === 'no' ? 'no' : 'needs_download';
  },

  problem: () => problem,

  async download(onProgress) {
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
        mine.stream = stream;
        // Made now, with the microphone open. A phone only lets a page start
        // sound after a tap, or while its microphone is open: and Eko opens
        // the microphone with no tap just before.
        const audio = new AudioContext();
        mine.audio = audio;
        const wake = () => {
          if (audio.state !== 'running' && audio.state !== 'closed') void audio.resume().catch(() => {});
        };
        wake();
        mine.source = audio.createMediaStreamSource(stream);
        // Old but everywhere. It hands over the sound in small pieces.
        mine.node = audio.createScriptProcessor(2048, 1, 1);
        mine.ear = createEndpointer({ rate: audio.sampleRate });
        let lastPiece = Date.now();
        let any = false;
        mine.node.onaudioprocess = (e) => {
          if (mine.over || mine.settling) return;
          lastPiece = Date.now();
          any = true;
          deaf = 0;
          // A copy, because the browser uses the same piece of memory again.
          const state = mine.ear!.push(new Float32Array(e.inputBuffer.getChannelData(0)));
          if (state === 'done' || state === 'nothing') settle(mine);
        };
        mine.source.connect(mine.node);
        // It only runs when it leads somewhere. What it passes on is silence.
        mine.node.connect(audio.destination);
        // The microphone went away by itself: a call came in, or it was switched off in the browser.
        stream.getTracks().forEach((track) => {
          track.onended = () => settle(mine);
        });
        // The end of talking is counted in sound. So if the sound stops coming,
        // nothing would ever end the turn, and the microphone would stay open.
        mine.watch = setInterval(() => {
          if (mine.over || mine.settling) return;
          const quiet = Date.now() - lastPiece;
          if (quiet >= NUDGE_MS) wake();
          if (quiet < NO_SOUND_MS) return;
          // Some came and then it stopped: use what was said.
          if (any) return settle(mine);
          problem = `the microphone opened and no sound came (${audio.state})`;
          deaf += 1;
          end(mine, '', gaveUp(deaf));
        }, LOOK_MS);
        on.onOpen();
      })
      .catch((e: { name?: string }) => {
        problem = e?.name ?? 'failed';
        deaf += 1;
        // The person or the browser said no: go to tapping instead of asking again.
        end(mine, '', ['NotAllowedError', 'SecurityError', 'NotFoundError'].includes(e?.name ?? '') ? 'denied' : gaveUp(deaf));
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
