// SCR-001 thin renderer: turns user input into Practice actions and draws the returned view state.
import { createPractice } from './practice.js';
import { createBrowserSpeaker } from './browser-speaker.js';

const $ = (id) => document.getElementById(id);
const speaker = createBrowserSpeaker({
  onEnd: () => render((current = practice.playbackEnded())),
  onError: () => render((current = practice.playbackFailed())),
});
const practice = createPractice({ random: Math.random, speaker });

// 介面語言: every [data-text="a.b"] element shows view.text.a.b; month options show view.text.months.
function renderTexts(view) {
  document.documentElement.lang = view.text.htmlLang;
  document.title = view.text.title;
  $('language').setAttribute('aria-label', view.text.languageSwitch);
  document.querySelectorAll('#language button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.language === view.language));
  document.querySelectorAll('[data-text]').forEach((el) => {
    el.textContent = el.dataset.text.split('.').reduce((t, key) => t[key], view.text);
  });
  document.querySelectorAll('#month option[value]:not([value=""])').forEach((o) => { o.textContent = view.text.months[o.value - 1]; });
}

function render(view) {
  renderTexts(view);
  $('score').textContent = view.scoreText;
  $('play').disabled = !view.canPlay;
  // One status line beside play: a failure first, then 播放中…, then the rate notice, then the voice warning.
  const status = view.playError ?? view.playStatus ?? view.rateNotice ?? view.voiceError ?? '';
  $('status').textContent = status;
  $('status').classList.toggle('error', status !== '' && (status === view.playError || status === view.voiceError));
  document.querySelector(`input[name="rate"][value="${view.rate}"]`).checked = true;
  $('instruction').textContent = view.instruction;
  document.querySelector(`input[name="question-type"][value="${view.questionType}"]`).checked = true;
  $('date-fields').hidden = view.questionType !== 'date';
  $('phone-fields').hidden = view.questionType !== 'phone';
  $('time-fields').hidden = view.questionType !== 'time';
  $('special-only-area').hidden = !view.showSpecialOnly;
  $('special-only').checked = view.specialOnly;
  $('special-only-notice').textContent = view.specialOnlyNotice ?? '';
  if (view.questionId !== shownQuestionId) {
    $('day').value = $('month').value = $('phone').value = $('hour').value = '';
    shownQuestionId = view.questionId;
  }
  $('check').disabled = !view.canCheck;
  $('day').disabled = $('month').disabled = $('phone').disabled = $('hour').disabled = !view.inputsEnabled;
  $('day-error').textContent = view.error?.at === 'day' ? view.error.message : '';
  $('month-error').textContent = view.error?.at === 'month' ? view.error.message : '';
  $('day').classList.toggle('invalid', !!view.error?.fields.includes('day'));
  $('month').classList.toggle('invalid', !!view.error?.fields.includes('month'));
  $('phone-error').textContent = view.error?.at === 'phone' ? view.error.message : '';
  $('phone').classList.toggle('invalid', !!view.error?.fields.includes('phone'));
  $('hour-error').textContent = view.error?.at === 'hour' ? view.error.message : '';
  $('hour').classList.toggle('invalid', !!view.error?.fields.includes('hour'));
  $('next').disabled = !view.canNext;
  $('check').className = view.primaryAction === 'check' ? 'primary' : 'secondary';
  $('next').className = view.primaryAction === 'next' ? 'primary' : 'secondary';
  $('next-hint').textContent = view.nextHint;
  const r = view.result;
  $('result').hidden = !r;
  $('result').className = r ? (r.isCorrect ? 'correct' : 'wrong') : '';
  if (r) {
    $('result-message').textContent = r.message;
    const french = (text) => Object.assign(document.createElement('span'), { lang: 'fr', textContent: text });
    $('result-date').replaceChildren(...view.resultLines.correct.map((part) => (typeof part === 'string' ? part : french(part.fr))));
    $('result-fr').textContent = view.resultLines.fr ?? '';
    $('result-wrong-segments').textContent = r.wrongSegmentsText ?? '';
    $('result-mine').textContent = view.yourAnswerLine ?? '';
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
$('language').addEventListener('click', (e) => {
  const lang = e.target.closest('button')?.dataset.language;
  if (lang) render((current = practice.setLanguage(lang)));
});
$('play').addEventListener('click', () => render((current = practice.play())));
$('rate').addEventListener('change', (e) => render((current = practice.setRate(e.target.value))));
$('special-only').addEventListener('change', (e) => render((current = practice.setSpecialOnly(e.target.checked))));
$('question-type').addEventListener('change', (e) => render((current = practice.setQuestionType(e.target.value))));
$('answer').addEventListener('submit', (e) => {
  e.preventDefault();
  const check = {
    date: () => practice.check($('day').value, $('month').value),
    phone: () => practice.checkPhone($('phone').value),
    time: () => practice.checkTime($('hour').value),
  }[current.questionType];
  render((current = check()));
});
const goNext = () => render((current = practice.next()));
$('next').addEventListener('click', goNext);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && current.canNext && e.target.id !== 'next') { e.preventDefault(); goNext(); }
});
