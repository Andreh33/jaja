import { rate, tape } from './foley';
export type Cabin = { speed: number; tunnel: boolean; open: number };
const { min, max, sin, PI, exp } = Math;

// A wheelset loads the floor first, then the window frame rattles briefly.
// Synthesize the short impulse once, leaving the timing to the rail speed.
export function wheelJoint(seed: number) {
  const random = tape(seed),
    a = new Float32Array(Math.round(rate * 0.38));
  let wood = 0,
    metal = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / rate,
      n = random();
    wood += 0.059 * (n - wood);
    metal += 0.38 * (n - metal);
    const low = sin(2 * PI * 78 * t + 0.64 * sin(2 * PI * 12 * t)) * 0.15 + wood * 1.14;
    const knock = (metal - wood) * 0.52 + 0.079 * sin(2 * PI * 278 * t);
    const chatter = (n - metal) * 0.13 * exp(-Math.abs(t - 0.055) * 122);
    a[i] =
      min(1, t * 454) *
      min(1, (a.length - i) / 240) *
      (low * exp(-t * 15) + knock * exp(-t * 46) + chatter);
  }
  return a;
}
export function carriageAudio(c: AudioContext, out: AudioNode, air: AudioBuffer) {
  const master = c.createGain();
  master.gain.value = 0;
  master.connect(out);
  const random = tape(52093);
  const slew = (param: AudioParam, target: number, t = 0.15) =>
    param.setTargetAtTime(target, c.currentTime, t);
  function layer(offset: number, lo: number, hi: number) {
    const n = c.createBufferSource(),
      hp = c.createBiquadFilter(),
      lp = c.createBiquadFilter(),
      g = c.createGain();
    hp.type = 'highpass';
    hp.frequency.value = lo;
    hp.Q.value = 0.59;
    lp.type = 'lowpass';
    lp.frequency.value = hi;
    lp.Q.value = 0.73;
    n.buffer = air;
    n.loop = true;
    n.connect(hp).connect(lp).connect(g).connect(master);
    g.gain.value = 0;
    n.start(0, offset);
    return { n, g: g.gain, cut: lp.frequency };
  }
  const floor = layer(0.18, 31, 135),
    fan = layer(1.13, 83, 436),
    glass = layer(2.81, 415, 1330);
  const samples = [119, 341, 623, 885].map((seed) => {
    const data = wheelJoint(seed),
      b = c.createBuffer(1, data.length, rate);
    b.getChannelData(0).set(data);
    return b;
  });
  const active = new Set<AudioBufferSourceNode>();
  function bump(at: number, weight: number, side: number) {
    const n = c.createBufferSource(),
      p = c.createStereoPanner(),
      g = c.createGain();
    n.buffer = samples[Math.floor((random() + 1) * 1.99)];
    n.playbackRate.value = 0.87 + 0.137 * random();
    p.pan.value = side;
    g.gain.value = weight;
    n.connect(g).connect(p).connect(master);
    active.add(n);
    n.onended = () => {
      active.delete(n);
      n.disconnect();
      p.disconnect();
      g.disconnect();
    };
    n.start(at);
  }
  let next = 0,
    riding = false;
  return {
    update(note?: Cabin) {
      const now = c.currentTime;
      if (!note) {
        if (riding) slew(master.gain, 0, 0.074);
        riding = false;
        return;
      }
      if (!riding) {
        next = now + 0.26;
        riding = true;
        slew(master.gain, 1, 0.12);
      }
      const v = max(0, note.speed),
        roll = Math.sqrt(min(1, v / 39));
      const pulse = 1 + 0.088 * sin(now * 2.7) + 0.062 * sin(now * 5.31);
      slew(floor.g, (0.045 + 0.339 * roll) * pulse * (note.tunnel ? 1.18 : 1));
      slew(floor.n.playbackRate, 0.66 + 0.217 * roll);
      slew(floor.cut, 93 + 77 * roll);
      slew(fan.g, 0.038 + 0.057 * roll + 0.016 * note.open);
      slew(fan.n.playbackRate, 1.083 + 0.013 * sin(now * 1.63));
      slew(
        glass.g,
        roll * (0.046 + 0.015 * sin(now * 1.94) + 0.008 * sin(now * 3.71)) * (note.tunnel ? 1.52 : 1),
      );
      slew(glass.n.playbackRate, 0.813 + 0.43 * roll);
      slew(glass.cut, 741 + 743 * roll);
      if (v < 0.95) {
        next = now + 0.13;
        return;
      }
      if (now + 0.037 < next) return;
      const at = max(now, next),
        k = (0.115 + 0.161 * roll) * (0.89 + 0.41 * random()),
        side = random() * 0.48;
      const axle = min(0.32, 2.52 / v);
      bump(at, k, side);
      bump(at + axle, k * (0.61 + random() * 0.19), side * 0.67);
      if (random() > 0.39) bump(at + axle + 0.11, k * 0.32, -side);
      next = at + min(2.6, (32 + 12 * random()) / v);
    },
    dispose() {
      for (const { n } of [floor, fan, glass]) {
        n.stop();
        n.disconnect();
      }
      for (const n of active) {
        n.stop();
        n.disconnect();
      }
      active.clear();
      master.disconnect();
    },
  };
}
