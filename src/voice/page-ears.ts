// The page's side of Eko's ears at the app's own web address. The work itself
// happens in a worker beside the page (scripts/site/ears-worker.js), which the
// site build puts at <site>/asr/. Words are worked out on this device.

import { MODEL_RATE } from './endpoint';
import type { VoiceLang } from './lang';
import { clearWords, mostPieces } from './page-words';

/** Where the site lives, such as "/HOMEWORK". Empty at the top of a web address. */
const BASE = process.env.EXPO_PUBLIC_WEB_BASE ?? '';
const at = (file: string) => `${BASE}/asr/${file}`;

interface Pack {
  /** The pack's folder under asr/models/. */
  dir: string;
  /** The size of the pack, for the percentage while it is fetched. */
  bytes?: number;
}
interface Packs {
  /** Changes when the packs change, so an old "already fetched" note is not believed. */
  version: string;
  models: Partial<Record<VoiceLang, Pack>>;
}

type FromWorker =
  | { type: 'progress'; lang: VoiceLang; percent: number }
  | { type: 'loaded'; lang: VoiceLang }
  | { type: 'failed'; lang?: VoiceLang; id?: number; why: string }
  | { type: 'words'; id: number; text: string };

let packs: Promise<Packs | null> | undefined;
let worker: Worker | undefined;
const loading = new Map<VoiceLang, { promise: Promise<void>; done: () => void; fail: (why: string) => void; watchers: Set<(percent: number) => void> }>();
const ready = new Set<VoiceLang>();
const waiting = new Map<number, { done: (text: string) => void; fail: (why: string) => void }>();
let nextId = 0;

/** Which languages this site has ears for. Null if the site has none, or the list can't be read. */
export function listPacks(): Promise<Packs | null> {
  packs ??= fetch(at('ears.json'))
    .then((r) => (r.ok ? (r.json() as Promise<Packs>) : null))
    .catch(() => null);
  return packs;
}

function start(): Worker {
  if (worker) return worker;
  worker = new Worker(at('worker.js'), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'progress') loading.get(data.lang)?.watchers.forEach((w) => w(data.percent));
    if (data.type === 'loaded') {
      ready.add(data.lang);
      loading.get(data.lang)?.done();
    }
    if (data.type === 'words') {
      waiting.get(data.id)?.done(data.text);
      waiting.delete(data.id);
    }
    if (data.type === 'failed') {
      if (data.lang) loading.get(data.lang)?.fail(data.why);
      if (data.id !== undefined) {
        waiting.get(data.id)?.fail(data.why);
        waiting.delete(data.id);
      }
    }
  };
  // The worker itself broke, for example because its file is missing.
  worker.onerror = () => {
    loading.forEach((l) => l.fail('worker_failed'));
    waiting.forEach((w) => w.fail('worker_failed'));
    waiting.clear();
    worker = undefined;
  };
  return worker;
}

const note = async (lang: VoiceLang) => `ears:${(await listPacks())?.version ?? '0'}:${lang}`;

/** True if this browser fetched this language's pack before, so fetching it again is quick. */
export async function fetchedBefore(lang: VoiceLang): Promise<boolean> {
  try {
    return localStorage.getItem(await note(lang)) === '1';
  } catch {
    return false;
  }
}

export const isReady = (lang: VoiceLang) => ready.has(lang);

/** Fetches the engine and the pack, and wakes them up. Safe to call twice. */
export function load(lang: VoiceLang, onProgress?: (percent: number) => void): Promise<void> {
  if (ready.has(lang)) return Promise.resolve();
  let entry = loading.get(lang);
  if (!entry) {
    let done!: () => void;
    let fail!: (why: string) => void;
    const promise = new Promise<void>((yes, no) => {
      done = yes;
      fail = (why) => no(new Error(why));
    });
    const mine = { promise, done, fail, watchers: new Set<(percent: number) => void>() };
    entry = mine;
    loading.set(lang, mine);
    void promise
      .then(async () => {
        try {
          localStorage.setItem(await note(lang), '1');
        } catch {
          // A browser that keeps nothing just fetches it again next time.
        }
      })
      .catch(() => {})
      .finally(() => loading.delete(lang));
    start().postMessage({ type: 'load', lang });
  }
  if (onProgress) entry.watchers.add(onProgress);
  return entry.promise;
}

/** Sound in, at 16,000 numbers a second. Words out. The sound is handed over, not copied, and not kept. */
export function words(lang: VoiceLang, sound: Float32Array): Promise<string> {
  const id = nextId++;
  const most = mostPieces(sound.length / MODEL_RATE);
  return new Promise<string>((done, fail) => {
    waiting.set(id, { done: (text) => done(clearWords(text)), fail: (why) => fail(new Error(why)) });
    start().postMessage({ type: 'words', id, lang, sound, most }, [sound.buffer]);
  });
}
