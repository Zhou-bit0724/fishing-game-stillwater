// Synthesized sound for Stillwater — no audio files, just WebAudio:
// soft water, a cast whoosh, the plip of the bobber, the bite splash,
// a creaking line under tension, and a little chime for a good catch.

let ctx = null;
let master = null;
let muted = false;
let creakOsc = null;
let creakGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWaterBed();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

// Gentle looping water: filtered noise, slowly breathing.
function startWaterBed() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.045;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function splash(vol = 0.25, dur = 0.35, freq = 900) {
  if (!ctx || muted) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(freq, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(freq * 0.35, ctx.currentTime + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); src.stop(ctx.currentTime + dur + 0.1);
}

export const sfx = {
  cast()   { splash(0.07, 0.45, 1600); tone(320, 0.4, 'sine', 0.03, 720); },
  plip()   { tone(640, 0.14, 'sine', 0.14, 240); splash(0.1, 0.18, 1100); },
  nibble() { tone(880, 0.07, 'sine', 0.06, 620); },
  bite()   { splash(0.32, 0.4, 800); tone(1180, 0.16, 'triangle', 0.16, 1560); tone(1560, 0.22, 'triangle', 0.12, null, 0.09); },
  hook()   { tone(220, 0.18, 'triangle', 0.16, 440); splash(0.18, 0.3, 700); },
  snap()   { tone(1400, 0.12, 'square', 0.08, 300); splash(0.15, 0.4, 600); },
  escape() { splash(0.2, 0.5, 550); tone(420, 0.4, 'sine', 0.08, 190); },
  land()   { splash(0.3, 0.5, 650); tone(180, 0.25, 'sine', 0.14, 90); },
  coin()   { tone(1320, 0.1, 'triangle', 0.12); tone(1760, 0.16, 'triangle', 0.12, null, 0.07); },
  buy()    { tone(990, 0.1, 'triangle', 0.12); tone(1320, 0.12, 'triangle', 0.12, null, 0.08); tone(1760, 0.2, 'triangle', 0.12, null, 0.16); },
  rare()   { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, null, i * 0.11)); },
  bird()   { const f = 2100 + Math.random() * 700; tone(f, 0.09, 'sine', 0.035, f * 1.25); tone(f * 1.1, 0.08, 'sine', 0.03, f * 0.9, 0.13); },
};

// The line sings as tension climbs: call every frame while reeling.
export function setLineTension(level) {
  if (!ctx) return;
  if (level <= 0.02 || muted) {
    if (creakGain) creakGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    return;
  }
  if (!creakOsc) {
    creakOsc = ctx.createOscillator();
    creakOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 9; filter.frequency.value = 900;
    creakGain = ctx.createGain(); creakGain.gain.value = 0;
    creakOsc.connect(filter); filter.connect(creakGain); creakGain.connect(master);
    creakOsc.start();
  }
  creakOsc.frequency.setTargetAtTime(160 + level * 520, ctx.currentTime, 0.03);
  creakGain.gain.setTargetAtTime(level > 0.55 ? (level - 0.55) * 0.09 : 0, ctx.currentTime, 0.05);
}
