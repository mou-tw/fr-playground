// Ticket #3: replay, speed and playback states, through the Practice module's public interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPractice } from '../site/practice.js';
import { fakeRandom, fakeSpeaker, pickDate, pickPhone } from './helpers.js';

function practiceOn(day, month, opts) {
  const speaker = fakeSpeaker(opts);
  const practice = createPractice({ random: fakeRandom(pickDate(day, month)), speaker });
  practice.start();
  return { practice, speaker };
}
const speaks = (speaker) => speaker.calls.filter((c) => c.type === 'speak');

test('same question can be replayed any number of times, also after checking (US-002-A1)', () => {
  const { practice, speaker } = practiceOn(14, 7);
  for (let i = 0; i < 5; i++) { practice.play(); practice.playbackEnded(); }
  const view = practice.check(1, 1);
  assert.equal(view.canPlay, true);
  practice.play();
  assert.equal(speaks(speaker).length, 6);
  assert.ok(speaks(speaker).every((c) => c.text === 'le quatorze juillet'));
});

test('playing while playing stops first and restarts; shows 「播放中…」 (US-002-A3)', () => {
  const { practice, speaker } = practiceOn(14, 7);
  assert.equal(practice.play().playing, true);
  const view = practice.play();
  assert.deepEqual(speaker.calls.map((c) => c.type), ['stop', 'speak', 'stop', 'speak']);
  assert.equal(view.playing, true);
  assert.equal(view.playStatus, '播放中…');
  const ended = practice.playbackEnded();
  assert.equal(ended.playing, false);
  assert.equal(ended.playStatus, null);
});

test('rate defaults to normal; slow applies on the next play (US-002-A2, LST-003)', () => {
  const { practice, speaker } = practiceOn(14, 7);
  assert.equal(practice.play().rate, 'normal');
  const view = practice.setRate('slow');
  assert.equal(view.rate, 'slow');
  assert.equal(speaks(speaker).length, 1);
  const played = practice.play();
  assert.equal(speaks(speaker)[1].rate, 'slow');
  assert.equal(played.rate, 'slow');
  practice.setRate('normal');
  practice.play();
  assert.equal(speaks(speaker)[2].rate, 'normal');
});

test('no French voice listed: warning shown once voices loaded, but play still tries French (US-001-A6, BR-005)', () => {
  const { practice, speaker } = practiceOn(14, 7, { hasFrench: false });
  assert.equal(practice.playbackEnded().voiceError, null); // voices still loading
  practice.voicesLoaded();
  const view = practice.play();
  assert.equal(view.canPlay, true);
  assert.equal(view.voiceError, '你的瀏覽器沒有法文語音，請改用 Chrome、Edge 或 Safari');
  assert.equal(speaks(speaker).length, 1);
});

test('with a French voice there is no voice error', () => {
  const { practice } = practiceOn(14, 7);
  assert.equal(practice.play().voiceError, null);
});

test('playback failure shows retry message, cleared by the next play', () => {
  const { practice } = practiceOn(14, 7);
  practice.play();
  const failed = practice.playbackFailed();
  assert.equal(failed.playing, false);
  assert.equal(failed.playError, '播放失敗，請再按一次 ▶ 播放');
  assert.equal(failed.canPlay, true);
  assert.equal(practice.play().playError, null);
});

test('「下一題」 stops the old speech and plays the new question at once, at the current 語速', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickDate(2, 2)]), speaker });
  practice.start();
  practice.play();
  practice.check(1, 1);
  practice.playbackFailed();
  practice.setRate('slow');
  const before = speaker.calls.length;
  const view = practice.next();
  assert.deepEqual(speaker.calls.slice(before), [{ type: 'stop' }, { type: 'speak', text: 'le deux février', rate: 'slow', delayMs: 0 }]);
  assert.equal(view.playing, true);
  assert.equal(view.playStatus, '播放中…');
  assert.equal(view.playError, null);
});

test('電話號碼題 starts speaking 1 s after ▶; other 題型 start at once', () => {
  const speaker = fakeSpeaker();
  const practice = createPractice({ random: fakeRandom([...pickDate(14, 7), ...pickPhone('0912345678')]), speaker });
  practice.start();
  practice.play();
  assert.equal(speaks(speaker)[0].delayMs, 0);
  practice.setQuestionType('phone');
  practice.play();
  assert.equal(speaks(speaker)[1].delayMs, 1000);
});
