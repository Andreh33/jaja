import test from 'node:test';
import assert from 'node:assert/strict';
import { Object3D, Scene, Vector3 } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { heroes, type HeroEvent } from '../src/components/reflejo/heroes';
import { projectileContact } from '../src/components/reflejo/heroes/contact';
import { Arena } from '../src/components/reflejo/network/arena';
import type { Player } from '../src/components/reflejo/network/types';
import { hits } from '../src/components/reflejo/paseantes/impact';
import { motion } from '../src/components/reflejo/paseantes/motion';
import type { Person } from '../src/components/reflejo/paseantes/rig';
import { oddities } from '../src/components/reflejo/powers/throws';
import { instrument } from '../src/components/reflejo/sound';

const wall={x:28,y:2.5,z:-3.75,w:7,h:5,d:.04,surface:'brick' as const,color:'#ccc'};
const eye=new Vector3(28,1.53,0), aim=new Vector3(0,0,-1);

function trio(blocked=false) {
  const ground=new Ground(blocked?[wall]:[]);
  const breaks:number[]=[], events: HeroEvent[]=[];
  const group=[0,-2,-4.12].map((z,seat)=>{
    const body=bodyAt(28,z), link=new Arena(), id='abc'[seat].repeat(24);
    const actor=heroes(ground,body,event=>{
      events.push(event);
      assert.ok(link.send(event));
    },()=>{},{
      wall(_point,piece,speed,thrown){ assert.ok(thrown && speed>7); breaks.push(piece.id); },
      walker:()=>false
    });
    return {body,actor,id,seat,link,connection:id.slice(0,1)};
  });
  function flush() {
    const peers=group.map(({body,id,seat}):Player=>({
      id,seat,avatar:{kind:0,color:0},online:true,pose:{...body,yaw:0,pitch:0,action:0}
    }));
    for (const p of group) p.actor.sync(p.id,peers.filter(q=>q.id!==p.id));
    for (const from of group) {
      const volley=from.link.request();
      for (const p of group) if (p!==from) {
        p.link.receive(from,volley);
        p.link.receive(from,volley);
      }
      from.link.ack(volley);
    }
    for (const p of group) for (const turn of p.link.read()??[]) {
      const accepted=p.actor.receive(turn.from,turn.event as HeroEvent);
      assert.equal(accepted,(turn.event as HeroEvent).to===p.id);
    }
  }
  function run(frames:number,hz:number) {
    for(let i=0;i<frames;i++) {
      flush();
      for(const p of group) if(!p.actor.step(1/hz)) ground.advance(p.body,1/hz);
    }
    flush();
  }
  flush();
  assert.ok(group[0].actor.grab(eye,aim));
  flush();
  assert.equal(group[1].actor.heldBy,group[0].id);
  assert.ok(group[0].actor.punch(eye,aim,.65));
  flush();
  return {group,run,events,breaks};
}

test('A lanza a B contra C. Un solo aviso incluso al duplicar paquetes, caída y recuperación',()=>{
  for (const hz of [30,60,120]) {
    const {group:[a,b,c],run,events}=trio();
    const speed=Math.abs(b.body.vz);
    run(Math.ceil(.13*hz),hz);
    assert.ok(c.actor.thrown && c.body.vz<-4 && c.body.y>0);
    assert.ok(Math.abs(b.body.vz)<speed*.65);
    const avatar=new Object3D();
    c.actor.pose(avatar,0);
    assert.ok(Math.abs(avatar.rotation.x)>.1);
    run(hz*3,hz);
    assert.deepEqual(events.map(e=>e.kind),['grab','throw','bump']);
    assert.equal(events[2].to,c.id);
    for(const p of [a,b,c]) assert.ok(!p.actor.thrown && p.body.grounded);
  }
});

test('Un tabique recibe el impacto del segundo jugador sin transmitirlo al tercero',()=>{
  const {group:[,b,c],run,events,breaks}=trio(true);
  run(180,60);
  assert.deepEqual(breaks,[0]);
  assert.equal(events.some(e=>e.kind==='bump'),false);
  assert.equal(c.body.z,-4.12);
  assert.ok(!b.actor.thrown&&b.body.z>wall.z);
});

function shot(blocked:boolean,hz:number) {
  const scene=new Scene(), ground=new Ground(blocked?[wall]:[]);
  const npc:Person={id:1,body:bodyAt(28,-4.12),speed:0,scale:1,yaw:0,distance:0,talk:0,look:0,stunned:false};
  const rig=motion(ground,npc);
  const impacts:Vector3[]=[];
  const crowd=hits(ground,[npc],()=>rig.rig,(_person,v,point)=>{
    rig.launch(v,point);
    impacts.push(v.clone());
  });
  const hitPeople=projectileContact(crowd,()=>false);
  const contact=hitPeople(eye,aim,3.7,23,.72);
  assert.equal(contact,!blocked);
  impacts.length=0;
  rig.reset();
  type Tools=Parameters<typeof oddities>[2];
  const tools:Pick<Tools,'hitPeople'|'detonate'|'strikeWall'>={hitPeople,detonate:()=>0,strikeWall:()=>0};
  const fx=oddities(scene,ground,tools as Tools,instrument(ground));
  const from=bodyAt(28,0);
  fx.cast('megias-frutas',eye,new Vector3(0,-.17,-1).normalize());
  for(let i=0;i<.23*hz;i++) {
    fx.update(1/hz,i/hz,from);
    rig.update(1/hz,i/hz,0);
  }
  fx.dispose();
  return {impacts,npc};
}
test('Un objeto en vuelo derriba al peatón antes de tocar el suelo. El muro protege incluso con radio amplio',()=>{
  for (const hz of [30,60,120]) {
    const hit=shot(false,hz);
    assert.equal(hit.impacts.length,1);
    assert.ok(hit.npc.stunned&&hit.impacts[0].z<-4);
    const safe=shot(true,hz);
    assert.ok(!safe.npc.stunned);
    assert.equal(safe.impacts.length,0);
  }
});
