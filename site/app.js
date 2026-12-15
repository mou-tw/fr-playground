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
  if (view.questionId !== shownQuestionId) {
    $('day').value = $('month').value = '';
    shownQuestionId = view.questionId;
  }
  $('check').disabled = !view.canCheck;
  $('day').disabled = $('month').disabled = !view.inputsEnabled;
  $('day-error').textContent = view.error?.at === 'day' ? view.error.message : '';
  $('month-error').textContent = view.error?.at === 'month' ? view.error.message : '';
  $('day').classList.toggle('invalid', !!view.error?.fields.includes('day'));
  $('month').classList.toggle('invalid', !!view.error?.fields.includes('month'));
  $('next').disabled = !view.canNext;
  $('check').className = view.primaryAction === 'check' ? 'primary' : 'secondary';
  $('next').className = view.primaryAction === 'next' ? 'primary' : 'secondary';
  $('next-hint').textContent = view.nextHint;
  const r = view.result;
  $('result').hidden = !r;
  if (r) {
    $('result-message').textContent = r.message;
    $('result-date').textContent = r.isCorrect ? r.correctDate : `正確答案：${r.correctDate}`;
    $('result-fr').textContent = r.textFr;
    $('result-mine').textContent = r.yourAnswer ? `你的答案：${r.yourAnswer}` : '';
    $('result-notes').replaceChildren(...r.patternNotes.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
  }
}

let shownQuestionId = null;
let current = practice.start();
render(current);
// Voices load asynchronously: report "no French voice" only after voiceschanged or a short wait.
const voicesLoaded = () => render((current = practice.voicesLoaded()));
globalThis.speechSynthesis?.addEventListener?.('voiceschanged', voicesLoaded);
setTimeout(voicesLoaded, 1500);
$('play').addEventListener('click', () => render((current = practice.play())));
$('rate').addEventListener('change', (e) => render((current = practice.setRate(e.target.value))));
$('special-only').addEventListener('change', (e) => render((current = practice.setSpecialOnly(e.target.checked))));
$('answer').addEventListener('submit', (e) => {
  e.preventDefault();
  render((current = practice.check($('day').value, $('month').value)));
});
const goNext = () => render((current = practice.next()));
$('next').addEventListener('click', goNext);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && current.canNext && e.target.id !== 'next') { e.preventDefault(); goNext(); }
});
