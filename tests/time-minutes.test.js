// 時間題 範圍 (只有時／時和分) and 口語說法 (moins, et quart, et demie), through the Practice module's public interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, fakeSpeaker, pickDate, pickHour, pickTime } from './helpers.js';

// Start on 14/7, switch to 時間題 (drawing a whole hour), then apply the settings, which redraw at once.
function minutePractice(draws, { colloquial = false } = {}) {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(14, 7), ...pickHour(5), ...draws]);
  const practice = createPractice({ random, speaker });
  practice.start();
  practice.setQuestionType('time');
  if (colloquial) practice.setTimeColloquial(true); // remembered, no redraw while 只有時
  const view = practice.setTimeScope('minute');
  return { practice, speaker, view };
}
const plain = (hour, minute) => minutePractice(pickTime(hour, minute));
const colloquial = (hour, minute) =>
  minutePractice(pickTime(hour, minute, { colloquialOn: true, style: 'colloquial' }), { colloquial: true });
const spoken = ({ practice, speaker }) => {
  practice.play();
  return speaker.calls.filter((c) => c.type === 'speak').at(-1).text;
};

test('時間題 defaults to 只有時: hour field only, no 口語說法 option', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickHour(8)]), speaker: fakeSpeaker() });
  p.start();
  const v = p.setQuestionType('time');
  assert.equal(v.showTimeSettings, true);
  assert.equal(v.timeScope, 'hour');
  assert.equal(v.timeColloquial, false);
  assert.equal(v.showTimeColloquial, false);
  assert.deepEqual(v.answerFields, ['hour']);
  assert.equal(p.checkTime(8).result.isCorrect, true);
});

test('時和分: hour and minute fields; the 口語說法 option shows', () => {
  const { view } = plain(15, 42);
  assert.deepEqual(view.answerFields, ['hour', 'minute']);
  assert.equal(view.showTimeColloquial, true);
});

test('時和分 reads hour + minute in 24-hour French; minute 1, 21, 31… are feminine', () => {
  const cases = [
    [15, 42, 'à quinze heures quarante-deux'],
    [8, 0, 'à huit heures'],
    [1, 1, 'à une heure une'],
    [20, 21, 'à vingt heures vingt et une'],
    [0, 51, 'à zéro heure cinquante et une'],
  ];
  for (const [h, m, text] of cases) assert.equal(spoken(plain(h, m)), text, `${h}:${m}`);
});

test('時和分 answered right: 15:42; minute blank or out of 0–59 is not judged', () => {
  for (const [answer, message] of [['', '請填寫幾分'], [60, '分要填 0～59'], [-1, '分要填 0～59'], [4.5, '分要填 0～59']]) {
    const v = plain(15, 42).practice.checkTime(15, answer);
    assert.deepEqual(v.error, { fields: ['minute'], at: 'minute', message }, String(answer));
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
  const v = plain(15, 42).practice.checkTime('15', '42');
  assert.equal(v.result.isCorrect, true);
  assert.deepEqual(v.resultLines, { correct: ['15:42'], fr: 'à quinze heures quarante-deux' });
});

test('時和分 answered wrong: correct time and your time with minutes, padded', () => {
  const v = plain(9, 5).practice.checkTime(9, 15);
  assert.deepEqual(v.resultLines, { correct: ['正確答案：9:05'], fr: 'à neuf heures cinq' });
  assert.equal(v.yourAnswerLine, '你的答案：9:15');
  assert.deepEqual(v.result.patternNotes, ['這題有特別的念法', 'neuf 在 heures 前念成 neuv']);
});

test('口語說法 phrases: et quart, et demie, moins le quart, moins 25/20/10/5, on the 12-hour clock', () => {
  const cases = [
    [15, 15, 'à trois heures et quart'],
    [15, 30, 'à trois heures et demie'],
    [15, 45, 'à quatre heures moins le quart'],
    [15, 35, 'à quatre heures moins vingt-cinq'],
    [15, 40, 'à quatre heures moins vingt'],
    [15, 50, 'à quatre heures moins dix'],
    [15, 55, 'à quatre heures moins cinq'],
    [0, 45, 'à une heure moins le quart'],
    [11, 45, 'à midi moins le quart'],
    [12, 30, 'à midi et demi'],
    [23, 45, 'à minuit moins le quart'],
    [0, 15, 'à minuit et quart'],
  ];
  for (const [h, m, text] of cases) assert.equal(spoken(colloquial(h, m)), text, `${h}:${m}`);
});

test('口語說法 is 12-hour: 3:45 and 15:45 both count; the note says so', () => {
  for (const hour of [3, 15]) {
    const v = colloquial(15, 45).practice.checkTime(hour, 45);
    assert.equal(v.result.isCorrect, true, String(hour));
    assert.deepEqual(v.resultLines, { correct: ['3:45 或 15:45'], fr: 'à quatre heures moins le quart' });
    assert.deepEqual(v.result.patternNotes,
      ['這題是口語說法', 'moins le quart = 差 15 分', '口語說法用 12 小時制，上午或下午都算對']);
  }
  const wrong = colloquial(15, 45).practice.checkTime(16, 45);
  assert.equal(wrong.result.isCorrect, false);
  assert.equal(wrong.yourAnswerLine, '你的答案：16:45');
});

test('midi and minuit are exact: 11:45 only, not 23:45', () => {
  assert.equal(colloquial(11, 45).practice.checkTime(23, 45).result.isCorrect, false);
  const v = colloquial(11, 45).practice.checkTime(11, 45);
  assert.equal(v.result.isCorrect, true);
  assert.deepEqual(v.resultLines, { correct: ['11:45'], fr: 'à midi moins le quart' });
  assert.deepEqual(v.result.patternNotes, ['這題是口語說法', 'moins le quart = 差 15 分']);
});

test('口語說法 keeps the liaison mark: trois‿heures et quart', () => {
  const v = colloquial(3, 15).practice.checkTime(3, 15);
  assert.equal(v.result.textFr, 'à trois‿heures et quart');
  assert.deepEqual(v.result.patternNotes,
    ['這題有連音', '‿ 表示連音', '這題是口語說法', 'et quart = 過 15 分', '口語說法用 12 小時制，上午或下午都算對']);
});

test('口語說法 on: a draw at or above 1/2 is plain 24-hour time', () => {
  const p = minutePractice(pickTime(15, 45, { colloquialOn: true, style: 'plain' }), { colloquial: true });
  assert.equal(spoken(p), 'à quinze heures quarante-cinq');
});

test('口語說法 only with 時和分: ticking it while 只有時 keeps the question', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickHour(8)]), speaker: fakeSpeaker() });
  p.start();
  const before = p.setQuestionType('time');
  const v = p.setTimeColloquial(true);
  assert.equal(v.questionId, before.questionId);
  assert.equal(v.timeColloquial, true);
  assert.deepEqual(v.answerFields, ['hour']);
});

test('a new 範圍 after checking waits for 下一題, with a notice', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickHour(8), ...pickTime(15, 42)]), speaker: fakeSpeaker() });
  p.start();
  p.setQuestionType('time');
  p.checkTime(8);
  const waiting = p.setTimeScope('minute');
  assert.equal(waiting.timeSettingsNotice, '下一題起生效');
  assert.deepEqual(waiting.answerFields, ['hour']); // still the checked 只有時 question
  const next = p.next();
  assert.equal(next.timeSettingsNotice, null);
  assert.deepEqual(next.answerFields, ['hour', 'minute']);
});

test('Français: 15 h 42, « moins le quart » note', () => {
  const p = colloquial(15, 45).practice;
  p.setLanguage('fr');
  const v = p.checkTime(16, 45);
  assert.deepEqual(v.resultLines, { correct: ['Bonne réponse : 3 h 45 ou 15 h 45'], fr: 'à quatre heures moins le quart' });
  assert.equal(v.yourAnswerLine, 'Votre réponse : 16 h 45');
  assert.equal(v.result.patternNotes[1], '« moins le quart » = − 15 min');
});
