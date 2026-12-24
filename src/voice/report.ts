import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { LISTEN_AS, type VoiceLang } from './lang';
import { speech } from './recognizer';
import { pickLocale } from './support';

// What this phone says it can do with voice, for the voice check in a test
// build. The people building the app cannot hold every phone, so a tester
// sends a screenshot of these lines. Plain English on purpose. It reads the
// phone's settings and nothing anyone said.

const LANGS: [VoiceLang, string][] = [
  ['en', 'English'],
  ['ar', 'Arabic'],
  ['fr', 'French'],
];

const has = (list: string[], lang: VoiceLang) => list.some((l) => l.toLowerCase().startsWith(lang));
const why = (e: unknown) => (e as { code?: string })?.code ?? 'no reason given';

export async function voiceReport(): Promise<string[]> {
  const { Brand, Model, Release } = Platform.constants as { Brand?: string; Model?: string; Release?: string };
  const system = Platform.OS === 'android' ? `Android ${Release ?? ''} (level ${Platform.Version})` : `${Platform.OS} ${Platform.Version}`;
  const lines = [`Phone: ${[Brand, Model].filter(Boolean).join(' ') || 'not named'}, ${system}`];

  const s = speech();
  if (!s) return [...lines, 'Listening is not part of this build.'];

  const onPhone = s.supportsOnDeviceRecognition();
  lines.push(`Can listen without the internet: ${onPhone ? 'yes' : 'no'}`);
  if (onPhone) {
    try {
      // The same question the test build asks before it listens (recognizer.ts).
      const { installedLocales, locales } = await s.getSupportedLocales({});
      if (installedLocales.length + locales.length === 0) lines.push('Languages it can hear: the phone did not say');
      else
        for (const [lang, name] of LANGS) {
          const ready = pickLocale(LISTEN_AS[lang], installedLocales);
          const fetchable = pickLocale(LISTEN_AS[lang], locales);
          lines.push(`${name}: ${ready ? `ready (${ready})` : fetchable ? `needs its speech pack (${fetchable})` : 'this phone does not offer it'}`);
        }
    } catch (e) {
      lines.push(`Languages it can hear: the phone did not say (${why(e)})`);
    }
  }

  try {
    const voices = (await Speech.getAvailableVoicesAsync()).map((v) => v.language);
    lines.push(`Eko's own voice: ${LANGS.map(([lang, name]) => `${name} ${has(voices, lang) ? 'yes' : 'no'}`).join(', ')}`);
  } catch {
    lines.push("Eko's own voice: the phone did not say");
  }

  try {
    const asked = await s.getMicrophonePermissionsAsync();
    lines.push(`Microphone: ${asked.granted ? 'allowed' : asked.canAskAgain ? 'not asked yet' : 'refused in the phone settings'}`);
  } catch {
    // Not worth a line.
  }

  if (Platform.OS === 'android') {
    try {
      const services = s.getSpeechRecognitionServices();
      lines.push(`Speech services: ${services.join(', ') || 'none'}`);
      lines.push(`The usual one: ${s.getDefaultRecognitionService().packageName || 'none'}`);
      lines.push(`Sealed listener that a build for children needs: ${services.includes('com.google.android.as') ? 'on this phone' : 'not on this phone'}`);
    } catch {
      // Not worth a line.
    }
  }
  return lines;
}
