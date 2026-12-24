import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ageForGrade, Eko } from '../eko/Eko';
import type { LessonState } from '../lesson/engine';
import { isSigned } from '../lesson/tracks';
import type { GuidedLesson } from '../lesson/types';
import { ideasForChild } from '../path/ideas';
import { Button } from './Button';
import { DraftLabel, DraftsNote } from './Drafts';
import { Ideas } from './Ideas';
import { Text } from './Text';
import { color, font, MAX_WIDTH } from './theme';

interface Props {
  lesson: GuidedLesson;
  state: LessonState;
  onAgain: () => void;
  onHome: () => void;
}

/** The child's own end screen. What a parent reads is on the parents' page, not here. */
export function Recap({ lesson, state, onAgain, onHome }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const ideas = ideasForChild(lesson, state.log);

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
      <View style={[styles.sky, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.title} accessibilityRole="header">{t(ideas.notYet.length > 0 ? 'recap.titlePart' : 'recap.title')}</Text>
        <View style={styles.sand} />
        <Eko mood="cheer" age={ageForGrade(lesson.grade)} size={210} />
      </View>
      <View style={styles.body}>
        <Ideas ideas={ideas} />
        {!isSigned(lesson) && (
          <View style={styles.draft}>
            <DraftLabel lesson={lesson} />
            <DraftsNote />
          </View>
        )}
        <Button kind="primary" label={t('recap.home')} onPress={onHome} />
        <Button label={t('recap.again')} onPress={onAgain} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  sky: { alignItems: 'center', backgroundColor: color.sky, paddingHorizontal: 20, overflow: 'hidden' },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 46, backgroundColor: color.sand },
  title: { fontFamily: font.title, fontSize: 34, lineHeight: 42, color: color.ink, textAlign: 'center' },
  draft: { gap: 6 },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 20, gap: 18 },
});
