import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { validState } from '../src/components/reflejo/network/squad-check';
import { coverSearch, sheltered } from '../src/components/reflejo/war/cover';
import { director } from '../src/components/reflejo/war/director';
import { contact, Score } from '../src/components/reflejo/war/rules';
import { exposure, gesture, packLob, planLob, position, releaseIn, warning } from '../src/components/reflejo/war/grenade';
import { grenadeView } from '../src/components/reflejo/war/grenade-view';
import { packUnit, squad, unpackUnit } from '../src/components/reflejo/war/squad';
import { articulation, boneCount, bones } from '../src/components/reflejo/war/troops/rig';
import type { SquadPacket, SquadLink } from '../src/components/reflejo/war/protocol';
import { survey, type Valley } from '../src/components/reflejo/vega/data';
import { foundations } from '../src/components/reflejo/vega/solid';
import { roofPoints } from '../src/components/reflejo/vega/cubiertas';

const wall = (h:number) => ({x:0,z:0,w:4,d:.25,h,y:h/2,surface:'brick' as const,color:'#ccc'});
const enemy = (z=16) => unpackUnit([1,0,0,z*100,0,0,0,90,0,0,0,0]);
const eye = new Vector3(0,1.578,0);
const forward = new Vector3(0,0,1);
function simulation(g:Ground,z=0){
  const events:string[]=[];
  const sound = { hit(id:string){events.push(id)},emit(id:string){events.push(id)} } as unknown as Parameters<typeof director>[2];
  const fx = { trace(){},impact(){},blast(){events.push('blast')} } as unknown as Parameters<typeof director>[3];
  const score=new Score();
  const round=director(g,true,sound,fx,score,()=>{},()=>events.push('detonated'));
  const player=bodyAt(0,z),view=new Vector3(0,1.578,z);
  const step = (dt=1/60) => {score.step(dt);round.update(dt,view,forward,player)};
  return {round,score,step,events,sound,fx};
}

test('Patrol reinforcements stay beyond 42 metres, on foot and out of view',()=>{
  const {round,step}=simulation(new Ground([]));
  round.skip();
  const ids=new Set<number>();
  for(let f=0;f<140;f++){
    step(1/30);
    for(const o of round.enemies)if(!ids.has(o.id)){
      assert.ok(Math.hypot(o.x,o.z)>=42 && Math.hypot(o.x,o.z)<=58);
      assert.ok(o.z < Math.hypot(o.x,o.z)*.67);
      ids.add(o.id);
    }
  }
  assert.ok(ids.size>=8);
  round.dispose();
});

test('Four isolated ridges in the survey still get a wave from a safe, distant firing position',()=>{
  const load=(name:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+name+'.json','utf8'));
  const valley:Valley=load('valle');
  survey(valley,load('alturas-v1'));
  const rows=Object.values(valley.tiles).flatMap(([list])=>list);
  const g=new Ground([]),streets=foundations(valley,g);
  try{
    for(const id of [6012,8558,6013,15043]){
      const points=roofPoints(rows.find(row=>row[4]===id)!)!;
      const ridge=points[4].clone().lerp(points[5],.5);
      streets.focus(ridge.x,ridge.z);
      const player=bodyAt(ridge.x,ridge.z,ridge.y);
      const eye=ridge.clone().add(new Vector3(0,1.578,0));
      const gaze=new Vector3(0,0,-1);
      const {round,score,events}=simulation(g);
      const ids=new Set<number>();
      for(let f=0;f<360;f++){
        score.step(1/30);
        round.update(1/30,eye,gaze,player);
        for(const o of round.enemies)if(!ids.has(o.id)){
          ids.add(o.id);
          assert.ok(Math.hypot(o.x-ridge.x,o.z-ridge.z)>=35);
          assert.ok(g.safe(o,true));
        }
      }
      assert.equal(ids.size,10,'wave stalled at lot '+id);
      assert.ok(events.includes('rifle'),'no firing lane at lot '+id);
      round.dispose();
    }
  }finally{streets.dispose()}
});

test('Guards crouch behind a parapet, rise to fire, and leave broken cover',()=>{
  const g=new Ground([wall(1.24)]),{round,step,events}=simulation(g,-14);
  const o=enemy(2);
  o.target='home';o.timer=50;o.grenadeAt=999;
  round.enemies.push(o);
  round.receive(0,0,1);
  let concealed=false;
  for(let t=0;t<270;t++){
    step();
    if(o.cover?.phase==='hide'&&(o.crouch??0)>.95&&!o.seen)concealed=true;
    if(events.includes('rifle'))break;
  }
  assert.ok(concealed);
  assert.ok(events.includes('rifle'));
  assert.equal(o.cover?.phase,'peek');
  g.set(0,true);
  step();
  assert.equal(o.cover,undefined);
  round.dispose();
});

test('Tall cover needs a clear corner and must still exist in the active village grid',()=>{
  const g=new Ground([]),drop=g.fixtures([wall(3)]);
  const target=new Vector3(0,1.578,-14);
  const slot=coverSearch(g)(bodyAt(3.1,1.5),target,1,[]);
  assert.ok(slot && slot.hide.x<2 && slot.aim.x>2);
  assert.ok(sheltered(g,slot,target));
  drop();
  assert.equal(sheltered(g,slot,target),false);
});

test('Crouched hitbox tracks the helmet, boots stay planted, launch comes from the casting hand',()=>{
  const o=enemy();
  const rig=articulation(),data=new Float32Array(16*boneCount);
  const at=(joint:number)=>new Vector3().fromArray(data,joint*16+12);
  rig(o,0,1,data,0);
  const head=at(bones.head),boot=at(bones.boot);
  assert.ok(contact(eye,forward,o,0,20)?.head);
  o.crouch=1;
  rig(o,0,1,data,0);
  assert.ok(head.y-at(bones.head).y>.49);
  assert.ok(Math.abs(boot.y-at(bones.boot).y)<.04);
  assert.equal(contact(eye,forward,o,0,20),undefined);
  assert.ok(contact(new Vector3(0,at(bones.head).y,0),forward,o,0,20)?.head);
  const grenade=planLob(new Ground([]),1,o,bodyAt(0,0))!;
  grenade.left-=releaseIn(grenade);
  o.crouch=0;o.throwing=gesture(grenade);
  rig(o,0,1,data,0);
  assert.ok(grenade.start.distanceTo(at(bones.palm))<.27);
});

test('Throws arc over short obstacles, reject tall obstacles, warn locally and respect blast cover',()=>{
  const o=enemy(9),target=bodyAt(0,-8),g=new Ground([wall(1.24)]);
  assert.equal(planLob(new Ground([wall(7)]),1,o,target),undefined);
  const grenade=planLob(g,1,o,target)!;
  assert.ok(releaseIn(grenade)>.45);
  assert.ok(warning(grenade,target,0)!.seconds>2.65);
  assert.equal(warning(grenade,o,0),undefined);
  grenade.left-=releaseIn(grenade)+grenade.flight/2;
  assert.ok(position(grenade,new Vector3()).y>2);
  const victim={eye:new Vector3(0,1.57,-1)},origin=new Vector3(0,.1,1);
  assert.equal(exposure(g,origin,[victim]),0);
  g.set(0,true);
  const damage=exposure(g,origin,[victim]);
  assert.ok(damage>0);
  assert.equal(exposure(g,origin,[victim,victim]),damage);
});

test('A natural mobile throw survives its owner only after release and flashes once',()=>{
  for(const early of [true,false]){
    const {round,step,events,score,fx,sound}=simulation(new Ground([]));
    const o=enemy(22);
    o.target='home';o.probeAt=999;o.timer=99;
    round.enemies.push(o);
    round.receive(1,10,1);
    const scene=new Scene(),view=grenadeView(scene,sound,fx);
    let thrown=false;
    for(let i=0;i<255;i++){
      step(1/30);
      view.update(round.lob,eye,0,1/30);
      if(!thrown && round.lob && (early || releaseIn(round.lob)<0)){
        thrown=true;
        o.fall=.001;
      }
    }
    assert.ok(thrown && events.includes('light'));
    for(const event of ['detonated','blast','burst'])assert.equal(events.filter(v=>v===event).length,early?0:1);
    assert.equal(score.health<100,!early);
    view.dispose();round.dispose();
    assert.equal(scene.children.length,0);
  }
});

test('Co-op carries crouch and the live fuse through host handover without replay or duplicate damage',()=>{
  const packet:SquadPacket={host:0,state:null,events:[]};
  const room:SquadLink={squad:()=>packet,lead(state){assert.ok(validState(state));packet.state=state},assist(){}};
  const fx={hit(){},reply(){},hostile(){},struck(){},supply(){}};
  const a=simulation(new Ground([])),b=simulation(new Ground([]));
  const o=enemy();
  assert.equal(packUnit(o).length,12);
  o.crouch=.83;o.timer=99;
  a.round.enemies.push(o);
  const lob=planLob(new Ground([]),1,o,bodyAt(0,0))!;
  assert.equal(packLob({...lob,left:.0001})[9],1);
  a.round.adopt({...lob,left:.23});
  const host=squad({room,seat:0,peers:()=>[]},a.score,a.round,fx);
  const guest=squad({room,seat:1,peers:()=>[],initial:packet.state!},b.score,b.round,fx);
  assert.ok(Math.abs(b.round.enemies[0].crouch!-.83)<.001);
  assert.equal(validState({...packet.state,units:[[...packUnit(enemy()),101]]}),false);
  assert.equal(validState({...packet.state,lob:[1,1,0,0,0,0,0,5000,900,500]}),false);
  guest.receive(.25);
  assert.equal(b.score.health,100);
  assert.ok(b.round.lob && b.round.lob.left>0);
  packet.host=1;
  guest.receive(1/60);
  b.score.protection=.24;
  b.step();
  guest.flush(1/60);
  host.receive(1/60);
  assert.ok(b.score.health<100);
  assert.equal(a.score.health,b.score.health);
  packet.host=0;
  host.receive(1/60);
  a.step();
  assert.equal(a.events.filter(v=>v==='detonated').length,0);
  assert.equal(b.events.filter(v=>v==='detonated').length,1);
  a.round.dispose();b.round.dispose();
});
