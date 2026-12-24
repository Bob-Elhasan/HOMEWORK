// Eko's ears at the app's own web address. This file runs beside the page, in
// a worker, so the screen never freezes while words are worked out.
//
// Sound comes in as numbers, words go out. The only thing fetched is this
// site's own files: the engine, and one speech pack per language. No sound is
// sent anywhere and none is kept. `npm run build:site` puts this file and
// those files in the site, see scripts/build-site.mjs.
import { env, pipeline } from './transformers.min.js';

const here = (path) => new URL(path, import.meta.url).href;
// Only this site. Never the model maker's servers.
env.allowRemoteModels = false;
env.allowLocalModels = true;
// A path, not a full address: given a full address the engine takes a pack's
// smaller files for missing and then cannot read sound at all.
env.localModelPath = new URL('./models/', import.meta.url).pathname;
env.backends.onnx.wasm.wasmPaths = here('./ort/');
// A plain web host can't share memory between threads, and one is enough.
env.backends.onnx.wasm.numThreads = 1;

/** What the speech packs take in: 16,000 numbers a second. */
const RATE = 16000;

let list;
const packs = () => (list ??= fetch(here('./ears.json')).then((r) => r.json()));
/** One set of ears per language, made once. */
const ears = new Map();

function load(lang) {
  if (!ears.has(lang)) {
    const made = packs().then(({ models, room }) => {
      const model = models[lang];
      if (!model) throw new Error('no_pack');
      // Before anything big is fetched: will this device give the engine the
      // room it is going to ask for? Small and older phones refuse, iPhones
      // above all, and then the whole pack would be fetched for nothing. This
      // asks for exactly what the engine asks for (scripts/build-site.mjs
      // reads it out of the engine) and lets go of it at once.
      if (room) {
        try {
          new WebAssembly.Memory(room);
        } catch (e) {
          throw new Error(`no_engine_room (${why(e)})`);
        }
      }
      /** file -> [fetched, size] */
      const files = new Map();
      return pipeline('automatic-speech-recognition', model.dir, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p) => {
          if (p.status !== 'progress' || !p.total) return;
          files.set(p.file, [p.loaded, p.total]);
          let fetched = 0;
          let size = 0;
          for (const [a, b] of files.values()) {
            fetched += a;
            size += b;
          }
          // The pack's own size is known, so a small file that arrives first doesn't read as 100.
          postMessage({ type: 'progress', lang, percent: Math.min(99, Math.round((fetched / Math.max(size, model.bytes ?? 0)) * 100)) });
        },
      }).then((run) => ({ run, model }));
    });
    ears.set(lang, made);
    made.catch(() => ears.delete(lang));
  }
  return ears.get(lang);
}

const why = (e) => String((e && e.message) || e).slice(0, 200);

onmessage = async ({ data }) => {
  if (data.type === 'load') {
    try {
      await load(data.lang);
      postMessage({ type: 'loaded', lang: data.lang });
    } catch (e) {
      postMessage({ type: 'failed', lang: data.lang, why: why(e) });
    }
  }
  if (data.type === 'words') {
    try {
      const { run, model } = await load(data.lang);
      const seconds = data.sound.length / RATE;
      const out = await run(data.sound, {
        // How much it may write. The page says (page-words.ts), unless a pack needs its own pace.
        max_new_tokens: model.tokensPerSecond ? Math.ceil(seconds * model.tokensPerSecond) : (data.most ?? 24),
        // Someone spoke, or this would not have been called. Left free, these
        // small models answer one lone word in three with nothing at all.
        min_new_tokens: 1,
      });
      postMessage({ type: 'words', id: data.id, text: String(out.text ?? '').trim() });
    } catch (e) {
      postMessage({ type: 'failed', id: data.id, why: why(e) });
    }
  }
};
