import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {crossings} from '../src/components/reflejo/paseantes/crossings';
import {motion} from '../src/components/reflejo/paseantes/motion';
import type {Person} from '../src/components/reflejo/paseantes/rig';
import {plazaReaction} from '../src/components/reflejo/vega/cristian';
import {neighbours} from '../src/components/reflejo/vega/neighbours';
import {foundations} from '../src/components/reflejo/vega/solid';
import {addresses,type Valley} from '../src/components/reflejo/vega/data';
import {mapArrival} from '../src/components/reflejo/rendezvous';

const dt=1/60;
const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
function fixture(ground=new Ground([])){
  const scene=new Scene();
  const person:Person={resident:'cristian',id:18,scale:1.02,body:bodyAt(0,0),yaw:0,
    speed:0,distance:0,talk:0,look:0,stunned:false};
  const player=bodyAt(0,-1.1);
  const reaction=plazaReaction(scene,ground,person);
  const rig=motion(ground,person);
  const bat=scene.getObjectByName('Cristian · bate de madera')!;
  let draws=0,hits=0;
  reaction.onBat(p=>{assert.equal(p,person);draws++});
  reaction.onStrike(()=>{hits++;return true});
  function tick(count=1){
    for(let i=0;i<count;i++){
      reaction.hide();
      reaction.update(dt,player,[]);
      rig.update(dt,i*dt,0);
      reaction.pose(rig.rig);
      if(!bat.visible)continue;
      const hand=new Vector3(0,-.082,0).applyMatrix4(rig.rig[8]);
      assert.ok(hand.distanceTo(bat.position)<1e-5);
      const elbow=new Vector3().setFromMatrixPosition(rig.rig[7]);
      const wrist=new Vector3().setFromMatrixPosition(rig.rig[8]);
      assert.ok(Math.abs(wrist.distanceTo(elbow)-.251*person.scale)<1e-5);
    }
  }
  return {person,player,reaction,bat,tick,get draws(){return draws},get hits(){return hits}};
}

test('Cristian espera a levantarse, desenfunda una vez y el golpe tiene recorrido y recuperación',t=>{
  const f=fixture();t.after(f.reaction.dispose);
  f.tick(80);assert.equal(f.draws,0);assert.equal(f.bat.visible,false);
  f.person.stunned=true;
  f.reaction.provoke();f.tick(10);assert.equal(f.draws,0);
  f.person.stunned=false;
  for(let i=0;i<80;i++)f.reaction.update(dt,null,[]);
  assert.equal(f.draws,0);
  f.tick(40);
  assert.equal(f.draws,1);assert.equal(f.hits,0);
  const back=f.bat.quaternion.clone();
  f.tick(13);assert.equal(f.hits,1);
  assert.ok(back.angleTo(f.bat.quaternion)>.95);
  f.tick(140);assert.equal(f.draws,1);assert.equal(f.hits,1);
  assert.equal(f.person.hostile,false);assert.equal(f.bat.visible,false);
});

test('Es posible esquivar el golpe, escapar o interrumpir la persecución al coger un vehículo',t=>{
  const f=fixture();t.after(f.reaction.dispose);
  f.reaction.provoke();f.tick(44);
  f.player.x=2;f.tick(36);
  assert.equal(f.hits,0);
  f.tick(25);assert.ok(f.person.body.x>.2);
  f.reaction.update(dt,undefined,[]);
  assert.equal(f.person.hostile,false);
  f.reaction.provoke();f.player.x=47;f.tick();
  assert.equal(f.person.hostile,false);assert.equal(f.hits,0);
});

test('Ni el bate ni los pies atraviesan el muro en fotogramas largos',t=>{
  const ground=new Ground([{x:0,y:1,z:-.57,w:25,d:.05,h:2.4,surface:'brick',color:'#ffffff'}]);
  const f=fixture(ground);t.after(f.reaction.dispose);
  f.reaction.provoke();
  for(let i=0;i<80;i++){
    f.reaction.update(.12,f.player,[]);
    assert.ok(ground.safe(f.person.body));
    assert.ok(f.person.body.z>-.57);
  }
  assert.equal(f.hits,0);
});

for(const mobile of [false,true])test('Plaza de Montijo · impacto, persecución y empujón físico en '+(mobile?'móvil':'PC'),t=>{
  const scene=new Scene(),ground=new Ground([]),base=foundations(data,ground);
  const plaza=addresses(data).find(p=>p.id==='vega-plaza-0')!;
  base.focus(plaza.x,plaza.z);
  const place=mapArrival(ground,plaza,0);
  const player=bodyAt(place.x,place.z,place.y);
  const population=neighbours(scene,ground,mobile);
  t.after(()=>{population.dispose();base.dispose()});
  const camera=new PerspectiveCamera(65,mobile?.49:1.8,.05,1100);
  const road=crossings(ground,player,()=>assert.fail('El bate no derriba edificios'),()=>[]);
  let draws=0,hits=0,time=1800000000000;
  population.onBat(p=>{assert.equal(p.resident,'cristian');draws++});
  population.onStrike((x,z)=>{hits++;return road.bat(x,z)});
  camera.position.set(player.x,player.y+1.55,player.z);
  camera.rotation.set(0,place.yaw,0,'YXZ');
  population.update(time,camera,[],player);
  const p=population.people.find(p=>p.resident==='cristian')!;
  assert.ok(p.speed>0&&ground.safe(p.body,true)&&ground.safe(player,true));
  const point=new Vector3(p.body.x,p.body.y+1.25,p.body.z);
  const dir=point.clone().sub(camera.position).normalize();
  assert.equal(draws,0);assert.ok(!p.hostile);
  assert.ok(population.impact(point,mobile?1.88:6.7,mobile ? .25 : 1,dir)>0);
  assert.ok(p.stunned&&p.hostile);
  let ran=false,seen=false;
  for(let i=0;i<320&&!hits;i++){
    population.update(time+=1000/30,camera,[],player);
    if(!p.stunned&&p.speed>3)ran=true;
    if(scene.getObjectByName('Cristian · bate de madera')!.visible)seen=true;
  }
  assert.equal(draws,1);assert.equal(ran,true);
  assert.equal(seen,true);assert.equal(hits,1,JSON.stringify({body:p.body,player}));
  assert.equal(player.grounded,false);assert.ok(player.vy>0);
  assert.equal(road.bat(1,0),false);
  for(let i=0;i<110;i++)road.step(dt);
  assert.ok(player.grounded&&ground.safe(player));
  assert.ok(Math.hypot(player.x-place.x,player.z-place.z)>.9);
  population.reset();assert.equal(p.hostile,false);
  assert.equal(scene.getObjectByName('Cristian · bate de madera')!.visible,false);
  population.update(time+=100,camera,[],player);
  const {x,y,z}=p.body;
  assert.ok(population.remoteHit({id:p.id+256,x,y,z,yaw:0,vx:1,vy:1,vz:1,dx:0,dy:1,dz:0}));
  assert.ok(p.stunned&&!p.hostile,'el golpe de un amigo no debe provocar que persiga al jugador local');
});
