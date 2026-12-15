// SCR-001 thin renderer: turns user input into Practice actions and draws the returned view state.
import { createPractice } from './practice.js';
import { createBrowserSpeaker } from './browser-speaker.js';

const $ = (id) => document.getElementById(id);
const speaker = createBrowserSpeaker({
  onEnd: () => render((current = practice.playbackEnded())),
  onError: () => render((current = practice.playbackFailed())),
});
const practice = createPractice({ random: Math.random, speaker });

function render(view) {
  $('score').textContent = `本次：答對 ${view.score.correct}／${view.score.answered} 題`;
  $('play').disabled = !view.canPlay;
  $('voice-error').textContent = view.voiceError ?? '';
  $('play-error').textContent = view.playError ?? '';
  $('play-status').textContent = view.playStatus ?? '';
  $('rate-notice').textContent = view.rateNotice ?? '';
  document.querySelector(`input[name="rate"][value="${view.rate}"]`).checked = true;
  $('special-only').checked = view.specialOnly;
  $('special-only-notice').textContent = view.specialOnlyNotice ?? '';
  if (view.resetInputs) $('day').value = $('month').value = '';
  $('check').disabled = !view.canCheck;
  $('day').disabled = $('month').disabled = !view.inputsEnabled;
  $('error').textContent = view.error?.message ?? '';
  $('day').classList.toggle('invalid', !!view.error?.fields.includes('day'));
  $('month').classList.toggle('invalid', !!view.error?.fields.includes('month'));
  $('next').disabled = !view.canNext;
  $('next-hint').textContent = view.nextHint;
  const r = view.result;
  $('result').hidden = !r;
  if (r) {
    $('result-message').textContent = r.message;
    $('result-correct').textContent = r.isCorrect ? `${r.correctDate}　${r.textFr}` : `正確答案：${r.correctDate}（${r.textFr}）`;
    $('result-mine').textContent = r.yourAnswer ? `你的答案：${r.yourAnswer}` : '';
    $('result-notes').replaceChildren(...r.patternNotes.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
  }
}

let current = practice.start();
render(current);
speechSynthesis?.addEventListener?.('voiceschanged', () => render(current));
$('play').addEventListener('click', () => render((current = practice.play())));
$('rate').addEventListener('change', (e) => render((current = practice.setRate(e.target.value))));
$('special-only').addEventListener('change', (e) => render((current = practice.setSpecialOnly(e.target.checked))));
$('answer').addEventListener('submit', (e) => {
  e.preventDefault();
  const day = $('day').value === '' ? null : Number($('day').value);
  const month = $('month').value === '' ? null : Number($('month').value);
  render((current = practice.check(day, month)));
});
const goNext = () => {
  render((current = practice.next()));
  $('day').value = '';
  $('month').value = '';
};
$('next').addEventListener('click', goNext);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && current.canNext && e.target.id !== 'next') { e.preventDefault(); goNext(); }
});
