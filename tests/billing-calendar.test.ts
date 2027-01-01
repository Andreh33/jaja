import test from 'node:test';
import assert from 'node:assert/strict';
import { billingCalendar } from '../src/lib/billing-calendar';

const midnight = new Date('2026-12-31T23:00:00Z');
const start = midnight.getTime() / 1000;
const old = { created: start - 1, number: '2026-0123' };
const issued = { created: start - 60, status_transitions: { finalized_at: start }, number: '2027-0001' };

test('Medianoche en Madrid, sin facturas nuevas', () => {
  const data = billingCalendar([old], midnight);
  assert.equal(data.year, '2027');
  assert.equal(data.count, 0);
  assert.equal(data.divider, 0);
  assert.deepEqual(data.recent, [old]);
  assert.equal(billingCalendar([], midnight).count, 0);
});

test('El separador no cambia números, importes ni referencias', () => {
  const input = [old, issued];
  const data = billingCalendar(input, midnight);
  assert.equal(data.count, 1);
  assert.equal(data.divider, 1);
  assert.deepEqual(data.recent, [issued, old]);
  assert.deepEqual(input, [old, issued]);
  assert.equal(billingCalendar([issued], midnight).divider, 1);
  assert.equal(billingCalendar([{...issued, effective_at: start - 1}], midnight).count, 0);
});
