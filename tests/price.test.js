// Ticket #14: 價格題 (US-005), through the Practice module's public interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, fakeSpeaker, pickDate, pickPrice } from './helpers.js';

// Start on 14/7 (D1), then switch to 價格題 (1～999) drawing the given prices.
function pricePractice(...prices) {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(14, 7), ...prices.flatMap((p) => pickPrice(p, 1, 9999))]);
  const practice = createPractice({ random, speaker });
  practice.start();
  practice.setPriceRange(1, 9999);
  const view = practice.setQuestionType('price');
  return { practice, speaker, view };
}
const lastSpoken = (speaker) => speaker.calls.filter((c) => c.type === 'speak').at(-1);

test('播放 reads the French number + euros (US-005-A1, BR-014, A-027, SC-033, SC-043)', () => {
  const cases = {
    1: 'un euro',
    2: 'deux euros',
    21: 'vingt et un euros',
    71: 'soixante et onze euros',
    80: 'quatre-vingts euros',
    81: 'quatre-vingt-un euros',
    97: 'quatre-vingt-dix-sept euros',
    100: 'cent euros',
    101: 'cent un euros',
    180: 'cent quatre-vingts euros',
    200: 'deux cents euros',
    201: 'deux cent un euros',
    999: 'neuf cent quatre-vingt-dix-neuf euros',
    1000: 'mille euros',
    1001: 'mille un euros',
    1250: 'mille deux cent cinquante euros',
    2000: 'deux mille euros',
    9999: 'neuf mille neuf cent quatre-vingt-dix-neuf euros',
  };
  for (const [price, text] of Object.entries(cases)) {
    const { practice, speaker } = pricePractice(Number(price));
    practice.play();
    assert.equal(lastSpoken(speaker).text, text, price);
  }
});

test('97 € answered 97: 「答對了！」, 97 €, quatre-vingt-dix-sept euros, no liaison (US-005-A1, BR-015, SC-033)', () => {
  const v = pricePractice(97).practice.checkPrice('97');
  assert.equal(v.result.message, '答對了！');
  assert.deepEqual(v.resultLines, { correct: ['97 €'], fr: 'quatre-vingt-dix-sept euros' });
  assert.deepEqual(v.result.patternNotes, []);
  assert.equal(v.yourAnswerLine, null);
  assert.deepEqual(v.score, { correct: 1, answered: 1 });
  assert.equal(v.inputsEnabled, false);
});

test('97 € answered 87: correct answer with the French in brackets, your answer (US-005-A4, A-029, SC-036)', () => {
  const v = pricePractice(97).practice.checkPrice(87);
  assert.equal(v.result.message, '答錯了');
  assert.deepEqual(v.resultLines, {
    correct: ['正確答案：97 €（', { fr: 'quatre-vingt-dix-sept euros' }, '）'], fr: null,
  });
  assert.equal(v.yourAnswerLine, '你的答案：87 €');
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
});

test('euro liaison marked after un, deux, trois, six, dix, vingt(s), cent(s) only (US-005-A2, A-030, SC-034)', () => {
  const marked = {
    1: 'un‿euro',
    2: 'deux‿euros',
    3: 'trois‿euros',
    6: 'six‿euros',
    10: 'dix‿euros',
    20: 'vingt‿euros',
    21: 'vingt et un‿euros',
    80: 'quatre-vingts‿euros',
    90: 'quatre-vingt-dix‿euros',
    100: 'cent‿euros',
    180: 'cent quatre-vingts‿euros',
    200: 'deux cents‿euros',
  };
  for (const [price, fr] of Object.entries(marked)) {
    const v = pricePractice(Number(price)).practice.checkPrice(price);
    assert.equal(v.result.textFr, fr, price);
    assert.equal(v.result.pattern, 'liaison', price);
    assert.deepEqual(v.result.patternNotes, ['這題有連音', '‿ 表示連音'], price);
  }
  for (const [price, fr] of Object.entries({ 5: 'cinq euros', 9: 'neuf euros', 17: 'dix-sept euros', 1000: 'mille euros', 1250: 'mille deux cent cinquante euros' })) {
    const v = pricePractice(Number(price)).practice.checkPrice(price);
    assert.equal(v.result.textFr, fr, price);
    assert.equal(v.result.pattern, 'normal', price);
    assert.deepEqual(v.result.patternNotes, [], price);
  }
});

test('幣別 美元: dollars, 97 $, never a liaison mark (US-005-A3, BR-014, A-030, SC-035)', () => {
  for (const [price, fr] of Object.entries({ 1: 'un dollar', 2: 'deux dollars', 80: 'quatre-vingts dollars', 97: 'quatre-vingt-dix-sept dollars' })) {
    const speaker = fakeSpeaker();
    const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPrice(500), ...pickPrice(Number(price))]), speaker });
    practice.start();
    practice.setQuestionType('price');
    const set = practice.setCurrency('dollar');
    assert.equal(set.currency, 'dollar');
    assert.equal(set.currencySymbol, '$');
    practice.play();
    assert.equal(lastSpoken(speaker).text, fr, price);
    const v = practice.checkPrice(price);
    assert.deepEqual(v.resultLines, { correct: [`${price} $`], fr }, price);
    assert.deepEqual(v.result.patternNotes, [], price);
  }
  const wrong = pricePractice(97);
  wrong.practice.setCurrency('dollar');
  assert.equal(wrong.practice.checkPrice(87).yourAnswerLine, '你的答案：87 $');
});

test('blank or not a whole number: message on the 金額 field, not judged (US-005-A5, US-005-A6, A-028, SC-037, SC-038)', () => {
  const cases = { '': '請填寫金額', '   ': '請填寫金額', '23,50': '金額只能填整數', '23.5': '金額只能填整數', abc: '金額只能填整數', '-5': '金額只能填整數', '€': '金額只能填整數' };
  for (const [answer, message] of Object.entries(cases)) {
    const v = pricePractice(97).practice.checkPrice(answer);
    assert.deepEqual(v.error, { fields: ['price'], at: 'price', message }, answer);
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

test('spaces and €, $ around the amount and spaces between digit groups are ignored (FLD-017, A-028)', () => {
  for (const answer of [' 97 ', '97 €', '€97', '97$', ' $ 97 ']) {
    assert.equal(pricePractice(97).practice.checkPrice(answer).result.isCorrect, true, answer);
  }
  // French thousands separator: space, no-break space, narrow no-break space.
  for (const answer of ['1 250', '1 250', '1 250', '1 250 €']) {
    assert.equal(pricePractice(1250).practice.checkPrice(answer).result.isCorrect, true, JSON.stringify(answer));
  }
});

test('switching to 價格題 while playing: speech stops, new question, cleared, score kept; 歐元 and preset 1～999, no 只練特殊念法題 (US-005-A7, US-005-A8, BR-009, SC-039)', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPrice(97)]), speaker });
  const before = practice.start();
  assert.equal(before.showPriceSettings, false);
  practice.check(14, 7);
  practice.setSpecialOnly(true);
  practice.play();
  speaker.calls.length = 0;
  const v = practice.setQuestionType('price');
  assert.deepEqual(speaker.calls, [{ type: 'stop' }]);
  assert.equal(v.questionType, 'price');
  assert.deepEqual(v.answerFields, ['price']);
  assert.notEqual(v.questionId, before.questionId);
  assert.equal(v.playing, false);
  assert.equal(v.result, null);
  assert.deepEqual(v.score, { correct: 1, answered: 1 });
  assert.equal(v.showSpecialOnly, false);
  assert.equal(v.specialOnly, true);
  assert.equal(v.showPriceSettings, true);
  assert.equal(v.currency, 'euro');
  assert.equal(v.currencySymbol, '€');
  assert.deepEqual(v.priceRange, { min: 1, max: 999 });
  assert.deepEqual(v.priceRangePresets.map((p) => [p.id, p.label]),
    [['1-99', '1～99'], ['1-999', '1～999'], ['1-9999', '1～9999'], ['custom', '自訂']]);
  assert.equal(v.priceRangePreset, '1-999');
  assert.equal(v.showCustomPriceRange, false);
  assert.equal(v.priceRangeError, null);
  assert.equal(v.priceSettingsNotice, null);
  practice.play();
  assert.equal(lastSpoken(speaker).text, 'quatre-vingt-dix-sept euros');
});

test('幣別 and 金額區間 stay when leaving 價格題 and coming back (BR-016)', () => {
  const { practice } = pricePractice(97);
  practice.setCurrency('dollar');
  practice.setPriceRange(50, 60);
  practice.setQuestionType('time');
  const v = practice.setQuestionType('price');
  assert.equal(v.currency, 'dollar');
  assert.deepEqual(v.priceRange, { min: 50, max: 60 });
});

test('金額區間 changed before checking: speech stops, a new price in 50～60 at once, cleared (US-005-A9, BR-016, SC-040)', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPrice(97), ...pickPrice(55, 50, 60)]), speaker });
  practice.start();
  practice.setQuestionType('price');
  practice.play();
  const before = practice.checkPrice('');
  speaker.calls.length = 0;
  const v = practice.setPriceRange('50', '60');
  assert.deepEqual(speaker.calls, [{ type: 'stop' }]);
  assert.notEqual(v.questionId, before.questionId);
  assert.deepEqual(v.priceRange, { min: 50, max: 60 });
  assert.equal(v.playing, false);
  assert.equal(v.error, null);
  assert.equal(v.priceSettingsNotice, null);
  assert.equal(practice.checkPrice(55).result.isCorrect, true);
});

test('金額區間 preset picked: before checking a new price in 1～99 at once, after checking 「下一題起生效」 (BR-016)', () => {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(14, 7), ...pickPrice(500), ...pickPrice(42, 1, 99), ...pickPrice(5000, 1, 9999)]);
  const practice = createPractice({ random, speaker });
  practice.start();
  const before = practice.setQuestionType('price');
  assert.equal(practice.setPriceRangePreset('1-999').questionId, before.questionId); // the preset in use: nothing changes
  practice.play();
  speaker.calls.length = 0;
  const v = practice.setPriceRangePreset('1-99');
  assert.deepEqual(speaker.calls, [{ type: 'stop' }]);
  assert.notEqual(v.questionId, before.questionId);
  assert.deepEqual(v.priceRange, { min: 1, max: 99 });
  assert.equal(v.priceRangePreset, '1-99');
  assert.equal(v.showCustomPriceRange, false);
  assert.equal(practice.checkPrice(42).result.isCorrect, true);
  const after = practice.setPriceRangePreset('1-9999');
  assert.equal(after.questionId, v.questionId);
  assert.equal(after.priceSettingsNotice, '下一題起生效');
  assert.equal(after.priceRangePreset, '1-9999');
  practice.next();
  assert.equal(practice.checkPrice(5000).result.isCorrect, true);
});

test('金額區間 自訂: fields shown with the range in use, applied on change, hidden by a preset; a range no preset matches shows 自訂', () => {
  const random = fakeRandom([...pickDate(14, 7), ...pickPrice(500), ...pickPrice(55, 50, 60), ...pickPrice(42, 1, 99)]);
  const practice = createPractice({ random, speaker: fakeSpeaker() });
  practice.start();
  const before = practice.setQuestionType('price');
  const custom = practice.setPriceRangePreset('custom');
  assert.equal(custom.priceRangePreset, 'custom');
  assert.equal(custom.showCustomPriceRange, true);
  assert.deepEqual(custom.priceRange, { min: 1, max: 999 });
  assert.equal(custom.questionId, before.questionId);
  const v = practice.setPriceRange(50, 60);
  assert.notEqual(v.questionId, before.questionId);
  assert.equal(v.priceRangePreset, 'custom');
  assert.equal(practice.setPriceRange(1, 99).showCustomPriceRange, true); // still typing in 自訂
  practice.setQuestionType('time');
  assert.equal(practice.setQuestionType('price').priceRangePreset, '1-99'); // back in 價格題: the matching preset
  practice.setPriceRangePreset('custom');
  practice.setPriceRange(50, 60);
  const hidden = practice.setPriceRangePreset('1-999');
  assert.equal(hidden.showCustomPriceRange, false);
  practice.setQuestionType('time');
  practice.setPriceRange(50, 60); // remembered outside 價格題
  assert.equal(practice.setQuestionType('price').priceRangePreset, 'custom');
});

test('金額區間 not whole numbers 1～9999 or min > max: no new question, old range kept, wrong fields marked (US-005-A10, A-031, SC-041)', () => {
  const message = '金額區間要填 1～9999 的整數，最小不能大於最大';
  const cases = [
    [100, 20, ['price-min', 'price-max']],
    [0, 999, ['price-min']],
    [1, 10000, ['price-max']],
    ['', 999, ['price-min']],
    [1.5, 'abc', ['price-min', 'price-max']],
  ];
  for (const [min, max, fields] of cases) {
    const { practice, view: before } = pricePractice(97);
    const v = practice.setPriceRange(min, max);
    assert.deepEqual(v.priceRangeError, { fields, message }, `${min}～${max}`);
    assert.equal(v.questionId, before.questionId);
    assert.deepEqual(v.priceRange, { min: 1, max: 9999 });
    assert.equal(practice.setPriceRange(1, 9999).priceRangeError, null);
  }
});

test('a rejected 金額區間 is dropped on a new question or 題型: no error, the range in use shown again', () => {
  const actions = {
    next: (p) => { p.checkPrice(97); return p.next(); },
    setQuestionType: (p) => p.setQuestionType('time'),
    setCurrency: (p) => p.setCurrency('dollar'),
  };
  for (const [name, act] of Object.entries(actions)) {
    const { practice } = pricePractice(97, 55);
    practice.setPriceRange(100, 20);
    const v = act(practice);
    assert.equal(v.priceRangeError, null, name);
    assert.deepEqual(v.priceRange, { min: 1, max: 9999 }, name);
  }
});

test('幣別 or 金額區間 changed after checking: question kept, 「下一題起生效」, next question uses it (US-005-A11, BR-016, SC-042)', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPrice(97), ...pickPrice(55, 50, 60)]), speaker });
  practice.start();
  practice.setQuestionType('price');
  const checked = practice.checkPrice(97);
  speaker.calls.length = 0;
  const v = practice.setCurrency('dollar');
  assert.deepEqual(speaker.calls, []);
  assert.equal(v.questionId, checked.questionId);
  assert.deepEqual(v.resultLines, checked.resultLines);
  assert.equal(v.priceSettingsNotice, '下一題起生效');
  assert.equal(v.currency, 'dollar');
  assert.equal(v.currencySymbol, '€'); // the 金額 field keeps this question's symbol
  assert.equal(practice.setPriceRange(50, 60).priceSettingsNotice, '下一題起生效');
  const n = practice.next();
  assert.equal(n.priceSettingsNotice, null);
  assert.equal(n.currencySymbol, '$');
  assert.deepEqual(practice.checkPrice(55).resultLines, { correct: ['55 $'], fr: 'cinquante-cinq dollars' });
});

test('3000 draws: every price is a whole number inside the 金額區間 and differs from the previous one (BR-013)', () => {
  const p = createPractice({ random: Math.random, speaker: fakeSpeaker() });
  p.start();
  p.setQuestionType('price');
  p.setPriceRange(95, 99);
  let previous = null;
  for (let i = 0; i < 3000; i++) {
    const price = Number(p.checkPrice(0).result.correctPrice.replace(' €', ''));
    assert.ok(Number.isInteger(price) && price >= 95 && price <= 99, String(price));
    assert.notEqual(price, previous);
    previous = price;
    p.next();
  }
});

test('min = max: every question is that price, no endless redraw (BR-013)', () => {
  const { practice } = pricePractice(97);
  practice.setPriceRange(42, 42);
  for (let i = 0; i < 3; i++) {
    assert.equal(practice.checkPrice(42).result.isCorrect, true);
    practice.next();
  }
});

test('Français: labels, messages and notes in French, amounts still written 97 € / 97 $', () => {
  const { practice } = pricePractice(97);
  const fr = practice.setLanguage('fr');
  assert.equal(fr.text.questionTypes.price, 'Prix');
  assert.equal(fr.text.priceLabel, 'Montant');
  assert.equal(fr.text.currencyLegend, 'Devise');
  assert.deepEqual(fr.text.currencies, { euro: 'Euro', dollar: 'Dollar' });
  assert.equal(fr.text.priceRangeLabel, 'Fourchette');
  assert.equal(fr.priceRangePresets.at(-1).label, 'Autre');
  assert.equal(practice.checkPrice('').error.message, 'Saisissez le montant');
  assert.equal(practice.checkPrice('23,50').error.message, 'Nombres entiers uniquement');
  assert.equal(practice.setPriceRange(100, 20).priceRangeError.message,
    'Fourchette : nombres entiers de 1 à 9999, minimum inférieur ou égal au maximum');
  const v = practice.checkPrice(87);
  assert.deepEqual(v.resultLines.correct, ['Bonne réponse : 97 € (', { fr: 'quatre-vingt-dix-sept euros' }, ')']);
  assert.equal(v.yourAnswerLine, 'Votre réponse : 87 €');
  assert.equal(practice.setCurrency('dollar').priceSettingsNotice, 'Prend effet à la question suivante');
  const zh = practice.setLanguage('zh');
  assert.deepEqual(zh.text.currencies, { euro: '歐元', dollar: '美元' });
  assert.equal(zh.text.priceRangeLabel, '金額區間');
  assert.equal(zh.result.correctPrice, '97 €');
});

test('checkPrice is ignored outside 價格題, the other checks are ignored in 價格題', () => {
  const date = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() });
  date.start();
  assert.equal(date.checkPrice(97).phase, 'answering');
  const { practice } = pricePractice(97);
  assert.equal(practice.check(14, 7).phase, 'answering');
  assert.equal(practice.checkTime(8).phase, 'answering');
  assert.equal(practice.checkPhone('0912345678').phase, 'answering');
});
