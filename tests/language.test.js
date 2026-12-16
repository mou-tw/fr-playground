import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { UI_TEXT } from '../site/ui-text.js';
import { fakeRandom, fakeSpeaker, pickDate, pickPhone } from './helpers.js';

const practiceOn = (values) => createPractice({ random: fakeRandom(values), speaker: fakeSpeaker() });

test('the 介面語言 starts as 中文', () => {
  const v = practiceOn(pickDate(14, 7)).start();
  assert.equal(v.language, 'zh');
  assert.equal(v.text.title, '法文聽力練習');
  assert.equal('instruction' in v, false);
  assert.equal(v.scoreText, '本次：答對 0／0 題');
  assert.deepEqual(v.text.switchLanguage, { to: 'fr', label: 'Français' });
  assert.equal(v.text.questionSettings, '出題設定');
});

test('switching to Français changes the texts but keeps the question, score and settings', () => {
  const practice = practiceOn(pickDate(14, 7));
  const before = practice.start();
  practice.setRate('slow');
  const v = practice.setLanguage('fr');
  assert.equal(v.language, 'fr');
  assert.equal(v.text.check, 'Vérifier');
  assert.equal(v.text.title, 'Écoute du français');
  assert.deepEqual(v.text.questionTypes, { date: 'Dates', phone: 'Téléphone', time: 'Heures', price: 'Prix' });
  assert.equal(v.text.specialOnly, 'Cas particuliers');
  assert.deepEqual(v.text.switchLanguage, { to: 'zh', label: '中文' });
  assert.equal(v.text.questionSettings, 'Questions');
  assert.equal(v.rateNotice, 'Réécoutez (▶) pour la vitesse lente');
  assert.equal(v.nextHint, 'Vérifiez d’abord votre réponse');
  assert.equal(v.questionId, before.questionId);
  assert.equal(v.rate, 'slow');
  assert.equal(v.phase, 'answering');
});

test('a shown result and error follow the language switch, both ways', () => {
  const practice = practiceOn(pickDate(14, 7));
  practice.start();
  assert.equal(practice.check('', '').error.message, '請填寫日期和月份');
  assert.equal(practice.setLanguage('fr').error.message, 'Saisissez le jour et le mois');
  const fr = practice.check(1, 7);
  assert.equal(fr.result.message, 'Ce n’est pas ça');
  assert.deepEqual(fr.resultLines, { correct: ['Bonne réponse : 14 juillet'], fr: 'le quatorze juillet' });
  assert.equal(fr.yourAnswerLine, 'Votre réponse : 1er juillet');
  assert.equal(fr.scoreText, 'Session : ✓ 0 / 1');
  const zh = practice.setLanguage('zh');
  assert.deepEqual(zh.resultLines, { correct: ['正確答案：7 月 14 日'], fr: 'le quatorze juillet' });
  assert.equal(zh.yourAnswerLine, '你的答案：7 月 1 日');
});

test('pattern notes and the wrong phone 段 are written in Français', () => {
  const dates = practiceOn(pickDate(8, 4));
  dates.start();
  dates.setLanguage('fr');
  assert.deepEqual(dates.check(8, 4).result.patternNotes, ['Pas d’élision ici', 'on dit « le huit », sans élision']);

  const phones = practiceOn([...pickDate(14, 7), ...pickPhone('0912345678')]);
  phones.start();
  phones.setQuestionType('phone');
  phones.setLanguage('fr');
  const v = phones.checkPhone('0912345679');
  assert.deepEqual(v.resultLines.correct, ['Bonne réponse : 0912 345 678 (', { fr: v.result.textFr }, ')']);
  assert.equal(v.result.wrongSegmentsText, 'Mal entendu : 78 (vous : 79)');
});

test('an unknown language is ignored', () => {
  const practice = practiceOn(pickDate(14, 7));
  practice.start();
  assert.equal(practice.setLanguage('de').language, 'zh');
});

test('Français has every text 中文 has', () => {
  const keys = (o, prefix = '') => Object.entries(o).flatMap(([k, v]) =>
    (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
  assert.deepEqual(keys(UI_TEXT.fr), keys(UI_TEXT.zh));
  assert.equal(UI_TEXT.fr.months.length, 12);
});
