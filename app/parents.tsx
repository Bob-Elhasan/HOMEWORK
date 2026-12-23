import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { planFor, type Child } from '../src/child/child';
import { eraseChild, updateChild, useChild } from '../src/child/child-store';
import { LESSONS } from '../src/lesson/lessons';
import { planToday } from '../src/lesson/plan';
import { parentSummary, setClassLesson, type LessonSummary } from '../src/lesson/progress';
import { eraseProgress, updateProgress, useProgress, useToday } from '../src/lesson/progress-store';
import { startingPoint } from '../src/path/check';
import { Button } from '../src/ui/Button';
import { VoiceChoice } from '../src/ui/VoiceChoice';
import { color, font, MAX_WIDTH } from '../src/ui/theme';

export default function ParentsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const progress = useProgress();
  const summary = parentSummary(LESSONS, progress);
  const day = useToday();
  const child = useChild();
  const [erasing, setErasing] = useState(false);
  if (!child) return <Redirect href="/setup" />;
  const plan = planToday(LESSONS, progress, day, planFor(child));
  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const erase = () => {
    eraseProgress();
    eraseChild();
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <StatusBar style="dark" />
      <Text style={styles.title} accessibilityRole="header">{t('parents.title')}</Text>
      {summary.lessons.length === 0 ? (
        <Text style={styles.line}>{t(summary.warmUps.total > 0 ? 'parents.noLesson' : 'parents.empty')}</Text>
      ) : (
        <>
          <View style={styles.top}>
            <Text style={styles.line}>{t('parents.finished', { count: summary.finished })}</Text>
            <Text style={styles.line}>{t('parents.alone', { count: summary.alone, total: summary.solved })}</Text>
            <Text style={styles.line}>{t('recap.parentHints', { count: summary.hints })}</Text>
          </View>
          {summary.solved > 0 && (
            <View style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">{t('parents.practise')}</Text>
              {summary.practise.length === 0 && <Text style={styles.line}>{t('parents.allAlone')}</Text>}
              {summary.practise.map((p) => (
                <Text key={p} style={styles.line}>{p[0].toUpperCase() + p.slice(1)}</Text>
              ))}
            </View>
          )}
        </>
      )}
      {summary.warmUps.total > 0 && (
        <Text style={styles.line}>{t('parents.warmUps', { count: summary.warmUps.total, alone: summary.warmUps.alone })}</Text>
      )}
      {plan.askForHelp.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">{t('parents.help')}</Text>
          {plan.askForHelp.map((p) => (
            <Text key={p} style={styles.line}>{p[0].toUpperCase() + p.slice(1)}</Text>
          ))}
          <Text style={styles.note}>{t('parents.helpWhy')}</Text>
        </View>
      )}
      {plan.next && plan.reason && (
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">{t('parents.next')}</Text>
          <Text style={styles.line}>
            {plan.next.guided.topic}. {t(`parents.why.${plan.reason}`, { topic: plan.helpsWith?.guided.topic })}
          </Text>
          {plan.review.length > 0 && <Text style={styles.line}>{t('parents.reviewFirst', { count: plan.review.length })}</Text>}
        </View>
      )}
      <Start child={child} />
      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">{t('voice.title', { name: child.name })}</Text>
        <VoiceChoice allowed={child.voice} onChoose={(voice) => updateChild((c) => ({ ...c, voice }))} />
      </View>
      <ClassTopic chosen={progress.classLesson} />
      {summary.lessons.map((l) => (
        <LessonRow key={l.lesson.id} row={l} />
      ))}
      <Text style={styles.note}>{t('parents.privacy')}</Text>
      <Button kind="primary" label={t('recap.home')} onPress={home} />
      <Button kind="quiet" label={t('parents.settings')} onPress={() => router.push('/setup')} />
      {!erasing && <Button kind="quiet" label={t('parents.erase')} onPress={() => setErasing(true)} />}
      {erasing && (
        <>
          <Button label={t('parents.eraseSure')} onPress={erase} />
          <Button kind="quiet" label={t('parents.keep')} onPress={() => setErasing(false)} />
        </>
      )}
    </ScrollView>
  );
}

function Start({ child }: { child: Child }) {
  const { t } = useTranslation();
  const start = startingPoint(child.check);
  const { name } = child;
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">{t('parents.start')}</Text>
      {start && <Text style={styles.line}>{t('parents.startLevel', { name, grade: start.level })}</Text>}
      <Text style={styles.note}>{t(start?.settled ? 'parents.startSettled' : start ? 'parents.startWhy' : 'parents.startNone', { name })}</Text>
    </View>
  );
}

function ClassTopic({ chosen }: { chosen: string | undefined }) {
  const { t } = useTranslation();
  const choices = [{ id: undefined, topic: t('parents.classNone') }, ...LESSONS.map((l) => ({ id: l.id, topic: l.guided.topic }))];
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">{t('parents.class')}</Text>
      <Text style={styles.note}>{t('parents.classWhy')}</Text>
      <View accessibilityRole="radiogroup" style={styles.choices}>
        {choices.map(({ id, topic }) => (
          <Pressable
            key={topic}
            accessibilityRole="radio"
            aria-checked={chosen === id}
            onPress={() => updateProgress((p) => setClassLesson(p, id))}
            style={[styles.choice, chosen === id && styles.chosen]}
          >
            <Text style={styles.line}>{topic}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function LessonRow({ row }: { row: LessonSummary }) {
  const { t, i18n } = useTranslation();
  const { recap, solved, total } = row;
  const date = new Date(`${row.on}T12:00:00`).toLocaleDateString(i18n.language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' });
  return (
    <View style={styles.lesson}>
      <Text style={styles.heading} accessibilityRole="header">{row.lesson.guided.topic}</Text>
      <Text style={styles.note}>{t('parents.grade', { grade: row.lesson.grade, subject: t(`parents.${row.lesson.subject}`) })}</Text>
      <Text style={styles.line}>
        {row.finished ? t('parents.lessonFinished', { date }) : t('parents.lessonOpen', { count: solved, total })}
        {row.again && ` ${t('parents.lessonAgain')}`}
      </Text>
      {solved > 0 && (
        <Text style={styles.line}>
          {t('recap.parentAlone', { count: recap.alone.length, total: solved })} {t('recap.parentHints', { count: recap.hints })}
        </Text>
      )}
      {recap.askedForAnswer > 0 && <Text style={styles.line}>{t('recap.parentAsked', { count: recap.askedForAnswer })}</Text>}
      {row.reviews.total > 0 && <Text style={styles.line}>{t('parents.review', { count: row.reviews.total, alone: row.reviews.alone })}</Text>}
      {row.firstAlone !== undefined && <Text style={styles.line}>{t('parents.firstTime', { count: row.firstAlone, total })}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20, gap: 18 },
  title: { fontFamily: font.title, fontSize: 34, lineHeight: 42, color: color.ink },
  top: { gap: 4, backgroundColor: color.sand, borderRadius: 20, padding: 16 },
  section: { gap: 6 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 48, justifyContent: 'center', borderWidth: 2, borderColor: color.line, borderRadius: 16, paddingHorizontal: 14 },
  chosen: { borderColor: color.ink, backgroundColor: color.sand },
  heading: { fontFamily: font.title, fontSize: 21, lineHeight: 27, color: color.ink },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
  lesson: { gap: 4, borderWidth: 2, borderColor: color.line, borderRadius: 20, padding: 16 },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
});
