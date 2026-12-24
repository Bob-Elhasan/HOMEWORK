import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isReligion } from '../src/catalog/catalog';
import { planFor, takesCheck, type Child } from '../src/child/child';
import { useChild } from '../src/child/child-store';
import { useWelcomed } from '../src/child/welcome-store';
import { ageForGrade, Eko } from '../src/eko/Eko';
import { LESSONS } from '../src/lesson/lessons';
import { openRun, type Progress } from '../src/lesson/progress';
import { useProgress, useToday } from '../src/lesson/progress-store';
import { planDay, warmUpFor, type SubjectPlan } from '../src/lesson/tracks';
import { QUICK_CHECK, religionWaits, TEST_BUILD } from '../src/lib/build';
import { checkDue } from '../src/path/check';
import { Button } from '../src/ui/Button';
import { Chevron } from '../src/ui/Chevron';
import { ArabicOnly, DraftLabel, DraftsNote } from '../src/ui/Drafts';
import { TestBench } from '../src/ui/TestBench';
import { VoiceCheck } from '../src/ui/VoiceCheck';
import { Reading, Text } from '../src/ui/Text';
import { color, font, MAX_WIDTH } from '../src/ui/theme';
import { useNames } from '../src/ui/words';

export default function TodayScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const progress = useProgress();
  const day = useToday();
  const child = useChild();
  const welcomed = useWelcomed();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Eko's introduction comes first: for a new visitor every time, and once on a
  // device that was set up before there was one.
  if (!child || !welcomed) return <Redirect href="/welcome" />;
  if (!child.met) return <Redirect href="/meet" />;

  const plans = planDay(LESSONS, progress, day, planFor(child));
  const review = warmUpFor(plans, child.grade);
  // The first check waits for the first math lesson, unless the child had no topic in mind.
  const sessions = child.check?.days.length ?? 0;
  const playedMath = LESSONS.some((l) => l.subject === 'math' && progress.lessons[l.id]?.finished.length);
  const check = QUICK_CHECK && takesCheck(child) && checkDue(child.check, day) && (sessions > 0 || playedMath || !progress.classLesson);
  // A check is that day's warm-up, so the usual one waits.
  const warmUp = !check && !(takesCheck(child) && child.check?.days.includes(day)) && review.length > 0;
  const finishedToday = plans.some((p) => p.plan.finishedToday);

  return (
    <Reading>
      <ScrollView ref={scroll} style={styles.page} contentContainerStyle={styles.content}>
        <StatusBar style="dark" />
        <View style={[styles.sky, { paddingTop: insets.top + 16 }]}>
          <Text style={styles.name} accessibilityRole="header">{t('app.name')}</Text>
          <Text style={styles.tagline}>{t('app.tagline')}</Text>
          <View style={styles.sand} />
          <Eko mood={finishedToday ? 'cheer' : 'hello'} age={ageForGrade(child.grade)} size={180} />
        </View>
        <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
          <Text style={styles.heading} accessibilityRole="header">{t('home.hello', { name: child.name })}</Text>
          {finishedToday && <Text style={styles.line}>{t('home.doneToday')}</Text>}
          {check && (
            <Extra
              title={t(sessions > 0 ? 'home.checkAgainTitle' : 'home.checkTitle')}
              why={t(sessions > 0 ? 'home.checkAgainWhy' : 'home.checkWhy')}
              go={t('home.checkStart')}
              onGo={() => router.push('/check')}
            />
          )}
          {warmUp && (
            <Extra title={t('home.reviewTitle')} why={t('home.reviewCount', { count: review.length })} go={t('home.reviewStart')} onGo={() => router.push('/review')} />
          )}
          <DraftsNote />
          {plans.map((p) => (
            <SubjectRow
              key={p.subject}
              child={child}
              plan={p}
              progress={progress}
              onSubject={() => router.push(`/subject/${p.subject}`)}
              onLesson={(id) => router.push(`/lesson/${id}`)}
            />
          ))}
          <Button kind="quiet" label={t('home.parents')} onPress={() => router.push('/parents')} />
          {TEST_BUILD && <VoiceCheck child={child} />}
          {TEST_BUILD && <TestBench child={child} scroll={scroll} />}
        </View>
      </ScrollView>
    </Reading>
  );
}

/** The quick check or the warm-up, before the subjects. */
function Extra({ title, why, go, onGo }: { title: string; why: string; go: string; onGo: () => void }) {
  return (
    <View style={[styles.card, styles.extra]}>
      <View style={styles.cardText}>
        <Text style={styles.topic}>{title}</Text>
        <Text style={styles.small}>{why}</Text>
      </View>
      <Button kind="primary" label={go} onPress={onGo} />
    </View>
  );
}

interface RowProps {
  child: Child;
  plan: SubjectPlan;
  progress: Progress;
  onSubject: () => void;
  onLesson: (id: string) => void;
}

/** One subject: its name opens the subject's page, and the button opens the next lesson. */
function SubjectRow({ child, plan: { subject, status, plan }, progress, onSubject, onLesson }: RowProps) {
  const { t } = useTranslation();
  const { subjectName, lowerGrade } = useNames();
  const { next } = plan;
  const lower = next && lowerGrade(child, next);
  const waits = status === 'none' && isReligion(subject) && religionWaits();
  const open = next && openRun(progress, next);
  const why = !next
    ? undefined
    : open
      ? `${t('home.partWay')}. ${t('lesson.progress', { step: open.index + 1, total: open.log.length })}`
      : plan.helpsWith
        ? t('home.helpsWith', { topic: plan.helpsWith.guided.topic })
        : plan.reason === 'class_topic'
          ? t('home.classTopic')
          : undefined;
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={subjectName(subject)}
        accessibilityHint={t('home.topics')}
        onPress={onSubject}
        style={({ pressed }) => [styles.cardText, pressed && styles.pressed]}
      >
        <View style={styles.subject}>
          <Text style={styles.subjectName}>{subjectName(subject)}</Text>
          <Chevron />
        </View>
        {next && <Text style={styles.topic}>{next.guided.topic}</Text>}
        {next && <DraftLabel lesson={next} />}
        {lower && <Text style={styles.small}>{lower}</Text>}
        <ArabicOnly system={child.system} subject={subject} />
        {why && <Text style={styles.small}>{why}</Text>}
        {!next && <Text style={styles.small}>{t(waits ? 'app.religionWaiting' : status === 'done' ? 'home.allDone' : 'home.noLesson')}</Text>}
      </Pressable>
      {next && <Button kind="primary" label={t(open ? 'home.carryOn' : 'home.startLesson')} onPress={() => onLesson(next.id)} />}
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
  extra: { backgroundColor: color.sand, borderColor: color.sand },
  cardText: { flex: 1, minHeight: 48, justifyContent: 'center', gap: 2 },
  subject: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subjectName: { fontFamily: font.bold, fontSize: 15, lineHeight: 21, color: color.tealDeep, flexShrink: 1 },
  pressed: { opacity: 0.6 },
  topic: { fontFamily: font.bold, fontSize: 19, lineHeight: 25, color: color.ink },
  small: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.mute },
});
