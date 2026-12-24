import { Platform, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { OWN_ADDRESS, TEST_BUILD } from '../lib/build';
import { isSigned, needsReligionTeacher } from '../lesson/tracks';
import { languageOf, type GuidedLesson, type System } from '../lesson/types';
import { useAppLanguage } from '../lib/i18n';
import { startAlign } from '../lib/rtl';
import { Reading, Text } from './Text';
import { color, font } from './theme';

/** The web version is only ever for grown-ups. What it says about privacy differs from the phone app. */
export const ON_WEB = Platform.OS === 'web';

/**
 * The words that are true here, for a line about where things are kept or
 * where a voice goes. `key` is the phone app's line. The preview page inside
 * Claude has its own (`...Preview`), and so does the app's own web address
 * (`...Page`), where nothing leaves the device.
 */
export const said = (key: string) => (!ON_WEB ? key : `${key}${OWN_ADDRESS ? 'Page' : 'Preview'}`);

/**
 * What this build is, before anything else. Gone from a build for children.
 * `short` is one line, for a screen where Eko says the rest out loud.
 */
export function TestNotice({ short }: { short?: boolean }) {
  const { t } = useTranslation();
  if (!TEST_BUILD) return null;
  return (
    <View style={styles.box}>
      <Text style={short ? styles.line : styles.strong}>{short ? t('app.testBuild') : ON_WEB ? `${t('app.testNotice')} ${t('voice.noChild')}` : t('app.testNotice')}</Text>
    </View>
  );
}

/** Above every list of lessons. A children's build lists only signed lessons, so there it has nothing to say. */
export function DraftsNote() {
  const { t } = useTranslation();
  if (!TEST_BUILD) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.line}>{t('app.drafts')}</Text>
    </View>
  );
}

/** On a religion lesson, wherever it shows. */
export function DraftTag({ lesson }: { lesson: Pick<GuidedLesson, 'review_needed'> }) {
  const { t } = useTranslation();
  if (!needsReligionTeacher(lesson)) return null;
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{t('app.religionDraft')}</Text>
    </View>
  );
}

/**
 * "Draft lesson" on a lesson no teacher has signed, and under it what the
 * lesson leaves out, if it covers only a part of its topic.
 */
export function DraftLabel({ lesson }: { lesson: GuidedLesson }) {
  const { t } = useTranslation();
  const side = startAlign(useAppLanguage());
  if (isSigned(lesson)) return null;
  return (
    <>
      {needsReligionTeacher(lesson) ? (
        <DraftTag lesson={lesson} />
      ) : (
        <View style={styles.tag}>
          <Text style={styles.tagText}>{t('topics.draft')}</Text>
        </View>
      )}
      {lesson.scope_note && (
        <Reading lang={languageOf(lesson)} fill={false}>
          <Text style={[styles.small, { textAlign: side }]}>{lesson.scope_note}</Text>
        </Reading>
      )}
    </>
  );
}

/** National math and science are written in Arabic only. A language school family must not find out inside a lesson. */
export function ArabicOnly({ system, subject }: { system: System; subject: string }) {
  const { t } = useTranslation();
  if (system !== 'national' || (subject !== 'math' && subject !== 'science')) return null;
  return <Text style={styles.small}>{t('app.inArabic')}</Text>;
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, backgroundColor: color.sand, paddingHorizontal: 14, paddingVertical: 12 },
  strong: { fontFamily: font.bold, fontSize: 17, lineHeight: 24, color: color.ink },
  line: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, color: color.ink },
  small: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.mute },
  tag: { alignSelf: 'flex-start', borderRadius: 8, backgroundColor: color.sand, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { fontFamily: font.bold, fontSize: 13, lineHeight: 18, color: color.ink },
});
