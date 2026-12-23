import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { approach, civicLevel, councilSolids, halls } from '../src/components/reflejo/vega/council';
import { interiorPuebla } from '../src/components/reflejo/vega/consistorio-puebla';
import { addresses, inside, type Valley } from '../src/components/reflejo/vega/data';
import { frontage } from '../src/components/reflejo/vega/geometry';
import { mercadillo } from '../src/components/reflejo/vega/mercadillo';
import { mercados, oficinas, portales } from '../src/components/reflejo/vega/oficinas';
import { fachadaOficina, interiorOficina, oficinaDe } from '../src/components/reflejo/vega/oficinas-modelos';
import { foundations } from '../src/components/reflejo/vega/solid';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const ground = new Ground([]);
const fixtures = foundations(data, ground);
const clear = (x: number, z: number) => ground.safe(bodyAt(x, z, ground.floor(x, z, 1)));
test.after(() => fixtures.dispose());

function checkMesh(group: T.Group) {
  const mesh = group.children[0];
  assert.ok(mesh instanceof T.Mesh);
  const { position, coat } = mesh.geometry.attributes;
  assert.ok(position.count > 0);
  assert.equal(coat.count, position.count);
  assert.ok(position.array.every(Number.isFinite));
  mesh.geometry.dispose();
  mesh.material.dispose();
}

test('Los cinco servicios y dos mercados tienen destinos únicos y transitables fuera del catálogo comercial', () => {
  const map = addresses(data);
  const sites = [...Object.values(oficinas), ...mercados];
  assert.equal(new Set(sites.map(p => p.id)).size, 7);
  for (const p of sites) {
    const matches = map.filter(item => item.id === p.id);
    assert.equal(matches.length, 1);
    assert.equal(matches[0].project, undefined);
    fixtures.focus(p.x, p.z);
    assert.ok(clear(p.x, p.z), p.name);
  }
  const p = oficinas.policiaPuebla;
  assert.equal(approach({ ...p, y: 0 }, p.yaw), halls[1]);
});

test('El mostrador de Policía de Puebla mira al pasillo del Ayuntamiento y deja libres ambos extremos', () => {
  const hall = halls[1];
  fixtures.focus(hall.x, hall.z);
  const room = interiorPuebla(false);
  const drop = ground.fixtures(councilSolids(hall, room.userData.solids));
  const open = (x: number, z: number) => ground.safe({ ...hall.point(x, z), y: civicLevel });
  try {
    assert.ok(!open(3.92, 6.17));
    for (let x=0; x<5.5; x+=.1) {
      if (x < 3.2) assert.ok(open(x, 6.17));
      assert.ok(open(x, 5.075));
      assert.ok(open(x, 7.24));
    }
  } finally { drop(); }
});

test('El paso a recepción queda libre y el mobiliario no invade otras parcelas', () => {
  const rows = Object.values(data.tiles).flatMap(tile => tile[0]);
  for (const door of Object.values(portales)) {
    if (door.shell === undefined) continue;
    const row = rows.find(row => row[4] === door.shell)!;
    const f = frontage([row], data).find(f => f.edgeId === door.face)!;
    const unit = oficinaDe(door.shell)!;
    assert.equal(f.edgeId, unit.face);
    assert.ok(Math.hypot(f.x-door.x, f.z-door.z, f.yaw-door.yaw) < .001);
    fixtures.focus(f.x, f.z);
    for (const mobile of [true, false]) {
      checkMesh(fachadaOficina(f, unit, mobile));
      const { group, parts } = interiorOficina(f, unit, mobile);
      checkMesh(group);
      assert.ok(parts.every(p => inside(row, p.x, p.z)), unit.key);
      const drop = ground.fixtures(parts);
      try {
        const aisle = (d: number) => clear(f.x - Math.sin(f.yaw)*d, f.z - Math.cos(f.yaw)*d);
        for (let d=-1.32; d<unit.depth-2.28; d+=.15)
          assert.ok(aisle(d), unit.key + ' a ' + d + ' m');
        assert.equal(aisle(unit.depth-1.48), false, unit.key);
      } finally { drop(); }
    }
  }
});

test('Se puede rodear ambos mercados y acercarse a los dos mostradores sin atravesarlos', () => {
  for (const [i, p] of mercados.entries()) {
    const [x,z] = data.plazas[i].at;
    fixtures.focus(p.x, p.z);
    assert.equal(ground.floor(p.x, p.z, 1), p.y);
    for (const mobile of [true, false]) {
      const stall = mercadillo(p, mobile, x, z);
      assert.ok(Math.hypot(x+stall.position.x-p.x, z+stall.position.z-p.z+2.25) < .001);
      assert.equal(stall.position.y, p.y);
      checkMesh(stall);
    }
    for (const s of [-1,1]) {
      assert.equal(clear(p.x + s*1.24, p.z-2), false);
      for (let dz=-4; dz<=0; dz+=.15) assert.ok(clear(p.x+s*3, p.z+dz));
    }
    for (let dx=-3; dx<=3; dx+=.15) {
      assert.ok(clear(p.x+dx, p.z-1));
      assert.ok(clear(p.x+dx, p.z-4));
    }
  }
});
