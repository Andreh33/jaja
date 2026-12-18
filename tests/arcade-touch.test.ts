import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arcadeTouchPad } from '../src/components/arcade/touchpad';

test('un toque corto cuenta una vez y se puede combinar con otra dirección mantenida', () => {
  const controls = arcadeTouchPad();
  controls.set(2, true);
  controls.set(4, true);
  controls.set(4, false);
  assert.equal(controls.read(), 2 | 4);
  assert.equal(controls.read(), 2);
  controls.set(2, false);
  assert.equal(controls.read(), 0);
});

test('la pausa descarta todas las pulsaciones y no interfiere con otro mando', () => {
  const a = arcadeTouchPad();
  const b = arcadeTouchPad();
  a.set(1, true);
  a.set(8, true);
  b.set(32, true);
  a.reset();
  assert.equal(a.read(), 0);
  assert.equal(b.read(), 32);
});
