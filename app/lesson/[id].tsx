import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { resumeLesson, startLesson } from '../../src/lesson/engine';
import { findLesson } from '../../src/lesson/lessons';
import { isListed } from '../../src/lesson/tracks';
import { openRun, record } from '../../src/lesson/progress';
import { getProgress, today, updateProgress } from '../../src/lesson/progress-store';
import { Button } from '../../src/ui/Button';
import { LessonScreen } from '../../src/ui/LessonScreen';
import { Recap } from '../../src/ui/Recap';
import { Text } from '../../src/ui/Text';
import { color, font } from '../../src/ui/theme';

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const lesson = findLesson(id);
  if (!lesson || !isListed(lesson)) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 24 }]}>
        <Text style={styles.text}>{t('lesson.notFound')}</Text>
        <Button kind="primary" label={t('recap.home')} onPress={() => router.replace('/')} />
      </View>
    );
  }
  const start = () => {
    const saved = openRun(getProgress(), lesson);
    return saved ? resumeLesson(lesson, saved) : startLesson(lesson);
  };
  return (
    <LessonScreen
      key={lesson.id}
      lesson={lesson}
      start={start}
      onChange={(s) => updateProgress((p) => record(p, lesson.id, s, today()))}
      end={(s, leave, restart) => <Recap lesson={lesson} state={s} onAgain={() => restart(startLesson(lesson))} onHome={leave} />}
    />
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, padding: 24, gap: 16, backgroundColor: color.bg },
  text: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: color.ink },
});
