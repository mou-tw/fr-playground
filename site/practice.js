// 「練習」(Practice) module: all rules of one practice session.
// Actions in, view state out. No DOM, no direct browser speech.
// createPractice({ random: () => number in [0,1), speaker: { speak(text, rate), stop(), hasFrenchVoice() } })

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
function patternNotes(q) {
  const pattern = sentencePattern(q);
  if (pattern === 'liaison') return ['這題有連音', '‿ 表示連音'];
  if (pattern === 'keepLe') return ['這題有不省略的念法', `${dayWord(q.day)} 前面的 le 不省略`];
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

const chineseDate = (day, month) => `${month} 月 ${day} 日`;

// Everything that differs per 題型 (LST-004). A new 題型 is added here.
const QUESTION_TYPES = {
  date: {
    instruction: '按 ▶ 播放 聽題目，再填寫你聽到的日期',
    showSpecialOnly: true,
    draw: (random, { specialOnly }) => ({ type: 'date', ...drawDate(random, specialOnly) }),
    same: (a, b) => a.day === b.day && a.month === b.month,
    spokenText: frenchText,
    // SCR-001: the French stays on its own line.
    resultLines: (r) => ({ correct: [r.isCorrect ? r.correctDate : `正確答案：${r.correctDate}`], fr: r.textFr }),
  },
  phone: {
    instruction: '按 ▶ 播放 聽題目，再填寫你聽到的電話號碼',
    showSpecialOnly: false,
    draw: (random) => ({ type: 'phone', number: drawPhone(random) }),
    same: (a, b) => a.number === b.number,
    spokenText: (q) => phoneFrench(q.number),
    // SCR-001: 答錯 puts the French in brackets after 「正確答案：0912 345 678」 on one line.
    resultLines: (r) => (r.isCorrect
      ? { correct: [r.correctPhone], fr: r.textFr }
      : { correct: [`正確答案：${r.correctPhone}（`, { fr: r.textFr }, '）'], fr: null }),
  },
};
const isBlank = (v) => v === null || v === undefined || v === '' || Number.isNaN(v);

export function createPractice({ random, speaker }) {
  let question = null;
  let result = null;
  let error = null;
  const score = { correct: 0, answered: 0 };
  let rate = 'normal';
  let rateNotice = null;
  let playing = false;
  let playError = null;
  let specialOnly = false;
  let specialOnlyNotice = null;
  let questionId = 0; // bumps on every new question; the UI clears inputs when it changes
  let voicesLoaded = false;
  let questionType = 'date'; // LST-004: 'date' | 'phone'

  function drawQuestionUnlikePrevious() {
    const kind = QUESTION_TYPES[questionType];
    let next;
    do next = kind.draw(random, { specialOnly });
    while (question?.type === questionType && kind.same(question, next));
    question = next;
    questionId += 1;
  }

  function phoneError(message) {
    error = { fields: ['phone'], at: 'phone', message };
    return view();
  }

  // BR-008: spaces are ignored; blank, non-digits and not-10-digits are not judged.
  function judgePhone(answer) {
    const digits = String(answer ?? '').replace(/\s/g, '');
    if (digits === '') return phoneError('請填寫電話號碼');
    if (!/^\d+$/.test(digits)) return phoneError('只能填數字');
    if (digits.length !== 10) return phoneError('請填 10 碼數字');
    error = null;
    const isCorrect = digits === question.number;
    score.answered += 1;
    if (isCorrect) score.correct += 1;
    const yourSegments = segmentsOf(digits);
    const wrongSegments = segmentsOf(question.number)
      .map((correct, i) => ({ segment: i + 1, correct, yours: yourSegments[i] }))
      .filter((s) => s.correct !== s.yours);
    result = {
      isCorrect,
      message: isCorrect ? '答對了！' : '答錯了',
      correctPhone: taiwanPhone(question.number),
      textFr: phoneFrench(question.number),
      pattern: null,
      patternNotes: [],
      yourAnswer: isCorrect ? null : taiwanPhone(digits),
      wrongSegments,
      wrongSegmentsText: wrongSegments.length
        ? `聽錯：${wrongSegments.map((s) => `${s.correct}（你填 ${s.yours}）`).join('、')}` : null,
    };
    return view();
  }

  function view() {
    const checked = result !== null;
    const hasVoice = speaker.hasFrenchVoice();
    return {
      questionType,
      showSpecialOnly: QUESTION_TYPES[questionType].showSpecialOnly,
      instruction: QUESTION_TYPES[questionType].instruction,
      specialOnly,
      specialOnlyNotice,
      questionId,
      primaryAction: checked ? 'next' : 'check',
      phase: checked ? 'checked' : 'answering',
      score: { ...score },
      error,
      result,
      // Result text to place as is; { fr } parts and fr are French (lang="fr").
      resultLines: result && QUESTION_TYPES[questionType].resultLines(result),
      canPlay: true,
      voiceError: hasVoice || !voicesLoaded ? null : '你的瀏覽器沒有法文語音，請改用 Chrome、Edge 或 Safari',
      rate,
      rateNotice,
      playing,
      playStatus: playing ? '播放中…' : null,
      playError,
      canCheck: !checked,
      inputsEnabled: !checked,
      canNext: checked,
      nextHint: checked ? '按「下一題」繼續' : '先對答案才能換下一題',
    };
  }

  return {
    start() {
      drawQuestionUnlikePrevious();
      return view();
    },
    play() {
      // Always try: Chrome can speak French by lang even when getVoices() lists no French voice.
      speaker.stop();
      speaker.speak(QUESTION_TYPES[questionType].spokenText(question), rate);
      playing = true;
      playError = null;
      rateNotice = null;
      return view();
    },
    setRate(newRate) {
      if (newRate !== rate) {
        rate = newRate;
        rateNotice = rate === 'slow' ? '再按 ▶ 播放才會用慢速' : '再按 ▶ 播放才會用正常速度';
      }
      return view();
    },
    setSpecialOnly(on) {
      on = Boolean(on);
      if (on === specialOnly) return view();
      specialOnly = on;
      if (questionType !== 'date') return view(); // A-022: only remembered until back to 日期題
      if (result) {
        specialOnlyNotice = '下一題起生效';
      } else if (on) {
        speaker.stop();
        playing = false;
        error = null;
        drawQuestionUnlikePrevious();
      }
      return view();
    },
    // BR-009: switching to the other 題型 replaces the question at once, even after checking.
    setQuestionType(type) {
      if (type === questionType) return view();
      questionType = type;
      speaker.stop();
      playing = false;
      result = null;
      error = null;
      playError = null;
      specialOnlyNotice = null;
      drawQuestionUnlikePrevious();
      return view();
    },
    // Voices load asynchronously; only judge "no French voice" once loading finished (BR-005).
    voicesLoaded() {
      voicesLoaded = true;
      return view();
    },
    playbackEnded() {
      playing = false;
      return view();
    },
    playbackFailed() {
      playing = false;
      playError = '播放失敗，請再按一次 ▶ 播放';
      return view();
    },
    next() {
      if (!result) return view();
      speaker.stop();
      result = null;
      error = null;
      specialOnlyNotice = null;
      drawQuestionUnlikePrevious();
      playing = false;
      playError = null;
      return view();
    },
    // 電話號碼題 only; ignored in another 題型.
    checkPhone(text) {
      if (result || questionType !== 'phone') return view();
      return judgePhone(text);
    },
    // 日期題 only; ignored in another 題型.
    check(day, month) {
      if (result || questionType !== 'date') return view();
      const missing = [];
      if (isBlank(day)) missing.push('day');
      if (isBlank(month)) missing.push('month');
      if (missing.length) {
        error = { fields: missing, at: missing.includes('month') ? 'month' : 'day', message: '請填寫日期和月份' };
        return view();
      }
      day = Number(day);
      month = Number(month);
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        error = { fields: ['day'], at: 'day', message: '日要填 1～31' };
        return view();
      }
      error = null;
      const isCorrect = day === question.day && month === question.month;
      score.answered += 1;
      if (isCorrect) score.correct += 1;
      result = {
        isCorrect,
        message: isCorrect ? '答對了！' : '答錯了',
        correctDate: chineseDate(question.day, question.month),
        textFr: markedText(question),
        pattern: sentencePattern(question),
        patternNotes: patternNotes(question),
        yourAnswer: isCorrect ? null : chineseDate(day, month),
      };
      return view();
    },
  };
}
