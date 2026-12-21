import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, pickDate, fakeSpeaker } from './helpers.js';

function questionOf(p) {
  return p.check(1, 1).result;
}

test('switch is off by default (FLD-023, A-018)', () => {
  const p = createPractice({ random: fakeRandom(pickDate(5, 5)), speaker: fakeSpeaker() });
  const v = p.start();
  assert.equal(v.specialOnly, false);
  assert.equal(v.specialOnlyNotice, null);
});

test('switch on: every new question is special (US-004-A5)', () => {
  const p = createPractice({ random: Math.random, speaker: fakeSpeaker() });
  p.start();
  p.setSpecialOnly(true);
  for (let i = 0; i < 500; i++) {
    const r = questionOf(p);
    assert.notEqual(r.pattern, 'normal');
    p.next();
  }
});

test('switch on before checking: question replaced now, inputs reset (US-004-A6, A-008)', () => {
  // first draw normal 5/5, then roll 0.9 (ignored by specialOnly) + index → special
  const p = createPractice({ random: fakeRandom([...pickDate(5, 5), 0.9, 0]), speaker: fakeSpeaker() });
  const before = p.start().questionId;
  const v = p.setSpecialOnly(true);
  assert.equal(v.specialOnly, true);
  assert.notEqual(v.questionId, before);
  assert.equal(v.specialOnlyNotice, null);
  assert.notEqual(questionOf(p).pattern, 'normal');
});

test('switch on after checking: notice shown, takes effect next question (A-008)', () => {
  const p = createPractice({ random: fakeRandom([...pickDate(5, 5), 0.9, 0]), speaker: fakeSpeaker() });
  p.start();
  const checked = p.check(5, 5);
  const v = p.setSpecialOnly(true);
  assert.equal(v.specialOnlyNotice, '下一題起生效');
  assert.equal(v.questionId, checked.questionId);
  assert.equal(v.result.correctDate, '5 月 5 日');
  const n = p.next();
  assert.equal(n.specialOnlyNotice, null);
  assert.notEqual(questionOf(p).pattern, 'normal');
});

test('switch off: about 1 in 3 questions are special again, as when it was never on (BR-004)', () => {
  const p = createPractice({ random: Math.random, speaker: fakeSpeaker() });
  p.start();
  p.setSpecialOnly(true);
  p.check(1, 1); p.next();
  p.setSpecialOnly(false);
  let special = 0;
  const N = 3000;
  for (let i = 0; i < N; i++) {
    if (questionOf(p).pattern !== 'normal') special++;
    p.next();
  }
  assert.ok(special / N > 0.28 && special / N < 0.39, `share ${special / N}`);
});
