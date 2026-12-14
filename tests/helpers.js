// Fake dependencies for the Practice module.
// pickDate(day, month) makes the fake random source choose that date
// (Practice draws r1 < 1/3 => special pool else normal pool, then r2 indexes the pool).
import { SPECIAL_DATES, NORMAL_DATES } from '../site/practice.js';
export function fakeRandom(values) {
  const queue = [...values];
  return () => (queue.length ? queue.shift() : 0);
}
export function pickDate(day, month) {
  const special = SPECIAL_DATES.findIndex((q) => q.day === day && q.month === month);
  const pool = special >= 0 ? SPECIAL_DATES : NORMAL_DATES;
  const i = pool.findIndex((q) => q.day === day && q.month === month);
  if (i < 0) throw new Error(`invalid date ${day}/${month}`);
  return [special >= 0 ? 0.1 : 0.9, (i + 0.5) / pool.length];
}
export function fakeSpeaker({ hasFrench = true } = {}) {
  const calls = [];
  return {
    calls,
    hasFrenchVoice: () => hasFrench,
    speak: (text, rate) => calls.push({ type: 'speak', text, rate }),
    stop: () => calls.push({ type: 'stop' }),
  };
}
