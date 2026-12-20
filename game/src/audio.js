// Synthesised cockpit audio: engine hum that tracks speed and afterburner, wind rush,
// ring chimes, warning beeps, crash thump and touchdown chord. No audio files are loaded.

export function createAudioEngine() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineSub = null;
  let engineGain = null;
  let engineFilter = null;
  let windGain = null;
  let started = false;

  function start() {
    if (started) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    try {
      ctx = new AudioCtor();
    } catch {
      return;
    }
    started = true;
    master = ctx.createGain();
    master.gain.value = 0.24;
    master.connect(ctx.destination);

    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 480;
    engineFilter.Q.value = 1.3;

    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0001;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 74;
    engineSub = ctx.createOscillator();
    engineSub.type = 'triangle';
    engineSub.frequency.value = 37;
    engineOsc.connect(engineFilter);
    engineSub.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOsc.start();
    engineSub.start();

    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 1337;
    for (let i = 0; i < length; i += 1) {
      seed = (seed * 16777 + 1013904223) | 0;
      data[i] = ((seed >>> 8) / 8388608 - 1) * 0.55;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 760;
    windFilter.Q.value = 0.55;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0001;
    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    noise.start();
  }

  function update(aircraft, active) {
    if (!started || !ctx) return;
    const speedT = Math.max(0, Math.min(1, (aircraft.speed - 36) / 62));
    const glow = aircraft.engineGlow || 0;
    const now = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(64 + speedT * 118 + glow * 28, now, 0.08);
    engineSub.frequency.setTargetAtTime(32 + speedT * 58, now, 0.1);
    engineFilter.frequency.setTargetAtTime(380 + speedT * 1200 + glow * 520, now, 0.12);
    engineGain.gain.setTargetAtTime(active ? 0.045 + speedT * 0.075 + glow * 0.045 : 0.0001, now, 0.15);
    windGain.gain.setTargetAtTime(active ? 0.012 + speedT * 0.055 : 0.0001, now, 0.2);
  }

  function tone(freq, duration, type, volume, delay = 0, slideTo = null) {
    if (!started || !ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  function ringChime(combo) {
    const base = 620 + Math.min(5, combo - 1) * 70;
    tone(base, 0.2, 'sine', 0.18, 0);
    tone(base * 1.25, 0.22, 'sine', 0.15, 0.055);
    tone(base * 1.5, 0.3, 'triangle', 0.11, 0.11);
  }

  function warning() {
    tone(420, 0.16, 'square', 0.09, 0);
    tone(330, 0.22, 'square', 0.08, 0.2);
  }

  function crash() {
    if (!started || !ctx) return;
    tone(140, 0.6, 'sawtooth', 0.25, 0, 38);
    tone(74, 0.8, 'triangle', 0.22, 0.02, 28);
  }

  function touchdown() {
    tone(392, 0.28, 'sine', 0.15, 0);
    tone(494, 0.28, 'sine', 0.14, 0.1);
    tone(587, 0.4, 'sine', 0.14, 0.2);
    tone(784, 0.6, 'triangle', 0.12, 0.3);
  }

  function click() {
    tone(520, 0.07, 'triangle', 0.09, 0);
  }

  return { start, update, ringChime, warning, crash, touchdown, click };
}
