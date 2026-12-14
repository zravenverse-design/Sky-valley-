/**
 * A tiny procedural soundscape: no external audio files, all synthesized.
 * Warm pentatonic plucks for the guqin-like score and short sword/footwork cues.
 */
export class Soundscape {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientStarted = false;
  private timer: number | null = null;
  private noteIndex = 0;
  private scale = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25];
  private musicVolume = 0.34;
  private sfxVolume = 0.5;
  private enabled = true;

  private ensure() {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      this.music = this.ctx.createGain();
      this.music.gain.value = this.musicVolume;
      this.music.connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxVolume;
      this.sfxBus.connect(this.master);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  start() {
    if (this.ambientStarted || !this.enabled) return;
    const ctx = this.ensure();
    if (!ctx || !this.music) return;
    this.ambientStarted = true;

    // Low valley drone.
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.045;
    droneGain.connect(this.music);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 440;
    filter.Q.value = 0.7;
    filter.connect(droneGain);
    [73.42, 110, 146.83].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 1 ? "triangle" : "sine";
      osc.frequency.value = freq;
      osc.detune.value = i * 4 - 4;
      const gain = ctx.createGain();
      gain.gain.value = i === 0 ? 0.26 : 0.1;
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
    });

    // Soft moving wind.
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 700;
    windFilter.Q.value = 0.45;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.08;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.07;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 0.045;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windGain.gain);
    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.music);
    noise.start();
    windLfo.start();

    const pluck = () => {
      if (!this.ambientStarted) return;
      const context = this.ensure();
      if (!context || !this.music) return;
      const notes = [0, 2, 3, 4, 5, 7, 8, 9];
      const idx = notes[Math.floor(Math.random() * notes.length)];
      const freq = this.scale[idx];
      const now = context.currentTime;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq * (Math.random() > 0.7 ? 2 : 1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.13, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      const lp = context.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2200;
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.music);
      osc.start(now);
      osc.stop(now + 3.5);
      if (this.noteIndex % 4 === 1) {
        const harmonic = context.createOscillator();
        const hg = context.createGain();
        harmonic.type = "sine";
        harmonic.frequency.value = freq * 2;
        hg.gain.setValueAtTime(0.0001, now + 0.09);
        hg.gain.exponentialRampToValueAtTime(0.035, now + 0.13);
        hg.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
        harmonic.connect(hg);
        hg.connect(this.music);
        harmonic.start(now + 0.09);
        harmonic.stop(now + 2.4);
      }
      this.noteIndex += 1;
      const wait = 1800 + Math.random() * 3200;
      this.timer = window.setTimeout(pluck, wait);
    };
    this.timer = window.setTimeout(pluck, 900);
  }

  stop() {
    this.ambientStarted = false;
    if (this.timer) window.clearTimeout(this.timer);
    this.timer = null;
    if (this.ctx) {
      void this.ctx.suspend();
    }
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) {
      if (this.timer) window.clearTimeout(this.timer);
      this.timer = null;
      this.ambientStarted = false;
      if (this.ctx) void this.ctx.suspend();
    } else {
      this.start();
      if (this.ctx) void this.ctx.resume();
    }
  }

  setMusicVolume(value: number) {
    this.musicVolume = value;
    if (this.music && this.ctx) this.music.gain.setTargetAtTime(value, this.ctx.currentTime, 0.1);
  }

  setSfxVolume(value: number) {
    this.sfxVolume = value;
    if (this.sfxBus && this.ctx) this.sfxBus.gain.setTargetAtTime(value, this.ctx.currentTime, 0.1);
  }

  sfx(kind: string) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx || !this.sfxBus) return;
    const now = ctx.currentTime;
    const tone = (freq: number, duration: number, type: OscillatorType = "sine", volume = 0.14, slideTo?: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxBus!);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    };
    const whoosh = (duration: number, freq = 900, volume = 0.12) => {
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const d = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq;
      filter.Q.value = 0.9;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus!);
      src.start(now);
    };
    switch (kind) {
      case "slash":
        whoosh(0.18, 1300, 0.15);
        tone(430, 0.12, "triangle", 0.06, 210);
        break;
      case "slashHeavy":
        whoosh(0.3, 700, 0.2);
        tone(200, 0.22, "triangle", 0.1, 90);
        break;
      case "hit":
        tone(120, 0.09, "square", 0.08, 55);
        whoosh(0.07, 2400, 0.08);
        break;
      case "hurt":
        tone(190, 0.22, "sawtooth", 0.07, 70);
        break;
      case "dash":
        whoosh(0.22, 1900, 0.13);
        break;
      case "gale":
        whoosh(0.5, 900, 0.17);
        tone(320, 0.4, "sine", 0.06, 140);
        break;
      case "petals":
        [523.25, 659.26, 783.99].forEach((f, i) => window.setTimeout(() => tone(f, 0.9, "sine", 0.055), i * 70));
        break;
      case "ultimate":
        whoosh(0.7, 500, 0.24);
        [146.83, 220, 293.66, 440].forEach((f, i) => window.setTimeout(() => tone(f, 1.6, "triangle", 0.08), i * 90));
        break;
      case "reward":
        [523.25, 659.26, 783.99].forEach((f, i) => window.setTimeout(() => tone(f, 0.55, "triangle", 0.055), i * 80));
        break;
      case "pickup":
        tone(740, 0.25, "triangle", 0.07, 980);
        window.setTimeout(() => tone(980, 0.3, "sine", 0.05), 100);
        break;
      case "wisp":
        [659, 880, 1046].forEach((f, i) => window.setTimeout(() => tone(f, 0.7, "sine", 0.04), i * 100));
        break;
      case "waypoint":
        [392, 523.25, 659.25, 783.99].forEach((f, i) => window.setTimeout(() => tone(f, 1.2, "sine", 0.05), i * 110));
        break;
      case "boss":
        tone(73.42, 1.8, "sawtooth", 0.1);
        [220, 196, 164.81].forEach((f, i) => window.setTimeout(() => tone(f, 0.9, "triangle", 0.08), i * 220));
        break;
      case "toast":
        tone(880, 0.13, "sine", 0.035);
        break;
      default:
        break;
    }
  }
}
