// Numbers said in Arabic (standard and Egyptian) and French. The leak guard
// and the grader both rely on this.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLeak } from "../leak-filter.ts";
import { extractNumbers, parseNumericKey } from "../numbers.ts";
import { numberWordsToDigits } from "../number-words.ts";

/** Every reading, as the reader writes it. */
const read = (t: string) => extractNumbers(t).map((m) => m.text).join(" | ");
const all = (cases: Record<string, string>) => {
  for (const [said, want] of Object.entries(cases)) assert.equal(read(said), want, said);
};

test("Arabic whole numbers, standard and Egyptian", () => {
  all({
    "صفر": "0", "واحد": "1", "اتنين": "2", "اثنان": "2", "تلاتة": "3", "ثلاثٌ": "3", "أربعة": "4", "خمس تفاحات": "5", "ستة": "6", "سبعة": "7", "تمانية": "8", "ثَمَانِيَة": "8", "تسعة": "9", "عشرة": "10",
    "أحد عشر": "11", "إحدى عشرة": "11", "حداشر": "11", "اثنا عشر": "12", "اتناشر": "12", "تلتاشر": "13", "خمسة عشر": "15", "خمستاشر": "15", "تمنتاشر": "18", "تسعتاشر": "19",
    "خمسة وعشرون": "25", "خمسة وعشرين": "25", "خمسة و عشرين": "25", "الخمسة والعشرون": "25", "تسعة وتسعون": "99",
    "مئة": "100", "مائة وخمسة وعشرون": "125", "مية وعشرة": "110", "مئتان": "200", "تلتمية": "300", "خمسمئة وستون": "560", "تسع مئة": "900",
    "ألف": "1000", "ألفان وستة وعشرون": "2026", "ثلاثة آلاف ومئتان": "3200", "أحد عشر ألفًا": "11000", "٣ آلاف": "3000", "مليون": "1000000",
    "بخمسة": "5", "وستة": "6", "خمسة وثلاثة": "5 | 3", "خمسة، عشرون": "5 | 20",
  });
});

test("Arabic fractions, decimals and percents", () => {
  all({
    "نصف": "1/2", "نص": "1/2", "ثلث": "1/3", "ربع": "1/4", "ثلثان": "2/3", "تلتين": "2/3", "ثلاثة أرباع": "3/4", "تلات تربع": "3/4", "3 أرباع": "3/4", "خُمسان": "2/5", "خمس الكعكة": "1/5", "أكل نصفها": "1/2",
    "أحد عشر على اثني عشر": "11/12", "3 على 4": "3/4", "٣ من ٥": "3 | 5 | 3/5", "ثلاثة أجزاء من أربعة": "3 | 4 | 3/4",
    "واحد ونصف": "1 | 1/2 | 1 1/2", "تلاتة ونص": "3 | 1/2 | 3 1/2",
    "صفر فاصلة خمسة": "0.5", "ثلاثة فاصلة صفر خمسة": "3.05", "٣٫٥": "3.5", "٣،٥": "3.5", "خمسين في المية": "50%", "خمسة وعشرون بالمئة": "25%",
  });
});

test("Arabic words that only look like numbers", () => {
  // The text, the price, each one, Monday, "I am not", a sum still to be worked out.
  all({ "اقرأ النص": "", "ما ثمن الكتاب؟": "", "كل واحد أخذ أربعة": "4", "يوم الاثنين": "", "لستُ هنا": "", "نقسم 54 على 20": "54 | 20", "12 على 3": "12 | 3" });
});

test("French whole numbers", () => {
  all({
    "zéro": "0", "un": "1", "deux": "2", "six": "6", "neuf": "9", "onze": "11", "seize": "16", "dix-sept": "17", "dix huit": "18", "vingt et un": "21", "vingt-deux": "22",
    "soixante-dix": "70", "soixante et onze": "71", "soixante-dix-neuf": "79", "quatre-vingts": "80", "quatre-vingt-un": "81", "quatre-vingt-douze": "92", "quatre vingt dix neuf": "99", "septante": "70",
    "cent": "100", "cent vingt-cinq": "125", "deux cents": "200", "deux cent trois": "203", "mille": "1000", "trois mille deux cents": "3200", "3 mille": "3000", "deux mille vingt-six": "2026",
    "un plus un": "1 | 1", "un, deux, trois": "1 | 2 | 3", "euh je crois que c'est douze": "12",
  });
});

test("French fractions, decimals and percents", () => {
  all({
    "un demi": "1/2", "un tiers": "1/3", "le quart": "1/4", "trois quarts": "3/4", "deux cinquièmes": "2/5", "onze douzièmes": "11/12", "trois dix-septièmes": "3/17", "quatre vingt-cinquièmes": "4/25",
    "onze sur douze": "11/12", "une part sur quatre": "1 | 4 | 1/4", "deux et demi": "2 | 1/2 | 2 1/2", "deux heures et demie": "2 | 1/2 | 2 1/2",
    "zéro virgule cinq": "0.5", "zéro virgule zéro cinq": "0.05", "trois virgule quatorze": "3.14", "0,25": "0.25", "cinquante pour cent": "50%", "1 000": "1000", "250 000": "250000", "12\u202f500": "12500",
  });
});

test("French words that only look like numbers", () => {
  all({ "il y a un gâteau": "", "une demi-droite": "", "l'un et l'autre": "", "12 divisé par 5": "12 | 5", "3 unités et 5 centièmes": "3 | 5/100" });
});

test("English is read as before", () => {
  for (const t of ["a cent", "five cents", "3 quarts of milk", "The UN", "two tiers", "eleven twelfths"]) assert.equal(numberWordsToDigits(t), t);
  all({ "25 cents": "25", "3 quarts of milk": "3", "(2,3)": "2 | 3", "2,4,6": "2 | 4 | 6", "1,250": "1 | 250", "one and a half": "1 | 1/2 | 1 and 1/2", "50 100 150": "50 | 100 | 150" });
});

test("a key can be written with a decimal comma", () => {
  assert.equal(parseNumericKey("3,5"), 3.5);
  assert.equal(parseNumericKey("خمسة"), null);
});

test("the leak guard catches an answer given away as a word", () => {
  const leaks: [string, string][] = [
    ["الناتج هو خمسة وعشرون.", "25"], ["إذن بقي معه حداشر.", "11"], ["أَكَلَ ثَلَاثَةَ أَرْبَاعِ الكعكة", "3/4"], ["أكل أحد عشر جزءًا من اثني عشر", "11/12"], ["الجواب نصف", "0.5"], ["هي صفر فاصلة خمسة", "1/2"], ["لدينا ثلاثمئة وستون", "360"], ["بخمسة جنيهات", "5"],
    ["La réponse est vingt-cinq.", "25"], ["Il a mangé les trois quarts.", "3/4"], ["onze parts sur douze", "11/12"], ["Ça fait zéro virgule cinq.", "1/2"], ["Il en reste quatre-vingt-douze.", "92"], ["Il en reste un.", "1"], ["On trouve 3,5.", "3.5"], ["Le total est 1 250.", "1250"],
  ];
  for (const [line, key] of leaks) assert.equal(checkLeak(line, key).leaked, true, `should catch ${key}: ${line}`);
  const fine: [string, string][] = [
    ["نقسم 54 على 20.", "2.7"], ["كم قطعة أكل عمر؟", "3"], ["اقرأ النص", "1/2"], ["كل واحد أخذ نصيبه", "1"], ["خمس تفاحات", "1/5"], ["لدينا خمسة وعشرون", "5"],
    ["Il y a un gâteau.", "1"], ["Écris 3 unités et 5 centièmes.", "3.05"], ["Voici vingt-cinq billes.", "5"], ["Trace une demi-droite.", "1/2"], ["On a 2,5 litres.", "5"],
  ];
  for (const [line, key] of fine) assert.equal(checkLeak(line, key).leaked, false, `should allow ${key}: ${line}`);
});

test("a stray dash at the end is read, not a crash", () => {
  for (const t of ["un et-", "trois quarts-", "vingt-", "et \u2212", "سالب-"]) assert.doesNotThrow(() => extractNumbers(t), t);
});
