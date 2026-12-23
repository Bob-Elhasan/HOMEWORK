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
        next: 'Next up',
        partWay: 'Where you stopped',
        classTopic: 'What your class is on',
        after: 'After that',
        helpsWith: 'A good first step before "{{topic}}"',
        doneToday: "That's today's lesson done. Stop here, or keep going if you like.",
        allDone: "That's every lesson for now. You worked them all out.",
        reviewTitle: 'Quick warm-up',
        reviewCount_one: 'One question to get you going.',
        reviewCount_other: '{{count}} questions to get you going.',
        reviewStart: 'Warm up',
        all: 'All lessons',
        rowDone: 'Worked out',
        rowOpen: 'Part way',
        skipDays: 'Testing only: jump 2 days ahead',
        startLesson: 'Start',
        carryOn: 'Carry on',
        startOver: 'Start over',
        parents: 'For parents',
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
        showMe: 'Show me',
        tap: 'Tap instead',
        type: 'Type',
        example: 'An example with different numbers',
        skipExample: 'Back to mine',
        nextBeat: 'Next',
        half: 'half',
        heard: 'I heard: {{answer}}',
        notSaid: "That's not what I said",
        typeHere: 'Type to Eko',
        send: 'Send',
        check: 'Check',
        answer: 'Your answer',
        answerIn: 'Your answer in {{unit}}',
        top: 'Top number',
        bottom: 'Bottom number',
        continue: 'Continue',
        finish: 'See how it went',
        backToLesson: 'Back to the lesson',
        stopToday: 'Stop for today',
        helplines: 'People who can help right now',
        notFound: "That lesson isn't here.",
      },
      talk: {
        ready: 'Tap and talk',
        interrupt: 'Tap to talk now',
        opening: 'One second...',
        listening: "I'm listening. Tap when you're done.",
      },
      voice: {
        title: 'Can your child talk to Eko?',
        phone: "Eko works best out loud. Your child's voice is turned into words on this phone. It is not sent anywhere and no recording is kept. You can change this any time.",
        preview: "Eko works best out loud. In this preview, Claude's dictation turns the voice into words, and Eko keeps no recording. In the phone app it happens on the phone itself.",
        allow: 'Allow voice',
        tapOnly: 'Tap and type only',
        cannotPhone: "This phone can't turn speech into words by itself, so your child taps and types instead. Nothing else changes.",
        cannotPreview: 'Talking needs Chrome on a computer or the Claude desktop app. Here, tap and type instead.',
        needsDownload: 'This phone needs its free English speech pack first. Wi-Fi is best.',
        download: 'Get the speech pack',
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
        reviewTitle: 'All warmed up',
        reviewNote: 'That was the whole warm-up. Nicely done.',
      },
      parents: {
        title: 'How it is going',
        grade: 'Grade {{grade}} {{subject}}',
        math: 'math',
        science: 'science',
        empty: 'Nothing here yet. It fills in once a lesson is under way.',
        practise: 'Worth practising',
        noLesson: 'No lesson started yet.',
        warmUps_one: 'Warm-ups on topics not started yet: one question, and {{alone}} done alone.',
        warmUps_other: 'Warm-ups on topics not started yet: {{count}} questions, and {{alone}} done alone.',
        help: 'Could use a grown-up',
        helpWhy: "More of the same isn't helping yet, so Eko is giving this a rest. A few minutes with you or a teacher could help.",
        next: 'What comes next',
        why: {
          carry_on: 'It was left part way, so Eko picks it up from there.',
          class_topic: 'You said the class is on this.',
          next_on_path: "It's the next lesson that builds on what has been done so far.",
          helps_with: '"{{topic}}" relies on it, so it comes first.',
        },
        reviewFirst_one: 'Before that, one question on an earlier skill.',
        reviewFirst_other: 'Before that, {{count}} questions on earlier skills.',
        class: 'What is the class on?',
        classWhy: 'Pick it and Eko puts it first. Anything it relies on gets checked too.',
        classNone: 'Not sure, let Eko choose',
        allAlone: 'Nothing stands out. Every step so far was done alone.',
        finished: 'Lessons finished: {{count}}.',
        alone: 'Steps done alone: {{count}} of {{total}}.',
        lessonFinished: 'Finished on {{date}}, and reached the answer without being told it.',
        lessonOpen: 'Part way through: {{count}} of {{total}} steps done.',
        lessonAgain: 'Now having another go.',
        review_one: 'Asked again on a later day: once, and {{alone}} done alone.',
        review_other: 'Asked again on later days: {{count}} times, and {{alone}} done alone.',
        firstTime: 'The first time, {{count}} of {{total}} were done alone.',
        privacy: 'You see how the learning went, not the conversation. This is kept on this phone only, and nothing your child says or types is saved.',
        erase: 'Erase all progress',
        eraseSure: "Yes, erase it. This can't be undone.",
        keep: 'Keep it',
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
