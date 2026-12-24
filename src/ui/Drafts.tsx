import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { TEST_BUILD } from '../lib/build';
import { needsReligionTeacher } from '../lesson/tracks';
import type { GuidedLesson, System } from '../lesson/types';
import { Text } from './Text';
import { color, font } from './theme';

/** What this build is, before anything else. Gone from a build for children. */
export function TestNotice() {
  const { t } = useTranslation();
  if (!TEST_BUILD) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.strong}>{t('app.testNotice')}</Text>
    </View>
  );
}

/** Above every list of lessons. A children's build lists only signed lessons, so there it has nothing to say. */
export function DraftsNote() {
  const { t } = useTranslation();
  if (!TEST_BUILD) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.line}>{t('app.drafts')}</Text>
    </View>
  );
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

/** National math and science are written in Arabic only. A language school family must not find out inside a lesson. */
export function ArabicOnly({ system, subject }: { system: System; subject: string }) {
  const { t } = useTranslation();
  if (system !== 'national' || (subject !== 'math' && subject !== 'science')) return null;
  return <Text style={styles.small}>{t('app.inArabic')}</Text>;
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, backgroundColor: color.sand, paddingHorizontal: 14, paddingVertical: 12 },
  strong: { fontFamily: font.bold, fontSize: 17, lineHeight: 24, color: color.ink },
  line: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: color.ink },
  small: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  tag: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: color.sand, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { fontFamily: font.bold, fontSize: 13, lineHeight: 18, color: color.ink },
});
