// Ticket #19: 限時作答 (US-008, BR-017), through the Practice module's public interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, fakeSpeaker, fakeTimer, pickDate, pickPhone, pickHour, pickPrice } from './helpers.js';

// 日期題 14/7, then 3/4 for the next question; 限時作答 on (and the given 秒數) before playing.
function timedPractice({ seconds, draws = [...pickDate(14, 7), ...pickDate(3, 4)] } = {}) {
  const timer = fakeTimer();
  const practice = createPractice({ random: fakeRandom(draws), speaker: fakeSpeaker(), timer });
  practice.start();
  if (seconds !== undefined) practice.setTimeLimitSeconds(String(seconds));
  const view = practice.setTimeLimit(true);
  return { practice, timer, view };
}
const ticks = (practice, n) => { let v; for (let i = 0; i < n; i++) v = practice.tick(); return v; };

test('限時作答 is off by default; switched on the 秒數 is 10 (US-008-A7, FLD-028, FLD-029)', () => {
  const p = createPractice({ random: fakeRandom(pickDate(14, 7)), speaker: fakeSpeaker(), timer: fakeTimer() });
  const v = p.start();
  assert.equal(v.timeLimitOn, false);
  assert.equal(v.timerStatus, null);
  const on = p.setTimeLimit(true);
  assert.equal(on.timeLimitOn, true);
  assert.equal(on.timeLimitSeconds, 10);
});

test('the countdown starts when the question is first read to the end, then counts down each second (US-008-A1, A-033)', () => {
  const { practice, timer, view } = timedPractice();
  assert.equal(view.timerStatus, '念完後開始計時');
  assert.equal(view.timeLeft, null);
  practice.play();
  assert.equal(timer.running(), false);
  let v = practice.playbackEnded();
  assert.equal(timer.running(), true);
  assert.equal(v.timeLeft, 10);
  assert.equal(v.timerStatus, '剩 10 秒');
  assert.equal(v.timerUrgent, false);
  v = ticks(practice, 7);
  assert.equal(v.timerStatus, '剩 3 秒');
  assert.equal(v.timerUrgent, true);
});

test('checked in time: judged as usual, the countdown stops and goes (US-008-A2)', () => {
  const { practice, timer } = timedPractice();
  practice.play();
  practice.playbackEnded();
  practice.tick();
  const v = practice.check(14, 7);
  assert.equal(v.result.message, '答對了！');
  assert.equal(v.timeLeft, null);
  assert.equal(v.timerStatus, null);
  assert.equal(timer.running(), false);
  assert.equal(practice.tick().score.answered, 1); // a stray tick changes nothing
});

test('time up: wrong, counted, correct answer without 「你的答案」, fields disabled, 下一題 on (US-008-A3, A-034)', () => {
  const { practice, timer } = timedPractice({ seconds: 3 });
  practice.play();
  practice.playbackEnded();
  const v = ticks(practice, 3);
  assert.equal(timer.running(), false);
  assert.equal(v.result.isCorrect, false);
  assert.equal(v.result.message, '時間到，答錯了');
  assert.deepEqual(v.resultLines, { correct: ['正確答案：7 月 14 日'], fr: 'le quatorze juillet' });
  assert.equal(v.yourAnswerLine, null);
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
  assert.equal(v.inputsEnabled, false);
  assert.equal(v.canNext, true);
  assert.equal(v.timerStatus, null);
  assert.equal(practice.check(14, 7).score.answered, 1); // a late check is ignored
});

test('a blank or invalid check is not judged and the countdown goes on (US-008-A4)', () => {
  const { practice, timer } = timedPractice({ seconds: 5 });
  practice.play();
  practice.playbackEnded();
  practice.tick();
  const v = practice.check('', '');
  assert.equal(v.error.message, '請填寫日期和月份');
  assert.equal(v.timeLeft, 4);
  assert.equal(timer.running(), true);
  assert.equal(ticks(practice, 4).result.message, '時間到，答錯了');
});

test('replaying does not restart the countdown (US-008-A5)', () => {
  const { practice, timer } = timedPractice();
  practice.play();
  practice.playbackEnded();
  ticks(practice, 4);
  practice.play();
  assert.equal(practice.playbackEnded().timeLeft, 6);
  assert.deepEqual(timer.calls, ['start']);
});

test('a failed playback does not start the countdown (A-034)', () => {
  const { practice, timer } = timedPractice();
  practice.play();
  const v = practice.playbackFailed();
  assert.equal(v.timeLeft, null);
  assert.equal(v.timerStatus, '念完後開始計時');
  assert.equal(timer.running(), false);
});

test('every 題型 is timed the same way; time up shows its correct answer (US-008-A6)', () => {
  const cases = [
    ['phone', pickPhone('0912345678'), ['正確答案：0912 345 678（', { fr: 'zéro neuf, douze, trente-quatre, cinquante-six, soixante-dix-huit' }, '）']],
    ['time', pickHour(20), ['正確答案：20 點']],
    ['price', pickPrice(97), ['正確答案：97 €（', { fr: 'quatre-vingt-dix-sept euros' }, '）']],
  ];
  for (const [type, draws, correct] of cases) {
    const { practice } = timedPractice({ seconds: 3, draws: [...pickDate(14, 7), ...draws] });
    practice.setQuestionType(type);
    practice.play();
    practice.playbackEnded();
    const v = ticks(practice, 3);
    assert.equal(v.result.message, '時間到，答錯了', type);
    assert.deepEqual(v.resultLines.correct, correct, type);
    assert.equal(v.yourAnswerLine, null, type);
    assert.equal(v.result.wrongSegmentsText ?? null, null, type);
  }
});

test('秒數 not a whole 3～60: the old 秒數 stays, field marked (US-008-A8, A-032)', () => {
  const { practice } = timedPractice();
  for (const wrong of ['2', '61', 'abc', '', '4.5']) {
    const v = practice.setTimeLimitSeconds(wrong);
    assert.equal(v.timeLimitSeconds, 10, wrong);
    assert.deepEqual(v.timeLimitError, { fields: ['time-limit-seconds'], message: '秒數要填 3～60 的整數' }, wrong);
  }
  const v = practice.setTimeLimitSeconds(' 30 ');
  assert.equal(v.timeLimitSeconds, 30);
  assert.equal(v.timeLimitError, null);
});

test('switched off while counting down: the countdown stops at once, the question is answered as usual (US-008-A9, A-035)', () => {
  const { practice, timer } = timedPractice();
  practice.play();
  practice.playbackEnded();
  const v = practice.setTimeLimit(false);
  assert.equal(timer.running(), false);
  assert.equal(v.timeLeft, null);
  assert.equal(v.timerStatus, null);
  assert.equal(v.timeLimitNotice, null);
  assert.equal(practice.check(14, 7).result.message, '答對了！');
});

test('switched on or 秒數 changed after playing: this question untimed, 「下一題起生效」, the next one timed (US-008-A10, A-035)', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickDate(3, 4)]), speaker: fakeSpeaker(), timer: fakeTimer() });
  p.start();
  p.play();
  let v = p.setTimeLimit(true);
  assert.equal(v.timeLimitNotice, '下一題起生效');
  assert.equal(v.timerStatus, null);
  assert.equal(p.playbackEnded().timeLeft, null);
  p.check(1, 1);
  v = p.next();
  assert.equal(v.timeLimitNotice, null);
  assert.equal(v.timerStatus, '念完後開始計時');
  // 秒數 changed once this question has been played: it keeps its 10 s.
  v = p.setTimeLimitSeconds('20');
  assert.equal(v.timeLimitNotice, '下一題起生效');
  assert.equal(p.playbackEnded().timeLeft, 10);
});

test('switched on or 秒數 changed before the question was played: it applies to this question at once (US-008-A10)', () => {
  const { practice, view } = timedPractice({ seconds: 20 });
  assert.equal(view.timeLimitNotice, null);
  practice.setTimeLimitSeconds('5');
  practice.play();
  assert.equal(practice.playbackEnded().timeLeft, 5);
});

test('a new question stops the countdown; it restarts from the 秒數 once the new one is read (US-008-A11)', () => {
  // 下一題 (after checking), switching 題型, and a 出題設定 change that replaces an unchecked question.
  const { practice, timer } = timedPractice({ draws: [...pickDate(14, 7), ...pickDate(3, 4), ...pickHour(8), ...pickHour(9), ...pickHour(10)] });
  practice.play();
  practice.playbackEnded();
  practice.tick();
  practice.check(1, 1);
  let v = practice.next();
  assert.equal(v.timerStatus, '念完後開始計時');
  assert.equal(practice.playbackEnded().timeLeft, 10);
  practice.tick();
  v = practice.setQuestionType('time');
  assert.equal(timer.running(), false);
  assert.equal(v.timeLeft, null);
  practice.play();
  practice.playbackEnded();
  practice.tick();
  v = practice.setTimeScope('minute');
  assert.equal(timer.running(), false);
  assert.equal(v.timerStatus, '念完後開始計時');
});

test('限時作答 and 秒數 stay across 題型; switching 介面語言 keeps the countdown', () => {
  const { practice } = timedPractice({ seconds: 15, draws: [...pickDate(14, 7), ...pickHour(8)] });
  practice.setQuestionType('time');
  practice.play();
  practice.playbackEnded();
  practice.tick();
  const v = practice.setLanguage('fr');
  assert.equal(v.timeLimitOn, true);
  assert.equal(v.timeLimitSeconds, 15);
  assert.equal(v.timeLeft, 14);
});

test('Français: 限時作答 status, time-up message and 秒數 error in French', () => {
  const { practice } = timedPractice({ seconds: 3 });
  let v = practice.setLanguage('fr');
  assert.equal(v.timerStatus, 'Le chrono démarre après l’écoute');
  assert.equal(v.text.timeLimit, 'Temps limité');
  practice.play();
  assert.equal(practice.playbackEnded().timerStatus, '3 s');
  assert.equal(practice.setTimeLimitSeconds('99').timeLimitError.message, 'Entre 3 et 60 secondes');
  v = ticks(practice, 3);
  assert.equal(v.result.message, 'Temps écoulé — ce n’est pas ça');
});
