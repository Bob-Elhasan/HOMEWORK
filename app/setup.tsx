import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { defaultSubjects, isReligion, RELIGIONS, subjectsFor, type Subject } from '../src/catalog/catalog';
import { carrySubjects, GRADES, MAX_NAME, notInApp, setUp, type Grade } from '../src/child/child';
import { saveChild, useChild } from '../src/child/child-store';
import { LESSONS } from '../src/lesson/lessons';
import { lessonsInGrade } from '../src/lesson/tracks';
import { SYSTEMS, type System } from '../src/lesson/types';
import { LANGUAGE_NAMES, setAppLanguage, SUPPORTED_LANGUAGES, useAppLanguage } from '../src/lib/i18n';
import { religionWaits, TEST_BUILD } from '../src/lib/build';
import { Button } from '../src/ui/Button';
import { Chips } from '../src/ui/Chips';
import { ON_WEB, TestNotice } from '../src/ui/Drafts';
import { Field, Reading, Text } from '../src/ui/Text';
import { VoiceChoice } from '../src/ui/VoiceChoice';
import { color, font, MAX_WIDTH } from '../src/ui/theme';
import { useNames } from '../src/ui/words';

const ALL_STEPS = ['name', 'system', 'grade', 'subjects', 'voice', 'who', 'hand'] as const;
type Religion = Subject | 'neither';
const RELIGION_LABEL = { 'religion-islamic': 'setup.subjects.islamic', 'religion-christian': 'setup.subjects.christian', neither: 'setup.subjects.neither' } as const;

/** A parent's few minutes before the child takes the phone. One question a screen. */
export default function SetupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { gradeName, subjectName } = useNames();
  const lang = useAppLanguage();
  const child = useChild();
  const [at, setAt] = useState(0);
  const [name, setName] = useState(child?.name ?? '');
  const [system, setSystem] = useState<System | undefined>(child?.system);
  const [grade, setGrade] = useState<Grade | undefined>(child?.grade);
  const [voice, setVoice] = useState(child?.voice);
  // The parent's own changes to the list, for the school and grade it was made for.
  const [picked, setPicked] = useState<{ of: string; subjects: Subject[] }>();
  // Nothing is chosen for them, not even "neither".
  const [religion, setReligion] = useState<Religion | undefined>(child?.subjects.find(isReligion));
  // Later changes need only the first four. The microphone has its own switch on the parent page.
  const [steps] = useState(() => (child?.met ? ALL_STEPS.slice(0, 4) : ALL_STEPS));
  const step = steps[at];

  const offered = system && grade ? subjectsFor(system, grade) : [];
  const of = `${system}/${grade}`;
  const usual = system && grade ? carrySubjects(child, system, grade).filter((s) => !isReligion(s)) : [];
  const subjects = picked?.of === of ? picked.subjects : usual;
  const religions = offered.filter((s) => RELIGIONS.includes(s));
  const chosen = offered.filter((s) => (isReligion(s) ? s === religion : subjects.includes(s)));
  // A religion that waits for its teacher has a line of its own.
  const waits = religionWaits();
  const someEmpty = !!system && !!grade && chosen.some((s) => !(waits && isReligion(s)) && lessonsInGrade(LESSONS, system, s, grade).length === 0);
  const toggle = (s: Subject) => setPicked({ of, subjects: subjects.includes(s) ? subjects.filter((x) => x !== s) : [...subjects, s] });

  const next = () => (at < steps.length - 1 ? setAt(at + 1) : finish());
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/parents'));
  const cancel = () => {
    if (child) setAppLanguage(child.lang);
    leave();
  };

  const finish = () => {
    if (!system || !grade || chosen.length === 0) return;
    // Nothing is saved until the last screen, so backing out changes nothing.
    const ready = setUp(child, { name, system, grade, subjects: chosen, lang, voice: voice === true });
    saveChild(ready);
    if (ready.met) leave();
    else router.replace('/meet');
  };
  /** Test build only: a made-up child, so a grown-up can browse without setting anything up. */
  const lookAround = () => {
    saveChild({ name: t('setup.sampleName'), system: 'american', grade: 5, subjects: defaultSubjects('american', 5), lang, voice: false, met: true });
    router.replace('/');
  };

  // Nobody should hand a test build to a child.
  const words = step === 'hand' && TEST_BUILD ? 'handTest' : step;
  const missing = system && grade ? notInApp(system, grade).map((s) => (s === 'religion' ? t('setup.subjects.religion') : subjectName(s))) : [];
  const blanks = { name: name.trim(), ...(system && grade && { grade: gradeName(system, grade) }) };
  return (
    <Reading>
      <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <StatusBar style="dark" />
        <ScrollView
          // Each question starts at the top.
          key={step}
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }]}
          keyboardShouldPersistTaps="handled"
        >
          {step === 'name' && (
            <Chips
              label={t('setup.language')}
              chips={SUPPORTED_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
              chosen={lang}
              onPress={setAppLanguage}
            />
          )}
          {(step === 'name' || step === 'hand') && <TestNotice />}
          <Text style={styles.note}>{t('setup.step', { step: at + 1, total: steps.length })}</Text>
          <Text style={styles.title} accessibilityRole="header">{t(step === 'voice' && ON_WEB ? 'voice.titlePreview' : `setup.${words}.title`, blanks)}</Text>
          {step !== 'voice' && <Text style={styles.line}>{t(step === 'subjects' && religions.length > 0 ? 'setup.subjects.bodyReligion' : step === 'name' && ON_WEB ? 'setup.name.bodyPreview' : `setup.${words}.body`, blanks)}</Text>}

          {step === 'name' && (
            <>
              <Field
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
          {step === 'system' && (
            <>
              <View style={styles.list}>
                {SYSTEMS.map((s) => (
                  <Button key={s} long label={t(`system.${s}`)} note={t(`system.hint.${s}`)} selected={system === s} onPress={() => setSystem(s)} />
                ))}
              </View>
              <Button kind="primary" label={t('setup.next')} disabled={!system} onPress={next} />
            </>
          )}
          {step === 'grade' && system && (
            <>
              <View style={styles.grid}>
                {GRADES.map((g) => (
                  <Button key={g} label={gradeName(system, g)} selected={grade === g} style={styles.half} onPress={() => setGrade(g)} />
                ))}
              </View>
              <Button kind="primary" label={t('setup.next')} disabled={!grade} onPress={next} />
            </>
          )}
          {step === 'subjects' && (
            <>
              <Chips
                label={t('setup.subjects.title')}
                chips={offered.filter((s) => !isReligion(s)).map((value) => ({ value, label: subjectName(value) }))}
                chosen={subjects}
                onPress={toggle}
              />
              {system === 'national' && <Text style={styles.note}>{`${t('setup.subjects.mathAndScience')}: ${t('app.inArabic')}`}</Text>}
              {missing.length > 0 && <Text style={styles.line}>{t('setup.subjects.missing', { list: missing.join(lang === 'ar' ? '، ' : ', ') })}</Text>}
              {religions.length > 0 && (
                <View style={styles.list}>
                  <Text style={styles.heading} accessibilityRole="header">{t('setup.subjects.religion')}</Text>
                  <Chips
                    label={t('setup.subjects.religion')}
                    chips={([...religions, 'neither'] as (keyof typeof RELIGION_LABEL)[]).map((value) => ({ value, label: t(RELIGION_LABEL[value]) }))}
                    chosen={religion as keyof typeof RELIGION_LABEL | undefined}
                    onPress={setReligion}
                  />
                  <Text style={styles.note}>{t(ON_WEB ? 'setup.subjects.religionNotePreview' : 'setup.subjects.religionNote')}</Text>
                  {waits && religion && religion !== 'neither' && <Text style={styles.line}>{t('app.religionWaiting')}</Text>}
                </View>
              )}
              {someEmpty && <Text style={styles.note}>{t('setup.subjects.some')}</Text>}
              <Button kind="primary" label={t('setup.next')} disabled={chosen.length === 0} onPress={next} />
            </>
          )}
          {step === 'voice' && (
            <>
              <VoiceChoice allowed={voice} onChoose={setVoice} />
              <Button kind="primary" label={t('setup.next')} disabled={voice === undefined} onPress={next} />
            </>
          )}
          {step === 'who' && (
            <>
              <View style={styles.box}>
                <Text style={styles.line}>{t('setup.who.safety')}</Text>
              </View>
              <Button kind="primary" label={t('setup.who.done')} onPress={next} />
            </>
          )}
          {step === 'hand' && <Button kind="primary" label={t(`setup.${words === 'handTest' ? words : 'hand'}.done`, blanks)} onPress={finish} />}

          {(at > 0 || child) && (
            <Button kind="quiet" label={t(at > 0 ? 'setup.back' : 'setup.cancel')} onPress={() => (at > 0 ? setAt(at - 1) : cancel())} />
          )}
          {TEST_BUILD && step === 'name' && !child && (
            <View style={styles.test}>
              <Button kind="quiet" label={t('setup.lookAround')} onPress={lookAround} />
              <Text style={styles.note}>{t('setup.lookAroundWhy')}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Reading>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  content: { flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 20, gap: 16 },
  title: { fontFamily: font.title, fontSize: 32, lineHeight: 39, color: color.ink },
  heading: { fontFamily: font.title, fontSize: 21, lineHeight: 27, color: color.ink },
  line: { fontFamily: font.body, fontSize: 17, lineHeight: 25, color: color.ink },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  list: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  half: { flexGrow: 1, flexBasis: '45%' },
  box: { backgroundColor: color.sand, borderRadius: 20, padding: 16 },
  test: { marginTop: 'auto', paddingTop: 24, gap: 6 },
  input: { minHeight: 56, paddingHorizontal: 16, borderWidth: 2, borderColor: color.mute, borderRadius: 14, color: color.ink, fontFamily: font.bold, fontSize: 20 },
});
