import { borrow } from './claude-page';

// What the preview page can do with voice here, for the voice check in a test
// build. See report.ts for the phone's version.

export async function voiceReport(): Promise<string[]> {
  const inClaude = (globalThis as { claude?: unknown }).claude !== undefined;
  const hears = (await borrow('dictation')) !== null;
  const talks = (await borrow('tts')) !== null;
  const agent = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const device = /\(([^)]+)\)/.exec(agent)?.[1] ?? 'not named';
  const browser = /(Edg|OPR|Firefox|Chrome|Safari)\/[\d.]+/.exec(agent)?.[0] ?? 'not named';
  return [
    `Page: ${inClaude ? 'a preview inside Claude' : 'not inside Claude'}`,
    `Can hear you here: ${hears ? 'yes, with one tap per answer' : 'no'}`,
    `Claude's voice here: ${talks ? 'yes' : "no, so the browser's own voice is used"}`,
    `Device: ${device}`,
    `Browser: ${browser}`,
    'Hands-free talking only exists in the phone app.',
  ];
}
