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
