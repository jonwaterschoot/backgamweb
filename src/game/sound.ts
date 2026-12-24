interface WoodImpactOptions {
  pitch?: number;
  endPitch?: number;
  dur?: number;
  vol?: number;
  clickFreq?: number;
  clickVol?: number;
  pan?: number;
}

class WoodenSoundEngine {
  enabled = true;
  volume = 0.85;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? this.volume * 1.5 : 0;
        this.masterGain.connect(comp);
        comp.connect(this.ctx.destination);

        const len = Math.floor(this.ctx.sampleRate * 0.18);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.syncGain();
    } catch {
      // Ignore Web Audio restriction errors before user gesture
    }
  }

  setConfig(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    this.syncGain();
  }

  syncGain() {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.volume * 1.5 : 0,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  private connectWithPan(node: AudioNode, panVal = 0) {
    if (!this.ctx || !this.masterGain) return;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.8, Math.min(0.8, panVal));
      node.connect(panner);
      panner.connect(this.masterGain);
    } else {
      node.connect(this.masterGain);
    }
  }

  private woodImpact(time: number, opts: WoodImpactOptions) {
    if (!this.enabled || !this.ctx || !this.masterGain || this.volume <= 0.001) return;
    const c = this.ctx;
    const pitch = opts.pitch ?? 240;
    const endPitch = opts.endPitch ?? 92;
    const dur = opts.dur ?? 0.065;
    const vol = opts.vol ?? 0.45;
    const clickFreq = opts.clickFreq ?? 1800;
    const clickVol = opts.clickVol ?? 0.35;
    const pan = opts.pan ?? 0;

    // 1. Hollow hardwood body resonance
    const osc = c.createOscillator();
    const og = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endPitch), time + dur);
    og.gain.setValueAtTime(0.001, time);
    og.gain.linearRampToValueAtTime(vol, time + 0.002);
    og.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(og);
    this.connectWithPan(og, pan);
    osc.start(time);
    osc.stop(time + dur + 0.01);

    // 2. Warm maple board thump
    const sub = c.createOscillator();
    const sg = c.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(pitch * 0.48, time);
    sub.frequency.exponentialRampToValueAtTime(48, time + dur * 0.8);
    sg.gain.setValueAtTime(vol * 0.5, time);
    sg.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.85);
    sub.connect(sg);
    this.connectWithPan(sg, pan);
    sub.start(time);
    sub.stop(time + dur + 0.01);

    // 3. Sharp wooden transient click
    if (this.noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = clickFreq;
      filter.Q.value = 2.6;
      const ng = c.createGain();
      ng.gain.setValueAtTime(clickVol, time);
      ng.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
      src.connect(filter);
      filter.connect(ng);
      this.connectWithPan(ng, pan);
      src.start(time, Math.random() * 0.04, 0.025);
    }
  }

  playDiceRoll(panCenter = 0) {
    this.unlock();
    if (!this.enabled || !this.ctx || this.volume <= 0.001) return;
    const t = this.ctx.currentTime;

    // Initial brief rattle in dice cup (2-3 quick irregular taps)
    const rattleCount = 2 + Math.floor(Math.random() * 2);
    let cursor = 0;
    for (let r = 0; r < rattleCount; r++) {
      this.woodImpact(t + cursor, {
        pitch: 670 + Math.random() * 230,
        endPitch: 230 + Math.random() * 85,
        dur: 0.022,
        vol: 0.24 + Math.random() * 0.1,
        clickFreq: 2450 + Math.random() * 750,
        clickVol: 0.28,
        pan: panCenter + (Math.random() - 0.5) * 0.3,
      });
      cursor += 0.023 + Math.random() * 0.018;
    }

    // Organic decelerating trickling bounces on wood
    const bounces = 6 + Math.floor(Math.random() * 3);
    let dt = 0.041 + Math.random() * 0.019;
    cursor += 0.024;
    for (let i = 0; i < bounces; i++) {
      const progress = i / (bounces - 1);
      const vol = (0.44 - progress * 0.28) * (0.85 + Math.random() * 0.3);
      const p = 510 + (i % 2) * 145 + (Math.random() - 0.5) * 175;
      this.woodImpact(t + cursor, {
        pitch: p,
        endPitch: p * (0.34 + Math.random() * 0.12),
        dur: 0.028 + progress * 0.012,
        vol,
        clickFreq: 2100 + Math.random() * 900,
        clickVol: vol * 0.92,
        pan: panCenter + (Math.random() - 0.5) * 0.45,
      });
      cursor += dt * (0.84 + Math.random() * 0.46);
      dt *= 1.18 + Math.random() * 0.22;
    }
  }

  playPickup() {
    this.unlock();
    if (!this.enabled || !this.ctx || this.volume <= 0.001) return;
    const p = 320 + (Math.random() - 0.5) * 45;
    this.woodImpact(this.ctx.currentTime, {
      pitch: p,
      endPitch: p * 0.55,
      dur: 0.028,
      vol: 0.24,
      clickFreq: 1450,
      clickVol: 0.16,
    });
  }

  playClack(isHit = false) {
    this.unlock();
    if (!this.enabled || !this.ctx || this.volume <= 0.001) return;
    const t = this.ctx.currentTime;
    const p = 235 + (Math.random() - 0.5) * 35;
    this.woodImpact(t, {
      pitch: p,
      endPitch: 86 + Math.random() * 14,
      dur: 0.068,
      vol: 0.58,
      clickFreq: 1900 + Math.random() * 350,
      clickVol: 0.44,
    });
    if (isHit) {
      this.woodImpact(t + 0.044 + Math.random() * 0.012, {
        pitch: 395 + Math.random() * 55,
        endPitch: 125,
        dur: 0.056,
        vol: 0.54,
        clickFreq: 2550,
        clickVol: 0.46,
      });
    }
  }

  playBearOff() {
    this.unlock();
    if (!this.enabled || !this.ctx || this.volume <= 0.001) return;
    const p = 300 + (Math.random() - 0.5) * 30;
    this.woodImpact(this.ctx.currentTime, {
      pitch: p,
      endPitch: 145,
      dur: 0.055,
      vol: 0.44,
      clickFreq: 1700,
      clickVol: 0.32,
    });
  }

  playBlocked() {
    this.unlock();
    if (!this.enabled || !this.ctx || this.volume <= 0.001) return;
    this.woodImpact(this.ctx.currentTime, {
      pitch: 140,
      endPitch: 70,
      dur: 0.09,
      vol: 0.36,
      clickFreq: 750,
      clickVol: 0.16,
    });
  }

  playCube() {
    this.unlock();
    if (!this.enabled || !this.ctx || this.volume <= 0.001) return;
    const t = this.ctx.currentTime;
    this.woodImpact(t, {
      pitch: 290,
      endPitch: 120,
      dur: 0.06,
      vol: 0.5,
      clickFreq: 2100,
      clickVol: 0.38,
      pan: -0.45,
    });
    this.woodImpact(t + 0.075, {
      pitch: 380,
      endPitch: 170,
      dur: 0.05,
      vol: 0.38,
      clickFreq: 2300,
      clickVol: 0.3,
      pan: -0.45,
    });
  }

  playChime(win: boolean) {
    this.unlock();
    if (!this.enabled || !this.ctx || !this.masterGain || this.volume <= 0.001) return;
    const t = this.ctx.currentTime;
    const notes = win ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 329.63, 261.63];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.11);
      gain.gain.setValueAtTime(0.001, t + i * 0.11);
      gain.gain.linearRampToValueAtTime(0.28, t + i * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.4);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.42);
    });
  }
}

export const soundFX = new WoodenSoundEngine();
