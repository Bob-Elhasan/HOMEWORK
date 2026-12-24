import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isReligion } from '../src/catalog/catalog';
import { planFor, takesCheck, type Child } from '../src/child/child';
import { eraseChild, updateChild, useChild } from '../src/child/child-store';
import { LESSONS } from '../src/lesson/lessons';
import { parentSummary, setClassLesson, type LessonSummary } from '../src/lesson/progress';
import { eraseProgress, updateProgress, useProgress, useToday } from '../src/lesson/progress-store';
import { classTopics, lessonsFor, planDay, warmUpFor, type SubjectPlan } from '../src/lesson/tracks';
import { useAppLanguage, type AppLanguage } from '../src/lib/i18n';
import { QUICK_CHECK, religionWaits } from '../src/lib/build';
import { ideasForParent, capital } from '../src/path/ideas';
import { startingPoint } from '../src/path/check';
import { Button } from '../src/ui/Button';
import { ArabicOnly, DraftsNote, DraftTag, ON_WEB, said } from '../src/ui/Drafts';
import { Ideas } from '../src/ui/Ideas';
import { Reading, Text } from '../src/ui/Text';
import { VoiceChoice } from '../src/ui/VoiceChoice';
import { color, font, MAX_WIDTH } from '../src/ui/theme';
import { useNames } from '../src/ui/words';

/** Dates in the app's language, with the same digits as everywhere else in the app. */
const DATES: Record<AppLanguage, string> = { en: 'en-GB', ar: 'ar-EG-u-nu-latn', fr: 'fr-FR' };

export default function ParentsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const progress = useProgress();
  const day = useToday();
  const child = useChild();
  const [erasing, setErasing] = useState(false);
  if (!child) return <Redirect href="/welcome" />;
  const mine = child.subjects.flatMap((s) => lessonsFor(LESSONS, child.system, s));
  const summary = parentSummary(mine, progress);
  const plans = planDay(LESSONS, progress, day, planFor(child));
  const review = warmUpFor(plans, child.grade);
  const askForHelp = [...new Set(plans.flatMap((p) => p.plan.askForHelp))];
  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const erase = () => {
    eraseProgress();
    eraseChild();
  };

  return (
    <Reading>
      <ScrollView style={styles.page} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
        <StatusBar style="dark" />
        <Text style={styles.title} accessibilityRole="header">{t('parents.title')}</Text>
        {summary.lessons.length === 0 ? (
          summary.warmUps.total === 0 && <Text style={styles.line}>{t('parents.empty')}</Text>
        ) : (
          <>
            <View style={styles.top}>
              <Text style={styles.line}>{t('parents.finished', { count: summary.finished })}</Text>
              <Text style={styles.line}>{t('parents.aloneNote')}</Text>
              <Text style={styles.line}>{t('parents.hintNote')}</Text>
            </View>
            {summary.solved > 0 && (
              <View style={styles.section}>
                <Text style={styles.heading} accessibilityRole="header">{t('parents.practise')}</Text>
                {summary.practise.length === 0 && <Text style={styles.line}>{t('parents.allAlone')}</Text>}
                {summary.practise.map((p) => (
                  <Text key={p} style={styles.line}>{capital(p)}</Text>
                ))}
              </View>
            )}
          </>
        )}
        {summary.warmUps.total > 0 && (
          <Text style={styles.line}>{t('parents.warmUps', { count: summary.warmUps.total, alone: summary.warmUps.alone })}</Text>
        )}
        {askForHelp.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.heading} accessibilityRole="header">{t('parents.help')}</Text>
            {askForHelp.map((p) => (
              <Text key={p} style={styles.line}>{capital(p)}</Text>
            ))}
            <Text style={styles.note}>{t('parents.helpWhy')}</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">{t('parents.next')}</Text>
          <DraftsNote />
          {review.length > 0 && <Text style={styles.line}>{t('parents.reviewFirst', { count: review.length })}</Text>}
          {plans.map((p) => (
            <SubjectNews key={p.subject} child={child} plan={p} rows={summary.lessons.filter((l) => l.lesson.subject === p.subject)} />
          ))}
        </View>

        {QUICK_CHECK && takesCheck(child) && <Start child={child} />}
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">{t(ON_WEB ? 'voice.titlePreview' : 'voice.title', { name: child.name })}</Text>
          <VoiceChoice allowed={child.voice} onChoose={(voice) => updateChild((c) => ({ ...c, voice }))} />
        </View>
        <ClassTopic child={child} chosen={progress.classLesson} />
        <Text style={styles.note}>{t(said('parents.privacy'))}</Text>
        <Button kind="primary" label={t('recap.home')} onPress={home} />
        <Button kind="quiet" label={t('parents.settings')} onPress={() => router.push('/setup')} />
        <Button kind="quiet" label={t('parents.intro')} onPress={() => router.push('/welcome')} />
        {!erasing && <Button kind="quiet" label={t('parents.erase')} onPress={() => setErasing(true)} />}
        {erasing && (
          <>
            <Button label={t('parents.eraseSure')} onPress={erase} />
            <Button kind="quiet" label={t('parents.keep')} onPress={() => setErasing(false)} />
          </>
        )}
      </ScrollView>
    </Reading>
  );
}

/** One subject: what comes next and why, then every lesson played in it. */
function SubjectNews({ child, plan: { subject, status, plan }, rows }: { child: Child; plan: SubjectPlan; rows: LessonSummary[] }) {
  const { t } = useTranslation();
  const { subjectName, lowerGrade } = useNames();
  const lower = plan.next && lowerGrade(child, plan.next);
  const waits = status === 'none' && isReligion(subject) && religionWaits();
  return (
    <View style={styles.subject}>
      <Text style={styles.subjectName} accessibilityRole="header">{subjectName(subject)}</Text>
      <ArabicOnly system={child.system} subject={subject} />
      {plan.next && plan.reason ? (
        <>
          <Text style={styles.topic}>{plan.next.guided.topic}</Text>
          <DraftTag lesson={plan.next} />
          {lower && <Text style={styles.note}>{lower}</Text>}
          <Text style={styles.note}>{t(`parents.why.${plan.reason}`, { topic: plan.helpsWith?.guided.topic })}</Text>
        </>
      ) : (
        <Text style={styles.note}>{t(waits ? 'app.religionWaiting' : status === 'done' ? 'parents.nextNone' : 'parents.noLessonYet')}</Text>
      )}
      {rows.map((l) => (
        <LessonRow key={l.lesson.id} system={child.system} row={l} />
      ))}
    </View>
  );
}

function Start({ child }: { child: Child }) {
  const { t } = useTranslation();
  const { gradeName } = useNames();
  const start = startingPoint(child.check);
  const { name, system } = child;
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">{t('parents.start')}</Text>
      {start && <Text style={styles.line}>{t('parents.startLevel', { name, grade: gradeName(system, start.level) })}</Text>}
      <Text style={styles.note}>{t(start?.settled ? 'parents.startSettled' : start ? 'parents.startWhy' : 'parents.startNone', { name })}</Text>
    </View>
  );
}

function ClassTopic({ child, chosen }: { child: Child; chosen: string | undefined }) {
  const { t } = useTranslation();
  const { lowerGrade } = useNames();
  const topics = classTopics(LESSONS, planFor(child));
  if (topics.length === 0) return null;
  const known = topics.some((l) => l.id === chosen) ? chosen : undefined;
  const choices = [{ id: undefined, topic: t('parents.classNone') }, ...topics.map((l) => ({ id: l.id, topic: [l.guided.topic, lowerGrade(child, l)].filter(Boolean).join('. ') }))];
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">{t('parents.class')}</Text>
      <Text style={styles.note}>{t('parents.classWhy')}</Text>
      <View accessibilityRole="radiogroup" style={styles.choices}>
        {choices.map(({ id, topic }) => (
          <Pressable
            key={id ?? 'none'}
            accessibilityRole="radio"
            aria-checked={known === id}
            onPress={() => updateProgress((p) => setClassLesson(p, id))}
            style={[styles.choice, known === id && styles.chosen]}
          >
            <Text style={styles.line}>{topic}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function LessonRow({ system, row }: { system: Child['system']; row: LessonSummary }) {
  const { t } = useTranslation();
  const { gradeName, subjectName } = useNames();
  const { lesson } = row;
  const progress = useProgress().lessons[lesson.id];
  const run = progress?.finished.at(-1) ?? progress?.open;
  const ideas = ideasForParent(lesson, run?.log ?? []);
  const date = new Date(`${row.on}T12:00:00`).toLocaleDateString(DATES[useAppLanguage()], { day: 'numeric', month: 'long' });
  return (
    <View style={styles.lesson}>
      <Text style={styles.topic} accessibilityRole="header">{lesson.guided.topic}</Text>
      <DraftTag lesson={lesson} />
      <Text style={styles.note}>{t('parents.subjectGrade', { grade: gradeName(system, lesson.grade), subject: subjectName(lesson.subject) })}</Text>
      <Text style={styles.line}>
        {row.finished ? t(ideas.notYet.length > 0 ? 'parents.lessonToEnd' : 'parents.lessonFinished', { date }) : t('parents.lessonOpen')}
        {row.again && ` ${t('parents.lessonAgain')}`}
      </Text>
      <Ideas ideas={ideas} />
      {row.reviews.total > 0 && <Text style={styles.line}>{t('parents.review', { count: row.reviews.total, alone: row.reviews.alone })}</Text>}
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
  choice: { minHeight: 48, maxWidth: '100%', paddingVertical: 8, justifyContent: 'center', borderWidth: 2, borderColor: color.line, borderRadius: 16, paddingHorizontal: 14 },
  chosen: { borderColor: color.ink, backgroundColor: color.sand },
  subject: { gap: 4, paddingTop: 10, borderTopWidth: 2, borderTopColor: color.line },
  subjectName: { fontFamily: font.bold, fontSize: 15, lineHeight: 21, color: color.tealDeep },
  topic: { fontFamily: font.bold, fontSize: 18, lineHeight: 24, color: color.ink },
  heading: { fontFamily: font.title, fontSize: 21, lineHeight: 27, color: color.ink },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
  lesson: { gap: 4, marginTop: 6, borderWidth: 2, borderColor: color.line, borderRadius: 20, padding: 16 },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
});
