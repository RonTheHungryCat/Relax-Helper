/**
 * Relax-Helper — Synthesized Web Audio Gong & Realistic Soundscape Engine
 * Zero external audio files required; works 100% offline.
 *
 * Includes:
 * - Authentic hand-hammered Tibetan singing bowls (mallet transient + stretched bronze partials + temple reverb)
 * - Thunderstorm, thunder & rain
 * - Flowing stream / brook with gurgling bubbles
 * - Dynamic rolling wind
 * - Ocean waves with receding sand & shell shimmer
 * - Meditative Nordic / Viking music (tagelharpa drone, Dorian lyre melody, distant horn, slow frame drum)
 * - Woodland / forest ambience with distant birdsong
 */

export const SOUNDSCAPES = [
  { id: 'none', label: 'Stille', desc: 'Nur Gong zu Beginn & Ende' },
  { id: 'bowls', label: 'Tibetische Klangschalen', desc: 'Kraftvolle, resonante Bronzeschalen' },
  { id: 'storm', label: 'Gewitter & Regen', desc: 'Regen, Böen & ferner Donner' },
  { id: 'stream', label: 'Fließendes Gewässer', desc: 'Ruhiger Bach mit Quellplätschern' },
  { id: 'wind', label: 'Wind', desc: 'Sanft ziehende, lebendige Böen' },
  { id: 'ocean', label: 'Meeres-Rauschen', desc: 'Wellen mit Sand & Muscheln' },
  { id: 'nordic', label: 'Nordisch / Wikinger', desc: 'Tagelharpa-Drone, Horn & Trommel' },
  { id: 'forest', label: 'Waldgeräusche', desc: 'Blätterrauschen & ferne Vögel' },
];

let audioCtx = null;
let sharedAssets = null;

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
 * Generates warm noise buffers, impulse responses, and soft saturation curve once.
 */
function getAssets(ctx) {
  if (sharedAssets && sharedAssets.ctx === ctx) return sharedAssets;

  const sr = ctx.sampleRate;

  // 1. White noise (4s)
  const whiteLen = sr * 4;
  const whiteBuf = ctx.createBuffer(2, whiteLen, sr);
  for (let ch = 0; ch < 2; ch += 1) {
    const d = whiteBuf.getChannelData(ch);
    for (let i = 0; i < whiteLen; i += 1) {
      d[i] = Math.random() * 2 - 1;
    }
  }

  // 2. Pink noise (6s, Paul Kellet filter — smooth & natural for rain/water/wind)
  const pinkLen = sr * 6;
  const pinkBuf = ctx.createBuffer(2, pinkLen, sr);
  for (let ch = 0; ch < 2; ch += 1) {
    const d = pinkBuf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < pinkLen; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
      b6 = white * 0.115926;
    }
  }

  // 3. Brown noise (6s, deep integrated random walk — essential for ocean, thunder, wind body)
  const brownLen = sr * 6;
  const brownBuf = ctx.createBuffer(2, brownLen, sr);
  for (let ch = 0; ch < 2; ch += 1) {
    const d = brownBuf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < brownLen; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.1;
    }
  }

  // 4. Warm temple / monastery impulse response (4.4s)
  const templeBuf = createReverbImpulse(ctx, 4.4, 2.35, 0.28);

  // 5. Open outdoor nature impulse response (2.6s)
  const natureBuf = createReverbImpulse(ctx, 2.6, 3.0, 0.45);

  // 6. Soft warm saturation curve for bronze warmth
  const warmCurve = new Float32Array(1024);
  for (let i = 0; i < warmCurve.length; i += 1) {
    const x = (i / (warmCurve.length - 1)) * 2 - 1;
    warmCurve[i] = Math.tanh(x * 1.45) / Math.tanh(1.45);
  }

  sharedAssets = {
    ctx,
    whiteBuf,
    pinkBuf,
    brownBuf,
    templeBuf,
    natureBuf,
    warmCurve,
  };
  return sharedAssets;
}

function createReverbImpulse(ctx, seconds, decayPower, darkenFactor) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch += 1) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      // Soft initial reflection swell + long exponential tail
      const attack = Math.min(1, i / (sr * 0.025));
      const env = attack * Math.pow(1 - t, decayPower);
      const raw = (Math.random() * 2 - 1) * env;
      // Progressive high-frequency damping simulates real stone / air absorption
      const alpha = Math.max(0.05, darkenFactor * (1 - t * 0.72));
      lp = lp + alpha * (raw - lp);
      d[i] = lp * 1.65;
    }
  }
  return buf;
}

function createLoopSource(ctx, buffer, startOffset = 0) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.start(0, startOffset % Math.max(0.1, buffer.duration - 0.1));
  return src;
}

function createPanner(ctx, pan = 0) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    return p;
  }
  const g = ctx.createGain();
  g.gain.value = 1;
  return g;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

/**
 * Creates a reusable wet/dry reverb send bus.
 */
function createReverbSend(ctx, impulseBuffer, wetAmount, dest) {
  const conv = ctx.createConvolver();
  conv.buffer = impulseBuffer;
  const wet = ctx.createGain();
  wet.gain.value = wetAmount;
  conv.connect(wet);
  wet.connect(dest);
  return { input: conv, wet };
}

/**
 * Creates a soft warm limiter/compressor so rich layers stay full without clipping.
 */
function createMasterBus(ctx, initialGain = 0.0001) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.max(0.0001, initialGain), ctx.currentTime);

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 18;
  comp.ratio.value = 3.2;
  comp.attack.value = 0.015;
  comp.release.value = 0.28;

  gain.connect(comp);
  comp.connect(ctx.destination);
  return { gain, comp };
}

/* =========================================================================
 * Gong (Start / End) — Deep resonant temple bowl
 * ========================================================================= */

/**
 * Plays a deep, warm, authentic Tibetan singing-bowl gong with subtle temple reverb.
 * @param {'start' | 'end'} variant
 */
export function playGong(variant = 'start') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const assets = getAssets(ctx);
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(variant === 'end' ? 0.34 : 0.28, now + 0.025);
  master.gain.exponentialRampToValueAtTime(0.0001, now + (variant === 'end' ? 7.5 : 5.8));
  master.connect(ctx.destination);

  const reverb = createReverbSend(ctx, assets.templeBuf, 0.52, master);
  const dry = ctx.createGain();
  dry.gain.value = 0.78;
  dry.connect(master);

  const freq = variant === 'end' ? 110.0 : 130.81; // Deep A2 (end) / C3 (start)
  strikeRealisticBowl(ctx, assets, dry, reverb.input, freq, 1.0, variant === 'end' ? 7.2 : 5.5, 0, true);
}

/* =========================================================================
 * Realistic Hand-Hammered Tibetan Singing Bowl Strike
 * ========================================================================= */

function strikeRealisticBowl(ctx, assets, dryDest, wetDest, freq, intensity = 0.85, decay = 11.0, delaySec = 0, useMallet = true) {
  const start = ctx.currentTime + delaySec;

  const bowlSum = ctx.createGain();
  bowlSum.gain.setValueAtTime(0.0001, start);
  bowlSum.gain.linearRampToValueAtTime(0.32 * intensity, start + (useMallet ? 0.032 : 0.45));
  bowlSum.gain.exponentialRampToValueAtTime(0.0001, start + decay);

  // Subtle warm bronze saturation
  const shaper = ctx.createWaveShaper();
  shaper.curve = assets.warmCurve;
  shaper.oversample = '2x';

  const toneFilter = ctx.createBiquadFilter();
  toneFilter.type = 'lowpass';
  toneFilter.frequency.setValueAtTime(Math.min(3400, freq * 12), start);
  toneFilter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 4.2), start + decay * 0.65);

  const pan = createPanner(ctx, rand(-0.32, 0.32));

  bowlSum.connect(shaper);
  shaper.connect(toneFilter);
  toneFilter.connect(pan);
  pan.connect(dryDest);
  pan.connect(wetDest);

  // Authentic hand-hammered bronze inharmonic partials with dual beating pairs
  const beat1 = 0.85 + rand(0.25, 0.85);
  const beat2 = 1.9 + rand(0.4, 1.25);
  const partials = [
    { f: freq, g: 0.72, d: decay, bend: 1.012 },
    { f: freq + beat1, g: 0.42, d: decay * 0.96, bend: 1.008 },
    { f: freq * 2.003, g: 0.24, d: decay * 0.78, bend: 1.01 },
    { f: freq * 2.712, g: 0.22, d: decay * 0.72, bend: 1.014 }, // iconic rim overtone
    { f: freq * 2.712 + beat2, g: 0.14, d: decay * 0.66, bend: 1.009 },
    { f: freq * 5.14, g: 0.085, d: decay * 0.42, bend: 1.016 },
    { f: freq * 8.16, g: 0.032, d: decay * 0.24, bend: 1.012 },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    // Natural physical pitch drop as the mallet shock settles
    osc.frequency.setValueAtTime(p.f * (useMallet ? p.bend : 1), start);
    if (useMallet) {
      osc.frequency.exponentialRampToValueAtTime(p.f, start + 0.14);
    }

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(p.g, start + (useMallet ? 0.018 : 0.9));
    g.gain.exponentialRampToValueAtTime(0.0001, start + p.d);

    osc.connect(g);
    g.connect(bowlSum);
    osc.start(start);
    osc.stop(start + p.d + 0.15);
  }

  // Warm felt/leather mallet contact thump (makes the attack sound physical & real!)
  if (useMallet) {
    const noise = ctx.createBufferSource();
    noise.buffer = assets.pinkBuf;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(Math.max(180, freq * 2.4), start);
    nFilter.Q.value = 1.8;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, start);
    nGain.gain.linearRampToValueAtTime(0.28 * intensity, start + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.095);

    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(bowlSum);
    noise.start(start, rand(0, 2.0), 0.12);
  }
}

/* =========================================================================
 * Individual Soundscape Builders
 * Each returns { cleanup: () => void }
 * ========================================================================= */

function buildBowls(ctx, assets, masterGain) {
  const reverb = createReverbSend(ctx, assets.templeBuf, 0.56, masterGain);
  const dry = ctx.createGain();
  dry.gain.value = 0.72;
  dry.connect(masterGain);

  const timers = new Set();
  const stopNodes = [];
  let alive = true;

  // Deep resonant foundation drone (very quiet monastery room hum)
  const droneLP = ctx.createBiquadFilter();
  droneLP.type = 'lowpass';
  droneLP.frequency.value = 210;
  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  droneGain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 3.2);
  droneLP.connect(droneGain);
  droneGain.connect(reverb.input);
  droneGain.connect(dry);

  [98.0, 98.48, 146.83].forEach((f, idx) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = idx === 2 ? 'triangle' : 'sine';
    o.frequency.value = f;
    g.gain.value = idx === 2 ? 0.22 : 0.45;
    o.connect(g);
    g.connect(droneLP);
    o.start();
    stopNodes.push(o);
  });

  // Big, heavy monastery bowls (G2, A2, C3, D3, E3, G3, A3)
  const phrase = [
    { freq: 98.0, wait: 6400, gain: 1.0, decay: 13.5, mallet: true },
    { freq: 146.83, wait: 5200, gain: 0.78, decay: 11.2, mallet: true },
    { freq: 130.81, wait: 6800, gain: 0.88, decay: 12.2, mallet: false }, // sung rim swell
    { freq: 196.0, wait: 5000, gain: 0.62, decay: 9.8, mallet: true },
    { freq: 110.0, wait: 7000, gain: 0.96, decay: 13.0, mallet: true },
    { freq: 164.81, wait: 5400, gain: 0.68, decay: 10.6, mallet: false },
    { freq: 220.0, wait: 5600, gain: 0.56, decay: 9.2, mallet: true },
    { freq: 98.0, wait: 7400, gain: 1.0, decay: 14.0, mallet: true },
  ];

  let idx = 0;
  const next = () => {
    if (!alive) return;
    const step = phrase[idx % phrase.length];
    idx += 1;
    strikeRealisticBowl(
      ctx,
      assets,
      dry,
      reverb.input,
      step.freq,
      step.gain * rand(0.92, 1.08),
      step.decay,
      0,
      step.mallet
    );
    const id = setTimeout(() => {
      timers.delete(id);
      next();
    }, Math.round(step.wait * rand(0.9, 1.15)));
    timers.add(id);
  };

  // Immediate rich opening bowl
  const firstId = setTimeout(() => {
    timers.delete(firstId);
    next();
  }, 120);
  timers.add(firstId);

  return {
    cleanup: () => {
      alive = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      const now = ctx.currentTime;
      for (const n of stopNodes) {
        try { n.stop(now + 1.4); } catch {}
      }
    },
  };
}

function buildStorm(ctx, assets, masterGain) {
  const reverb = createReverbSend(ctx, assets.natureBuf, 0.38, masterGain);
  const stopNodes = [];
  const timers = new Set();
  let alive = true;

  // 1. Steady heavy rain body (brown noise low-mid)
  const bodySrc = createLoopSource(ctx, assets.brownBuf, 0.4);
  const bodyLP = ctx.createBiquadFilter();
  bodyLP.type = 'lowpass';
  bodyLP.frequency.value = 420;
  const bodyGain = ctx.createGain();
  bodyGain.gain.value = 0.28;
  bodySrc.connect(bodyLP);
  bodyLP.connect(bodyGain);
  bodyGain.connect(masterGain);
  stopNodes.push(bodySrc);

  // 2. Rain curtain (stereo pink noise bandpass)
  const rainSrcL = createLoopSource(ctx, assets.pinkBuf, 0.2);
  const rainBPF_L = ctx.createBiquadFilter();
  rainBPF_L.type = 'bandpass';
  rainBPF_L.frequency.value = 1450;
  rainBPF_L.Q.value = 0.52;
  const rainGainL = ctx.createGain();
  rainGainL.gain.value = 0.34;
  rainSrcL.connect(rainBPF_L);
  rainBPF_L.connect(rainGainL);
  const panL = createPanner(ctx, -0.45);
  rainGainL.connect(panL);
  panL.connect(masterGain);
  stopNodes.push(rainSrcL);

  const rainSrcR = createLoopSource(ctx, assets.pinkBuf, 2.7);
  const rainBPF_R = ctx.createBiquadFilter();
  rainBPF_R.type = 'bandpass';
  rainBPF_R.frequency.value = 1850;
  rainBPF_R.Q.value = 0.48;
  const rainGainR = ctx.createGain();
  rainGainR.gain.value = 0.3;
  rainSrcR.connect(rainBPF_R);
  rainBPF_R.connect(rainGainR);
  const panR = createPanner(ctx, 0.45);
  rainGainR.connect(panR);
  panR.connect(masterGain);
  stopNodes.push(rainSrcR);

  // 3. Fine droplet shimmer
  const dropSrc = createLoopSource(ctx, assets.whiteBuf, 1.1);
  const dropHP = ctx.createBiquadFilter();
  dropHP.type = 'highpass';
  dropHP.frequency.value = 4600;
  const dropGain = ctx.createGain();
  dropGain.gain.value = 0.045;
  dropSrc.connect(dropHP);
  dropHP.connect(dropGain);
  dropGain.connect(masterGain);
  stopNodes.push(dropSrc);

  // Gentle rain gust swell LFO
  const swellLFO = ctx.createOscillator();
  const swellAmt = ctx.createGain();
  swellLFO.type = 'sine';
  swellLFO.frequency.value = 0.07;
  swellAmt.gain.value = 0.09;
  swellLFO.connect(swellAmt);
  swellAmt.connect(rainGainL.gain);
  swellAmt.connect(rainGainR.gain);
  swellLFO.start();
  stopNodes.push(swellLFO);

  // 4. Rolling Thunder bursts (initial distant crack + deep sweeping rumble + echoes)
  const triggerThunder = () => {
    if (!alive) return;
    const now = ctx.currentTime;
    const pan = createPanner(ctx, rand(-0.65, 0.65));
    pan.connect(masterGain);
    pan.connect(reverb.input);

    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = assets.brownBuf;
    rumbleSrc.loop = true;

    const rFilter = ctx.createBiquadFilter();
    rFilter.type = 'lowpass';
    rFilter.frequency.setValueAtTime(110, now);
    rFilter.frequency.linearRampToValueAtTime(rand(220, 340), now + rand(0.18, 0.55));
    rFilter.frequency.exponentialRampToValueAtTime(62, now + rand(4.5, 7.5));

    const rGain = ctx.createGain();
    const peak = rand(0.65, 1.0);
    rGain.gain.setValueAtTime(0.0001, now);
    rGain.gain.linearRampToValueAtTime(peak, now + rand(0.15, 0.45));
    rGain.gain.exponentialRampToValueAtTime(peak * 0.42, now + 1.8);
    // Secondary rolling swell
    rGain.gain.linearRampToValueAtTime(peak * rand(0.45, 0.72), now + 2.7);
    rGain.gain.exponentialRampToValueAtTime(0.0001, now + rand(6.2, 8.8));

    rumbleSrc.connect(rFilter);
    rFilter.connect(rGain);
    rGain.connect(pan);
    rumbleSrc.start(now, rand(0, 3.0), 9.2);

    // Subtle distant lightning crack transient
    const crack = ctx.createBufferSource();
    crack.buffer = assets.whiteBuf;
    const cFilter = ctx.createBiquadFilter();
    cFilter.type = 'bandpass';
    cFilter.frequency.value = rand(600, 1200);
    cFilter.Q.value = 0.8;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.0001, now);
    cGain.gain.linearRampToValueAtTime(peak * 0.22, now + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + rand(0.35, 0.75));
    crack.connect(cFilter);
    cFilter.connect(cGain);
    cGain.connect(pan);
    crack.start(now, rand(0, 2.0), 0.9);

    const id = setTimeout(() => {
      timers.delete(id);
      triggerThunder();
    }, Math.round(rand(8500, 18500)));
    timers.add(id);
  };

  // First gentle distant thunder soon after start so the user hears the full scene
  const firstId = setTimeout(() => {
    timers.delete(firstId);
    triggerThunder();
  }, 1600);
  timers.add(firstId);

  return {
    cleanup: () => {
      alive = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      const now = ctx.currentTime;
      for (const n of stopNodes) {
        try { n.stop(now + 1.4); } catch {}
      }
    },
  };
}

function buildStream(ctx, assets, masterGain) {
  const reverb = createReverbSend(ctx, assets.natureBuf, 0.22, masterGain);
  const stopNodes = [];
  const timers = new Set();
  let alive = true;

  // Deep steady current
  const bedSrc = createLoopSource(ctx, assets.brownBuf, 0.6);
  const bedBPF = ctx.createBiquadFilter();
  bedBPF.type = 'bandpass';
  bedBPF.frequency.value = 280;
  bedBPF.Q.value = 0.6;
  const bedGain = ctx.createGain();
  bedGain.gain.value = 0.28;
  bedSrc.connect(bedBPF);
  bedBPF.connect(bedGain);
  bedGain.connect(masterGain);
  stopNodes.push(bedSrc);

  // Mid rushing water
  const midSrc = createLoopSource(ctx, assets.pinkBuf, 1.4);
  const midBPF = ctx.createBiquadFilter();
  midBPF.type = 'bandpass';
  midBPF.frequency.value = 920;
  midBPF.Q.value = 0.7;
  const midGain = ctx.createGain();
  midGain.gain.value = 0.28;
  midSrc.connect(midBPF);
  midBPF.connect(midGain);
  midGain.connect(masterGain);
  midGain.connect(reverb.input);
  stopNodes.push(midSrc);

  // Subtle flow modulation
  const flowLFO = ctx.createOscillator();
  const flowAmt = ctx.createGain();
  flowLFO.type = 'sine';
  flowLFO.frequency.value = 0.21;
  flowAmt.gain.value = 180;
  flowLFO.connect(flowAmt);
  flowAmt.connect(midBPF.frequency);
  flowLFO.start();
  stopNodes.push(flowLFO);

  // Authentic bubbling / gurgling water droplets over stones
  const spawnBubble = () => {
    if (!alive) return;
    const now = ctx.currentTime;
    const pan = createPanner(ctx, rand(-0.82, 0.82));
    pan.connect(masterGain);
    pan.connect(reverb.input);

    // Rising pitch chirp mimics tiny air bubbles popping in a stream
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const startF = rand(480, 1550);
    const dur = rand(0.035, 0.11);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * rand(1.35, 1.95), now + dur);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(rand(0.028, 0.085), now + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(g);
    g.connect(pan);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Occasional soft splash burst
    if (Math.random() < 0.45) {
      const sSrc = ctx.createBufferSource();
      sSrc.buffer = assets.pinkBuf;
      const sBPF = ctx.createBiquadFilter();
      sBPF.type = 'bandpass';
      sBPF.frequency.value = rand(1400, 3400);
      sBPF.Q.value = rand(1.8, 3.8);
      const sG = ctx.createGain();
      const sDur = rand(0.06, 0.22);
      sG.gain.setValueAtTime(0.0001, now);
      sG.gain.linearRampToValueAtTime(rand(0.08, 0.18), now + sDur * 0.2);
      sG.gain.exponentialRampToValueAtTime(0.0001, now + sDur);
      sSrc.connect(sBPF);
      sBPF.connect(sG);
      sG.connect(pan);
      sSrc.start(now, rand(0, 4.0), sDur + 0.04);
    }

    const id = setTimeout(() => {
      timers.delete(id);
      spawnBubble();
    }, Math.round(rand(45, 210)));
    timers.add(id);
  };

  spawnBubble();
  const secondStream = setTimeout(() => {
    timers.delete(secondStream);
    spawnBubble();
  }, 90);
  timers.add(secondStream);

  return {
    cleanup: () => {
      alive = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      const now = ctx.currentTime;
      for (const n of stopNodes) {
        try { n.stop(now + 1.2); } catch {}
      }
    },
  };
}

function buildWind(ctx, assets, masterGain) {
  const reverb = createReverbSend(ctx, assets.natureBuf, 0.3, masterGain);
  const stopNodes = [];
  const timers = new Set();
  let alive = true;

  // Low howling body
  const lowSrc = createLoopSource(ctx, assets.brownBuf, 0.1);
  const lowBPF = ctx.createBiquadFilter();
  lowBPF.type = 'bandpass';
  lowBPF.frequency.value = 260;
  lowBPF.Q.value = 1.6;
  const lowGain = ctx.createGain();
  lowGain.gain.value = 0.24;
  lowSrc.connect(lowBPF);
  lowBPF.connect(lowGain);
  lowGain.connect(masterGain);
  lowGain.connect(reverb.input);
  stopNodes.push(lowSrc);

  // Airy whistling upper wind layer
  const hiSrc = createLoopSource(ctx, assets.pinkBuf, 1.9);
  const hiBPF = ctx.createBiquadFilter();
  hiBPF.type = 'bandpass';
  hiBPF.frequency.value = 620;
  hiBPF.Q.value = 2.8;
  const hiGain = ctx.createGain();
  hiGain.gain.value = 0.16;
  const pan = createPanner(ctx, 0);
  hiSrc.connect(hiBPF);
  hiBPF.connect(hiGain);
  hiGain.connect(pan);
  pan.connect(masterGain);
  pan.connect(reverb.input);
  stopNodes.push(hiSrc);

  // Organic irregular gust swells (simultaneously modulating pitch, Q, gain, and stereo pan)
  const triggerGust = () => {
    if (!alive) return;
    const now = ctx.currentTime;
    const rise = rand(2.2, 5.0);
    const fall = rand(3.5, 6.8);
    const total = rise + fall;
    const strength = rand(0.55, 1.0);

    lowBPF.frequency.cancelScheduledValues(now);
    lowBPF.frequency.setValueAtTime(Math.max(120, lowBPF.frequency.value), now);
    lowBPF.frequency.linearRampToValueAtTime(rand(290, 490), now + rise);
    lowBPF.frequency.linearRampToValueAtTime(rand(150, 230), now + total);

    lowGain.gain.cancelScheduledValues(now);
    lowGain.gain.setValueAtTime(Math.max(0.05, lowGain.gain.value), now);
    lowGain.gain.linearRampToValueAtTime(0.46 * strength, now + rise);
    lowGain.gain.linearRampToValueAtTime(0.16, now + total);

    hiBPF.frequency.cancelScheduledValues(now);
    hiBPF.frequency.setValueAtTime(Math.max(320, hiBPF.frequency.value), now);
    hiBPF.frequency.linearRampToValueAtTime(rand(680, 1180), now + rise * 0.9);
    hiBPF.frequency.linearRampToValueAtTime(rand(360, 520), now + total);

    hiGain.gain.cancelScheduledValues(now);
    hiGain.gain.setValueAtTime(Math.max(0.04, hiGain.gain.value), now);
    hiGain.gain.linearRampToValueAtTime(0.32 * strength, now + rise);
    hiGain.gain.linearRampToValueAtTime(0.09, now + total);

    if (pan.pan) {
      pan.pan.cancelScheduledValues(now);
      pan.pan.setValueAtTime(pan.pan.value, now);
      pan.pan.linearRampToValueAtTime(rand(-0.55, 0.55), now + total * 0.8);
    }

    const id = setTimeout(() => {
      timers.delete(id);
      triggerGust();
    }, Math.round(total * 1000 * rand(0.78, 1.05)));
    timers.add(id);
  };

  triggerGust();

  return {
    cleanup: () => {
      alive = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      const now = ctx.currentTime;
      for (const n of stopNodes) {
        try { n.stop(now + 1.4); } catch {}
      }
    },
  };
}

function buildOcean(ctx, assets, masterGain) {
  const reverb = createReverbSend(ctx, assets.natureBuf, 0.25, masterGain);
  const stopNodes = [];
  const timers = new Set();
  let alive = true;

  // Deep distant ocean horizon rumble
  const bedSrc = createLoopSource(ctx, assets.brownBuf, 0.3);
  const bedLP = ctx.createBiquadFilter();
  bedLP.type = 'lowpass';
  bedLP.frequency.value = 185;
  const bedGain = ctx.createGain();
  bedGain.gain.value = 0.24;
  bedSrc.connect(bedLP);
  bedLP.connect(bedGain);
  bedGain.connect(masterGain);
  stopNodes.push(bedSrc);

  // Rolling wave cycle + foam + receding sand & shells
  const triggerWave = () => {
    if (!alive) return;
    const now = ctx.currentTime;
    const buildDur = rand(2.8, 4.2);
    const crashHold = rand(0.6, 1.2);
    const retreatDur = rand(3.6, 5.2);
    const totalDur = buildDur + crashHold + retreatDur;
    const strength = rand(0.72, 1.0);

    const wavePan = createPanner(ctx, rand(-0.28, 0.28));
    wavePan.connect(masterGain);
    wavePan.connect(reverb.input);

    // 1. Main rolling wave body
    const wSrc = ctx.createBufferSource();
    wSrc.buffer = assets.brownBuf;
    wSrc.loop = true;
    const wLP = ctx.createBiquadFilter();
    wLP.type = 'lowpass';
    wLP.frequency.setValueAtTime(190, now);
    wLP.frequency.exponentialRampToValueAtTime(1180 * strength, now + buildDur);
    wLP.frequency.exponentialRampToValueAtTime(220, now + totalDur);

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.0001, now);
    wGain.gain.linearRampToValueAtTime(0.54 * strength, now + buildDur);
    wGain.gain.linearRampToValueAtTime(0.42 * strength, now + buildDur + crashHold);
    wGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

    wSrc.connect(wLP);
    wLP.connect(wGain);
    wGain.connect(wavePan);
    wSrc.start(now, rand(0, 3.0), totalDur + 0.3);

    // 2. White surf foam hiss
    const fSrc = ctx.createBufferSource();
    fSrc.buffer = assets.pinkBuf;
    fSrc.loop = true;
    const fBPF = ctx.createBiquadFilter();
    fBPF.type = 'bandpass';
    fBPF.frequency.setValueAtTime(900, now + buildDur * 0.4);
    fBPF.frequency.linearRampToValueAtTime(2200, now + buildDur + 0.2);
    fBPF.frequency.linearRampToValueAtTime(1100, now + totalDur);
    fBPF.Q.value = 0.65;

    const fGain = ctx.createGain();
    fGain.gain.setValueAtTime(0.0001, now);
    fGain.gain.linearRampToValueAtTime(0.0001, now + buildDur * 0.45);
    fGain.gain.linearRampToValueAtTime(0.32 * strength, now + buildDur + 0.15);
    fGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

    fSrc.connect(fBPF);
    fBPF.connect(fGain);
    fGain.connect(wavePan);
    fSrc.start(now, rand(0, 3.0), totalDur + 0.3);

    // 3. Receding sand & shells washing back down the beach!
    const sandStart = now + buildDur + crashHold * 0.55;
    const sandDur = retreatDur * 0.92;
    const sandSrc = ctx.createBufferSource();
    sandSrc.buffer = assets.whiteBuf;
    sandSrc.loop = true;
    const sandBPF = ctx.createBiquadFilter();
    sandBPF.type = 'bandpass';
    sandBPF.frequency.setValueAtTime(3400, sandStart);
    sandBPF.frequency.exponentialRampToValueAtTime(5200, sandStart + sandDur * 0.4);
    sandBPF.frequency.exponentialRampToValueAtTime(2400, sandStart + sandDur);
    sandBPF.Q.value = 0.95;

    const sandGain = ctx.createGain();
    sandGain.gain.setValueAtTime(0.0001, sandStart);
    sandGain.gain.linearRampToValueAtTime(0.11 * strength, sandStart + sandDur * 0.25);
    sandGain.gain.exponentialRampToValueAtTime(0.0001, sandStart + sandDur);

    sandSrc.connect(sandBPF);
    sandBPF.connect(sandGain);
    sandGain.connect(wavePan);
    sandSrc.start(sandStart, rand(0, 2.0), sandDur + 0.2);

    // Granular tumbling pebbles / shells clicks as water drags them back
    const pebbleCount = Math.floor(rand(10, 18));
    for (let i = 0; i < pebbleCount; i += 1) {
      const tOffset = sandStart + rand(0.15, sandDur * 0.85);
      const pSrc = ctx.createBufferSource();
      pSrc.buffer = assets.whiteBuf;
      const pBPF = ctx.createBiquadFilter();
      pBPF.type = 'bandpass';
      pBPF.frequency.value = rand(2800, 6800);
      pBPF.Q.value = rand(3.5, 7.0);
      const pG = ctx.createGain();
      const pDur = rand(0.015, 0.055);
      pG.gain.setValueAtTime(0.0001, tOffset);
      pG.gain.linearRampToValueAtTime(rand(0.05, 0.14) * strength, tOffset + 0.004);
      pG.gain.exponentialRampToValueAtTime(0.0001, tOffset + pDur);
      const pPan = createPanner(ctx, rand(-0.75, 0.75));
      pSrc.connect(pBPF);
      pBPF.connect(pG);
      pG.connect(pPan);
      pPan.connect(masterGain);
      pSrc.start(tOffset, rand(0, 3.0), pDur + 0.02);
    }

    const id = setTimeout(() => {
      timers.delete(id);
      triggerWave();
    }, Math.round((totalDur - rand(1.1, 2.0)) * 1000));
    timers.add(id);
  };

  triggerWave();

  return {
    cleanup: () => {
      alive = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      const now = ctx.currentTime;
      for (const n of stopNodes) {
        try { n.stop(now + 1.4); } catch {}
      }
    },
  };
}

function buildNordic(ctx, assets, masterGain) {
  const reverb = createReverbSend(ctx, assets.templeBuf, 0.58, masterGain);
  const dry = ctx.createGain();
  dry.gain.value = 0.52;
  dry.connect(masterGain);

  const stopNodes = [];
  const timers = new Set();
  let alive = true;

  // 1. Deep Tagelharpa / bowed drone on D2 (73.42 Hz) & A2 (110.0 Hz)
  const droneLP = ctx.createBiquadFilter();
  droneLP.type = 'lowpass';
  droneLP.frequency.value = 310;
  droneLP.Q.value = 2.4;

  const droneShaper = ctx.createWaveShaper();
  droneShaper.curve = assets.warmCurve;

  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  droneGain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 2.8);

  droneLP.connect(droneShaper);
  droneShaper.connect(droneGain);
  droneGain.connect(dry);
  droneGain.connect(reverb.input);

  const droneVoices = [
    { f: 73.42, t: 'sawtooth', g: 0.42 }, // D2 deep bowed string
    { f: 73.78, t: 'sawtooth', g: 0.34 }, // slight chorus detune
    { f: 110.0, t: 'triangle', g: 0.28 }, // A2 open fifth
    { f: 146.83, t: 'sawtooth', g: 0.14 }, // D3 upper shimmer
  ];
  for (const v of droneVoices) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = v.t;
    o.frequency.value = v.f;
    g.gain.value = v.g;
    o.connect(g);
    g.connect(droneLP);
    o.start();
    stopNodes.push(o);
  }

  // Subtle slow bow-breathing modulation on drone cutoff
  const bowLFO = ctx.createOscillator();
  const bowAmt = ctx.createGain();
  bowLFO.type = 'sine';
  bowLFO.frequency.value = 0.095;
  bowAmt.gain.value = 95;
  bowLFO.connect(bowAmt);
  bowAmt.connect(droneLP.frequency);
  bowLFO.start();
  stopNodes.push(bowLFO);

  // Faint bow rosin friction texture
  const bowNoise = createLoopSource(ctx, assets.pinkBuf, 0.5);
  const bowBPF = ctx.createBiquadFilter();
  bowBPF.type = 'bandpass';
  bowBPF.frequency.value = 460;
  bowBPF.Q.value = 1.8;
  const bowNG = ctx.createGain();
  bowNG.gain.value = 0.032;
  bowNoise.connect(bowBPF);
  bowBPF.connect(bowNG);
  bowNG.connect(reverb.input);
  stopNodes.push(bowNoise);

  // 2. Slow ritual frame drum (Bodhrán heartbeat pulse)
  const triggerDrum = () => {
    if (!alive) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.24);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    osc.connect(g);
    g.connect(dry);
    g.connect(reverb.input);
    osc.start(now);
    osc.stop(now + 0.72);

    // Skin thump
    const skin = ctx.createBufferSource();
    skin.buffer = assets.brownBuf;
    const sLP = ctx.createBiquadFilter();
    sLP.type = 'lowpass';
    sLP.frequency.value = 320;
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.0001, now);
    sG.gain.linearRampToValueAtTime(0.18, now + 0.012);
    sG.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    skin.connect(sLP);
    sLP.connect(sG);
    sG.connect(dry);
    skin.start(now, rand(0, 3.0), 0.2);

    const id = setTimeout(() => {
      timers.delete(id);
      triggerDrum();
    }, Math.round(rand(2900, 3600)));
    timers.add(id);
  };

  // 3. Haunting D-Dorian Nordic Lyre / Bowed Melody
  const melody = [
    { f: 146.83, wait: 3800, dur: 5.5, type: 'lyre' }, // D3
    { f: 174.61, wait: 3200, dur: 4.8, type: 'lyre' }, // F3
    { f: 220.0, wait: 4600, dur: 6.5, type: 'horn' },  // A3 distant horn swell
    { f: 196.0, wait: 3400, dur: 5.0, type: 'lyre' },  // G3
    { f: 164.81, wait: 3600, dur: 5.2, type: 'lyre' }, // E3
    { f: 146.83, wait: 5200, dur: 7.0, type: 'horn' }, // D3 noble rest
    { f: 261.63, wait: 3400, dur: 5.4, type: 'lyre' }, // C4
    { f: 246.94, wait: 4000, dur: 5.6, type: 'lyre' }, // B3 (Dorian sixth!)
    { f: 220.0, wait: 4800, dur: 6.4, type: 'lyre' },  // A3
  ];

  let mIdx = 0;
  const playMelodyNote = () => {
    if (!alive) return;
    const step = melody[mIdx % melody.length];
    mIdx += 1;
    const now = ctx.currentTime;
    const pan = createPanner(ctx, rand(-0.35, 0.35));
    pan.connect(dry);
    pan.connect(reverb.input);

    if (step.type === 'horn') {
      // Distant soft Nordic bronze horn swell
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o2.type = 'triangle';
      o1.frequency.value = step.f;
      o2.frequency.value = step.f * 0.5;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, now);
      lp.frequency.linearRampToValueAtTime(680, now + 2.0);
      lp.frequency.exponentialRampToValueAtTime(220, now + step.dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 1.8);
      g.gain.exponentialRampToValueAtTime(0.0001, now + step.dur);
      o1.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      g.connect(pan);
      o1.start(now);
      o2.start(now);
      o1.stop(now + step.dur + 0.15);
      o2.stop(now + step.dur + 0.15);
    } else {
      // Warm plucked Nordic lyre string
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'triangle';
      o2.type = 'sawtooth';
      o1.frequency.value = step.f;
      o2.frequency.value = step.f * 2.002;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      lp.frequency.exponentialRampToValueAtTime(340, now + step.dur * 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, now + step.dur);
      const g2 = ctx.createGain();
      g2.gain.value = 0.25;
      o1.connect(lp);
      o2.connect(g2);
      g2.connect(lp);
      lp.connect(g);
      g.connect(pan);
      o1.start(now);
      o2.start(now);
      o1.stop(now + step.dur + 0.15);
      o2.stop(now + step.dur + 0.15);
    }

    const id = setTimeout(() => {
      timers.delete(id);
      playMelodyNote();
    }, Math.round(step.wait * rand(0.92, 1.1)));
    timers.add(id);
  };

  const dId = setTimeout(() => { timers.delete(dId); triggerDrum(); }, 600);
  const mId = setTimeout(() => { timers.delete(mId); playMelodyNote(); }, 1100);
  timers.add(dId);
  timers.add(mId);

  return {
    cleanup: () => {
      alive = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      const now = ctx.currentTime;
      for (const n of stopNodes) {
        try { n.stop(now + 1.5); } catch {}
      }
    },
  };
}

function buildForest(ctx, assets, masterGain) {
  const reverb = createReverbSend(ctx, assets.natureBuf, 0.42, masterGain);
  const stopNodes = [];
  const timers = new Set();
  let alive = true;

  // Quiet woodland floor
  const floorSrc = createLoopSource(ctx, assets.brownBuf, 0.8);
  const floorLP = ctx.createBiquadFilter();
  floorLP.type = 'lowpass';
  floorLP.frequency.value = 175;
  const floorGain = ctx.createGain();
  floorGain.gain.value = 0.14;
  floorSrc.connect(floorLP);
  floorLP.connect(floorGain);
  floorGain.connect(masterGain);
  stopNodes.push(floorSrc);

  // Soft canopy leaf rustle (stereo drifting pink noise)
  const leafSrc = createLoopSource(ctx, assets.pinkBuf, 0.9);
  const leafBPF = ctx.createBiquadFilter();
  leafBPF.type = 'bandpass';
  leafBPF.frequency.value = 1280;
  leafBPF.Q.value = 0.65;
  const leafGain = ctx.createGain();
  leafGain.gain.value = 0.16;
  const leafPan = createPanner(ctx, 0);
  leafSrc.connect(leafBPF);
  leafBPF.connect(leafGain);
  leafGain.connect(leafPan);
  leafPan.connect(masterGain);
  stopNodes.push(leafSrc);

  const breezeLFO = ctx.createOscillator();
  const breezeAmt = ctx.createGain();
  breezeLFO.type = 'sine';
  breezeLFO.frequency.value = 0.12;
  breezeAmt.gain.value = 0.085;
  breezeLFO.connect(breezeAmt);
  breezeAmt.connect(leafGain.gain);
  breezeLFO.start();
  stopNodes.push(breezeLFO);

  // Distant forest birdsong (3 gentle natural call patterns)
  const chirpNote = (dest, fStart, fEnd, tStart, dur, vol) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(fStart, tStart);
    o.frequency.exponentialRampToValueAtTime(fEnd, tStart + dur);
    g.gain.setValueAtTime(0.0001, tStart);
    g.gain.linearRampToValueAtTime(vol, tStart + dur * 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, tStart + dur);
    o.connect(g);
    g.connect(dest);
    o.start(tStart);
    o.stop(tStart + dur + 0.03);
  };

  const triggerBird = () => {
    if (!alive) return;
    const now = ctx.currentTime;
    const pan = createPanner(ctx, rand(-0.85, 0.85));
    pan.connect(reverb.input);
    const direct = ctx.createGain();
    direct.gain.value = 0.28;
    pan.connect(direct);
    direct.connect(masterGain);

    const species = Math.floor(Math.random() * 3);
    if (species === 0) {
      // Soft woodland double-chirp
      const base = rand(2100, 2900);
      chirpNote(pan, base, base * 1.18, now, 0.13, 0.06);
      chirpNote(pan, base * 1.05, base * 0.88, now + 0.22, 0.18, 0.055);
    } else if (species === 1) {
      // Gentle distant blackbird-like melodic phrase
      const base = rand(1550, 2100);
      chirpNote(pan, base, base * 1.24, now, 0.24, 0.052);
      chirpNote(pan, base * 1.32, base * 1.06, now + 0.34, 0.28, 0.048);
      chirpNote(pan, base * 0.96, base * 1.12, now + 0.72, 0.32, 0.042);
    } else {
      // Delicate high distant trill
      const base = rand(2800, 3600);
      for (let i = 0; i < 4; i += 1) {
        chirpNote(pan, base + i * 90, base * 0.92, now + i * 0.11, 0.075, 0.036);
      }
    }

    const id = setTimeout(() => {
      timers.delete(id);
      triggerBird();
    }, Math.round(rand(2800, 7200)));
    timers.add(id);
  };

  const firstBird = setTimeout(() => {
    timers.delete(firstBird);
    triggerBird();
  }, 900);
  timers.add(firstBird);

  return {
    cleanup: () => {
      alive = false;
      for (const id of timers) clearTimeout(id);
      timers.clear();
      const now = ctx.currentTime;
      for (const n of stopNodes) {
        try { n.stop(now + 1.2); } catch {}
      }
    },
  };
}

const BUILDERS = {
  bowls: buildBowls,
  storm: buildStorm,
  stream: buildStream,
  wind: buildWind,
  ocean: buildOcean,
  nordic: buildNordic,
  forest: buildForest,
};

/* =========================================================================
 * Public Soundscape Lifecycle Controls
 * ========================================================================= */

let activeEngine = null; // { id, bus, cleanup }
let currentVolume = 0.75;

function clampVol(v) {
  const num = Number(v);
  if (!Number.isFinite(num)) return 0.75;
  return Math.max(0, Math.min(1, num));
}

/**
 * Starts (or smoothly crossfades into) the selected soundscape.
 * @param {string} id
 * @param {number} volume 0..1
 */
export function startSoundscape(id, volume = currentVolume) {
  currentVolume = clampVol(volume);
  if (!id || id === 'none' || !BUILDERS[id]) {
    stopSoundscape();
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  // Already playing this exact soundscape — just update volume smoothly
  if (activeEngine && activeEngine.id === id) {
    setSoundscapeVolume(currentVolume);
    return;
  }

  // Smoothly crossfade out any previous soundscape
  if (activeEngine) {
    stopSoundscape(false);
  }

  const assets = getAssets(ctx);
  const bus = createMasterBus(ctx, 0.0001);
  const instance = BUILDERS[id](ctx, assets, bus.gain);

  const now = ctx.currentTime;
  const target = Math.max(0.0001, currentVolume);
  bus.gain.gain.setValueAtTime(0.0001, now);
  bus.gain.gain.linearRampToValueAtTime(target, now + 1.4);

  activeEngine = { id, bus, cleanup: instance.cleanup };
}

/**
 * Smoothly updates volume of the currently playing soundscape.
 * @param {number} volume 0..1
 */
export function setSoundscapeVolume(volume) {
  currentVolume = clampVol(volume);
  if (!activeEngine || !audioCtx) return;
  const now = audioCtx.currentTime;
  try {
    activeEngine.bus.gain.gain.cancelScheduledValues(now);
    activeEngine.bus.gain.gain.setTargetAtTime(Math.max(0.0001, currentVolume), now, 0.08);
  } catch {}
}

/**
 * Smoothly fades out and stops the active soundscape.
 * @param {boolean} immediate
 */
export function stopSoundscape(immediate = false) {
  const prev = activeEngine;
  activeEngine = null;
  if (!prev || !audioCtx) return;

  const fade = immediate ? 0.14 : 1.25;
  const now = audioCtx.currentTime;
  try {
    prev.bus.gain.gain.cancelScheduledValues(now);
    prev.bus.gain.gain.setValueAtTime(Math.max(0.0001, prev.bus.gain.gain.value), now);
    prev.bus.gain.gain.exponentialRampToValueAtTime(0.0001, now + fade);
  } catch {}

  try {
    prev.cleanup();
  } catch {}

  setTimeout(() => {
    try {
      prev.bus.comp.disconnect();
      prev.bus.gain.disconnect();
    } catch {}
  }, (fade + 0.4) * 1000);
}

/**
 * Unlocks AudioContext silently on first user interaction (important for iOS Safari).
 */
export function unlockAudio() {
  getAudioContext();
}

// Backwards-compatible aliases
export const startSingingBowls = (volume) => startSoundscape('bowls', volume);
export const stopSingingBowls = stopSoundscape;
export const previewSingingBowls = (volume) => startSoundscape('bowls', volume);
