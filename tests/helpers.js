// Fake dependencies for the Practice module.
// pickDate(day, month) makes the fake random source choose that date
// (the Practice module picks month = floor(r*12)+1, then day = floor(r*daysInMonth)+1).
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export function fakeRandom(values) {
  const queue = [...values];
  return () => (queue.length ? queue.shift() : 0);
}
export function pickDate(day, month) {
  return [(month - 1 + 0.5) / 12, (day - 1 + 0.5) / DAYS[month - 1]];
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
