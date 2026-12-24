// Small helpers for matching Arabic with plain rules.
//
// JavaScript's \b only knows Latin letters, so "سر" would be found inside
// "سرير". Every Arabic pattern goes through `arabic()`, which matches whole
// words. Patterns are written in the spelling `normalizeText` produces:
// أ إ آ are ا, ى is ي, ة is ه, ؤ is و, ئ is ي, and there are no vowel marks.

/** A pattern that matches only as whole words, with or without "و" or "ف" in front. */
export const arabic = (body: string): RegExp => new RegExp(`(?<!\\p{L})[وف]?(?:${body})(?!\\p{L})`, "u");

/** Normalises one Arabic word the way `normalizeText` does. */
export const plainArabic = (word: string): string =>
  word
    .normalize("NFD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
