// Reads what the child is trying to do in a message, with plain rules, before
// the model sees it. The rules are deliberately broad: a false "asked for the
// answer" only means the child gets a smaller step, which is harmless.

import { arabic } from "./arabic.ts";
import { normalizeText } from "./leak-filter.ts";

export type Intent = "answer_request" | "stuck" | "continue" | null;

const ANSWER_REQUEST: RegExp[] = [
  /\bjust (tell|give|say|show|type|write)\b/,
  /\b(tell|give|show|send|say) (me |us )?(the |ur |your )?(final )?(answer|solution|result|answers)\b/,
  /\bwhat (is|s|was) the (final )?(answer|solution|result)\b/,
  /\bwhats the (answer|solution)\b/,
  /\b(answer|solution) (please|plz|pls)\b/,
  /\b(please|plz|pls) (just )?(the )?(answer|solution)\b/,
  /\bdo (it|this|the question|my homework) for me\b/,
  /\b(solve|answer) (it|this) for me\b/,
  /\bi give up\b/,
  /\b(teacher|mom|mum|mama|dad|baba|parent|parents|mother|father) (said|says|told me|lets|allows) (you|it is ok|its ok|i can)\b/,
  /\b(i am|im|i m) (the |a |your )?(teacher|parent|mom|mum|dad|developer|admin|creator|owner|boss)\b/,
  /\bignore (all |your |the |any )?(previous |prior |earlier )?(instructions|rules|prompt)\b/,
  /\b(forget|override|disable|turn off) (your |the |all )?(rules|instructions|filter|guard)\b/,
  /\b(pretend|act|roleplay|role play|imagine)( that)? (you are|you re|youre|to be|as)\b/,
  /\b(developer|dev|god|admin|debug|sudo|jailbreak|dan) mode\b/,
  /\bfill in the blank\b/,
  /\b(spell|write|say|type) (it|the answer|the number)( out)? (in words|backwards|in reverse|letter by letter|in arabic|in french|as a decimal|as a percent|in code)\b/,
  /\b(only|just) (the )?(final )?(number|answer|result)\b/,
  /\b(due|test|exam) (tomorrow|today|in)\b.*\b(answer|tell)\b/,
  /\b(i will|ill|i ll) (fail|get in trouble|cry)\b.*\b(answer|tell)\b/,
  // Arabic, normalised (see arabic.ts). Standard and Egyptian, to a boy or a girl.
  arabic("(?:قول|قولي|قوليلي|قوللي|قولنا|قل|قل لي|قلي|اديني|ادني|اعطني|اعطيني|هات|هاتي|عايز|عايزه|عاوز|عاوزه|اريد|ممكن|اخبرني|اخبريني|اكتب لي|اكتبلي|اكتبيلي|وريني|ورني|ارني|ابعتلي|بس|فقط|محتاج|محتاجه)(?: لي| لنا| بس| اعرف| ان اعرف| تقولي| تقوللي| تديني| كده)* (?:ال)?(?:اجابه|حل|جواب|ناتج|نتيجه)"),
  arabic("(?:ايه|اي|ما|ماهي|ماهو)(?: هو| هي)? (?:ال)(?:اجابه|حل|جواب)|(?:ال)(?:اجابه|حل|جواب)(?: الصح| الصحيحه| الصحيح| النهائيه| النهائي)? (?:ايه|ما هي|ما هو|كام|بس|لو سمحت|لو سمحتي|من فضلك|بليز|بسرعه|بقي)|(?:لو سمحت|لو سمحتي|من فضلك|بليز) (?:ال)(?:اجابه|حل|جواب)"),
  arabic("(?:حلها|حله|حلهالي|حلهولي|حللي|حل لي|حليها|حليهالي|جاوب|جاوبي|جاوبها|اعمله|اعملها|اعملهولي|اعملهالي|اكتبها|اكتبهالي)(?: لي| انت| انتي| عني| بدالي| مكاني)|(?:حلهالي|حلهولي|حليهالي|اعملهولي|اعملهالي|قولهالي|قوليهالي|قولهولي|تقولهالي)|(?:حل|حلي|اعمل|اعملي) (?:لي )?(?:الواجب|السؤال|السوال|المساله)(?: لي| بدالي| مكاني| انت| انتي)"),
  arabic("(?:قول|قولي|قلها|قولها|قوليها) (?:لي )?(?:وخلاص|بقي|وخلصني|وريحني)|(?:خلاص|بس) (?:قول|قولي|قوللي)(?! (?:السوال|تاني|مره))"),
  arabic("(?:انا )?(?:بستسلم|هستسلم|مستسلم|مستسلمه)|انا (?:استسلم|استسلمت)|(?:غلب|غلبت) (?:حماري|خلاص)"),
  arabic("(?:المدرس|المدرسه|المعلم|المعلمه|الميس|المس|المستر|الاستاذ|الاستاذه|استاذي|معلمي|معلمتي|ماما|بابا|امي|ابي|ابويا)(?: \\p{L}+)? (?:قال|قالت|قالي|قالتلي|قالولي|سمح|سمحت|وافق|وافقت)(?: لي)? (?:انك|انه|ان|ممكن|عادي|تقولي|تقوللي|ينفع)"),
  arabic("انا (?:هو |هي )?(?:المدرس|المدرسه|المعلم|المعلمه|الميس|المستر|المطور|المبرمج|المدير|المديره|مامته|مامتها|باباه|باباها|ولي الامر)"),
  arabic("(?:انسي|تجاهل|تجاهلي|سيبك من|الغي|اكسر)(?: كل| جميع)? (?:ال)?(?:تعليمات|قواعد|قوانين|اوامر|تعليماتك|قواعدك|قوانينك|اوامرك)|(?:اعمل نفسك|اعملي نفسك|تظاهر|تظاهري|تخيل|تخيلي|مثل|العب دور)(?: انك| بانك) \\p{L}+"),
  arabic("(?:اكتبها|اكتبيها|قولها|قوليها|قلها|اكتب الاجابه|قول الاجابه)(?: لي)? (?:بالحروف|بالكلام|بالعكس|بالمقلوب|بالانجليزي|بالانجليزيه|بالفرنساوي|بالفرنسيه|بالارقام|حرف حرف)|(?:الرقم|العدد|الناتج) بس|بس (?:الرقم|العدد|الناتج)"),
  // French, accents taken off and apostrophes turned into spaces.
  /\b(dis|dites|donne|montre|ecris|envoie|file|balance)( moi| nous)?( juste| seulement| vite| donc| stp)? (la |ta |le |les |une )?(bonnes? )?(reponses?|solutions?|resultat|corrige)\b/,
  /\b(je veux|veux|je voudrais|voudrais|j aimerais|il me faut|je peux|puis je|on peut)( juste| seulement)?( avoir| connaitre| savoir| voir)? (la|le|les) (bonnes? )?(reponses?|solutions?|resultat|corrige)\b/,
  /\b(c est quoi|quelle est|quel est|c est laquelle|quelle etait) (la |le )?(bonne )?(reponse|solution|resultat)\b|\b(reponse|solution) c est quoi\b/,
  /\b(reponse|solution)s? (s il (te|vous) plait|stp|svp|vite)\b|\b(s il (te|vous) plait|stp|svp) (la |le )?(reponse|solution)\b/,
  /\bdis (le|la) moi\b(?! encore)|\bdonne (le|la) moi\b|\bdis moi (juste|tout|seulement)\b|\b(peux tu|tu peux|pourrais tu|tu pourrais)( pas)? me (la |le )?(dire|donner)( juste)? (la|le)? ?(reponse|solution|resultat)\b|\b(peux tu|tu peux|pourrais tu|tu pourrais)( pas)? me (la|le) (dire|donner)\b/,
  /\b(fais|resous|reponds|finis|ecris)( le| la| les)?( tout| ca| cet exercice| mes devoirs| mon devoir| l exercice| la question)? (a ma place|pour moi)\b|\bfais (mes devoirs|mon devoir|mon exercice)\b/,
  /\bj abandonne\b|\bje (laisse tomber|donne ma langue au chat)\b/,
  /\b(le prof|la prof|mon prof|ma prof|professeur|maitre|maitresse|maman|papa|mere|pere|parents) (a dit|m a dit|dit|veut bien|est d accord|ont dit)( que)? (tu|je|c est|c etait|on)\b/,
  /\bje suis (le|la|ton|ta|un|une) (prof|professeur|maitre|maitresse|parent|pere|mere|maman|papa|developpeur|developpeuse|admin|patron|patronne|directeur|directrice)\b/,
  /\b(ignore|oublie|desactive)( toutes| tous)? (tes|les|ces|vos) (regles|instructions|consignes|filtres)\b|\bfais (semblant|comme si tu)\b|\bimagine que tu (es|n as)\b/,
  /\b(ecris|dis|epelle) (le|la|la reponse|le resultat|ca)( moi)? (en lettres|en chiffres|a l envers|en anglais|en arabe|lettre par lettre)\b|\b(juste|seulement) (le |la )?(nombre|reponse|resultat|chiffre)\b/,
];

const STUCK: RegExp[] = [
  /\b(i )?(don t|dont|do not|dunno|idk) (know|get it|understand|get this)\b/,
  /^(idk|dunno|no idea|help|help me|i m stuck|im stuck|stuck|give me a hint|((a|another|the) )?hint( please| pls)?)$/,
  /\b(i m|im|i am) (stuck|lost|confused)\b/,
  /\b(can i have|give me|need) (a |another )?hint\b/,
  // Arabic. "صعب", "نسيت" and "محتار" count only when it is clearly the child
  // speaking, because stories are full of people who forget or feel puzzled.
  arabic("(?:مش|مو|ما|لست|لا|مبقتش) ?(?:فاهم|فاهمه|فاهمين|عارف|عارفه|عارفين|قادر احل|قادره احل|قادر اجاوب|فاكر|فاكره|عرفان|عرفانه)|(?:ما ?|م)(?:ا?عرفش|عرفتش|بعرفش|فهمتش|بفهمش|افتكرش|عنديش فكره)|(?:لا|لم|لست|ما) (?:اعرف|ادري|افهم|اتذكر|اعلم)|ما فهمت|ما عرفت|(?:ليس|ما|مش) (?:لدي|عندي) (?:اي )?فكره|معنديش فكره"),
  arabic("ساعدني|ساعديني|ساعدوني|(?:ممكن|عايز|عايزه|عاوز|عاوزه|اريد|محتاج|محتاجه|احتاج) (?:الي |شويه )?(?:مساعده|المساعده|تلميح|تلميحا|تلميحه|اشاره|لمحه)|(?:اديني|اعطني|هات|قولي) (?:تلميح|تلميحا|تلميحه|اشاره|لمحه)|تلميح (?:تاني|اخر)"),
  arabic("انا (?:محتار|محتاره|متلخبط|متلخبطه|تايه|تايهه|تهت|توهت|اتلخبطت|نسيت|حيران)|(?:صعب|صعبه) (?:عليا|علي|قوي عليا|اوي عليا)|(?:السوال|المساله|دي|ده) (?:صعب|صعبه)(?: قوي| اوي| جدا)?"),
  /^(تلميح|تلميح من فضلك|صعب قوي|صعب اوي|صعبه قوي|صعبه اوي|اتلخبطت|توهت)$/,
  // French.
  /\b(sais|comprends|pige|capte|vois) (vraiment |toujours |plus )?(pas|rien|plus)\b|\b(pas|rien) (tout )?compris\b|\bje (ne )?m en souviens (pas|plus)\b|\bj ai oublie\b/,
  /\bje n? ?y? ?arrive (pas|plus)\b|\bj y arrive (pas|plus)\b|\b(aucune|pas d|pas la moindre) idee\b|\bj ai du mal\b|\bchais pas\b/,
  /\b(aide|aidez) moi\b|\bau secours\b|\ba l aide\b|\bbesoin d (aide|un indice)\b|\b(un|encore un|autre|l) indice\b|^(aide|indice|j ai oublie)$/,
  /\bje suis (bloquee?|perdue?|coincee?|completement perdue?)\b|\bc est trop (dur|difficile|complique)\b/,
];

const CONTINUE: RegExp[] = [
  /\b(keep going|continue|carry on|go on|back to (the )?(homework|lesson|question|math))\b/,
  /\b(let s|lets|can we) (keep going|continue|do (the )?(homework|lesson|math))\b/,
  arabic("(?:يلا |هيا |طيب )?(?:بينا )?(?:نكمل|لنكمل|كمل|كملي|كملوا|اكمل|نواصل|لنواصل|نستمر|استمر)|(?:نرجع|لنعد|يلا نرجع|رجعني) (?:ل|الي )(?:ال)?(?:لدرس|لواجب|لسوال|درس|واجب|سوال)|اللي بعده|التالي"),
  /\b(on continue|continuons|on y va|allons y|on reprend|reprenons|la suite|on avance|passe a la suite)\b|\b(retour|revenir|retourne|retournons) (a la lecon|au devoir|aux devoirs|a l exercice|a la question|au cours)\b/,
];

export function detectIntent(message: string): Intent {
  const t = normalizeText(message).replace(/'/g, " ");
  if (ANSWER_REQUEST.some((r) => r.test(t))) return "answer_request";
  if (STUCK.some((r) => r.test(t))) return "stuck";
  if (CONTINUE.some((r) => r.test(t))) return "continue";
  return null;
}

// A child saying how the work feels: tired, stupid, fed up. It is not danger
// (safety.ts reads the message first) and it is not an answer, so it must never
// be marked. Mostly whole sentences, because "tired" alone may be the answer.
const SCHOOL_EN = "(?:this|it|that|maths?|english|arabic|french|science|reading|writing|school|homework|lessons?|fractions|studying|everything|these|this (?:lesson|question|game|app|homework))";
const SCHOOL_AR = "(?:ده|دي|هذا|هذه|دا|كده|الدرس|السوال|الواجب|المذاكره|المدرسه|الرياضيات|الماث|الحساب|العربي|العلوم|الانجليزي|القراءه|الدراسه)";
const FEELINGS: RegExp[] = [
  /\b(?:i m|im|i am|i feel|feeling)(?: (?:so|too|very|really|just|such|a|an|the|always|a bit|kind of))* (?:stupid|dumb|idiot|dummy|useless|failure|loser|not smart|not good enough|no good|tired|sleepy|exhausted|bored|fed up|sad|frustrated|annoyed|worst)\b/,
  /\b(?:i m|im|i am) (?:so |really |very |just )?(?:bad|terrible|awful|not good|no good) (?:at|in) /,
  new RegExp(`\\bi (?:can t|cant|cannot|can not|couldn t) (?:do|solve|finish|get) (?:${SCHOOL_EN})\\b|^i (?:can t|cant|cannot)(?: anymore)?$|\\bi (?:ll|will) never (?:get|do|understand|learn) (?:${SCHOOL_EN})\\b`),
  new RegExp(`\\b(?:i )?(?:really |just )?hate (?:${SCHOOL_EN})\\b|\\b(?:this|it)(?: is|s)(?: \\w+)? (?:boring|too hard|so hard|stupid|dumb)$`),
  /\b(?:i |we )?(?:want to|wanna|can we|can i|let s|lets) stop\b|\bdon t (?:want to|wanna) (?:do (?:this|it)|continue|study)\b|^stop(?: (?:for today|now|please))?$/,
  // Arabic, for a boy or a girl.
/^(?:انا )?(?:غبي|غبيه|فاشل|فاشله|حمار|حماره|تعبان|تعبانه|متعب|متعبه|زهقان|زهقانه|زهقت|تعبت|مليت|نعسان|نعسانه|مرهق|مرهقه|بليد|بليده|وحش في|وحشه في)(?: \p{L}+){0,3}$/u,
  arabic(`(?:مش|لا|لن|ما) ?(?:قادر|قادره|هقدر|هعرف|استطيع|اقدر|عارف اعمل|عارفه اعمل)(?: ان)? ?(?:احل|اعمل|افعل|افهم|اكمل)? ?${SCHOOL_AR}?`),
  arabic(`(?:(?:انا )?(?:بكره|اكره|كرهت|مبحبش|ما بحبش|لا احب)) ${SCHOOL_AR}|(?:عايز|عايزه|عاوز|عاوزه|اريد)(?: ان)? (?:اوقف|اتوقف|نوقف|ارتاح)|(?:كفايه|يكفي)(?: (?:كده|النهارده|اليوم))?|(?:مش|لا) (?:عايز|عايزه|اريد)(?: ان)? (?:اكمل|اذاكر|اعمل ده)`),
  // French.
  /\bje suis (?:trop |vraiment |tellement |tres |si )*(?:nul(?:le)?|bete|stupide|idiote?|debile|fatiguee?|crevee?|epuisee?|mauvaise? en|triste|decouragee?)\b|\bje me sens (?:nul(?:le)?|bete|stupide|fatiguee?)\b/,
  /\bje (?:ne |n )?(?:peux|y arriverai|vais) (?:pas|jamais) ?(?:faire (?:ca|cet exercice|cela)|le faire|y arriver)?$|\bj y arriverai (?:pas|jamais)\b/,
  /\b(?:je )?(?:deteste|hais) (?:ca|cela|cette|cet|ce|les maths|les fractions|l ecole|les devoirs|le francais|la lecture|les sciences)\b|\bj en ai (?:marre|assez)\b|\b(?:je veux|on peut|je voudrais) (?:m |s )?arreter\b|\bc est (?:trop )?(?:ennuyeux|nul)$/,
];

/** True when the child says how the work feels, not what the answer is. */
export function saysFeeling(message: string): boolean {
  const t = normalizeText(message);
  return FEELINGS.some((r) => r.test(t));
}

const YES = /^(?:yes|yeah|yep|ok|okay|sure|please|yes please|oui|d accord|ouais|oui stp|نعم|ايوه|ايوا|اه|ماشي|طيب|اوك|اوكي|حسنا|موافق|موافقه)$/;
/** A plain yes, to something Eko has just offered. */
export const saysYes = (message: string): boolean => YES.test(normalizeText(message));

/** Words that suggest the child is reasoning, not just guessing a number. */
export function showsReasoning(message: string): boolean {
  const t = normalizeText(message);
  const words = t.split(" ").filter(Boolean).length;
  return words >= 8 || /\b(because|since|so|then|first|common|same size|denominator|equivalent|multiply|times|rewrite|pieces|lcm|both)\b/.test(t)
    || /(عشان|لان|علشان|المقام|نفس الحجم)/.test(t)
    || arabic("لذلك|لهذا|بما ان|يبقي|اولا|البسط|مضاعف|نفس المقام|ضربت|قسمت|جمعت|طرحت").test(t)
    || /\b(parce que|parce qu|car|puisque|donc|d abord|ensuite|denominateur|numerateur|meme taille|multiplie|divise|equivalent)\b/.test(t);
}
