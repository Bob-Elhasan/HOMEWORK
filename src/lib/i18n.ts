import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

// English-first. Arabic resources are added when the full Arabic UI ships.
export const SUPPORTED_LANGUAGES = ['en', 'ar'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const resources = {
  en: {
    translation: {
      app: {
        name: 'HomeWork',
        tagline: 'You do the thinking. Eko helps you get there.',
        testBuild: 'Test version for grown-ups. Not ready for children yet.',
      },
      home: {
        title: 'Today',
        grade: 'Grade {{grade}} {{subject}}',
        math: 'math',
        science: 'science',
        startLesson: 'Start',
      },
      lesson: {
        back: 'Leave lesson',
        soundOn: 'Sound on',
        soundOff: 'Sound off',
        progress: 'Step {{step}} of {{total}}',
        barLabel: '{{label}}: {{filled}} of {{parts}} pieces coloured',
        hint: 'Hint',
        tellMe: 'Just tell me',
        repeat: 'Say again',
        type: 'Type',
        typeHere: 'Type to Eko',
        send: 'Send',
        check: 'Check',
        top: 'Top number',
        bottom: 'Bottom number',
        continue: 'Continue',
        finish: 'See how it went',
        backToLesson: 'Back to the lesson',
        stopToday: 'Stop for today',
        helplines: 'People who can help right now',
        notFound: "That lesson isn't here.",
      },
      recap: {
        title: 'You worked it out',
        figuredOut: 'Things you figured out',
        withHelp: 'Figured out with a hint',
        parentTitle: 'What a parent sees',
        parentSolved: 'Finished the homework question and reached the answer without being told it.',
        parentAlone: '{{count}} of {{total}} steps done alone.',
        parentHints: 'Hints used: {{count}}.',
        parentAsked: 'Asked for the answer: {{count}} (not given).',
        parentPractise: 'Worth practising: {{list}}.',
        again: 'Do it again',
        home: 'Back to Today',
      },
    },
  },
} as const;

let initialized = false;

export function initI18n(language: AppLanguage = 'en') {
  if (initialized) return i18next;
  i18next.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  initialized = true;
  return i18next;
}

export default i18next;
