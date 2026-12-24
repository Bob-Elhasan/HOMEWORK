import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HELPLINES } from '../../supabase/functions/_shared/tutor/safety';
import { Text } from './Text';
import { color, font } from './theme';

/** Numbers to call, shown when something a child said sounds urgent. */
export function Helplines() {
  const { t } = useTranslation();
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{t('lesson.helplines')}</Text>
      <Text style={styles.note}>{t('lesson.helplinesUnchecked')}</Text>
      {HELPLINES.numbers.map(({ number, label }) => (
        <Text key={number} style={styles.row} selectable>{`${t(`lesson.helpline.${number}`, { defaultValue: label })}: ${number}`}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, backgroundColor: color.sand, padding: 14, gap: 4 },
  title: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: color.ink },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.ink },
  row: { fontFamily: font.bold, fontSize: 20, lineHeight: 28, color: color.ink },
});
