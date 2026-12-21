// 「練習」(Practice) module: all rules of one practice session.
// Actions in, view state out. No DOM, no direct browser speech.
// createPractice({ random: () => number in [0,1), speaker: { speak(text, rate), stop(), hasFrenchVoice() } })
import { UI_TEXT } from './ui-text.js';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
  'septembre', 'octobre', 'novembre', 'décembre'];
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const UNITS = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];

// BR-007: 10–99 in standard French; a 段 starting with 0 is 'zéro' + its digit.
const TENS = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
function numberWord(n) {
  if (n < 20) return UNITS[n];
  if (n < 70) {
    const unit = n % 10;
    const tens = TENS[Math.floor(n / 10)];
    if (unit === 0) return tens;
    return unit === 1 ? `${tens} et un` : `${tens}-${UNITS[unit]}`;
  }
  if (n < 80) return n === 71 ? 'soixante et onze' : `soixante-${UNITS[n - 60]}`;
  return n === 80 ? 'quatre-vingts' : `quatre-vingt-${UNITS[n - 80]}`;
}
const dayWord = (day) => (day === 1 ? 'premier' : numberWord(day));

const frenchText = ({ day, month }) => `le ${dayWord(day)} ${MONTHS[month - 1]}`;

// Sentence patterns (LST-002, BR-004, A-019): 'liaison' | 'keepLe' | 'normal'.
const LIAISON_DAYS = [2, 3, 6, 10, 20, 21, 22, 23, 26, 31];
const VOWEL_MONTHS = [4, 8, 10]; // avril, août, octobre
export function sentencePattern({ day, month }) {
  if (day === 8 || day === 11) return 'keepLe';
  if (LIAISON_DAYS.includes(day) && VOWEL_MONTHS.includes(month)) return 'liaison';
  return 'normal';
}
const markedText = (q) => (sentencePattern(q) === 'liaison'
  ? `le ${dayWord(q.day)}‿${MONTHS[q.month - 1]}` : frenchText(q));
function patternNotes(q, text) {
  const pattern = sentencePattern(q);
  if (pattern === 'liaison') return text.notes.liaison();
  if (pattern === 'keepLe') return text.notes.keepLe(dayWord(q.day));
  return [];
}

// All valid dates, grouped: special (liaison + keepLe) vs normal.
const ALL_DATES = MONTHS.flatMap((_, m) =>
  Array.from({ length: DAYS_IN_MONTH[m] }, (__, d) => ({ day: d + 1, month: m + 1 })));
export const SPECIAL_DATES = ALL_DATES.filter((q) => sentencePattern(q) !== 'normal');
export const NORMAL_DATES = ALL_DATES.filter((q) => sentencePattern(q) === 'normal');
export const SPECIAL_SHARE = 1 / 3;

// One draw: r1 decides the pool (special if r1 < 1/3, or always when specialOnly), r2 picks in it.
function drawDate(random, specialOnly = false) {
  const special = random() < SPECIAL_SHARE || specialOnly;
  const pool = special ? SPECIAL_DATES : NORMAL_DATES;
  return pool[Math.floor(random() * pool.length)];
}
// 電話號碼題 (BR-006): '09' then 8 random digits.
function drawPhone(random) {
  let number = '09';
  for (let i = 0; i < 8; i++) number += Math.floor(random() * 10);
  return number;
}
const segmentsOf = (number) => number.match(/\d\d/g);
const segmentWord = (seg) => (seg[0] === '0' ? `zéro ${seg[1] === '0' ? 'zéro' : UNITS[Number(seg[1])]}` : numberWord(Number(seg)));
const phoneFrench = (number) => segmentsOf(number).map(segmentWord).join(', ');
const taiwanPhone = (number) => `${number.slice(0, 4)} ${number.slice(4, 7)} ${number.slice(7)}`;

// 時間題 (BR-010, BR-011): one whole hour 0–23, said 'à … heure(s)'; heure is feminine (une, vingt et une).
const drawHour = (random) => Math.floor(random() * 24);
function hourWord(hour) {
  if (hour === 0) return 'zéro';
  if (hour === 1) return 'une';
  if (hour === 21) return 'vingt et une';
  return numberWord(hour);
}
const heures = (hour) => (hour <= 1 ? 'heure' : 'heures');
// Time patterns (BR-011, A-019, A-024): 'liaison' | 'neuv' | 'normal'.
const LIAISON_HOURS = [2, 3, 6, 10, 20, 22, 23];
const timePattern = (hour) => {
  if (LIAISON_HOURS.includes(hour)) return 'liaison';
  if (hour === 9 || hour === 19) return 'neuv';
  return 'normal';
};
// 時間題 範圍 'minute': plain 24-hour time, or (口語說法 on, half of the questions) a colloquial phrase:
// et quart, et demie, moins le quart, moins 25/20/10/5, said on the 12-hour clock (midi, minuit at 12 and 0).
const COLLOQUIAL_MINUTES = [15, 30, 35, 40, 45, 50, 55];
export const COLLOQUIAL_SHARE = 1 / 2;
function drawTime(random, { timeScope, timeColloquial }) {
  const hour = drawHour(random);
  if (timeScope !== 'minute') return { hour, minute: null, style: 'plain' };
  const style = timeColloquial && random() < COLLOQUIAL_SHARE ? 'colloquial' : 'plain';
  const minute = style === 'colloquial'
    ? COLLOQUIAL_MINUTES[Math.floor(random() * COLLOQUIAL_MINUTES.length)]
    : Math.floor(random() * 60);
  return { hour, minute, style };
}
// minute is feminine too: une, vingt et une, …
const minuteWord = (m) => (m === 1 ? 'une' : numberWord(m).replace(/ et un$/, ' et une'));
// 'moins …' counts down to the next hour.
const referenceHour = (q) => (q.minute > 30 ? (q.hour + 1) % 24 : q.hour);
// The hour number said in the sentence (null for midi, minuit).
function spokenHour(q) {
  if (q.style !== 'colloquial') return q.hour;
  const r = referenceHour(q);
  return r % 12 === 0 ? null : r % 12;
}
// 12-hour phrases other than midi/minuit can mean morning or afternoon: both answers count.
const isAmbiguous = (q) => q.style === 'colloquial' && spokenHour(q) !== null;
function colloquialTail(q) {
  if (q.minute === 15) return 'et quart';
  if (q.minute === 30) return spokenHour(q) === null ? 'et demi' : 'et demie'; // midi, minuit are masculine
  if (q.minute === 45) return 'moins le quart';
  return `moins ${numberWord(60 - q.minute)}`;
}
const hoursPhrase = (h, marked) => `${hourWord(h)}${marked && timePattern(h) === 'liaison' ? '‿' : ' '}${heures(h)}`;
// The sentence said for a 時間題; marked puts ‿ on the liaison.
function timePhrase(q, marked = false) {
  if (q.style === 'colloquial') {
    const h = spokenHour(q);
    const head = h === null ? (referenceHour(q) === 12 ? 'midi' : 'minuit') : hoursPhrase(h, marked);
    return `à ${head} ${colloquialTail(q)}`;
  }
  const head = hoursPhrase(q.hour, marked);
  return q.minute ? `à ${head} ${minuteWord(q.minute)}` : `à ${head}`;
}
const timeAnswer = (q, text) => (isAmbiguous(q) ? text.timeEither(q.hour % 12, q.minute) : text.time(q.hour, q.minute));
function colloquialNotes(q, text) {
  if (q.style !== 'colloquial') return [];
  const notes = text.notes.colloquial(colloquialTail(q), q.minute);
  return isAmbiguous(q) ? [...notes, text.notes.twelveHour] : notes;
}
function timeNotes(hour, text) {
  const pattern = timePattern(hour);
  if (pattern === 'liaison') return text.notes.liaison();
  if (pattern === 'neuv') return text.notes.neuv();
  return [];
}

// 價格題 (BR-013, BR-014): one whole price in the 金額區間, said '<number> euros|dollars'.
const drawPrice = (random, { min, max }) => min + Math.floor(random() * (max - min + 1));
// 1–9999 in standard French: cent takes an s only when it ends the number; mille never does.
function belowThousand(n) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return numberWord(rest);
  const cent = hundreds === 1 ? 'cent' : `${UNITS[hundreds]} cent`;
  return rest === 0 ? (hundreds === 1 ? cent : `${cent}s`) : `${cent} ${numberWord(rest)}`;
}
function priceWord(n) {
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  if (thousands === 0) return belowThousand(rest);
  const mille = thousands === 1 ? 'mille' : `${UNITS[thousands]} mille`;
  return rest === 0 ? mille : `${mille} ${belowThousand(rest)}`;
}
const currencyWord = ({ price, currency }) => `${currency}${price === 1 ? '' : 's'}`;
const priceFrench = (q) => `${priceWord(q.price)} ${currencyWord(q)}`;
// Price patterns (BR-014, A-030): 'liaison' only before euro(s), when the number ends in one of these words.
const LIAISON_WORDS = ['un', 'deux', 'trois', 'six', 'dix', 'vingt', 'vingts', 'cent', 'cents'];
const pricePattern = ({ price, currency }) =>
  (currency === 'euro' && LIAISON_WORDS.includes(priceWord(price).split(/[ -]/).at(-1)) ? 'liaison' : 'normal');
const markedPrice = (q) => (pricePattern(q) === 'liaison'
  ? `${priceWord(q.price)}‿${currencyWord(q)}` : priceFrench(q));
// Written the same in both 介面語言: 「97 €」「97 $」.
const SYMBOLS = { euro: '€', dollar: '$' };
// 金額區間 presets; 'custom' shows the min/max fields.
const PRICE_RANGE_PRESETS = [
  { id: '1-99', min: 1, max: 99 },
  { id: '1-999', min: 1, max: 999 },
  { id: '1-9999', min: 1, max: 9999 },
];
const presetFor = ({ min, max }) => PRICE_RANGE_PRESETS.find((p) => p.min === min && p.max === max);
const writtenPrice = (price, currency) => `${price} ${SYMBOLS[currency]}`;
// SCR-001: 答錯 puts the French in brackets after the correct answer on one line (電話號碼題, 價格題).
function bracketedLines(r, correct, text) {
  if (r.isCorrect) return { correct: [correct], fr: r.textFr };
  const [before, after] = text.correctAnswerFr(correct);
  return { correct: [before, { fr: r.textFr }, after], fr: null };
}

// 年齡題: one age 1–99 said '<subject> <number> an(s)', the subject one of eight persons.
// link: how the subject runs into its verb ('elision' j'ai, 'liaison' nous‿avons, 'enchainement' il‿a, null tu as).
const AGE_SUBJECTS = [
  { words: ["J'ai"], link: 'elision' },
  { words: ['Tu', 'as'], link: null },
  { words: ['Il', 'a'], link: 'enchainement' },
  { words: ['Elle', 'a'], link: 'enchainement' },
  { words: ['Nous', 'avons'], link: 'liaison' },
  { words: ['Vous', 'avez'], link: 'liaison' },
  { words: ['Ils', 'ont'], link: 'liaison' },
  { words: ['Elles', 'ont'], link: 'liaison' },
];
const drawAge = (random) => ({ age: 1 + Math.floor(random() * 99), subject: Math.floor(random() * AGE_SUBJECTS.length) });
// How the number runs into an(s): every age links. 'liaison' after a silent final consonant (deux‿ans),
// 'neuv' for neuf (said neuv, a note without ‿ as A-024), else 'enchainement' (cinq‿ans, onze‿ans).
const AGE_LIAISON_WORDS = ['un', 'deux', 'trois', 'six', 'dix', 'vingt', 'vingts'];
function ageLink(age) {
  const last = numberWord(age).split(/[ -]/).at(-1);
  if (last === 'neuf') return 'neuv';
  return AGE_LIAISON_WORDS.includes(last) ? 'liaison' : 'enchainement';
}
// marked puts ‿ on each liaison and enchaînement.
function ageSentence({ age, subject }, marked = false) {
  const { words, link } = AGE_SUBJECTS[subject];
  const head = words.join(marked && link && link !== 'elision' ? '‿' : ' ');
  const tail = ageLink(age) !== 'neuv' && marked ? '‿' : ' ';
  return `${head} ${numberWord(age)}${tail}${age === 1 ? 'an' : 'ans'}`;
}
// One note per kind of link, the subject's first.
function ageNotes(q, text) {
  const kinds = [...new Set([AGE_SUBJECTS[q.subject].link, ageLink(q.age)].filter(Boolean))];
  return kinds.flatMap((kind) => (kind === 'neuv' ? text.notes.neuv('ans') : text.notes[kind]()));
}

// Everything that differs per 題型 (LST-004). A new 題型 is added here.
const QUESTION_TYPES = {
  date: {
    answerFields: ['day', 'month'], // DOM ids of the answer fields; each has a '<id>-error' message beside it
    showSpecialOnly: true,
    showPriceSettings: false,
    draw: (random, { specialOnly }) => ({ type: 'date', ...drawDate(random, specialOnly) }),
    same: (a, b) => a.day === b.day && a.month === b.month,
    spokenText: frenchText,
    // SCR-001: the French stays on its own line.
    resultLines: (r, text) => ({ correct: [r.isCorrect ? r.correctDate : text.correctAnswer(r.correctDate)], fr: r.textFr }),
    // The judged answer in the 介面語言; a stored judgement is re-described when the language changes.
    describe: (j, text) => ({
      isCorrect: j.isCorrect,
      message: j.isCorrect ? text.correct : text.wrong,
      correctDate: text.date(j.question.day, j.question.month),
      textFr: markedText(j.question),
      pattern: sentencePattern(j.question),
      patternNotes: patternNotes(j.question, text),
      yourAnswer: j.isCorrect ? null : text.date(j.day, j.month),
    }),
  },
  phone: {
    answerFields: ['phone'],
    showSpecialOnly: false,
    showPriceSettings: false,
    draw: (random) => ({ type: 'phone', number: drawPhone(random) }),
    same: (a, b) => a.number === b.number,
    spokenText: (q) => phoneFrench(q.number),
    leadInMs: 1000, // 電話號碼題: a 1 s pause after ▶ before the number starts
    resultLines: (r, text) => bracketedLines(r, r.correctPhone, text),
    describe: (j, text) => ({
      isCorrect: j.isCorrect,
      message: j.isCorrect ? text.correct : text.wrong,
      correctPhone: taiwanPhone(j.question.number),
      textFr: phoneFrench(j.question.number),
      pattern: null,
      patternNotes: [],
      yourAnswer: j.isCorrect ? null : taiwanPhone(j.digits),
      wrongSegments: j.wrongSegments,
      wrongSegmentsText: j.wrongSegments.length ? text.wrongSegments(j.wrongSegments) : null,
    }),
  },
  time: {
    answerFields: ['hour'],
    fieldsFor: (q) => (q.minute === null ? ['hour'] : ['hour', 'minute']),
    showSpecialOnly: false, // A-026
    showPriceSettings: false,
    showTimeSettings: true,
    draw: (random, settings) => ({ type: 'time', ...drawTime(random, settings) }),
    same: (a, b) => a.hour === b.hour && a.minute === b.minute && a.style === b.style,
    spokenText: (q) => timePhrase(q),
    // SCR-001: same layout as 日期題, the French on its own line.
    resultLines: (r, text) => ({ correct: [r.isCorrect ? r.correctTime : text.correctAnswer(r.correctTime)], fr: r.textFr }),
    describe: (j, text) => {
      const q = j.question;
      return {
        isCorrect: j.isCorrect,
        message: j.isCorrect ? text.correct : text.wrong,
        correctTime: timeAnswer(q, text),
        textFr: timePhrase(q, true),
        pattern: timePattern(spokenHour(q)),
        patternNotes: [...timeNotes(spokenHour(q), text), ...colloquialNotes(q, text)],
        yourAnswer: j.isCorrect ? null : text.time(j.hour, j.minute),
      };
    },
  },
  price: {
    answerFields: ['price'],
    showSpecialOnly: false, // A-026
    showPriceSettings: true, // A-031
    draw: (random, { priceRange, currency }) => ({ type: 'price', price: drawPrice(random, priceRange), currency }),
    same: (a, b) => a.price === b.price,
    allowsRepeat: ({ priceRange }) => priceRange.min === priceRange.max, // BR-013: one price only, repeats allowed
    spokenText: priceFrench,
    resultLines: (r, text) => bracketedLines(r, r.correctPrice, text),
    describe: (j, text) => {
      const pattern = pricePattern(j.question);
      return {
        isCorrect: j.isCorrect,
        message: j.isCorrect ? text.correct : text.wrong,
        correctPrice: writtenPrice(j.question.price, j.question.currency),
        textFr: markedPrice(j.question),
        pattern,
        patternNotes: pattern === 'liaison' ? text.notes.liaison() : [],
        yourAnswer: j.isCorrect ? null : writtenPrice(j.price, j.question.currency),
      };
    },
  },
  age: {
    answerFields: ['age'],
    showSpecialOnly: false,
    showPriceSettings: false,
    draw: (random) => ({ type: 'age', ...drawAge(random) }),
    same: (a, b) => a.age === b.age && a.subject === b.subject,
    spokenText: (q) => ageSentence(q),
    // Same layout as 日期題, the French on its own line.
    resultLines: (r, text) => ({ correct: [r.isCorrect ? r.correctAge : text.correctAnswer(r.correctAge)], fr: r.textFr }),
    describe: (j, text) => ({
      isCorrect: j.isCorrect,
      message: j.isCorrect ? text.correct : text.wrong,
      correctAge: text.age(j.question.age),
      textFr: ageSentence(j.question, true),
      pattern: ageLink(j.question.age),
      patternNotes: ageNotes(j.question, text),
      yourAnswer: j.isCorrect ? null : text.age(j.age),
    }),
  },
};
const isBlank = (v) => v === null || v === undefined || v === '' || Number.isNaN(v);

// Timer port (BR-017): start() ticks once a second until stop(); each tick calls Practice's tick().
const NO_TIMER = { start() {}, stop() {} };
const TIME_LIMIT_SECONDS = { min: 3, max: 60 }; // A-032

export function createPractice({ random, speaker, timer = NO_TIMER }) {
  let question = null;
  let judgement = null; // the checked answer, kept language-free; null while answering
  let error = null; // { fields, at, key }: key into the 介面語言's errors
  const score = { correct: 0, answered: 0 };
  let rate = 'normal';
  let playing = false;
  let playError = false;
  let specialOnly = false;
  let specialOnlyNotice = false;
  let questionId = 0; // bumps on every new question; the UI clears inputs when it changes
  let voicesLoaded = false;
  let questionType = 'date'; // LST-004: 'date' | 'phone' | 'time' | 'price' | 'age'
  let language = 'zh'; // 介面語言: 'zh' | 'fr'
  let currency = 'euro'; // 幣別 (LST-005): 'euro' | 'dollar'
  let priceRange = { min: 1, max: 999 }; // 金額區間, shared by both 幣別
  let priceSettingsNotice = false;
  let customPriceRange = false; // 自訂 picked: the min/max fields stay shown until a preset is picked
  let priceRangeError = null; // ids of the wrong 金額區間 fields: ['price-min' | 'price-max']
  let timeScope = 'hour'; // 時間題 範圍: 'hour' (只有時) | 'minute' (時和分)
  let timeColloquial = false; // 時和分 only: half the questions use 口語說法 (moins, et quart, et demie)
  let timeSettingsNotice = false;
  let timeLimitOn = false; // 限時作答 (FLD-028), all 題型
  let timeLimitSeconds = 10; // 秒數 (FLD-029)
  let timeLimitError = false;
  let timeLimitNotice = false;
  let questionLimit = null; // this question's 秒數, fixed when it is first played; null: untimed
  let played = false; // this question has been played (a new 限時作答 setting then waits for the next one)
  let timeLeft = null; // 剩餘秒數 (FLD-030); null until the question is first read to the end

  function stopCountdown() {
    if (timeLeft !== null) timer.stop();
    timeLeft = null;
  }

  function drawQuestionUnlikePrevious() {
    const kind = QUESTION_TYPES[questionType];
    let drawn;
    const settings = { specialOnly, priceRange, currency, timeScope, timeColloquial };
    do drawn = kind.draw(random, settings);
    while (question?.type === questionType && !kind.allowsRepeat?.(settings) && kind.same(question, drawn));
    question = drawn;
    questionId += 1;
    stopCountdown();
    played = false;
    questionLimit = timeLimitOn ? timeLimitSeconds : null;
    timeLimitNotice = false;
    priceRangeError = null; // a rejected 金額區間 is dropped; the fields show the range in use again
  }

  // Always try: Chrome can speak French by lang even when getVoices() lists no French voice.
  function speakQuestion() {
    speaker.stop();
    const kind = QUESTION_TYPES[questionType];
    speaker.speak(kind.spokenText(question), rate, { delayMs: kind.leadInMs ?? 0 });
    played = true;
    playing = true;
    playError = false;
  }

  // An unchecked question replaced at once: speech stops, the answer error goes.
  function replaceUncheckedQuestion() {
    speaker.stop();
    playing = false;
    error = null;
    drawQuestionUnlikePrevious();
  }

  // BR-016: a new 幣別 or 金額區間 replaces an unchecked 價格題 at once.
  function priceSettingsChanged() {
    if (questionType !== 'price') return view(); // only remembered until 價格題
    if (judgement) priceSettingsNotice = true;
    else replaceUncheckedQuestion();
    return view();
  }

  // A new 時間題 setting replaces an unchecked 時間題 at once, else applies from the next question.
  function timeSettingsChanged() {
    if (questionType !== 'time') return view();
    if (judgement) timeSettingsNotice = true;
    else replaceUncheckedQuestion();
    return view();
  }

  function applyPriceRange({ min, max }) {
    priceRangeError = null;
    if (min === priceRange.min && max === priceRange.max) return view();
    priceRange = { min, max };
    return priceSettingsChanged();
  }

  // The answer passed the checks: score it and keep the judgement (details per 題型).
  function judge(isCorrect, details) {
    stopCountdown();
    error = null;
    score.answered += 1;
    if (isCorrect) score.correct += 1;
    judgement = { isCorrect, question, ...details };
    return view();
  }

  // A-035: before the question is played a new 限時作答 setting applies to it at once, else from the next one.
  function timeLimitChanged() {
    if (judgement) return view();
    if (!played) questionLimit = timeLimitOn ? timeLimitSeconds : null;
    else if (timeLimitOn) timeLimitNotice = true;
    return view();
  }

  // A time-up question is described as answered right, then marked wrong: no 「你的答案」 or 聽錯 lines.
  function describe(kind, j, text) {
    if (!j.timedOut) return kind.describe(j, text);
    return {
      ...kind.describe({ ...j, isCorrect: true }, text),
      isCorrect: false,
      timedOut: true,
      message: text.timeUp,
      yourAnswer: null,
      wrongSegments: [],
      wrongSegmentsText: null,
    };
  }

  function phoneError(key) {
    error = { fields: ['phone'], at: 'phone', key };
    return view();
  }

  // BR-008: spaces are ignored; blank, non-digits and not-10-digits are not judged.
  function judgePhone(answer) {
    const digits = String(answer ?? '').replace(/\s/g, '');
    if (digits === '') return phoneError('phoneBlank');
    if (!/^\d+$/.test(digits)) return phoneError('phoneNotDigits');
    if (digits.length !== 10) return phoneError('phoneLength');
    const yourSegments = segmentsOf(digits);
    const wrongSegments = segmentsOf(question.number)
      .map((correct, i) => ({ segment: i + 1, correct, yours: yourSegments[i] }))
      .filter((s) => s.correct !== s.yours);
    return judge(digits === question.number, { digits, wrongSegments });
  }

  function view() {
    const checked = judgement !== null;
    const hasVoice = speaker.hasFrenchVoice();
    const text = UI_TEXT[language];
    const kind = QUESTION_TYPES[questionType];
    const result = checked ? describe(kind, judgement, text) : null;
    const selectedPreset = (!customPriceRange && presetFor(priceRange)?.id) || 'custom';
    return {
      language,
      text, // the 介面語言's labels for the page's fixed texts
      currency,
      // Behind the 金額 field: this question's 幣別 (a new 幣別 may wait for the next question).
      currencySymbol: SYMBOLS[question?.type === 'price' ? question.currency : currency],
      priceRange: { ...priceRange },
      showPriceSettings: kind.showPriceSettings,
      priceRangePresets: [
        ...PRICE_RANGE_PRESETS.map(({ id, min, max }) => ({ id, label: `${min}～${max}` })),
        { id: 'custom', label: text.priceRangeCustom },
      ],
      priceRangePreset: selectedPreset,
      showCustomPriceRange: selectedPreset === 'custom',
      priceRangeError: priceRangeError && { fields: priceRangeError, message: text.errors.priceRange },
      priceSettingsNotice: priceSettingsNotice ? text.nextQuestionNotice : null,
      questionType,
      showSpecialOnly: kind.showSpecialOnly,
      answerFields: [...(kind.fieldsFor?.(question) ?? kind.answerFields)],
      showTimeSettings: Boolean(kind.showTimeSettings),
      timeScope,
      timeColloquial,
      showTimeColloquial: timeScope === 'minute',
      timeSettingsNotice: timeSettingsNotice ? text.nextQuestionNotice : null,
      timeLimitOn,
      timeLimitSeconds,
      timeLeft,
      // 播放列 (A-033): waiting for the first read-through, then the seconds left.
      timerStatus: questionLimit === null || checked ? null : (timeLeft === null ? text.timerWaiting : text.timeLeft(timeLeft)),
      timerUrgent: timeLeft !== null && timeLeft <= 3,
      timeLimitError: timeLimitError ? { fields: ['time-limit-seconds'], message: text.errors.timeLimitSeconds } : null,
      timeLimitNotice: timeLimitNotice ? text.nextQuestionNotice : null,
      specialOnly,
      specialOnlyNotice: specialOnlyNotice ? text.nextQuestionNotice : null,
      questionId,
      primaryAction: checked ? 'next' : 'check',
      phase: checked ? 'checked' : 'answering',
      score: { ...score },
      scoreText: text.score(score.correct, score.answered),
      error: error && { fields: error.fields, at: error.at, message: text.errors[error.key] },
      result,
      // Result text to place as is; { fr } parts and fr are French (lang="fr").
      resultLines: result && kind.resultLines(result, text),
      yourAnswerLine: result?.yourAnswer ? text.yourAnswer(result.yourAnswer) : null,
      canPlay: true,
      voiceError: hasVoice || !voicesLoaded ? null : text.voiceError,
      rate,
      playing,
      playStatus: playing ? text.playing : null,
      playError: playError ? text.playFailed : null,
      canCheck: !checked,
      inputsEnabled: !checked,
      canNext: checked,
      nextHint: checked ? text.nextHint.checked : text.nextHint.answering,
    };
  }

  return {
    start() {
      drawQuestionUnlikePrevious();
      return view();
    },
    play() {
      speakQuestion();
      return view();
    },
    setRate(newRate) {
      rate = newRate;
      return view();
    },
    setSpecialOnly(on) {
      on = Boolean(on);
      if (on === specialOnly) return view();
      specialOnly = on;
      if (questionType !== 'date') return view(); // A-022: only remembered until back to 日期題
      if (judgement) {
        specialOnlyNotice = true;
      } else if (on) {
        replaceUncheckedQuestion();
      }
      return view();
    },
    // BR-009: switching to the other 題型 replaces the question at once, even after checking.
    setQuestionType(type) {
      if (type === questionType) return view();
      questionType = type;
      speaker.stop();
      playing = false;
      judgement = null;
      error = null;
      playError = false;
      specialOnlyNotice = false;
      priceSettingsNotice = false;
      timeSettingsNotice = false;
      customPriceRange = false; // back in 價格題 the matching preset shows, else 自訂
      drawQuestionUnlikePrevious();
      return view();
    },
    setTimeScope(scope) {
      if (!['hour', 'minute'].includes(scope) || scope === timeScope) return view();
      timeScope = scope;
      return timeSettingsChanged();
    },
    setTimeColloquial(on) {
      on = Boolean(on);
      if (on === timeColloquial) return view();
      timeColloquial = on;
      if (timeScope !== 'minute') return view(); // only used with 時和分
      return timeSettingsChanged();
    },
    setCurrency(newCurrency) {
      if (!SYMBOLS[newCurrency] || newCurrency === currency) return view();
      currency = newCurrency;
      return priceSettingsChanged();
    },
    // A-031: each bound a whole 1–9999 and min <= max, else the old 金額區間 stays.
    setPriceRange(min, max) {
      const wholeNumber = (v) => (/^\d+$/.test(String(v ?? '').trim()) ? Number(v) : NaN);
      const inBounds = (n) => n >= 1 && n <= 9999;
      const wanted = { min: wholeNumber(min), max: wholeNumber(max) };
      const fieldIds = { min: 'price-min', max: 'price-max' }; // the DOM ids of the 金額區間 fields
      let wrongFields = ['min', 'max'].filter((k) => !inBounds(wanted[k]));
      if (!wrongFields.length && wanted.min > wanted.max) wrongFields = ['min', 'max'];
      if (wrongFields.length) {
        priceRangeError = wrongFields.map((k) => fieldIds[k]);
        return view();
      }
      return applyPriceRange(wanted);
    },
    // A preset applies at once (BR-016); 'custom' only shows the min/max fields with the range in use.
    setPriceRangePreset(id) {
      if (id === 'custom') {
        customPriceRange = true;
        return view();
      }
      const preset = PRICE_RANGE_PRESETS.find((p) => p.id === id);
      if (!preset) return view();
      customPriceRange = false;
      return applyPriceRange(preset);
    },
    // 介面語言: only the texts change; question, answer state, score and settings stay.
    setLanguage(lang) {
      if (UI_TEXT[lang]) language = lang;
      return view();
    },
    // Voices load asynchronously; only judge "no French voice" once loading finished (BR-005).
    voicesLoaded() {
      voicesLoaded = true;
      return view();
    },
    // BR-017: the countdown starts when the question is first read to the end; a replay does not restart it.
    playbackEnded() {
      playing = false;
      if (questionLimit !== null && timeLeft === null && !judgement) {
        timeLeft = questionLimit;
        timer.start();
      }
      return view();
    },
    // One second of the 限時作答 countdown; at 0 an unchecked question is wrong (A-034).
    tick() {
      if (timeLeft === null || judgement) return view();
      timeLeft -= 1;
      if (timeLeft > 0) return view();
      return judge(false, { timedOut: true, wrongSegments: [] });
    },
    // A-035: switching off stops the countdown at once.
    setTimeLimit(on) {
      on = Boolean(on);
      if (on === timeLimitOn) return view();
      timeLimitOn = on;
      timeLimitError = false;
      if (!on) {
        stopCountdown();
        if (!judgement) questionLimit = null;
        timeLimitNotice = false;
        return view();
      }
      return timeLimitChanged();
    },
    // A-032: a whole 3–60, else the old 秒數 stays.
    setTimeLimitSeconds(value) {
      const raw = String(value ?? '').trim();
      const seconds = /^\d+$/.test(raw) ? Number(raw) : NaN;
      if (!(seconds >= TIME_LIMIT_SECONDS.min && seconds <= TIME_LIMIT_SECONDS.max)) {
        timeLimitError = true;
        return view();
      }
      timeLimitError = false;
      if (seconds === timeLimitSeconds) return view();
      timeLimitSeconds = seconds;
      return timeLimitOn ? timeLimitChanged() : view();
    },
    playbackFailed() {
      playing = false;
      playError = true;
      return view();
    },
    next() {
      if (!judgement) return view();
      judgement = null;
      error = null;
      specialOnlyNotice = false;
      priceSettingsNotice = false;
      timeSettingsNotice = false;
      drawQuestionUnlikePrevious();
      speakQuestion(); // the new question plays at once, at the current 語速
      return view();
    },
    // 電話號碼題 only; ignored in another 題型.
    checkPhone(text) {
      if (judgement || questionType !== 'phone') return view();
      return judgePhone(text);
    },
    // 時間題 only; ignored in another 題型. BR-012, A-025: blank or not a whole 0–23 is not judged.
    // With minutes: the minute must be a whole 0–59; a 12-hour 口語說法 accepts morning or afternoon.
    checkTime(answer, minuteAnswer) {
      if (judgement || questionType !== 'time') return view();
      if (isBlank(answer) || String(answer).trim() === '') {
        error = { fields: ['hour'], at: 'hour', key: 'hourBlank' };
        return view();
      }
      const hour = Number(answer);
      if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
        error = { fields: ['hour'], at: 'hour', key: 'hourRange' };
        return view();
      }
      let minute = null;
      if (question.minute !== null) {
        if (isBlank(minuteAnswer) || String(minuteAnswer).trim() === '') {
          error = { fields: ['minute'], at: 'minute', key: 'minuteBlank' };
          return view();
        }
        minute = Number(minuteAnswer);
        if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
          error = { fields: ['minute'], at: 'minute', key: 'minuteRange' };
          return view();
        }
      }
      const hourRight = hour === question.hour || (isAmbiguous(question) && hour % 12 === question.hour % 12);
      return judge(hourRight && minute === question.minute, { hour, minute });
    },
    // 價格題 only; ignored in another 題型. BR-015, A-028: spaces and €, $ around it are ignored;
    // blank or not a whole number is not judged.
    checkPrice(answer) {
      if (judgement || questionType !== 'price') return view();
      const raw = String(answer ?? '').trim();
      const amount = raw.replace(/^[\s€$]+|[\s€$]+$/g, '');
      // Digits, or groups of three split by a space (French thousands separator, \s covers U+00A0, U+202F).
      if (raw === '' || !/^(\d+|\d{1,3}(\s\d{3})+)$/.test(amount)) {
        error = { fields: ['price'], at: 'price', key: raw === '' ? 'priceBlank' : 'priceNotInteger' };
        return view();
      }
      const price = Number(amount.replace(/\s/g, ''));
      return judge(price === question.price, { price });
    },
    // 年齡題 only; ignored in another 題型. Blank or not a whole 1–99 is not judged.
    checkAge(answer) {
      if (judgement || questionType !== 'age') return view();
      const raw = String(answer ?? '').trim();
      if (raw === '' || !/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 99) {
        error = { fields: ['age'], at: 'age', key: raw === '' ? 'ageBlank' : 'ageRange' };
        return view();
      }
      const age = Number(raw);
      return judge(age === question.age, { age });
    },
    // 日期題 only; ignored in another 題型.
    check(day, month) {
      if (judgement || questionType !== 'date') return view();
      const missing = [];
      if (isBlank(day)) missing.push('day');
      if (isBlank(month)) missing.push('month');
      if (missing.length) {
        error = { fields: missing, at: missing.includes('month') ? 'month' : 'day', key: 'dateMissing' };
        return view();
      }
      day = Number(day);
      month = Number(month);
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        error = { fields: ['day'], at: 'day', key: 'dayRange' };
        return view();
      }
      return judge(day === question.day && month === question.month, { day, month });
    },
  };
}
