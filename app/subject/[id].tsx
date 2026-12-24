import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { groupTopics, hasTopicList, isReligion, isSubject, subjectsFor, themesFor, topicMap, type Topic, type TopicRow } from '../../src/catalog/catalog';
import { GRADES, type Grade } from '../../src/child/child';
import { useChild } from '../../src/child/child-store';
import { LESSONS } from '../../src/lesson/lessons';
import { dropOpen, openRun } from '../../src/lesson/progress';
import { updateProgress, useProgress } from '../../src/lesson/progress-store';
import { isListed, isSigned, lessonsInGrade, stateOf } from '../../src/lesson/tracks';
import type { GuidedLesson } from '../../src/lesson/types';
import { religionWaits } from '../../src/lib/build';
import { useAppLanguage } from '../../src/lib/i18n';
import { Button } from '../../src/ui/Button';
import { Chevron } from '../../src/ui/Chevron';
import { Chips } from '../../src/ui/Chips';
import { ArabicOnly, DraftLabel, DraftsNote } from '../../src/ui/Drafts';
import { Reading, Text } from '../../src/ui/Text';
import { color, font, MAX_WIDTH } from '../../src/ui/theme';
import { useNames } from '../../src/ui/words';

const SHOWN = LESSONS.filter((l) => isListed(l));
const allDrafts = (lessons: GuidedLesson[]) => !lessons.some(isSigned);

/** One subject, any grade: the lessons there are, and the year's topics with or without one. */
export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gradeName, gradeChip, subjectName } = useNames();
  const child = useChild();
  const [looking, setLooking] = useState<Grade>();
  if (!child || !isSubject(id)) return <Redirect href="/" />;

  const { system } = child;
  const grade = looking ?? child.grade;
  const taught = (g: number) => subjectsFor(system, g).includes(id);
  const lessons = lessonsInGrade(LESSONS, system, id, grade);
  const rows = topicMap(SHOWN, system, id, grade);
  // Until a religion teacher has read them, our own topic headings stay out of sight as well as the drafts.
  const waits = isReligion(id) && religionWaits();
  const nothingYet = waits && !SHOWN.some((l) => l.subject === id);
  const open = (lesson: GuidedLesson) => router.push(`/lesson/${lesson.id}`);

  return (
    <Reading>
      <ScrollView style={styles.page} contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}>
        <StatusBar style="dark" />
        <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
          <Chevron back />
          <Text style={styles.backText}>{t('topics.back')}</Text>
        </Pressable>
        <View>
          <Text style={styles.title} accessibilityRole="header">{subjectName(id)}</Text>
          <Text style={styles.line}>{`${t(`system.${system}`)} · ${gradeName(system, grade)}`}</Text>
          <ArabicOnly system={system} subject={id} />
        </View>
        {!nothingYet && <Chips label={t('topics.grades')} chips={GRADES.map((value) => ({ value, label: gradeChip(system, value), faint: !taught(value) }))} chosen={grade} onPress={setLooking} />}

        {nothingYet ? (
          <Text style={styles.line}>{t('app.religionWaiting')}</Text>
        ) : !taught(grade) ? (
          <Text style={styles.line}>{t('topics.notHere')}</Text>
        ) : (
          <>
            {lessons.length > 0 && allDrafts(lessons) && <DraftsNote />}
            <View style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">{t('topics.lessons')}</Text>
              {lessons.length === 0 && <Text style={styles.line}>{t(waits ? 'app.religionWaiting' : 'topics.noLesson')}</Text>}
              {lessons.map((l) => (
                <LessonCard key={l.id} lesson={l} onOpen={() => open(l)} />
              ))}
            </View>
            {waits ? null : hasTopicList(system) ? <Year rows={rows} onOpen={open} /> : <Strands rows={rows} themes={themesFor(system, grade)} />}
          </>
        )}
      </ScrollView>
    </Reading>
  );
}

function LessonCard({ lesson, onOpen }: { lesson: GuidedLesson; onOpen: () => void }) {
  const { t } = useTranslation();
  const progress = useProgress();
  const state = stateOf(progress, lesson);
  const run = openRun(progress, lesson);
  const startOver = () => {
    updateProgress((p) => dropOpen(p, lesson.id));
    onOpen();
  };
  return (
    <View style={styles.card}>
      <View style={styles.cardText}>
        <Text style={styles.topic}>{lesson.guided.topic}</Text>
        <DraftLabel lesson={lesson} />
        {run && <Text style={styles.small}>{t('lesson.progress', { step: run.index + 1, total: run.log.length })}</Text>}
        {state === 'done' && <Text style={[styles.small, styles.done]}>{t('home.rowDone')}</Text>}
      </View>
      <View style={styles.buttons}>
        <Button kind="primary" label={t(run ? 'home.carryOn' : 'home.startLesson')} onPress={onOpen} />
        {run && <Button kind="quiet" label={t('home.startOver')} onPress={startOver} />}
      </View>
    </View>
  );
}

/** The catalog's own headings, in book order. A topic with no lesson is plain, muted and can't be tapped. */
function Year({ rows, onOpen }: { rows: TopicRow[]; onOpen: (lesson: GuidedLesson) => void }) {
  const { t } = useTranslation();
  const ready = rows.filter((r) => r.lessons.length > 0);
  const count = ready.length === 0 ? 'topics.countNone' : ready.every((r) => allDrafts(r.lessons)) ? 'topics.countDraft' : 'topics.count';
  const groups = groupTopics(rows);
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">{t('topics.year')}</Text>
      <Text style={styles.line}>{t(count, { count: ready.length, total: rows.length })}</Text>
      <Text style={styles.small}>{t('topics.headings')}</Text>
      {groups.map(({ term, strand, rows: list }, i) => (
        <View key={`${term}/${strand}`} style={styles.group}>
          {term && term !== groups[i - 1]?.term && <Text style={styles.term} accessibilityRole="header">{t(term === '1' ? 'topics.term1' : 'topics.term2')}</Text>}
          <Text style={styles.strand}>{strand}</Text>
          {list.map(({ topic, lessons }, n) =>
            lessons.length > 0 ? (
              <Pressable key={n} accessibilityRole="button" onPress={() => onOpen(lessons[0])} style={({ pressed }) => [styles.row, styles.ready, pressed && styles.pressed]}>
                <TopicTitle topic={topic} />
                <LessonState drafts={allDrafts(lessons)} />
                <Chevron />
              </Pressable>
            ) : (
              <View key={n} accessible style={styles.row}>
                <TopicTitle topic={topic} faint />
                <Text style={styles.state}>{t('topics.none')}</Text>
              </View>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

/** Green is for a lesson a teacher has signed. A draft is only a draft. */
function LessonState({ drafts }: { drafts: boolean }) {
  const { t } = useTranslation();
  return <Text style={[styles.state, drafts ? styles.stateDraft : styles.stateReady]}>{t(drafts ? 'topics.draft' : 'topics.ready')}</Text>;
}

function TopicTitle({ topic, faint }: { topic: Topic; faint?: boolean }) {
  // The books' own titles, with the English beside them for a parent who reads English.
  const english = useAppLanguage() === 'en' && topic.titleEn;
  return (
    <View style={styles.rowText}>
      <Text style={[styles.rowTitle, faint && styles.faint]}>{topic.title}</Text>
      {english && <Text style={styles.english}>{topic.titleEn}</Text>}
    </View>
  );
}

/** IB: no list of topics to tick off, so no count either. */
function Strands({ rows, themes }: { rows: TopicRow[]; themes: Topic[] }) {
  const { t } = useTranslation();
  return (
    <>
      <View style={styles.box}>
        <Text style={styles.line}>{t('topics.ibNote')}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">{t('topics.ibStrands')}</Text>
        {rows.map(({ topic, lessons }) => (
          <View key={topic.code} accessible style={styles.row}>
            <TopicTitle topic={topic} faint={lessons.length === 0} />
            <Text style={[styles.state, lessons.length > 0 && (allDrafts(lessons) ? styles.stateDraft : styles.stateReady)]}>
              {lessons.length > 0 ? t(allDrafts(lessons) ? 'topics.strandDrafts' : 'topics.strandLessons', { count: lessons.length }) : t('topics.none')}
            </Text>
          </View>
        ))}
      </View>
      {themes.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">{t('topics.ibThemes')}</Text>
          {themes.map((topic) => (
            <Text key={topic.code} style={styles.line}>{topic.title}</Text>
          ))}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20, gap: 18 },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, minHeight: 48, paddingEnd: 12 },
  backText: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: color.mute },
  title: { fontFamily: font.title, fontSize: 34, lineHeight: 42, color: color.ink },
  heading: { fontFamily: font.title, fontSize: 24, lineHeight: 30, color: color.ink },
  section: { gap: 10 },
  line: { fontFamily: font.body, fontSize: 16, lineHeight: 23, color: color.ink },
  small: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  done: { color: color.good },
  box: { backgroundColor: color.sand, borderRadius: 20, padding: 16 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: color.line, borderRadius: 20, padding: 16 },
  cardText: { flex: 1, gap: 4 },
  buttons: { gap: 8 },
  topic: { fontFamily: font.bold, fontSize: 19, lineHeight: 25, color: color.ink },
  group: { marginTop: 6 },
  term: { fontFamily: font.title, fontSize: 20, lineHeight: 27, color: color.tealDeep, marginTop: 6, marginBottom: 4 },
  strand: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: color.ink, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 8, borderTopWidth: 1, borderTopColor: color.line },
  ready: { minHeight: 52 },
  pressed: { opacity: 0.6 },
  rowText: { flex: 1 },
  rowTitle: { fontFamily: font.body, fontSize: 16, lineHeight: 22, color: color.ink },
  english: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.mute },
  faint: { color: color.mute },
  state: { fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.mute },
  stateDraft: { fontFamily: font.bold, color: color.ink },
  stateReady: { fontFamily: font.bold, color: color.good },
});
