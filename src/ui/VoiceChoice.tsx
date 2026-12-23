import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { mic, useMic } from '../voice/mic';
import { Button } from './Button';
import { color, font } from './theme';

/** The parent's yes or no to the microphone. Both answers get the same weight. */
export function VoiceChoice() {
  const { t } = useTranslation();
  const { allowed, support } = useMic();
  return (
    <View style={styles.box}>
      <Text style={styles.heading} accessibilityRole="header">{t('voice.title')}</Text>
      <Text style={styles.line}>{t(mic.where === 'phone' ? 'voice.phone' : 'voice.preview')}</Text>
      <View style={styles.buttons}>
        <Button style={styles.button} label={t('voice.allow')} selected={allowed === true} onPress={() => mic.setAllowed(true)} />
        <Button style={styles.button} label={t('voice.tapOnly')} selected={allowed === false} onPress={() => mic.setAllowed(false)} />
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
  box: { gap: 8, borderWidth: 2, borderColor: color.line, borderRadius: 20, padding: 16 },
  heading: { fontFamily: font.title, fontSize: 21, lineHeight: 27, color: color.ink },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  buttons: { flexDirection: 'row', gap: 8 },
  button: { flex: 1 },
});
