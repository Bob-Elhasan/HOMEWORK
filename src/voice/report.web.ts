import { OWN_ADDRESS } from '../lib/build';
import { borrow } from './claude-page';
import type { VoiceLang } from './lang';
import { SPEAK_AS } from './lang';
import { ownVoice } from './own-voice';
import { lacks } from './page-can';
import { earsPlan, isReady, listPacks } from './page-ears';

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
  const lack = lacks();
  const packs = await listPacks();
  const plans = await Promise.all(LANGS.map((lang) => earsPlan(lang)));
  const pack = (lang: VoiceLang) => {
    if (!packs?.models[lang]) return 'no speech pack yet';
    if (isReady(lang)) return 'ready';
    const { plan, why } = plans[LANGS.indexOf(lang)]!;
    if (plan === 'no') return `the speech engine cannot run here (${why ?? 'no reason given'})`;
    return plan === 'auto' ? 'speech pack fetched before, not started yet' : 'speech pack not fetched yet';
  };
  const asked = await navigator.permissions
    ?.query({ name: 'microphone' as PermissionName })
    .then((p) => ({ granted: 'allowed', prompt: 'not asked yet', denied: 'refused in the browser settings' })[p.state])
    .catch(() => undefined);
  const voices = typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices();
  // Named, because a phone can hand a page a joke voice, and then the name shows it.
  const voice = (lang: VoiceLang) => {
    const mine = ownVoice(voices, SPEAK_AS[lang]);
    return mine === null ? 'none' : mine === undefined ? 'the browser picks' : mine.name ? `"${mine.name}"` : 'yes';
  };
  const homeScreen = (navigator as { standalone?: boolean }).standalone === true || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
  return [
    `Page: the web version at its own address${homeScreen ? ', opened from the home screen' : ''}`,
    `This browser can listen inside the page: ${lack ? `no, ${lack}` : 'yes'}`,
    ...LANGS.map((lang) => `${NAMES[lang]}: ${pack(lang)}`),
    `Microphone: ${asked ?? 'the browser did not say'}`,
    `The device's own voice: ${LANGS.map((lang) => `${NAMES[lang]} ${voice(lang)}`).join(', ')}`,
    ...machine(),
    'Words are worked out on this device. No sound is sent anywhere.',
  ];
}

export const voiceReport = (): Promise<string[]> => (OWN_ADDRESS ? ownAddress() : insideClaude());
