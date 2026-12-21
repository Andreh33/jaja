import test from 'node:test';
import assert from 'node:assert/strict';
import { airBrake, diesel, engineLoop } from '../src/components/reflejo/road-audio';
import { foley, rate } from '../src/components/reflejo/foley';
test('Bus air release follows a real stop, not idle noise or a clock jump', () => {
  const stop = airBrake();
  assert.deepEqual(
    [0, 5, 3, 0.2, 0, 0.4, 0, 9, 0].map((v) => stop(v)),
    [false, false, false, true, false, false, false, false, true],
  );
  stop(7);
  assert.equal(stop(0, true), false);
  const a = foley('brake', 0);
  const level = (t: number) =>
    a.slice(Math.round(t * rate), Math.round((t + 0.15) * rate)).reduce((n, x) => n + x * x, 0);
  assert.ok(level(0.03) > level(1.25) && level(1.25) > level(1) * 5 && level(1.25) > level(2) * 10);
});
test('Coach revs build under load, drop on upshift, and repeat without a seam', () => {
  assert.ok(diesel(0, 0) < diesel(2, 1) && diesel(2, 1) < diesel(5, 1) && diesel(5, 1) > diesel(5.5, 1));
  for (const bus of [true, false]) {
    const loop = engineLoop(bus);
    assert.ok(loop.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
    assert.ok(Math.abs(loop[0] - loop[loop.length - 1]) < 0.17);
  }
});
