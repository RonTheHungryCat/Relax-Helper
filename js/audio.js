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

/**
 * Unlocks AudioContext silently on first user interaction (important for iOS Safari).
 */
export function unlockAudio() {
  getAudioContext();
}
