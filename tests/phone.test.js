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

test('opening the page: question type is 日期題 (US-007-A9)', () => {
  const p = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() });
  const v = p.start();
  assert.equal(v.questionType, 'date');
  assert.equal(v.showSpecialOnly, true);
  assert.equal(v.instruction, '按 ▶ 播放 聽題目，再填寫你聽到的日期');
});

test('播放 reads the 5 段 in French with pauses: P1 (US-007-A7, BR-007)', () => {
  const { practice, speaker } = phonePractice('0912345678');
  practice.play();
  assert.deepEqual(lastSpoken(speaker), {
    type: 'speak', rate: 'normal',
    text: 'zéro neuf, douze, trente-quatre, cinquante-six, soixante-dix-huit',
  });
});

test('段 starting with 0, 70–99, 71, 80, 81: P2 (US-007-A7, SC-023)', () => {
  const { practice, speaker } = phonePractice('0971808107');
  practice.play();
  assert.equal(lastSpoken(speaker).text, 'zéro neuf, soixante et onze, quatre-vingts, quatre-vingt-un, zéro sept');
});

test('00, 97, 99: P3 (US-007-A7, SC-024)', () => {
  const { practice, speaker } = phonePractice('0900979900');
  practice.play();
  assert.equal(lastSpoken(speaker).text, 'zéro neuf, zéro zéro, quatre-vingt-dix-sept, quatre-vingt-dix-neuf, zéro zéro');
});

test('slow rate also applies to 電話號碼題 (US-007-A7, US-002-A2)', () => {
  const { practice, speaker } = phonePractice('0912345678');
  practice.setRate('slow');
  practice.play();
  assert.equal(lastSpoken(speaker).rate, 'slow');
});

test('et un / 60s / 90s / teens read in standard French (US-007-A7, BR-007)', () => {
  const { practice, speaker } = phonePractice('0921617790', '0991101710');
  practice.play();
  assert.equal(lastSpoken(speaker).text, 'zéro neuf, vingt et un, soixante et un, soixante-dix-sept, quatre-vingt-dix');
  practice.check('0921617790');
  practice.next();
  practice.play();
  assert.equal(lastSpoken(speaker).text, 'zéro neuf, quatre-vingt-onze, dix, dix-sept, dix');
});

test('blank number: 「請填寫電話號碼」, not judged (US-007-A4, SC-022)', () => {
  const { practice } = phonePractice('0912345678');
  for (const blank of ['', '   ', undefined]) {
    const v = practice.check(blank);
    assert.deepEqual(v.error, { fields: ['phone'], at: 'phone', message: '請填寫電話號碼' });
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

test('characters other than digits and spaces: 「只能填數字」, not judged (US-007-A3, SC-021)', () => {
  const { practice } = phonePractice('0912345678');
  const v = practice.check('0912-345-678');
  assert.deepEqual(v.error, { fields: ['phone'], at: 'phone', message: '只能填數字' });
  assert.equal(v.result, null);
  assert.deepEqual(v.score, { correct: 0, answered: 0 });
});

test('not 10 digits (too few or too many): 「請填 10 碼數字」, not judged (US-007-A2, SC-020)', () => {
  const { practice } = phonePractice('0912345678');
  for (const answer of ['09123456', '09123456789', '0912 345 67']) {
    const v = practice.check(answer);
    assert.deepEqual(v.error, { fields: ['phone'], at: 'phone', message: '請填 10 碼數字' });
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

const P1_FR = 'zéro neuf, douze, trente-quatre, cinquante-six, soixante-dix-huit';

test('same 10 digits, with or without spaces: 「答對了！」 + 0912 345 678 (US-007-A1, SC-018)', () => {
  for (const answer of ['0912345678', '0912 345 678', '09 12 34 56 78']) {
    const { practice } = phonePractice('0912345678');
    const v = practice.check(answer);
    assert.equal(v.error, null);
    assert.equal(v.phase, 'checked');
    assert.equal(v.inputsEnabled, false);
    assert.deepEqual(v.score, { correct: 1, answered: 1 });
    assert.equal(v.result.isCorrect, true);
    assert.equal(v.result.message, '答對了！');
    assert.equal(v.result.correctPhone, '0912 345 678');
    assert.equal(v.result.textFr, P1_FR);
    assert.equal(v.result.yourAnswer, null);
    assert.deepEqual(v.result.wrongSegments, []);
    assert.equal(v.result.wrongSegmentsText, null);
  }
});

test('wrong digits: 答錯了, your answer and the 段 heard wrong (US-007-A5, SC-019)', () => {
  const { practice } = phonePractice('0912345678');
  const v = practice.check('0912346598');
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
  assert.equal(v.result.isCorrect, false);
  assert.equal(v.result.message, '答錯了');
  assert.equal(v.result.correctPhone, '0912 345 678');
  assert.equal(v.result.textFr, P1_FR);
  assert.equal(v.result.yourAnswer, '0912 346 598');
  assert.deepEqual(v.result.wrongSegments, [
    { segment: 4, correct: '56', yours: '65' },
    { segment: 5, correct: '78', yours: '98' },
  ]);
  assert.equal(v.result.wrongSegmentsText, '聽錯：56（你填 65）、78（你填 98）');
});

test('10 digits not starting with 09 are judged (wrong) (US-007-A5, BR-008)', () => {
  const { practice } = phonePractice('0912345678');
  const v = practice.check('1912345678');
  assert.equal(v.result.isCorrect, false);
  assert.equal(v.result.wrongSegmentsText, '聽錯：09（你填 19）');
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
});

test('a question can be checked only once (US-007-A1)', () => {
  const { practice } = phonePractice('0912345678');
  practice.check('0000000000');
  const v = practice.check('0912345678');
  assert.equal(v.result.isCorrect, false);
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
});
