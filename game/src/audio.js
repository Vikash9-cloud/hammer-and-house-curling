// Procedural sound: granite rumble, stone clacks, brush swishes and a
// small crowd swell on a score. No audio files, all WebAudio synthesis.

let ctx = null, rumbleGain = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // brownish noise for the rumble
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
  src.connect(filter).connect(rumbleGain).connect(ctx.destination);
  src.start();
}

export function setRumble(level) {
  if (!ctx || !rumbleGain) return;
  rumbleGain.gain.setTargetAtTime(Math.min(0.22, level), ctx.currentTime, 0.08);
}

export function clack(power) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + Math.random() * 500, t);
  osc.frequency.exponentialRampToValueAtTime(620, t + 0.07);
  gain.gain.setValueAtTime(Math.min(0.5, 0.08 + power / 500), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.18);
}

export function swish() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = ctx.sampleRate * 0.18;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
  const gain = ctx.createGain(); gain.gain.value = 0.12;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

export function cheer(big) {
  if (!ctx) return;
  const notes = big ? [523, 659, 784, 1046] : [523, 659, 784];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.11;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.55);
  });
}
