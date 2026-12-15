import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, pickDate, fakeSpeaker } from './helpers.js';

const make = (opts) => createPractice({
  random: fakeRandom([...pickDate(14, 7), ...pickDate(5, 5)]), speaker: fakeSpeaker(opts),
});

test('no voice error before voices have loaded; shown once loaded (BR-005)', () => {
  const p = make({ hasFrench: false });
  const v = p.start();
  assert.equal(v.voiceError, null);
  assert.equal(v.canPlay, false);
  assert.equal(p.voicesLoaded().voiceError, '你的瀏覽器沒有法文語音，請改用 Chrome、Edge 或 Safari');
});

test('error message sits by month when month is missing, else by day (SCR-001)', () => {
  const p = make();
  p.start();
  assert.equal(p.check(null, null).error.at, 'month');
  assert.equal(p.check(3, null).error.at, 'month');
  assert.equal(p.check(null, 3).error.at, 'day');
  assert.equal(p.check(40, 3).error.at, 'day');
});

test('primary action is check before checking, next after (SCR-001 按鈕主次)', () => {
  const p = make();
  assert.equal(p.start().primaryAction, 'check');
  assert.equal(p.check(14, 7).primaryAction, 'next');
  assert.equal(p.next().primaryAction, 'check');
});

test('next gives a new question id; viewing does not change it', () => {
  const p = make();
  const a = p.start();
  assert.equal(p.playbackEnded().questionId, a.questionId);
  p.check(14, 7);
  assert.notEqual(p.next().questionId, a.questionId);
});
