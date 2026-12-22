import type { Point } from './soundscape';
import { rate, tape } from './foley';
const { min, max, abs, sin, PI } = Math;
const clamp = (n: number) => min(1, max(0, n));

// Arm only after rolling. A queue of almost stationary vehicles must not
// repeatedly vent air on small velocity corrections or a room time jump.
export function airBrake() {
  let rolling = false;
  return (speed: number, reset = false) => {
    if (reset) rolling = false;
    if (abs(speed) > 1.65) rolling = true;
    if (!rolling || abs(speed) > 0.21) return false;
    rolling = false;
    return true;
  };
}
export function diesel(speed: number, gas: number) {
  const s = abs(speed);
  return min(
    2070,
    655 + min(1, abs(gas)) * 154 + s * (s < 5.4 ? 216 : s < 10.7 ? 119 : s < 16.8 ? 78 : 54),
  );
}
// Three firing impulses per crankshaft turn. An integral number of cycles
// at each harmonic keeps the seam silent as the gearbox changes pitch.
export function engineLoop(bus: boolean) {
  const data = new Float32Array(rate * 2 + 480),
    rand = tape(bus ? 3212 : 781);
  let air = 0,
    rumble = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      shaft = 2 * PI * (bus ? 16 : 30) * t + 0.041 * sin(7 * PI * t) + 0.014 * sin(19 * PI * t);
    const a = shaft * (bus ? 3 : 2);
    air += 0.39 * (rand() - air);
    rumble += 0.057 * (air - rumble);
    const pulse = Math.pow(0.5 + 0.5 * sin(a), 6);
    const engine = bus
      ? 0.37 * sin(a) +
        0.21 * sin(2 * a + 0.58) +
        0.13 * sin(3 * a + 0.9) +
        0.105 * sin(4 * a + 1.35) +
        0.083 * sin(shaft * 1.5) +
        0.058 * sin(shaft * 15) +
        0.045 * sin(shaft * 27) +
        0.031 * sin(shaft * 44)
      : 0.26 * sin(a) +
        0.14 * sin(2 * a + 0.56) +
        0.055 * sin(3 * a) +
        0.042 * sin(shaft * 5) +
        0.018 * sin(shaft * 11);
    const noise = rumble * (bus ? 0.85 : 1.04) + air * (bus ? 0.18 + 0.64 * pulse : 0.124);
    data[i] = Math.tanh(engine * (0.96 + 0.04 * sin(shaft * 0.5)) + noise);
  }
  const n = 480;
  for (let i = 0; i < n; i++) data[i] = (data[i] * i) / n + data[data.length - n + i] * (1 - i / n);
  return data.subarray(n);
}
export type TrafficSound = {
  road?: (id: number, p: Point, speed: number, bus: boolean) => void;
  readonly voiceVolume?: number;
};
export function roadVoices(c: AudioContext, world: AudioNode, hiss: (p: Point) => void) {
  const buffers = new Map<boolean, AudioBuffer>();
  function voice() {
    const source = c.createBufferSource(),
      gain = c.createGain(),
      pan = c.createStereoPanner(),
      cut = c.createBiquadFilter();
    gain.gain.value = 0;
    cut.type = 'lowpass';
    cut.Q.value = 0.49;
    source.loop = true;
    source.connect(cut).connect(gain).connect(pan).connect(world);
    return {
      source,
      gain,
      pan,
      cut,
      id: -1,
      bus: false,
      last: -10,
      started: false,
      d: 0,
      v: 0,
      vent: airBrake(),
    };
  }
  const pool: ReturnType<typeof voice>[] = [];
  function stop(u: ReturnType<typeof voice>) {
    if (u.started) u.source.stop();
    u.source.disconnect();
    u.cut.disconnect();
    u.gain.disconnect();
    u.pan.disconnect();
  }
  function road(id: number, p: Point, speed: number, bus: boolean, ear: Point, right: Point) {
    const x = p.x - ear.x,
      z = p.z - ear.z,
      d = Math.hypot(x, p.y - ear.y, z);
    if (d > (bus ? 44 : 23) || abs(p.y - ear.y) > 7) return;
    const now = c.currentTime;
    let u = pool.find((q) => q.id === id);
    if (!u) {
      const stale = pool.findIndex((q) => now - q.last > 0.45);
      if (stale < 0 && pool.length >= 5) return;
      u = voice();
      if (stale >= 0) {
        stop(pool[stale]);
        pool[stale] = u;
      } else pool.push(u);
      let b = buffers.get(bus);
      if (!b) {
        const data = engineLoop(bus);
        b = c.createBuffer(1, data.length, rate);
        b.getChannelData(0).set(data);
        buffers.set(bus, b);
      }
      u.source.buffer = b;
      u.source.start(0, (id % 113) / 113);
      u.started = true;
      u.id = id;
      u.bus = bus;
    }
    const dt = now - u.last;
    if (dt < 0.027) return;
    const gap = dt > 0.47,
      v = abs(speed),
      load = gap ? 0 : clamp(((v - u.v) / dt) * 0.48);
    if (bus && u.vent(v, gap)) hiss(p);
    const doppler = gap ? 1 : 1 + min(0.07, max(-0.07, (u.d - d) / dt / 343));
    const rpm = bus ? diesel(v, load) : 820 + v * (v < 7 ? 327 : 178) + load * 260;
    u.source.playbackRate.setTargetAtTime((rpm / (bus ? 960 : 1800)) * doppler, now, 0.095);
    u.cut.frequency.setTargetAtTime((bus ? 1200 : 615) + load * 910 + min(v, 16) * 37, now, 0.12);
    u.pan.pan.setTargetAtTime((0.9 * (x * right.x + z * right.z)) / max(1, d), now, 0.057);
    const level =
      ((bus ? 0.104 : 0.052) * (0.48 + 0.66 * clamp(v / 9) + 0.49 * load)) /
      (1 + (d / (bus ? 12 : 8)) ** 1.8);
    const g = u.gain.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(level, now, 0.064);
    g.setTargetAtTime(0, now + 0.22, 0.093);
    u.last = now;
    u.d = d;
    u.v = v;
  }
  return {
    road,
    dispose() {
      pool.forEach(stop);
      buffers.clear();
    },
  };
}
