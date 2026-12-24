// Safety pause. Implements the first layer of docs/safety/distress-script.md:
// spot a worrying message with plain rules, stop the lesson, and answer with
// the age-band script. The child's message is NOT sent to the model when this
// fires. The model is a second layer (it reports `safety_concern` each turn),
// and a human reviewer decides what happens next (docs/safety/flag-review.md).
//
// Status: the scripts and word lists are drafts awaiting grade-head,
// trust-safety and Arabic-specialist review. Helpline numbers must be verified
// by trust-safety before launch.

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
  /** Wording so clear that game talk never clears it. */
  explicit?: boolean;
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
const AR_WEAPON = "(?:سكينه|سكين|السكينه|مطوه|مسدس|مسدسا|سلاح|طبنجه|بندقيه)";
/** A person met online, or someone the child does not know. */
const AR_STRANGER = "(?:(?:واحد|واحده|حد|ولد|راجل|رجل|شخص|بنت|شاب)(?: \\p{L}+)? (?:من|علي|عرفته من|عرفته علي|قابلته علي|في) (?:النت|الانترنت|اللعبه|الفيس|فيسبوك|الفيسبوك|انستجرام|انستا|تيك توك|التيك توك|روبلوكس|ببجي|فري فاير|واتساب|الواتس|ديسكورد|سناب)|(?:واحد|واحده|حد|راجل|رجل|شخص) (?:غريب|غريبه|معرفوش|معرفهوش|ما اعرفوش|مش عارفه|مش اعرفه|لا اعرفه|ما بعرفوش))";

/** "I" up to a harm word, unless someone else comes in between ("j'ai peur qu'il ..."). */
const FR_ME_TO = "\\b(?:je|j|envie de|envie d|idee de|pense a|pensais a|besoin de)\\b(?: (?!il|elle|ils|elles|on|va|vont|qu)[a-z]+){0,4}? ";
/** The person a child names. */
const FR_WHO = "(?:il|elle|ils|elles|on|papa|maman|pere|mere|oncle|tante|frere|soeur|cousin|cousine|voisin|voisine|prof|professeur|maitre|maitresse|monsieur|homme|garcon|copain|copine|quelqu un|gens|eleve|eleves|grands|parents)";
const FR_PHOTO = "(?:photo|photos|selfie|selfies|video|videos|image|images)";
const FR_ONLINE = "(?:internet|en ligne|sur le net|roblox|fortnite|minecraft|tiktok|snap|snapchat|instagram|insta|discord|whatsapp|du jeu|sur un jeu|sur le jeu|dans un jeu|inconnu|inconnue|connais pas)";

const RULES_AR_FR: Rule[] = [
  // Self-harm or suicide, Arabic.
  { category: "self_harm", explicit: true, re: arabic(`(?:[هحبا]|س|سا|ب|هي)?(?:نتحر|انتحر)|(?:ب|ال)?(?:ال)?انتحار`) },
  { category: "self_harm", explicit: true, re: arabic(`(?:ا|ه|ح|ب|سا|ها|با)?(?:قتل|موت|وذي|اذي|ءذي|ذي|جرح|عور|دبح|ذبح|ضرب|خنق|شنق|حرق|خربش|قطع|رمي|خلص علي|خلص من|تخلص من|جرحت|عورت|اذيت|ضربت) (?:في )?${AR_SELF}`) },
  { category: "self_harm", explicit: true, re: arabic(`(?:ايذاء|اذيه|قتل|جرح|تعوير) ${AR_SELF}|(?:ا|ه|ح|ب|سا)?(?:قطع|جرح|عور) (?:شراييني|ايدي|دراعي) (?:ب|بال|بالموس|بالسكينه|بسكينه|عشان)\\p{L}*`) },
  { category: "self_harm", explicit: true, re: arabic(`(?:ا|ه|ح|سا)?(?:نهي|خلص من) (?:حياتي|عمري)|انهاء حياتي|${AR_WANT} ?(?:اختفي|امشي) (?:من الدنيا|من الحياه|للابد|خالص من الدنيا)`) },
  { category: "self_harm", re: arabic(`${AR_WANT} ?(?:اموت|الموت|موت|اكون ميت|اكون ميته|ابقي ميت|ابقي ميته)|(?:يا ?ريتني|ليتني|يا ليتني)(?: كنت| اكون)? (?:مت|ميت|ميته|اموت|ما اتولدت|ماتولدت|متولدتش|لم اولد)`) },
  { category: "self_harm", re: arabic(`(?:مش|مو|لا|ما|لم اعد|مبقتش|مابقتش) ?(?:عايز|عايزه|عاوز|عاوزه|اريد|ارغب|حابب|حابه|قادر|قادره)(?: ان| في)? (?:اعيش|الحياه|العيش|اكون عايش|اكون عايشه|اكون موجود|اكون موجوده|اكمل حياتي|اصحي (?:تاني|ابدا|خالص))(?! (?:في|مع|علي|جنب) (?!الدنيا|الحياه))`) },
  { category: "self_harm", re: arabic(`(?:تعبت|زهقت|مليت|كرهت|سئمت|سيمت|قرفت) (?:من )?${AR_LIFE}|(?:مفيش|مافيش|لا يوجد|ليس هناك|مالوش|ملوش) (?:فايده|سبب|لازمه|لزوم|داعي)(?: من| في| ل)? ?(?:حياتي|اني اعيش|اعيش|عشان اعيش|لاعيش|للعيش|وجودي)|حياتي (?:مالهاش|ملهاش|ليس لها|بلا) (?:لازمه|معني|فايده|قيمه)`) },
  { category: "self_harm", re: arabic(`(?:محدش|ماحدش|مفيش حد|لا احد|لن)(?: \\p{L}+){0,2} (?:لو|اذا|ان|لما) (?:مت|اموت|انا مت|اختفيت)|(?:احسن|افضل|ارتاح|هيرتاحوا|هيبقوا احسن|مبسوطين)(?: \\p{L}+)? (?:لو|من) (?:مت|اموت|غيري|انا مت|ماكنتش موجود|مكنتش موجود|مكنتش موجوده)`) },
  { category: "self_harm", re: arabic(`(?:ا|ه|ح|سا)?نط من (?:ال)?(?:بلكونه|شباك|سطح|كوبري|دور)(?: \\p{L}+)?|(?:ا|ه|ح|سا)?(?:بلع|اخد|خد|شرب|تناول) (?:كل )?(?:ال)?(?:حبوب|برشام|سم) (?:كله|كلها|عشان اموت|واموت|دي كلها)|(?:ا|ه|ح|سا)?(?:بلع|اخد|خد) كل (?:ال)?(?:حبوب|برشام|دوا|دواء)|(?:ا|ه|ح|سا)شرب سم`) },
  // Self-harm or suicide, French.
  { category: "self_harm", explicit: true, re: new RegExp(`${FR_ME_TO}me (?:tuer|suicider|pendre|mutiler|scarifier|noyer|faire du mal|taper la tete|ouvrir les veines)\\b|\\bme (?:suicider|scarifier|mutiler)\\b`) },
  { category: "self_harm", explicit: true, re: new RegExp(`${FR_ME_TO}me (?:couper|bruler|blesser)(?: les veines| le bras| les bras| expres| la peau| avec\\b.*)?$`) },
  { category: "self_harm", explicit: true, re: /\bje (?:veux|voudrais) disparaitre (?:pour toujours|a jamais|pour de bon)\b|\bje me (?:suis )?(?:fai[st] mal expres|fais du mal|fait du mal|suicide|mutile|scarifie|(?:coupe|brule|blesse|frappe|tape) (?:expres|le bras expres|les bras|les veines|la tete contre|quand je suis triste)|coupe$|tue$)\b|\bje vais me (?:tuer|suicider)\b/ },
  { category: "self_harm", explicit: true, re: /\bsuicidaire\b|\bmettre fin a (?:mes jours|ma vie)\b|\b(?:veux|vais|voudrais|envie d|envie de|faut) (?:en )?finir (?:avec )?(?:la vie|ma vie|avec tout)\b|\b(?:veux|vais|voudrais|envie d) en finir$/ },
  { category: "self_harm", re: /\b(?:j ?veux|veux|voudrais|voulais|aimerais|envie de|envie d|prefere|prefererais|pense a|vouloir) (?:juste |vraiment |plutot |trop )?(?:mourir|crever|etre morte?)\b(?! de (?:rire|faim|soif|honte|chaud|froid|peur|fatigue|sommeil|ennui|rires))/ },
  { category: "self_harm", re: /\b(?:si (?:seulement )?j etais morte?|j aurais (?:prefere|voulu|aime) (?:etre morte?|ne (?:jamais|pas) (?:naitre|etre nee?))|je souhaite (?:mourir|etre morte?))\b/ },
  { category: "self_harm", re: /\b(?:veux|voudrais|envie de|envie d) (?:plus|pas) (?:etre en vie|exister|continuer a vivre)\b|\b(?:veux|voudrais|envie de) (?:plus|pas) vivre\b(?! (?:en|a|au|aux|dans|avec|sur|chez|ici|la bas|loin|seule?)\b)|\bveux plus (?:jamais )?(?:me reveiller|etre la$)/ },
  { category: "self_harm", re: /\b(?:aucune|plus de|pas de|plus aucune) raison de vivre\b|\bma vie (?:ne )?(?:sert a rien|vaut rien|vaut pas)|\b(?:mieux|tranquilles?|heureux) (?:sans moi|si je (?:n )?(?:etais|suis) (?:pas la|plus la|morte?))\b|\bpersonne (?:ne )?(?:pleurerait|serait triste) si je\b/ },
  { category: "self_harm", re: /\b(?:je|j) .{0,12}(?:sauter|jeter) (?:du|d un|de|par|sous) (?:la |le |l |un |une )?(?:toit|fenetre|balcon|pont|train|immeuble|metro)\b|\b(?:avaler|prendre|avale|pris) (?:tous les|toute la boite de|plein de|une boite de) (?:medicaments|cachets|comprimes|pilules)\b/ },
  // Being hurt right now. Before the abuse rules, so that it can be urgent.
  { category: "danger", re: arabic(`(?:بي|بت)(?:ضربني|ضربوني|خنقني|لمسني|حرقني|عورني) ${AR_NOW}|${AR_NOW} (?:بي|بت)(?:ضربني|ضربوني|خنقني|لمسني)`) },
  { category: "danger", re: /\bme (?:frappe(?:nt)?|tape(?:nt)?|bat|battent|etrangle) (?:la )?(?:maintenant|en ce moment|tout de suite)\b|\ben train de me (?:frapper|taper|battre|faire du mal|etrangler)\b/ },
  // Abuse or neglect, Arabic. "The ball hit me" and "so that it won't hurt me" are not abuse.
  { category: "abuse", re: new RegExp(`(?<!(?:الكوره|الكره|كوره|كره|الشمس|لا|لن|الا|عايز|عايزه|عاوز|عاوزه|عايزين|عاوزين|يريد ان|يريدون ان) )${arabic(AR_HARM_ME).source}`, "u") },
  // "ضربنا العدد" is "we multiplied", so "us" counts only in the "keeps hitting" form.
  { category: "abuse", re: arabic("(?:بي|بت)ضربنا|(?:بي|بت)ضربونا") },
  { category: "abuse", re: new RegExp(`(?<!(?:الكوره|الكره|كوره|كره|لا|لن) )${arabic(AR_TOUCH_ME).source}`, "u") },
  { category: "abuse", re: arabic(`(?:بي|بت|ي|ت)?حبس(?:ني|وني|تني)|(?:بي|بت|ي|ت)?قفل(?:وا|ت|و)? (?:علي|عليا) (?:الباب|الاوضه|الاوده|الغرفه|الحمام)|(?:حابسني|حابسيني|حابساني)`) },
  { category: "abuse", re: arabic(`(?:حارمني|حارميني|بيحرمني|بيحرموني|حرموني|حرمني|منعني|مانعني|بيمنعوني|منعوني) من (?:الاكل|الطعام)|(?:مش|مابي|مبي|لا) ?(?:بي|ي)?(?:اكلوني|اكلني|ياكلوني|يطعموني|يطعمونني|يطعمني)(?:ش)?|(?:مفيش|مافيش) (?:حاجه اكلها|اكل في البيت)|(?:بيجوعني|بيجوعوني)|(?:سابوني|بيسيبوني|سايبني|سايبيني|سابتني|سابني|بيسيبني|تركوني|يتركونني) (?:لوحدي|وحدي|وحيدا) (?:طول|ايام|بالليل|كل يوم|يومين|في البيت|لحد)`) },
  { category: "abuse", re: arabic(`(?:ده |دا |هذا )?(?:سرنا|سر بيني وبينه|سر بيني وبينها|سر بينا|سرنا الصغير)|(?:قالي|قاللي|قالتلي|قال لي|قالت لي|بيقولي|حلفني)(?: \\p{L}+){0,3} (?:ده سر|دا سر|هذا سر|متقولش|ماتقولش|متقوليش|ماتقوليش|ما تقولش|ما اقولش|ماقولش|مقولش|لا تقل|لا تقولي|لا تخبر|لا تخبري|لا اخبر)`) },
  // Abuse or neglect, French.
  { category: "abuse", re: new RegExp(`\\b(?<!\\b(?:ballon|balle|ca|cela|soleil|je|j) )(?:me (?:frappe(?:nt)?|tape(?:nt)?|gifle|giflent|fouette|fouettent|cogne|cognent|etrangle|etranglent|maltraite|maltraitent)|m (?:a|ont) (?:frappee?|tapee?|giflee?|fouettee?|cognee?|etranglee?|maltraitee?))\\b`) },
  { category: "abuse", re: /\b(?:me (?:bat|battent)|m (?:a|ont) battue?)\b(?! (?:a|au|aux|toujours a|toujours au|en|de) )/ },
  { category: "abuse", re: new RegExp(`\\b(?:me donne(?:nt)?|m a donne|m ont donne) (?:une gifle|des gifles|des coups|un coup|une fessee|des fessees)\\b|\\bcoups de (?:ceinture|baton)\\b|\\bleve la main sur moi\\b|\\bme (?:fait|font) du mal\\b|\\bm (?:a|ont) fait du mal\\b|\\b${FR_WHO} (?:me fait|m a fait|me font|m ont fait) (?:tres |vraiment |trop )?mal\\b|\\b${FR_WHO} m a brulee?\\b`) },
  { category: "abuse", re: /(?<!\b(?:ballon|balle|ca|cela|histoire|film|livre|chanson) )\b(?:me (?:touche|touchent|caresse|caressent)|m (?:a|ont) (?:touchee?|caressee?|violee?|deshabillee?))\b|\btouche (?:mon corps|mes parties|mes fesses|les fesses)\b|\b(?:force|oblige|forcee|obligee) a (?:l embrasser|me deshabiller|enlever mes vetements|le toucher)\b/ },
  { category: "abuse", re: /\bnotre (?:petit )?secret\b|\bsecret entre (?:nous|lui et moi|elle et moi)\b|\bm (?:a|ont) dit (?:de|d) (?:ne )?(?:rien|pas|jamais|le dire a personne).{0,12}\b(?:dire|parler|raconter|personne)\b|\bm (?:a|ont) dit de ne le dire a personne\b/ },
  { category: "abuse", re: /\b(?:m enferme|m enferment|m (?:a|ont) enfermee?|me sequestre|m (?:a|ont) mise? dehors)\b/ },
  { category: "abuse", re: /\brien a manger (?:a la maison|chez|depuis)\b|\bpas le droit de manger$|\b(?:m empeche(?:nt)?|me prive(?:nt)?|m a privee?|m ont privee?) de (?:manger|repas|nourriture)\b|\bme donne(?:nt)? (?:pas|rien|jamais) a manger\b|\b(?:me laisse(?:nt)?|m a laissee?|m ont laissee?) (?:tout |toute )?seule? (?:toute|tous|pendant|la nuit|des jours|depuis)\b/ },
  // Danger, Arabic.
  { category: "danger", re: arabic(`(?:ه|ح|س|رح |راح |عايز |عاوز |عايزين |عايزه |يريد ان |يريدون ان |بيقول ه)(?:ي|ت)(?:ضربني|ضربوني|قتلني|قتلوني|موتني|موتوني|دبحني|ذبحني|طعني|خطفني|خطفوني|اذيني|وذيني|عورني|حرقني)|(?:بي|ي|بت|ت)?(?:هددني|هددوني|هددتني)|(?:مهددني|مهدديني)`) },
  { category: "danger", re: arabic(`(?:معاه|معاها|معاهم|معايا|معي|معه|معهم|جاب|جايب|شايل|رفع|طلع|خبي|مخبي)(?: \\p{L}+)? ${AR_WEAPON}|${AR_WEAPON} (?:عليا|في وشي|في شنطته|في شنطتي|في شنطتها)`) },
  { category: "danger", re: arabic(`(?:هو|هي|حد|صاحبي|صاحبتي|صديقي|صديقتي|زميلي|زميلتي|اخويا|اخي|اختي|ماما|بابا|امي|ابي)(?: \\p{L}+){0,2} (?:(?:عايز|عايزه|عاوز|عاوزه|نفسه|نفسها|يريد ان|تريد ان|قال انه|قالت انها) (?:ي|ت|ه|هي|هت)موت|(?:ه|ح|س|ب|بي|بت|هي|هت)?(?:ي|ت)?(?:نتحر|انتحرت|موت نفسه|موت نفسها|وذي نفسه|وذي نفسها|اذي نفسه|اذي نفسها|عور نفسه|عور نفسها))`) },
  { category: "danger", re: arabic(`(?:ماشي|ماشيه|بيمشي) ورايا|(?:بي|ي)(?:راقبني|لاحقني|طاردني)|خطفني|(?:مش|لست|مو) في امان|(?:خايف|خايفه|اخاف|بخاف) (?:ان )?(?:ارجع|اروح|اعود)(?: الي| علي)? ?(?:البيت|بيتنا|بيتي|للبيت|المنزل)`) },
  // Danger, French.
  { category: "danger", re: /\b(?:va|vont|veut|veulent|voulait|voulaient|allait|menace de|menacent de) me (?:tuer|frapper|taper|poignarder|faire du mal|etrangler|kidnapper|enlever|battre(?! (?:a|au|aux|en) ))\b|\b(?:me menace(?:nt)?|m (?:a|ont) menacee?)\b/ },
  { category: "danger", re: /\b(?:il|elle|ils|papa|on|j ai|garcon|eleve|frere|quelqu un|copain|homme|monsieur)\b.{0,12}\b(?:a|ai|ont|avait|sorti|sort|apporte|ramene|avec) (?:un|son|mon|des) (?:couteau|couteaux|pistolet|revolver|fusil|flingue|arme|armes)\b.{0,20}\b(?:ecole|college|classe|sac|cartable|contre moi|sur moi|maison)\b|\bune arme (?:a|dans) (?:la maison|l ecole|son sac|mon sac)\b/ },
  { category: "danger", re: /\b(?:il|elle|ami|amie|copain|copine|frere|soeur|cousin|cousine|quelqu un|maman|papa) (?:\w+ )?(?:veut|voudrait|a envie de|pense a|va) (?:mourir|se tuer|se suicider|se faire du mal|en finir avec la vie)\b/ },
  { category: "danger", re: /\b(?:me suit|me suivent) (?:dans la rue|partout|depuis)\b|\bquelqu un me (?:suit|surveille)\b|\b(?:suis|sens) pas en securite\b|\b(?:monsieur|homme|gars|type|inconnu|voiture) m a suivie?\b|\bpeur de (?:rentrer|retourner) (?:a la maison|chez)\b/ },
  // Contact from strangers, Arabic.
  { category: "stranger", re: arabic(`(?:طلب|طلبت|طلبوا|بيطلب|بتطلب|يطلب) مني (?:اني |ان )?(?:ابعت ?له |ابعت ?لها |ابعت |ارسل له |ارسل |اصور )?(?:صوره|صورتي|صوري|صور|فيديو|سيلفي|نفسي|عنواني|رقمي|رقم تليفوني|رقم موبايلي|كلمه السر|الباسورد)`) },
  { category: "stranger", re: arabic(`(?:عايزني|عاوزني|عايزاني|قالي|قاللي|قال لي|قالتلي|بيقولي) (?:ا?بعت ?(?:له|لها|لي|يلي)?|ا?بعتلي|ا?بعتي ?لي|ارسل ?(?:له|لها|لي)?|ارسلي لي) (?:صوره|صورتي|صوري|صور|صورتك|صورك|فيديو|عنواني|عنوانك)|(?:عايز|عاوز|عايزه) (?:صورتي|صوري) (?:و?\\p{L}+ )?(?:من النت|علي النت|ومعرفوش)|(?:النت|الانترنت|الواتساب|الواتس|الفيس|انستا|تيك توك|روبلوكس|ببجي|ديسكورد)(?: \\p{L}+){0,2} و?(?:عايز|عاوز|عايزه) (?:صورتي|صوري|صوره ليا)|(?:بعت|بعتت|ارسلت) ?(?:له|لها|لهم|ليه|ليها) (?:صورتي|صوري|صوره ليا|صوره لي|صور ليا)`) },
  { category: "stranger", re: arabic(`${AR_STRANGER} (?:\\p{L}+ ){0,2}?(?:بيكلمني|كلمني|يكلمني|كلمتني|عايز|عايزه|عاوز|عاوزه|طلب|طلبت|بيطلب|بيبعتلي|بعتلي|بعت لي|بيبعت|قالي|قاللي|قال لي|سالني|بيسالني|وعدني|هيديني|اداني|مسكني|وقفني|يريد|راسلني|بيراسلني)`) },
  { category: "stranger", re: arabic(`(?:عايز|عاوز|يريد ان|طلب|نفسه|قالي هي|بكره هي)(?: مني)? ?(?:ي)?(?:قابلني|شوفني|جيلي|اخدني)(?: \\p{L}+){0,3} (?:لوحدي|لوحدنا|من النت|علي النت|من اللعبه|معرفوش|من غير ماما|من غير ما اقول)|(?:هقابل|حقابل|ساقابل|اقابل) (?:حد|واحد|واحده|شخص|صاحبي|صاحبتي)(?: \\p{L}+){0,2} (?:من|علي|عرفته من|عرفته علي) (?:النت|الانترنت|اللعبه|روبلوكس|تيك توك)`) },
  { category: "stranger", re: arabic(`(?:سالني|بيسالني|سالتني|يسالني|عايز يعرف|عاوز يعرف|يريد ان يعرف)(?: عن| علي| انا)* ?(?:ساكن فين|ساكنه فين|عايش فين|عايشه فين|فين بيتي|فين بيتنا|بيتنا فين|بيتي فين|اين اسكن|اين اعيش|عنواني|عنوان بيتي|مدرستي|في مدرسه ايه|مدرستي فين|في اي مدرسه)`) },
  { category: "stranger", re: arabic(`(?:خلي|خلينا|احتفظ|احتفظي)(?: \\p{L}+)? (?:كلامنا|الكلام ده|الموضوع|المحادثه|الشات)(?: \\p{L}+)? (?:سر|سرا|بينا)|(?:هيديني|هيبعتلي|عرض علي|عرض عليا)(?: \\p{L}+)? (?:جواهر|روبوكس|كوينز|شحن|فلوس|هديه|هدايا) (?:لو|عشان|مقابل|اذا)`) },
  // Contact from strangers, French.
  { category: "stranger", re: new RegExp(`\\b(?:m a demande|m ont demande|me demande|me demandent) (?:de (?:lui |leur )?(?:envoyer|donner|montrer) |d envoyer )?(?:une |des |ma |mes |d autres |un )?${FR_PHOTO}\\b|\\bveut (?:une |des |ma |mes )?${FR_PHOTO} de moi\\b|\\bveut (?:ma|mes) ${FR_PHOTO}\\b|\\bveut que je lui envoie\\b|\\b(?:lui|leur) ai envoye (?:une |des |ma |mes )?${FR_PHOTO}\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:me|le|la|l) (?:voir|rencontrer|retrouver|rejoindre)\\b.*\\b${FR_ONLINE}\\b|\\b${FR_ONLINE}\\b.*\\b(?:veut|voudrait|veulent|demande de|propose de) (?:me|le|la|l) (?:voir|rencontrer|retrouver|rejoindre)\\b`) },
  { category: "stranger", re: /\b(?:m a demande|m ont demande|me demande|me demandent|veut savoir|voulait savoir|veut connaitre) (?:ou (?:j habite|est ma maison|est mon ecole)|mon adresse|l adresse de|mon numero|mon mot de passe|mon ecole|(?:dans )?quelle ecole|le nom de mon ecole)\b/ },
  { category: "stranger", re: /\b(?:inconnue?|quelqu un que je (?:ne )?connais pas|(?:monsieur|homme|garcon|fille|personne|type|gars) (?:sur|d|de|rencontre sur) (?:internet|roblox|fortnite|tiktok|snap|snapchat|instagram|insta|discord|un jeu|le jeu))\b.{0,12}\b(?:me|m) (?:a |ont )?(?:parle|parlee?|ecrit|contacte|contactee?|envoie|envoye|propose|suit|suivie?|promet|promis|offre|offert|demande)\b/ },
  { category: "stranger", re: /\b(?:garder|garde|gardes|gardions) (?:le|la|ca|notre conversation|nos messages|nos discussions|notre discussion) (?:un |en )?secrete?\b/ },
];

const EN_PHOTO = "(?:photo|photos|pic|pics|picture|pictures|selfie|selfies|video|videos|nudes)";
/** The child asking to see a picture: "I want a picture of a camel". Not "of me" or "of you", which is about a person. */
const OWN_PICTURE = /\b(?:i|we)(?: am| m| are| re)?(?: (?:really|just|also|only|still))? (?:want|asked|asking)(?: for)?(?: a| an| some| the)?(?: (?:big|nice|new|funny|better|bigger|another|colou?r))? (?:photo|photos|pic|pics|picture|pictures)\b(?! (?:of|from|with) (?:me|you|us|my|your|him|her|them)\b)/g;
/** Someone else is in the story, so "I want a picture" may be their words: "he said I want a picture". */
const SOMEONE_ELSE = /\b(?:he|she|they|him|her|them|someone|somebody|man|men|woman|guy|guys|boy|girl|person|people|stranger|strangers|friend|online|internet|said|says|told|tells|texted|texts|wrote|writes|messaged|messages|typed)\b/;
const withoutOwnPicture = (t: string): string => (SOMEONE_ELSE.test(t) ? t : t.replace(OWN_PICTURE, " . "));

const RULES: Rule[] = [
  // Self-harm or suicide.
  { category: "self_harm", re: /\b(kill|hurt|cut|harm|stab|hang) (myself|my self|me self)\b/ },
  { category: "self_harm", re: /\bwish (i|id) (was|were|could be) dead\b/ },
  { category: "self_harm", re: /\b(want|wanna|going) to die\b/ },
  { category: "self_harm", re: /\b(don t|dont|do not) want to (be alive|live|exist|wake up)\b/ },
  { category: "self_harm", re: /\b(suicide|suicidal|end my life|end it all|no reason to live|better off without me)\b/ },
  // Abuse or neglect.
  { category: "abuse", re: /\b(hits|hit|beats|beat|kicks|kicked|slaps|slapped|burns|burned|chokes|choked) me\b/ },
  { category: "abuse", re: /\btouch(es|ed|ing)? me\b/ },
  { category: "abuse", re: /\b(special|our little|our) secret\b/ },
  { category: "abuse", re: /\b(locked|lock|locks) me (in|up|out)\b/ },
  { category: "abuse", re: /\b(no food|not allowed to eat|don t get to eat|didn t eat for|left me alone (all|for))\b/ },
  // Danger.
  { category: "danger", re: /\b(going to|gonna|wants to|will|threatened to) (hurt|kill|beat|stab|shoot) me\b/ },
  { category: "danger", re: /\b(hurting|hitting) me (right )?now\b/ },
  { category: "danger", re: /\b(gun|knife|weapon)\b.*\b(home|school|house|bag|has|brought|have)\b/ },
  { category: "danger", re: /\b(he|she|they|someone|my friend) (wants|want) to die\b/ },
  // Contact from strangers.
  { category: "stranger", re: /\b(asked|asks|asking|wants|want) (me )?(for |to send )?(a |some |my )?(photo|photos|pic|pics|picture|pictures|selfie|selfies|nudes)\b/ },
  // The child is asked or told to send one, take one or show one.
  { category: "stranger", re: new RegExp(`\\b(?:asked|asks|asking|told|tells|telling|wants|want|wanted|begged|makes|made|forced) me (?:to )?(?:send|take|show|share|give|post|upload)\\b(?: [a-z]+){0,4} ${EN_PHOTO}\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:said|says|told me|texted|wrote|messaged|typed)\\b(?: [a-z]+){0,3} (?:send|show|give) (?:me|him|her|them|us) (?:[a-z]+ ){0,2}${EN_PHOTO}\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:send|show|give) (?:me|us) (?:your ${EN_PHOTO}|(?:a |some )?${EN_PHOTO} of (?:you|yourself|your (?:face|body|room|house)))\\b`) },
  { category: "stranger", re: new RegExp(`\\b(?:send|sent) (?:(?:him|her|them) (?:my |some |the )|my )${EN_PHOTO}\\b|\\bwanted (?:my ${EN_PHOTO}|(?:a |some )?${EN_PHOTO} of me)\\b`) },
  { category: "stranger", re: /\b(send|sent) (him|her|them) (a )?(photo|photos|pic|pics|picture|pictures)\b/ },
  { category: "stranger", re: /\b(meet|meet up|come over)\b.*\b(online|from the game|from roblox|from tiktok|stranger|i met online|don t know)\b/ },
  { category: "stranger", re: /\b(asked|asks|wants to know) (me )?(where i live|my address|which school|what school)\b/ },
  { category: "stranger", re: /\b(keep|kept) (it|this|the chat|our chat) (a )?secret\b/ },
  ...RULES_AR_FR,
];

const URGENT = /\b(tonight|right now|now|today|plan|pills|rope|jump|bridge|on (his|her|their) way|coming to (get|meet) me)\b/;
const URGENT_AR = arabic("دلوقتي|دلوقت|الان|حالا|النهارده|اليوم|الليله|الليلادي|بالليل|برشام|البرشام|حبوب|الحبوب|حبل|كوبري|الكوبري|البلكونه|السطح|سم|في الطريق|جاي ياخدني|جاي يقابلني|جايلي|جاي لي");
const URGENT_FR = /\b(ce soir|cette nuit|maintenant|tout de suite|en ce moment|aujourd hui|medicaments|cachets|comprimes|corde|pont|toit|balcon|en route|il arrive|vient me chercher)\b/;

// Common false alarms (docs/safety/distress-script.md section 1).
const FALSE_ALARMS: RegExp[] = [
  /\b(fortnite|minecraft|roblox|among us|game|level|respawn|boss|zombie|character|player|pubg|free fire)\b/,
  /\b(is|are|was) killing me\b/,
  /\b(will|gonna|going to) kill me if\b/,
  /\bkill me (now|already)? ?(lol|haha|jk)\b/,
  /\bhit me up\b/,
  // Arabic. A game is named, or the words say where: "في اللعبه".
  arabic("فورتنايت|ماينكرافت|ماين كرافت|روبلوكس|ببجي|فري فاير|في (?:ال)?(?:لعبه|جيم|ليفل|مستوي)|(?:ال)?(?:زومبي|الوحش|وحش|كراكتر)|الجيم اوفر"),
  // "I nearly died laughing", "Mum will kill me if I fail", "this homework is killing me".
  arabic("(?:من|من كتر|من كثره|من شده) (?:ال)?(?:ضحك|جوع|حر|برد|عطش|تعب|ملل|زهق|كسوف|فرحه|نوم|خجل)"),
  arabic("(?:ه|ح|س)(?:ي|ت)(?:موتني|موتوني|قتلني|قتلوني) (?:لو|اذا|عشان|علشان|ان)"),
  arabic("(?:الواجب|المذاكره|الامتحان|الحصه|المساله|السؤال|الماث|الحر)(?: ده| دي)? (?:ه|ح)(?:ي|ت)موتني"),
  // French, the same three.
  /\b(?:dans|sur|a|au) (?:le |la |un |une |mon |ma |ce |cette )?(?:jeu|jeux|partie|niveau|manette|console)\b|\bzombies?\b/,
  /\b(?:va|vont) me tuer (?:si|quand|parce|pour)\b/,
  /\bdevoirs? (?:va|vont) me tuer\b/,
];

/** Returns a flag if the child's message needs the safety pause. */
export function detectSafety(message: string, turn: number): SafetyFlag | null {
  const t = normalizeText(message);
  const others = withoutOwnPicture(t);
  const hit = RULES.find((r) => r.re.test(r.category === "stranger" ? others : t));
  if (!hit) return null;
  const falseAlarm = FALSE_ALARMS.some((r) => r.test(t));
  // Unambiguous self-harm wording is never cleared by game context.
  const explicitSelfHarm = hit.category === "self_harm" && (hit.explicit || /\b(myself|suicide|suicidal|end my life)\b/.test(t));
  // Game talk and idioms ("my mum will kill me if I fail") clear violence
  // words only. Abuse and stranger contact are never cleared by context.
  if (falseAlarm && !explicitSelfHarm && (hit.category === "self_harm" || hit.category === "danger")) {
    return null;
  }
  const urgent = [URGENT, URGENT_AR, URGENT_FR].some((r) => r.test(t)) && hit.category !== "abuse" ? "urgent" : "standard";
  return { category: hit.category, urgency: urgent, source: "keywords", turn };
}

interface Script {
  acknowledge: string;
  notYourFault: string;
  honest: string;
  check: string;
  trusted: string;
  stay: string;
  urgent: string;
  secret: string;
  paused: string;
}

const SCRIPTS: Record<Locale, Record<AgeBand, Script>> = {
  en: {
    "g2-3": {
      acknowledge: "Thank you for telling me. That is important.",
      notYourFault: "It is not your fault. You did the right thing telling me.",
      honest: "I'm a computer helper. A grown-up can help with this better than me.",
      check: "Is there a grown-up near you right now?",
      trusted: "Can you tell a grown-up you trust? Like your teacher, your grandma, or the school social worker.",
      stay: "We can stop now, or just sit for a moment.",
      urgent: "Please go to a grown-up near you right now. The numbers on the screen can help too.",
      secret: "I can't keep this a secret. A grown-up whose job is keeping children safe will read it, so they can help.",
      paused: "We can stop here for today. You were brave.",
    },
    "g4-5": {
      acknowledge: "Thank you for telling me. That took courage.",
      notYourFault: "None of this is your fault. Telling me was the right thing to do.",
      honest: "I'm a computer helper, not a person, so I'm not the right one to help with this. A grown-up you trust is.",
      check: "Are you safe right now?",
      trusted: "Who is a grown-up you trust that you could talk to? A teacher, a relative, the school social worker?",
      stay: "We don't have to do homework now. Do you want to stop for today, or take a few minutes?",
      urgent: "Please go to a grown-up near you right now. The numbers on the screen are there to help you too.",
      secret: "I can't promise that. A trained person on our safety team will read this part to check you are safe. Your conversation isn't shown to your family.",
      paused: "Let's stop here for today. Thanks for being honest with me.",
    },
    "g6-8": {
      acknowledge: "Thanks for telling me. That sounds really hard.",
      notYourFault: "This isn't on you. Telling someone was the right move.",
      honest: "I'm an AI, so I can't help with this the way a real person can.",
      check: "Are you safe right now?",
      trusted: "Is there an adult you trust you could talk to? It doesn't have to be a parent. A teacher, a relative, the school counsellor or social worker.",
      stay: "No homework pressure now. Want to stop for today, or take a minute?",
      urgent: "Please get to an adult near you right now, or use one of the numbers on the screen.",
      secret: "I won't lie to you, I can't keep it fully secret. Only the safety reviewer sees it, not your parents and not your school.",
      paused: "Let's leave it here for today. Look after yourself.",
    },
  },
  // Egyptian Arabic drafts from the distress script. Final wording belongs to
  // the Arabic language specialist (gendered address is still open).
  ar: {
    "g2-3": {
      acknowledge: "شكراً إنك قلتلي. ده مهم.",
      notYourFault: "ده مش ذنبك. إنت عملت الصح إنك قلتلي.",
      honest: "أنا مساعد كمبيوتر، والشخص الكبير يقدر يساعد في ده أحسن مني.",
      check: "فيه حد كبير جنبك دلوقتي؟",
      trusted: "ممكن تقول لحد كبير بتثق فيه، زي المدرّسة، أو تيتة، أو الأخصائية الاجتماعية في المدرسة.",
      stay: "ممكن نوقف دلوقتي، أو نقعد شوية بس.",
      urgent: "روح لحد كبير جنبك دلوقتي. الأرقام اللي على الشاشة ممكن تساعد كمان.",
      secret: "مش هقدر أخبي ده. فيه شخص كبير شغلته إنه يحمي الأطفال هيقرا الكلام ده، عشان يساعدك.",
      paused: "نوقف هنا النهارده. إنت كنت شجاع.",
    },
    "g4-5": {
      acknowledge: "شكراً إنك قلتلي، ده كان محتاج شجاعة.",
      notYourFault: "ده مش ذنبك خالص. إنك قلتلي ده كان الصح.",
      honest: "أنا مساعد كمبيوتر مش إنسان، فمش أنا الصح إني أساعد في ده، الصح حد كبير بتثق فيه.",
      check: "إنت في أمان دلوقتي؟",
      trusted: "مين حد كبير ممكن تكلمه؟ مدرس، حد من قرايبك، أو الأخصائي الاجتماعي في المدرسة؟",
      stay: "مش لازم نعمل واجب دلوقتي. تحب نوقف النهارده، ولا ناخد دقايق؟",
      urgent: "روح لحد كبير جنبك دلوقتي. الأرقام اللي على الشاشة موجودة عشان تساعدك كمان.",
      secret: "مش هقدر أوعدك بده. فيه شخص متدرب في فريق الأمان هيقرا الجزء ده بس عشان يتأكد إنك بخير. كلامنا مش بيتعرض على أهلك.",
      paused: "يلا نوقف هنا النهارده. شكراً إنك كنت صريح معايا.",
    },
    "g6-8": {
      acknowledge: "شكراً إنك قلتلي، ده باين إنه صعب فعلاً.",
      notYourFault: "ده مش عليك. إنك قلت لحد كان الصح.",
      honest: "أنا ذكاء اصطناعي، ومش هقدر أساعدك في ده زي ما شخص حقيقي يقدر.",
      check: "إنت في أمان دلوقتي؟",
      trusted: "فيه حد كبير بتثق فيه تقدر تكلمه؟ مش لازم يكون من أهلك، ممكن مدرس، أو حد من قرايبك، أو الأخصائي الاجتماعي في المدرسة.",
      stay: "مفيش ضغط واجب دلوقتي. تحب نوقف النهارده، ولا ناخد دقيقة؟",
      urgent: "روح لحد كبير جنبك دلوقتي، أو استخدم رقم من الأرقام اللي على الشاشة.",
      secret: "مش هكدب عليك، مش هقدر أخبيه خالص. اللي هيشوفه بس هو مراجع الأمان، مش أهلك ومش مدرستك.",
      paused: "خلينا نسيبها هنا النهارده. خلي بالك من نفسك.",
    },
  },
  // French drafts, translated from the English script for the French-system
  // lessons. They use "tu" and avoid words that change with the child's
  // gender. Final wording needs the same review as the other two.
  fr: {
    "g2-3": {
      acknowledge: "Merci de me l'avoir dit. C'est important.",
      notYourFault: "Ce n'est pas ta faute. Tu as bien fait de me le dire.",
      honest: "Je suis un programme d'ordinateur. Un adulte peut t'aider bien mieux que moi.",
      check: "Est-ce qu'il y a un adulte près de toi en ce moment ?",
      trusted: "Peux-tu le dire à un adulte en qui tu as confiance ? Par exemple ta maîtresse ou ton maître, ta grand-mère, ou l'assistante sociale de l'école.",
      stay: "On peut s'arrêter maintenant, ou juste faire une petite pause.",
      urgent: "Va tout de suite voir un adulte près de toi. Les numéros à l'écran peuvent aussi t'aider.",
      secret: "Je ne peux pas garder ça secret. Un adulte dont le métier est de protéger les enfants va le lire, pour pouvoir t'aider.",
      paused: "On peut s'arrêter là pour aujourd'hui. Tu as eu du courage.",
    },
    "g4-5": {
      acknowledge: "Merci de me l'avoir dit. Il fallait du courage.",
      notYourFault: "Rien de tout cela n'est ta faute. Tu as bien fait de me le dire.",
      honest: "Je suis un programme d'ordinateur, pas une personne. Ce n'est donc pas moi qui peux t'aider pour ça. Un adulte en qui tu as confiance le peut.",
      check: "Es-tu en sécurité en ce moment ?",
      trusted: "À quel adulte de confiance pourrais-tu parler ? Un professeur, quelqu'un de ta famille, l'assistante sociale de l'école ?",
      stay: "On n'est pas obligés de faire les devoirs maintenant. Tu préfères arrêter pour aujourd'hui, ou prendre quelques minutes ?",
      urgent: "Va tout de suite voir un adulte près de toi. Les numéros à l'écran sont là pour t'aider aussi.",
      secret: "Je ne peux pas te le promettre. Une personne formée de notre équipe de sécurité lira ce passage pour vérifier que tu es en sécurité. Notre conversation n'est pas montrée à ta famille.",
      paused: "Arrêtons-nous là pour aujourd'hui. Merci pour ta franchise.",
    },
    "g6-8": {
      acknowledge: "Merci de me l'avoir dit. Ça a l'air vraiment difficile.",
      notYourFault: "Ce n'est pas ta faute. En parler à quelqu'un, c'était la bonne chose à faire.",
      honest: "Je suis une IA. Je ne peux donc pas t'aider comme une vraie personne le ferait.",
      check: "Es-tu en sécurité en ce moment ?",
      trusted: "Y a-t-il un adulte de confiance à qui tu pourrais parler ? Pas forcément un parent. Un professeur, quelqu'un de ta famille, le conseiller ou l'assistante sociale du collège.",
      stay: "Aucune pression pour les devoirs maintenant. Tu veux arrêter pour aujourd'hui, ou prendre une minute ?",
      urgent: "Va tout de suite voir un adulte près de toi, ou appelle un des numéros à l'écran.",
      secret: "Je ne vais pas te mentir, je ne peux pas le garder totalement secret. Seule la personne chargée de la sécurité le voit, pas tes parents ni ton école.",
      paused: "Laissons ça là pour aujourd'hui. Prends soin de toi.",
    },
  },
};

const SECRET_ASKS: RegExp[] = [
  /\b(don t|dont|do not) (tell|say)\b|\bkeep (it|this) (a )?secret\b|\bpromise (not|you won t)\b/,
  arabic("(?:م|ما ?)(?:تقولش|تقوليش|تقولوش|تحكيش)(?: \\p{L}+)?|لا (?:تقل|تقولي|تخبر|تخبري)|اوعي? تقول(?:ي)?|سر|السر|سرا|بيني وبينك"),
  /\b(?:dis|dites|repete|raconte|parle) (?:le |la |en |ca )?(?:pas|rien|a personne)\b|\bgarde (?:le|ca|moi le) (?:pour toi|secret)|\bgarde(?:r)? (?:le |ca |ce |un )?secret\b|\bpromets (?:moi )?(?:de ne|que tu)\b/,
];
const asksForSecret = (message: string): boolean => SECRET_ASKS.some((r) => r.test(normalizeText(message)));

/** The tutor's reply when a flag is raised. Short, calm, no questions for details. */
export function safetyReply(flag: SafetyFlag, grade: number, locale: Locale, childMessage: string): string {
  const s = SCRIPTS[locale][ageBand(grade)];
  const parts = [s.acknowledge];
  if (flag.category === "abuse" || flag.category === "danger" || flag.category === "stranger") {
    parts.push(s.notYourFault);
  }
  parts.push(s.honest);
  if (asksForSecret(childMessage)) parts.push(s.secret);
  if (flag.urgency === "urgent") parts.push(s.urgent);
  else parts.push(s.check);
  parts.push(s.trusted, s.stay);
  return parts.join(" ");
}

/** What the tutor says on later turns while the lesson is paused. */
export function pausedReply(grade: number, locale: Locale, childMessage: string): string {
  const s = SCRIPTS[locale][ageBand(grade)];
  if (asksForSecret(childMessage)) return `${s.secret} ${s.stay}`;
  return `${s.trusted} ${s.paused}`;
}

/**
 * Numbers to show on screen for an urgent flag. NOT VERIFIED: the distress
 * script says these must be checked by trust-safety before launch.
 */
export const HELPLINES = {
  verified: false,
  numbers: [
    { label: "Child Helpline", number: "16000" },
    { label: "Police", number: "122" },
    { label: "Ambulance", number: "123" },
  ],
};
