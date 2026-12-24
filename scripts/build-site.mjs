// Builds the web version that lives at its own web address: a small folder of
// files for any plain web host. Here Eko listens inside the page itself, so a
// voice never leaves the device (src/voice/recognizer-page.ts).
//
// Usage: npm run build:site -- <folder> [--base /HOMEWORK] [--door <file>] [--no-ears]
//   --base     the path the site lives under. GitHub's free hosting puts a
//              project at /<repository name>. Leave it out at the top of an address.
//   --door     a door file made by scripts/site-door.mjs. The site then asks
//              for a code before it opens.
//   --no-ears  leave out the speech engine and packs (about 60 MB). Eko then
//              can't listen, and everyone taps and types.
//
// Like the preview page, this is a test build for grown-ups: lessons no
// teacher has checked, and no religion lessons at all.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportApp, lessonReport, wrongLessons } from './web-export.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const out = args.find((a, i) => !a.startsWith('--') && !['--base', '--door'].includes(args[i - 1] ?? ''));
if (!out) {
  console.error('Usage: npm run build:site -- <folder> [--base /HOMEWORK] [--door <file>] [--no-ears]');
  process.exit(1);
}
const base = (option('--base') ?? '').replace(/\/+$/, '');
if (base && !/^(\/[A-Za-z0-9._-]+)+$/.test(base)) {
  console.error(`--base must look like /HOMEWORK, and was: ${base}`);
  process.exit(1);
}
const doorFile = option('--door');
const withEars = !args.includes('--no-ears');
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

// 1. The app itself.
const { code, ...lessons } = exportApp({ base, env: { EXPO_PUBLIC_WEB_HOME: 'own', EXPO_PUBLIC_WEB_BASE: base } });
const wrong = wrongLessons(code, lessons);
if (wrong) {
  console.error(`${wrong}\nNothing was written.`);
  process.exit(1);
}
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'app.js'), code);
// A new build gets a new address for its code, so nobody is left with the old one.
const app = `${base}/app.js?v=${sha256(code).slice(0, 10)}`;

// 2. The page. The same file answers every address in the site, so a reload
// in the middle of a lesson lands in the app again and not on an error page.
const door = doorFile ? JSON.parse(readFileSync(doorFile, 'utf8')) : null;
const page = readFileSync(join(here, 'site', door ? 'door.html' : 'open.html'), 'utf8')
  .replaceAll('{{APP}}', app)
  .replaceAll('{{BASE}}', base)
  .replaceAll('{{DOOR}}', door ? JSON.stringify({ salt: door.salt, hash: door.hash, rounds: door.rounds }) : 'null');
for (const name of ['index.html', '404.html']) writeFileSync(join(out, name), page);
// Eko's face, for the browser's tab and for a phone's home screen.
copyFileSync(join(here, '..', 'assets', 'icon.png'), join(out, 'icon.png'));
// Search engines are asked to stay away. The page says so too, because this file only counts at the top of an address.
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

// 3. Eko's ears: the engine and one speech pack per language. They are not in
// the repository. Each file is fetched once from where its maker publishes it,
// checked against the fingerprint in scripts/site/ears-assets.json, and kept
// for the next build.
let ears = 'Left out. Everyone taps and types.';
if (withEars) {
  const assets = JSON.parse(readFileSync(join(here, 'site', 'ears-assets.json'), 'utf8'));
  const kept = join(here, '..', 'node_modules', '.cache', 'homework-ears');
  mkdirSync(kept, { recursive: true });
  const fetched = async ({ from, sha256: want, bytes }) => {
    const file = join(kept, want);
    if (!existsSync(file) || statSync(file).size !== bytes) {
      const answer = await fetch(from);
      if (!answer.ok) throw new Error(`${from}: ${answer.status}`);
      const data = Buffer.from(await answer.arrayBuffer());
      if (sha256(data) !== want) throw new Error(`${from} is not the file that was checked. Nothing from it was used.`);
      writeFileSync(`${file}.part`, data);
      renameSync(`${file}.part`, file);
    }
    return file;
  };
  const put = async (asset, to) => {
    mkdirSync(dirname(join(out, 'asr', to)), { recursive: true });
    copyFileSync(await fetched(asset), join(out, 'asr', to));
  };
  let total = 0;
  for (const asset of assets.engine) {
    await put(asset, asset.to);
    total += asset.bytes;
  }
  const models = {};
  for (const [lang, pack] of Object.entries(assets.packs)) {
    let bytes = 0;
    for (const file of pack.files) {
      await put({ ...file, from: `https://huggingface.co/${pack.source}/resolve/${pack.revision}/${file.path}` }, `models/${pack.dir}/${file.path}`);
      bytes += file.bytes;
    }
    models[lang] = { dir: pack.dir, bytes, ...(pack.tokensPerSecond ? { tokensPerSecond: pack.tokensPerSecond } : {}) };
    total += bytes;
  }
  copyFileSync(join(here, 'site', 'ears-worker.js'), join(out, 'asr', 'worker.js'));
  // The room the engine asks a browser for when it starts, read out of the
  // engine itself. The page asks for the same before it fetches anything, so
  // a phone that would refuse it never fetches the pack (ears-worker.js).
  const asks = assets.engine
    .filter((asset) => asset.to.endsWith('.mjs'))
    .flatMap((asset) => [...readFileSync(join(out, 'asr', asset.to), 'utf8').matchAll(/WebAssembly\.Memory\(\{initial:(\d+),maximum:(\d+),shared:!0\}\)/g)])
    .map(([, initial, maximum]) => ({ initial: Number(initial), maximum: Number(maximum), shared: true }))
    .filter((ask) => ask.maximum > 0);
  const room = asks.length === 1 ? asks[0] : undefined;
  writeFileSync(join(out, 'asr', 'ears.json'), JSON.stringify({ version: assets.version, models, ...(room ? { room } : {}) }));
  writeFileSync(
    join(out, 'asr', 'NOTICE.txt'),
    `Eko's ears are made of other people's work, used under their licences:\n\n${[
      'transformers.min.js: Transformers.js by Hugging Face, Apache License 2.0. https://github.com/huggingface/transformers.js',
      'ort/: ONNX Runtime Web by Microsoft, MIT License. https://github.com/microsoft/onnxruntime',
      ...Object.values(assets.packs).map((p) => `models/${p.dir}/: ${p.source} at ${p.revision}, ${p.licence}. https://huggingface.co/${p.source}`),
    ].join('\n')}\n`,
  );
  ears = `${Object.keys(models).join(', ')}. ${(total / 1e6).toFixed(0)} MB, fetched by a visitor only after they allow voice. ${
    room ? `The engine asks a browser for room up to ${(room.maximum * 65536) / 2 ** 30} GB, and the page checks for that first.` : 'How much room the engine asks for could not be read, so the page does not check for it first.'
  }`;
} else {
  // The page asks which languages it can listen in. None.
  mkdirSync(join(out, 'asr'), { recursive: true });
  writeFileSync(join(out, 'asr', 'ears.json'), JSON.stringify({ version: '0', models: {} }));
}

console.log(`Wrote ${out}
Lives under: ${base || '(the top of its address)'}
Door: ${door ? 'asks for a code' : 'open to anyone with the address'}
Eko's ears: ${ears}
${lessonReport(lessons)}`);
