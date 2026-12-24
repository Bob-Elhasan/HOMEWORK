import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { mic, useMic } from '../voice/mic';
import type { Where } from '../voice/mic-core';
import { Button } from './Button';
import { Text } from './Text';
import { color, font } from './theme';

/** The parent's yes or no to the microphone, with what it means. Both answers get the same weight. */
export function VoiceChoice({ allowed, onChoose }: { allowed?: boolean; onChoose: (yes: boolean) => void }) {
  const { t } = useTranslation();
  const { support } = useMic();
  /** While the speech pack is on its way. */
  const [percent, setPercent] = useState<number>();
  const fetchPack = async () => {
    setPercent(0);
    await mic.download(setPercent);
    setPercent(undefined);
  };
  return (
    <View style={styles.box}>
      <Text style={styles.line}>{t(WORDS[mic.where].what)}</Text>
      {/* Only where the voice leaves the device. */}
      {mic.where === 'claude' && <Text style={styles.strong}>{t('voice.noChild')}</Text>}
      <View style={styles.buttons}>
        <Button style={styles.button} label={t('voice.allow')} selected={allowed === true} onPress={() => onChoose(true)} />
        <Button style={styles.button} label={t('voice.tapOnly')} selected={allowed === false} onPress={() => onChoose(false)} />
      </View>
      {allowed && support === 'no' && <Text style={styles.note}>{t(WORDS[mic.where].cannot)}</Text>}
      {allowed && support === 'needs_download' && (
        <>
          <Text style={styles.note}>{t(mic.where === 'page' ? 'voice.needsDownloadPage' : 'voice.needsDownload')}</Text>
          <Button disabled={percent !== undefined} label={percent === undefined ? t('voice.download') : t('voice.downloading', { percent })} onPress={() => void fetchPack()} />
        </>
      )}
    </View>
  );
}

/** What is true about the voice depends on where it becomes words. */
const WORDS: Record<Where, { what: string; cannot: string }> = {
  phone: { what: 'voice.phone', cannot: 'voice.cannotPhone' },
  claude: { what: 'voice.preview', cannot: 'voice.cannotPreview' },
  page: { what: 'voice.page', cannot: 'voice.cannotPage' },
};

const styles = StyleSheet.create({
  box: { gap: 12 },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
  strong: { fontFamily: font.bold, fontSize: 16, lineHeight: 23, color: color.ink },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  buttons: { flexDirection: 'row', gap: 8 },
  button: { flex: 1 },
});
