import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LESSONS } from '../src/lesson/lessons';
import { parentSummary, type LessonSummary } from '../src/lesson/progress';
import { eraseProgress, useProgress } from '../src/lesson/progress-store';
import { Button } from '../src/ui/Button';
import { color, font, MAX_WIDTH } from '../src/ui/theme';

export default function ParentsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const summary = parentSummary(LESSONS, useProgress());
  const [erasing, setErasing] = useState(false);
  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const erase = () => {
    eraseProgress();
    setErasing(false);
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}>
      <StatusBar style="dark" />
      <Text style={styles.title} accessibilityRole="header">{t('parents.title')}</Text>
      {summary.lessons.length === 0 ? (
        <Text style={styles.line}>{t('parents.empty')}</Text>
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
          {summary.lessons.map((l) => (
            <LessonRow key={l.lesson.id} row={l} />
          ))}
        </>
      )}
      <Text style={styles.note}>{t('parents.privacy')}</Text>
      <Button kind="primary" label={t('recap.home')} onPress={home} />
      {summary.lessons.length > 0 && !erasing && <Button kind="quiet" label={t('parents.erase')} onPress={() => setErasing(true)} />}
      {erasing && (
        <>
          <Button label={t('parents.eraseSure')} onPress={erase} />
          <Button kind="quiet" label={t('parents.keep')} onPress={() => setErasing(false)} />
        </>
      )}
    </ScrollView>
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
  heading: { fontFamily: font.title, fontSize: 21, lineHeight: 27, color: color.ink },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
  lesson: { gap: 4, borderWidth: 2, borderColor: color.line, borderRadius: 20, padding: 16 },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
});
