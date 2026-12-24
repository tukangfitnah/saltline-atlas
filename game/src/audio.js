// Procedural harbour audio: gulls, a soft chord pad, parcel chimes,
// footsteps, a bicycle bell, a scooter putter and a pickup horn.
// Everything is synthesised; the game ships no sound files.

let ctx = null, master = null, engine = null, engineGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startPad();
  scheduleGull();
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function startPad() {
  const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  let step = 0;
  const play = () => {
    if (!ctx) return;
    for (const f of chords[step % chords.length]) tone(f, 6.5, 'triangle', 0.028);
    step++;
    setTimeout(play, 6000);
  };
  play();
}

function scheduleGull() {
  setTimeout(() => {
    if (ctx && !muted) {
      tone(1180, 0.28, 'sine', 0.035, 0, 760);
      tone(1240, 0.22, 'sine', 0.025, 0.32, 820);
    }
    scheduleGull();
  }, 7000 + Math.random() * 9000);
}

export const sfx = {
  pickup() { tone(660, 0.16, 'triangle', 0.14); tone(880, 0.22, 'triangle', 0.12, 0.09); },
  deliver() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, i * 0.1)); },
  stamp() { tone(392, 0.2, 'sine', 0.14); tone(587, 0.4, 'sine', 0.12, 0.12); },
  shell() { tone(1318, 0.18, 'sine', 0.1); tone(1760, 0.26, 'sine', 0.08, 0.07); },
  bell() { tone(1568, 0.5, 'sine', 0.12); tone(2093, 0.4, 'sine', 0.06, 0.02); },
  horn() { tone(370, 0.42, 'square', 0.07); tone(466, 0.42, 'square', 0.055); },
  bump() { tone(96, 0.18, 'sine', 0.2, 0, 52); },
  step(run) { tone(run ? 150 : 120, 0.06, 'sine', 0.035, 0, 80); },
  ui() { tone(740, 0.08, 'triangle', 0.07); },
};

export function setEngine(kind, speedRatio) {
  if (!ctx) return;
  if (!kind) {
    if (engine) { try { engine.stop(); } catch { /* already stopped */ } engine = null; }
    return;
  }
  if (!engine) {
    engine = ctx.createOscillator();
    engineGain = ctx.createGain();
    engine.type = kind === 'scooter' ? 'sawtooth' : 'square';
    engineGain.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    engine.connect(filter).connect(engineGain).connect(master);
    engine.start();
  }
  const base = kind === 'scooter' ? 74 : 52;
  engine.frequency.setTargetAtTime(base + speedRatio * (kind === 'scooter' ? 130 : 90), ctx.currentTime, 0.08);
  engineGain.gain.setTargetAtTime(0.028 + speedRatio * 0.05, ctx.currentTime, 0.1);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
