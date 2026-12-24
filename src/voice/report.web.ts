import { OWN_ADDRESS } from '../lib/build';
import { borrow } from './claude-page';
import type { VoiceLang } from './lang';
import { SPEAK_AS } from './lang';
import { ownVoice } from './own-voice';
import { isReady, listPacks } from './page-ears';

// What the web version can do with voice here, for the voice check in a test
// build. See report.ts for the phone's version.

const NAMES: Record<VoiceLang, string> = { en: 'English', ar: 'Arabic', fr: 'French' };
const LANGS: VoiceLang[] = ['en', 'ar', 'fr'];

function machine(): string[] {
  const agent = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const device = /\(([^)]+)\)/.exec(agent)?.[1] ?? 'not named';
  const browser = /(Edg|OPR|Firefox|Chrome|Safari)\/[\d.]+/.exec(agent)?.[0] ?? 'not named';
  return [`Device: ${device}`, `Browser: ${browser}`];
}

/** The preview page inside Claude. */
async function insideClaude(): Promise<string[]> {
  const inClaude = (globalThis as { claude?: unknown }).claude !== undefined;
  const hears = (await borrow('dictation')) !== null;
  const talks = (await borrow('tts')) !== null;
  return [
    `Page: ${inClaude ? 'a preview inside Claude' : 'not inside Claude'}`,
    `Can hear you here: ${hears ? 'yes, with one tap per answer' : 'no'}`,
    `Claude's voice here: ${talks ? 'yes' : "no, so the device's own voice is used"}`,
    ...machine(),
    'Hands-free talking exists in the phone app, and at the web version with its own address.',
  ];
}

/** The app's own web address, where the page listens by itself. */
async function ownAddress(): Promise<string[]> {
  const canListen = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined';
  const packs = await listPacks();
  const pack = (lang: VoiceLang) => (!packs?.models[lang] ? 'no speech pack yet' : isReady(lang) ? 'ready' : 'speech pack not fetched yet');
  const asked = await navigator.permissions
    ?.query({ name: 'microphone' as PermissionName })
    .then((p) => ({ granted: 'allowed', prompt: 'not asked yet', denied: 'refused in the browser settings' })[p.state])
    .catch(() => undefined);
  const voices = typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices();
  const voice = (lang: VoiceLang) => {
    const mine = ownVoice(voices, SPEAK_AS[lang]);
    return mine === null ? 'no' : mine === undefined ? 'the browser picks' : 'yes';
  };
  return [
    'Page: the web version at its own address',
    `This browser can listen inside the page: ${canListen ? 'yes' : 'no'}`,
    ...LANGS.map((lang) => `${NAMES[lang]}: ${pack(lang)}`),
    `Microphone: ${asked ?? 'the browser did not say'}`,
    `The device's own voice: ${LANGS.map((lang) => `${NAMES[lang]} ${voice(lang)}`).join(', ')}`,
    ...machine(),
    'Words are worked out on this device. No sound is sent anywhere.',
  ];
}

export const voiceReport = (): Promise<string[]> => (OWN_ADDRESS ? ownAddress() : insideClaude());
