import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ageForGrade, Eko } from '../eko/Eko';
import { recap, type LessonState } from '../lesson/engine';
import type { GuidedLesson, GuidedStep } from '../lesson/types';
import { Button } from './Button';
import { Text } from './Text';
import { color, font, MAX_WIDTH } from './theme';

interface Props {
  lesson: GuidedLesson;
  state: LessonState;
  onAgain: () => void;
  onHome: () => void;
}

export function Recap({ lesson, state, onAgain, onHome }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const r = recap(lesson, state.log);
  const total = r.alone.length + r.withHelp.length;
  const practise = [...new Set(r.withHelp.map((s) => s.practise))];

  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
      <View style={[styles.sky, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.title} accessibilityRole="header">{t('recap.title')}</Text>
        <View style={styles.sand} />
        <Eko mood="cheer" age={ageForGrade(lesson.grade)} size={210} />
      </View>
      <View style={styles.body}>
        <List title={t('recap.figuredOut')} steps={r.alone} />
        <List title={t('recap.withHelp')} steps={r.withHelp} />
        <View style={styles.parent}>
          <Text style={styles.heading} accessibilityRole="header">{t('recap.parentTitle')}</Text>
          <Text style={styles.line}>{t('recap.parentSolved')}</Text>
          <Text style={styles.line}>
            {t('recap.parentAlone', { count: r.alone.length, total })} {t('recap.parentHints', { count: r.hints })}
          </Text>
          {r.askedForAnswer > 0 && <Text style={styles.line}>{t('recap.parentAsked', { count: r.askedForAnswer })}</Text>}
          {practise.length > 0 && <Text style={styles.line}>{t('recap.parentPractise', { list: practise.join('; ') })}</Text>}
        </View>
        <Button kind="primary" label={t('recap.home')} onPress={onHome} />
        <Button label={t('recap.again')} onPress={onAgain} />
      </View>
    </ScrollView>
  );
}

function List({ title, steps }: { title: string; steps: GuidedStep[] }) {
  if (steps.length === 0) return null;
  return (
    <View style={styles.list}>
      <Text style={styles.heading} accessibilityRole="header">{title}</Text>
      {steps.map((s) => (
        <Text key={s.id} style={styles.item}>{s.figured_out}</Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  sky: { alignItems: 'center', backgroundColor: color.sky, paddingHorizontal: 20, overflow: 'hidden' },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 46, backgroundColor: color.sand },
  title: { fontFamily: font.title, fontSize: 34, lineHeight: 42, color: color.ink, textAlign: 'center' },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 20, gap: 18 },
  list: { gap: 6 },
  heading: { fontFamily: font.title, fontSize: 21, lineHeight: 27, color: color.ink },
  item: { fontFamily: font.body, fontSize: 17, lineHeight: 24, color: color.ink },
  parent: { gap: 6, backgroundColor: color.sand, borderRadius: 20, padding: 16 },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
});
