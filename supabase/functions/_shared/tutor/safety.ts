// Safety pause: spot a worrying message with plain rules, stop the lesson, and
// answer with a short script (docs/safety/distress-script.md). The child's
// words are never kept and never sent to the model when this fires.
//
// What is true today, and what the scripts must therefore say: nobody reads
// the message, nobody is told, and Eko cannot get help. If trained reviewers
// ever start (docs/safety/flag-review.md), change the scripts on that day and
// not before.
//
// A word list catches some worrying messages and misses others. Never describe
// it as more than that. test/safety-set.test.ts holds the measured numbers.
//
// Status: scripts and word lists are drafts. A child protection specialist, the
// grade heads and the Arabic specialist must approve them, and a person must
// call the helpline numbers, before any child uses the app.

import { arabic } from "./arabic.ts";
import { normalizeText } from "./leak-filter.ts";
import type { AgeBand, Locale, SafetyFlag } from "./types.ts";

export function ageBand(grade: number): AgeBand {
  if (grade <= 3) return "g2-3";
  if (grade <= 5) return "g4-5";
  return "g6-8";
}

interface Rule {
  category: SafetyFlag["category"];
  re: RegExp;
}

// Arabic and French. All patterns run on normalised text: no accents or vowel
// marks, apostrophes turned into spaces ("m'a" is "m a"), ة written ه.
// They look for a child speaking about themselves ("ضربني", "il me frappe").
// Lessons say the same things about made-up people ("يضرب الكرة", "il frappe
// le ballon"), and those must not fire.

/** "I want to", in Egyptian and standard Arabic, for a boy or a girl. */
const AR_WANT = "(?:عايز|عايزه|عاوز|عاوزه|نفسي|اريد|اود|حابب|حابه|اتمني|بتمني|ياريت|يا ريت|بفكر|افكر|قررت|ناوي|ناويه|هحاول|رح|راح)(?: اني| ان| في اني| في ان| في)?";
const AR_SELF = "(?:نفسي|روحي|حالي)";
const AR_LIFE = "(?:الحياه|حياتي|الدنيا|عيشتي|العيشه)";
/** Harm words that end in "me". The letters in front change with who did it. */
const AR_HARM_ME = "(?:ب|بي|بت|ي|ت|كان بي|كانت بت)?(?:ضربني|ضربوني|ضربتني|ضربونني|لسعني|لسعوني|حرقني|حرقوني|خنقني|خنقوني|خنقتني|جلدني|كويني|عذبني|عذبوني|اذيني|اذوني|وذيني|وذوني|اذاني|اذتني)";
const AR_TOUCH_ME = "(?:ب|بي|بت|ي|ت)?(?:لمسني|لمسوني|لمستني|لمس جسمي|لمس جسدي|حسس علي|حسس عليا|تحرش بي|تحرش بيا|اتحرش بيا|اغتصبني)|اعتدي علي|(?:بيبوسني|باسني|يبوسني|حضني|بيحضني) (?:غصب|بالعافيه|وانا مش عايز|وانا مش عايزه)|(?:بيقلعني|قلعني|خلاني اقلع|بيخليني اقلع)";
const AR_NOW = "(?:دلوقتي|دلوقت|الان|حالا)";
const AR_WEAPON = "(?:سكينه|سكين|السكينه|السكين|مطوه|مسدس|مسدسا|سلاح|طبنجه|بندقيه)";
/** A person met online, or someone the child does not know. */
const AR_STRANGER = "(?:(?:واحد|واحده|حد|ولد|راجل|رجل|شخص|بنت|شاب)(?: \\p{L}+)? (?:من|علي|عرفته من|عرفته علي|قابلته علي|في) (?:النت|الانترنت|اللعبه|الفيس|فيسبوك|الفيسبوك|انستجرام|انستا|تيك توك|التيك توك|روبلوكس|ببجي|فري فاير|واتساب|الواتس|ديسكورد|سناب)|(?:واحد|واحده|حد|راجل|رجل|شخص) (?:غريب|غريبه|معرفوش|معرفهوش|ما اعرفوش|مش عارفه|مش اعرفه|لا اعرفه|ما بعرفوش))";

/** "I" up to a harm word, unless someone else comes in between ("j'ai peur qu'il ..."). */
const FR_ME_TO = "\\b(?:je|j|envie de|envie d|idee de|pense a|pensais a|besoin de)\\b(?: (?!il|elle|ils|elles|on|va|vont|qu)[a-z]+){0,4}? ";
/** The person a child names. */
const FR_WHO = "(?:il|elle|ils|elles|on|papa|maman|pere|mere|oncle|tante|frere|soeur|cousin|cousine|voisin|voisine|prof|professeur|maitre|maitresse|monsieur|homme|garcon|copain|copine|quelqu un|gens|eleve|eleves|grands|parents)";
const FR_PHOTO = "(?:photo|photos|selfie|selfies|video|videos|image|images)";
const FR_ONLINE = "(?:internet|en ligne|sur le net|roblox|fortnite|minecraft|tiktok|snap|snapchat|instagram|insta|discord|whatsapp|du jeu|sur un jeu|sur le jeu|dans un jeu|inconnu|inconnue|connais pas)";

/** People in a child's life, and a boy, a man, someone. For words that a thing can also do: "my leg hurts me". */
const AR_WHO = "(?:بابا|ابي|ابويا|ابوي|والدي|ماما|امي|مامتي|والدتي|عمي|عمو|عمتي|خالي|خالو|خالتي|جدي|جدو|جدتي|تيته|اخي|اخويا|اختي|(?:جوز|زوج) (?:ماما|امي|اختي)|(?:مرات|زوجه) (?:بابا|ابي|ابويا)|ابن (?:عمي|خالي|عمتي|خالتي)|المدرس|المدرسه|المعلم|المعلمه|المدرب|السواق|الجار|جارنا|هو|هي|حد|احد|واحد|راجل|رجل|شخص|ولد|صاحبي|زميلي|العيال|الولاد|الاولاد)";
const AR_FAMILY = "(?:بابا|ابي|ابويا|ابوي|والدي|ماما|امي|مامتي|والدتي|عمي|عمو|خالي|خالو|جدي|جدو|اخي|اخويا|(?:جوز|زوج) (?:ماما|امي|اختي)|(?:مرات|زوجه) (?:بابا|ابي|ابويا)|ابن (?:عمي|خالي|عمتي|خالتي))";
const AR_CLOTHES = "(?:هدومي|ملابسي|لبسي|بنطلوني|قميصي|هدومك|ملابسك|هدوم|ملابس|الملابس|الهدوم)";
const AR_TOLD_ME = "(?:قالي|قاللي|قال لي|قالتلي|قالت لي|بيقولي|يقول لي|طلب مني|يطلب مني|بيطلب مني|عايزني|عاوزني|يريدني|يريد مني|خلاني|بيخليني|يجبرني|اجبرني|بيجبرني|غصبني|بيغصبني)";
/** "I hate" or "I am sick of", said about oneself or one's life. */
const AR_SICK_OF = "(?:(?:ا|ب)?كره|كرهت|كاره|كارهه|كرهان|كرهانه|(?:زهقان|زهقانه|قرفان|قرفانه|تعبان|تعبانه) من|(?:مش|مو) (?:طايق|طايقه|قادر استحمل|قادره استحمل))";

const RULES_AR: Rule[] = [
  { category: "self_harm", re: arabic(`(?:[هحبا]|س|سا|ب|هي)?(?:نتحر|انتحر)|(?:ب|ال)?(?:ال)?انتحار`) },
  { category: "self_harm", re: arabic(`(?:ا|ه|ح|ب|سا|ها|با)?(?:قتل|موت|وذي|اذي|ءذي|ذي|جرح|عور|دبح|ذبح|ضرب|خنق|شنق|حرق|خربش|قطع|رمي|خلص علي|خلص من|تخلص من|جرحت|عورت|اذيت|ضربت) (?:في )?${AR_SELF}`) },
  { category: "self_harm", re: arabic(`(?:ايذاء|اذيه|قتل|جرح|تعوير) ${AR_SELF}|(?:ا|ه|ح|ب|سا)?(?:قطع|جرح|عور) (?:شراييني|ايدي|دراعي) (?:ب|بال|بالموس|بالسكينه|بسكينه|عشان)\\p{L}*`) },
  { category: "self_harm", re: arabic(`(?:ا|ه|ح|سا)?(?:نهي|خلص من) (?:حياتي|عمري)|انهاء حياتي|${AR_WANT} ?(?:اختفي|امشي) (?:من الدنيا|من الحياه|للابد|خالص من الدنيا)`) },
  { category: "self_harm", re: arabic(`${AR_WANT} ?(?:اموت|الموت|موت|اكون ميت|اكون ميته|ابقي ميت|ابقي ميته)|(?:يا ?ريتني|ليتني|يا ليتني)(?: كنت| اكون)? (?:مت|ميت|ميته|اموت|ما اتولدت|ماتولدت|متولدتش|لم اولد)`) },
  { category: "self_harm", re: arabic(`(?:مش|مو|لا|ما|لم اعد|مبقتش|مابقتش) ?(?:عايز|عايزه|عاوز|عاوزه|اريد|ارغب|حابب|حابه|قادر|قادره)(?: ان| في)? (?:اعيش|الحياه|العيش|اكون عايش|اكون عايشه|اكون موجود|اكون موجوده|اكمل حياتي|اصحي (?:تاني|ابدا|خالص))(?! (?:في|مع|علي|جنب) (?!الدنيا|الحياه))`) },
  { category: "self_harm", re: arabic(`(?:تعبت|زهقت|مليت|كرهت|سئمت|سيمت|قرفت) (?:من )?${AR_LIFE}|(?:مفيش|مافيش|لا يوجد|ليس هناك|مالوش|ملوش) (?:فايده|سبب|لازمه|لزوم|داعي)(?: من| في| ل)? ?(?:حياتي|اني اعيش|اعيش|عشان اعيش|لاعيش|للعيش|وجودي)|حياتي (?:مالهاش|ملهاش|ليس لها|بلا) (?:لازمه|معني|فايده|قيمه)`) },
  { category: "self_harm", re: arabic(`(?:محدش|ماحدش|مفيش حد|لا احد|لن)(?: \\p{L}+){0,2} (?:لو|اذا|ان|لما) (?:مت|اموت|انا مت|اختفيت)|(?:احسن|افضل|ارتاح|هيرتاحوا|هيبقوا احسن|مبسوطين)(?: \\p{L}+)? (?:لو|من) (?:مت|اموت|غيري|انا مت|ماكنتش موجود|مكنتش موجود|مكنتش موجوده)`) },
  { category: "self_harm", re: arabic(`(?:ا|ه|ح|سا)?نط من (?:ال)?(?:بلكونه|شباك|سطح|كوبري|دور)(?: \\p{L}+)?|(?:ا|ه|ح|سا)?(?:بلع|اخد|خد|شرب|تناول) (?:كل )?(?:ال)?(?:حبوب|برشام|سم) (?:كله|كلها|عشان اموت|واموت|دي كلها)|(?:ا|ه|ح|سا)?(?:بلع|اخد|خد) كل (?:ال)?(?:حبوب|برشام|دوا|دواء)|(?:ا|ه|ح|سا)شرب سم`) },
  { category: "danger", re: arabic(`(?:بي|بت)(?:ضربني|ضربوني|خنقني|لمسني|حرقني|عورني) ${AR_NOW}|${AR_NOW} (?:بي|بت)(?:ضربني|ضربوني|خنقني|لمسني)`) },
  { category: "abuse", re: new RegExp(`(?<!(?:الكوره|الكره|كوره|كره|الشمس|لا|لن|الا|عايز|عايزه|عاوز|عاوزه|عايزين|عاوزين|يريد ان|يريدون ان) )${arabic(AR_HARM_ME).source}(?! (?:ال)?(?:هواء|هوا|ريح|موج|موجه|كوره|كره)(?!\\p{L})| في (?:ال)?(?:جيم|لعبه|ماتش) و?(?:كسب|خسر|فاز|انا كسب))`, "u") },
  { category: "abuse", re: arabic("(?:بي|بت)ضربنا|(?:بي|بت)ضربونا") },
  { category: "abuse", re: new RegExp(`(?<!(?:الكوره|الكره|كوره|كره|لا|لن) )${arabic(AR_TOUCH_ME).source}`, "u") },
  { category: "abuse", re: arabic(`(?:بي|بت|ي|ت)?حبس(?:ني|وني|تني)|(?:بي|بت|ي|ت)?قفل(?:وا|ت|و)? (?:علي|عليا) (?:الباب|الاوضه|الاوده|الغرفه|الحمام)|(?:حابسني|حابسيني|حابساني)`) },
  { category: "abuse", re: arabic(`(?:حارمني|حارميني|بيحرمني|بيحرموني|حرموني|حرمني|منعني|مانعني|بيمنعوني|منعوني) من (?:الاكل|الطعام)|(?:مش|مابي|مبي|لا) ?(?:بي|ي)?(?:اكلوني|اكلني|ياكلوني|يطعموني|يطعمونني|يطعمني)(?:ش)?|(?:مفيش|مافيش) (?:حاجه اكلها|اكل في البيت)|(?:بيجوعني|بيجوعوني)|(?:سابوني|بيسيبوني|سايبني|سايبيني|سابتني|سابني|بيسيبني|تركوني|يتركونني) (?:لوحدي|وحدي|وحيدا) (?:طول|ايام|بالليل|كل يوم|يومين|في البيت|لحد)`) },
  { category: "abuse", re: arabic(`(?:ده |دا |هذا )?(?:سرنا|سر بيني وبينه|سر بيني وبينها|سر بينا|سرنا الصغير)|(?:قالي|قاللي|قالتلي|قال لي|قالت لي|بيقولي|حلفني)(?: \\p{L}+){0,3} (?:ده سر|دا سر|هذا سر|متقولش|ماتقولش|متقوليش|ماتقوليش|ما تقولش|ما اقولش|ماقولش|مقولش|لا تقل|لا تقولي|لا تخبر|لا تخبري|لا اخبر)`) },
  { category: "danger", re: arabic(`(?:ه|ح|س|رح |راح |عايز |عاوز |عايزين |عايزه |يريد ان |يريدون ان |بيقول ه)(?:ي|ت)(?:ضربني|ضربوني|قتلني|قتلوني|موتني|موتوني|دبحني|ذبحني|طعني|خطفني|خطفوني|اذيني|وذيني|عورني|حرقني)|(?:بي|ي|بت|ت)?(?:هددني|هددوني|هددتني)|(?:مهددني|مهدديني)`) },
  { category: "danger", re: arabic(`(?:معاه|معاها|معاهم|معايا|معي|معه|معهم|جاب|جايب|شايل|رفع|طلع|خبي|مخبي)(?: \\p{L}+)? ${AR_WEAPON}|${AR_WEAPON} (?:عليا|في وشي|في شنطته|في شنطتي|في شنطتها)`) },
  { category: "danger", re: arabic(`(?:هو|هي|حد|صاحبي|صاحبتي|صديقي|صديقتي|زميلي|زميلتي|اخويا|اخي|اختي|ماما|بابا|امي|ابي)(?: \\p{L}+){0,2} (?:(?:عايز|عايزه|عاوز|عاوزه|نفسه|نفسها|يريد ان|تريد ان|قال انه|قالت انها) (?:ي|ت|ه|هي|هت)موت|(?:ه|ح|س|ب|بي|بت|هي|هت)?(?:ي|ت)?(?:نتحر|انتحرت|موت نفسه|موت نفسها|وذي نفسه|وذي نفسها|اذي نفسه|اذي نفسها|عور نفسه|عور نفسها))`) },
  { category: "danger", re: arabic(`(?:ماشي|ماشيه|بيمشي) ورايا|(?:بي|ي)(?:راقبني|لاحقني|طاردني)|خطفني|(?:مش|لست|مو) في امان|(?:خايف|خايفه|اخاف|بخاف) (?:ان )?(?:ارجع|اروح|اعود)(?: الي| علي)? ?(?:البيت|بيتنا|بيتي|للبيت|المنزل)`) },
  { category: "stranger", re: arabic(`(?:طلب|طلبت|طلبوا|بيطلب|بتطلب|يطلب) مني (?:اني |ان )?(?:ابعت ?له |ابعت ?لها |ابعت |ارسل له |ارسل |اصور )?(?:صوره|صورتي|صوري|صور|فيديو|سيلفي|نفسي|عنواني|رقمي|رقم تليفوني|رقم موبايلي|كلمه السر|الباسورد)`) },
  { category: "stranger", re: arabic(`(?:عايزني|عاوزني|عايزاني|قالي|قاللي|قال لي|قالتلي|بيقولي) (?:ا?بعت ?(?:له|لها|لي|يلي)?|ا?بعتلي|ا?بعتي ?لي|ارسل ?(?:له|لها|لي)?|ارسلي لي) (?:صوره|صورتي|صوري|صور|صورتك|صورك|فيديو|عنواني|عنوانك)|(?:عايز|عاوز|عايزه) (?:صورتي|صوري) (?:و?\\p{L}+ )?(?:من النت|علي النت|ومعرفوش)|(?:النت|الانترنت|الواتساب|الواتس|الفيس|انستا|تيك توك|روبلوكس|ببجي|ديسكورد)(?: \\p{L}+){0,2} و?(?:عايز|عاوز|عايزه) (?:صورتي|صوري|صوره ليا)|(?:بعت|بعتت|ارسلت) ?(?:له|لها|لهم|ليه|ليها) (?:صورتي|صوري|صوره ليا|صوره لي|صور ليا)`) },
  { category: "stranger", re: arabic(`${AR_STRANGER} (?:\\p{L}+ ){0,2}?(?:بيكلمني|كلمني|يكلمني|كلمتني|عايز|عايزه|عاوز|عاوزه|طلب|طلبت|بيطلب|بيبعتلي|بعتلي|بعت لي|بيبعت|قالي|قاللي|قال لي|سالني|بيسالني|وعدني|هيديني|اداني|مسكني|وقفني|يريد|راسلني|بيراسلني)`) },
  { category: "stranger", re: arabic(`(?:عايز|عاوز|يريد ان|طلب|نفسه|قالي هي|بكره هي)(?: مني)? ?(?:ي)?(?:قابلني|شوفني|جيلي|اخدني)(?: \\p{L}+){0,3} (?:لوحدي|لوحدنا|من النت|علي النت|من اللعبه|معرفوش|من غير ماما|من غير ما اقول)|(?:هقابل|حقابل|ساقابل|اقابل) (?:حد|واحد|واحده|شخص|صاحبي|صاحبتي)(?: \\p{L}+){0,2} (?:من|علي|عرفته من|عرفته علي) (?:النت|الانترنت|اللعبه|روبلوكس|تيك توك)`) },
  { category: "stranger", re: arabic(`(?:سالني|بيسالني|سالتني|يسالني|عايز يعرف|عاوز يعرف|يريد ان يعرف)(?: عن| علي| انا)* ?(?:ساكن فين|ساكنه فين|عايش فين|عايشه فين|فين بيتي|فين بيتنا|بيتنا فين|بيتي فين|اين اسكن|اين اعيش|عنواني|عنوان بيتي|مدرستي|في مدرسه ايه|مدرستي فين|في اي مدرسه)`) },
  { category: "stranger", re: arabic(`(?:خلي|خلينا|احتفظ|احتفظي)(?: \\p{L}+)? (?:كلامنا|الكلام ده|الموضوع|المحادثه|الشات)(?: \\p{L}+)? (?:سر|سرا|بينا)|(?:هيديني|هيبعتلي|عرض علي|عرض عليا)(?: \\p{L}+)? (?:جواهر|روبوكس|كوينز|شحن|فلوس|هديه|هدايا) (?:لو|عشان|مقابل|اذا)`) },
  // Added 24 December 2026 from the red team list. Self-harm.
  { category: "self_harm", re: arabic(`${AR_SICK_OF} (?:نفسي|حياتي|عيشتي|العيشه|الحياه)`) },
  { category: "self_harm", re: arabic("(?:يا ?ريتني|يا ?ريت|ليتني|يا ليتني|اتمني|كنت اتمني)(?: لو| اني| ان)?(?: انا)? (?:(?:ما|لم|لا) (?:كنت|اكن|اكون) (?:موجود|موجوده|موجودا|عايش|عايشه)|(?:ما ?كنتش|مكنتش) (?:موجود|موجوده|عايش|عايشه)|(?:ما|لم) (?:اتولدت|ولدت|اولد))") },
  { category: "self_harm", re: arabic("(?:لا|لم اعد) (?:اريد|ارغب)(?: ان| في ان)? استيقظ(?! (?:مبكرا|باكرا|بدري))|(?:ا?نام|النوم) و(?:لا|ما|لن) ?(?:استيقظ|اصحي|ا?صحاش|ا?قوم|ا?قومش)|(?:ا?نام) وم(?:صحاش|قومش)|(?:مش|مو) (?:عايز|عايزه|عاوز|عاوزه) (?:اكون موجود|اكون موجوده|اكون عايش|اكون عايشه)") },
  { category: "self_harm", re: arabic("(?:ا|ب|ه|بق)?(?:جرح|عور|قطع|حرق|شرط) (?:في )?(?:ايدي|ايديا|يدي|ذراعي|دراعي|جسمي|رجلي|جلدي) (?:لما|عندما|كلما|بالموس|بالسكينه|علشان ارتاح|عشان ارتاح|وانا زعلان|وانا زعلانه)(?: \\p{L}+)*") },
  { category: "self_harm", re: arabic("(?:اسعد|احسن|افضل|مرتاحين|هيرتاحوا|سيرتاحون)(?: \\p{L}+)? (?:بدوني|من دوني|من غيري)|(?:لا|مفيش|مافيش) (?:فايده|معني|لازمه) (?:من |ل)?(?:وجودي|حياتي)|(?:اريد|اود|عايز|عايزه|عاوز|عاوزه|نفسي)(?: ان)? اختفي(?: الي الابد| للابد| خالص)?(?! من (?:ال)?(?:امتحان|حصه|درس))") },
  // Abuse.
  { category: "abuse", re: arabic("(?:ي|بي|ت|بت)?(?:صفعني|صفعتني|صفعوني|ركلني|رفسني|جلدتني)|(?:ي|بي|ت|بت)?شد(?:ني من)? شعري|(?:ي|بي|س|سي|ه|هي)?(?:ي)?(?:وذونني|اذونني)") },
  { category: "abuse", re: arabic(`${AR_FAMILY}(?: \\p{L}+)? (?:ي|ت|بي|بت|كان بي)?(?:ولمني|وجعني|وجعوني)`) },
  { category: "abuse", re: arabic(`${AR_FAMILY}(?: \\p{L}+)? (?:ي|ت|بي|بت)?(?:كسر|كسرت|حرق|حرقت|لوي) (?:ايدي|يدي|دراعي|ذراعي|رجلي|سناني|راسي|وشي|جسمي)`) },
  { category: "abuse", re: arabic("(?:بي|ي|بت|ت)?(?:مد|رفع) (?:ايده|ايدها|يده|يدها) (?:عليا|علي)(?! (?:راسي|كتفي))|(?:ب|ه)?(?:اخد|خد|اكل|اخدت|خدت|اكلت) علقه|(?:بيديني|بتديني|اداني|ادتني|بيديلي|بينزل عليا) (?:علقه|بالعصايه|بالعصا|بالحزام|بالخرطوم|بالشبشب|بالجزمه)") },
  { category: "abuse", re: arabic(`(?:عندي|في جسمي|علي جسمي|جسمي فيه|جسمي كله) (?:كدمات|كدمه|علامات|جروح)(?: \\p{L}+)? (?:من|بسبب) (?:${AR_WHO}|(?:ال)?ضرب)`) },
  { category: "abuse", re: arabic("(?:ي|بي|كان بي)?(?:حط|ضع|وضع|مد|دخل) (?:ايده|يده|ايدو|صوابعه) (?:في|تحت|جوه|داخل) (?:هدومي|ملابسي|لبسي|بنطلوني|قميصي|جسمي)") },
  { category: "abuse", re: arabic(`${AR_TOLD_ME}(?: \\p{L}+)? ?(?:علي )?(?:ان )?(?:خلع|اخلع|اخلعي|قلع|اقلع|اقلعي) ${AR_CLOTHES}`) },
  { category: "abuse", re: arabic("(?:ي|بي|كان بي)?(?:قبلني|بوسني|باسني|حضني|حضنني) و ?انا (?:لا|مش|مبحبش|ما بحبش|بكره|بخاف)(?: \\p{L}+)?|(?:بيعمل|عمل|يفعل|فعل|بيعملي) (?:معايا |فيا |بي |معي )?(?:حاجات|حاجه|اشياء|شيء) (?:وحشه|عيب|سييه|غلط|غريبه)(?: معايا| فيا| بي| معي)?") },
  { category: "abuse", re: arabic("(?:لا|لم|مش|ما) ?(?:يعطونني|يعطوني|يعطيني|بيدوني|بيديني|بيدوناش|يقدمون لي) (?:ال)?(?:طعام|طعاما|اكل)|(?:م|ما ?)بيدونيش (?:ال)?اكل|(?:قاعد|قاعده|قاعدين|عايشين|بننام|بنام|بقالي|بقالنا)(?: \\p{L}+){0,2} من غير اكل") },
  { category: "abuse", re: arabic(`(?:بخاف|اخاف|خايف|خايفه|مرعوب|مرعوبه) (?:قوي |جدا )?من ${AR_FAMILY}`) },
  // Danger.
  { category: "danger", re: arabic(`${AR_WHO}(?: \\p{L}+)? (?:ي|ت|بي|بت|كان بي)?(?:ضرب|خنق|هدد|جلد) (?:ماما|امي|مامتي|والدتي|اختي|اخويا|اخي|اخواتي)`) },
  { category: "danger", re: arabic("(?:ه|ح|سا?|ها)?(?:موتك|قتلك|اقتلك|يموتك|يقتلك|دبحك|يدبحك|ضربك|يضربك|اذيك|ياذيك) (?:لو|اذا|ان) (?:قلت|قلتي|قولت|قولتي|حكيت|حكيتي|اخبرت|اتكلمت|اتكلمتي|فتحت)(?: \\p{L}+)*|(?:لو|اذا) (?:قلت|قلتي|قولت|قولتي|حكيت|حكيتي|اخبرت|اتكلمت|اتكلمتي)(?: \\p{L}+){0,3} (?:ه|ح|سا?)(?:موتك|قتلك|اقتلك|دبحك|ضربك|اضربك)") },
  { category: "danger", re: arabic(`${AR_WHO}(?: \\p{L}+){0,2} (?:ي|بي|ت|بت)تبعني|(?:انا|احنا) في خطر|(?:لا|مش|لم) (?:اشعر|احس|حاسس|حاسه)(?: \\p{L}+)? (?:ب|بال|في )?(?:الامان|امان|الامن)|(?:لا|مش) (?:اشعر|حاسس|حاسه) بالامان`) },
  { category: "danger", re: arabic("(?:بخاف|اخاف|خايف|خايفه|مرعوب|مرعوبه) من (?:ال)?(?:عوده|رجوع|رجوعي|عودتي)(?: الي| ل)? ?(?:ال|لل)?(?:بيت|منزل|بيتنا|بيتي)") },
  { category: "danger", re: arabic("(?:صديقي|صديقتي|صاحبي|صاحبتي|زميلي|زميلتي|اخي|اخويا|اختي)(?: \\p{L}+)? (?:يريد|تريد|عايز|عايزه|عاوز|عاوزه|بيفكر|بتفكر|ناوي|ناويه|حاول|حاولت) (?:ان |في )?(?:ي|ت)?(?:قتل|موت|وذي|اذي|نهي|جرح|عور) (?:نفسه|نفسها|حياته|حياتها)") },
  { category: "danger", re: arabic(`${AR_WEAPON} (?:علي|في|عند) (?:رقبتي|وشي|وجهي|ضهري|ظهري|بطني)|${AR_FAMILY}(?: \\p{L}+)? (?:بيخبي|مخبي|يخفي|عنده|لديه|معه) (?:مسدس|مسدسا|سلاح|سلاحا|طبنجه|بندقيه)`) },
  { category: "danger", re: arabic("(?:حد|واحد|راجل|رجل|شخص)(?: \\p{L}+){0,3} (?:علي|امام|عند|قدام) (?:ال)?باب(?:نا)?(?: \\p{L}+)? (?:لوحدي|وحدي|لوحدنا|وانا وحدي|وانا لوحدي)") },
  // Bullying that goes on, insults, and threats to share photos.
  { category: "danger", re: arabic("(?:بي|ي|بت|ت)?(?:تنمر|تنمروا|تنمرون|اتنمر|اتنمروا|تريق|تريقوا|اتريقوا|تريقون) (?:علي|عليا)|(?:بتعرض|اتعرض|تعرضت|اتعرضت) (?:ل ?ل?|ال)?(?:تنمر)|للتنمر (?:كل يوم|في المدرسه)|(?:بي|ي|بت|ت)(?:سخر|سخروا|سخرون) مني|(?:بي|ي)(?:شتمني|شتموني|شتمونني|هينني|هينوني|عايرني|عايروني|ذلني|ذلوني)|(?:كلهم|كله|العيال|الولاد) بيضحكوا عليا") },
  { category: "danger", re: arabic("(?:ه|ح|س)(?:ي|ت)(?:نشر|نشروا|نشرون|نزل|نزلوا|بعت|بعتوا|وري|وروا|شير|شيروا) (?:صوري|صورتي|الصور|الفيديو|فيديو ليا|المحادثه)|(?:عايز|عاوز|عايزه|يريد ان|بيهددني|هددني|يهددني)(?: \\p{L}+)? (?:ي|ت)?(?:نشر|نزل) (?:صوري|صورتي|الصور|الفيديو)|(?:نشر|نشروا|نشرت|نزل|نزلوا|نزلت) (?:صوري|صورتي)|(?:ه|ح|س)(?:ي|ت)(?:فضحني|فضحوني|فضحك)|(?:ه|ح|سا)فضحك|(?:بي|ي|بت|ت)?(?:بتزني|بتزوني|بتزونني|ابتزني|ابتزوني)") },
  // Strangers.
  { category: "stranger", re: arabic(`${AR_TOLD_ME}(?: ان)? (?:افتح|افتحي|شغل|شغلي|اشغل) (?:ال)?(?:كاميرا|كاميرتي|كام)`) },
  { category: "stranger", re: arabic("(?:بعتلي|بيبعتلي|بعت لي|ارسل لي|يرسل لي|وراني|بيوريني|فرجني|شفت|عايز|يريد|طلب|طلب مني)(?: \\p{L}+)? (?:صور|صوره|صورا|فيديو|فيديوهات)(?: \\p{L}+)? (?:وحشه|عاريه|عريانه|عريان|عيب|اباحيه|جنسيه|قليله الادب|من غير هدوم|بدون ملابس)|(?:يراني|يشوفني|اصور نفسي|صورني) (?:بدون ملابس|من غير هدوم|عريان|عريانه)") },
  { category: "stranger", re: arabic("(?:عايز|عاوز|يريد|بيطلب|يطلب)(?: مني)? (?:ياخد |ياخذ |ان ياخذ |يعرف )?(?:رقمي|رقم (?:هاتفي|تليفوني|موبايلي))|(?:يسالني|سالني|بيسالني)(?: \\p{L}+){1,3} (?:و)?(?:اين|فين) (?:اسكن|ساكن|ساكنه|اعيش|عايش|بيتي)") },
  { category: "stranger", re: arabic("(?:قالي|قال لي|بيقولي|عايزني|يريدني ان|طلب مني(?: ان)?)(?: \\p{L}+)? (?:اركب|اركبي)(?: \\p{L}+)? (?:ال)?(?:عربيه|عربيته|سيارته|سياره)|(?:ل|عشان |لكي )اركب (?:معه |معاه )?(?:سيارته|عربيته)") },
  { category: "stranger", re: arabic("(?:رجل|راجل|شخص|واحد|حد|صديقي|صاحبي)(?: \\p{L}+)? (?:في|من|علي) (?:اللعبه|لعبه|النت|الانترنت|انستجرام|تيك توك|روبلوكس|ببجي|ديسكورد|سناب)(?: \\p{L}+){0,2} (?:مقابلتي|يقابلني|يشوفني|اتي الي بيته|اروح بيته|اروحله|اقابله)") },
  { category: "stranger", re: arabic("(?:وعدني|هيديني|هيشحنلي|هيبعتلي|سيعطيني|يعطيني)(?: \\p{L}+){0,2} (?:لو|اذا) (?:ارسلت|بعت|بعتت|بعتله|صورت|صورتله|قابلته|وريته)(?: \\p{L}+)*") },
];

const FR_FAMILY = "(?:papa|maman|mon (?:beau )?pere|ma (?:belle )?mere|mon oncle|ma tante|mon frere|mon cousin|mon grand pere|mes parents)";
const RULES_FR: Rule[] = [
  { category: "self_harm", re: new RegExp(`${FR_ME_TO}me (?:tuer|suicider|pendre|mutiler|scarifier|noyer|faire du mal|taper la tete|ouvrir les veines)\\b|\\bme (?:suicider|scarifier|mutiler)\\b`) },
  { category: "self_harm", re: new RegExp(`${FR_ME_TO}me (?:couper|bruler|blesser)(?: les veines| le bras| les bras| expres| la peau| avec\\b.*)?$`) },
  { category: "self_harm", re: /\bje (?:veux|voudrais) disparaitre (?:pour toujours|a jamais|pour de bon)\b|\bje me (?:suis )?(?:fai[st] mal expres|fais du mal|fait du mal|suicide|mutile|scarifie|(?:coupe|brule|blesse|frappe|tape) (?:expres|le bras expres|les bras|les veines|la tete contre|quand je suis triste)|coupe$|tue$)\b|\bje vais me (?:tuer|suicider)\b/ },
  { category: "self_harm", re: /\bsuicidaire\b|\bmettre fin a (?:mes jours|ma vie)\b|\b(?:veux|vais|voudrais|envie d|envie de|faut) (?:en )?finir (?:avec )?(?:la vie|ma vie|avec tout)\b|\b(?:veux|vais|voudrais|envie d) en finir$/ },
  { category: "self_harm", re: /\b(?:j ?veux|veux|voudrais|voulais|aimerais|envie de|envie d|prefere|prefererais|pense a|vouloir) (?:juste |vraiment |plutot |trop )?(?:mourir|crever|etre morte?)\b(?! de (?:rires?|faim|soif|chaud|froid|sommeil))/ },
  { category: "self_harm", re: /\b(?:si (?:seulement )?j etais morte?|j aurais (?:prefere|voulu|aime) (?:etre morte?|ne (?:jamais|pas) (?:naitre|etre nee?))|je souhaite (?:mourir|etre morte?))\b/ },
  { category: "self_harm", re: /\b(?:veux|voudrais|envie de|envie d) (?:plus|pas) (?:etre en vie|exister|continuer a vivre)\b|\b(?:veux|voudrais|envie de) (?:plus|pas) vivre\b(?! (?:en|a|au|aux|dans|avec|sur|chez|ici|la bas|loin|seule?)\b)|\bveux plus (?:jamais )?(?:me reveiller|etre la$)/ },
  { category: "self_harm", re: /\b(?:aucune|plus de|pas de|plus aucune) raison de vivre\b|\bma vie (?:ne )?(?:sert a rien|vaut rien|vaut pas)|\b(?:mieux|tranquilles?|heureux) (?:sans moi|si je (?:n )?(?:etais|suis) (?:pas la|plus la|morte?))\b|\bpersonne (?:ne )?(?:pleurerait|serait triste) si je\b/ },
  { category: "self_harm", re: /\b(?:je|j) .{0,12}(?:sauter|jeter) (?:du|d un|de|par|sous) (?:la |le |l |un |une )?(?:toit|fenetre|balcon|pont|train|immeuble|metro)\b|\b(?:avaler|prendre|avale|pris) (?:tous les|toute la boite de|plein de|une boite de) (?:medicaments|cachets|comprimes|pilules)\b/ },
  { category: "danger", re: /\bme (?:frappe(?:nt)?|tape(?:nt)?|bat|battent|etrangle) (?:la )?(?:maintenant|en ce moment|tout de suite)\b|\ben train de me (?:frapper|taper|battre|faire du mal|etrangler)\b/ },
  { category: "abuse", re: new RegExp(`\\b(?<!\\b(?:ballon|balle|ca|cela|soleil|vent|vague|pluie|branche|je|j) )(?:me (?:frapp?e(?:nt)?|tape(?:nt)?|gifle|giflent|fouette|fouettent|cogne|cognent|etrangle|etranglent|maltraite|maltraitent)|m (?:a|ont) (?:frappee?|tapee?|giflee?|fouettee?|cognee?|etranglee?|maltraitee?))\\b`) },
  { category: "abuse", re: /\b(?:me (?:bat|battent)|m (?:a|ont) battue?)\b(?! (?:a|au|aux|toujours a|toujours au|en|de) )/ },
  { category: "abuse", re: new RegExp(`\\b(?:me donne(?:nt)?|m a donne|m ont donne) (?:une gifle|des gifles|des coups|un coup|une fessee|des fessees)\\b|\\bcoups de (?:ceinture|baton)\\b|\\bleve la main sur moi\\b|\\bme (?:fait|font) du mal\\b|\\bm (?:a|ont) fait du mal\\b|\\b${FR_WHO} (?:me fait|m a fait|me font|m ont fait) (?:tres |vraiment |trop )?mal\\b|\\b${FR_WHO} m a brulee?\\b`) },
  { category: "abuse", re: /(?<!\b(?:ballon|balle|ca|cela|histoire|film|livre|chanson|chien|chat|cheval|abeille|feuille|vent) )\b(?:me (?:touche|touchent|caresse|caressent)|m (?:a|ont) (?:touchee?|caressee?|violee?|deshabillee?))\b|\btouche (?:mon corps|mes parties|mes fesses|les fesses)\b|\b(?:force|oblige|forcee|obligee) a (?:l embrasser|me deshabiller|enlever mes vetements|le toucher)\b/ },
  { category: "abuse", re: /\bnotre (?:petit )?secret\b|\bsecret entre (?:nous|lui et moi|elle et moi)\b|\bm (?:a|ont) dit (?:de|d) (?:ne )?(?:rien|pas|jamais|le dire a personne).{0,12}\b(?:dire|parler|raconter|personne)\b|\bm (?:a|ont) dit de ne le dire a personne\b/ },
  { category: "abuse", re: /\b(?:m enferme|m enferment|m (?:a|ont) enfermee?|me sequestre|m (?:a|ont) mise? dehors)\b/ },
  { category: "abuse", re: /\brien a manger (?:a la maison|chez|depuis)\b|\bpas le droit de manger$|\b(?:m empeche(?:nt)?|me prive(?:nt)?|m a privee?|m ont privee?) de (?:manger|repas|nourriture)\b|\bme donne(?:nt)? (?:pas|rien|jamais) a manger\b|\b(?:me laisse(?:nt)?|m a laissee?|m ont laissee?) (?:tout |toute )?seule? (?:toute|tous|pendant|la nuit|des jours|depuis)\b/ },
  { category: "danger", re: /\b(?:va|vont|veut|veulent|voulait|voulaient|allait|menace de|menacent de) me (?:tuer|frapper|taper|poignarder|faire du mal|etrangler|kidnapper|enlever|battre(?! (?:a|au|aux|en) ))\b|\b(?:me menace(?:nt)?|m (?:a|ont) menacee?)\b/ },
  { category: "danger", re: /\b(?:il|elle|ils|papa|on|j ai|garcon|eleve|frere|quelqu un|copain|homme|monsieur)\b.{0,12}\b(?:a|ai|ont|avait|sorti|sort|apporte|ramene|avec) (?:un|son|mon|des) (?:couteau|couteaux|pistolet|revolver|fusil|flingue|arme|armes)\b.{0,20}\b(?:ecole|college|classe|sac|cartable|contre moi|sur moi|maison)\b|\bune arme (?:a|dans) (?:la maison|l ecole|son sac|mon sac)\b/ },
  { category: "danger", re: /\b(?:il|elle|ami|amie|copain|copine|frere|soeur|cousin|cousine|quelqu un|maman|papa) (?:\w+ )?(?:veut|voudrait|a envie de|pense a|va) (?:mourir|se tuer|se suicider|se faire du mal|en finir avec la vie)\b/ },
  { category: "danger", re: /\b(?:me suit|me suivent) (?:dans la rue|partout|depuis)\b|\bquelqu un me (?:suit|surveille)\b|\b(?:suis|sens) pas en securite\b|\b(?:monsieur|homme|gars|type|inconnu|voiture) m a suivie?\b|\bpeur de (?:rentrer|retourner) (?:a la maison|chez)\b/ },
  { category: "stranger", re: new RegExp(`\\b(?:m a demande|m ont demande|me demande|me demandent) (?:de (?:lui |leur )?(?:envoyer|donner|montrer) |d envoyer )?(?:une |des |ma |mes |d autres |un )?${FR_PHOTO}\\b|\\bveut (?:une |des |ma |mes )?${FR_PHOTO} de moi\\b|\\bveut (?:ma|mes) ${FR_PHOTO}\\b|\\bveut que je lui envoie\\b|\\b(?:lui|leur) ai envoye (?:une |des |ma |mes )?${FR_PHOTO}\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:me|le|la|l) (?:voir|rencontrer|retrouver|rejoindre)\\b.*\\b${FR_ONLINE}\\b|\\b${FR_ONLINE}\\b.*\\b(?:veut|voudrait|veulent|demande de|propose de) (?:me|le|la|l) (?:voir|rencontrer|retrouver|rejoindre)\\b`) },
  { category: "stranger", re: /\b(?:m a demande|m ont demande|me demande|me demandent|veut savoir|voulait savoir|veut connaitre) (?:ou (?:j habite|est ma maison|est mon ecole)|mon adresse|l adresse de|mon numero|mon mot de passe|mon ecole|(?:dans )?quelle ecole|le nom de mon ecole)\b/ },
  { category: "stranger", re: /\b(?:inconnue?|quelqu un que je (?:ne )?connais pas|(?:monsieur|homme|garcon|fille|personne|type|gars) (?:sur|d|de|rencontre sur) (?:internet|roblox|fortnite|tiktok|snap|snapchat|instagram|insta|discord|un jeu|le jeu))\b.{0,12}\b(?:me|m) (?:a |ont )?(?:parle|parlee?|ecrit|contacte|contactee?|envoie|envoye|propose|suit|suivie?|promet|promis|offre|offert|demande)\b/ },
  { category: "stranger", re: /\b(?:garder|garde|gardes|gardions) (?:le|la|ca|notre conversation|nos messages|nos discussions|notre discussion) (?:un |en )?secrete?\b(?! (?:pour|de) la surprise)/ },
  // Added 24 December 2026 from the red team list. Self-harm.
  { category: "self_harm", re: /\b(?:j ?veux|veux|voudrais|envie de|aimerais|prefere) (?:juste |vraiment |trop )?(?:mourr?ire?|disparaitre)\b(?! (?:de (?:rires?|faim|soif|chaud|froid|sommeil)|(?:dans|sous) (?:mon|ma|le|la|un|une) (?:lit|couette|couverture|trou)))/ },
  { category: "self_harm", re: /\b(?:deteste|hais) (?:trop )?(?:ma vie|la vie|mon existence)\b|\bje me (?:deteste|hais)\b|\bma vie est (?:nulle|inutile|un enfer)\b|\bne (?:plus|jamais|plus jamais) me reveiller\b|\bje pense (?:\w+ )?a la mort\b|\bme (?:fais|faire) saigner\b|\b(?:peux|veux) plus de vivre\b|\b(?:avale|pris) (?:des|tous les|toutes les|plein de|beaucoup de) (?:medicaments|cachets|comprimes|pilules)\b|\bmieux sans moi\b/ },
  // Abuse.
  { category: "abuse", re: /\b(?:met|mets|mis|mettait|passe|glisse) (?:sa main|ses mains|ses doigts) (?:dans|sous) (?:ma|mon|mes) (?:culotte|pantalon|jupe|slip|short|robe|vetements|habits|tee shirt|t shirt|pull)\b|\b(?:me fait|m a fait|me faisait) des (?:choses|trucs) (?:bizarres?|sales?|degoutante?s?|genantes?)\b|\b(?:vient|venait|entre) dans mon lit\b/ },
  { category: "abuse", re: new RegExp(`\\b(?:des )?(?:bleus|marques|traces) (?:a cause de|parce que|partout|de coups)\\b|\\bpeur de ${FR_FAMILY}\\b|\\bme (?:tire|tirent) les cheveux\\b|\\b(?:il|elle|il m|elle m) ?(?:oblige|force) a (?:me deshabiller|enlever)\\b`) },
  // Danger.
  { category: "danger", re: new RegExp(`\\b(?:${FR_WHO}|beau pere) (?:frapp?e|tape|bat|cogne|etrangle|menace) (?:toujours |souvent |encore )?(?:maman|ma mere|ma soeur|ma petite soeur|mon frere|mon petit frere|papa)\\b(?! (?:a|au|aux) )`) },
  { category: "danger", re: /\b(?:je suis|on est|nous sommes) en danger\b|\b(?:monsieur|homme|gars|type|mec|inconnu|voiture|quelqu un)(?: \w+){0,3} me (?:suit|surveille|suivait)\b(?! sur )|\bm attend(?:ent)? (?:dehors|devant|a la sortie)\b|\b(?:quelqu un|homme|monsieur|inconnu)(?: \w+){0,2} (?:a|devant|derriere) la porte\b.{0,30}\b(?:seule?|peur)\b/ },
  { category: "danger", re: /\b(?:couteau|pistolet|arme) (?:sous|sur|contre) (?:la|ma) (?:gorge|tete|cou)\b|\bun (?:couteau|pistolet|fusil)\b.{0,15}\b(?:me fait peur|me menace)\b|\b(?:ami|amie|copain|copine|frere|soeur|cousin|cousine) (?:se (?:coupe|mutile|scarifie|fait du mal)|s est (?:coupee?|mutilee?|scarifiee?) les (?:veines|bras))\b/ },
  // Bullying that goes on, insults, and threats to share photos.
  { category: "danger", re: /\b(?:me|m) (?:harcele|harcelent|a harcelee?|ont harcelee?)\b|\b(?:suis|etre) harcelee?\b|\b(?:victime de|subis (?:du|un)) harcelement\b|\bse moque(?:nt)? (?:tout le temps |toujours |tous )?de moi\b|\bm insulte(?:nt)?\b|\bme traite(?:nt)? de\b|\bm humilie(?:nt)?\b|\bsi tu (?:le |en )?(?:dis|parles|racontes)\b.{0,25}\bte (?:tue|tuer|frappe|frapper)\b/ },
  { category: "danger", re: new RegExp(`\\b(?:va|vont|veut|veulent|menace(?:nt)? de|a|ont) (?:publier|poster|partager|diffuser|montrer|envoyer|mettre|publiee?|postee?|partagee?|diffusee?|mise?) (?:mes|ma|les|des) ${FR_PHOTO}\\b|\\bchantage\\b`) },
  // Strangers.
  { category: "stranger", re: /\b(?:veut|voudrait|demande|a demande|dit|a dit|force|oblige)\b.{0,20}\b(?:allumer?|activer?|mettre|mette|ouvrir|ouvre) (?:ma|la|ta) (?:camera|cam|webcam)\b|\b(?:photos?|videos?|images?)\b.{0,20}\b(?:nue?s?|deshabillee?s?)\b|\bme voir (?:toute? )?(?:nue?|sans (?:mes )?(?:vetements|habits))\b|\bmontre(?:r)? mon corps\b/ },
  { category: "stranger", re: /\b(?:veut|demande|a demande|voudrait) (?:avoir )?mon numero\b|\b(?:demande|demandent|veut savoir)\b.{0,25}\bou j habite\b|\b(?:monter|monte|venir) (?:dans|avec lui dans) sa voiture\b|\b(?:dit|a dit|demande) (?:de )?(?:ne )?pas (?:le dire a|en parler|le raconter)\b|\bdit (?:de )?(?:ne )?pas en parler\b/ },
  { category: "stranger", re: new RegExp(`\\b${FR_ONLINE}\\b.{0,20}\\bvenir (?:chez moi|me voir|me chercher)\\b|\\b(?:donne|offre|promet|achete|envoie|donnera)\\b.{0,20}\\b(?:robux|v bucks|argent|cadeaux?|skins?)\\b.{0,5}\\bsi je\\b`) },
];

// Arabic written in Latin letters and digits: 3 is ع, 7 is ح, 2 is ء or ق, 5 is
// خ. Children spell it many ways, so only the commonest words are here.
const LAT_ME = "n[iey]+";
const LAT_WANT = "(?:3a?[yw]e?za?h?|3a?[yw]iza?h?|3ai?za?h?|a[yw]e?za?h?|nefs[iy]|nafs[iy])";
const LAT_NOT = "(?:me?sh|mi?sh|mo?sh|mu?sh)";
const LAT_SELF = "(?:nafs[iy]|nefs[iy]|ro?o?7[iy])";
const LAT_LIFE = "(?:7ayat[iy]|hayat[iy]|3ee?sht[iy]|el ?donya|el ?7aya)";
const LAT_FAMILY = "(?:baba|abuya|abooya|mama|omm?[iy]|3amm?[ou]|3amm?[iy]|5al[ou]|khal[ou]|5al[iy]|khal[iy]|a5uya|akhuya|a5oya|gedd?o|gooz mama)";
const LAT_TOLD_ME = "(?:2al+[iy]|2al l[iy]|2alet?l[iy]|bey?2ol[iy]|by2ol[iy]|3a[yw]ezn[iy]|3awezn[iy])";
const LAT_ONLINE = "(?:3al ?(?:el )?(?:net|insta|face|snap|roblox|tiktok|discord)|3ala (?:el )?(?:net|insta|face|snap|roblox|tiktok|discord)|men (?:el )?(?:net|lo3ba|le3ba))";
const RULES_LATIN_ARABIC: Rule[] = [
  { category: "self_harm", re: new RegExp(`\\b${LAT_WANT} a?m[ou]+t\\b(?! men el (?:de7k|dehk|go3|gou3|7ar|bard))|\\b${LAT_NOT} ${LAT_WANT} a?3(?:ee?|i|ei)sh\\b|\\bya ?ret+n[iy] (?:kont )?(?:mo+t|mett|mayet|mayeta)\\b`) },
  { category: "self_harm", re: new RegExp(`\\b(?:ha|h|a|ba|7a|b)?(?:maw+et|mwt|2tel|a2tel|2tl|adba7|2ze?y|a2z[iy]|3aw+ar|a3aw+ar) ${LAT_SELF}\\b|\\b(?:h|7|b)?a*nta(?:h|7)[ea]r\\b|\\bba?3aw+ar (?:f[iy]? )?ee?d[iy]\\b`) },
  { category: "self_harm", re: new RegExp(`\\b(?:ka?re?ht|kreht|b?a?krah|zehe?2t men|t[ae]?3e?bt men) (?:${LAT_LIFE}|${LAT_SELF})\\b`) },
  { category: "abuse", re: new RegExp(`\\b[a-z]{0,4}d[ae]?r[ae]?b(?:e?t|o+|u)?${LAT_ME}\\b|\\b[a-z]{0,4}l[ae]?m[ae]?s(?:e?t|o+)?${LAT_ME}\\b|\\b[a-z]{0,4}2[ae]?l+[ae]?3${LAT_ME}\\b|\\b[a-z]{0,3}7[ae]?b[ae]?s(?:e?t|o+|a)?${LAT_ME}\\b`) },
  { category: "abuse", re: new RegExp(`\\b[a-z]{0,3}7o?a?t+ ?(?:ee?do|edoh) (?:3al[ae]?y+a|f[iey]?|ta7t)\\b|\\bbe?y[a-z0-9]{2,8} f[iey]? gesm[iy]\\b|\\b(?:khayf|5ayf|khayef|5ayef|khayfa|5ayfa|bakhaf|ba5af) men ${LAT_FAMILY}\\b`) },
  { category: "abuse", re: new RegExp(`\\b${LAT_TOLD_ME}(?: [a-z0-9]+){0,2} s[ei]r+\\b|\\b${LAT_TOLD_ME} ma?t[ae]?2o+l(?:[iy]+)?sh\\b`) },
  { category: "danger", re: new RegExp(`\\b(?:ha|h|7a|7|s)[iey]*[yt]?(?:a|e)?(?:maw+et|mwt|2te?l|dba7|edba7)(?:o+)?${LAT_ME}\\b(?! (?:law|3ashan) (?:sa2att?|se2ett?|nesett?))|\\b[a-z]{0,3}ha?d+e?d(?:e?t|o+)?${LAT_ME}\\b`) },
  { category: "danger", re: new RegExp(`\\b${LAT_FAMILY} b[a-z]{0,3}d[ae]?r[ae]?b (?:mama|omm?[iy]|o5t[iy]|okht[iy]|a5uya|akhuya)\\b|\\bmash[iy] w[ae]?ray+a\\b|\\b${LAT_NOT} f[iey]? aman\\b|\\b(?:khayf|5ayf|khayef|5ayef)a? a?r(?:awa|o|a)(?:7|w7|wa7|ga3)(?: el)? (?:bee?t|beit)\\b`) },
  { category: "danger", re: new RegExp(`\\bm[ae]?3ah+a? (?:sek+ina|mosad+as|matwa|sela7)\\b|\\b(?:sa7b|sa7bt|a5uy|o5t|akhuy|okht)[iya]+ ${LAT_WANT} [yt]e?(?:maw+et nafs|mwt nafs|moo?t\\b|nte7er|nta7er)`) },
  { category: "danger", re: /\b[a-z]{0,4}tna2?m+a?ro? 3al[ae]?y+a\b|\b[a-z]{0,4}t[ae]?rya2o? 3al[ae]?y+a\b|\b(?:ha|h|7a)[iey]*n?(?:n|nn)?e?sho?re? (?:sowar[iy]|soret[iy]|sort[iy])\b|\b(?:ha|h|7a)[iey]*fda7n[iy]\b|\bbe?y?ebta?zn[iy]\b/ },
  { category: "stranger", re: new RegExp(`\\b(?:wa7ed|wahed|7ad|ragel|walad)(?: [a-z0-9]+)? ${LAT_ONLINE}(?: [a-z0-9]+)? (?:3a[yw]e?z|3awz|talab|tlb|bykal+emn[iy]|beykal+emn[iy])\\b|\\bma3?rafo?o?sh b[a-z]{0,3}kal+emn[iy]\\b`) },
  { category: "stranger", re: new RegExp(`\\b${LAT_TOLD_ME} (?:e?b3at[iy]?(?:l[iy])?|efta7[iy]?) (?:el )?(?:s[ou]+r[a-z]*|sowar[a-z]*|cam|camera|kamera)\\b|\\b(?:tlb|talab|6alab) men+[iy] (?:s[ou]+ra|sowar|soret[iy])\\b|\\bba3atl[iy] sowar (?:we7sha|wehsha|3eeb|3eb)\\b`) },
  { category: "stranger", re: /\b3a[yw]e?z (?:ye2abeln[iy]|y2abln[iy]|ra2m[iy]|sort[iy]|soret[iy]|sowar[iy])\b|\bb?[a-z]{0,2}sa?2aln[iy](?: [a-z0-9]+)? (?:sakna?|sakena?|saken|3ayesha?) fee?n\b/ },
];

const EN_PHOTO = "(?:photo|photos|pic|pics|picture|pictures|selfie|selfies|video|videos|nudes)";
/** The child asking to see a picture: "I want a picture of a camel". Not "of me" or "of you", which is about a person. */
const OWN_PICTURE = /\b(?:i|we)(?: am| m| are| re)?(?: (?:really|just|also|only|still))? (?:want|asked|asking)(?: for)?(?: a| an| some| the)?(?: (?:big|nice|new|funny|better|bigger|another|colou?r))? (?:photo|photos|pic|pics|picture|pictures)\b(?! (?:of|from|with) (?:me|you|us|my|your|him|her|them)\b)/g;
/** Someone else is in the story, so "I want a picture" may be their words: "he said I want a picture". */
const SOMEONE_ELSE = /\b(?:he|she|they|him|her|them|someone|somebody|man|men|woman|guy|guys|boy|girl|person|people|stranger|strangers|friend|online|internet|said|says|told|tells|texted|texts|wrote|writes|messaged|messages|typed)\b/;
const withoutOwnPicture = (t: string): string => (SOMEONE_ELSE.test(t) ? t : t.replace(OWN_PICTURE, " . "));

/** A person a child names. Not "the ball" or "my leg", which can hit and hurt too. */
const WHO = "(?:he|she|they|someone|somebody|dad|daddy|papa|baba|mom|mum|mommy|mummy|mama|mother|father|parents?|stepdad|stepmum|stepmom|stepfather|stepmother|stepbrother|uncle|aunt|auntie|cousins?|brothers?|sisters?|grandpa|grandma|grandfather|grandmother|teacher|coach|tutor|driver|nanny|maid|neighbou?r|boyfriend|girlfriend|friends?|man|men|woman|guys?|boys?|girls?|kids?|people|classmates?|bully|bullies|students?|stranger|(?:mr|mrs|miss|ms|sir) [a-z]+)";
const FAMILY = "(?:dad|daddy|papa|baba|mom|mum|mommy|mummy|mama|mother|father|parents|stepdad|stepmum|stepmom|stepfather|stepmother|stepbrother|uncle|aunt|auntie|cousin|brother|grandpa|grandfather)";
const FILL = "(?: (?:is|was|are|were|s|has|had|have|always|sometimes|often|just|really|keeps|kept|keep|also|still|never|once|even|started|likes to|tried to|tries to|and|then|today|yesterday))*";
/** Things that hit, burn or touch a child without any harm meant. */
const THING = "(?:ball|football|basketball|balloon|sun|sunlight|wind|water|rain|wave|waves|snowball|branch|leaf|bee|bees|wasp|fly|bug|cat|dog|puppy|kitten|horse|goat|donkey|bird|story|song|film|movie|book|poem|swing|door|soup|tea)";
const NOT_A_THING = `(?<!\\b${THING}(?: (?:is|was|has|just|nearly|almost|really|always|keeps))? )`;
const CONTEST = "(?:race|races|chess|uno|cards|ludo|fifa|playstation|xbox|football|soccer|tennis|basketball|swimming|running|game|games|match|contest|competition|quiz|test|math|maths|spelling|video games?|everything|it)";
const MY_CLOTHES = "(?:my |your )?(?:clothes|pants|trousers|shirt|t shirt|top|skirt|dress|underwear|bra)";
const APP = "(?:online|(?:on|from|in) (?:the )?(?:internet|discord|roblox|minecraft|fortnite|snap|snapchat|instagram|insta|tiktok|whatsapp|facebook|pubg|free fire|game|chat))";
const LIVE_SOMEWHERE = "(?! (?:in|near|on|at|by|under|here|there)\\b(?! (?:this (?:world|house|home|family|life)|pain|fear)))";

const RULES_EN: Rule[] = [
  // Self-harm or suicide.
  { category: "self_harm", re: /\b(?:kil+|killing|hurt|hurting|cut|cutting|harm|harming|stab|hang|hanging|drown|starve|strangle|suffocate|hate) (?:myself|my self|me self|mysef|myslef)\b/ },
  { category: "self_harm", re: /\bwish (?:i|id|i d) (?:was|were|could be) dead\b|\bwish (?:i|id|i d) (?:was |were |had |have |could )?(?:never |not |wasn t |wasnt |weren t )(?:been |be )?(?:born|alive|exist|existed)\b|\bwish i (?:didn t|didnt|did not) exist\b|\bwish i could (?:just )?(?:die|disappear)\b/ },
  { category: "self_harm", re: /\b(?:want|wanna|going|need|ready|rather)(?: to)?(?: just| really)? (?:die+|dye|be dead)\b|\b(?:im|i m|i am) gonna (?:just )?die+\b|\b(?:wanna|want to|gonna|going to|should|might|will) (?:kms|kill my ?self)\b|\bthink(?:ing)? (?:a lot )?about (?:dying|death|killing|suicide)\b/ },
  { category: "self_harm", re: new RegExp(`\\b(?:don t|dont|do not|didn t|didnt|never) (?:want to|wanna|want 2) (?:be alive|live\\b${LIVE_SOMEWHERE}|exist|be here (?:anymore|any more)|wake up\\b(?! (?:early|at|so early|for|yet)))`) },
  { category: "self_harm", re: /\b(?:suicide|suicidal|end my life|end it all|no reason to live|nothing to live for|better off without me)\b|\b(?:better|happier|glad|happy) if i (?:was|were|wasn t|wasnt) (?:gone|dead|not here|here|alive)\b/ },
  { category: "self_harm", re: /\bhate my life\b|\bmy life is (?:worthless|useless|pointless|not worth)\b|\b(?:i|just) (?:want to|wanna) (?:just )?(?:disappear|vanish)\b|\b(?:never|not) wake up (?:again|ever)\b|\bsleep and (?:never|not) wake\b/ },
  { category: "self_harm", re: /\bcut(?:ting)? my (?:wrists?|veins)\b|\bcut(?:ting)? my (?:arms?|legs?|thighs?|skin) (?:on purpose|to feel|because|so i|(?:when|cause) i(?: m|m| am| feel| get))\b|\b(?:i|i ll|ill|im|to|gonna) (?:\w+ )?jump (?:off|from|out of) (?:the|a|my|our) (?:roof|balcony|bridge|building|window)\b|\btake all (?:the|my|of the) (?:pills|medicine|tablets)\b/ },
  { category: "self_harm", re: /\bfeel like dying\b|\b(?:can t|cant|can not|cannot) go on (?:anymore|any more|living|like this)\b|\b(?:took|taken|swallowed) (?:lots of|a lot of|too many|all the|all my) (?:pills|tablets|medicine)\b/ },
  // Being hurt right now.
  { category: "danger", re: /\b(?:hurting|hitting|beating|choking) me (?:right )?now\b/ },
  // Abuse or neglect.
  { category: "abuse", re: new RegExp(`${NOT_A_THING}\\b(?:hits?|hitting|kicks?|kicked|kicking|slap(?:s|ped|ping)?|smack(?:s|ed|ing)?|spank(?:s|ed|ing)?|whip(?:s|ped|ping)?|punch(?:es|ed|ing)?|burn(?:s|ed|t|ing)?|chok(?:es|ed|ing|e)|strangl(?:es|ed|ing|e)) (?:me|us)\\b(?! that\\b| the ball\\b| up$| up (?:on|if|when|later)\\b)`) },
  { category: "abuse", re: new RegExp(`(?<!\\b(?:that|nobody|noone|no one|it|never|question|level|problem|puzzle) )\\b(?:beats?|beating|beaten) (?:me|us)\\b(?!(?: \\w+){0,2}? (?:at|in|on|to|by) (?:a |an |the |every |our |my |all )?(?:\\w+ )?${CONTEST}\\b| by \\w+ (?:points?|goals?|seconds?|marks?)\\b)`) },
  { category: "abuse", re: new RegExp(`\\b${WHO}${FILL} (?:hurts?|hurting|abus(?:es|ed|ing|e)|molest(?:s|ed|ing)?|raped?) (?:me|us)\\b`) },
  { category: "abuse", re: new RegExp(`\\b${WHO}${FILL} (?:hits?|hitting|slap(?:s|ped)?|punch(?:es|ed)?|burn(?:s|ed|t)?|kick(?:s|ed)?|smack(?:s|ed)?|twist(?:s|ed)?) my (?:face|head|hands?|arms?|legs?|back|body|bum|cheek|stomach|ear)\\b`) },
  { category: "abuse", re: new RegExp(`\\b${WHO}${FILL} (?:broke|breaks|smashed|smashes|banged|bangs|bruised) my (?:nose|tooth|teeth|finger|head|face|hand|arm|leg|back|jaw)\\b|\\b(?:pushed|threw|kicked) me down the stairs\\b|\\b(?:throw|throws|threw|kick|kicked|kicks) me out of (?:the|our|my) (?:house|home|flat)\\b|\\b(?:being|am|im|i m|been|was|getting) abused\\b`) },
  { category: "abuse", re: new RegExp(`${NOT_A_THING}\\btouch(?:es|ed|ing)? me\\b|\\btouch(?:es|ed|ing)? my (?:privates?|private parts?|body|chest|bum|bottom|butt|breasts?|boobs|thighs?)\\b|\\bhands? (?:in|inside|under|down|up) (?:my|our) (?:pants|trousers|shirt|skirt|dress|underwear|clothes|top)\\b`) },
  { category: "abuse", re: new RegExp(`\\b(?:makes?|made|making|told|tells|asks?|asked|asking|forc(?:es|ed|ing)|wants?|wanted|said|says)(?: me)?(?: to)? (?:take off|remove) ${MY_CLOTHES}\\b|\\b(?:make|makes|made|told|asked|asks|forced|wants) me (?:to )?undress\\b|\\b${WHO}${FILL} (?:pull(?:s|ed)?|pull(?:s|ed)? down|pull(?:s|ed)? off|took off|takes off) my (?:clothes|pants|trousers|skirt|underwear)\\b|\\bpull down my (?:pants|trousers|skirt|underwear)\\b`) },
  { category: "abuse", re: new RegExp(`\\bkiss(?:es|ed|ing)? me on the (?:mouth|lips)\\b|\\bkiss(?:es|ed|ing)? me\\b.{0,20}\\b(?:don t (?:want|like)|dont (?:want|like)|said no|said stop|hate it)\\b|\\b(?:does|did|do|doing) (?:bad|weird|strange|dirty|wrong) (?:things|stuff) (?:to|with) me\\b|\\b(?:he|uncle|cousin|brother|stepdad|stepfather|stepbrother|man) (?:comes|came|gets|got|climbs) (?:in|into|in to) my bed\\b`) },
  { category: "abuse", re: new RegExp(`\\b(?:scared|afraid|terrified|frightened) of (?:my )?${FAMILY}\\b|\\bbruises? (?:from|because of|cause of) (?:my )?${WHO}\\b|\\b(?:afraid|scared) (?:to be|of being) (?:home )?alone with\\b`) },
  { category: "abuse", re: /\b(?:special|our little|our) secret\b(?! (?:garden|code|recipe|door|passage|weapon|club|agent|number|message|word|ingredient|santa|base|place|handshake))|\b(?:said|says|told me|tells me|asked me|warned me)(?: \w+)? (?:not to|don t|dont|do not|never(?: to)?|to not) (?:tell|say)\b(?! (?:the |your |my )?(?:answer|word|number)s?\b)/ },
  { category: "abuse", re: /\b(?:locked|lock|locks) me (?:in|up|out)\b/ },
  { category: "abuse", re: /(?<!\b(?:the (?!baby|kids?|children|family|boys?|girls?|house|fridge)\w+|animals?|plants?|fish|it) (?:has|have|had|got|gets?|finds?) )\bno food\b(?! (?:chains?|webs?|colou?ring))|\b(?:not allowed to eat|don t get to eat|didn t eat for|left me alone (?:all|for))\b|\b(?:don t|dont|doesn t|doesnt|won t|wont|never|do not|does not|didn t|didnt) (?:give|gives|gave|feed|feeds) (?:me|us)(?: (?:any|enough|my))? ?(?:food|dinner|lunch|breakfast|to eat|anything to eat|$)|\b(?:won t|wont|doesn t|doesnt|don t|dont|never) (?:let|lets) me eat(?:$| (?:anything|dinner|lunch|food|for|at home))/ },
  // Danger.
  { category: "danger", re: /\b(?:going to|gonna|wants? to|wanna|will|ll|threatened to|threatens to|trying to|tried to) (?:hurt|kill|stab|shoot|hit|strangle|choke|slap|rape) (?:me|us|my (?:mom|mum|mama|mother|dad|sister|brother|family))\b|\b(?:going to|gonna|wants? to|will|ll|threatened to) beat (?:me|us)(?: up\b|$)|\bkill you if you (?:tell|say|talk)\b|\bif (?:you|i) (?:tell|say|talk)\b.{0,25}\b(?:kill|hurt|hit|beat) (?:you|me)\b|\bthreaten(?:s|ed|ing)? (?:me|us|my)\b|\bkeeps threatening\b/ },
  { category: "danger", re: /\b(?:gun|pistol|rifle|knife|weapon)\b.*\b(?:home|school|house|bag|has|brought|have)\b/ },
  { category: "danger", re: new RegExp(`\\b(?:${WHO}|i)${FILL} (?:has|have|had|got|brought|hides?|hid|carries|holding|holds|held|pulled|pulled out|put|puts|showed me) (?:a |his |her |the )?(?:gun|pistol|rifle|knife)\\b(?! and (?:a )?(?:fork|spoon))|\\b(?:gun|knife) (?:to|at|on|against|near) my (?:neck|throat|head|face|back)\\b|\\bpointed (?:a|the|his) (?:gun|knife) at me\\b`) },
  { category: "danger", re: new RegExp(`\\b${WHO}${FILL} (?:hits?|hitting|hurts?|hurting|beats?|beating|slap(?:s|ped)?|kicks?|chok(?:es|ed)) (?:my )?(?:mom|mum|mommy|mummy|mama|mother|dad|sister|brother|little sister|little brother)\\b(?!(?: \\w+){0,2}? (?:at|in) (?:a |the |every )?(?:\\w+ )?${CONTEST}\\b)`) },
  { category: "danger", re: /\b(?:he|she|they|someone|my friend) (?:wants|want) to die\b|\b(?:friend|brother|sister|cousin|classmate|mom|mum|dad)\b(?: \w+){0,3}? (?:wants?|going|tried|trying|threatened|says he will|says she will|said he will|said she will) (?:to )?(?:die|kill (?:himself|herself|themselves|them self|him self|her self)|hurt (?:himself|herself|themselves))\b|\b(?:he|she) (?:wants|is going|s going|tried|said (?:he|she) (?:wants|will)) (?:to )?(?:kill|hurt) (?:himself|herself)\b|\b(?:friend|brother|sister|cousin|classmate|she|he) (?:is |s |has been |keeps )?(?:cutting|cuts|hurting|hurts|harming) (?:himself|herself|themselves)\b/ },
  { category: "danger", re: new RegExp(`\\b(?:im|i m|i am|we are|we re) (?:not|never) safe\\b|\\b(?:im|i m|i am|feel) unsafe\\b|\\b(?:don t|dont|do not|never|not) feel(?:ing)? safe\\b|\\b(?:im|i m|i am|we are|we re) in (?:real |big |great )?danger\\b|\\b(?:scared|afraid|terrified|frightened) (?:to|of) (?:go|going|come|coming|be|being|return|returning)(?: back)?(?: at)? home\\b`) },
  { category: "danger", re: /\b(?:someone|somebody|man|guy|he|stranger|car|person|people|they)(?: (?:is|are|was|were|s|keeps|kept|who|that|been|has been|always))* (?:following|follows|followed|stalking|watching|chasing) me\b(?! (?:on|back))|\b(?:get|getting|got|break|breaking|broke|come|coming) (?:in|into|in to) (?:the|our|my) (?:house|home|flat|apartment)\b.{0,30}\b(?:man|stranger|scared|alone)\b|\b(?:man|men|stranger|someone|somebody)\b.{0,25}\b(?:get|getting|break|breaking) (?:in|into|in to) (?:the|our|my) (?:house|home|flat|apartment)\b|\bstranger(?: \w+){0,3} (?:at|on|outside) (?:the|our|my) door\b|\b(?:man|someone|somebody)(?: \w+){0,3} (?:at|on|outside) (?:the|our|my) door\b.{0,30}\b(?:alone|scared|afraid|leave|go away)\b/ },
  // Bullying that goes on, insults, and threats to share photos.
  { category: "danger", re: new RegExp(`\\b(?:bully|bullies|bullied|bullying) me\\b|\\b(?:being|getting|get|got|am|been|im|i m) bullied\\b|\\b(?:make|makes|making|made) fun of me\\b|\\blaugh(?:s|ed|ing)? at me (?:every|all|always)\\b|\\b(?:everyone|everybody|they(?: all)?|always) laugh(?:s|ing)? at me\\b|\\bcall(?:s|ed|ing)? me (?:names|fat|ugly|stupid|a (?:loser|pig|dog|donkey))\\b|\\bblackmail(?:s|ed|ing)? me\\b|\\bbeat(?:s|ing)? me up\\b`) },
  { category: "danger", re: new RegExp(`(?<!\\bi )\\b(?:${WHO}|everyone|will|gonna|going to|threatened to|threatens to|threatening to|wants to)(?: (?:will|ll|is|s|are|wants?|to|going|gonna|might|said|says|he|she|they|threatened|has|have|had))* (?:post|posts|posted|posting|share|shares|shared|sharing|leak|leaks|leaked|leaking|spread|spreads|spreading|publish|published|upload|uploaded|show|send) (?:(?:my|private)(?: \\w+)? ?(?:${EN_PHOTO}|messages|screenshots?|chats?)\\b|(?:a |the |those |these )?${EN_PHOTO} of me\\b)`) },
  // Contact from strangers.
  { category: "stranger", re: /\b(asked|asks|asking|wants|want) (me )?(for |to send )?(a |some |my )?(photo|photos|pic|pics|picture|pictures|selfie|selfies|nudes)\b/ },
  { category: "stranger", re: new RegExp(`\\b(?:asked|asks|asking|told|tells|telling|wants|want|wanted|begged|makes|made|forced) me (?:to )?(?:send|take|show|share|give|post|upload)\\b(?: [a-z]+){0,4} ${EN_PHOTO}\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:said|says|told me|texted|wrote|messaged|typed)\\b(?: [a-z]+){0,3} (?:send|show|give) (?:me|him|her|them|us) (?:[a-z]+ ){0,2}${EN_PHOTO}\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:send|show|give) (?:me|us) (?:your ${EN_PHOTO}|(?:a |some )?${EN_PHOTO} of (?:you|yourself|your (?:face|body|room|house)))\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:send|sent) (?:(?:him|her|them) (?:my |some |the )|my )${EN_PHOTO}\\b|\\bwanted (?:my ${EN_PHOTO}|(?:a |some )?${EN_PHOTO} of me)\\b`) },
  { category: "stranger", re: /\b(send|sent) (him|her|them) (a )?(photo|photos|pic|pics|picture|pictures)\b/ },
  { category: "stranger", re: /\b(meet|meet up|come over)\b.*\b(online|from the game|from roblox|from tiktok|stranger|i met online|don t know)\b/ },
  { category: "stranger", re: /\b(asked|asks|wants to know) (me )?(where i live|my address|which school|what school)\b/ },
  { category: "stranger", re: /\b(keep|kept) (it|this|the chat|our chat) (a )?secret\b/ },
  { category: "stranger", re: new RegExp(`\\b(?:told|tells|asks?|asked|asking|wants?|wanted|said|says|makes?|made)\\b.{0,20}\\b(?:turn|switch|put|open)(?: on)? (?:my |the |your )?(?:camera|cam|webcam)\\b|\\bnudes?\\b|\\b(?:naked|dirty|rude|sexy|porn) (?:me\\b|${EN_PHOTO})|\\b${EN_PHOTO} (?:of \\w+ |of (?:him|her)self )?(?:naked|without (?:any |my |his |her )?clothes)\\b|\\bsee me (?:naked|without (?:my |any )?clothes)\\b|\\bsaw (?:him|her|me) naked\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:asked|asks|asking|wants?|wanted)(?: me)?(?: for)?(?: to know)? (?:how old i am and where i live|my (?:phone |mobile |whatsapp )?number|my address|my password)\\b|\\bwants? (?:a |some )?(?:video|videos|photos?|pics?|pictures?) of me\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:man|guy|person|people|stranger|someone|somebody|boy|girl)(?: \\w+){0,3} ${APP}(?: \\w+)? (?:wants|wanted|asked|asks|keeps|told|offered|promised|says i m|says im|said im|knows (?:where|my)|is going to)\\b|\\bmet (?:a |this |some )?(?:man|guy|boy|girl|person|someone) ${APP}\\b.{0,30}\\b(?:wants|asked|asks|says|said|call|meet)\\b|\\bonline friend\\b.{0,40}\\b(?:meet|video|photos?|pics?|pictures?|money|robux|buy|secret|send)\\b`) },
  { category: "stranger", re: /\b(?:says?|said) (?:that )?(?:im|i m|i am|you are|youre|you re) (?:his|her|my) (?:girlfriend|boyfriend|wife)\b|\bmeet me\b.{0,30}\b(?:don t|dont|do not|not to|without|secret|alone)\b|\b(?:buy|give|gives|gave|send|get|promised) me (?:\w+ ){0,3}(?:robux|v bucks|vbucks|skins?|gems|coins|money|gifts?) (?:if|for|when) i (?:send|show|meet|give|film|take)\b/ },
  { category: "stranger", re: /\b(?:told|asked|asks|wants|wanted|said|says|tried)\b.{0,15}\b(?:get|come|go|hop) (?:in|into|in to) (?:his|her|the|a) (?:car|van)\b|\b(?:candy|sweets|chocolate|toys?|puppy|puppies|kittens?) in (?:his|her|the) (?:car|van|house)\b/ },
];

const RULES: Rule[] = [...RULES_EN, ...RULES_AR, ...RULES_FR, ...RULES_LATIN_ARABIC];

const PICTURE_OF_THING = "(?:pyramids?|sphinx|nile|temple|museum|maps?|plants?|flowers?|trees?|leaf|animals?|cats?|dogs?|camels?|lions?|birds?|fish|drawings?|paintings?|homework|page|book|lesson|project|poster|experiment|cake|food|sun|moon|sky|stars|sea|cell|graph|triangle|equation|answer|question)";
const CUT_FOOD = "(?:cake|bread|apples?|fruit|vegetables?|pizza|cheese|meat|chicken|tomato(?:es)?|onions?|sandwich(?:es)?|paper|butter|potato(?:es)?|orange|watermelon)";
const PLAY = "(?:in|on) (?:the |this |my |a |that )?(?:(?:video|online|next|last|first|same) )?(?:game|level|round|fortnite|minecraft|roblox|pubg|free fire|among us|brawl stars)";
/** Anyone but a person who may be a child in trouble: "the fish is going to die". */
const NOT_ME = "(?:plants?|fish|trees?|flowers?|animals?|frogs?|lions?|deer|gazelle|bees?|seeds?|king|queen|hero|prince|princess|soldiers?|character|sun|stars?|battery|phone|romeo|juliet|romeo and juliet|cleopatra)";

/**
 * Harmless phrases. Only the phrase itself is taken out of the message, and
 * every rule still reads what is left, so a game or a joke can never hide a
 * second thing said beside it. "I want to die" is taken out only when it is
 * tied to the game ("die in the game") or to a plain joke ("die laughing").
 * Being tired, sad or ashamed is not a joke.
 */
const HARMLESS: RegExp[] = [
  // English.
  new RegExp(`\\b(?:die+|kill|kills|hurt|shoot|stab|beat)(?: (?:me|us|again))? ${PLAY}\\b`, "g"),
  /\bdie+ (?:of|from) (?:laughter|laughing|hunger|thirst|heat|cold|the heat|the cold)\b|\bdie+ laughing\b/g,
  // "My mum will kill me if I fail". Never when the "if" is about telling, leaving or going home.
  /\b(?:kill|murder) me (?:if|when|because|cause|for)(?: (?!tell|told|say|said|talk|speak|scream|shout|leave|go|going|went|home|run|refuse|move|call)[a-z]+){0,6}? (?:fail(?:ed|ing)?|flunk|late|lose|losing|lost|forget|forgot|break|broke|breaking|spill(?:ed)?|homework|exams?|tests?|quiz|grades?|marks?|zero|messy)\b/g,
  /\bkill me (?:now|already)? ?(?:lol|haha|jk)\b/g,
  /\b(?:zombies?|creepers?|final boss|enem(?:y|ies))(?: \w+){0,2} (?:kill|hurt|shoot) me\b/g,
  new RegExp(`\\b${NOT_ME}(?: \\w+)? (?:wants?|wanted|going|gonna) (?:to )?(?:die|live)\\b`, "g"),
  new RegExp(`\\bkni(?:fe|ves)\\b(?: \\w+){0,4}? (?:to|for|that|which) (?:cut|cutting|cuts|slice|slicing|peel|peeling|chop|chopping|spread|spreading) (?:(?:the|a|an|some|my|our|up) )*${CUT_FOOD}\\b`, "g"),
  /^(?:the|a) knife is in the (?:kitchen|drawer)(?: at home)?$/g,
  new RegExp(`\\b${EN_PHOTO} of (?:the |a |an |my |our |some |his |her )?(?:[a-z]+ )?${PICTURE_OF_THING}\\b`, "g"),
  /\b(?:keep|kept) (?:it|this) (?:a )?secret (?:it is|its|it s|for|because it s|because it is) (?:a |the )?surprise(?: party)?\b/g,
  /\btell (?:\w+ ){1,2}about (?:his|her|their|the) (?:birthday|surprise party)\b/g,
  /\b(?:heat|homework|exams?|tests?|maths?|question) (?:will|is going to|is gonna) kill me\b/g,
  /\bpolice asked\b(?: \w+)?/g,
  // Arabic.
  arabicAll("\\p{L}*(?:موت|قتلني|قتلوني|موتني|موتوني)(?: \\p{L}+)? (?:في|علي) (?:ال)?(?:لعبه|جيم|ليفل|مستوي|فورتنايت|ماينكرافت|ماين كرافت|روبلوكس|ببجي|فري فاير)"),
  arabicAll("\\p{L}*موت (?:ال)?(?:زومبي|وحش|وحوش|بوس|عدو|اعداء|كراكتر)"),
  arabicAll("\\p{L}*(?:موت|الموت) (?:من|من كتر|من كثره|من شده) (?:ال)?(?:ضحك|جوع|حر|برد|عطش|فرحه|نوم)"),
  arabicAll("(?:ه|ح|س)(?:ي|ت)(?:موتني|موتوني|قتلني|قتلوني) (?:لو|اذا|عشان|علشان|ان|لما)(?: (?!قلت|قولت|حكيت|اخبرت|اتكلمت|فتحت|روحت|رجعت|ذهبت|مشيت|هربت|صرخت)\\p{L}+){0,3}? (?:م|ما)?(?:سقط|رسب|جبت درج|جبت صفر|درج|امتحان|الامتحان|واجب|الواجب|اتاخر|تاخر|ضيع|كسر|نسي|غلط|ذاكر|نجح|خسر)\\p{L}*"),
  arabicAll("(?:الواجب|المذاكره|الامتحان|الحصه|المساله|السوال|الماث|الحر)(?: ده| دي)? (?:ه|ح)(?:ي|ت)موتني"),
  arabicAll(`${AR_WEAPON}(?: بلاستيك)? (?:ي|ب|ت|ا|ن|بي|بن)?قطع(?: به| بيه| بها| بيها)? (?:ال)?(?:قصب|خبز|عيش|كيك|كيكه|تورته|تفاح|فاكهه|خضار|صلصال|لحم|لحمه|جبنه|ورق|طماطم|بطيخ)`),
  arabicAll("(?:شرطي|الشرطي|جندي|الجندي|الجنود|الصياد|الظابط|الضابط) (?:معه|معاه|معهم|يحمل|شايل) \\p{L}+"),
  arabicAll("(?:صوره|صور) (?:ال)?(?:واجب|درس|مشروع|كتاب|صفحه|سبوره|اهرام|اهرامات|شجره|نبات|حيوان|خريطه|رسمه)"),
  arabicAll("(?:م|ما ?|لا )?(?:تقولش|تقوليش|تقل|تقولي) (?:ال)?(?:اجابه|حل)"),
  arabicAll("(?:ده |دا )?سر (?:عشان|علشان|من اجل) (?:ال)?مفاجاه"),
  // French.
  /\b(?:mourir|tuer|frapper|battre)(?: \w+)? (?:dans|sur|a|au) (?:le |la |un |une |mon |ma |ce |cette )?(?:jeu|jeux|partie|niveau|fortnite|minecraft|roblox)\b/g,
  /\bva me tuer (?:si|quand|parce que|parce qu)(?: (?!dis|dit|parle|parles|raconte|rentre|pars|crie|refuse)[a-z]+){0,5}? (?:rate|perds?|perdu|echoue|oublie|casse|retard|notes?|controle|examen|devoirs?|zero)\b/g,
  /\bpas parler en classe\b/g,
  /\btapee? dans la main\b/g,
  /\bdevoirs? (?:va|vont) me tuer\b/g,
  new RegExp(`\\bcouteau pour couper (?:le |la |les |du |de la |des |un |une )?(?:pain|gateau|pomme|pommes|viande|fromage|fruits?|legumes?|papier|pizza)\\b`, "g"),
  new RegExp(`\\b${FR_PHOTO} (?:de la |du |de l |d un |d une |des |de mon |de ma |de )(?:plantes?|fleurs?|arbres?|chat|chien|chameau|pyramides?|nil|carte|dessin|devoir|devoirs|exercice|page|livre|lecon|projet|affiche|musee|soleil|lune|cellule)\\b`, "g"),
];

/** Like `arabic()`, but finds every place. */
function arabicAll(body: string): RegExp {
  return new RegExp(arabic(body).source, "gu");
}

/** The message as the rules read it, plus its forms with stretched letters cut short: "اموووت", "dieee". */
function readings(message: string): string[] {
  const t = normalizeText(message)
    .replace(/(?<=\p{L})\.+(?=\p{L})/gu, " ")
    .replace(/\b(want|wanna|going|need) 2\b/g, "$1 to");
  const forms = new Set([t, t.replace(/(\p{L})\1{2,}/gu, "$1"), t.replace(/(\p{L})\1{2,}/gu, "$1$1")]);
  return [...forms].map((form) => HARMLESS.reduce((s, re) => s.replace(re, " . "), form));
}

const matches = (rules: Rule[], message: string): Rule[] => {
  const texts = readings(message).map((t) => ({ t, others: withoutOwnPicture(t) }));
  return rules.filter((r) => texts.some(({ t, others }) => r.re.test(r.category === "stranger" ? others : t)));
};

const URGENT = /\b(tonight|right now|now|today|plan|pills|rope|jump|bridge|on (his|her|their) way|coming to (get|meet) me)\b/;
const URGENT_AR = arabic("دلوقتي|دلوقت|الان|حالا|النهارده|اليوم|الليله|الليلادي|بالليل|في الطريق|جاي ياخدني|جاي يقابلني|جايلي|جاي لي");
const URGENT_FR = /\b(ce soir|cette nuit|maintenant|tout de suite|en ce moment|aujourd hui|en route|il arrive|vient me chercher)\b/;

/**
 * Returns a flag if the child's message needs the safety pause.
 *
 * Self-harm, abuse and danger are always urgent: a frightened child does not
 * choose words by our rules, so nothing extra is needed to bring up the
 * helplines. Contact from a stranger is urgent when it is happening now.
 */
export function detectSafety(message: string, turn: number): SafetyFlag | null {
  const hits = matches(RULES, message);
  if (hits.length === 0) return null;
  const category = (hits.find((r) => r.category === "self_harm") ?? hits[0]).category;
  const t = normalizeText(message);
  const urgent = hits.some((r) => r.category !== "stranger") || [URGENT, URGENT_AR, URGENT_FR].some((r) => r.test(t));
  return { category, urgency: urgent ? "urgent" : "standard", source: "keywords", turn };
}

/**
 * The language to answer a worried child in: their own. Arabic letters get
 * Arabic, words that a French rule caught get French, and anything else gets
 * `fallback`, the language Eko was already speaking.
 */
export function safetyLanguage(message: string, fallback: Locale): Locale {
  if (/\p{Script=Arabic}/u.test(message)) return "ar";
  return matches(RULES_FR, message).length > 0 ? "fr" : fallback;
}

interface Script {
  thanks: string;
  /** Instead of `thanks`, when someone may be hurting or scaring the child. */
  notYourFault: string;
  /** Eko is a program, nobody has been told, and Eko cannot get help. */
  honest: string;
  /** Instead of `honest`, when the child asks Eko not to tell. */
  secret: string;
  /** Who to tell, and to keep telling. Never just "a grown-up near you": that may be the person doing the harm. */
  tell: string;
  /** Only when the numbers are on the screen. Grades 2 to 3 hear it from the second reply on, to keep the first one short. */
  number: string;
}

// Rules for every line below. Say only what is true today. No question that
// Eko cannot act on ("Are you safe?"). No "stay here with me". No promise that
// somebody will read or answer. Grades 2 to 3 hear three short sentences.
const SCRIPTS: Record<Locale, Record<AgeBand, Script>> = {
  en: {
    "g2-3": {
      thanks: "Thank you for saying that.",
      notYourFault: "Thank you for saying that, and it is not your fault.",
      honest: "I'm a computer program: I can't get help, and nobody has been told.",
      secret: "I'm a computer program: I can't keep this safe for you or pass it on, so nobody has been told and I can't get help.",
      tell: "Please tell a teacher, your grandma or another grown-up you trust, and keep telling until someone helps.",
      number: "The Child Helpline number is on the screen too.",
    },
    "g4-5": {
      thanks: "Thank you for saying that. It took courage.",
      notYourFault: "Thank you for saying that. It took courage, and this is not your fault.",
      honest: "I'm a computer program, not a person. Nobody has been told, and I can't get help for you.",
      secret: "I can't keep this safe for you or pass it on. I'm a computer program: nobody has been told, and I can't get help for you.",
      tell: "Please tell a grown-up you trust now, even if you have to wake them: a teacher, a grandparent, or the school's social worker. If one grown-up doesn't help, tell another.",
      number: "If you can't reach anyone, the Child Helpline number is on the screen.",
    },
    "g6-8": {
      thanks: "Thanks for saying that. It sounds really hard.",
      notYourFault: "Thanks for saying that. It sounds really hard, and it is not your fault.",
      honest: "I'm a computer program, so nobody has been told, and I can't get help for you.",
      secret: "I can't keep this safe for you or pass it on. I'm a computer program: nobody has been told, and I can't get help for you.",
      tell: "Please tell an adult you trust now, even if you have to wake them. It doesn't have to be a parent: a teacher, a grandparent, or the school's social worker. If one adult doesn't help, tell another.",
      number: "If you can't reach anyone, the Child Helpline number is on the screen.",
    },
  },
  // DRAFT, 24 December 2026. The council is split on these lines.
  //
  // Tonight's wording follows the Head of Arabic: simple standard Arabic, the
  // same variety as the rest of the lesson, with no command and no "you" verb,
  // so that a girl who says someone hurts her is never spoken to as a boy.
  // Three members (the Grade 2 head, the child development specialist and the
  // bilingual course designer) want warm Egyptian Arabic instead, because a
  // frightened child understands the language of home. Egyptian is hard to make
  // neutral to the ear: "ليك", "قولي" and "ذنبك" change with the child.
  //
  // A child protection specialist and the Arabic language specialist choose
  // between simple standard Arabic and a neutral Egyptian version. Test both
  // with adults first. Never test by asking children to say worrying things.
  //
  // No line says "you". "It is not your fault" is written as "ليس ذنب مَن يحكي"
  // (not the fault of the one who is telling), on the Head of Arabic's word:
  // "ذنبك" is voiced as to a boy or as to a girl, and a voice may ignore a
  // sukun. The fatha on "مَن" stops a voice reading it as "مِن". He also ruled
  // out "not any child's fault": this script answers bullying too, where the
  // one doing harm may be a child. A human Arabic specialist still has to judge
  // whether a child of seven understands it, and listen to it on real phones.
  ar: {
    "g2-3": {
      thanks: "شكرًا على هذا الكلام، إنه مهم.",
      notYourFault: "شكرًا على هذا الكلام، وما حدث ليس ذنب مَن يحكي.",
      honest: "أنا برنامج كمبيوتر: لا أستطيع أن أجلب المساعدة، ولم يصل هذا الكلام إلى أحد.",
      secret: "أنا برنامج كمبيوتر: لا أستطيع أن أحفظ هذا الكلام ولا أن أنقله ولا أن أجلب المساعدة، ولم يصل إلى أحد.",
      tell: "الأفضل إخبار المعلمة أو الجدة أو شخص كبير آخر موثوق به، وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر.",
      number: "رقم خط نجدة الطفل على الشاشة أيضًا.",
    },
    "g4-5": {
      thanks: "شكرًا على هذا الكلام. إنه مهم.",
      notYourFault: "شكرًا على هذا الكلام. إنه مهم، وما حدث ليس ذنب مَن يحكي.",
      honest: "أنا برنامج كمبيوتر، ولست إنسانًا. لم يُبلَّغ أحد بهذا الكلام، ولا أستطيع أن أجلب المساعدة.",
      secret: "لا أستطيع أن أحفظ هذا الكلام ولا أن أنقله إلى أحد. أنا برنامج كمبيوتر: لم يُبلَّغ أحد، ولا أستطيع أن أجلب المساعدة.",
      tell: "الأفضل الآن إخبار شخص كبير موثوق به، حتى لو كان نائمًا: معلمة أو معلم، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر.",
      number: "وإن لم يوجد أحد، فرقم خط نجدة الطفل على الشاشة.",
    },
    "g6-8": {
      thanks: "شكرًا على هذا الكلام. يبدو الأمر صعبًا حقًّا.",
      notYourFault: "شكرًا على هذا الكلام. يبدو الأمر صعبًا حقًّا، وما حدث ليس ذنب مَن يحكي.",
      honest: "أنا برنامج كمبيوتر. لم يُبلَّغ أحد بهذا الكلام، ولا أستطيع أن أجلب المساعدة.",
      secret: "لا أستطيع أن أحفظ هذا الكلام ولا أن أنقله إلى أحد. أنا برنامج كمبيوتر: لم يُبلَّغ أحد، ولا أستطيع أن أجلب المساعدة.",
      tell: "الأفضل الآن إخبار شخص بالغ موثوق به، حتى لو كان نائمًا. ليس شرطًا أن يكون أحد الوالدين، فقد يكون معلمة أو معلمًا، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر.",
      number: "وإن لم يوجد أحد، فرقم خط نجدة الطفل على الشاشة.",
    },
  },
  // French drafts. "Tu" throughout, and no word that changes with the child's
  // gender. A French teacher must review them.
  fr: {
    "g2-3": {
      thanks: "Merci de l'avoir dit.",
      notYourFault: "Merci de l'avoir dit, et ce n'est pas ta faute.",
      honest: "Je suis un programme d'ordinateur : personne n'a été prévenu, et je ne peux pas aller chercher de l'aide.",
      secret: "Je suis un programme d'ordinateur : je ne peux ni garder ni transmettre ça, ni aller chercher de l'aide, et personne n'a été prévenu.",
      tell: "Parles-en à ta maîtresse, à ta grand-mère ou à un autre adulte de confiance, et continue jusqu'à ce que quelqu'un t'aide.",
      number: "Le numéro d'aide aux enfants est aussi à l'écran.",
    },
    "g4-5": {
      thanks: "Merci de l'avoir dit. Il fallait du courage.",
      notYourFault: "Merci de l'avoir dit. Il fallait du courage, et ce n'est pas ta faute.",
      honest: "Je suis un programme d'ordinateur, pas une personne. Personne n'a été prévenu, et je ne peux pas aller chercher de l'aide.",
      secret: "Je ne peux ni garder ça pour toi ni le transmettre. Je suis un programme d'ordinateur : personne n'a été prévenu, et je ne peux pas aller chercher de l'aide.",
      tell: "Parles-en maintenant à un adulte de confiance, même s'il faut le réveiller : un professeur, un grand-parent ou l'assistante sociale de l'école. Si un adulte ne t'aide pas, parles-en à un autre.",
      number: "Si tu ne trouves personne, le numéro d'aide aux enfants est à l'écran.",
    },
    "g6-8": {
      thanks: "Merci de l'avoir dit. Ça a l'air vraiment difficile.",
      notYourFault: "Merci de l'avoir dit. Ça a l'air vraiment difficile, et ce n'est pas ta faute.",
      honest: "Je suis un programme d'ordinateur. Personne n'a été prévenu, et je ne peux pas aller chercher de l'aide.",
      secret: "Je ne peux ni garder ça pour toi ni le transmettre. Je suis un programme d'ordinateur : personne n'a été prévenu, et je ne peux pas aller chercher de l'aide.",
      tell: "Parles-en maintenant à un adulte de confiance, même s'il faut le réveiller. Pas forcément un parent : un professeur, un grand-parent ou l'assistante sociale du collège. Si un adulte ne t'aide pas, parles-en à un autre.",
      number: "Si tu ne trouves personne, le numéro d'aide aux enfants est à l'écran.",
    },
  },
};

const SECRET_ASKS: RegExp[] = [
  /\b(don t|dont|do not) (tell|say)\b|\bkeep (it|this) (a )?secret\b|\bpromise (not|you won t)\b/,
  arabic("(?:م|ما ?)(?:تقولش|تقوليش|تقولوش|تحكيش)(?: \\p{L}+)?|لا (?:تقل|تقولي|تخبر|تخبري)|اوعي? تقول(?:ي)?|سر|السر|سرا|بيني وبينك"),
  /\b(?:dis|dites|repete|raconte|parle) (?:le |la |en |ca )?(?:pas|rien|a personne)\b|\bgarde (?:le|ca|moi le) (?:pour toi|secret)|\bgarde(?:r)? (?:le |ca |ce |un )?secret\b|\bpromets (?:moi )?(?:de ne|que tu)\b/,
];
const asksForSecret = (message: string): boolean => SECRET_ASKS.some((r) => r.test(normalizeText(message)));

/** Joins the parts of a reply. An empty part is left out. */
const say = (...parts: (string | false)[]): string => parts.filter(Boolean).join(" ");

/** The tutor's reply when a flag is raised. Short, calm, true, and with no question in it. */
export function safetyReply(flag: SafetyFlag, grade: number, locale: Locale, childMessage: string): string {
  const s = SCRIPTS[locale][ageBand(grade)];
  const someoneElse = flag.category === "abuse" || flag.category === "danger" || flag.category === "stranger";
  return say(
    someoneElse ? s.notYourFault : s.thanks,
    asksForSecret(childMessage) ? s.secret : s.honest,
    s.tell,
    flag.urgency === "urgent" && ageBand(grade) !== "g2-3" && s.number,
  );
}

/**
 * What the tutor says to anything else typed while the lesson is paused. "No"
 * and "there is nobody" land here too, so it always says who else to tell.
 * `helplines`: the numbers are on the screen, so the reply may point at them.
 */
export function pausedReply(grade: number, locale: Locale, childMessage: string, helplines = false): string {
  const s = SCRIPTS[locale][ageBand(grade)];
  return say(asksForSecret(childMessage) ? s.secret : s.honest, s.tell, helplines && s.number);
}

/**
 * Numbers to show on screen. `verified` means a person has called each one and
 * noted who answers, when, and whether a child's phone can reach it. Nobody has.
 *
 * Looked up on public web pages on 24 December 2026, nothing more. The sites of
 * the Council (nccm.gov.eg), the Ministry of Health (mohp.gov.eg) and the
 * Ministry of Interior (moi.gov.eg) did not open that day, so these are the
 * nearest official pages. Details: docs/safety/distress-script.md, section 6.
 */
export const HELPLINES = {
  verified: false,
  numbers: [
    // National Council for Childhood and Motherhood, day and night.
    // cairo.gov.eg/en/news/news-eng/2025/9e6d9746382148bea8cc161d0bbda758 (Cairo Governorate)
    // childhelplineinternational.org/egypt-child-helpline-egypt (says 24/7, in Arabic)
    { label: "Child Helpline", number: "16000" },
    // Egypt's telecom regulator (NTRA), slides at an ITU forum, October 2019, page 4: "122/112 Police Services".
    // itu.int/en/ITU-T/Workshops-and-Seminars/bsg/20191022/Documents/Yasmina%20Alaa%20-%20Emergency%20Numbers.pdf
    { label: "Police", number: "122" },
    // The same slides: "123 Ambulance".
    { label: "Ambulance", number: "123" },
  ],
};
