// Ticket #11: 時間題 (US-006), through the Practice module's public interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, fakeSpeaker, pickDate, pickHour } from './helpers.js';

// Start on 14/7 (D1), then switch to 時間題 drawing the given hours.
function timePractice(...hours) {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(14, 7), ...hours.flatMap(pickHour)]);
  const practice = createPractice({ random, speaker });
  practice.start();
  const view = practice.setQuestionType('time');
  return { practice, speaker, view };
}
const lastSpoken = (speaker) => speaker.calls.filter((c) => c.type === 'speak').at(-1);

test('播放 reads à + number + heure(s) (US-006-A6, BR-011, A-023, SC-031)', () => {
  const cases = {
    0: 'à zéro heure',
    1: 'à une heure',
    8: 'à huit heures',
    12: 'à douze heures',
    20: 'à vingt heures',
    21: 'à vingt et une heures',
  };
  for (const [hour, text] of Object.entries(cases)) {
    const { practice, speaker } = timePractice(Number(hour));
    practice.play();
    assert.equal(lastSpoken(speaker).text, text, hour);
  }
});

test('blank or not an hour 0–23: message shown, not judged (US-006-A2, US-006-A3, SC-027, SC-028)', () => {
  const cases = { '': '請填寫幾點', 24: '時要填 0～23', '-1': '時要填 0～23', 8.5: '時要填 0～23' };
  for (const [answer, message] of Object.entries(cases)) {
    const v = timePractice(8).practice.checkTime(answer);
    assert.deepEqual(v.error, { fields: ['hour'], at: 'hour', message }, answer);
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

test('8 點 answered 8: 「答對了！」, 8 點, à huit heures without a liaison mark (US-006-A1, SC-026)', () => {
  const v = timePractice(8).practice.checkTime('8');
  assert.equal(v.result.message, '答對了！');
  assert.deepEqual(v.resultLines, { correct: ['8 點'], fr: 'à huit heures' });
  assert.deepEqual(v.result.patternNotes, []);
  assert.deepEqual(v.score, { correct: 1, answered: 1 });
  assert.equal(v.inputsEnabled, false);
});

test('20 點 answered 8: correct answer, liaison marked, your answer (US-006-A4, SC-029)', () => {
  const v = timePractice(20).practice.checkTime(8);
  assert.equal(v.result.message, '答錯了');
  assert.deepEqual(v.resultLines, { correct: ['正確答案：20 點'], fr: 'à vingt‿heures' });
  assert.equal(v.yourAnswerLine, '你的答案：8 點');
  assert.deepEqual(v.result.patternNotes, ['這題有連音', '‿ 表示連音']);
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
});

test('liaison only on 2, 3, 6, 10, 20, 22, 23 (BR-011, A-019)', () => {
  for (let hour = 0; hour < 24; hour++) {
    const v = timePractice(hour).practice.checkTime(hour);
    assert.equal(v.result.textFr.includes('‿'), [2, 3, 6, 10, 20, 22, 23].includes(hour), String(hour));
  }
});

test('9 and 19 點: neuf is said neuv, no liaison mark (US-006-A5, A-024, SC-030)', () => {
  for (const hour of [9, 19]) {
    const v = timePractice(hour).practice.checkTime(hour);
    assert.equal(v.result.textFr.includes('‿'), false);
    assert.deepEqual(v.result.patternNotes, ['這題有特別的念法', 'neuf 在 heures 前念成 neuv']);
  }
});

test('switching to 時間題 while playing: speech stops, new question, cleared, score kept; no 只練特殊念法題 (US-006-A7, US-006-A8, SC-032)', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickHour(20)]), speaker });
  const before = practice.start();
  practice.check(14, 7);
  practice.setSpecialOnly(true);
  practice.play();
  speaker.calls.length = 0;
  const v = practice.setQuestionType('time');
  assert.deepEqual(speaker.calls, [{ type: 'stop' }]);
  assert.equal(v.questionType, 'time');
  assert.deepEqual(v.answerFields, ['hour']);
  assert.notEqual(v.questionId, before.questionId);
  assert.equal(v.playing, false);
  assert.equal(v.result, null);
  assert.deepEqual(v.score, { correct: 1, answered: 1 });
  assert.equal(v.showSpecialOnly, false);
  assert.equal(v.specialOnly, true);
  assert.equal(v.instruction, '按 ▶ 播放 聽題目，再填寫你聽到的是幾點');
  practice.play();
  assert.equal(lastSpoken(speaker).text, 'à vingt heures');
});

test('next 時間題 is never the same hour as the previous one (BR-010)', () => {
  const { practice } = timePractice(8, 8, 15);
  practice.checkTime(8);
  practice.next();
  assert.equal(practice.checkTime(15).result.isCorrect, true);
});

test('drawn hours are always 0–23 (BR-010)', () => {
  const p = createPractice({ random: Math.random, speaker: fakeSpeaker() });
  p.start();
  p.setQuestionType('time');
  for (let i = 0; i < 200; i++) {
    assert.match(p.checkTime(0).result.correctTime, /^(1?\d|2[0-3]) 點$/);
    p.next();
  }
});

test('Français: 20 h and French notes', () => {
  const { practice } = timePractice(9);
  practice.setLanguage('fr');
  const v = practice.checkTime(21);
  assert.deepEqual(v.resultLines, { correct: ['Bonne réponse : 9 h'], fr: 'à neuf heures' });
  assert.equal(v.yourAnswerLine, 'Votre réponse : 21 h');
  assert.equal(v.text.questionTypes.time, 'Heures');
  assert.equal(practice.setLanguage('zh').result.correctTime, '9 點');
});

test('checkTime is ignored outside 時間題, check is ignored in 時間題', () => {
  const date = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker() });
  date.start();
  assert.equal(date.checkTime(8).phase, 'answering');
  const { practice } = timePractice(8);
  assert.equal(practice.check(14, 7).phase, 'answering');
});
