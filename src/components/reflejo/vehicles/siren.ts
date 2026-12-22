// An electronic two-tone horn, alternating between long calls and quick
// bursts. Keep the oscillator phase continuous through each pitch change.
const rate = 24000;
export function sirenTone() {
  const sample = new Float32Array(rate * 2.4);
  const glide = rate * .02;
  let phase = 0, index = 0;
  for (let note = 0; note < 8; note++) {
    const length = rate * (note < 4 ? .4 : .2);
    const pitch = note % 2 ? 800 : 600;
    for (let i = 0; i < length; i++) {
      const t = Math.min(1, i / glide);
      const hz = pitch + (1400 - 2 * pitch) * (1 - t);
      const horn = .71 * Math.sin(phase) + .17 * Math.sin(phase * 2) + .12 * Math.sin(phase * 3);
      sample[index++] = horn * (.85 + .15 * Math.min(t, (length - i) / glide));
      phase += hz * (2 * Math.PI / rate);
    }
  }
  return sample;
}

// One loop follows the nearest pursuing car. Web Audio, rather than the
// render clock, drives the cadence even if mobile frame times fluctuate.
export function patrolSiren(context: AudioContext, effects: AudioNode) {
  const samples = sirenTone();
  const buffer = context.createBuffer(1, samples.length, rate);
  buffer.getChannelData(0).set(samples);
  let source: AudioBufferSourceNode | undefined;
  let level: GainNode;
  let previous = 0;
  function stop() {
    if (!source) return;
    const now = context.currentTime;
    level.gain.setTargetAtTime(0, now, .012);
    source.stop(now + .065);
    source = undefined;
    previous = 0;
  }
  function update(distance: number) {
    if (!Number.isFinite(distance)) return stop();
    if (!source) {
      const node = context.createBufferSource(), gain = context.createGain();
      node.loop = true;
      node.buffer = buffer;
      gain.gain.value = 0;
      node.connect(gain);
      gain.connect(effects);
      node.onended = () => { node.disconnect(); gain.disconnect(); };
      node.start();
      source = node;
      level = gain;
    }
    const volume = .32 / (1 + Math.max(0, distance - 5) / 25);
    if (Math.abs(volume - previous) > .001) {
      level.gain.setTargetAtTime(volume, context.currentTime, .052);
      previous = volume;
    }
  }
  return { update, stop };
}
