import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { detectSafety, pausedReply, safetyLanguage, safetyReply } from '../../supabase/functions/_shared/tutor/safety';
import { ageForGrade, Eko } from '../eko/Eko';
import { useAppLanguage, type AppLanguage } from '../lib/i18n';
import type { Mood } from '../eko/rig';
import { hear } from '../voice/hear';
import { useTalk } from '../voice/useTalk';
import { Button } from './Button';
import { Helplines } from './Helplines';
import { MicButton } from './MicButton';
import { Field, Reading, Text } from './Text';
import { color, font, MAX_WIDTH } from './theme';

const EKO_MIN = 90;
const EKO_MAX = 320;

export interface Option {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'answer' | 'quiet';
}

interface Props {
  grade: number;
  /** What Eko speaks here. The app's own language unless the questions are in another. */
  lang?: AppLanguage;
  /** Changes with every new thing Eko says, even if the words repeat. */
  turn: number;
  say: string;
  /** What the voice says, when it differs from the words on screen. */
  aloud?: string;
  mood: Mood;
  /** Shown above Eko: the question being asked. */
  board?: ReactNode;
  options: Option[];
  /** A box to type in for one step. What is typed goes through the same safety check as everything else. */
  box?: { label: string; send: string; start: string; onSend: (text: string) => void };
  /** Anything else under Eko. */
  children?: ReactNode;
  /** What the child said out loud or typed. Worrying words never reach it. */
  onSaid?: (text: string, spoken: boolean) => void;
  /** Eko didn't understand, so the buttons come out. */
  unclear?: boolean;
  /** Eko got to the end of this line without being cut short. For a screen where Eko carries on by itself. */
  onSpoken?: () => void;
  onLeave: () => void;
}

/** Eko talking with a child outside a lesson: one thing said, a few ways to answer. */
export function TalkScreen({ grade, lang: asked, turn, say, aloud = say, mood, board, options, box, children, onSaid, unclear, onSpoken, onLeave }: Props) {
  const { t } = useTranslation();
  const appLang = useAppLanguage();
  const lang = asked ?? appLang;
  const insets = useSafeAreaInsets();
  const age = ageForGrade(grade);
  // The child would rather tap or type than talk.
  const [tapping, setTapping] = useState(false);
  const [silentTurn, setSilentTurn] = useState<number>();
  const [ekoSize, setEkoSize] = useState(EKO_MIN);
  // A safety pause lives only on this screen. It is never saved.
  const [pause, setPause] = useState<{ say: string; lang: AppLanguage; n: number; quiet: boolean } | null>(null);
  // Once the numbers are up they stay up, as in a lesson.
  const [helplines, setHelplines] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // A safety reply comes in the language the child used.
  const sayLang = pause?.lang ?? lang;
  const talk = useTalk({
    age,
    lang: sayLang,
    onHeard: (text) => onReply(text, true),
    onNothing: () => setSilentTurn(turn),
  });
  const canAnswerAloud = talk.canTalk && !!onSaid;
  // As in a lesson, buttons and typing wait until they are needed. A lone
  // button stays: it is a way on, not a list of answers.
  const needed = !!unclear || silentTurn === turn || tapping;
  const showOptions = !canAnswerAloud || needed || options.length === 1;

  const speak = () => {
    // Typed words may mean that someone is in the room. The reply is then only shown.
    if (pause?.quiet) return talk.hush();
    const line = pause ? pause.say : aloud;
    if (!line) return talk.hush();
    talk.say(line, { thenListen: canAnswerAloud && !pause && !needed, hints: options.map((o) => o.label), onEnd: pause ? undefined : onSpoken });
  };
  useEffect(() => {
    speak();
    if (pause) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [turn, pause]); // eslint-disable-line react-hooks/exhaustive-deps

  const onReply = (text: string, spoken: boolean, take = onSaid) => {
    if (!text.trim()) return;
    talk.hush();
    const flag = detectSafety(text, turn);
    if (flag || pause) {
      const said = safetyLanguage(text, sayLang);
      setPause({ say: flag ? safetyReply(flag, grade, said, text) : pausedReply(grade, said, text, true), lang: said, n: (pause?.n ?? turn) + 1, quiet: !spoken });
      setHelplines(true);
    } else if (spoken && hear(text, { type: 'go_on' }).type === 'repeat') speak();
    else take?.(text, spoken);
  };
  const tap = (o: Option) => {
    talk.hush();
    o.onPress();
  };
  const list = options.some((o) => o.label.length > 18);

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
            <Pressable accessibilityRole="button" accessibilityLabel={t('talk.leave')} onPress={onLeave} style={styles.close}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
            <Button kind="quiet" label={t(talk.sound ? 'lesson.soundOn' : 'lesson.soundOff')} onPress={talk.toggleSound} />
          </View>

          {helplines && <Helplines />}
          {!pause && board}

          <View style={styles.stage}>
            <View style={styles.sand} />
            <View style={styles.bubble} accessibilityLiveRegion="polite">
              <Reading lang={sayLang} fill={false}>
                <Text style={styles.say}>{pause ? pause.say : say}</Text>
              </Reading>
            </View>
            <View
              style={styles.eko}
              onLayout={({ nativeEvent: { layout } }) => setEkoSize(Math.min(layout.width, layout.height, EKO_MAX))}
            >
              <Eko mood={pause ? 'rest' : mood} age={age} talking={talk.talking} listening={talk.listening} size={ekoSize} />
            </View>
          </View>

          {pause ? (
            <View style={styles.pad}>
              <Button label={t('lesson.stopToday')} onPress={onLeave} />
              <Button label={t('talk.back')} onPress={() => setPause(null)} />
              <SayRow key="paused" onSend={(text) => onReply(text, false)} />
            </View>
          ) : (
            <View style={styles.pad}>
              {showOptions && options.length > 0 && (
                <View style={[styles.options, list && styles.optionsList]}>
                  {options.map((o) => (
                    <Button key={o.label} kind={o.kind} label={o.label} style={!list && styles.option} onPress={() => tap(o)} />
                  ))}
                </View>
              )}
              {box && <SayRow key={box.label} label={box.label} send={box.send} start={box.start} onSend={(text) => onReply(text, false, box.onSend)} />}
              {children}
              {tapping && onSaid && <SayRow onSend={(text) => onReply(text, false)} />}
              {onSaid && <MicButton talk={talk} />}
              <View style={styles.helpers}>
                <Button kind="quiet" style={styles.helper} label={t('lesson.repeat')} disabled={!talk.sound || !aloud} onPress={speak} />
                {onSaid && <Button kind="quiet" style={styles.helper} label={t(talk.canTalk ? 'lesson.tap' : 'lesson.type')} selected={tapping} onPress={() => setTapping((v) => !v)} />}
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Reading>
  );
}

function SayRow({ onSend, label, send, start = '' }: { onSend: (text: string) => void; label?: string; send?: string; start?: string }) {
  const { t } = useTranslation();
  const [text, setText] = useState(start);
  const hint = label ?? t('lesson.typeHere');
  const submit = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };
  return (
    <View style={styles.sayRow}>
      <Field
        accessibilityLabel={hint}
        placeholder={hint}
        placeholderTextColor={color.mute}
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        submitBehavior="submit"
        maxLength={300}
        // Children's words stay out of keyboard learning and autofill.
        autoComplete="off"
        autoCorrect={false}
        style={styles.input}
      />
      <Button label={send ?? t('lesson.send')} disabled={!text.trim()} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 14, gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontFamily: font.bold, fontSize: 20, color: color.mute },
  stage: { flexGrow: 1, minHeight: 190, alignItems: 'center', borderRadius: 24, overflow: 'hidden', backgroundColor: color.sky, padding: 12, paddingBottom: 6, gap: 6 },
  sand: { position: 'absolute', bottom: 0, start: 0, end: 0, height: 46, backgroundColor: color.sand },
  bubble: { alignSelf: 'stretch', backgroundColor: color.bg, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  say: { fontFamily: font.bold, fontSize: 18, lineHeight: 25, color: color.ink },
  eko: { flexGrow: 1, flexBasis: EKO_MIN, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' },
  pad: { gap: 10 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionsList: { flexDirection: 'column', flexWrap: 'nowrap' },
  option: { flexGrow: 1, flexBasis: 100 },
  helpers: { flexDirection: 'row', gap: 6 },
  helper: { flexGrow: 1, paddingHorizontal: 6 },
  sayRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: 14, borderWidth: 2, borderColor: color.mute, borderRadius: 14, backgroundColor: color.bg, color: color.ink, fontFamily: font.bold, fontSize: 17 },
});
