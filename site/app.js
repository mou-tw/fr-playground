// SCR-001 thin renderer: turns user input into Practice actions and draws the returned view state.
import { createPractice } from './practice.js';
import { createBrowserSpeaker } from './browser-speaker.js';
import { createBrowserTimer } from './browser-timer.js';
import { UI_TEXT } from './ui-text.js';

const $ = (id) => document.getElementById(id);
const speaker = createBrowserSpeaker({
  onEnd: () => render((current = practice.playbackEnded())),
  onError: () => render((current = practice.playbackFailed())),
});
// 限時作答: each second advances the countdown; at time up the cursor goes to 下一題 like after checking.
const timer = createBrowserTimer({
  onTick: () => {
    render((current = practice.tick()));
    if (current.result?.timedOut && document.activeElement?.closest('#answer')) $('next').focus();
  },
});
const practice = createPractice({ random: Math.random, speaker, timer });

// 介面語言: every [data-text="a.b"] element shows view.text.a.b; month options show view.text.months.
function renderTexts(view) {
  document.documentElement.lang = view.text.htmlLang;
  document.title = view.text.title;
  // 介面語言: one button that names the other language and switches to it.
  const other = view.text.switchLanguage;
  Object.assign($('language'), { textContent: other.label, lang: UI_TEXT[other.to].htmlLang, title: view.text.languageSwitch });
  $('language').dataset.language = other.to;
  $('price-min').setAttribute('aria-label', view.text.priceMinLabel);
  $('price-max').setAttribute('aria-label', view.text.priceMaxLabel);
  document.querySelectorAll('[data-text]').forEach((el) => {
    el.textContent = el.dataset.text.split('.').reduce((t, key) => t[key], view.text);
  });
  document.querySelectorAll('#month option[value]:not([value=""])').forEach((o) => { o.textContent = view.text.months[o.value - 1]; });
}

// 金額區間 preset pills, built once from the view's list; labels follow the 介面語言.
function renderPriceRangePresets(view) {
  const group = $('price-range-presets');
  if (!group.querySelector('input')) {
    group.append(...view.priceRangePresets.map(({ id }) => {
      const label = document.createElement('label');
      label.innerHTML = `<input type="radio" name="price-range-preset" value="${id}"><span></span>`;
      return label;
    }));
  }
  for (const { id, label } of view.priceRangePresets) {
    const input = group.querySelector(`input[value="${id}"]`);
    input.nextElementSibling.textContent = label;
    input.checked = id === view.priceRangePreset;
  }
}

function render(view) {
  renderTexts(view);
  $('score').textContent = view.scoreText;
  $('play').disabled = !view.canPlay;
  $('score-bar').firstElementChild.style.width = `${view.score.answered ? (view.score.correct / view.score.answered) * 100 : 0}%`;
  // Player bar: 播放中…; a failure or the voice warning goes in the strip below it.
  $('status').textContent = view.playStatus ?? '';
  $('voice-banner').textContent = view.playError ?? view.voiceError ?? '';
  // 出題設定: the button shows only for a 題型 with settings; the settings open and close with it.
  const hasSettings = view.showPriceSettings || view.showSpecialOnly || view.showTimeSettings;
  $('settings-toggle').hidden = !hasSettings;
  $('settings-toggle').setAttribute('aria-expanded', settingsOpen);
  $('settings').hidden = !(hasSettings && settingsOpen);
  document.querySelector(`input[name="rate"][value="${view.rate}"]`).checked = true;
  // The player bar's look follows the 語速: soft and light for 慢, dark for 正常.
  $('card').dataset.rate = view.rate;
  document.querySelector(`input[name="question-type"][value="${view.questionType}"]`).checked = true;
  // Each 題型 radio has its answer fields in '<題型>-fields'.
  document.querySelectorAll('input[name="question-type"]').forEach((r) => { $(`${r.value}-fields`).hidden = r.value !== view.questionType; });
  $('price-symbol').textContent = view.currencySymbol;
  $('price-settings').hidden = !view.showPriceSettings;
  document.querySelector(`input[name="currency"][value="${view.currency}"]`).checked = true;
  renderPriceRangePresets(view);
  $('price-range').hidden = !view.showCustomPriceRange;
  // A wrong 金額區間 stays in the fields, marked, while the old one is still used.
  const rangeError = view.priceRangeError;
  if (!rangeError) {
    $('price-min').value = view.priceRange.min;
    $('price-max').value = view.priceRange.max;
  }
  for (const id of ['price-min', 'price-max']) $(id).classList.toggle('invalid', !!rangeError?.fields.includes(id));
  $('price-range-error').textContent = rangeError?.message ?? '';
  $('price-settings-notice').textContent = view.priceSettingsNotice ?? '';
  $('time-settings').hidden = !view.showTimeSettings;
  document.querySelector(`input[name="time-scope"][value="${view.timeScope}"]`).checked = true;
  $('time-colloquial-area').hidden = !view.showTimeColloquial;
  $('time-colloquial').checked = view.timeColloquial;
  $('time-settings-notice').textContent = view.timeSettingsNotice ?? '';
  $('minute-area').hidden = !view.answerFields.includes('minute');
  // 限時作答 (A-032, A-033): the 秒數 field shows while it is on; the countdown sits in the player bar.
  $('time-limit-on').checked = view.timeLimitOn;
  $('time-limit-seconds-area').hidden = !view.timeLimitOn;
  if (!view.timeLimitError) $('time-limit-seconds').value = view.timeLimitSeconds;
  $('time-limit-seconds').classList.toggle('invalid', !!view.timeLimitError);
  $('time-limit-error').textContent = view.timeLimitError?.message ?? '';
  $('time-limit-notice').textContent = view.timeLimitNotice ?? '';
  $('timer').textContent = view.timerStatus ?? '';
  $('timer').classList.toggle('urgent', view.timerUrgent);
  $('special-only-area').hidden = !view.showSpecialOnly;
  $('special-only').checked = view.specialOnly;
  $('special-only-notice').textContent = view.specialOnlyNotice ?? '';
  // Only this 題型's answer fields are shown; a new question (or 題型) starts them blank.
  const newQuestion = view.questionId !== shownQuestionId;
  shownQuestionId = view.questionId;
  for (const id of view.answerFields) {
    if (newQuestion) $(id).value = '';
    $(id).disabled = !view.inputsEnabled;
    $(id).classList.toggle('invalid', !!view.error?.fields.includes(id));
    $(`${id}-error`).textContent = view.error?.at === id ? view.error.message : '';
  }
  $('check').disabled = !view.canCheck;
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
let settingsOpen = false;
let current = practice.start();
render(current);
// Keyboard only: the cursor waits in the first answer field of a new question.
const focusFirstAnswerField = () => $(current.answerFields[0]).focus();
focusFirstAnswerField();
// Voices load asynchronously: report "no French voice" only after voiceschanged or a short wait.
const voicesLoaded = () => render((current = practice.voicesLoaded()));
globalThis.speechSynthesis?.addEventListener?.('voiceschanged', voicesLoaded);
setTimeout(voicesLoaded, 1500);
$('language').addEventListener('click', (e) => render((current = practice.setLanguage(e.currentTarget.dataset.language))));
$('settings-toggle').addEventListener('click', () => { settingsOpen = !settingsOpen; render(current); });
$('play').addEventListener('click', () => render((current = practice.play())));
$('rate').addEventListener('change', (e) => render((current = practice.setRate(e.target.value))));
$('time-limit-on').addEventListener('change', (e) => render((current = practice.setTimeLimit(e.target.checked))));
// 秒數 applies when the field is left or Enter is pressed in it.
$('time-limit-seconds').addEventListener('change', (e) => render((current = practice.setTimeLimitSeconds(e.target.value))));
$('special-only').addEventListener('change', (e) => render((current = practice.setSpecialOnly(e.target.checked))));
$('price-range-presets').addEventListener('change', (e) => render((current = practice.setPriceRangePreset(e.target.value))));
$('time-scope').addEventListener('change', (e) => render((current = practice.setTimeScope(e.target.value))));
$('time-colloquial').addEventListener('change', (e) => render((current = practice.setTimeColloquial(e.target.checked))));
$('currency').addEventListener('change', (e) => render((current = practice.setCurrency(e.target.value))));
// 金額區間 applies when a field is left or Enter is pressed in it (change fires for both).
const setPriceRange = () => render((current = practice.setPriceRange($('price-min').value, $('price-max').value)));
$('price-min').addEventListener('change', setPriceRange);
$('price-max').addEventListener('change', setPriceRange);
$('question-type').addEventListener('change', (e) => render((current = practice.setQuestionType(e.target.value))));
$('answer').addEventListener('submit', (e) => {
  e.preventDefault();
  const check = {
    date: () => practice.check($('day').value, $('month').value),
    phone: () => practice.checkPhone($('phone').value),
    time: () => practice.checkTime($('hour').value, $('minute').value),
    price: () => practice.checkPrice($('price').value),
    age: () => practice.checkAge($('age').value),
  }[current.questionType];
  render((current = check()));
  // A wrong answer puts the cursor in the first field to fix; a checked one on 下一題 (Enter goes on).
  if (current.error) $(current.answerFields.find((id) => current.error.fields.includes(id))).focus();
  else if (current.canNext) $('next').focus();
});
const goNext = () => {
  render((current = practice.next()));
  focusFirstAnswerField();
};
$('next').addEventListener('click', goNext);
document.addEventListener('keydown', (e) => {
  // A <select> never submits on Enter by itself: the 月 field checks the answer like the others.
  if (e.key === 'Enter' && e.target.matches('#answer select') && current.canCheck) { e.preventDefault(); $('answer').requestSubmit(); return; }
  if (e.key === 'Enter' && current.canNext && e.target.id !== 'next' && !e.target.closest('#price-range, #time-limit')) { e.preventDefault(); goNext(); }
});
