import { useEffect, useRef, type RefObject } from 'react';
import { StyleSheet, View, type ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { isReligion, RELIGIONS, subjectsFor, type Subject } from '../catalog/catalog';
import { GRADES, moveTo, type Child } from '../child/child';
import { updateChild } from '../child/child-store';
import { skipDays } from '../lesson/progress-store';
import { SYSTEMS } from '../lesson/types';
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES } from '../lib/i18n';
import { Button } from './Button';
import { Chips } from './Chips';
import { Text } from './Text';
import { color, font } from './theme';
import { useNames } from './words';

const RELIGION_CHIPS = [
  { value: 'religion-islamic', label: 'setup.subjects.islamic' },
  { value: 'religion-christian', label: 'setup.subjects.christian' },
  { value: 'neither', label: 'setup.subjects.neither' },
] as const;

/**
 * For grown-ups trying the test build: any class in any school system, without
 * a new setup. Shown only while TEST_BUILD is true (src/lib/build.ts).
 */
export function TestBench({ child, scroll }: { child: Child; scroll: RefObject<React.ComponentRef<typeof ScrollView> | null> }) {
  const { t } = useTranslation();
  const { gradeChip } = useNames();
  const { system, grade, lang, subjects } = child;

  // Another class has a longer or shorter list above. Keep these buttons under the thumb.
  const used = useRef(false);
  useEffect(() => {
    if (!used.current) return;
    const timer = setTimeout(() => scroll.current?.scrollToEnd({ animated: false }), 60);
    return () => clearTimeout(timer);
  }, [system, grade, lang, scroll]);
  const change = (to: (c: Child) => Child) => {
    used.current = true;
    updateChild(to);
  };
  const setReligion = (picked: string) =>
    change((c) => ({ ...c, subjects: subjectsFor(c.system, c.grade).filter((s) => (isReligion(s) ? s === picked : c.subjects.includes(s))) }));
  const hasReligion = subjectsFor(system, grade).some((s: Subject) => RELIGIONS.includes(s));

  return (
    <View style={styles.bench}>
      <Text style={styles.note}>{t('app.testBuild')}</Text>
      <Button kind="quiet" label={t('home.skipDays')} onPress={() => skipDays(2)} />
      <Text style={styles.title} accessibilityRole="header">{t('home.bench')}</Text>
      <Text style={styles.note}>{t('home.benchSystem')}</Text>
      <Chips label={t('home.benchSystem')} chips={SYSTEMS.map((value) => ({ value, label: t(`system.${value}`) }))} chosen={system} onPress={(to) => change((c) => moveTo(c, to, c.grade))} />
      <Text style={styles.note}>{t('home.benchGrade')}</Text>
      <Chips label={t('home.benchGrade')} chips={GRADES.map((value) => ({ value, label: gradeChip(system, value) }))} chosen={grade} onPress={(to) => change((c) => moveTo(c, c.system, to))} />
      {hasReligion && (
        <>
          <Text style={styles.note}>{t('home.benchReligion')}</Text>
          <Chips label={t('home.benchReligion')} chips={RELIGION_CHIPS.map(({ value, label }) => ({ value, label: t(label) }))} chosen={RELIGION_CHIPS.find(({ value }) => subjects.some((s) => s === value))?.value ?? 'neither'} onPress={setReligion} />
        </>
      )}
      <Text style={styles.note}>{t('home.benchLang')}</Text>
      <Chips label={t('home.benchLang')} chips={SUPPORTED_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))} chosen={lang} onPress={(to) => change((c) => ({ ...c, lang: to }))} />
      <Button kind="primary" style={styles.show} label={t('home.benchShow')} onPress={() => scroll.current?.scrollTo({ y: 0, animated: true })} />
    </View>
  );
}

const styles = StyleSheet.create({
  show: { marginTop: 8 },
  bench: { gap: 8, marginTop: 12, paddingTop: 16, borderTopWidth: 2, borderTopColor: color.line },
  title: { fontFamily: font.bold, fontSize: 17, lineHeight: 23, color: color.ink, marginTop: 8 },
  note: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
});
