import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HELPLINES } from '../../supabase/functions/_shared/tutor/safety';
import { ageForGrade, Eko } from '../../src/eko/Eko';
import { answerChoice, answerText, askForAnswer, askHint, currentStep, goOn, resumeLesson, startLesson, type LessonState } from '../../src/lesson/engine';
import { findLesson } from '../../src/lesson/lessons';
import { openRun, record } from '../../src/lesson/progress';
import { getProgress, today, updateProgress } from '../../src/lesson/progress-store';
import type { GuidedLesson } from '../../src/lesson/types';
import { useVoice } from '../../src/lesson/useVoice';
import { Button } from '../../src/ui/Button';
import { FractionBars } from '../../src/ui/FractionBars';
import { Recap } from '../../src/ui/Recap';
import { color, font, MAX_WIDTH } from '../../src/ui/theme';

const EKO_MIN = 170;
const EKO_MAX = 320;

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const lesson = findLesson(id);
  if (!lesson) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top + 24 }]}>
        <Text style={styles.question}>{t('lesson.notFound')}</Text>
        <Button kind="primary" label={t('recap.home')} onPress={() => router.replace('/')} />
      </View>
    );
  }
  return <LessonScreen lesson={lesson} />;
}

function LessonScreen({ lesson }: { lesson: GuidedLesson }) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const age = ageForGrade(lesson.grade);
  const [s, setS] = useState<LessonState>(() => {
    const saved = openRun(getProgress(), lesson);
    return saved ? resumeLesson(lesson, saved) : startLesson(lesson);
  });
  const [typing, setTyping] = useState(false);
  const [ekoSize, setEkoSize] = useState(EKO_MIN);
  const scroll = useRef<ScrollViewInstance>(null);
  const voice = useVoice(age);
  const { speak, stop } = voice;

  useEffect(() => {
    if (s.phase === 'done') stop();
    else speak(s.say);
    if (s.phase === 'paused') scroll.current?.scrollTo({ y: 0, animated: false });
    // Speak once per message: `turn` changes with every new one.
  }, [s.turn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Saved after every step, so closing the app at any point loses nothing.
  useEffect(() => updateProgress((p) => record(p, lesson.id, s, today())), [lesson.id, s]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (s.phase === 'done') {
    return <Recap lesson={lesson} state={s} onAgain={() => setS(startLesson(lesson))} onHome={leave} />;
  }

  const total = lesson.guided.steps.length;
  const step = s.phase === 'question' ? currentStep(lesson, s) : null;
  const options = s.phase === 'opening' ? lesson.guided.opening.options : step?.answer.type === 'choice' ? step.answer.options : [];
  const long = options.some((o) => o.text.length > 18);
  const last = s.phase === 'won' && s.index === total - 1;
  const paused = s.phase === 'paused';
  const canType = s.phase === 'opening' || s.phase === 'question';

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <ScrollView
        ref={scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('lesson.back')} onPress={leave} style={styles.close}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
          <View
            style={styles.progress}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t('lesson.progress', { step: Math.max(1, s.index + 1), total })}
          >
            {s.log.map((row) => (
              <View key={row.id} style={[styles.dot, row.solved && styles.dotDone]} />
            ))}
          </View>
          <Button kind="quiet" label={voice.on ? t('lesson.soundOn') : t('lesson.soundOff')} onPress={voice.toggle} />
        </View>

        {s.showHelplines && (
          <View style={styles.helplines}>
            <Text style={styles.helpTitle}>{t('lesson.helplines')}</Text>
            {HELPLINES.numbers.map((h) => (
              <Text key={h.number} style={styles.helpRow} selectable>{`${h.label}: ${h.number}`}</Text>
            ))}
          </View>
        )}
        {!paused && (
          <View style={styles.homework}>
            <Text style={styles.question}>{lesson.questions[0].think_prompt}</Text>
            <FractionBars bars={s.bars} />
          </View>
        )}

        <View style={[styles.stage, paused && styles.stagePaused]}>
          <View style={styles.sand} />
          <View style={styles.bubble} accessibilityLiveRegion="polite">
            <Text style={styles.say}>{s.say}</Text>
          </View>
          <View
            style={[styles.eko, paused && styles.ekoPaused]}
            onLayout={({ nativeEvent: { layout } }) => setEkoSize(Math.min(layout.width, layout.height, EKO_MAX))}
          >
            <Eko mood={s.mood} age={age} talking={voice.talking} size={ekoSize} />
          </View>
        </View>

        {paused ? (
          <View style={styles.pad}>
            <Button label={t('lesson.stopToday')} onPress={leave} />
            <Button label={t('lesson.backToLesson')} onPress={() => setS(goOn(lesson, s))} />
            <TypeRow key="paused" onSend={(text) => setS(answerText(lesson, s, text))} />
          </View>
        ) : (
          <View style={styles.pad}>
            {options.length > 0 && (
              <View style={[styles.options, long && styles.optionsLong]}>
                {options.map((o, i) => (
                  <Button key={o.text} label={o.text} long={long} style={!long && styles.option} onPress={() => setS(answerChoice(lesson, s, i))} />
                ))}
              </View>
            )}
            {step?.answer.type === 'fraction' && <FractionInput key={step.id} onCheck={(text) => setS(answerText(lesson, s, text))} />}
            {s.phase === 'won' && (
              <Button kind="primary" label={last ? t('lesson.finish') : t('lesson.continue')} onPress={() => setS(goOn(lesson, s))} />
            )}
            {canType && typing && <TypeRow onSend={(text) => setS(answerText(lesson, s, text))} />}
            {canType && (
              <View style={styles.helpers}>
                {step && <Button kind="quiet" style={styles.helper} label={t('lesson.hint')} onPress={() => setS(askHint(lesson, s))} />}
                {step && <Button kind="quiet" style={styles.helper} label={t('lesson.tellMe')} onPress={() => setS(askForAnswer(lesson, s))} />}
                <Button kind="quiet" style={styles.helper} label={t('lesson.repeat')} disabled={!voice.on} onPress={() => speak(s.say)} />
                <Button kind="quiet" style={styles.helper} label={t('lesson.type')} selected={typing} onPress={() => setTyping((v) => !v)} />
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TypeRow({ onSend }: { onSend: (text: string) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const send = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };
  return (
    <View style={styles.typeRow}>
      <TextInput
        accessibilityLabel={t('lesson.typeHere')}
        placeholder={t('lesson.typeHere')}
        placeholderTextColor={color.mute}
        value={text}
        onChangeText={setText}
        onSubmitEditing={send}
        submitBehavior="submit"
        maxLength={300}
        // Children's words stay out of keyboard learning and autofill.
        autoComplete="off"
        autoCorrect={false}
        style={[styles.input, styles.typeInput]}
      />
      <Button label={t('lesson.send')} disabled={!text.trim()} onPress={send} />
    </View>
  );
}

function FractionInput({ onCheck }: { onCheck: (text: string) => void }) {
  const { t } = useTranslation();
  const [top, setTop] = useState('');
  const [bottom, setBottom] = useState('');
  const digits = (set: (v: string) => void) => (v: string) => set(v.replace(/[^0-9٠-٩]/g, ''));
  const ready = top !== '' && bottom !== '';
  const check = () => {
    if (ready) onCheck(`${top}/${bottom}`);
  };
  const box = { keyboardType: 'number-pad', maxLength: 3, autoComplete: 'off', onSubmitEditing: check, style: [styles.input, styles.digit] } as const;
  return (
    <View style={styles.fractionRow}>
      <View style={styles.fraction}>
        <TextInput {...box} accessibilityLabel={t('lesson.top')} value={top} onChangeText={digits(setTop)} />
        <View style={styles.fractionLine} />
        <TextInput {...box} accessibilityLabel={t('lesson.bottom')} value={bottom} onChangeText={digits(setBottom)} />
      </View>
      <Button kind="primary" label={t('lesson.check')} disabled={!ready} onPress={check} style={styles.check} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 14, gap: 10 },
  missing: { flex: 1, padding: 24, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontFamily: font.bold, fontSize: 20, color: color.mute },
  progress: { flex: 1, flexDirection: 'row', gap: 4 },
  dot: { flex: 1, height: 10, borderRadius: 5, backgroundColor: color.line },
  dotDone: { backgroundColor: color.amber },
  homework: { borderWidth: 2, borderColor: color.line, borderRadius: 18, padding: 12, gap: 10 },
  question: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: color.ink },
  stage: { flexGrow: 1, minHeight: 270, alignItems: 'center', borderRadius: 24, overflow: 'hidden', backgroundColor: color.sky, padding: 12, paddingBottom: 6, gap: 6 },
  stagePaused: { flexGrow: 0, minHeight: 0 },
  eko: { flexGrow: 1, flexBasis: EKO_MIN, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' },
  ekoPaused: { flexGrow: 0, flexBasis: 'auto', height: 110 },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 46, backgroundColor: color.sand },
  bubble: { alignSelf: 'stretch', backgroundColor: color.bg, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  say: { fontFamily: font.bold, fontSize: 18, lineHeight: 25, color: color.ink },
  pad: { gap: 10 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionsLong: { flexDirection: 'column', flexWrap: 'nowrap' },
  option: { flexGrow: 1, flexBasis: 100 },
  helpers: { flexDirection: 'row', gap: 6 },
  helper: { flexGrow: 1, paddingHorizontal: 6 },
  typeRow: { flexDirection: 'row', gap: 8 },
  input: { borderWidth: 2, borderColor: color.mute, borderRadius: 14, backgroundColor: color.bg, color: color.ink, fontFamily: font.bold },
  typeInput: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: 14, fontSize: 17 },
  fractionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  fraction: { width: 84, gap: 5 },
  fractionLine: { height: 4, borderRadius: 2, backgroundColor: color.ink },
  digit: { width: 84, height: 50, fontSize: 24, textAlign: 'center', padding: 0 },
  check: { minWidth: 130 },
  helplines: { borderRadius: 16, backgroundColor: color.sand, padding: 14, gap: 4 },
  helpTitle: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: color.ink },
  helpRow: { fontFamily: font.bold, fontSize: 20, lineHeight: 28, color: color.ink },
});
