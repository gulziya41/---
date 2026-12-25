import { AudioTrack, SoundLayerId } from '../types/meditation';

/**
 * Procedural Web Audio API soundscape, singing bowl & meditation track player.
 * Synthesizes soothing nature textures and harmonic compositions directly in-browser.
 */
class MeditationSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private layerGains: Partial<Record<SoundLayerId, GainNode>> = {};
  private isMuted = false;
  private levels: Record<SoundLayerId, number> = {
    rain: 0,
    stream: 0,
    wind: 0,
    drone: 0,
    hearth: 0,
  };
  private lfoInterval: number | null = null;

  // Dedicated Audio Player state
  private trackMasterGain: GainNode | null = null;
  private trackOscillators: OscillatorNode[] = [];
  private trackNoiseSource: AudioBufferSourceNode | null = null;
  private trackVolume = 0.72;
  private trackChimeInterval: number | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.trackMasterGain = this.ctx.createGain();
      this.trackMasterGain.gain.value = 0;
      this.trackMasterGain.connect(this.ctx.destination);

      this.buildGraph();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    seconds = 4,
    type: 'pink' | 'brown' | 'white' = 'pink'
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const output = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.2;
      }
      return buffer;
    }

    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private buildGraph(): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;

    const pinkBuffer = this.createNoiseBuffer(ctx, 5, 'pink');
    const brownBuffer = this.createNoiseBuffer(ctx, 5, 'brown');

    // 1. Rain
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.55;
    const rainGain = ctx.createGain();
    rainGain.gain.value = this.levels.rain * 0.45;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(this.masterGain);
    rainSrc.start();
    this.layerGains.rain = rainGain;

    // 2. Alpine Stream
    const streamSrc = ctx.createBufferSource();
    streamSrc.buffer = brownBuffer;
    streamSrc.loop = true;
    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 540;
    streamFilter.Q.value = 1.1;
    const streamLfo = ctx.createOscillator();
    streamLfo.frequency.value = 0.22;
    const streamLfoGain = ctx.createGain();
    streamLfoGain.gain.value = 160;
    streamLfo.connect(streamLfoGain);
    streamLfoGain.connect(streamFilter.frequency);
    const streamGain = ctx.createGain();
    streamGain.gain.value = this.levels.stream * 0.48;
    streamSrc.connect(streamFilter);
    streamFilter.connect(streamGain);
    streamGain.connect(this.masterGain);
    streamSrc.start();
    streamLfo.start();
    this.layerGains.stream = streamGain;

    // 3. Pine Canopy Wind
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pinkBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 380;
    windFilter.Q.value = 2.4;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.085;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 210;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    const windGain = ctx.createGain();
    windGain.gain.value = this.levels.wind * 0.42;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.masterGain);
    windSrc.start();
    windLfo.start();
    this.layerGains.wind = windGain;

    // 4. 432 Hz Harmonic Drone
    const droneGain = ctx.createGain();
    droneGain.gain.value = this.levels.drone * 0.16;
    const freqs = [108, 216, 324, 432];
    const weights = [0.45, 0.3, 0.12, 0.1];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = weights[idx];
      osc.connect(g);
      g.connect(droneGain);
      osc.start();
    });
    droneGain.connect(this.masterGain);
    this.layerGains.drone = droneGain;

    // 5. Evening Hearth
    const hearthSrc = ctx.createBufferSource();
    hearthSrc.buffer = brownBuffer;
    hearthSrc.loop = true;
    const hearthFilter = ctx.createBiquadFilter();
    hearthFilter.type = 'lowpass';
    hearthFilter.frequency.value = 220;
    const hearthGain = ctx.createGain();
    hearthGain.gain.value = this.levels.hearth * 0.55;
    hearthSrc.connect(hearthFilter);
    hearthFilter.connect(hearthGain);
    hearthGain.connect(this.masterGain);
    hearthSrc.start();
    this.layerGains.hearth = hearthGain;

    if (this.lfoInterval === null) {
      this.lfoInterval = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || this.isMuted) return;
        const level = this.levels.hearth;
        if (level <= 0.05 || Math.random() > 0.45) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(900 + Math.random() * 1400, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);
        clickGain.gain.setValueAtTime(0.0001, now);
        clickGain.gain.linearRampToValueAtTime(level * 0.06 * Math.random(), now + 0.004);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        osc.connect(clickGain);
        clickGain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.04);
      }, 280);
    }
  }

  public startTrack(track: AudioTrack): void {
    const ctx = this.ensureContext();
    this.stopTrackInternal(false);

    if (!this.trackMasterGain) return;
    const now = ctx.currentTime;

    // Build harmonic pad tailored to track
    track.harmonicRatios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(track.baseFreq * ratio, now);

      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.12 : 0.04 / (idx + 1);

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07 + idx * 0.03;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);

      osc.connect(g);
      g.connect(this.trackMasterGain!);
      osc.start(now);
      lfo.start(now);
      this.trackOscillators.push(osc, lfo);
    });

    // Subtle organic ambient bed matching track
    const bedBuffer = this.createNoiseBuffer(ctx, 4, track.ambientBed === 'hearth' || track.ambientBed === 'stream' ? 'brown' : 'pink');
    const bedSrc = ctx.createBufferSource();
    bedSrc.buffer = bedBuffer;
    bedSrc.loop = true;
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = track.ambientBed === 'hearth' ? 'lowpass' : 'bandpass';
    bedFilter.frequency.value =
      track.ambientBed === 'rain' ? 1200 : track.ambientBed === 'stream' ? 520 : track.ambientBed === 'wind' ? 390 : 210;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.18;

    bedSrc.connect(bedFilter);
    bedFilter.connect(bedGain);
    bedGain.connect(this.trackMasterGain);
    bedSrc.start(now);
    this.trackNoiseSource = bedSrc;

    this.trackMasterGain.gain.setTargetAtTime(this.trackVolume, now, 0.35);

    // Gentle periodic singing chime every 12 seconds
    if (this.trackChimeInterval !== null) {
      window.clearInterval(this.trackChimeInterval);
    }
    this.playTrackPulse(track.baseFreq * 2);
    this.trackChimeInterval = window.setInterval(() => {
      this.playTrackPulse(track.baseFreq * (Math.random() > 0.5 ? 2 : 3));
    }, 12000);
  }

  private playTrackPulse(freq: number): void {
    if (!this.ctx || !this.trackMasterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    osc.connect(g);
    g.connect(this.trackMasterGain);
    osc.start(now);
    osc.stop(now + 3.3);
  }

  private stopTrackInternal(fadeOut = true): void {
    if (this.trackChimeInterval !== null) {
      window.clearInterval(this.trackChimeInterval);
      this.trackChimeInterval = null;
    }

    if (this.ctx && this.trackMasterGain && fadeOut) {
      this.trackMasterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18);
    }

    const oscs = this.trackOscillators;
    this.trackOscillators = [];
    const noise = this.trackNoiseSource;
    this.trackNoiseSource = null;

    window.setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // already stopped
        }
      });
      if (noise) {
        try {
          noise.stop();
          noise.disconnect();
        } catch {
          // already stopped
        }
      }
    }, fadeOut ? 220 : 0);
  }

  public stopTrack(): void {
    this.stopTrackInternal(true);
  }

  public setTrackVolume(value: number): void {
    this.trackVolume = Math.max(0, Math.min(1, value));
    if (!this.ctx || !this.trackMasterGain) return;
    if (this.trackOscillators.length > 0) {
      this.trackMasterGain.gain.setTargetAtTime(this.trackVolume, this.ctx.currentTime, 0.1);
    }
  }

  public setLayerLevel(layer: SoundLayerId, value: number): void {
    const clamped = Math.max(0, Math.min(1, value));
    this.levels[layer] = clamped;

    const hasAnyActive = Object.values(this.levels).some((v) => v > 0.01);
    if (!this.ctx && !hasAnyActive) return;

    const ctx = this.ensureContext();
    const gainNode = this.layerGains[layer];
    if (!gainNode) return;

    const scaleMap: Record<SoundLayerId, number> = {
      rain: 0.45,
      stream: 0.48,
      wind: 0.42,
      drone: 0.16,
      hearth: 0.55,
    };

    gainNode.gain.setTargetAtTime(clamped * scaleMap[layer], ctx.currentTime, 0.12);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.1);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public playSingingBowl(volume = 0.25): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;

    const partials = [
      { freq: 432, amp: 0.55, decay: 4.4 },
      { freq: 864, amp: 0.22, decay: 3.1 },
      { freq: 1298, amp: 0.12, decay: 2.2 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp * volume, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    });
  }

  public playSoftCue(type: 'inhale' | 'exhale' | 'hold'): void {
    const ctx = this.ensureContext();
    if (!this.masterGain || this.isMuted) return;
    const now = ctx.currentTime;

    const freq = type === 'inhale' ? 528 : type === 'hold' ? 432 : 396;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.8);
  }
}

export const soundEngine = new MeditationSoundEngine();
