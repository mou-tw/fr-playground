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
  $('price-min').setAttribute('aria-label', view.text.priceMinLabel);
  $('price-max').setAttribute('aria-label', view.text.priceMaxLabel);
  document.querySelectorAll('#language button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.language === view.language));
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
  // One status line beside play: a failure first, then 播放中…, then the rate notice, then the voice warning.
  const status = view.playError ?? view.playStatus ?? view.rateNotice ?? view.voiceError ?? '';
  $('status').textContent = status;
  $('status').classList.toggle('error', status !== '' && (status === view.playError || status === view.voiceError));
  document.querySelector(`input[name="rate"][value="${view.rate}"]`).checked = true;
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
$('price-range-presets').addEventListener('change', (e) => render((current = practice.setPriceRangePreset(e.target.value))));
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
    time: () => practice.checkTime($('hour').value),
    price: () => practice.checkPrice($('price').value),
  }[current.questionType];
  render((current = check()));
});
const goNext = () => render((current = practice.next()));
$('next').addEventListener('click', goNext);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && current.canNext && e.target.id !== 'next' && !e.target.closest('#price-range')) { e.preventDefault(); goNext(); }
});
