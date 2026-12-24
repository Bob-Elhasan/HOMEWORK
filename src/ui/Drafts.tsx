import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { needsReligionTeacher } from '../lesson/tracks';
import type { GuidedLesson } from '../lesson/types';
import { Text } from './Text';
import { color, font } from './theme';

/** Said once on every screen that lists lessons. True until teachers have signed them off. */
export function DraftsNote() {
  const { t } = useTranslation();
  return <Text style={styles.note}>{t('app.drafts')}</Text>;
}

/** On a religion lesson, wherever it shows. */
export function DraftTag({ lesson }: { lesson: Pick<GuidedLesson, 'review_needed'> }) {
  const { t } = useTranslation();
  if (!needsReligionTeacher(lesson)) return null;
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{t('app.religionDraft')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  tag: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: color.sand, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { fontFamily: font.bold, fontSize: 13, lineHeight: 18, color: color.ink },
});
