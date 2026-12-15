// Speaker port, real implementation: browser built-in speech (SYS-01), French voice.
// Port: speak(text, rate: 'normal' | 'slow'), stop(), hasFrenchVoice().
const RATES = { normal: 1, slow: 0.7 };

export function createBrowserSpeaker({ onEnd = () => {}, onError = () => {} } = {}) {
  const synth = globalThis.speechSynthesis;
  let current = null; // keep a reference so Chrome does not garbage-collect the utterance mid-speech
  const frenchVoice = () => synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith('fr')) ?? null;
  return {
    hasFrenchVoice: () => frenchVoice() !== null,
    // Chrome can drop a speak() issued right after an unnecessary cancel(), so only cancel when busy.
    stop: () => { if (synth?.speaking || synth?.pending) synth.cancel(); },
    speak(text, rate = 'normal') {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = frenchVoice();
      u.lang = u.voice?.lang ?? 'fr-FR';
      u.rate = RATES[rate] ?? 1;
      u.onend = () => onEnd();
      u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') onError(e); };
      current = u;
      synth.resume(); // Chrome sometimes leaves the queue paused
      synth.speak(u);
    },
  };
}
