import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, fakeSpeaker, pickDate, pickPhone, pickHour, pickPrice } from './helpers.js';

function practiceOn(day, month, opts) {
  const speaker = fakeSpeaker(opts);
  const practice = createPractice({ random: fakeRandom(pickDate(day, month)), speaker });
  return { practice, speaker };
}

test('opening gives a question without playing and without revealing it (US-001-A1)', () => {
  const { practice, speaker } = practiceOn(14, 7);
  const view = practice.start();
  assert.equal(speaker.calls.length, 0);
  assert.equal(view.phase, 'answering');
  assert.equal(view.result, null);
  assert.deepEqual(view.score, { correct: 0, answered: 0 });
  assert.equal(view.canPlay, true);
  assert.equal(view.canCheck, true);
  assert.equal(view.inputsEnabled, true);
  const dump = JSON.stringify(view);
  assert.ok(!dump.includes('quatorze') && !dump.includes('juillet') && !dump.includes('14'));
});

test('play speaks "le + day + month" in French, stopping first (BR-002)', () => {
  const { practice, speaker } = practiceOn(14, 7);
  practice.start();
  practice.play();
  assert.deepEqual(speaker.calls, [{ type: 'stop' }, { type: 'speak', text: 'le quatorze juillet', rate: 'normal', delayMs: 0 }]);
});

const DAY_WORDS = ['premier', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt',
  'vingt et un', 'vingt-deux', 'vingt-trois', 'vingt-quatre', 'vingt-cinq', 'vingt-six', 'vingt-sept',
  'vingt-huit', 'vingt-neuf', 'trente', 'trente et un'];
test('every day 1–31 is spoken correctly (US-001-A5)', () => {
  DAY_WORDS.forEach((word, i) => {
    const { practice, speaker } = practiceOn(i + 1, 1);
    practice.start();
    practice.play();
    assert.equal(speaker.calls.at(-1).text, `le ${word} janvier`);
  });
});

const MONTH_WORDS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
  'septembre', 'octobre', 'novembre', 'décembre'];
test('every month is spoken correctly (LST-001)', () => {
  MONTH_WORDS.forEach((word, i) => {
    const { practice, speaker } = practiceOn(5, i + 1);
    practice.start();
    practice.play();
    assert.equal(speaker.calls.at(-1).text, `le cinq ${word}`);
  });
});

test('correct day and month is correct, shows date and French text (US-001-A2)', () => {
  const { practice } = practiceOn(14, 7);
  practice.start();
  const view = practice.check(14, 7);
  assert.equal(view.phase, 'checked');
  assert.deepEqual(view.result, {
    isCorrect: true, message: '答對了！', correctDate: '7 月 14 日', textFr: 'le quatorze juillet', pattern: 'normal', patternNotes: [], yourAnswer: null,
  });
  assert.deepEqual(view.resultLines, { correct: ['7 月 14 日'], fr: 'le quatorze juillet' }); // the French on its own line
  assert.deepEqual(view.score, { correct: 1, answered: 1 });
  assert.equal(view.inputsEnabled, false);
  assert.equal(view.canCheck, false);
});

test('wrong month is wrong, shows correct answer and my answer (US-001-A3)', () => {
  const { practice } = practiceOn(14, 7);
  practice.start();
  const view = practice.check(14, 6);
  assert.deepEqual(view.result, {
    isCorrect: false, message: '答錯了', correctDate: '7 月 14 日', textFr: 'le quatorze juillet', pattern: 'normal', patternNotes: [], yourAnswer: '6 月 14 日',
  });
  assert.deepEqual(view.resultLines, { correct: ['正確答案：7 月 14 日'], fr: 'le quatorze juillet' });
  assert.deepEqual(view.score, { correct: 0, answered: 1 });
});

test('a question can only be checked once (US-001-A3)', () => {
  const { practice } = practiceOn(14, 7);
  practice.start();
  practice.check(14, 6);
  const view = practice.check(14, 7);
  assert.equal(view.result.isCorrect, false);
  assert.deepEqual(view.score, { correct: 0, answered: 1 });
});

test('missing day or month: 請填寫日期和月份, not counted (US-001-A4)', () => {
  const { practice } = practiceOn(14, 7);
  practice.start();
  let view = practice.check(null, 7);
  assert.deepEqual(view.error, { fields: ['day'], at: 'day', message: '請填寫日期和月份' });
  view = practice.check(14, null);
  assert.deepEqual(view.error, { fields: ['month'], at: 'month', message: '請填寫日期和月份' });
  view = practice.check(null, null);
  assert.deepEqual(view.error, { fields: ['day', 'month'], at: 'month', message: '請填寫日期和月份' });
  assert.equal(view.phase, 'answering');
  assert.equal(view.result, null);
  assert.deepEqual(view.score, { correct: 0, answered: 0 });
});

test('day outside 1–31: 日要填 1～31, not counted (US-001-A7)', () => {
  const { practice } = practiceOn(14, 7);
  practice.start();
  for (const day of [0, 32]) {
    const view = practice.check(day, 7);
    assert.deepEqual(view.error, { fields: ['day'], at: 'day', message: '日要填 1～31' });
    assert.deepEqual(view.score, { correct: 0, answered: 0 });
  }
  const view = practice.check(14, 7);
  assert.equal(view.error, null);
  assert.equal(view.result.isCorrect, true);
});


test('each check works only in its own 題型; the others are ignored', () => {
  const checks = {
    date: (p) => p.check(14, 7),
    phone: (p) => p.checkPhone('0912345678'),
    time: (p) => p.checkTime(8),
    price: (p) => p.checkPrice(97),
  };
  for (const type of Object.keys(checks)) {
    const p = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPhone('0912345678'), ...pickHour(8), ...pickPrice(97)]), speaker: fakeSpeaker() });
    p.start();
    if (type !== 'date') p.setQuestionType(type);
    for (const [other, check] of Object.entries(checks)) {
      if (other !== type) assert.equal(check(p).phase, 'answering', `${other} in ${type}`);
    }
    assert.equal(checks[type](p).phase, 'checked', type);
  }
});
