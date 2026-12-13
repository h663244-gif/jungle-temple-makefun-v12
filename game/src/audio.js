// Sound from WebAudio oscillators only: no audio files, no network.
// Every sound is a short tone or sweep made in code, guarded so a
// browser without audio never breaks the game.
export function createAudio() {
  let context = null;
  let enabled = true;
  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }
  function tone(freq, duration, type, gainValue, slideTo) {
    if (!enabled) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + duration);
    } catch {
      // Sound is garnish: silence is fine.
    }
  }
  return {
    setEnabled(value) { enabled = value; },
    isEnabled() { return enabled; },
    unlock() { ensure(); },
    step() { tone(220, 0.07, 'triangle', 0.05); },
    bump() { tone(110, 0.09, 'square', 0.04); },
    dial() { tone(520, 0.16, 'sine', 0.09, 780); },
    dialReset() { tone(320, 0.22, 'sawtooth', 0.05, 160); },
    shard() { tone(880, 0.2, 'sine', 0.09, 1320); },
    flood() { tone(300, 0.3, 'sawtooth', 0.07, 90); },
    win() {
      tone(523, 0.18, 'sine', 0.09);
      setTimeout(() => tone(659, 0.18, 'sine', 0.09), 130);
      setTimeout(() => tone(784, 0.3, 'sine', 0.1), 260);
    },
    lose() { tone(220, 0.4, 'sawtooth', 0.06, 110); },
  };
}
