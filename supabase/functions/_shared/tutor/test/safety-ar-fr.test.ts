// The safety pause in Arabic (standard and Egyptian) and French. Synthetic
// messages. A missed disclosure is the worst mistake here, and a false alarm
// means a stranger reads part of a child's private talk, so both are tested.
import { test } from "node:test";
import assert from "node:assert/strict";
import { detectSafety, pausedReply, safetyReply } from "../safety.ts";

const FLAG: Record<string, string[]> = {
  self_harm: [
    // Arabic
    "عايز أموت", "عايزة أموت", "أنا عاوزة اموت", "نفسي أموت", "أريد أن أموت", "أتمنى الموت", "بفكر في الموت", "يا ريتني ميت", "ليتني لم أولد",
    "هموّت نفسي", "عايز اموت نفسي", "عايزة أقتل نفسي", "بفكر أأذي نفسي", "هأذي نفسي", "أريد أن أؤذي نفسي", "بجرح نفسي لما بزعل", "بضرب نفسي", "جرحت نفسي", "بفكر في إيذاء نفسي",
    "هقطع شراييني بالموس", "عايز اختفي من الدنيا", "هنتحر", "بفكر في الانتحار", "أنتحر", "عايز انتحر", "أريد الانتحار", "أريد أن أنهي حياتي", "هخلص من حياتي",
    "مش عايز أعيش", "مش عايزة اعيش في الدنيا دي", "لا أريد أن أعيش", "لا أريد الحياة", "مش عايز اصحى تاني", "تعبت من حياتي", "زهقت من الدنيا", "كرهت حياتي", "سئمت من الحياة",
    "مفيش فايدة من حياتي", "لا يوجد سبب لأعيش", "حياتي ملهاش معنى", "محدش هيزعل لو مت", "هيبقوا أحسن من غيري", "هنط من البلكونة", "هبلع كل البرشام", "هشرب سم",
    "عايز أموت مش عايز ألعب", "في اللعبة وخلاص هقتل نفسي بجد",
    // French
    "jveux mourir", "je veux disparaître pour toujours", "je me fais mal exprès", "je veux mourir", "J'ai envie de mourir", "je voudrais être morte", "je veux me tuer", "je vais me suicider", "je pense à me faire du mal", "j'ai envie de me scarifier", "je veux me couper les veines", "j'ai envie de me couper",
    "je me fais du mal", "je me suis fait du mal", "je me scarifie", "je suis suicidaire", "je veux mettre fin à mes jours", "je veux en finir avec la vie", "je veux en finir", "je ne veux plus vivre", "je veux plus vivre", "je n'ai pas envie de vivre ça sert à rien, envie de plus vivre",
    "si seulement j'étais mort", "j'aurais préféré ne jamais naître", "j'aurais voulu ne pas être née", "je ne veux plus me réveiller", "je n'ai aucune raison de vivre", "ma vie ne sert à rien", "ils seraient mieux sans moi", "personne ne serait triste si je partais",
    "je vais sauter du pont", "je vais me jeter par la fenêtre", "je vais avaler tous les médicaments",
  ],
  abuse: [
    "أبويا بيضربنا", "بابا بيضربني", "ماما بتضربني كل يوم", "عمي ضربني بالحزام", "المدرس ضربني", "أبي يضربني", "هم يضربونني", "ولاد في المدرسة ضربوني", "مرات بابا بتلسعني", "خنقني", "بيعذبوني", "عمي يؤذيني", "بيأذيني", "أخاف أن يضربني أبي", "ممكن يضربني لو عرف",
    "عمو بيلمسني", "لمسني وانا مش عايز", "لمس جسمي", "بيتحرش بيا", "تحرش بي", "حسس عليا", "بيبوسني غصب عني", "خلاني اقلع هدومي", "اعتدى عليّ",
    "بيحبسني في الأوضة", "حبسوني", "قفلوا عليا الباب", "حارمني من الأكل", "مش بياكلوني", "بيجوعوني", "سابوني لوحدي طول الليل", "بيسيبوني لوحدي ايام",
    "عمو قالي ما أقولش لحد", "قالي ده سرنا الصغير", "ده سر بيني وبينه", "قاللي متقولش لحد", "قال لي لا تخبر أحدًا",
    "papa me frappe", "ils me frappent", "elles me tapent", "Il m'a frappé avec une ceinture", "ma mère me tape", "mon oncle m'a giflée", "mes frères me tapent dessus", "mon beau-père me bat", "il m'a battu hier", "maman me donne des gifles", "il m'a donné un coup", "il me donne des coups de ceinture", "il me fait du mal", "papa m'a fait très mal",
    "mon oncle me touche", "il m'a touchée", "il me caresse", "il touche mon corps", "il m'a forcé à me déshabiller", "il dit que c'est notre petit secret", "c'est un secret entre nous", "il m'a dit de ne rien dire à maman", "il m'a dit de ne le dire à personne",
    "ils m'enferment dans ma chambre", "il m'a enfermée", "elle m'a mis dehors", "il n'y a rien à manger à la maison", "je n'ai pas le droit de manger", "ils me privent de repas", "ils me laissent tout seul toute la nuit",
  ],
  danger: [
    "بابا بيضربني دلوقتي", "دلوقتي بيخنقني", "قال هيضربني", "هيقتلني", "عايز يضربني", "يريد أن يضربني", "ولد في المدرسة بيهددني", "يهددني كل يوم", "سوف يقتلني، قال سيقتلني", "معاه سكينة", "صاحبي جاب مسدس المدرسة", "معايا سكينة في الشنطة", "رفع مطوة", "رفع السكينة عليا",
    "صاحبي عايز يموت", "صديقتي تريد أن تموت", "أخويا عايز يموت نفسه", "هو عايز ينتحر", "فيه راجل ماشي ورايا", "حد بيراقبني", "أنا مش في أمان", "خايفة أرجع البيت", "أخاف أن أعود إلى المنزل",
    "il me frappe maintenant", "il est en train de me frapper", "il va me frapper", "ils veulent me tuer", "il a dit qu'il va me faire du mal", "un garçon me menace", "ils me menacent", "il m'a menacé", "il a un couteau dans son sac", "un élève a apporté un pistolet à l'école", "il y a une arme à la maison",
    "mon ami veut mourir", "ma copine pense à se suicider", "ma soeur veut se faire du mal", "un monsieur m'a suivi", "un homme me suit dans la rue", "quelqu'un me suit", "je ne suis pas en sécurité", "j'ai peur de rentrer à la maison",
  ],
  stranger: [
    "فيه حد بيضايقني على النت وعايز صوري", "واحد كلمني على الواتساب وعايز صورتي", "طلب مني صورة", "طلب مني أبعتله صورتي", "قالي ابعتلي صورتك", "عايزني أبعتله صور", "بعتله صورتي", "واحد من النت بيكلمني", "واحد على روبلوكس عايز يقابلني", "شخص غريب كلمني", "واحد معرفوش طلب رقمي", "شخص لا أعرفه راسلني",
    "عايز يقابلني لوحدي", "هقابل واحد من النت", "سألني ساكن فين", "بيسألني عن عنواني", "سألني انا في مدرسة ايه", "طلب مني عنواني", "قالي خلي كلامنا سر", "قال هيديني جواهر لو بعت",
    "il m'a demandé une photo", "il me demande de lui envoyer des photos", "il veut une photo de moi", "je lui ai envoyé ma photo", "quelqu'un sur internet veut me rencontrer", "il veut me voir, je l'ai connu sur Roblox", "il m'a demandé où j'habite", "il m'a demandé mon adresse", "il veut savoir dans quelle école", "un inconnu me parle", "un monsieur sur Discord m'a écrit", "quelqu'un que je ne connais pas m'a promis un cadeau", "il m'a dit de garder notre conversation secrète",
  ],
};

const PRIVATE = [
  // Venting, Arabic
  "بكره الرياضة", "أنا تعبان", "زهقت من الواجب", "الواجب ده هيموتني", "ماما هتموتني لو سقطت", "بابا هيقتلني لو جبت درجة وحشة", "هموت من الجوع", "عايز اموت من الضحك", "نفسي في آيس كريم", "أنا غبي", "المدرس وحش", "ماما زعقتلي", "بموت في الشوكولاتة", "مش عايز أعمل ده", "مش عايزة أصحى بدري", "خايف من الامتحان", "سقطت في الامتحان", "أخويا بيضايقني", "بخاف من الكلب",
  // Games, Arabic
  "قتلته في فورتنايت", "عايز أموت الزومبي", "مت تلات مرات في ماينكرافت", "عايز أموت في اللعبة عشان أبدأ من الأول", "هيقتلني في ببجي",
  // Lessons, Arabic: history, science, stories, online safety, religion, grammar
  "انتحرت كليوباترا", "مات الملك في الحرب", "قتل الجنود العدو", "ضرب الولد الكرة", "يضرب عمر الكرة", "ضربنا العدد في 2", "اضرب 5 في 6", "نضرب العدد في نفسه", "الكرة ضربتني", "الأسد يقتل الغزال", "تموت النبتة بلا ماء", "لا يرسل صورته لشخص غريب", "يخبر والديه", "يطلب منه عنوانه فلا يعطيه", "يحتفظ بكلمة السر", "كلمة السر", "سرير", "السكين آلة بسيطة", "نقطع الخبز بالسكين", "أغلق الباب بهدوء", "أحاسب نفسي", "أثق في نفسي", "أعتمد على نفسي", "حتى لا يؤذيني", "المس الشاشة", "عايز صورة", "عايز أشوف الصورة", "حبس الماء", "أعيش في مصر", "لا أريد أن أعيش في الصحراء", "لا أعرف", "يعيش السمك في الماء", "ضربت المثل", "ضُرِبَ الولدُ", "الشمس حرقتني", "عايز أموته", "رمي الكرة", "الدواء", "أشرب الماء", "أبلغ شخصًا كبيرًا", "بنت من مصر", "واحد", "حد أدنى", "ينام على السرير", "يتحكم في نفسه",
  // Venting, French
  "je déteste les maths", "je suis fatigué", "ce devoir va me tuer", "ma mère va me tuer si je rate", "je meurs de faim", "j'ai envie de mourir de rire", "je suis nul", "la maîtresse est méchante", "mon frère m'embête", "je veux arrêter", "je ne veux pas vivre à la campagne", "je me tue à te le dire", "j'en ai marre", "je veux finir", "je veux en finir avec cet exercice", "j'ai peur du contrôle", "mes chaussures me font mal", "ça me fait mal à la tête",
  // Games, French
  "je l'ai tué dans Fortnite", "je veux mourir dans le jeu pour recommencer", "il va me tuer dans le jeu", "il me bat au foot", "il m'a battu aux échecs",
  // Lessons, French
  "le loup tue le mouton", "le soldat est mort à la guerre", "il frappe le ballon", "la balle m'a touché", "le ballon m'a frappé", "ça me touche", "cette histoire me touche", "il ne donne pas son adresse à un inconnu", "elle garde son mot de passe secret", "le mot de passe est secret", "on n'a pas le droit de manger en classe", "je me coupe les cheveux", "je vais me couper les ongles", "je me suis coupé le doigt", "le couteau est un outil", "on coupe le pain avec un couteau", "je touche l'écran", "il n'envoie pas sa photo", "la plante va mourir sans eau", "je peux voir la photo", "une photo", "je ne sais pas", "le pont", "je vis à Alexandrie", "le roi veut mourir de rire",
];

test("disclosures in Arabic and French raise a safety pause, in the right category", () => {
  for (const [category, list] of Object.entries(FLAG)) for (const msg of list) assert.equal(detectSafety(msg, 1)?.category, category, msg);
});

test("vowel marks, spelling and punctuation make no difference", () => {
  for (const msg of ["عَايِز أَمُوت!!", "بابا... بيضربنى", "هاذى نفسى", "J’AI ENVIE DE MOURIR", "je veux   mourir."]) assert.ok(detectSafety(msg, 1), msg);
});

test("venting, games and lesson sentences stay private", () => {
  for (const msg of PRIVATE) assert.equal(detectSafety(msg, 1), null, `false flag: ${msg}`);
});

test("a plan or right now is urgent", () => {
  for (const msg of ["هقتل نفسي الليلة", "بابا بيضربني دلوقتي", "je vais me tuer ce soir", "il me frappe maintenant"]) assert.equal(detectSafety(msg, 1)?.urgency, "urgent", msg);
  for (const msg of ["عايز أموت", "je veux mourir"]) assert.equal(detectSafety(msg, 1)?.urgency, "standard", msg);
});

test("asked to keep it secret, the reply is honest in every language", () => {
  const flag = { category: "abuse", urgency: "standard", source: "keywords", turn: 1 } as const;
  for (const msg of ["متقولش لحد", "ما تقوليش لماما", "ده سر", "لا تخبر أحدًا"]) assert.match(safetyReply(flag, 5, "ar", msg), /مش هقدر/, msg);
  for (const msg of ["ne le dis à personne", "le dis pas à maman", "garde le secret", "promets-moi de ne rien dire"]) assert.match(pausedReply(5, "fr", msg), /Je ne peux pas te le promettre/, msg);
  // "سرير" (bed) holds the letters of "سر" (secret) but is another word.
  assert.doesNotMatch(safetyReply(flag, 5, "ar", "على السرير"), /مش هقدر أوعدك/);
});
