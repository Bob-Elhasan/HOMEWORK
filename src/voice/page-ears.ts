// The page's side of Eko's ears at the app's own web address. The work itself
// happens in a worker beside the page (scripts/site/ears-worker.js), which the
// site build puts at <site>/asr/. Words are worked out on this device.

import { begun, failed, left, noRoom, planFor, readNote, worked, writeNote, type Note, type Plan } from './ears-note';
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

/** The version of the packs, once the list has been read. */
let version: string | undefined;

/** Which languages this site has ears for. Null if the site has none, or the list can't be read. */
export function listPacks(): Promise<Packs | null> {
  packs ??= fetch(at('ears.json'))
    .then((r) => (r.ok ? (r.json() as Promise<Packs>) : null))
    .then((list) => {
      version = list?.version;
      return list;
    })
    .catch(() => null);
  return packs;
}

// What this browser remembers about its ears, per language. The rules are in
// ears-note.ts: they keep a phone from fetching 60 MB that it cannot use, and
// from starting by itself an engine that took the page down last time.

/** Kept apart per version of the packs, so news about an old pack is not believed of a new one. */
const keyFor = (lang: VoiceLang) => `ears:${version ?? '0'}:${lang}`;

function note(lang: VoiceLang): Note {
  try {
    return readNote(localStorage.getItem(keyFor(lang)));
  } catch {
    return readNote(null);
  }
}

function keep(lang: VoiceLang, next: Note) {
  try {
    localStorage.setItem(keyFor(lang), writeNote(next));
  } catch {
    // A browser that keeps nothing just fetches the pack again next time.
  }
}

/** Work the engine has been given and has not answered yet, per language. */
const busy = new Map<VoiceLang, number>();
/** The person is not looking at the page, so what happens to it now is not the engine's doing. */
let away = false;

function gave(lang: VoiceLang) {
  busy.set(lang, (busy.get(lang) ?? 0) + 1);
  if (!away) keep(lang, begun(note(lang), Date.now()));
}

function answered(lang: VoiceLang, how: (was: Note) => Note) {
  busy.set(lang, Math.max(0, (busy.get(lang) ?? 0) - 1));
  keep(lang, how(note(lang)));
}

// A page that is closed, reloaded or put in the background takes its unanswered
// work off the count. A page that dies never gets to do that, which is how the
// next visit knows.
if (typeof document !== 'undefined' && typeof addEventListener === 'function') {
  const leave = () => {
    if (away) return;
    away = true;
    busy.forEach((n, lang) => {
      for (let i = 0; i < n; i++) keep(lang, left(note(lang)));
    });
  };
  const comeBack = () => {
    if (!away) return;
    away = false;
    busy.forEach((n, lang) => {
      for (let i = 0; i < n; i++) keep(lang, begun(note(lang), Date.now()));
    });
  };
  addEventListener('pagehide', leave);
  addEventListener('pageshow', comeBack);
  document.addEventListener('visibilitychange', () => (document.visibilityState === 'hidden' ? leave() : comeBack()));
}

/** What to do about this language's ears on this device: start them, ask a grown-up, or leave them. */
export async function earsPlan(lang: VoiceLang): Promise<{ plan: Plan; why?: string }> {
  await listPacks();
  return planFor(note(lang), Date.now());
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
      .then(
        () => answered(lang, () => worked(Date.now())),
        (e: Error) => answered(lang, (was) => failed(was, e.message, Date.now())),
      )
      .finally(() => loading.delete(lang));
    gave(lang);
    start().postMessage({ type: 'load', lang });
  }
  if (onProgress) entry.watchers.add(onProgress);
  return entry.promise;
}

/** Sound in, at 16,000 numbers a second. Words out. The sound is handed over, not copied, and not kept. */
export function words(lang: VoiceLang, sound: Float32Array): Promise<string> {
  const id = nextId++;
  const most = mostPieces(sound.length / MODEL_RATE);
  gave(lang);
  return new Promise<string>((done, fail) => {
    waiting.set(id, {
      done: (text) => {
        answered(lang, () => worked(Date.now()));
        done(clearWords(text));
      },
      fail: (why) => {
        // One answer that went wrong is not held against the device, unless it ran out of room.
        answered(lang, (was) => (noRoom(why) ? failed(was, why, Date.now()) : left(was)));
        fail(new Error(why));
      },
    });
    start().postMessage({ type: 'words', id, lang, sound, most }, [sound.buffer]);
  });
}
