import { useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MAX_NAME, planFor, takesCheck } from '../src/child/child';
import { updateChild, useChild } from '../src/child/child-store';
import { whichTopic, yesOrNo } from '../src/child/hear';
import { LESSONS } from '../src/lesson/lessons';
import { setClassLesson } from '../src/lesson/progress';
import { updateProgress } from '../src/lesson/progress-store';
import { classTopics } from '../src/lesson/tracks';
import { QUICK_CHECK } from '../src/lib/build';
import { DraftsNote } from '../src/ui/Drafts';
import { TalkScreen, type Option } from '../src/ui/TalkScreen';
import { useNames } from '../src/ui/words';

type Step = 'ready' | 'hello' | 'name' | 'fixName' | 'grade' | 'privacy' | 'topic';
const TOPICS_SHOWN = 5;

/** The child's first minutes: who Eko is, who sees what, and what class is on. */
export default function MeetScreen() {
  const { t } = useTranslation();
  const { gradeName, lowerGrade } = useNames();
  const router = useRouter();
  const child = useChild();
  const [{ step, unclear, turn }, setAt] = useState<{ step: Step; unclear: boolean; turn: number }>({ step: 'ready', unclear: false, turn: 0 });
  if (!child) return <Redirect href="/welcome" />;

  const { name, sayAs = name, system, grade } = child;
  const older = grade >= 6;
  const go = (next: Step) => setAt({ step: next, unclear: false, turn: turn + 1 });
  const toParent = () => router.replace('/setup');

  // Topics from the child's own subjects, shown without grades.
  const topics = classTopics(LESSONS, planFor(child), TOPICS_SHOWN).map((lesson) => ({ id: lesson.id, topic: lesson.guided.topic, from: lowerGrade(child, lesson) }));
  const start = (lessonId?: string) => {
    updateChild((c) => ({ ...c, met: true }));
    updateProgress((p) => setClassLesson(p, lessonId));
    router.replace(lessonId ? `/lesson/${lessonId}` : QUICK_CHECK && takesCheck(child) ? '/check' : '/');
  };
  /** With no lesson to offer yet, there is nothing to ask about. */
  const askTopic = () => (topics.length > 0 ? go('topic') : start());

  const steps: Record<Step, { options: Option[]; heard?: (text: string) => void }> = {
    ready: { options: [{ label: t('meet.start'), kind: 'primary', onPress: () => go('hello') }] },
    hello: ask(() => go('name'), toParent, 'meet.thatsMe', 'meet.notMe'),
    name: ask(() => go('grade'), () => go('fixName'), 'meet.nameRight', 'meet.nameFix'),
    fixName: { options: [] },
    grade: ask(() => go('privacy'), toParent, 'meet.gradeRight', 'meet.gradeWrong'),
    privacy: { options: [{ label: t('meet.gotIt'), kind: 'primary', onPress: askTopic }], heard: (text) => (yesOrNo(text) ? askTopic() : unsure()) },
    topic: {
      options: [
        ...topics.map(({ id, topic, from }) => ({ label: from ? `${topic}. ${from}` : topic, onPress: () => start(id) })),
        { label: t('meet.notSure'), kind: 'quiet' as const, onPress: () => start() },
      ],
      heard: (text) => {
        const said = whichTopic(text, topics);
        if (said) start(said === 'unsure' ? undefined : said.id);
        else unsure();
      },
    },
  };

  function unsure() {
    setAt({ step, unclear: true, turn: turn + 1 });
  }
  function ask(yes: () => void, no: () => void, yesLabel: 'meet.thatsMe' | 'meet.nameRight' | 'meet.gradeRight', noLabel: 'meet.notMe' | 'meet.nameFix' | 'meet.gradeWrong') {
    return {
      options: [{ label: t(yesLabel), onPress: yes }, { label: t(noLabel), onPress: no }],
      heard: (text: string) => {
        const said = yesOrNo(text);
        if (said === null) unsure();
        else (said ? yes : no)();
      },
    };
  }

  const words = (as: string) => (unclear ? t('meet.tapIt') : t(`meet.say.${step}${older && (step === 'hello' || step === 'privacy') ? 'Older' : ''}`, { name: as, grade: gradeName(system, grade) }));
  const { options, heard } = steps[step];
  return (
    <TalkScreen
      grade={grade}
      turn={turn}
      say={words(name)}
      // Nothing is said out loud until the child taps Start.
      aloud={step === 'ready' ? '' : words(sayAs)}
      mood={step === 'ready' || step === 'hello' ? 'hello' : 'talk'}
      options={options}
      onSaid={heard}
      unclear={unclear}
      onLeave={toParent}
      board={step === 'topic' && <DraftsNote />}
      box={
        step === 'fixName'
          ? {
              label: t('meet.soundsLike'),
              send: t('meet.tryIt'),
              start: sayAs,
              onSend: (text) => {
                updateChild((c) => ({ ...c, sayAs: text.trim().slice(0, MAX_NAME) }));
                go('name');
              },
            }
          : undefined
      }
    />
  );
}
