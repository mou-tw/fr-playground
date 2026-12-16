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
// pickPhone('0912345678') makes the fake random source draw that 電話號碼題:
// '09' is fixed, then one draw per remaining digit (digit = floor(r * 10)).
export function pickPhone(number) {
  if (!/^09\d{8}$/.test(number)) throw new Error(`invalid phone ${number}`);
  return [...number.slice(2)].map((d) => (Number(d) + 0.5) / 10);
}
// pickHour(20) makes the fake random source draw that 時間題: one draw, hour = floor(r * 24).
export function pickHour(hour) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new Error(`invalid hour ${hour}`);
  return [(hour + 0.5) / 24];
}
export function fakeSpeaker({ hasFrench = true } = {}) {
  const calls = [];
  return {
    calls,
    hasFrenchVoice: () => hasFrench,
    speak: (text, rate, { delayMs = 0 } = {}) => calls.push({ type: 'speak', text, rate, delayMs }),
    stop: () => calls.push({ type: 'stop' }),
  };
}
// pickPrice(97) makes the fake random source draw that 價格題 from the 金額區間 min～max (default 1～999):
// one draw, price = min + floor(r * (max - min + 1)).
export function pickPrice(price, min = 1, max = 999) {
  if (!Number.isInteger(price) || price < min || price > max) throw new Error(`price ${price} not in ${min}～${max}`);
  return [(price - min + 0.5) / (max - min + 1)];
}
// pickTime(15, 45, { colloquialOn, style }) makes the fake random source draw that 時間題 with 範圍 時和分:
// hour = floor(r * 24); with 口語說法 on, r < 1/2 picks a colloquial phrase; then the minute
// (plain: floor(r * 60); colloquial: one of 15, 30, 35, 40, 45, 50, 55).
const COLLOQUIAL_MINUTES = [15, 30, 35, 40, 45, 50, 55];
export function pickTime(hour, minute, { colloquialOn = false, style = 'plain' } = {}) {
  const draws = [...pickHour(hour)];
  if (colloquialOn) draws.push(style === 'colloquial' ? 0.25 : 0.75);
  if (style === 'colloquial') {
    const i = COLLOQUIAL_MINUTES.indexOf(minute);
    if (i < 0) throw new Error(`no colloquial phrase for minute ${minute}`);
    draws.push((i + 0.5) / COLLOQUIAL_MINUTES.length);
  } else {
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) throw new Error(`invalid minute ${minute}`);
    draws.push((minute + 0.5) / 60);
  }
  return draws;
}
