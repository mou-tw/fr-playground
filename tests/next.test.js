import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, pickDate, fakeSpeaker } from './helpers.js';

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

test('下一題 disabled with hint before checking; enabled after', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(1, 1), ...pickDate(2, 2)]), speaker: fakeSpeaker() });
  let v = p.start();
  assert.equal(v.canNext, false);
  assert.equal(v.nextHint, '先對答案才能換下一題');
  assert.equal(p.next().phase, 'answering');
  v = p.check(1, 1);
  assert.equal(v.canNext, true);
  assert.equal(v.nextHint, '按「下一題」繼續');
});

test('next stops speech, clears result and error, keeps score', () => {
  const s = fakeSpeaker();
  const p = createPractice({ random: fakeRandom([...pickDate(1, 1), ...pickDate(2, 2)]), speaker: s });
  p.start();
  p.check(1, 1);
  s.calls.length = 0;
  const v = p.next();
  assert.deepEqual(s.calls, [{ type: 'stop' }]);
  assert.equal(v.phase, 'answering');
  assert.equal(v.result, null);
  assert.equal(v.error, null);
  assert.deepEqual(v.score, { correct: 1, answered: 1 });
  assert.equal(p.check(2, 2).result.isCorrect, true);
});

test('score starts 0/0 and invalid checks do not count', () => {
  const p = createPractice({ random: fakeRandom(pickDate(5, 3)), speaker: fakeSpeaker() });
  assert.deepEqual(p.start().score, { correct: 0, answered: 0 });
  assert.deepEqual(p.check(null, 3).score, { correct: 0, answered: 0 });
  assert.deepEqual(p.check(4, 3).score, { correct: 0, answered: 1 });
});

test('property: many questions are valid dates and never repeat the previous one', () => {
  const p = createPractice({ random: Math.random, speaker: fakeSpeaker() });
  p.start();
  let prev = null;
  for (let i = 0; i < 3000; i++) {
    const r = p.check(1, 1).result;
    const [m, d] = r.correctDate.match(/\d+/g).map(Number);
    assert.ok(m >= 1 && m <= 12 && d >= 1 && d <= DAYS[m - 1], r.correctDate);
    assert.notEqual(r.correctDate, prev);
    prev = r.correctDate;
    p.next();
  }
});

test('repeat draw is re-rolled', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(9, 9), ...pickDate(9, 9), ...pickDate(10, 10)]), speaker: fakeSpeaker() });
  p.start(); p.check(1, 1);
  p.next();
  assert.equal(p.check(1, 1).result.correctDate, '10 月 10 日');
});
