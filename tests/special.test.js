import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, pickDate, fakeSpeaker } from './helpers.js';

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LIAISON_DAYS = [2, 3, 6, 10, 20, 21, 22, 23, 26, 31];
const VOWEL_MONTHS = [4, 8, 10]; // avril, août, octobre

function checkedResult(day, month, answer = [day, month]) {
  const p = createPractice({ random: fakeRandom(pickDate(day, month)), speaker: fakeSpeaker() });
  p.start();
  return p.check(...answer).result;
}

test('sentence pattern table: every valid date of 1-31 x 12 months', () => {
  for (let month = 1; month <= 12; month++) {
    for (let day = 1; day <= DAYS[month - 1]; day++) {
      const expected = day === 8 || day === 11 ? 'keepLe'
        : LIAISON_DAYS.includes(day) && VOWEL_MONTHS.includes(month) ? 'liaison' : 'normal';
      assert.equal(checkedResult(day, month).pattern, expected, `${day}/${month}`);
    }
  }
});

test('liaison date shows ‿ and notes, whether correct or wrong (US-004-A1, A4)', () => {
  for (const answer of [[2, 4], [3, 4]]) {
    const r = checkedResult(2, 4, answer);
    assert.equal(r.textFr, 'le deux‿avril');
    assert.deepEqual(r.patternNotes, ['這題有連音', '‿ 表示連音']);
  }
  assert.equal(checkedResult(21, 10).textFr, 'le vingt et un‿octobre');
});

test('liaison date is spoken without the ‿ mark', () => {
  const s = fakeSpeaker();
  const p = createPractice({ random: fakeRandom(pickDate(2, 4)), speaker: s });
  p.start();
  p.play();
  assert.equal(s.calls.find((c) => c.type === 'speak').text, 'le deux avril');
});

test('keep-le date explains le is not elided (US-004-A3, A7)', () => {
  const onze = checkedResult(11, 4);
  assert.equal(onze.textFr, 'le onze avril');
  assert.deepEqual(onze.patternNotes, ['這題有不省略的念法', 'onze 前面的 le 不省略']);
  assert.deepEqual(checkedResult(8, 8).patternNotes, ['這題有不省略的念法', 'huit 前面的 le 不省略']);
});

test('normal dates have no liaison marks (US-004-A2)', () => {
  for (const [d, m] of [[15, 3], [5, 4], [1, 4]]) {
    const r = checkedResult(d, m);
    assert.equal(r.pattern, 'normal');
    assert.ok(!r.textFr.includes('‿'));
    assert.deepEqual(r.patternNotes, []);
  }
});

test('view before checking does not reveal the pattern (US-004-A4)', () => {
  const p = createPractice({ random: fakeRandom(pickDate(2, 4)), speaker: fakeSpeaker() });
  const json = JSON.stringify([p.start(), p.play(), p.check(null, null)]);
  for (const leak of ['liaison', 'keepLe', '連音', '不省略', 'avril', '‿']) assert.ok(!json.includes(leak), leak);
});

test('about 1/3 of questions are special in normal mode', () => {
  const p = createPractice({ random: Math.random, speaker: fakeSpeaker() });
  p.start();
  let special = 0;
  const N = 3000;
  for (let i = 0; i < N; i++) {
    const r = p.check(1, 1).result;
    if (r.pattern !== 'normal') special++;
    p.next();
  }
  assert.ok(special / N > 0.28 && special / N < 0.39, String(special / N));
});
