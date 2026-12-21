// 年齡題: hear « J'ai vingt ans », write the age; practises the liaison into « ans » and after the subject.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { AGE_SUBJECTS, fakeRandom, fakeSpeaker, pickAge, pickDate } from './helpers.js';

// Start on 14/7 (D1), then switch to 年齡題 drawing the given [age, subject] pairs.
function agePractice(...questions) {
  const speaker = fakeSpeaker();
  const random = fakeRandom([...pickDate(14, 7), ...questions.flatMap(([age, subject]) => pickAge(age, subject))]);
  const practice = createPractice({ random, speaker });
  practice.start();
  const view = practice.setQuestionType('age');
  return { practice, speaker, view };
}
const lastSpoken = (speaker) => speaker.calls.filter((c) => c.type === 'speak').at(-1);

test('年齡題 shows one 年齡 field and no 出題設定', () => {
  const { view } = agePractice([20]);
  assert.equal(view.questionType, 'age');
  assert.deepEqual(view.answerFields, ['age']);
  assert.equal(view.showSpecialOnly, false);
  assert.equal(view.showPriceSettings, false);
  assert.equal(view.showTimeSettings, false);
  assert.equal(view.text.questionTypes.age, '年齡題');
});

test('播放 reads subject + French number + an(s), every subject', () => {
  const cases = [
    [1, "J'ai", "J'ai un an"],
    [2, 'Tu as', 'Tu as deux ans'],
    [21, 'Il a', 'Il a vingt et un ans'],
    [71, 'Elle a', 'Elle a soixante et onze ans'],
    [80, 'Nous avons', 'Nous avons quatre-vingts ans'],
    [81, 'Vous avez', 'Vous avez quatre-vingt-un ans'],
    [97, 'Ils ont', 'Ils ont quatre-vingt-dix-sept ans'],
    [99, 'Elles ont', 'Elles ont quatre-vingt-dix-neuf ans'],
  ];
  for (const [age, subject, text] of cases) {
    const { practice, speaker } = agePractice([age, subject]);
    practice.play();
    assert.equal(lastSpoken(speaker).text, text, `${subject} ${age}`);
  }
});

test('the number links into an(s): liaison, enchaînement, or neuf said neuv', () => {
  const cases = [
    // liaison: a silent final consonant is said
    [1, "J'ai un‿an", 'liaison'],
    [2, "J'ai deux‿ans", 'liaison'],
    [3, "J'ai trois‿ans", 'liaison'],
    [6, "J'ai six‿ans", 'liaison'],
    [10, "J'ai dix‿ans", 'liaison'],
    [20, "J'ai vingt‿ans", 'liaison'],
    [21, "J'ai vingt et un‿ans", 'liaison'],
    [80, "J'ai quatre-vingts‿ans", 'liaison'],
    [90, "J'ai quatre-vingt-dix‿ans", 'liaison'],
    // enchaînement: a final consonant already said runs on
    [4, "J'ai quatre‿ans", 'enchainement'],
    [5, "J'ai cinq‿ans", 'enchainement'],
    [8, "J'ai huit‿ans", 'enchainement'],
    [11, "J'ai onze‿ans", 'enchainement'],
    [30, "J'ai trente‿ans", 'enchainement'],
    [77, "J'ai soixante-dix-sept‿ans", 'enchainement'],
    // neuf before ans is said neuv: a note, no ‿ (as A-024 for heures)
    [9, "J'ai neuf ans", 'neuv'],
    [19, "J'ai dix-neuf ans", 'neuv'],
  ];
  for (const [age, fr, pattern] of cases) {
    const v = agePractice([age]).practice.checkAge(age);
    assert.equal(v.resultLines.fr, fr, String(age));
    assert.equal(v.result.pattern, pattern, String(age));
  }
});

test('the subject is marked too: j’ai elided, il‿a, elle‿a enchaînement, nous‿avons … elles‿ont liaison', () => {
  const marked = {
    "J'ai": "J'ai vingt‿ans",
    'Tu as': 'Tu as vingt‿ans',
    'Il a': 'Il‿a vingt‿ans',
    'Elle a': 'Elle‿a vingt‿ans',
    'Nous avons': 'Nous‿avons vingt‿ans',
    'Vous avez': 'Vous‿avez vingt‿ans',
    'Ils ont': 'Ils‿ont vingt‿ans',
    'Elles ont': 'Elles‿ont vingt‿ans',
  };
  for (const [subject, fr] of Object.entries(marked)) {
    assert.equal(agePractice([20, subject]).practice.checkAge(20).resultLines.fr, fr, subject);
  }
});

test('notes name each kind of link once, subject first', () => {
  const notes = (age, subject) => agePractice([age, subject]).practice.checkAge(age).result.patternNotes;
  assert.deepEqual(notes(20, "J'ai"), ['je 在 ai 前省略成 j’', '這題有連音', '‿ 表示連音']);
  assert.deepEqual(notes(20, 'Tu as'), ['這題有連音', '‿ 表示連音']);
  assert.deepEqual(notes(20, 'Nous avons'), ['這題有連音', '‿ 表示連音']);
  assert.deepEqual(notes(5, 'Nous avons'), ['這題有連音', '‿ 表示連音', '這題有連讀', '‿ 也表示連讀：字尾念出的子音直接接到下一個字']);
  assert.deepEqual(notes(5, 'Il a'), ['這題有連讀', '‿ 也表示連讀：字尾念出的子音直接接到下一個字']);
  assert.deepEqual(notes(9, 'Tu as'), ['這題有特別的念法', 'neuf 在 ans 前念成 neuv']);
});

test('20 answered 20: 答對了！, 20 歲 with the French on its own line', () => {
  const v = agePractice([20, "J'ai"]).practice.checkAge(' 20 ');
  assert.equal(v.result.message, '答對了！');
  assert.deepEqual(v.resultLines, { correct: ['20 歲'], fr: "J'ai vingt‿ans" });
  assert.equal(v.yourAnswerLine, null);
  assert.deepEqual(v.score, { correct: 1, answered: 1 });
  assert.equal(v.inputsEnabled, false);
});

test('20 answered 22: correct answer and your answer; in Français written « 20 ans »', () => {
  const { practice } = agePractice([20]);
  const v = practice.checkAge('22');
  assert.equal(v.result.message, '答錯了');
  assert.deepEqual(v.resultLines, { correct: ['正確答案：20 歲'], fr: "J'ai vingt‿ans" });
  assert.equal(v.yourAnswerLine, '你的答案：22 歲');
  assert.deepEqual(v.score, { correct: 0, answered: 1 });
  const fr = practice.setLanguage('fr');
  assert.deepEqual(fr.resultLines.correct, ['Bonne réponse : 20 ans']);
  assert.equal(fr.yourAnswerLine, 'Votre réponse : 22 ans');
});

test('blank or not a whole 1–99: message shown, not judged', () => {
  const cases = { '': '請填寫年齡', 0: '年齡要填 1～99', 100: '年齡要填 1～99', 2.5: '年齡要填 1～99', abc: '年齡要填 1～99' };
  for (const [answer, message] of Object.entries(cases)) {
    const v = agePractice([20]).practice.checkAge(answer);
    assert.deepEqual(v.error, { fields: ['age'], at: 'age', message }, answer);
    assert.equal(v.result, null);
    assert.deepEqual(v.score, { correct: 0, answered: 0 });
  }
});

test('checkAge is ignored in another 題型, and other checks in 年齡題', () => {
  const { practice } = agePractice([20]);
  assert.equal(practice.check(14, 7).result, null);
  assert.equal(practice.checkPrice('20').result, null);
  practice.setQuestionType('date');
  assert.equal(practice.checkAge('20').result, null);
});

test('下一題 never repeats the same age and subject at once', () => {
  const { practice, speaker } = agePractice([20, "J'ai"], [20, "J'ai"], [20, 'Tu as']);
  practice.checkAge(20);
  practice.next();
  assert.equal(lastSpoken(speaker).text, 'Tu as vingt ans');
});

test('3000 draws: every age is 1–99, every subject is used', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: Math.random, speaker });
  practice.start();
  practice.setQuestionType('age');
  const subjects = new Set();
  for (let i = 0; i < 3000; i++) {
    const text = lastSpoken(speaker)?.text;
    const v = practice.checkAge(1);
    const age = Number((v.result.isCorrect ? v.resultLines.correct[0] : v.resultLines.correct[0].replace('正確答案：', '')).replace(' 歲', ''));
    assert.ok(Number.isInteger(age) && age >= 1 && age <= 99, String(age));
    subjects.add(AGE_SUBJECTS.find((s) => v.resultLines.fr.replace(/‿/g, ' ').startsWith(`${s} `)));
    practice.next();
    if (i > 0) assert.ok(text, 'next plays the question');
  }
  assert.deepEqual([...subjects].sort(), [...AGE_SUBJECTS].sort());
});
