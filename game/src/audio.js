// Ember Sky Courier — synthesized engine and event sounds (no audio files).
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {
      return false;
    }
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(band).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function blip(freq, dur, type, vol) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  return {
    start() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setEngine(throttle, speed) {
      if (!ctx) return;
      engineOsc.frequency.value = 55 + throttle * 95 + speed * 0.25;
      engineGain.gain.value = 0.015 + throttle * 0.05;
      windGain.gain.value = Math.min(0.09, speed * 0.0007);
    },
    ring() { blip(880, 0.18, 'sine', 0.14); setTimeout(() => blip(1320, 0.22, 'sine', 0.1), 70); },
    drop() { blip(520, 0.25, 'triangle', 0.12); },
    thud() { blip(90, 0.3, 'square', 0.16); },
    alarm() { blip(1180, 0.12, 'square', 0.07); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.12), i * 110)); },
  };
}
