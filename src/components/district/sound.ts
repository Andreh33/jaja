import type { Time } from './street';
import { randomSequence } from './street';

// All audio is made locally. The listener stays on the pavement and the traffic crosses the stereo field.
export type SoundCue = 'cat' | 'courier' | 'photo' | 'action' | 'navigate' | 'enter' | 'map' | 'horn' | 'screen';

export class StreetSound {
  private readonly ctx: AudioContext;
  private readonly bus: GainNode;
  private readonly fog: GainNode;
  private readonly shower: GainNode;
  private readonly traffic: GainNode;
  private readonly trafficPan: StereoPannerNode;
  private readonly engine: OscillatorNode;
  private readonly shuffle = randomSequence(8291);
  private running = false;
  private lastTick = -1;
  private nextBird = 5;
  private lastNav = -1;
  private lastBeep = -1;
  private flashed = false;
  private prevAudioTime = 0;
  private static readonly scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.26];

  constructor() {
    const ctx = (this.ctx = new AudioContext());
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -17;
    limiter.knee.value = 12;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.012;
    limiter.release.value = 0.31;
    limiter.connect(ctx.destination);
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(limiter);
    this.fog = ctx.createGain();
    this.fog.gain.value = 0.18;
    this.fog.connect(this.bus);

    const tape = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3.436), ctx.sampleRate);
    const wave = tape.getChannelData(0);
    for (let i = 0; i < wave.length; i++) wave[i] = this.shuffle() * 2 - 1;
    const wind = (level: number, cutoff: number, pan: number, destination: AudioNode) => {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain(),
        filter = ctx.createBiquadFilter(),
        position = ctx.createStereoPanner();
      source.buffer = tape;
      source.loop = true;
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      filter.Q.value = 0.243;
      gain.gain.value = level;
      position.pan.value = pan;
      source.connect(filter).connect(gain).connect(position).connect(destination);
      source.start(0, this.shuffle() * 2);
    };
    wind(0.594, 490, -0.54, this.fog);
    wind(0.312, 660, 0.625, this.fog);

    this.shower = ctx.createGain();
    this.shower.gain.value = 0;
    this.shower.connect(this.bus);
    wind(0.48, 2780, -0.741, this.shower);
    wind(0.39, 3680, 0.685, this.shower);

    this.traffic = ctx.createGain();
    this.traffic.gain.value = 0;
    this.trafficPan = ctx.createStereoPanner();
    this.traffic.connect(this.trafficPan).connect(this.bus);
    wind(0.63, 1940, 0, this.traffic);
    const hum = (this.engine = ctx.createOscillator()),
      lowpass = ctx.createBiquadFilter(),
      idle = ctx.createGain();
    hum.type = 'triangle';
    hum.frequency.value = 111;
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 348;
    idle.gain.value = 0.165;
    hum.connect(lowpass).connect(idle).connect(this.traffic);
    hum.start();
  }

  private tone(
    hz: number,
    end: number,
    span: number,
    level: number,
    pan: number,
    delay = 0,
    attack = 0.017,
    shape: OscillatorType = 'sine',
  ) {
    const ctx = this.ctx;
    const at = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(hz, at);
    oscillator.frequency.exponentialRampToValueAtTime(end, at + span);
    gain.gain.setValueAtTime(0.00001, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, at + span);
    oscillator.connect(gain).connect(panner).connect(this.bus);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      panner.disconnect();
    };
    oscillator.start(at);
    oscillator.stop(at + span + 0.032);
  }

  async resume(playing: boolean) {
    const ctx = this.ctx;
    if (ctx.state === 'closed' || playing === this.running) return;
    this.running = playing;
    if (!playing) {
      this.bus.gain.cancelScheduledValues(ctx.currentTime);
      this.bus.gain.value = 0;
      if (ctx.state !== 'suspended') await ctx.suspend();
      return;
    }
    await ctx.resume();
    if (!this.running || ctx.state !== 'running') return;
    this.bus.gain.setTargetAtTime(0.45, ctx.currentTime, 0.061);
  }

  feedback(cue: SoundCue, index = 0, pan = 0) {
    if (!this.running) return;
    const scale = StreetSound.scale,
      root = scale[index % 4];
    switch (cue) {
      case 'navigate': {
        const now = this.ctx.currentTime;
        if (now - this.lastNav < 0.105) return;
        this.lastNav = now;
        this.tone(root, root * 0.998, 0.87, 0.064, pan);
        this.tone(root * 2, root * 2, 0.52, 0.017, pan, 0.009);
        break;
      }
      case 'enter':
        this.tone(root, root, 1.12, 0.071, -0.247);
        this.tone(root * 1.5, root * 1.5, 1.298, 0.058, 0.28, 0.119);
        break;
      case 'action':
        for (let i = 0; i < 3; i++) {
          const note = scale[(index % 4) + i * 2];
          this.tone(note, note, 1.093, 0.055, pan + 0.22 * (i - 1), i * 0.088);
        }
        break;
      case 'cat':
        this.tone(457, 690, 0.153, 0.106, pan, 0, 0.098, 'triangle');
        this.tone(688, 429, 0.454, 0.095, pan, 0.125, 0.031, 'triangle');
        break;
      case 'courier':
        for (const [i, n] of [2, 5, 7].entries()) this.tone(scale[n], scale[n], 0.932, 0.072, -0.42 + 0.311 * i, 0.121 * i);
        break;
      case 'horn': {
        const at = this.ctx.currentTime;
        if (at - this.lastBeep < 0.262) return;
        this.lastBeep = at;
        // Two slightly detuned diaphragm resonances. The limiter keeps the accent short and soft.
        for (const [hz, side] of [
          [388, -0.211],
          [492, 0.18],
        ]) {
          this.tone(hz * 1.011, hz, 0.418, 0.139, side, 0, 0.026, 'triangle');
          this.tone(hz * 2, hz * 1.994, 0.321, 0.047, side, 0.009, 0.021);
          this.tone(hz * 3, hz * 2.983, 0.251, 0.023, side, 0.005, 0.012);
        }
        break;
      }
      case 'screen':
        this.tone(851, 1182, 0.088, 0.068, pan, 0, 0.007);
        break;
      case 'photo':
        this.tone(676, 116, 0.078, 0.164, 0, 0, 0.001, 'triangle');
        this.tone(927, 118, 0.071, 0.113, 0.121, 0.089, 0.001, 'triangle');
        break;
      case 'map':
        this.tone(160, 545, 0.779, 0.056, -0.46, 0, 0.311);
        this.tone(409, 612, 0.736, 0.043, 0.436, 0.098, 0.253);
        break;
    }
  }

  sample(
    t: number,
    phase: Time,
    aerial: number,
    trafficX: number,
    motor: { moving: boolean; seated: boolean; speed: number; signal: boolean; rain: number },
  ) {
    if (!this.running) return;
    // Control automation at 30 Hz, independent of the screen refresh rate.
    const now = this.ctx.currentTime;
    if (now - this.prevAudioTime < 0.033) return;
    this.prevAudioTime = now;
    const pan = motor.seated ? -0.04 : Math.tanh(trafficX * 0.119);
    const distance = Math.min(1, 15 / (trafficX * trafficX + 15));
    const rate = Math.min(1, motor.speed / 24);
    const revs = motor.seated || motor.moving ? 64 + rate * 57 : 98 - pan * 11;
    const gain = motor.seated
      ? 0.132 + rate * 0.227
      : (distance * 0.48 + Math.sqrt(distance) * 0.132) * (motor.moving ? 0.34 + 0.66 * rate : 1);
    this.trafficPan.pan.setTargetAtTime(pan, now, 0.029);
    this.engine.frequency.setTargetAtTime(revs + Math.sin(t * 7.1) * 1.57, now, 0.066);
    this.traffic.gain.setTargetAtTime(gain * (1 - aerial * 0.705), now, 0.039);
    this.fog.gain.setTargetAtTime(motor.seated ? 0.053 : 0.148 + 0.083 * aerial + 0.037 * Math.sin(t * 0.483), now, 0.23);
    this.shower.gain.setTargetAtTime(motor.rain * (motor.seated ? 0.113 : 0.274 + 0.031 * Math.sin(t * 0.583)), now, 0.116);
    if (this.flashed !== motor.signal) {
      this.flashed = motor.signal;
      if (motor.seated && !motor.moving) this.tone(this.flashed ? 691 : 467, 230, 0.055, 0.092, 0.221, 0, 0.003, 'triangle');
    }
    const night = phase === 'Noche' || phase === 'Atardecer';
    const beat = Math.floor(t / 2.95);
    if (beat !== this.lastTick) {
      this.lastTick = beat;
      const note = StreetSound.scale[[0, 4, 3, 1, 2, 4, 3, 5][beat % 8]];
      this.tone(note * 0.5, note * 0.498, 6.53, 0.036, -0.465, 0, 1.816);
      if (night) this.tone(note, note * 1.002, 4.994, 0.019, 0.584, 0.414, 1.389);
    }
    if (!night && motor.rain < 0.1 && t > this.nextBird) {
      this.nextBird = t + 8 + this.shuffle() * 15;
      const branch = (this.shuffle() - 0.5) * 1.6;
      for (let i = 0; i < 3; i++) this.tone(1390 + i * 151, 2317 - i * 87, 0.189, 0.018, branch, i * 0.183, 0.061);
    }
  }

  destroy() {
    this.running = false;
    const ctx = this.ctx;
    if (ctx.state !== 'closed') {
      this.bus.gain.cancelScheduledValues(ctx.currentTime);
      this.bus.disconnect();
      void ctx.close().catch(() => {});
    }
  }
}
