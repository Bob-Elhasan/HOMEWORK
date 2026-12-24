// Eko's stock lines inside a lesson, in each lesson language.
//
// Arabic is plain Modern Standard Arabic and never addresses the child as a
// boy or a girl, because the app does not know and does not ask. French uses
// "tu" and avoids words that change with the child's gender.
// Eko says only what it can know is true: never "you're close" or "you can do
// it", because it cannot tell. Praise names the work, and is no louder in Arabic
// than in English.
// Status: drafts. Arabic wording belongs to the Arabic language specialist.

import type { Lang } from './types.ts';

export interface Lines {
  /** Said instead of the answer, one per hint level. */
  refusals: [string, string, string];
  outOfHints: string;
  notUnderstood: string;
  notUnderstoodTyped: { fraction: string; number: string; text: string };
  misheard: { choice: string; number: string; fraction: string; text: string };
  misheardAgain: string;
  checkDraft: string;
  noReply: string;
  myMistake: string;
  /** Stands in for a line that would have given an answer away. */
  safeLine: string;
  /** The child said how the work feels: "I'm stupid", "I'm tired". Never counted as a try. */
  feeling: string;
  notQuite: string;
  notThat: string;
  welcomeBack: string;
  carryOn: string;
}

export const LINES: Record<Lang, Lines> = {
  en: {
    refusals: ["I won't give you the answer, but here's a clue.", "Here's a bigger clue.", "Let's look at a different one together."],
    outOfHints: "This one is tricky, and that's okay. Ask a grown-up to look at it with you, then have another go.",
    notUnderstood: "I didn't get that. Try different words, or tap an answer.",
    notUnderstoodTyped: {
      fraction: "I didn't get that. Put your answer in the two boxes.",
      number: "I didn't get that. Put a number in the box.",
      text: "I didn't get that. Type your answer in the box.",
    },
    misheard: {
      choice: "I'm not sure I got that. Which one is closest?",
      number: "I didn't catch that. Say just the number.",
      fraction: 'I didn\'t catch that. Say it like this: "four ninths".',
      text: "I didn't catch that. Say just the answer.",
    },
    misheardAgain: 'My ears missed it again. Put it in here instead.',
    checkDraft: 'Is this what you said? Fix it if I got it wrong.',
    noReply: 'Take your time. Talk to me when you are ready, or tap an answer.',
    myMistake: "My mistake. That one doesn't count. Say it again, or tap it.",
    safeLine: "Let's slow down. What is one small first step you could try?",
    feeling: "Learning feels like that sometimes, and that's okay. We can take a hint, or stop for today.",
    notQuite: 'Not quite.',
    notThat: 'Not that one.',
    welcomeBack: 'Welcome back.',
    carryOn: "Okay. Let's carry on.",
  },
  ar: {
    refusals: ['لن أقول الإجابة، لكن هذا تلميح يساعد.', 'هذا تلميح أكبر.', 'لننظر معًا إلى مثال آخر.'],
    outOfHints: 'هذا السؤال صعب، ولا بأس في ذلك. من الأفضل طلب المساعدة من شخص كبير، ثم نحاول مرة أخرى.',
    notUnderstood: 'لم أفهم ذلك. يمكن استخدام كلمات أخرى، أو الضغط على إجابة.',
    notUnderstoodTyped: {
      fraction: 'لم أفهم ذلك. تُكتب الإجابة في الخانتين.',
      number: 'لم أفهم ذلك. يُكتب العدد في الخانة.',
      text: 'لم أفهم ذلك. تُكتب الإجابة في الخانة.',
    },
    misheard: {
      choice: 'لم أسمع جيدًا. أي إجابة هي الأقرب؟',
      number: 'لم أسمع جيدًا. يكفي قول العدد فقط.',
      fraction: 'لم أسمع جيدًا. يُقال الكسر هكذا: «ثلاثة أسباع».',
      text: 'لم أسمع جيدًا. يكفي قول الإجابة فقط.',
    },
    misheardAgain: 'لم أسمع جيدًا مرة أخرى. الأفضل كتابتها هنا.',
    checkDraft: 'هل هذا ما قيل؟ يمكن تصحيحه إن أخطأتُ السمع.',
    noReply: 'لا داعي للعجلة. أنا هنا، ويمكن الكلام في أي وقت، أو الضغط على إجابة.',
    myMistake: 'هذا خطئي أنا. لن تُحسب تلك المحاولة. يمكن قول الإجابة مرة أخرى، أو الضغط عليها.',
    safeLine: 'لنتمهّل قليلًا. ما أول خطوة صغيرة يمكن تجربتها؟',
    feeling: 'التعلّم يبدو هكذا أحيانًا، ولا بأس في ذلك. يمكن أن نأخذ تلميحًا، أو نتوقف هنا اليوم.',
    notQuite: 'لم نصل بعد.',
    notThat: 'ليست هذه.',
    welcomeBack: 'أهلًا بالعودة.',
    carryOn: 'حسنًا. لنكمل.',
  },
  fr: {
    refusals: ['Je ne te donne pas la réponse, mais voici un indice.', 'Voici un plus gros indice.', 'Regardons un autre exemple ensemble.'],
    outOfHints: "Celle-ci est difficile, et ce n'est pas grave. Demande à un adulte de la regarder avec toi, puis réessaie.",
    notUnderstood: "Je n'ai pas compris. Essaie avec d'autres mots, ou touche une réponse.",
    notUnderstoodTyped: {
      fraction: "Je n'ai pas compris. Écris ta réponse dans les deux cases.",
      number: "Je n'ai pas compris. Écris un nombre dans la case.",
      text: "Je n'ai pas compris. Écris ta réponse dans la case.",
    },
    misheard: {
      choice: "Je n'ai pas bien entendu. Laquelle est la plus proche ?",
      number: "Je n'ai pas bien entendu. Dis seulement le nombre.",
      fraction: "Je n'ai pas bien entendu. Dis-le comme ceci : « quatre neuvièmes ».",
      text: "Je n'ai pas bien entendu. Dis seulement la réponse.",
    },
    misheardAgain: "Mes oreilles l'ont encore manqué. Écris-le plutôt ici.",
    checkDraft: "C'est bien ce que tu as dit ? Corrige si j'ai mal entendu.",
    noReply: 'Prends ton temps. Parle-moi quand tu veux, ou touche une réponse.',
    myMistake: "C'est ma faute. Cet essai ne compte pas. Redis-le, ou touche la réponse.",
    safeLine: 'Ralentissons. Quel petit premier pas pourrais-tu essayer ?',
    feeling: "Apprendre, c'est parfois comme ça, et ce n'est pas grave. On peut prendre un indice, ou s'arrêter pour aujourd'hui.",
    notQuite: 'Pas tout à fait.',
    notThat: 'Pas celle-là.',
    welcomeBack: 'Te revoilà.',
    carryOn: "D'accord. Continuons.",
  },
};
