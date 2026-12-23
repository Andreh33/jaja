import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { chainReactions } from '../src/components/reflejo/paseantes/chain';
import { crossings } from '../src/components/reflejo/paseantes/crossings';
import { motion } from '../src/components/reflejo/paseantes/motion';
import { hits } from '../src/components/reflejo/paseantes/impact';
import type { Person } from '../src/components/reflejo/paseantes/rig';

const wall = { x: 0, y: 3, z: 2, w: 12, h: 6, d: .038, surface: 'brick' as const, color: '#bbb' };
function frame(speed: number, barrier = false, remote = false) {
  const ground = new Ground(barrier ? [wall] : []);
  const people = [0,barrier ? 2.16 : 2.5,4.6].map((z,id):Person => ({
    id, yaw:0, body: bodyAt(0,z), speed:0, distance:0, look:0, talk:0, scale:1, stunned:false,
  }));
  const figures = people.map(p=>motion(ground,p));
  const marks:number[] = [], velocities:number[] = [], walls:number[] = [];
  const road = crossings(ground,bodyAt(),()=>assert.fail('wrong damage source'),()=>[],(_at,_r,_e,piece)=>{
    walls.push(piece.id); return 1;
  });
  const chain = chainReactions(ground,people,()=>false,(p,v,at,local,impact,touch)=>{
    figures[p.id].launch(v,at,impact,touch);
    if (local) { marks.push(p.id); velocities.push(v.z); }
  },()=>road);
  let probes = 0;
  chain.onThrown(()=>{probes++; return false;});
  chain.fling(people[0],new Vector3(0,4,speed),new Vector3(0,1.23,0),!remote);
  for (let i=0;i<8;i++){
    chain.begin(.08);
    for (const f of figures) f.update(.08,.08*i,2);
    chain.flush();
  }
  return { marks, velocities, people, walls, probes, figures, ground };
}
test('El impulso pasa a los siguientes peatones una sola vez y pierde fuerza en cada golpe',()=>{
  const strong = frame(24), mild = frame(13);
  assert.deepEqual(strong.marks,[0,1,2]);
  assert.ok(strong.people[1].stunned);
  assert.ok(strong.velocities[0] > strong.velocities[1] && strong.velocities[1] > strong.velocities[2]);
  assert.ok(strong.velocities[1] > mild.velocities[1]);
  assert.ok(strong.probes > 0);
});
test('Un muro fino protege al peatón pegado al otro lado y recibe una única rotura localizada',()=>{
  const result = frame(25,true);
  assert.deepEqual(result.walls,[0]);
  assert.deepEqual(result.marks,[0]);
});
test('Reproducir el lanzamiento remoto no produce choques, roturas ni avisos de red nuevos',()=>{
  for (const barrier of [false,true]) {
    const result = frame(25,barrier,true);
    assert.deepEqual(result.walls,[]);
    assert.deepEqual(result.marks,[]);
    assert.equal(result.people[1].stunned,false);
    assert.equal(result.probes,0);
  }
});
test('Las trazas con radio detectan un roce y excluyen a los caídos',()=>{
  const {ground,figures,people} = frame(25,false,true);
  const trace = hits(ground,[people[2]],p=>figures[p.id].rig,()=>{}).trace;
  const from = new Vector3(.43,1,0), dir = new Vector3(0,0,1);
  assert.equal(trace(from,dir,6),Infinity);
  assert.ok(trace(from,dir,6,.35)<5);
  people[2].stunned=true;
  assert.equal(trace(from,dir,6,.35),Infinity);
});
