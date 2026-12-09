// Procedural Web Audio API sound effects (zero external assets)

let ctx = null;
let muted = false;

function getCtx() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function initAudio() {
  getCtx();
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function playTone({
  freq = 440,
  endFreq = null,
  type = 'sine',
  duration = 0.12,
  gain = 0.15,
  delay = 0,
}) {
  const ac = getCtx();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function playNoise({
  duration = 0.25,
  gain = 0.08,
  filterFreq = 1800,
  filterType = 'bandpass',
  q = 2,
  delay = 0,
}) {
  const ac = getCtx();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const sampleCount = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;

  const filter = ac.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, t);
  filter.Q.setValueAtTime(q, t);

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start(t);
  src.stop(t + duration + 0.02);
}

export function playPickup() {
  playTone({ freq: 380, endFreq: 620, type: 'triangle', duration: 0.09, gain: 0.14 });
}

export function playBrew() {
  playTone({ freq: 115, endFreq: 95, type: 'sawtooth', duration: 0.35, gain: 0.05 });
  playNoise({ duration: 0.45, gain: 0.06, filterFreq: 900, filterType: 'bandpass', q: 1.5 });
}

export function playSteam() {
  playNoise({ duration: 0.55, gain: 0.09, filterFreq: 3200, filterType: 'highpass', q: 1.2 });
  playTone({ freq: 240, endFreq: 340, type: 'sine', duration: 0.25, gain: 0.04, delay: 0.05 });
}

export function playIce() {
  playTone({ freq: 1650, endFreq: 1900, type: 'sine', duration: 0.08, gain: 0.12 });
  playTone({ freq: 2250, endFreq: 2050, type: 'triangle', duration: 0.1, gain: 0.1, delay: 0.06 });
  playTone({ freq: 1820, endFreq: 1700, type: 'sine', duration: 0.11, gain: 0.09, delay: 0.12 });
}

export function playOvenStart() {
  playTone({ freq: 260, endFreq: 190, type: 'square', duration: 0.06, gain: 0.08 });
  playTone({ freq: 440, endFreq: 520, type: 'sine', duration: 0.08, gain: 0.07, delay: 0.05 });
}

export function playOvenDing() {
  playTone({ freq: 1567.98, type: 'sine', duration: 0.55, gain: 0.16 });
  playTone({ freq: 3135.96, type: 'sine', duration: 0.35, gain: 0.06 });
}

export function playCash() {
  playTone({ freq: 1318.5, type: 'triangle', duration: 0.12, gain: 0.15 });
  playTone({ freq: 1975.5, type: 'sine', duration: 0.35, gain: 0.17, delay: 0.07 });
  playTone({ freq: 2637.0, type: 'sine', duration: 0.22, gain: 0.08, delay: 0.1 });
}

export function playBell() {
  playTone({ freq: 783.99, type: 'sine', duration: 0.32, gain: 0.11 });
  playTone({ freq: 659.25, type: 'sine', duration: 0.45, gain: 0.11, delay: 0.13 });
}

export function playTrash() {
  playTone({ freq: 180, endFreq: 75, type: 'triangle', duration: 0.13, gain: 0.14 });
  playNoise({ duration: 0.12, gain: 0.05, filterFreq: 600, filterType: 'lowpass' });
}

export function playError() {
  playTone({ freq: 195, endFreq: 150, type: 'sawtooth', duration: 0.11, gain: 0.09 });
  playTone({ freq: 155, endFreq: 120, type: 'sawtooth', duration: 0.14, gain: 0.09, delay: 0.11 });
}

export function playUpgrade() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    playTone({ freq: f, type: 'triangle', duration: 0.22, gain: 0.13, delay: i * 0.07 });
  });
}
