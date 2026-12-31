/**
 * Relax-Helper — Synthesized Web Audio Gong / Singing Bowl
 * Zero external audio files required; works 100% offline.
 */

let audioCtx = null;

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Plays a gentle, warm singing-bowl gong using layered sine partials.
 * @param {'start' | 'end'} variant
 */
export function playGong(variant = 'start') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const duration = variant === 'end' ? 4.4 : 3.2;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(variant === 'end' ? 0.24 : 0.19, now + 0.04);
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  master.connect(ctx.destination);

  // Soft harmonic partials inspired by a Tibetan singing bowl
  const partials =
    variant === 'end'
      ? [
          { freq: 196, gain: 0.72, decay: 4.3 },
          { freq: 392.4, gain: 0.34, decay: 3.6 },
          { freq: 588.8, gain: 0.16, decay: 2.5 },
          { freq: 785.2, gain: 0.07, decay: 1.7 },
        ]
      : [
          { freq: 220, gain: 0.7, decay: 3.1 },
          { freq: 440.6, gain: 0.3, decay: 2.4 },
          { freq: 661.2, gain: 0.12, decay: 1.7 },
        ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(p.gain, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + p.decay + 0.05);
  }
}

/* =========================================================================
 * Tibetan Singing Bowls — Continuous Ambient Melody Engine
 * Pure Web Audio synthesis: organic detuned partials + warm low drone.
 * ========================================================================= */

// Calm pentatonic sequence of bowl strikes (freq in Hz, wait in ms before next note, relative intensity)
const BOWL_PHRASE = [
  { freq: 146.83, waitMs: 5200, gain: 0.95, decay: 10.5 }, // D3 grounding
  { freq: 220.0, waitMs: 4600, gain: 0.68, decay: 8.8 },   // A3 fifth
  { freq: 174.61, waitMs: 5800, gain: 0.78, decay: 9.6 },  // F3 warm
  { freq: 261.63, waitMs: 4400, gain: 0.56, decay: 7.8 },  // C4 open
  { freq: 196.0, waitMs: 6200, gain: 0.86, decay: 10.2 },  // G3 deep mid
  { freq: 293.66, waitMs: 4800, gain: 0.52, decay: 8.2 },  // D4 shimmer
  { freq: 220.0, waitMs: 5400, gain: 0.72, decay: 9.2 },   // A3 calm return
  { freq: 146.83, waitMs: 6600, gain: 0.92, decay: 11.0 }, // D3 rest
  { freq: 329.63, waitMs: 4500, gain: 0.42, decay: 7.4 },  // E4 soft accent
  { freq: 196.0, waitMs: 5600, gain: 0.78, decay: 9.5 },   // G3 settle
];

let bowlsState = {
  active: false,
  masterGain: null,
  droneNodes: [],
  timerId: null,
  previewTimerIds: [],
  stepIndex: 0,
};

/**
 * Triggers a single warm Tibetan singing bowl strike with natural beating overtones.
 */
function strikeBowl(ctx, destination, freq, intensity = 0.75, decay = 9.0, delaySec = 0) {
  const start = ctx.currentTime + delaySec;

  const bowlGain = ctx.createGain();
  bowlGain.gain.setValueAtTime(0.0001, start);
  bowlGain.gain.linearRampToValueAtTime(0.22 * intensity, start + 0.14);
  bowlGain.gain.exponentialRampToValueAtTime(0.0001, start + decay);

  // Subtle lowpass keeps high overtones silky and soothing
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(1800, freq * 6.2), start);
  filter.Q.setValueAtTime(0.7, start);

  bowlGain.connect(filter);
  filter.connect(destination);

  // Slight beating pair creates the authentic shimmering "wah" of bronze singing bowls
  const beatOffset = 0.9 + (freq / 300) * 0.45;
  const partials = [
    { f: freq, g: 0.62, d: decay },
    { f: freq + beatOffset, g: 0.34, d: decay * 0.94 },
    { f: freq * 2.004, g: 0.2, d: decay * 0.74 },
    { f: freq * 2.758, g: 0.12, d: decay * 0.56 },
    { f: freq * 4.07, g: 0.045, d: decay * 0.34 },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.f, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(p.g, start + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, start + p.d);
    osc.connect(g);
    g.connect(bowlGain);
    osc.start(start);
    osc.stop(start + p.d + 0.15);
  }
}

function clearBowlTimers() {
  if (bowlsState.timerId !== null) {
    clearTimeout(bowlsState.timerId);
    bowlsState.timerId = null;
  }
  for (const id of bowlsState.previewTimerIds) {
    clearTimeout(id);
  }
  bowlsState.previewTimerIds = [];
}

/**
 * Starts the continuous ambient Tibetan singing bowls melody.
 */
export function startSingingBowls() {
  if (bowlsState.active) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  stopSingingBowls(true);

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.75, now + 2.4);
  master.connect(ctx.destination);

  // Subtle breathing drone bed underneath the bowls
  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.setValueAtTime(340, now);
  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.0001, now);
  droneGain.gain.linearRampToValueAtTime(0.065, now + 3.8);
  droneGain.connect(droneFilter);
  droneFilter.connect(master);

  const droneFreqs = [146.83, 147.28, 220.05];
  const droneNodes = droneFreqs.map((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    g.gain.setValueAtTime(idx === 2 ? 0.25 : 0.45, now);
    osc.connect(g);
    g.connect(droneGain);
    osc.start(now);
    return osc;
  });

  // Gentle LFO modulates the drone filter cutoff for a calm breathing shimmer
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.08, now); // ~12.5s breath cycle
  lfoGain.gain.setValueAtTime(85, now);
  lfo.connect(lfoGain);
  lfoGain.connect(droneFilter.frequency);
  lfo.start(now);
  droneNodes.push(lfo);

  bowlsState.active = true;
  bowlsState.masterGain = master;
  bowlsState.droneNodes = droneNodes;
  bowlsState.stepIndex = 0;

  const scheduleNext = () => {
    if (!bowlsState.active || !bowlsState.masterGain) return;
    const step = BOWL_PHRASE[bowlsState.stepIndex % BOWL_PHRASE.length];
    bowlsState.stepIndex += 1;

    // Subtle organic variation so the loop stays alive and natural
    const gainJitter = 0.92 + Math.random() * 0.16;
    const waitJitter = 0.9 + Math.random() * 0.22;

    strikeBowl(ctx, bowlsState.masterGain, step.freq, step.gain * gainJitter, step.decay, 0);
    bowlsState.timerId = setTimeout(scheduleNext, Math.round(step.waitMs * waitJitter));
  };

  // First gentle bowl enters smoothly after a brief breath
  bowlsState.timerId = setTimeout(scheduleNext, 650);
}

/**
 * Smoothly fades out and stops the Tibetan singing bowls melody.
 * @param {boolean} immediate
 */
export function stopSingingBowls(immediate = false) {
  clearBowlTimers();
  const wasActive = bowlsState.active;
  const master = bowlsState.masterGain;
  const droneNodes = bowlsState.droneNodes;

  bowlsState.active = false;
  bowlsState.masterGain = null;
  bowlsState.droneNodes = [];

  if (!master || !audioCtx) return;

  const now = audioCtx.currentTime;
  const fadeTime = immediate ? 0.12 : wasActive ? 1.8 : 0.4;

  try {
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + fadeTime);
  } catch {
    // Ignore scheduling errors if context is closing
  }

  for (const node of droneNodes) {
    try {
      node.stop(now + fadeTime + 0.08);
    } catch {
      // Already stopped
    }
  }

  setTimeout(() => {
    try {
      master.disconnect();
    } catch {
      // Already disconnected
    }
  }, (fadeTime + 0.2) * 1000);
}

/**
 * Plays a short 3-bowl preview phrase without starting the meditation timer.
 */
export function previewSingingBowls() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const previewGain = ctx.createGain();
  previewGain.gain.setValueAtTime(0.0001, now);
  previewGain.gain.linearRampToValueAtTime(0.85, now + 0.08);
  previewGain.connect(ctx.destination);

  strikeBowl(ctx, previewGain, 146.83, 0.9, 6.5, 0);
  strikeBowl(ctx, previewGain, 220.0, 0.65, 5.8, 1.35);
  strikeBowl(ctx, previewGain, 293.66, 0.48, 5.2, 2.65);

  const cleanupId = setTimeout(() => {
    try {
      previewGain.disconnect();
    } catch {
      // Ignore
    }
  }, 8500);
  bowlsState.previewTimerIds.push(cleanupId);
}

/**
 * Unlocks AudioContext silently on first user interaction (important for iOS Safari).
 */
export function unlockAudio() {
  getAudioContext();
}
