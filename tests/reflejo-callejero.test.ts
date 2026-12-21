import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { addresses, inside, type Valley } from '../src/components/reflejo/vega/data';
import { mapArrival, insidePeer } from '../src/components/reflejo/rendezvous';
import { edition } from '../src/components/reflejo/vega/edition';
import { foundations } from '../src/components/reflejo/vega/solid';

const source = readFileSync('public/district/reflejo/vega/valle.json', 'utf8');
const data: Valley = JSON.parse(source);
const list = addresses(data);
test('Las dos plazas conservan la escala de la red métrica y su orientación', () => {
  assert.equal(createHash('sha256').update(source).digest('hex').slice(0, 14), edition);
  const [m, p] = data.plazas.map((plaza) => plaza.at);
  assert.ok(Math.abs(Math.hypot(m[0] - p[0], m[1] - p[1]) - 1722.5) < 2);
  assert.ok(m[0] > p[0] && m[1] < p[1]);
  assert.equal(data.squares.length, 3);
  assert.ok(data.network.length > 4200);
  assert.equal(new Set(list.map((p) => p.id)).size, list.length);
  assert.ok(list.length >= 502);
  const street = list.find((p) => p.name === 'Calle San Antonio')!;
  const lacara = list.find((p) => p.name === 'Calle San Antonio (Lácara)')!;
  assert.ok(Math.hypot(street.x - lacara.x, street.z - lacara.z) > 6000);
  const shells = Object.values(data.tiles).flatMap((b) => b[0]);
  assert.ok(shells.length >= 19000);
  assert.ok(shells.filter((s) => s[5].length > 1).length > 300);
  for (const shell of shells) {
    const indices = shell[7],
      p = shell[6];
    assert.equal(indices.length % 3, 0);
    assert.ok(indices.every((i) => i >= 0 && 2 * i < p.length));
    if (shell[5].length > 1) {
      for (let i = 0; i < indices.length; i += 3) {
        const x = indices.slice(i, i + 3).reduce((a, n) => a + p[2 * n], 0) / 300,
          z = indices.slice(i, i + 3).reduce((a, n) => a + p[2 * n + 1], 0) / 300;
        assert.ok(inside(shell, x, z), 'Superficie sobre el patio ' + shell[4]);
      }
    }
  }
});
test('Cada destino deja al jugador a pie en la calle indicada, fuera de sólidos y del interior de las parcelas', () => {
  const ground = new Ground([]);
  const fixtures = foundations(data, ground);
  const invalid: string[] = [];
  try {
    for (const p of list) {
      fixtures.focus(p.x, p.z);
      const body = bodyAt();
      ground.recover(body, p);
      const gap = Math.hypot(body.x - p.x, body.z - p.z);
      if (gap > 0.3 || !ground.safe(body, true) || !Number.isFinite(p.yaw))
        invalid.push([p.zone, p.name, p.x, p.z, gap].join(' '));
    }
  } finally {
    fixtures.dispose();
  }
  assert.deepEqual(invalid, []);
});

test('Cinco amigos pueden viajar a la vez sin compartir cámara ni aparecer tras otro muro', () => {
  const ground = new Ground([]);
  const fixtures = foundations(data, ground);
  const invalid: string[] = [];
  try {
    for (const p of list) {
      fixtures.focus(p.x, p.z);
      const group = [0, 1, 2, 3, 4].map((seat) => mapArrival(ground, p, seat));
      for (const [i, at] of group.entries()) {
        if (
          !ground.safe(bodyAt(at.x, at.z, at.y ?? 0), true) ||
          group.slice(0, i).some((q) => Math.hypot(q.x - at.x, q.z - at.z) < 0.93)
        )
          invalid.push(p.name + ' ' + i);
        assert.ok(insidePeer({ ...at, y: 1.55 }, { ...at, y: 0 }));
        assert.equal(insidePeer({ ...at, y: 1.55 }, { ...at, x: at.x + 0.8, y: 0 }), false);
      }
    }
  } finally {
    fixtures.dispose();
  }
  assert.deepEqual(invalid, []);
});
