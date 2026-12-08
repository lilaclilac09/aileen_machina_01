/**
 * Synthesized Berlin Photoautomat booth soundscape & mechanical foley (Web Audio API, zero external assets).
 * Safe to instantiate in SSR/headless environments; audio starts lazily on user gesture.
 */

export type BoothAmbienceMode = 'off' | 'street' | 'cabin';

export type BoothSoundEngine = {
  isEnabled: () => boolean;
  setEnabled: (enabled: boolean) => void;
  setAmbience: (mode: BoothAmbienceMode) => void;
  unlock: () => void;
  playCurtain: () => void;
  playSwipe: () => void;
  playTick: (beat: number) => void;
  playFlash: () => void;
  playCatLock: () => void;
  playDevelop: () => void;
  playStripDrop: () => void;
  dispose: () => void;
};

function createNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  // Pink-ish noise via simple 3-stage filter so booth air sounds warm rather than harsh
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    channel[i] = (b0 + b1 + b2 + white * 0.04) * 0.35;
  }
  return buffer;
}

export function createBoothSound(): BoothSoundEngine {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let ambGain: GainNode | null = null;
  let ambFilter: BiquadFilterNode | null = null;
  let humGain: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let noiseSrc: AudioBufferSourceNode | null = null;
  let humOsc: OscillatorNode | null = null;
  let humOsc2: OscillatorNode | null = null;
  let enabled = true;
  let mode: BoothAmbienceMode = 'off';
  let disposed = false;

  function ensureContext(): AudioContext | null {
    if (disposed || typeof window === 'undefined') return null;
    if (ctx) return ctx;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.gain.value = enabled ? 0.85 : 0;
      master.connect(ctx.destination);

      noiseBuf = createNoiseBuffer(ctx, 3);

      // Continuous booth air / Berlin street ambience
      noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      ambFilter = ctx.createBiquadFilter();
      ambFilter.type = 'lowpass';
      ambFilter.frequency.value = 340;
      ambFilter.Q.value = 0.7;

      ambGain = ctx.createGain();
      ambGain.gain.value = 0;

      noiseSrc.connect(ambFilter);
      ambFilter.connect(ambGain);
      ambGain.connect(master);
      noiseSrc.start();

      // Gentle 50 Hz European fluorescent / transformer booth hum + subtle 100 Hz harmonic
      humGain = ctx.createGain();
      humGain.gain.value = 0;

      humOsc = ctx.createOscillator();
      humOsc.type = 'sine';
      humOsc.frequency.value = 50;

      humOsc2 = ctx.createOscillator();
      humOsc2.type = 'triangle';
      humOsc2.frequency.value = 100;
      const h2Gain = ctx.createGain();
      h2Gain.gain.value = 0.25;

      humOsc.connect(humGain);
      humOsc2.connect(h2Gain);
      h2Gain.connect(humGain);
      humGain.connect(master);
      humOsc.start();
      humOsc2.start();

      applyAmbience(mode);
      return ctx;
    } catch {
      return null;
    }
  }

  function applyAmbience(next: BoothAmbienceMode) {
    mode = next;
    if (!ctx || !ambGain || !ambFilter || !humGain) return;
    const now = ctx.currentTime;
    if (next === 'off') {
      ambGain.gain.setTargetAtTime(0, now, 0.18);
      humGain.gain.setTargetAtTime(0, now, 0.18);
    } else if (next === 'street') {
      ambFilter.frequency.setTargetAtTime(420, now, 0.25);
      ambGain.gain.setTargetAtTime(0.065, now, 0.25);
      humGain.gain.setTargetAtTime(0.014, now, 0.25);
    } else {
      // Inside the velvet curtain: warmer, closer cabin hum
      ambFilter.frequency.setTargetAtTime(260, now, 0.25);
      ambGain.gain.setTargetAtTime(0.048, now, 0.25);
      humGain.gain.setTargetAtTime(0.026, now, 0.25);
    }
  }

  function unlock() {
    const audio = ensureContext();
    if (!audio) return;
    if (audio.state === 'suspended') {
      void audio.resume().catch(() => {});
    }
  }

  function setEnabled(next: boolean) {
    enabled = next;
    if (next) unlock();
    if (ctx && master) {
      master.gain.setTargetAtTime(enabled ? 0.85 : 0, ctx.currentTime, 0.05);
    }
  }

  function setAmbience(next: BoothAmbienceMode) {
    mode = next;
    if (ctx) applyAmbience(next);
  }

  function playCurtain() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio || !master || !noiseBuf) return;
    unlock();
    const now = audio.currentTime;
    const src = audio.createBufferSource();
    src.buffer = noiseBuf;
    const bp = audio.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(360, now);
    bp.frequency.exponentialRampToValueAtTime(920, now + 0.28);
    bp.Q.value = 1.4;
    const g = audio.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.07);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.36);
  }

  function playSwipe() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio || !master) return;
    unlock();
    const now = audio.currentTime;
    // Crisp card-slide / coin clink
    const osc = audio.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(1760, now + 0.06);
    const g = audio.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function playTick(beat: number) {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio || !master) return;
    unlock();
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(beat === 1 ? 740 : 540, now);
    const g = audio.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playFlash() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio || !master || !noiseBuf) return;
    unlock();
    const now = audio.currentTime;

    // 1. Mechanical shutter snap + xenon pop
    const burst = audio.createBufferSource();
    burst.buffer = noiseBuf;
    const hp = audio.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const ng = audio.createGain();
    ng.gain.setValueAtTime(0.26, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    burst.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    burst.start(now);
    burst.stop(now + 0.095);

    // 2. Classic analog flash capacitor recharge whine (soft, short)
    const whine = audio.createOscillator();
    whine.type = 'sine';
    whine.frequency.setValueAtTime(1500, now + 0.06);
    whine.frequency.exponentialRampToValueAtTime(4100, now + 0.78);
    const wg = audio.createGain();
    wg.gain.setValueAtTime(0.0005, now + 0.06);
    wg.gain.linearRampToValueAtTime(0.018, now + 0.22);
    wg.gain.exponentialRampToValueAtTime(0.0005, now + 0.82);
    whine.connect(wg);
    wg.connect(master);
    whine.start(now + 0.06);
    whine.stop(now + 0.85);
  }

  function playCatLock() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio || !master) return;
    unlock();
    const now = audio.currentTime;
    [880, 1320].forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = audio.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      const g = audio.createGain();
      g.gain.setValueAtTime(0.07, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.08);
      osc.connect(g);
      g.connect(master!);
      osc.start(start);
      osc.stop(start + 0.09);
    });
  }

  function playDevelop() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio || !master) return;
    unlock();
    const now = audio.currentTime;
    // Soft darkroom motor whir
    const osc = audio.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(84, now);
    const lp = audio.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 210;
    const g = audio.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.04, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    osc.connect(lp);
    lp.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  function playStripDrop() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio || !master) return;
    unlock();
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.12);
    const g = audio.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function dispose() {
    disposed = true;
    try {
      noiseSrc?.stop();
      humOsc?.stop();
      humOsc2?.stop();
      if (ctx && ctx.state !== 'closed') void ctx.close();
    } catch {
      /* ignore teardown errors */
    }
    ctx = null;
  }

  return {
    isEnabled: () => enabled,
    setEnabled,
    setAmbience,
    unlock,
    playCurtain,
    playSwipe,
    playTick,
    playFlash,
    playCatLock,
    playDevelop,
    playStripDrop,
    dispose,
  };
}
