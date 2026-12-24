import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { mic, useMic } from '../voice/mic';
import { Button } from './Button';
import { Text } from './Text';
import { color, font } from './theme';

/** The parent's yes or no to the microphone, with what it means. Both answers get the same weight. */
export function VoiceChoice({ allowed, onChoose }: { allowed?: boolean; onChoose: (yes: boolean) => void }) {
  const { t } = useTranslation();
  const { support } = useMic();
  return (
    <View style={styles.box}>
      <Text style={styles.line}>{t(mic.where === 'phone' ? 'voice.phone' : 'voice.preview')}</Text>
      {mic.where !== 'phone' && <Text style={styles.strong}>{t('voice.noChild')}</Text>}
      <View style={styles.buttons}>
        <Button style={styles.button} label={t('voice.allow')} selected={allowed === true} onPress={() => onChoose(true)} />
        <Button style={styles.button} label={t('voice.tapOnly')} selected={allowed === false} onPress={() => onChoose(false)} />
      </View>
      {allowed && support === 'no' && <Text style={styles.note}>{t(mic.where === 'phone' ? 'voice.cannotPhone' : 'voice.cannotPreview')}</Text>}
      {allowed && support === 'needs_download' && (
        <>
          <Text style={styles.note}>{t('voice.needsDownload')}</Text>
          <Button label={t('voice.download')} onPress={() => void mic.download()} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
  strong: { fontFamily: font.bold, fontSize: 16, lineHeight: 23, color: color.ink },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  buttons: { flexDirection: 'row', gap: 8 },
  button: { flex: 1 },
});
