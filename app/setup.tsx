import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GRADES, MAX_NAME, setUp, type Grade } from '../src/child/child';
import { saveChild, useChild } from '../src/child/child-store';
import { Button } from '../src/ui/Button';
import { color, font, MAX_WIDTH } from '../src/ui/theme';

const STEPS = ['name', 'grade', 'voice', 'who', 'hand'] as const;

/** A parent's two minutes before the child takes the phone. One question a screen. */
export default function SetupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const child = useChild();
  const [at, setAt] = useState(0);
  const [name, setName] = useState(child?.name ?? '');
  const [grade, setGrade] = useState<Grade | undefined>(child?.grade);
  const [voice, setVoice] = useState(child?.voice);
  const step = STEPS[at];
  const next = () => setAt((n) => n + 1);

  const finish = () => {
    if (!grade) return;
    // Nothing is saved until the last screen, so backing out changes nothing.
    const ready = setUp(child, { name, grade, voice: voice === true });
    saveChild(ready);
    router.replace(ready.met ? '/' : '/meet');
  };
  const chooseVoice = (yes: boolean) => {
    setVoice(yes);
    next();
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.note}>{t('setup.step', { step: at + 1, total: STEPS.length })}</Text>
        <Text style={styles.title} accessibilityRole="header">{t(`setup.${step}.title`, { name: name.trim() })}</Text>
        <Text style={styles.line}>{t(`setup.${step}.body`, { name: name.trim() })}</Text>

        {step === 'name' && (
          <>
            <TextInput
              accessibilityLabel={t('setup.name.label')}
              placeholder={t('setup.name.label')}
              placeholderTextColor={color.mute}
              value={name}
              onChangeText={setName}
              onSubmitEditing={() => name.trim() && next()}
              maxLength={MAX_NAME}
              autoComplete="off"
              autoCorrect={false}
              style={styles.input}
            />
            <Button kind="primary" label={t('setup.next')} disabled={!name.trim()} onPress={next} />
          </>
        )}
        {step === 'grade' && (
          <>
            <View accessibilityRole="radiogroup" style={styles.row}>
              {GRADES.map((g) => (
                <Button key={g} label={t('setup.grade.option', { grade: g })} selected={grade === g} style={styles.half} onPress={() => setGrade(g)} />
              ))}
            </View>
            <Button kind="primary" label={t('setup.next')} disabled={!grade} onPress={next} />
          </>
        )}
        {step === 'voice' && (
          // The same size and weight on purpose: neither answer is pushed.
          <>
            <View style={styles.box}>
              <Text style={styles.line}>{t('setup.voice.soon')}</Text>
            </View>
            <Button label={t('setup.voice.yes')} selected={voice === true} onPress={() => chooseVoice(true)} />
            <Button label={t('setup.voice.no')} selected={voice === false} onPress={() => chooseVoice(false)} />
          </>
        )}
        {step === 'who' && (
          <>
            <View style={styles.box}>
              <Text style={styles.line}>{t('setup.who.testBuild', { name: name.trim() })}</Text>
            </View>
            <Button kind="primary" label={t('setup.who.done')} onPress={next} />
          </>
        )}
        {step === 'hand' && <Button kind="primary" label={t('setup.hand.done', { name: name.trim() })} onPress={finish} />}

        {(at > 0 || child) && (
          <Button kind="quiet" label={t(at > 0 ? 'setup.back' : 'setup.cancel')} onPress={() => (at > 0 ? setAt(at - 1) : (router.canGoBack() ? router.back() : router.replace('/parents')))} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20, gap: 16 },
  title: { fontFamily: font.title, fontSize: 32, lineHeight: 39, color: color.ink },
  line: { fontFamily: font.body, fontSize: 17, lineHeight: 25, color: color.ink },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  row: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  box: { backgroundColor: color.sand, borderRadius: 20, padding: 16 },
  input: { minHeight: 56, paddingHorizontal: 16, borderWidth: 2, borderColor: color.mute, borderRadius: 14, color: color.ink, fontFamily: font.bold, fontSize: 20 },
});
