import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BoardView } from '../src/board/BoardView';
import { NO_BOARD, type Board } from '../src/board/types';
import { sampleChild } from '../src/child/child';
import { saveChild, useChild } from '../src/child/child-store';
import { afterWelcome, WELCOME_MOOD, welcomeLine, type WelcomeStep } from '../src/child/welcome';
import { setWelcomed } from '../src/child/welcome-store';
import { TEST_BUILD } from '../src/lib/build';
import { LANGUAGE_NAMES, setAppLanguage, SUPPORTED_LANGUAGES, useAppLanguage } from '../src/lib/i18n';
import { Chips } from '../src/ui/Chips';
import { TestNotice } from '../src/ui/Drafts';
import { TalkScreen, type Option } from '../src/ui/TalkScreen';
import { Text } from '../src/ui/Text';
import { color, font } from '../src/ui/theme';

/** Drawn while Eko says that it draws. Numbers only, so it reads the same in every language. */
const PICTURE: Board = { kind: 'numberline', from: 0, to: 10, step: 1, marks: [{ at: 4 }], jumps: [{ from: 4, to: 7, label: '+3' }] };
/** A breath between two lines. */
const PAUSE_MS = 450;
/** Longer after the drawing, so that it can be seen whole even with a quick voice. */
const LOOK_MS = 1600;
/** Nobody's grade is known yet, so Eko looks and sounds as it does for the middle one. */
const GRADE = 5;

/**
 * Eko's introduction: who it is, what it does and how, before anything is set
 * up. Eko talks and the lines follow one another. Nothing listens here, because
 * no parent has been asked about the microphone yet.
 */
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const lang = useAppLanguage();
  const child = useChild();
  const [{ step, turn }, setAt] = useState<{ step: WelcomeStep; turn: number }>({ step: 'ready', turn: 0 });
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);

  const go = (to: WelcomeStep) => {
    clearTimeout(wait.current);
    setAt((at) => ({ step: to, turn: at.turn + 1 }));
  };
  /** Eko got to the end of a line, so the next one follows. Not if someone tapped on in the meantime. */
  const carryOn = () => {
    clearTimeout(wait.current);
    wait.current = setTimeout(() => setAt((at) => (at.step === step ? { step: afterWelcome(step), turn: at.turn + 1 } : at)), step === 'draw' ? LOOK_MS : PAUSE_MS);
  };
  /** Heard or skipped, it does not come back by itself. */
  const done = () => {
    setWelcomed();
    if (!child) router.replace('/setup');
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  /** Test build only: straight in, with a made-up child. */
  const lookAround = () => {
    setWelcomed();
    saveChild(sampleChild(t('setup.sampleName'), lang));
    router.replace('/');
  };

  const options: Option[] =
    step === 'ready'
      ? [
          { label: t('welcome.meet'), kind: 'primary', onPress: () => go('hello') },
          { label: t('welcome.skip'), kind: 'quiet', onPress: done },
        ]
      : step !== 'last'
        ? [{ label: t('welcome.next'), onPress: () => go(afterWelcome(step)) }]
        : child
          ? [{ label: t('welcome.done'), kind: 'primary', onPress: done }]
          : [
              { label: t('welcome.setUp'), kind: 'primary', onPress: done },
              ...(TEST_BUILD ? [{ label: t('setup.lookAround'), kind: 'quiet' as const, onPress: lookAround }] : []),
            ];

  const line = welcomeLine(step, { test: TEST_BUILD, child: !!child });
  return (
    <TalkScreen
      grade={GRADE}
      turn={turn}
      say={t(line, { app: t('app.name') })}
      // Nothing is said out loud before the first tap.
      aloud={step === 'ready' ? '' : t(line, { app: t('app.nameAloud') })}
      mood={WELCOME_MOOD[step]}
      options={options}
      onSpoken={step === 'ready' || step === 'last' ? undefined : carryOn}
      onLeave={done}
      board={
        <>
          {step !== 'draw' && (
            <View style={styles.brand}>
              <Text style={styles.name} accessibilityRole="header">{t('app.name')}</Text>
              <Text style={styles.tagline}>{t('app.tagline')}</Text>
            </View>
          )}
          {step === 'ready' && !child && (
            <View style={styles.languages}>
              <Chips label={t('setup.language')} chips={SUPPORTED_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))} chosen={lang} onPress={setAppLanguage} />
            </View>
          )}
          {step === 'ready' && <TestNotice short />}
          {/* There from the start, so that the drawing can arrive the way it does in a lesson. */}
          <View style={step === 'draw' && styles.picture}>
            <BoardView board={step === 'draw' ? PICTURE : NO_BOARD} lang={lang} />
          </View>
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center' },
  name: { fontFamily: font.title, fontSize: 36, lineHeight: 44, color: color.ink, textAlign: 'center' },
  tagline: { fontFamily: font.body, fontSize: 16, lineHeight: 22, color: color.ink, textAlign: 'center' },
  languages: { alignItems: 'center' },
  picture: { borderWidth: 2, borderColor: color.line, borderRadius: 18, padding: 12 },
});
