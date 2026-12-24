import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ageForGrade, Eko } from '../src/eko/Eko';
import { startReview, type LessonState } from '../src/lesson/engine';
import { planFor } from '../src/child/child';
import { getChild } from '../src/child/child-store';
import { LESSONS } from '../src/lesson/lessons';
import { buildReview } from '../src/lesson/plan';
import { planDay, warmUpFor } from '../src/lesson/tracks';
import { recordReview } from '../src/lesson/progress';
import { getProgress, today, updateProgress } from '../src/lesson/progress-store';
import { kindOf } from '../src/path/skills';
import { Button } from '../src/ui/Button';
import { DraftsNote } from '../src/ui/Drafts';
import { LessonScreen } from '../src/ui/LessonScreen';
import { Text } from '../src/ui/Text';
import { color, font, MAX_WIDTH } from '../src/ui/theme';

export default function ReviewRoute() {
  // Built once, so answering a question doesn't change the list underneath it.
  const [review] = useState(() => {
    const child = getChild();
    const due = child ? warmUpFor(planDay(LESSONS, getProgress(), today(), planFor(child)), child.grade) : [];
    return due.length > 0 ? buildReview(due) : null;
  });
  const [saved] = useState(() => new Set<number>());
  if (!review) return <Redirect href="/" />;
  const { lesson, from } = review;

  // Each question is saved as soon as it is solved or out of hints, so leaving early loses nothing.
  const save = (s: LessonState) => {
    const row = s.log[s.index];
    // Wait while the child can still say "that's not what I said".
    if (s.undo) return;
    if ((s.phase !== 'question' && s.phase !== 'won') || !row || kindOf(row) === 'open' || saved.has(s.index)) return;
    saved.add(s.index);
    updateProgress((p) => recordReview(p, from[s.index], row, today()));
  };
  return (
    <LessonScreen
      lesson={lesson}
      start={() => startReview(lesson)}
      onChange={save}
      end={(_, leave) => <ReviewEnd topics={lesson.guided.steps.map((s) => s.figured_out)} grade={lesson.grade} onHome={leave} />}
    />
  );
}

function ReviewEnd({ topics, grade, onHome }: { topics: string[]; grade: number; onHome: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
      <View style={[styles.sky, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.title} accessibilityRole="header">{t('recap.reviewTitle')}</Text>
        <View style={styles.sand} />
        <Eko mood="cheer" age={ageForGrade(grade)} size={210} />
      </View>
      <View style={styles.body}>
        {topics.map((topic) => (
          <Text key={topic} style={styles.topic}>{topic}</Text>
        ))}
        <Text style={styles.note}>{t('recap.reviewNote')}</Text>
        <DraftsNote />
        <Button kind="primary" label={t('recap.home')} onPress={onHome} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  sky: { alignItems: 'center', backgroundColor: color.sky, paddingHorizontal: 20, overflow: 'hidden' },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 46, backgroundColor: color.sand },
  title: { fontFamily: font.title, fontSize: 34, lineHeight: 42, color: color.ink, textAlign: 'center' },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 20, gap: 10 },
  topic: { fontFamily: font.bold, fontSize: 19, lineHeight: 25, color: color.ink },
  note: { fontFamily: font.body, fontSize: 17, lineHeight: 24, color: color.ink, marginBottom: 8 },
});
