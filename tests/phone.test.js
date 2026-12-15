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
  practice.checkPhone('0921617790');
  practice.next();
  practice.play();
  assert.equal(lastSpoken(speaker).text, 'zéro neuf, quatre-vingt-onze, dix, dix-sept, dix');
});

test('blank number: 「請填寫電話號碼」, not judged (US-007-A4, SC-022)', () => {
  const { practice } = phonePractice('0912345678');
  for (const blank of ['', '   ', undefined]) {
    const v = practice.checkPhone(blank);
    assert.deepEqual(v.error, { fields: ['phone'], at: 'phone', message: '請填寫電話號碼' });
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

test('characters other than digits and spaces: 「只能填數字」, not judged (US-007-A3, SC-021)', () => {
  const { practice } = phonePractice('0912345678');
  const v = practice.checkPhone('0912-345-678');
  assert.deepEqual(v.error, { fields: ['phone'], at: 'phone', message: '只能填數字' });
  assert.equal(v.result, null);
  assert.deepEqual(v.score, { correct: 0, answered: 0 });
});

test('not 10 digits (too few or too many): 「請填 10 碼數字」, not judged (US-007-A2, SC-020)', () => {
  const { practice } = phonePractice('0912345678');
  for (const answer of ['09123456', '09123456789', '0912 345 67']) {
    const v = practice.checkPhone(answer);
    assert.deepEqual(v.error, { fields: ['phone'], at: 'phone', message: '請填 10 碼數字' });
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

const P1_FR = 'zéro neuf, douze, trente-quatre, cinquante-six, soixante-dix-huit';

test('same 10 digits, with or without spaces: 「答對了！」 + 0912 345 678 (US-007-A1, SC-018)', () => {
  for (const answer of ['0912345678', '0912 345 678', '09 12 34 56 78']) {
    const { practice } = phonePractice('0912345678');
    const v = practice.checkPhone(answer);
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
  const v = practice.checkPhone('0912346598');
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
  const v = practice.checkPhone('1912345678');
  assert.equal(v.result.isCorrect, false);
  assert.equal(v.result.wrongSegmentsText, '聽錯：09（你填 19）');
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
});

test('a question can be checked only once (US-007-A1)', () => {
  const { practice } = phonePractice('0912345678');
  practice.checkPhone('0000000000');
  const v = practice.checkPhone('0912345678');
  assert.equal(v.result.isCorrect, false);
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
});

test('switching while playing: speech stops, new 電話號碼題 at once, answer and result cleared, score kept (US-007-A6, SC-025)', () => {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(14, 7), ...pickDate(5, 5), ...pickPhone('0912345678')]);
  const practice = createPractice({ random, speaker });
  practice.start();
  practice.check(14, 7);
  const before = practice.next();
  practice.check(1, 1); // 2nd question answered wrong
  practice.play();
  speaker.calls.length = 0;
  const v = practice.setQuestionType('phone');
  assert.deepEqual(speaker.calls, [{ type: 'stop' }]);
  assert.equal(v.questionType, 'phone');
  assert.equal(v.instruction, '按 ▶ 播放 聽題目，再填寫你聽到的電話號碼');
  assert.notEqual(v.questionId, before.questionId);
  assert.equal(v.playing, false);
  assert.equal(v.playStatus, null);
  assert.equal(v.result, null);
  assert.equal(v.error, null);
  assert.equal(v.phase, 'answering');
  assert.equal(v.inputsEnabled, true);
  assert.deepEqual(v.score, { correct: 1, answered: 2 });
  practice.play();
  assert.equal(lastSpoken(speaker).text, P1_FR);
});

test('switching before checking clears a field error (US-007-A6, BR-009)', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPhone('0912345678'), ...pickDate(3, 3)]), speaker: fakeSpeaker() });
  p.start();
  assert.ok(p.check('', '').error);
  const v = p.setQuestionType('phone');
  assert.equal(v.error, null);
  assert.ok(p.checkPhone('').error);
  const back = p.setQuestionType('date');
  assert.equal(back.error, null);
  assert.equal(back.questionType, 'date');
  assert.equal(p.check(3, 3).result.correctDate, '3 月 3 日');
});

test('choosing the current 題型 changes nothing (US-007-A6, BR-009)', () => {
  const { practice, speaker } = phonePractice('0912345678');
  practice.play();
  const checked = practice.checkPhone('0912345678');
  speaker.calls.length = 0;
  const v = practice.setQuestionType('phone');
  assert.deepEqual(speaker.calls, []);
  assert.deepEqual(v, checked);
});

test('score counts both 題型 together (US-007-A6, BR-009)', () => {
  const random = fakeRandom([...pickDate(14, 7), ...pickPhone('0912345678'), ...pickDate(3, 3)]);
  const p = createPractice({ random, speaker: fakeSpeaker() });
  p.start();
  p.check(14, 7);
  p.setQuestionType('phone');
  p.checkPhone('0912345679');
  const v = p.setQuestionType('date');
  assert.deepEqual(v.score, { correct: 1, answered: 2 });
  assert.deepEqual(p.check(3, 3).score, { correct: 2, answered: 3 });
});

test('next 電話號碼題 is never the same number as the previous one (US-007-A1, BR-006)', () => {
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
    const r = p.checkPhone('0000000000').result;
    assert.match(r.correctPhone, /^09\d\d \d{3} \d{3}$/);
    p.next();
  }
});

test('電話號碼題 hides 只練特殊念法題; its setting is kept for 日期題 (US-007-A8, SC-025, A-022)', () => {
  const random = fakeRandom([...pickDate(5, 5), 0.9, 0, ...pickPhone('0912345678'), 0.9, 0]);
  const p = createPractice({ random, speaker: fakeSpeaker() });
  p.start();
  p.setSpecialOnly(true);
  const v = p.setQuestionType('phone');
  assert.equal(v.showSpecialOnly, false);
  assert.equal(v.specialOnly, true);
  const back = p.setQuestionType('date');
  assert.equal(back.showSpecialOnly, true);
  assert.equal(back.specialOnly, true);
  assert.notEqual(p.check(1, 1).result.pattern, 'normal');
});

test('toggling 只練特殊念法題 in 電話號碼題 only remembers it (US-007-A8, A-022)', () => {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(5, 5), ...pickPhone('0912345678'), 0.9, 0]);
  const p = createPractice({ random, speaker });
  p.start();
  const phone = p.setQuestionType('phone');
  speaker.calls.length = 0;
  const v = p.setSpecialOnly(true);
  assert.deepEqual(speaker.calls, []);
  assert.equal(v.questionId, phone.questionId);
  assert.equal(v.specialOnly, true);
  assert.equal(v.specialOnlyNotice, null);
  const checked = p.checkPhone('0912345678');
  assert.equal(checked.result.isCorrect, true);
  assert.equal(p.setSpecialOnly(false).specialOnlyNotice, null);
  p.setSpecialOnly(true);
  p.setQuestionType('date');
  assert.notEqual(p.check(1, 1).result.pattern, 'normal');
});

test('each check action is ignored in the other 題型 (US-007-A1, US-001)', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPhone('0912345678')]), speaker: fakeSpeaker() });
  const date = p.start();
  assert.deepEqual(p.checkPhone('0912345678'), date);
  const phone = p.setQuestionType('phone');
  assert.deepEqual(p.check(14, 7), phone);
  assert.deepEqual(p.check(14, 7).score, { correct: 0, answered: 0 });
});

// SCR-001 result lines: the French part comes separately so the page can mark it lang="fr".
test('result lines for 電話號碼題 答對 and 答錯 (SCR-001, US-007-A1, US-007-A5)', () => {
  const right = phonePractice('0912345678').practice.checkPhone('0912345678');
  assert.deepEqual(right.resultLines, { correct: ['0912 345 678'], fr: P1_FR });
  const wrong = phonePractice('0912345678').practice.checkPhone('0912346598');
  assert.deepEqual(wrong.resultLines, { correct: ['正確答案：0912 345 678（', { fr: P1_FR }, '）'], fr: null });
});

test('result lines for 日期題 答對 and 答錯 keep the French on its own line (SCR-001, US-001-A3)', () => {
  const right = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() });
  assert.equal(right.start().resultLines, null);
  assert.deepEqual(right.check(14, 7).resultLines, { correct: ['7 月 14 日'], fr: 'le quatorze juillet' });
  const wrong = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() });
  wrong.start();
  assert.deepEqual(wrong.check(14, 6).resultLines, { correct: ['正確答案：7 月 14 日'], fr: 'le quatorze juillet' });
});
