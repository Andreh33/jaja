import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import type { Valley } from '../src/components/reflejo/vega/data';
import { entry } from '../src/components/reflejo/vega/access';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { foundations } from '../src/components/reflejo/vega/solid';
import { linderos, linderosSolids } from '../src/components/reflejo/vega/linderos';
import { tapias } from '../src/components/reflejo/vega/tapias';
import { townDetails } from '../src/components/reflejo/vega/carrasco';
import { solares, solarLevel } from '../src/components/reflejo/vega/solares';

const v: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const closures = [...tapias,...townDetails.filter(site=>site.name==='La Soledad · cierre del taller')];

test('Vacant plots replace background paving up to the party walls without raising the public walk', () => {
  const groups = linderos(v,true,new T.Texture());
  for (const site of solares) {
    const group = groups.find(g=>g.name==='Linderos · '+site.name)!;
    group.updateMatrixWorld(true);
    for (const u of [-2,0,2]) for (const depth of [-.22,.13,2.1,4.7,11,15]) {
      const start = group.localToWorld(new T.Vector3(u,1,-depth));
      const hit = new T.Raycaster(start,new T.Vector3(0,-1,0)).intersectObject(group,true);
      const y = solarLevel(start.x,start.z);
      if (depth < 0 || (site.name==='Solar · Mérida este' && depth>10.1)) {
        assert.equal(y,undefined);
        assert.equal(hit.length,0);
      } else {
        assert.notEqual(y,undefined);
        assert.ok(hit.some(h=>Math.abs(h.point.y-y!)<.001),site.name);
      }
    }
  }
});

test('Street-facing walls stop above the pavement, outside the carriageway, in both profiles', () => {
  const roads = Object.values(v.tiles).flatMap(([,rows]) => rows).filter(r => r[5] < 2);
  for (const mobile of [false,true]) {
    const groups = linderos(v,mobile,new T.Texture());
    for (const site of closures) {
      const group = groups.find(g => g.name === 'Linderos · ' + site.name);
      assert.ok(group);
      assert.equal(group.children.length, 1, 'one draw per frontage');
      const mesh = group.children[0] as T.Mesh<T.BufferGeometry>;
      const pos = mesh.geometry.getAttribute('position');
      const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
      // Also check the rendered corners, not just centres of colliders.
      const close = roads.filter(([a,b,d,e]) =>
        site.x > Math.min(a,d)*.01-30 && site.x < Math.max(a,d)*.01+30 &&
        site.z > Math.min(b,e)*.01-30 && site.z < Math.max(b,e)*.01+30);
      let nearest = Infinity;
      for (let i=0; i<pos.count; i++) {
        const u = pos.getX(i), y = pos.getY(i), depth = pos.getZ(i);
        const x = site.x + u*c + depth*s, z = site.z - u*s + depth*c;
        assert.ok(Number.isFinite(x+y+z));
        if (y>2.2) continue;
        for (const [a,b,d,e,width] of close) {
          const dx = (d-a)*.01, dz = (e-b)*.01;
          const vx = x-a*.01, vz = z-b*.01;
          const t = Math.max(0, Math.min(1, (vx*dx + vz*dz) / (dx*dx + dz*dz || 1)));
          nearest = Math.min(nearest, Math.hypot(vx-t*dx, vz-t*dz)-width*.005);
        }
      }
      assert.ok(Number.isFinite(nearest) && nearest>1, site.name+' nearest road '+nearest);
      if (site.shell) assert.equal(group.userData.shellId,site.shell);
    }
  }
});

test('The folded gate and roller shutter keep the rear doors and neighbouring entrances traversable', () => {
  const ground = new Ground([]), streets = foundations(v,ground);
  const props = furniture(new T.Scene(),ground,v,true);
  const houses = Object.values(v.tiles).flatMap(([rows])=>rows);
  const ids = [18589,17091,7123,7122,8468,8481,3886,6618,5036,5042,16782,18587,18590,16886,
    17094,18752,18754,17185,17186,16972,9077,8665,17017,17828,16944,15903,17440];
  try {
    for (const id of ids) {
      const row = houses.find(r=>r[4]===id);
      assert.ok(row);
      const door = entry(row);
      assert.ok(door);
      const {x,z,yaw} = door, c = Math.cos(yaw), s = Math.sin(yaw);
      const distance = id === 18589 ? 3.8 : id === 17091 ? 10.6 : 2;
      streets.focus(x,z);
      props.focus(x,z);
      for (const offset of [-.25,0,.25]) {
        const body = bodyAt(x+s*distance+c*offset,z+c*distance-s*offset,.15);
        for (let i=0;i<Math.ceil((distance+.62)*30);i++) {
          body.vx = -2*s;
          body.vz = -2*c;
          ground.advance(body,1/60);
        }
        assert.ok((body.x-x)*s+(body.z-z)*c < -.45,'door '+id+' at '+offset);
      }
    }
  } finally { props.dispose(); streets.dispose(); }
});

test('The visible closures block movement on both sides and leave a walking strip in front', () => {
  const ground = new Ground([]);
  const remove = ground.fixtures(linderosSolids());
  try {
    for (const {x,z,yaw,blocks,name} of closures) {
      for (const [u,y,v,,h] of blocks) {
        if (y-h*.5>1.5) continue;
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const hit = bodyAt(x+c*u+s*v,z-s*u+c*v,.14);
        assert.equal(ground.safe(hit),false,name);
        assert.equal(ground.safe(bodyAt(x+c*u+s*.8,z-s*u+c*.8,.14)),true,name);
      }
    }
  } finally { remove(); }
});
