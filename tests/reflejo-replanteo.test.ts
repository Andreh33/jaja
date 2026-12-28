import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { field, inside, sector, segments, type Lane, type Valley } from '../src/components/reflejo/vega/data';
import { alignStreets, furnitureSurvey } from '../src/components/reflejo/vega/replanteo';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { lots, partition } from '../src/components/reflejo/vega/fracture';
import { furniturePlan } from '../src/components/reflejo/vega/furniture';
import { barrierKey, firstBarrier } from '../src/components/reflejo/vega/barriers';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
supplement(data);
alignStreets(data);
const old = furnitureSurvey(data);
const towns = (x: number,z: number) => x > 2000 && x < 4850 && z > -1750 && z < 2070;

// Segment/polygon intersection, including slivers a coarse sampling misses.
function walls(d: Valley, x: number,z: number,u: number,v: number) {
  const found: number[] = [];
  for (let i=field(Math.min(x,u))-1; i<=field(Math.max(x,u))+1; i++)
    for (let j=field(Math.min(z,v))-1; j<=field(Math.max(z,v))+1; j++)
      for (const row of d.tiles[sector(i,j)]?.[0] ?? []) {
        const xy = row[6];
        let hit = false;
        segments(row,(a,b) => {
          const ax = xy[a*2]/100, az = xy[a*2+1]/100, bx = xy[b*2]/100, bz = xy[b*2+1]/100;
          const side = (px:number,pz:number) => (u-x)*(pz-z)-(v-z)*(px-x);
          const edge = (px:number,pz:number) => (bx-ax)*(pz-az)-(bz-az)*(px-ax);
          if (side(ax,az)*side(bx,bz)<0 && edge(x,z)*edge(u,v)<0) hit=true;
        });
        if (hit || inside(row,x,z) || inside(row,u,v)) found.push(row[4]);
      }
  return found;
}

test('Replanteo · 19 cruces en nueve calles, incluidos los dos tramos de El Romero', () => {
  const affected = new Set<number>();
  const names = new Set<number>();
  const added: Lane[] = [];
  let before = 0;
  for (const [id,[,roads]] of Object.entries(data.tiles)) for (const [i,r] of roads.entries()) {
    const source = old.tiles[+id]?.[1][i];
    if (!source) {
      assert.equal(+id,sector(field((r[0]+r[2])/200),field((r[1]+r[3])/200)));
      assert.deepEqual(walls(data,r[0]/100,r[1]/100,r[2]/100,r[3]/100), [], data.names[r[6]]);
      added.push(r);
      continue;
    }
    if (r === source || !towns(r[0]/100,r[1]/100)) continue;
    const cross = walls(old,source[0]/100,source[1]/100,source[2]/100,source[3]/100);
    before += cross.length;
    cross.forEach(id => affected.add(id));
    if (cross.length) names.add(r[6]);
    assert.deepEqual(walls(data,r[0]/100,r[1]/100,r[2]/100,r[3]/100), [], data.names[r[6]]);
    assert.equal(barrierKey(data,r,2), barrierKey(old,source,2));
  }
  assert.deepEqual([before,names.size,affected.size],[19,9,14]);
  assert.deepEqual(added.slice(0,3),[
    [268869,96153,265064,95751,474,0,39,1,0],
    [265064,95751,264677,95840,474,0,39,1,0],
    [361311,-115961,363227,-111139,310,0,448,0,0],
  ]);
  assert.equal(added.length,10);
  assert.ok(added.slice(3).every(r=>r[6]===449 && r[7]===0 && r[5]===0));
  const firstFree = firstBarrier + Object.values(old.tiles).flatMap(t=>t[1]).filter(r=>r[5]<=1).length*64;
  assert.deepEqual(added.map(r=>barrierKey(data,r,0)), added.map((_,i)=>firstFree+i*64));
  const a = lots(old), b = lots(data);
  assert.deepEqual(a.starts,b.starts);
  const oldHouse = partition(a.rows[18327],a.starts[18327]);
  const newHouse = partition(b.rows[18327],b.starts[18327]);
  assert.equal(newHouse.cells.length,oldHouse.cells.length);
  assert.equal(inside(b.rows[18327],3095,946),false);
  assert.equal(inside(b.rows[18327],3095,940),true);
  assert.ok(newHouse.area>0 && newHouse.area<oldHouse.area);
  const next = furniturePlan(data), prev = furniturePlan(old);
  assert.deepEqual(next.map(p=>[p.id,p.kind]),prev.map(p=>[p.id,p.kind]));
  assert.deepEqual(next.filter((p,i)=>p.x!==prev[i].x || p.z!==prev[i].z).map(p=>p.id),[27040,28628]);
});

test('Replanteo · la guía cierra Cruz, conserva los dos fondos de saco y respeta las casas', () => {
  const n = data.network.length;
  alignStreets(data);
  assert.equal(data.network.length,n);
  const paths = data.network.map(row => row[3]);
  assert.equal(paths.filter(xy=>xy[0]===30792 && xy[1]===10368 ||
    xy.at(-2)===30792 && xy.at(-1)===10368).length,3);
  assert.ok(paths.some(xy=>xy.join() === '32644,-8185,32633,-8173'));
  assert.ok(paths.some(xy=>xy.join() === '32493,-7997,32283,-7852'));
  for (const xy of paths) {
    if (!xy.some((v,i) => !(i%2) && [35448,36954,41615,45475,41002,31093,30792,32493].includes(v))) continue;
    for (let j=2; j<xy.length; j+=2)
      assert.deepEqual(walls(data,xy[j-2]/10,xy[j-1]/10,xy[j]/10,xy[j+1]/10), [], xy.join());
  }
});
