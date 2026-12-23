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

// A two-second loop with four blades, engine harmonics and band-limited
// turbulence. Integer frequencies keep the tone continuous at wraparound.
export function rotorTone() {
  const sample=new Float32Array(rate*2);
  let seed=13, low=0;
  for(let i=0;i<sample.length;i++){
    const t=i*2*Math.PI/rate;
    seed=Math.imul(seed,1664525)+1013904223|0;
    low+=(seed/2147483648-low)*.19;
    const phase=t*16+.18*Math.sin(t*2);
    const pulse=.18+.82*(.5+.5*Math.cos(phase))**4;
    const motor=.056*Math.sin(t*382+.74*Math.sin(t*3))+.09*Math.sin(t*91);
    const flap=.36*Math.sin(phase*3)+.21*Math.sin(phase*5)+.47*low;
    const seam=Math.min(1,i/76,(sample.length-1-i)/76);
    sample[i]=seam*(motor+flap*pulse);
  }
  return sample;
}

// One loop follows the nearest pursuing car. Web Audio, rather than the
// render clock, drives the cadence even if mobile frame times fluctuate.
export function patrolSiren(context: AudioContext, effects: AudioNode,air=false) {
  const samples = air?rotorTone():sirenTone();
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
    const volume = air?.21/(1+Math.max(0,distance-18)/35):.32 / (1 + Math.max(0, distance - 5) / 25);
    if (Math.abs(volume - previous) > .001) {
      level.gain.setTargetAtTime(volume, context.currentTime, .052);
      previous = volume;
    }
  }
  return { update, stop };
}
