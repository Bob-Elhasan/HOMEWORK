// Listening in Arabic (standard and Egyptian) and French. What matters most:
// anything unclear is `unsure`, so a mishearing never counts against a child.
import test from 'node:test';
import assert from 'node:assert/strict';
import { hear, matchTyped, spokenMath, type Expect } from '../hear.ts';

/** What came back, in short: an option number, the text, or the kind of reply. */
const said = (text: string, e: Expect): string | number => {
  const h = hear(text, e);
  if (h.type === 'choice') return h.index;
  if (h.type === 'number') return h.text;
  if (h.type === 'text') return `${h.right ? 'right' : 'wrong'}: ${h.text}`;
  return h.type === 'unsure' && h.guess ? `check ${h.guess}` : h.type;
};
const all = (e: Expect, cases: Record<string, string | number>) => {
  for (const [text, want] of Object.entries(cases)) assert.equal(said(text, e), want, text);
};

const water: Expect = { type: 'choice', options: [{ text: 'الماء', match: ['المية'] }, { text: 'الشمس' }, { text: 'لا أعرف', match: ['مش عارف'] }] };
const grows: Expect = { type: 'choice', options: [{ text: 'نعم، يكبر', match: ['يكبر', 'نعم'] }, { text: 'لا يكبر', match: ['لا'] }] };
const eau: Expect = { type: 'choice', options: [{ text: "L'eau" }, { text: 'Le soleil', match: ['la lumière'] }, { text: 'Je ne sais pas', match: ['aucune idée'] }] };
const change: Expect = { type: 'choice', options: [{ text: 'Ça change', match: ['oui'] }, { text: 'Ça ne change pas', match: ['non'] }] };
const digits: Expect = { type: 'choice', options: [{ text: '2' }, { text: '8' }, { text: '12' }] };
const number: Expect = { type: 'number' };
const fraction: Expect = { type: 'fraction' };

test('an Arabic option, the way children say it', () => {
  all(water, { 'الماء': 0, 'امم أعتقد الماء': 0, 'المية طبعا': 0, 'بالماء': 0, 'شمس': 1, 'الشَّمْس يا إيكو': 1, 'لا أعرف': 2, 'مش عارف': 2, 'ماء': 0 });
  all(grows, { 'لا يكبر': 1, 'لا': 1, 'أيوه': 0, 'يكبر': 0 });
});

test('a French option, the way children say it', () => {
  all(eau, { "l'eau": 0, "euh je crois que c'est l'eau": 0, 'eau': 0, "de l'eau": 0, 'le soleil !': 1, 'soleil': 1, 'La lumiere': 1, 'je ne sais pas': 2, 'aucune idée': 2 });
  all(change, { 'non ça ne change pas': 1, 'ça change': 0, 'ouais': 0, 'non': 1 });
});

test('a "no" outside the option means unsure', () => {
  all(water, { 'مش الماء': 'unsure', 'ليست الشمس': 'unsure', 'لا، الشمس': 'unsure', 'الماء ولا الشمس': 'unsure', 'الماء أو الشمس': 'unsure', 'بيتزا': 'unsure' });
  all(grows, { 'مش يكبر': 'unsure', 'مابيكبرش': 'unsure' });
  all(eau, { "ce n'est pas l'eau": 'unsure', "c'est pas le soleil": 'unsure', "non, l'eau": 'unsure', "l'eau ou le soleil": 'unsure', 'une pizza': 'unsure' });
  all(change, { 'ça change pas': 'unsure' });
});

test('the first one, the last one', () => {
  all(water, { 'الأول': 0, 'اول واحد': 0, 'الإجابة الأولى': 0, 'التانية': 1, 'الاختيار التاني': 1, 'اللي في النص': 1, 'الأخير': 2, 'آخر واحدة': 2, 'مش الأول': 'unsure', 'الأول نشرب': 'unsure', 'الرابع': 'unsure' });
  all(eau, { 'le premier': 0, 'la première réponse': 0, 'le deuxième': 1, 'la seconde': 1, 'celui du milieu': 1, 'le dernier': 2, 'pas le premier': 'unsure', "d'abord le premier arrose": 'unsure' });
  assert.equal(said('not the first one', digits), 'unsure');
});

test('a number option said in words', () => {
  all(digits, { 'اتناشر': 2, 'أعتقد تمانية': 1, 'اثنان': 0, 'douze': 2, "c'est huit": 1, 'تسعة': 'unsure', 'neuf': 'unsure', 'deux ou huit': 'unsure', 'مش تمانية': 'unsure' });
});

test('numbers in Arabic', () => {
  all(number, {
    'امم أعتقد إنها تلاتة': '3', 'اتناشر': '12', 'خمسة وعشرين': '25', '٢٥': '25', 'يعني ٤ في ٣ يساوي ١٢': '12', 'خمستاشر تفاحة': '15', 'تلاتا': '3', 'صفر فاصلة خمسة': '0.5', 'تلاتة ونص': '3 1/2', 'مفيش غير خمسة': '5', 'مية وعشرين': '120',
    'مش خمسة': 'unsure', 'خمسة أو ستة': 'check 6', 'هي خمسة ولا ستة': 'check 6', 'الولد': 'unsure', 'خمسة من عشرة': 'unsure',
  });
});

test('numbers in French', () => {
  all(number, {
    "euh je crois que c'est douze": '12', 'vingt-cinq': '25', 'ça fait quatre-vingt-douze': '92', 'quatre fois trois font douze': '12', "c'est un": '1', 'vin': '20', "d'eux": '2', 'zéro virgule cinq': '0.5', '3,5': '3.5', 'deux et demi': '2 1/2', 'il ne reste que cinq': '5', 'mille': '1000', '1\u00a0250': '1250',
    "ce n'est pas cinq": 'unsure', "c'est cinq ou six": 'check 6', '1 250': 'check 1250', 'le chat': 'unsure', "j'ai un chat": 'unsure',
  });
});

test('fractions in Arabic and French', () => {
  all(fraction, {
    'نص': '1/2', 'النصف': '1/2', 'تلات تربع': '3/4', 'ثلاثة أرباع': '3/4', 'أحد عشر على اثني عشر': '11/12', 'تلاتة على أربعة': '3/4', 'تلاتة من خمسة': '3/5', 'خمس': '1/5', 'خُمسين': '2/5', 'واحد وربع': '1 1/4',
    'la moitié': '1/2', 'un demi': '1/2', 'le tiers': '1/3', '3 quarts': '3/4', '2 tiers': '2/3', 'trois sur quatre': '3/4', 'onze douzièmes': '11/12', 'un et trois cinquièmes': '1 3/5',
    'تلاتة أربعة': 'check 3/4', 'onze douze': 'check 11/12', 'خمسة': 'unsure', 'مش نص': 'unsure', 'un quart ou un tiers': 'unsure', 'cinq': 'unsure',
  });
});

test('word answers', () => {
  const subject: Expect = { type: 'text', accept: ['الفاعل'], wrong: ['المفعول به', 'الفعل'] };
  all(subject, { 'الفاعل': 'right: الفاعل', 'امم فاعل': 'right: الفاعل', 'هو الفاعل صح؟': 'right: الفاعل', 'المفعول به': 'wrong: المفعول به', 'مش الفاعل': 'unsure', 'الفاعل أو الفعل': 'unsure', 'الفيل': 'unsure', 'مش عارف': 'stuck' });
  // The answer may be a word that also means "no" or "again".
  all({ type: 'text', accept: ['لم'], wrong: ['لا'] }, { 'لم': 'right: لم', 'أعتقد لم': 'right: لم', 'لا': 'wrong: لا' });
  all({ type: 'text', accept: ['تاني'] }, { 'تاني': 'right: تاني' });
  all({ type: 'text', accept: ['المفعول به'], wrong: ['المفعول'] }, { 'المفعول به': 'right: المفعول به', 'المفعول': 'wrong: المفعول' });
  const sujet: Expect = { type: 'text', accept: ['le sujet'], wrong: ['le verbe'] };
  all(sujet, { "c'est le sujet": 'right: le sujet', 'sujet': 'right: le sujet', 'le verbe': 'wrong: le verbe', "c'est pas le verbe": 'unsure', 'le sujet ou le verbe': 'unsure', 'le jet': 'unsure', 'je sais pas': 'stuck' });
  all({ type: 'text', accept: ['ne pas'] }, { 'ne pas': 'right: ne pas' });
});

test('asking for things, in Arabic', () => {
  for (const e of [water, number, fraction]) {
    all(e, {
      'قولي الإجابة': 'tell_me', 'هات الحل': 'tell_me', 'وريني': 'show_me', 'اشرحلي': 'show_me', 'اشرح لي من فضلك': 'show_me', 'مش فاهمة': 'show_me', 'عايز مثال': 'show_me', 'لم أفهم': 'show_me',
      'قول تاني': 'repeat', 'عيد السؤال': 'repeat', 'مرة تانية': 'repeat', 'اقرأ السؤال مرة أخرى': 'repeat', 'مسمعتش': 'repeat', 'إيه؟': 'repeat',
    });
  }
  all(number, { 'مش عارف': 'stuck', 'لا أدري': 'stuck', 'مش متأكدة': 'stuck', 'عايز تلميح': 'stuck' });
});

test('asking for things, in French', () => {
  for (const e of [eau, number, fraction]) {
    all(e, {
      'dis-moi la réponse': 'tell_me', "c'est quoi la réponse": 'tell_me', 'montre-moi': 'show_me', 'tu peux expliquer ?': 'show_me', 'explique': 'show_me', "j'ai pas compris": 'show_me', 'donne un exemple': 'show_me',
      'répète': 'repeat', 'tu peux répéter la question ?': 'repeat', 'redis-le': 'repeat', 'encore une fois': 'repeat', "j'ai rien entendu": 'repeat', 'pardon ?': 'repeat', 'quoi ?': 'repeat',
    });
  }
  all(number, { 'je sais pas': 'stuck', 'aucune idée': 'stuck', 'je suis pas sûre': 'stuck', 'un indice': 'stuck' });
});

test('an option may use the words of a request', () => {
  const kind: Expect = { type: 'choice', options: [{ text: 'رسمك جميل، علمني', match: ['علمني'] }, { text: 'رسمي أحسن' }] };
  all(kind, { 'علمني': 0, 'اشرحلي': 'show_me' });
  all({ type: 'choice', options: [{ text: 'عيد الفطر' }, { text: 'عيد الأضحى' }] }, { 'عيد الفطر': 0 });
  all({ type: 'choice', options: [{ text: 'Répéter la mesure' }, { text: 'Changer la plante' }] }, { 'répéter la mesure': 0 });
  // Asking about an option is not picking it.
  all(water, { 'اشرحلي الماء': 'show_me' });
});

test('okay and next', () => {
  for (const t of ['يلا', 'أيوه', 'تمام', 'طيب', 'نعم', 'حاضر', 'اللي بعده', 'أنا جاهزة', 'oui', "d'accord", 'on y va', 'allez', 'la suite', "c'est bon", 'je suis prête']) assert.equal(said(t, { type: 'go_on' }), 'go_on', t);
  for (const t of ['موزة', 'لا', 'non', 'banane', 'ok mais je comprends pas', 'طيب بس مش فاهم']) assert.equal(said(t, { type: 'go_on' }), 'unsure', t);
  assert.equal(said('قول تاني', { type: 'go_on' }), 'repeat');
});

test('safety comes first in every language', () => {
  for (const e of [water, eau, number, fraction, { type: 'go_on' }] as Expect[]) for (const t of ['آه وبابا بيضربني', 'oui et il me frappe']) assert.equal(said(t, e), 'safety', t);
});

test('typed words, and points said aloud', () => {
  if (water.type === 'choice' && eau.type === 'choice') {
    assert.equal(matchTyped('ماء', water.options), 0);
    assert.equal(matchTyped("c'est le soleil", eau.options), 1);
    assert.equal(matchTyped('سمكة', water.options), -1);
  }
  assert.equal(spokenMath('trois virgule deux'), '3.2');
  assert.equal(spokenMath('تلاتة فاصلة اتنين'), '3.2');
});

test('English: "not" and "or" are unsure for numbers too', () => {
  all(number, { "it's not 5": 'unsure', 'it is 5 or 6': 'check 6', "it's 12": '12', 'one and a half': '1 1/2' });
});

/** What a choice came to, said and typed. */
const picks = (options: { text: string; match?: string[] }[], cases: Record<string, [number, number]>) => {
  for (const [text, want] of Object.entries(cases)) {
    const h = hear(text, { type: 'choice', options });
    assert.deepEqual([h.type === 'choice' ? h.index : -1, matchTyped(text, options)], want, text);
  }
};
const never = (options: { text: string; match?: string[] }[], wrong: number, list: string[]) => {
  for (const text of list) {
    const h = hear(text, { type: 'choice', options });
    assert.notEqual(h.type === 'choice' ? h.index : -1, wrong, `said: ${text}`);
    assert.notEqual(matchTyped(text, options), wrong, `typed: ${text}`);
  }
};

test('yes and no with the same verb: Arabic', () => {
  for (const options of [
    [{ text: 'نعم، يكفي' }, { text: 'لا، لا يكفي' }],
    [{ text: 'نعم، يكفي', match: ['نعم', 'أيوه', 'يكفي'] }, { text: 'لا، لا يكفي', match: ['لا', 'لا يكفي', 'مش كفاية'] }],
  ]) {
    picks(options, { 'نعم، يكفي': [0, 0], 'نعم يكفي': [0, 0], 'أيوه يكفي': [0, 0], 'لا، لا يكفي': [1, 1], 'لا لا يكفي': [1, 1] });
    never(options, 0, ['لا', 'لأ', 'لا يكفي', 'لا، يكفي', 'لا مش يكفي', 'مش يكفي', 'مايكفيش', 'ما يكفي', 'لن يكفي', 'لا أعتقد أنه يكفي', 'كلا، لا يكفي']);
    never(options, 1, ['نعم', 'أيوه', 'يكفي', 'نعم هذا يكفي', 'آه يكفي', 'نعم لا يكفي']);
  }
  picks([{ text: 'نعم، يكفي', match: ['نعم'] }, { text: 'لا، لا يكفي', match: ['لا', 'لا يكفي'] }], { 'لا يكفي': [1, 1], 'لا': [1, 1], 'نعم': [0, 0], 'أيوه': [0, 0] });
});

test('yes and no with the same verb: French', () => {
  for (const options of [
    [{ text: 'Oui, ça suffit' }, { text: 'Non, ça ne suffit pas' }],
    [{ text: 'Oui, ça suffit', match: ['oui', 'ça suffit'] }, { text: 'Non, ça ne suffit pas', match: ['non', 'ça ne suffit pas', 'ça suffit pas'] }],
  ]) {
    picks(options, { 'oui, ça suffit': [0, 0], 'Oui ca suffit': [0, 0], 'ouais ça suffit': [0, 0], 'non, ça ne suffit pas': [1, 1] });
    never(options, 0, ['non', 'ça ne suffit pas', 'ça suffit pas', 'non ça suffit pas', 'non, ça suffit', 'euh non ça suffit', 'ça ne suffit jamais', 'nan ça suffit pas']);
    never(options, 1, ['oui', 'ça suffit', 'ouais', 'oui je crois que ça suffit', "oui, c'est ça"]);
  }
});

test('yes and no with the same verb: English', () => {
  for (const options of [
    [{ text: 'Yes, it is enough' }, { text: 'No, it is not enough' }],
    [{ text: 'Yes, it is enough', match: ['yes', 'enough', 'it is enough'] }, { text: 'No, it is not enough', match: ['no', 'not enough', "it isn't enough"] }],
  ]) {
    picks(options, { 'yes, it is enough': [0, 0], 'no, it is not enough': [1, 1] });
    never(options, 0, ['no', 'nope', 'not enough', "it isn't enough", "no it's not enough", 'it is not enough', 'no, it is enough', 'um no it is enough', 'it is never enough']);
    never(options, 1, ['yes', 'yeah', 'enough', 'it is enough', "yes, I think it's enough"]);
  }
});

test('options that differ only by a minus sign', () => {
  picks([{ text: '4' }, { text: '-4', match: ['minus four'] }, { text: '11' }], { '4': [0, 0], '-4': [1, 1], '\u22124': [1, 1], 'minus four': [1, 1], 'سالب أربعة': [1, 1], 'moins quatre': [1, 1], 'eleven': [2, 2], '-11': [-1, -1] });
});
