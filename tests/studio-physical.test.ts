import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ballAt, ballRadius, groundTime, hoop, shotTime } from '../src/components/district/ball-flight';
import { studioTime } from '../src/lib/studio-time';
import { STUDIO_POINT, STUDIO_DIRECTIONS } from '../src/lib/studio-location';
import { keys, dialNumber, noteFor } from '../src/lib/studio-dial';

describe('Studio switchboard and map', () => {
  it('uses the 12 distinct dual tones and local editing keys without placing calls', () => {
    assert.equal(new Set(keys.map((k) => noteFor(k).join('-'))).size, 12);
    assert.deepEqual(noteFor('1'), [697, 1209]);
    assert.deepEqual(noteFor('0'), [941, 1336]);
    assert.deepEqual(noteFor('#'), [941, 1477]);
    assert.equal(dialNumber('', '*'), '');
    assert.equal(dialNumber('19988', '*'), '1998');
    assert.equal(dialNumber('1998', '#'), '');
    assert.equal(dialNumber('012345678', '9'), '123456789');
  });

  it('keeps hours in peninsular time through lunch, weekends and summer time', () => {
    for (const [stamp, clock, active, next] of [
      ['2026-12-18T07:59:59Z', '08:59', false, 'Hoy a las 9:00'],
      ['2026-12-18T08:00:00Z', '09:00', true, 'Hasta las 14:00'],
      ['2026-12-18T13:00:00Z', '14:00', false, 'Hoy a las 16:00'],
      ['2026-12-18T15:00:00Z', '16:00', true, 'Hasta las 19:00'],
      ['2026-12-18T18:00:00Z', '19:00', false, 'Mañana a las 10:00'],
      ['2026-12-19T09:00:00Z', '10:00', true, 'Hasta las 14:00'],
      ['2026-12-19T13:00:00Z', '14:00', false, 'El lunes a las 9:00'],
      ['2026-12-19T23:00:00Z', '00:00', false, 'El lunes a las 9:00'],
      ['2026-07-14T07:30:00Z', '09:30', true, 'Hasta las 14:00'],
    ] as const) {
      const result = studioTime(new Date(stamp));
      assert.deepEqual([result.clock, result.active, result.next], [clock, active, next], stamp);
    }
  });

  it('renders the same map point and keeps local map attribution and street captions', () => {
    assert.equal(new URL(STUDIO_DIRECTIONS).searchParams.get('destination'), STUDIO_POINT.join(','));
    const plan = readFileSync('public/estudio/puebla.svg', 'utf8');
    const { credit, labels } = JSON.parse(readFileSync('public/estudio/puebla.json', 'utf8'));
    assert.match(credit, /OpenStreetMap contributors/);
    assert.match(plan, /ODbL/);
    assert.ok(labels.some((s: { name: string }) => s.name.includes('Carmen Amigo')));
    // Calle Puente is a manually positioned high-priority caption. Keep the automatic layer from duplicating it.
    assert.equal(
      labels.some((s: { name: string }) => s.name === 'C. Puente'),
      false,
    );
    assert.match(plan, /<g id="focus"[^>]+><path d="M/);
    assert.doesNotMatch(plan, /<script|<foreignObject|NaN|Infinity|<image\s/i);
  });
});

describe('Sports shop physics', () => {
  it('crosses the hoop centre on descent before the net stretches', () => {
    const through = ballAt(shotTime);
    assert.deepEqual([through.x, through.y, through.z], [hoop.x, hoop.y, hoop.z]);
    assert.ok(
      ballAt(shotTime - 0.01).y > hoop.y && through.stretch === 0 && ballAt(shotTime + 0.07).stretch > 0,
    );
    assert.ok(Math.abs(ballAt(groundTime).y - ballRadius - 0.115) < 1e-8);
  });
  it('avoids clipping through the floor and lands in the same position at different frame rates', () => {
    const finish = ballAt(10);
    for (const fps of [24, 60, 120]) {
      let last = ballAt(0);
      for (let i = 1; i <= 10 * fps; i++) {
        const next = ballAt(i / fps);
        assert.ok(next.y >= 0.115 + ballRadius);
        assert.ok(Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z) < 9 / fps);
        last = next;
      }
      assert.deepEqual(last, finish);
    }
    assert.ok(Math.abs(finish.stretch) < 0.001);
    assert.ok(finish.z > hoop.z);
  });
});
