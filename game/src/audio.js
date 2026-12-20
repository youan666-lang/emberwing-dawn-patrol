// Synthesised sound: a puttering engine, ring chimes, scrapes and a thud.
// Everything is generated; the game ships no audio files.

export function makeAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return false;
    }
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
    return true;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.16, when = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.05);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    engine(throttle, speed, running) {
      if (!ctx || !engine) return;
      const target = running ? 0.028 + throttle * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engine.frequency.setTargetAtTime(52 + throttle * 68 + speed * 0.12, ctx.currentTime, 0.1);
    },
    ring() {
      tone(880, 0.5, 'sine', 0.18);
      tone(1318, 0.7, 'sine', 0.14, 0.09);
    },
    scrape() {
      tone(120, 0.18, 'square', 0.08);
    },
    landed() {
      tone(523, 0.5, 'triangle', 0.18);
      tone(659, 0.5, 'triangle', 0.18, 0.14);
      tone(784, 0.9, 'triangle', 0.2, 0.28);
    },
    crashed() {
      tone(70, 0.9, 'sawtooth', 0.22);
      tone(46, 1.2, 'square', 0.16, 0.05);
    },
  };
}
