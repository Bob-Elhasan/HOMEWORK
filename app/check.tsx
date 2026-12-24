import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import i18n from '../src/lib/i18n';
import { QUICK_CHECK } from '../src/lib/build';
import { takesCheck } from '../src/child/child';
import { getChild, updateChild } from '../src/child/child-store';
import { LESSONS } from '../src/lesson/lessons';
import { languageOf } from '../src/lesson/types';
import type { Progress } from '../src/lesson/progress';
import { getProgress, today } from '../src/lesson/progress-store';
import { markAnswer, markSpoken } from '../src/path/answer';
import { CHECK_ITEMS } from '../src/path/bank';
import { addAnswer, checkDue, endSession, lessonSignal, newCheck, nextUp, pickItem, sessionOf, type CheckItem, type CheckLog, type Outcome } from '../src/path/check';
import { Button } from '../src/ui/Button';
import { TalkScreen, type Option } from '../src/ui/TalkScreen';
import { Text } from '../src/ui/Text';
import { color, font } from '../src/ui/theme';

interface State {
  log: CheckLog;
  item?: CheckItem;
  say: string;
  /** Clues given on the easy last question. */
  clues: number;
  turn: number;
  unclear?: boolean;
  /** The last answer was spoken, and can be taken back if Eko misheard. Never saved. */
  undo?: { heard: string; before: State };
}

const MATH = LESSONS.filter((l) => l.subject === 'math' && languageOf(l) === 'en');

/** What the lesson before the check showed, if there was one. */
function lessonBefore(p: Progress): CheckLog['lesson'] {
  const runs = MATH.flatMap((l) => {
    const first = p.lessons[l.id]?.finished[0];
    return first ? [{ grade: l.grade, ...first }] : [];
  });
  const latest = runs.sort((a, b) => b.on.localeCompare(a.on))[0];
  return latest && lessonSignal(latest.grade, latest.log);
}

// The questions are written in English, so Eko speaks English all through the check,
// whatever language the rest of the app is in. One voice can't switch halfway.
const t = (key: string, fill?: Record<string, string>) => i18n.t(key, { ...fill, lng: 'en' });

export default function CheckScreen() {
  const router = useRouter();
  const [child] = useState(getChild);
  const [played] = useState(() =>
    MATH.filter((l) => getProgress().lessons[l.id]?.finished.length).flatMap((l) => l.learning_objectives.flatMap((o) => o.source_outcomes)),
  );

  /** Saves, then finds the next question or finishes. */
  const next = (log: CheckLog, say: string, turn: number): State => {
    const want = nextUp(log);
    const item = want && pickItem(CHECK_ITEMS, log, want, played);
    // With no unseen question left, the check ends early on what it has.
    const saved = item ? log : endSession(log, today());
    updateChild((c) => ({ ...c, check: saved }));
    return { log: saved, item, clues: 0, turn, say: want?.role === 'closing' && item ? t('check.last') : say };
  };

  const [s, setS] = useState<State | null>(() => {
    if (!QUICK_CHECK || !child || !takesCheck(child) || !checkDue(child.check, today())) return null;
    const log = child.check ?? newCheck(child.grade, lessonBefore(getProgress()));
    return next(log, t(sessionOf(log) > 1 ? 'check.again' : child.grade >= 6 ? 'check.introOlder' : 'check.intro'), 1);
  });
  if (!child || !s) return <Redirect href="/" />;
  const { log, item, clues, turn, undo } = s;
  const leave = () => router.replace('/');
  const askAgain = (from: State) => {
    const heard = { ...from.log, misheard: from.log.misheard + 1 };
    updateChild((c) => ({ ...c, check: heard }));
    setS({ ...from, log: heard, say: t('check.unclear'), turn: turn + 1, unclear: true, undo: undefined });
  };
  // Shown after every spoken answer, right or wrong, so it gives nothing away.
  const takeBack = undo && (
    <View style={styles.undo}>
      <Text style={styles.heard}>{t('lesson.heard', { answer: undo.heard })}</Text>
      <Button kind="quiet" label={t('lesson.notSaid')} onPress={() => askAgain(undo.before)} />
    </View>
  );

  if (!item) {
    return (
      <TalkScreen
        lang="en"
        grade={child.grade}
        turn={turn}
        say={t(log.days.length > 1 ? 'check.doneAgain' : 'check.done', { name: child.name })}
        aloud={t(log.days.length > 1 ? 'check.doneAgain' : 'check.done', { name: child.sayAs ?? child.name })}
        mood="cheer"
        options={[{ label: t('recap.home'), kind: 'primary', onPress: leave }]}
        onLeave={leave}
      >
        {takeBack}
      </TalkScreen>
    );
  }

  const answer = (outcome: Outcome | null, spoken?: string) => {
    if (outcome === null) return askAgain(s);
    const back = spoken === undefined ? undefined : { heard: spoken, before: { ...s, undo: undefined } };
    if (item.hints && outcome !== 'correct') {
      const n = Math.min(clues, item.hints.length - 1);
      setS({ ...s, say: item.hints[n], clues: clues + 1, turn: turn + 1, unclear: false, undo: back });
      return;
    }
    // The same kind of thanks whatever the answer was, so it never tells.
    const thanks = (['check.thanks1', 'check.thanks2', 'check.thanks3'] as const)[log.answers.length % 3];
    setS({ ...next(addAnswer(log, item, outcome), t(thanks), turn + 1), undo: back });
  };
  const options: Option[] = [
    ...item.choices.map((c) => ({ label: c, onPress: () => answer(markAnswer(item, c)) })),
    { label: t('check.dontKnow'), kind: 'quiet', onPress: () => answer('dont_know') },
  ];
  return (
    <TalkScreen
      lang="en"
      grade={child.grade}
      turn={turn}
      say={s.say}
      aloud={`${s.say} ${clues > 0 ? '' : item.ask}`}
      mood={clues > 0 ? 'hint' : 'talk'}
      board={
        <View style={styles.board}>
          <Text style={styles.ask}>{item.ask}</Text>
        </View>
      }
      options={options}
      onSaid={(text, spoken) => (spoken ? answer(markSpoken(item, text), text) : answer(markAnswer(item, text)))}
      unclear={s.unclear}
      onLeave={leave}
    >
      {takeBack}
    </TalkScreen>
  );
}

const styles = StyleSheet.create({
  board: { borderWidth: 2, borderColor: color.line, borderRadius: 18, padding: 16 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heard: { flex: 1, fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.mute },
  ask: { fontFamily: font.bold, fontSize: 21, lineHeight: 29, color: color.ink },
});
