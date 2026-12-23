import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { planFor } from '../src/child/child';
import { useChild } from '../src/child/child-store';
import { ageForGrade, Eko } from '../src/eko/Eko';
import { LESSONS } from '../src/lesson/lessons';
import { planToday } from '../src/lesson/plan';
import { dropOpen, openRun } from '../src/lesson/progress';
import { skipDays, updateProgress, useProgress, useToday } from '../src/lesson/progress-store';
import type { GuidedLesson } from '../src/lesson/types';
import { checkDue } from '../src/path/check';
import { Button } from '../src/ui/Button';
import { color, font, MAX_WIDTH } from '../src/ui/theme';

export default function TodayScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const progress = useProgress();
  const day = useToday();
  const child = useChild();
  if (!child) return <Redirect href="/setup" />;
  if (!child.met) return <Redirect href="/meet" />;

  const { next, reason, helpsWith, finishedToday, review } = planToday(LESSONS, progress, day, planFor(child));
  // The first check waits for the first lesson, unless the child had no topic in mind.
  const sessions = child.check?.days.length ?? 0;
  const playedOne = LESSONS.some((l) => progress.lessons[l.id]?.finished.length);
  const check = checkDue(child.check, day) && (sessions > 0 || playedOne || !progress.classLesson);
  // A check is that day's warm-up, so the usual one waits.
  const warmUp = !check && !child.check?.days.includes(day) && review.length > 0;
  const isClassTopic = (helpsWith ?? next)?.id === progress.classLesson;
  const why = helpsWith
    ? t('home.helpsWith', { topic: helpsWith.guided.topic })
    : t(reason === 'class_topic' ? 'home.classTopic' : 'home.next');
  const openLesson = (lesson: GuidedLesson) => router.push(`/lesson/${lesson.id}`);

  // Grades are left off on purpose: a child should not see that a lesson comes
  // from a lower year.
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <StatusBar style="dark" />
      <View style={[styles.sky, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.name} accessibilityRole="header">{t('app.name')}</Text>
        <Text style={styles.tagline}>{t('app.tagline')}</Text>
        <View style={styles.sand} />
        <Eko mood={finishedToday ? 'cheer' : 'hello'} age={ageForGrade(child.grade)} size={200} />
      </View>
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={styles.heading} accessibilityRole="header">{t('home.hello', { name: child.name })}</Text>
        {finishedToday && next && <Text style={styles.line}>{t('home.doneToday')}</Text>}
        {check && (
          <View style={styles.card}>
            <View style={styles.cardText}>
              <Text style={styles.topic}>{t(sessions > 0 ? 'home.checkAgainTitle' : 'home.checkTitle')}</Text>
              <Text style={styles.small}>{t(sessions > 0 ? 'home.checkAgainWhy' : 'home.checkWhy')}</Text>
            </View>
            <Button kind="primary" label={t('home.checkStart')} onPress={() => router.push('/check')} />
          </View>
        )}
        {warmUp && (
          <View style={styles.card}>
            <View style={styles.cardText}>
              <Text style={styles.topic}>{t('home.reviewTitle')}</Text>
              <Text style={styles.small}>{t('home.reviewCount', { count: review.length })}</Text>
            </View>
            <Button kind="primary" label={t('home.reviewStart')} onPress={() => router.push('/review')} />
          </View>
        )}
        {next ? <NextCard lesson={next} why={why} onOpen={() => openLesson(next)} /> : <Text style={styles.line}>{t('home.allDone')}</Text>}
        {helpsWith && <NextCard lesson={helpsWith} why={t(isClassTopic ? 'home.classTopic' : 'home.after')} onOpen={() => openLesson(helpsWith)} />}

        <Text style={styles.heading} accessibilityRole="header">{t('home.all')}</Text>
        <View>
          {LESSONS.map((lesson, i) => {
            const state = openRun(progress, lesson) ? 'rowOpen' : progress.lessons[lesson.id]?.finished.length ? 'rowDone' : null;
            return (
              <Pressable
                key={lesson.id}
                accessibilityRole="button"
                onPress={() => openLesson(lesson)}
                style={({ pressed }) => [styles.row, i > 0 && styles.rowLine, pressed && styles.pressed]}
              >
                <Text style={styles.rowTopic}>{lesson.guided.topic}</Text>
                {state && <Text style={[styles.rowState, state === 'rowDone' && styles.rowDone]}>{t(`home.${state}`)}</Text>}
              </Pressable>
            );
          })}
        </View>

        <Button kind="quiet" label={t('home.parents')} onPress={() => router.push('/parents')} />
        <Text style={styles.note}>{t('app.testBuild')}</Text>
        <Button kind="quiet" label={t('home.skipDays')} onPress={() => skipDays(2)} />
      </View>
    </ScrollView>
  );
}

function NextCard({ lesson, why, onOpen }: { lesson: GuidedLesson; why: string; onOpen: () => void }) {
  const { t } = useTranslation();
  const open = openRun(useProgress(), lesson);
  const startOver = () => {
    updateProgress((p) => dropOpen(p, lesson.id));
    onOpen();
  };
  return (
    <View style={styles.card}>
      <View style={styles.cardText}>
        <Text style={styles.small}>{open ? t('home.partWay') : why}</Text>
        <Text style={styles.topic}>{lesson.guided.topic}</Text>
        {open && <Text style={styles.small}>{t('lesson.progress', { step: open.index + 1, total: open.log.length })}</Text>}
      </View>
      <View style={styles.cardButtons}>
        <Button kind="primary" label={t(open ? 'home.carryOn' : 'home.startLesson')} onPress={onOpen} />
        {open && <Button kind="quiet" label={t('home.startOver')} onPress={startOver} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1 },
  sky: { alignItems: 'center', justifyContent: 'flex-end', backgroundColor: color.sky, paddingHorizontal: 20, overflow: 'hidden' },
  name: { fontFamily: font.title, fontSize: 40, lineHeight: 48, color: color.ink },
  tagline: { fontFamily: font.body, fontSize: 17, lineHeight: 24, color: color.ink, textAlign: 'center', maxWidth: 300, marginBottom: 12 },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 46, backgroundColor: color.sand },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: 20, gap: 12 },
  heading: { fontFamily: font.title, fontSize: 26, lineHeight: 32, color: color.ink },
  line: { fontFamily: font.body, fontSize: 17, lineHeight: 24, color: color.ink },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: color.line, borderRadius: 20, padding: 16 },
  cardText: { flex: 1 },
  cardButtons: { gap: 8 },
  topic: { fontFamily: font.bold, fontSize: 19, lineHeight: 25, color: color.ink },
  small: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.mute },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8 },
  rowLine: { borderTopWidth: 2, borderTopColor: color.line },
  pressed: { opacity: 0.6 },
  rowTopic: { flex: 1, fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: color.ink },
  rowState: { fontFamily: font.bold, fontSize: 14, lineHeight: 20, color: color.mute },
  rowDone: { color: color.good },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
});
