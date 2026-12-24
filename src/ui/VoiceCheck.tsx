import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { updateChild } from '../child/child-store';
import type { Child } from '../child/child';
import { setVoiceLang } from '../voice/lang';
import { mic, useMic } from '../voice/mic';
import { voiceReport } from '../voice/report';
import { Button } from './Button';
import { Text } from './Text';
import { color, font } from './theme';
import { VoiceChoice } from './VoiceChoice';

const NAMES = { en: 'English', ar: 'Arabic', fr: 'French' } as const;

/**
 * For grown-ups trying the test build: what this phone can do with voice, in
 * the phone's own words, and one try at listening. The people building the app
 * cannot hold every phone, so a tester sends a screenshot of this box. It is
 * in English on purpose and it goes with TEST_BUILD (src/lib/build.ts).
 */
export function VoiceCheck({ child }: { child: Child }) {
  const { status } = useMic();
  const [lines, setLines] = useState<string[]>();
  const [heard, setHeard] = useState<string>();

  const check = async () => {
    setHeard(undefined);
    setLines(['Checking.']);
    // The try below listens in the app's language.
    setVoiceLang(child.lang);
    await mic.checkSupport();
    setLines(await voiceReport().catch(() => ['The check itself failed.']));
  };
  const tryIt = () => {
    setHeard(`Listening in ${NAMES[child.lang]}. Say a few words.`);
    const opened = mic.listen({
      onHeard: (text) => setHeard(`Heard: ${text}`),
      onNothing: () => setHeard(`Heard nothing${mic.problem() ? `. The ${mic.where === 'phone' ? 'phone' : 'page'} said: ${mic.problem()}` : ''}.`),
    });
    if (!opened) setHeard('The microphone did not open.');
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">Voice check</Text>
      <Text style={styles.note}>For grown-ups testing. Switch voice on, tap the check, then send a screenshot of this box to the people building the app.</Text>
      <VoiceChoice allowed={child.voice} onChoose={(voice) => updateChild((c) => ({ ...c, voice }))} />
      <Button kind="quiet" label={mic.where === 'phone' ? 'Check this phone' : 'Check this page'} onPress={() => void check()} />
      {lines?.map((line) => (
        <Text key={line} style={styles.line}>{line}</Text>
      ))}
      {lines && status === 'ready' && <Button kind="quiet" label="Say something" onPress={tryIt} />}
      {lines && status === 'off' && <Text style={styles.note}>Voice is switched off, so the microphone stays closed.</Text>}
      {lines && status === 'unavailable' && <Text style={styles.note}>{`The app cannot listen in ${NAMES[child.lang]} on this device, so lessons use tapping and typing.`}</Text>}
      {heard && <Text style={styles.line}>{heard}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8, marginTop: 12, paddingTop: 16, borderTopWidth: 2, borderTopColor: color.line },
  title: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: color.ink },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  line: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.ink },
});
