import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ageForGrade, Eko } from '../src/eko/Eko';
import { LESSONS } from '../src/lesson/lessons';
import { dropOpen, openRun } from '../src/lesson/progress';
import { updateProgress, useProgress } from '../src/lesson/progress-store';
import type { GuidedLesson } from '../src/lesson/types';
import { Button } from '../src/ui/Button';
import { color, font, MAX_WIDTH } from '../src/ui/theme';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <StatusBar style="dark" />
      <View style={[styles.sky, { paddingTop: insets.top + 24 }]}>
        <Text style={styles.name} accessibilityRole="header">{t('app.name')}</Text>
        <Text style={styles.tagline}>{t('app.tagline')}</Text>
        <View style={styles.sand} />
        <Eko mood="hello" age={ageForGrade(LESSONS[0].grade)} size={270} />
      </View>
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={styles.today} accessibilityRole="header">{t('home.title')}</Text>
        {LESSONS.map((lesson) => (
          <LessonCard key={lesson.id} lesson={lesson} onOpen={() => router.push(`/lesson/${lesson.id}`)} />
        ))}
        <Button kind="quiet" label={t('home.parents')} onPress={() => router.push('/parents')} />
        <Text style={styles.note}>{t('app.testBuild')}</Text>
      </View>
    </ScrollView>
  );
}

function LessonCard({ lesson, onOpen }: { lesson: GuidedLesson; onOpen: () => void }) {
  const { t } = useTranslation();
  const progress = useProgress();
  const open = openRun(progress, lesson);
  const done = !!progress.lessons[lesson.id]?.finished.length;
  const startOver = () => {
    updateProgress((p) => dropOpen(p, lesson.id));
    onOpen();
  };
  return (
    <View style={styles.card}>
      <View style={styles.cardText}>
        <Text style={styles.topic}>{lesson.guided.topic}</Text>
        <Text style={styles.grade}>{t('home.grade', { grade: lesson.grade, subject: t(`home.${lesson.subject}`) })}</Text>
        {open && <Text style={styles.grade}>{t('lesson.progress', { step: open.index + 1, total: open.log.length })}</Text>}
        {!open && done && <Text style={styles.done}>{t('home.done')}</Text>}
      </View>
      <View style={styles.cardButtons}>
        <Button kind="primary" label={t(open ? 'home.carryOn' : done ? 'recap.again' : 'home.startLesson')} onPress={onOpen} />
        {open && <Button kind="quiet" label={t('home.startOver')} onPress={startOver} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1 },
  sky: { flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end', backgroundColor: color.sky, paddingHorizontal: 20, overflow: 'hidden' },
  name: { fontFamily: font.title, fontSize: 44, lineHeight: 52, color: color.ink },
  tagline: { fontFamily: font.body, fontSize: 18, lineHeight: 25, color: color.ink, textAlign: 'center', maxWidth: 300, marginBottom: 'auto' },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 56, backgroundColor: color.sand },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 20, gap: 12 },
  today: { fontFamily: font.title, fontSize: 26, lineHeight: 32, color: color.ink },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: color.line, borderRadius: 20, padding: 16 },
  cardText: { flex: 1 },
  cardButtons: { gap: 8 },
  done: { fontFamily: font.bold, fontSize: 15, lineHeight: 21, color: color.good },
  topic: { fontFamily: font.bold, fontSize: 19, lineHeight: 25, color: color.ink },
  grade: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.mute },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
});
