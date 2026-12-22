import assert from 'node:assert/strict';
import test from 'node:test';
import {patrolSiren, sirenTone} from '../src/components/reflejo/vehicles/siren';

test('la sirena alterna dos tonos sostenidos y ráfagas sin silencios ni saturación', () => {
  const sample = sirenTone();
  const rate = 24000;
  function frequency(start: number) {
    let crossings = 0, power = 0;
    const begin = Math.round(start * rate);
    for (let i = begin; i < begin + rate / 10; i++) {
      if (sample[i] < 0 && sample[i+1] >= 0) crossings++;
      power += sample[i] ** 2;
    }
    assert.ok(Math.sqrt(power * 10 / rate) > .4);
    return crossings * 10;
  }
  assert.ok(sample.every(x => Math.abs(x) < 1));
  assert.ok(Math.abs(sample.at(-1)! - sample[0]) < .3);
  for (const t of [.06, .86, 1.66, 2.06]) assert.ok(Math.abs(frequency(t) - 600) <= 10);
  for (const t of [.46, 1.26, 1.86, 2.26]) assert.ok(Math.abs(frequency(t) - 800) <= 10);
});

test('los refuerzos comparten un solo bucle, con distancia, fundido y reanudación', () => {
  const bus = {} as AudioNode;
  const levels: number[] = [];
  let starts = 0, stops = 0, detached = 0;
  const context = {
    currentTime: 0,
    createBuffer: (_: number, length: number) => ({getChannelData: () => new Float32Array(length)}),
    createBufferSource: () => ({
      loop: false, connect() {}, disconnect() { detached++; },
      onended() {},
      start() { assert.equal(this.loop, true); starts++; },
      stop() { stops++; this.onended(); },
    }),
    createGain: () => ({
      gain: {value: 0, setTargetAtTime(v: number) { levels.push(v); }},
      connect(target: AudioNode) { assert.equal(target, bus); }, disconnect() { detached++; },
    }),
  } as unknown as AudioContext;
  const siren = patrolSiren(context, bus);
  siren.update(58);
  for (let d=50; d>0; d--) siren.update(d);
  assert.equal(starts, 1);
  assert.ok(levels[0] > 0 && levels[0] < levels.at(-1)!);
  siren.stop();
  siren.stop();
  assert.equal(levels.at(-1), 0);
  assert.equal(stops, 1);
  assert.equal(detached, 2);
  siren.update(15);
  assert.equal(starts, 2);
  siren.stop();
});
