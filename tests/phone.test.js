// Ticket #7: 電話號碼題 (US-007), through the Practice module's public interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, fakeSpeaker, pickDate, pickPhone } from './helpers.js';

// Start on 14/7 (D1), then switch to 電話號碼題 drawing the given numbers.
function phonePractice(...numbers) {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(14, 7), ...numbers.flatMap(pickPhone)]);
  const practice = createPractice({ random, speaker });
  practice.start();
  const view = practice.setQuestionType('phone');
  return { practice, speaker, view };
}
const lastSpoken = (speaker) => speaker.calls.filter((c) => c.type === 'speak').at(-1);
const P1_FR = 'zéro neuf, douze, trente-quatre, cinquante-six, soixante-dix-huit';

test('opening the page: question type is 日期題 (US-007-A9)', () => {
  const v = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() }).start();
  assert.equal(v.questionType, 'date');
  assert.deepEqual(v.answerFields, ['day', 'month']);
  assert.equal(v.showSpecialOnly, true);
});

test('播放 reads the 5 段 in standard French (US-007-A7, BR-007, SC-023, SC-024)', () => {
  const cases = {
    '0912345678': P1_FR,
    '0971808107': 'zéro neuf, soixante et onze, quatre-vingts, quatre-vingt-un, zéro sept',
    '0900979900': 'zéro neuf, zéro zéro, quatre-vingt-dix-sept, quatre-vingt-dix-neuf, zéro zéro',
    '0921619110': 'zéro neuf, vingt et un, soixante et un, quatre-vingt-onze, dix',
  };
  for (const [number, text] of Object.entries(cases)) {
    const { practice, speaker } = phonePractice(number);
    practice.play();
    assert.equal(lastSpoken(speaker).text, text, number);
  }
});

test('blank, non-digit or not 10 digits: message shown, not judged (US-007-A2..A4, SC-020..SC-022)', () => {
  const cases = {
    '': '請填寫電話號碼',
    '0912-345-678': '只能填數字',
    '09123456': '請填 10 碼數字',
    '09123456789': '請填 10 碼數字',
  };
  for (const [answer, message] of Object.entries(cases)) {
    const v = phonePractice('0912345678').practice.checkPhone(answer);
    assert.deepEqual(v.error, { fields: ['phone'], at: 'phone', message }, answer);
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

test('same 10 digits, with or without spaces: 「答對了！」 + 0912 345 678 (US-007-A1, SC-018)', () => {
  for (const answer of ['0912345678', '09 12 34 56 78']) {
    const v = phonePractice('0912345678').practice.checkPhone(answer);
    assert.equal(v.result.message, '答對了！');
    assert.deepEqual(v.resultLines, { correct: ['0912 345 678'], fr: P1_FR });
    assert.deepEqual(v.score, { correct: 1, answered: 1 });
  }
});

test('wrong digits: correct answer, your answer and the 段 heard wrong (US-007-A5, SC-019)', () => {
  const v = phonePractice('0912345678').practice.checkPhone('0912346598');
  assert.equal(v.result.message, '答錯了');
  assert.deepEqual(v.resultLines, { correct: ['正確答案：0912 345 678（', { fr: P1_FR }, '）'], fr: null });
  assert.equal(v.result.yourAnswer, '0912 346 598');
  assert.equal(v.result.wrongSegmentsText, '聽錯：56（你填 65）、78（你填 98）');
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
});

test('switching 題型 while playing: speech stops, new question, cleared, score kept (US-007-A6, BR-009, SC-025)', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPhone('0912345678')]), speaker });
  const before = practice.start();
  practice.check(14, 7);
  practice.play();
  speaker.calls.length = 0;
  const v = practice.setQuestionType('phone');
  assert.deepEqual(speaker.calls, [{ type: 'stop' }]);
  assert.equal(v.questionType, 'phone');
  assert.deepEqual(v.answerFields, ['phone']);
  assert.notEqual(v.questionId, before.questionId);
  assert.equal(v.playing, false);
  assert.equal(v.result, null);
  assert.equal(v.phase, 'answering');
  assert.deepEqual(v.score, { correct: 1, answered: 1 });
  practice.play();
  assert.equal(lastSpoken(speaker).text, P1_FR);
});

test('choosing the current 題型 changes nothing (US-007-A6, BR-009)', () => {
  const { practice } = phonePractice('0912345678');
  const checked = practice.checkPhone('0912345678');
  assert.deepEqual(practice.setQuestionType('phone'), checked);
});

test('next 電話號碼題 is never the same number as the previous one (BR-006)', () => {
  const { practice } = phonePractice('0912345678', '0912345678', '0987654321');
  practice.checkPhone('0912345678');
  practice.next();
  assert.equal(practice.checkPhone('0987654321').result.isCorrect, true);
});

test('drawn numbers are always 09 + 8 digits (BR-006)', () => {
  const p = createPractice({ random: Math.random, speaker: fakeSpeaker() });
  p.start();
  p.setQuestionType('phone');
  for (let i = 0; i < 300; i++) {
    assert.match(p.checkPhone('0000000000').result.correctPhone, /^09\d\d \d{3} \d{3}$/);
    p.next();
  }
});

test('電話號碼題 hides 只練特殊念法題; toggling it there only remembers it for 日期題 (US-007-A8, A-022)', () => {
  const random = fakeRandom([...pickDate(5, 5), ...pickPhone('0912345678'), 0.9, 0]);
  const p = createPractice({ random, speaker: fakeSpeaker() });
  p.start();
  const phone = p.setQuestionType('phone');
  assert.equal(phone.showSpecialOnly, false);
  const v = p.setSpecialOnly(true);
  assert.equal(v.questionId, phone.questionId);
  assert.equal(v.specialOnlyNotice, null);
  const back = p.setQuestionType('date');
  assert.equal(back.showSpecialOnly, true);
  assert.equal(back.specialOnly, true);
  assert.notEqual(p.check(1, 1).result.pattern, 'normal');
});

test('日期題 result lines keep the French on its own line (SCR-001, US-001-A3)', () => {
  const right = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() });
  right.start();
  assert.deepEqual(right.check(14, 7).resultLines, { correct: ['7 月 14 日'], fr: 'le quatorze juillet' });
  const wrong = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() });
  wrong.start();
  assert.deepEqual(wrong.check(14, 6).resultLines, { correct: ['正確答案：7 月 14 日'], fr: 'le quatorze juillet' });
});
