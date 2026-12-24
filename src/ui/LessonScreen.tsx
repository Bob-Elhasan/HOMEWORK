import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoardView } from '../board/BoardView';
import { ageForGrade, Eko } from '../eko/Eko';
import {
  answerChoice,
  answerSpoken,
  answerText,
  askForAnswer,
  askHint,
  boardOf,
  currentQuestion,
  currentStep,
  goOn,
  nextBeat,
  noReply,
  notWhatISaid,
  showMe,
  skipExample,
  type LessonState,
} from '../lesson/engine';
import { languageOf, type GuidedLesson } from '../lesson/types';
import { useTalk } from '../voice/useTalk';
import { Button } from './Button';
import { Helplines } from './Helplines';
import { MicButton } from './MicButton';
import { Field, Reading, Text } from './Text';
import { DraftTag } from './Drafts';
import { color, font, MAX_WIDTH } from './theme';

const EKO_MIN = 90;
const EKO_MAX = 260;
/** A breath between a finished step and the next one. */
const MOVE_ON_MS = 1500;
const NEXT_BEAT_MS = 900;

interface Props {
  lesson: GuidedLesson;
  /** Where to begin. Read once. */
  start: () => LessonState;
  /** Called after every change, to save it. */
  onChange: (s: LessonState) => void;
  /** The screen shown at the end. */
  end: (s: LessonState, leave: () => void, restart: (s: LessonState) => void) => ReactNode;
}

export function LessonScreen({ lesson, start, onChange, end }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const age = ageForGrade(lesson.grade);
  const [s, setS] = useState(start);
  // The child would rather tap or type than talk.
  const [tapping, setTapping] = useState(false);
  const [ekoSize, setEkoSize] = useState(EKO_MIN);
  const scroll = useRef<ScrollViewInstance>(null);
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
  const readOut = useRef('');
  // The last thing the child did was type, not talk.
  const typed = useRef(false);

  const total = lesson.guided.steps.length;
  const asking = s.phase === 'opening' || s.phase === 'question';
  const paused = s.phase === 'paused';

  const lang = languageOf(lesson);
  // A safety reply comes in the language the child used, which may not be the lesson's.
  const sayLang = s.sayLang ?? lang;
  const talk = useTalk({
    age,
    lang: sayLang,
    onHeard: (text) => {
      typed.current = false;
      setS((now) => answerSpoken(lesson, now, text, showAnswers));
    },
    onNothing: () => setS((now) => noReply(lesson, now)),
  });
  // Tapping and typing appear when they are needed: no microphone, Eko
  // misheard, nobody answered, or the child asked for them.
  const showAnswers = !talk.canTalk || s.tapHelp || tapping;
  /** Eko carries the conversation on, instead of waiting for a button. */
  const flowing = talk.canTalk && !tapping;

  const speak = (now: LessonState) => {
    clearTimeout(pause.current);
    if (now.phase === 'done') return talk.hush();
    // The person a child is afraid of may be in the room. Words that were typed
    // get a reply on screen only. Words said out loud are answered out loud.
    if (now.phase === 'paused' && typed.current) return talk.hush();
    // The homework question is read out the first time it is on screen.
    const question = currentQuestion(lesson, now);
    const isNew = now.phase !== 'paused' && readOut.current !== question.id;
    if (isNew) readOut.current = question.id;
    const later = (change: (x: LessonState) => LessonState, ms: number) => {
      pause.current = setTimeout(() => setS((x) => (x.turn === now.turn ? change(x) : x)), ms);
    };
    const step = now.phase === 'question' ? currentStep(lesson, now) : null;
    talk.say(isNew ? `${question.think_prompt} ${now.say}` : now.say, {
      thenListen: flowing && !now.explain && !now.draft && !now.tapHelp && (now.phase === 'opening' || now.phase === 'question'),
      hints: step?.answer.type === 'choice' ? step.answer.options.flatMap((o) => [o.text, ...(o.match ?? [])]) : [],
      onEnd: () => {
        if (now.explain) later((x) => nextBeat(lesson, x), NEXT_BEAT_MS);
        else if (flowing && now.phase === 'won' && now.index < total - 1) later((x) => goOn(lesson, x), MOVE_ON_MS);
      },
    });
  };

  useEffect(() => {
    speak(s);
    if (paused) scroll.current?.scrollTo({ y: 0, animated: false });
    // Speak once per message: `turn` changes with every new one.
  }, [s.turn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(pause.current), []);

  // Saved after every step, so closing the app at any point loses nothing.
  useEffect(() => onChange(s), [s]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Anything the child does by hand stops Eko from moving on unasked. */
  const act = (change: (x: LessonState) => LessonState) => {
    clearTimeout(pause.current);
    talk.hush();
    setS(change);
  };
  const type = (text: string) => {
    typed.current = true;
    act((x) => answerText(lesson, x, text));
  };
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (s.phase === 'done') return end(s, leave, setS);

  const step = s.phase === 'question' ? currentStep(lesson, s) : null;
  const options = s.phase === 'opening' ? lesson.guided.opening.options : step?.answer.type === 'choice' ? step.answer.options : [];
  const long = options.some((o) => o.text.length > 18);
  const last = s.phase === 'won' && s.index === total - 1;
  const answersOpen = asking && !s.explain && showAnswers;
  const { board, show } = boardOf(lesson, s);

  return (
    <Reading lang={lang}>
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
            <Button kind="quiet" label={t(talk.sound ? 'lesson.soundOn' : 'lesson.soundOff')} onPress={talk.toggleSound} />
          </View>

          {s.showHelplines && <Helplines />}
          {!paused && <DraftTag lesson={lesson} />}
          {!paused && (
            <View style={[styles.homework, s.explain && styles.example]}>
              <Text style={styles.question}>{s.explain ? t('lesson.example') : currentQuestion(lesson, s).think_prompt}</Text>
              {/* The board turns itself round for Arabic, so the screen must not do it a second time. */}
              <Reading lang="en" fill={false}>
                <BoardView board={board} show={show} touch={asking && !s.explain} lang={lang} />
              </Reading>
            </View>
          )}

          <View style={[styles.stage, paused && styles.stagePaused]}>
            <View style={styles.sand} />
            <View style={styles.bubble} accessibilityLiveRegion="polite">
              {s.heard && <Text style={styles.heard}>{t('lesson.heard', { answer: s.heard })}</Text>}
              <Reading lang={sayLang} fill={false}>
                <Text style={styles.say}>{s.say}</Text>
              </Reading>
              {s.undo && s.phase === 'question' && (
                <Pressable accessibilityRole="button" onPress={() => act((x) => notWhatISaid(lesson, x))} style={styles.undo} hitSlop={8}>
                  <Text style={styles.undoText}>{t('lesson.notSaid')}</Text>
                </Pressable>
              )}
            </View>
            <View
              style={[styles.eko, paused && styles.ekoPaused]}
              onLayout={({ nativeEvent: { layout } }) => setEkoSize(Math.min(layout.width, layout.height, EKO_MAX))}
            >
              <Eko mood={s.mood} age={age} talking={talk.talking} listening={talk.listening} size={ekoSize} />
            </View>
          </View>

          {paused ? (
            <View style={styles.pad}>
              <Button label={t('lesson.stopToday')} onPress={leave} />
              <Button label={t('lesson.backToLesson')} onPress={() => act((x) => goOn(lesson, x))} />
              <TypeRow key="paused" onSend={type} />
            </View>
          ) : (
            <View style={styles.pad}>
              {answersOpen && options.length > 0 && (
                <View style={[styles.options, long && styles.optionsLong]}>
                  {options.map((o, i) => (
                    <Button key={o.text} label={o.text} long={long} style={!long && styles.option} onPress={() => act((x) => answerChoice(lesson, x, i))} />
                  ))}
                </View>
              )}
              {answersOpen && step?.answer.type === 'number' && (
                <NumberInput key={`${step.id}/${s.draft}`} start={s.draft} unit={step.answer.unit} onCheck={type} />
              )}
              {answersOpen && step?.answer.type === 'fraction' && (
                <FractionInput key={`${step.id}/${s.draft}`} start={s.draft} onCheck={type} />
              )}
              {answersOpen && (tapping || step?.answer.type === 'text') && <TypeRow onSend={type} />}
              {s.offerStop && <Button label={t('lesson.stopToday')} onPress={leave} />}
              {s.phase === 'won' && (
                <Button kind="primary" label={t(last ? 'lesson.finish' : 'lesson.continue')} onPress={() => act((x) => goOn(lesson, x))} />
              )}
              {s.explain && (
                <View style={styles.helpers}>
                  <Button style={styles.helper} label={t('lesson.skipExample')} onPress={() => act((x) => skipExample(lesson, x))} />
                  <Button kind="primary" style={styles.helper} label={t('lesson.nextBeat')} onPress={() => act((x) => nextBeat(lesson, x))} />
                </View>
              )}
              {asking && !s.explain && <MicButton talk={talk} />}
              {asking && !s.explain && (
                <View style={styles.helpers}>
                  {step && <Button kind="quiet" style={styles.helper} label={t('lesson.hint')} onPress={() => act((x) => askHint(lesson, x))} />}
                  {step && <Button kind="quiet" style={styles.helper} label={t('lesson.showMe')} onPress={() => act((x) => showMe(lesson, x))} />}
                  {step && !talk.canTalk && <Button kind="quiet" style={styles.helper} label={t('lesson.tellMe')} onPress={() => act((x) => askForAnswer(lesson, x))} />}
                  <Button kind="quiet" style={styles.helper} label={t('lesson.repeat')} disabled={!talk.sound} onPress={() => speak(s)} />
                  <Button kind="quiet" style={styles.helper} label={t(talk.canTalk ? 'lesson.tap' : 'lesson.type')} selected={tapping} onPress={() => setTapping((v) => !v)} />
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Reading>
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
      <Field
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

function FractionInput({ start = '', onCheck }: { start?: string; onCheck: (text: string) => void }) {
  const { t } = useTranslation();
  const [top, setTop] = useState(start.split('/')[0]);
  const [bottom, setBottom] = useState(start.split('/')[1] ?? '');
  const digits = (set: (v: string) => void) => (v: string) => set(v.replace(/[^0-9٠-٩]/g, ''));
  const ready = top !== '' && bottom !== '';
  const check = () => {
    if (ready) onCheck(`${top}/${bottom}`);
  };
  const box = { keyboardType: 'number-pad', maxLength: 3, autoComplete: 'off', onSubmitEditing: check, style: [styles.input, styles.digit] } as const;
  return (
    <View style={styles.fractionRow}>
      <View style={styles.fraction}>
        <Field {...box} accessibilityLabel={t('lesson.top')} value={top} onChangeText={digits(setTop)} />
        <View style={styles.fractionLine} />
        <Field {...box} accessibilityLabel={t('lesson.bottom')} value={bottom} onChangeText={digits(setBottom)} />
      </View>
      <Button kind="primary" label={t('lesson.check')} disabled={!ready} onPress={check} style={styles.check} />
    </View>
  );
}

/** The plain number pad has no minus on an iPhone, and on the web the browser picks one that may not. */
const NUMBER_KEYS = Platform.select({ ios: 'numbers-and-punctuation', android: 'numeric', default: 'default' } as const);
const NOT_IN_A_NUMBER = /[^0-9٠-٩.,،٫٬\-\u2212\u2013]/g;

function NumberInput({ start = '', unit, onCheck }: { start?: string; unit?: string; onCheck: (text: string) => void }) {
  const { t } = useTranslation();
  const [value, setValue] = useState(start);
  const ready = /[0-9٠-٩]/.test(value);
  const check = () => {
    if (ready) onCheck(value);
  };
  return (
    <View style={styles.fractionRow}>
      {/* Sums run from left to right on the whiteboard, in Arabic too, so the minus stands on the left here as well. */}
      <Reading lang="en" fill={false}>
        <Field
          accessibilityLabel={unit ? t('lesson.answerIn', { unit }) : t('lesson.answer')}
          keyboardType={NUMBER_KEYS}
          maxLength={9}
          autoComplete="off"
          value={value}
          // Kept as typed: a minus, and a comma where the child writes one. The engine reads both.
          onChangeText={(v) => setValue(v.replace(NOT_IN_A_NUMBER, ''))}
          onSubmitEditing={check}
          style={[styles.input, styles.number]}
        />
      </Reading>
      {unit && <Text style={styles.unit}>{unit}</Text>}
      <Button kind="primary" label={t('lesson.check')} disabled={!ready} onPress={check} style={styles.check} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 14, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontFamily: font.bold, fontSize: 20, color: color.mute },
  progress: { flex: 1, flexDirection: 'row', gap: 4 },
  dot: { flex: 1, height: 10, borderRadius: 5, backgroundColor: color.line },
  dotDone: { backgroundColor: color.amber },
  homework: { borderWidth: 2, borderColor: color.line, borderRadius: 18, padding: 12, gap: 10 },
  example: { borderColor: color.tealDeep },
  question: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: color.ink },
  stage: { flexGrow: 1, minHeight: 190, alignItems: 'center', borderRadius: 24, overflow: 'hidden', backgroundColor: color.sky, padding: 12, paddingBottom: 6, gap: 6 },
  stagePaused: { flexGrow: 0, minHeight: 0 },
  eko: { flexGrow: 1, flexBasis: EKO_MIN, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' },
  ekoPaused: { flexGrow: 0, flexBasis: 'auto', height: 110 },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 46, backgroundColor: color.sand },
  bubble: { alignSelf: 'stretch', backgroundColor: color.bg, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  say: { fontFamily: font.bold, fontSize: 18, lineHeight: 25, color: color.ink },
  heard: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.mute },
  undo: { alignSelf: 'flex-start', paddingTop: 6 },
  undoText: { fontFamily: font.bold, fontSize: 15, lineHeight: 21, color: color.tealDeep, textDecorationLine: 'underline' },
  pad: { gap: 10 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionsLong: { flexDirection: 'column', flexWrap: 'nowrap' },
  option: { flexGrow: 1, flexBasis: 100 },
  helpers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  helper: { flexGrow: 1, paddingHorizontal: 6 },
  typeRow: { flexDirection: 'row', gap: 8 },
  input: { borderWidth: 2, borderColor: color.mute, borderRadius: 14, backgroundColor: color.bg, color: color.ink, fontFamily: font.bold },
  typeInput: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: 14, fontSize: 17 },
  fractionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  fraction: { width: 84, gap: 5 },
  fractionLine: { height: 4, borderRadius: 2, backgroundColor: color.ink },
  digit: { width: 84, height: 50, fontSize: 24, textAlign: 'center', padding: 0 },
  number: { width: 110, height: 56, fontSize: 24, textAlign: 'center', padding: 0 },
  unit: { fontFamily: font.bold, fontSize: 17, color: color.ink, marginStart: -10 },
  check: { minWidth: 110 },
});
