import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signalTarget, signalQuality, signalPath } from '../src/components/home/playground/signal-model';
import { GET, POST } from '../src/app/api/lab/signal/route';
test('daily signals are reproducible, distinct, bounded and perfectly recoverable', () => {
  for (let stage = 0; stage < 3; stage++) {
    const target = signalTarget('2026-12-18', stage);
    assert.deepEqual(target, signalTarget('2026-12-18', stage));
    assert.ok(target.frequency >= 18 && target.frequency <= 82);
    assert.equal(signalQuality(target, target), 100);
    assert.equal(signalPath(target, stage).includes('NaN'), false);
  }
  assert.notDeepEqual(signalTarget('2026-12-18', 0), signalTarget('2026-12-19', 0));
});
test('phase wraps across the dial and noisy signals fail', () => {
  assert.equal(signalQuality({ frequency: 40, phase: 99 }, { frequency: 40, phase: 0 }), 99);
  assert.equal(signalQuality({ frequency: 0, phase: 50 }, { frequency: 100, phase: 0 }), 0);
});
test('server verifies all three signals, rejects forged and malformed captures', async () => {
  const { day } = await GET().json();
  const send = (body: unknown) => POST(new Request('http://localhost/api/lab/signal', { method: 'POST', body: JSON.stringify(body) }));
  const captures = [0, 1, 2].map(stage => signalTarget(day, stage));
  const response = await send({ day, captures });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).score, 100);
  assert.equal((await send({ day, captures: [{ frequency: -1, phase: 0 }] })).status, 400);
  assert.equal((await send({ day, captures: captures.map(value => ({ ...value, frequency: (value.frequency + 50) % 100 })) })).status, 422);
  assert.equal((await send({ day: '2099-01-01', captures })).status, 400);
});
