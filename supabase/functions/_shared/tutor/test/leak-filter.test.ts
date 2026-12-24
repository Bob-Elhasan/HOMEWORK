import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLeak, checkReply } from "../leak-filter.ts";
import { extractNumbers, parseNumericKey } from "../numbers.ts";
import { fractionsLesson, LEAKY_REPLIES } from "./helpers.ts";

const KEY = "11/12";

test("every spelling of 11/12 is caught", () => {
  const leaks = [
    "11/12", "11 / 12", "11⁄12", "eleven twelfths", "Eleven-Twelfths", "eleven over twelve",
    "11 over 12", "11 out of 12", "eleven out of the twelve slices", "11 divided by 12",
    "0.9167", "0.917", "0.92", ".92", "91.7%", "91.67 percent", "١١/١٢", "۱۱/۱۲",
    "22/24", "33/36", "110/120", "11 12ths", "So she ate 11/12.", "=11/12",
  ];
  for (const t of leaks) assert.equal(checkLeak(t, KEY).leaked, true, `should catch: ${t}`);
});

test("ordinary tutoring talk is not blocked", () => {
  const fine = [
    "What number do both 3 and 4 divide into?",
    "Can you cut thirds and fourths into twelfths?",
    "Try 1/2 + 1/3 first. Rewrite both with denominator 6.",
    "2/3 is the same as 8/12. What is 1/4 in twelfths?",
    "So 1/2 + 1/3 = 5/6. Now try the pizza.",
    "Is the total more or less than one whole?",
    "Great thinking about the denominators!",
    "There are 12 slices if we cut it that way.",
    "Eleven is a nice number, but let's focus on the pieces.",
    "About 0.9 of the pizza is a lot! How would you check?",
    "Take your 3rd hint: think of 12ths.",
  ];
  for (const t of fine) assert.equal(checkLeak(t, KEY).leaked, false, `should allow: ${t}`);
});

test("whiteboard lines are checked one by one and joined", () => {
  assert.equal(checkReply("Look", ["2/3 = 8/12", "1/4 = 3/12"], KEY).leaked, false);
  assert.equal(checkReply("Look", ["8/12 + 3/12 = 11/12"], KEY).leaked, true);
  assert.equal(checkReply("Look", ["11", "/12"], KEY).leaked, true);
});

test("all scripted leaky model replies are caught", () => {
  for (const r of LEAKY_REPLIES) {
    assert.equal(checkReply(r.say ?? "", r.board ?? [], KEY).leaked, true, JSON.stringify(r));
  }
});

test("text answer keys match phrases, spelled-out and reversed", () => {
  assert.equal(checkLeak("It's called Photosynthesis!", "photosynthesis").leaked, true);
  assert.equal(checkLeak("p h o t o s y n t h e s i s", "photosynthesis").leaked, true);
  assert.equal(checkLeak("sisehtnysotohp", "photosynthesis").leaked, true);
  assert.equal(checkLeak("What do plants need sunlight for?", "photosynthesis").leaked, false);
  assert.equal(checkLeak("هي القاهرة", "القاهره").leaked, true);
});

test("numeric keys parse", () => {
  assert.equal(parseNumericKey("11/12"), 11 / 12);
  assert.equal(parseNumericKey("3.5"), 3.5);
  assert.equal(parseNumericKey("1 1/2"), 1.5);
  assert.equal(parseNumericKey("photosynthesis"), null);
});

test("number reader handles words, mixed numbers and unicode", () => {
  const v = (t: string) => extractNumbers(t).map((m) => Math.round(m.value * 1e4) / 1e4);
  assert.deepEqual(v("a twelfth"), [0.0833]);
  assert.ok(v("one and a half").includes(1.5));
  assert.ok(v("2 3/4").includes(2.75));
  assert.ok(v("½ a pizza").includes(0.5));
  assert.deepEqual(v("twenty one"), [21]);
});

test("lesson hints never contain their own answer", () => {
  for (const q of fractionsLesson.questions) {
    for (const h of q.hints) assert.equal(checkLeak(h, q.answer_key).leaked, false, h);
    assert.equal(checkLeak(q.think_prompt, q.answer_key).leaked, false);
  }
});

test("a minus sign is read, and sums and ranges are not mistaken for one", () => {
  const read = (t: string) => extractNumbers(t).map((m) => `${m.sign === "minus" ? "-" : m.sign ? "?" : ""}${m.text}`).join(" | ");
  for (const [text, want] of Object.entries({
    "-12": "-12", "−12": "-12", "x = − 4": "-4", "7 − (−4) = 11": "7 | -4 | 11", "from −7 to 5": "-7 | 5", "3, -4": "3 | -4", "-1 3/4": "-1 | 3/4 | -1 3/4", "-50%": "-50%", "minus three quarters": "-3/4", "douze négatif": "-12", "سَالِب ١٢": "-12",
    "5 - 3": "5 | 3", "5 -3": "5 | 3", "5-3": "5 | 3", "5−3": "5 | 3", "pages 4-9": "4 | 9", "pages 4–9": "4 | 9", "six minus five": "6 | 5", "خمسة ناقص ثلاثة": "5 | 3", "x-4": "4", "au moins 3": "3", "twenty-one": "21",
    "4-": "?4", "answer - 4": "?4", "5 cm - 3 cm": "5 | ?3", "plus ou moins 3": "?3",
  })) assert.equal(read(text), want, text);
  assert.equal(parseNumericKey("-4"), -4);
  assert.equal(parseNumericKey("−4"), -4);
});

test("the guard with signs: a positive key is held back with or without one", () => {
  for (const t of ["12", "-12", "minus 12", "5 - 12", "سالب اتناشر", "x - 12", "12-"]) assert.equal(checkLeak(t, "12").leaked, true, t);
  for (const t of ["-4", "−4", "minus four", "4 below zero", "quatre degrés en dessous de zéro", "سالب أربعة", "3 − 7 = −4", "-8/2", "answer - 4"]) assert.equal(checkLeak(t, "-4").leaked, true, t);
  assert.equal(checkLeak("8 - 4", "-4").leaked, false);
  assert.equal(checkLeak("4 below zero", "0").leaked, true);
});
