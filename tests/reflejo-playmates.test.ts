import {test} from 'node:test';
import assert from 'node:assert/strict';
import { Scene,PerspectiveCamera,Vector3 } from 'three';
import { build } from '../src/components/reflejo/casa/model';
import { living } from '../src/components/reflejo/casa/living';
import { validPlan,initial,world,plots,placeObject,addToPlan } from '../src/components/reflejo/casa/plan';
import { buggy } from '../src/components/reflejo/casa/buggy';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { Pose } from '../src/components/reflejo/paseantes/motionPose';
import { formation,perform,verbena } from '../src/components/reflejo/verbena/patio';
import { silla } from '../src/components/reflejo/verbena/silla';

function home(kind:'dog'|'cat'|'cavy'){
  const plan=initial(1);
  addToPlan(plan,{...placeObject(plan,kind,6,9),gear:15,name:'Trasto'});
  if(kind==='cat')addToPlan(plan,placeObject(plan,'low',7.4,9));
  const model=build(plan);
  const scene=new Scene(),ground=new Ground([]);
  const body=bodyAt();
  Object.assign(body,world(1,6,10),{y:.12,grounded:true});
  const sites=new Map([[1,{plan,model}]]);
  const replies:string[]=[];
  const log=(msg:string)=>{replies.push(msg)};
  const life=living(sites,body,{ground,scene,owner:()=>1,angle:()=>plots[1][4],pitch:()=>-.6,
    say:log,talk:log,pet:log,hit:log,menu(){},home:()=>plan,save:()=>'',stealRadar:(x,z)=>({x,z,taken:true})});
  return {scene,model,life,plan,replies,body};
}

test('Accesorios · cuatro combinaciones simultáneas solo en animales',()=>{
  const {plan,model,life}=home('dog');
  assert.equal(validPlan(plan),true);
  assert.equal(plan.objects[0].gear,15);
  for(const gear of [-1,16,5.5]){
    plan.objects[0].gear=gear;
    assert.equal(validPlan(plan),false);
  }
  const furniture=initial();
  addToPlan(furniture,{...placeObject(furniture,'chair',6,10),gear:1});
  assert.equal(validPlan(furniture),false);
  life.dispose();model.dispose();
});
test('Perro · tres caricias, seguimiento, robo del radar, sin dobles',()=>{
  const {scene,model,life,replies,body}=home('dog');
  assert.match(life.cue()!,/Trasto/);
  for(let i=0;i<3;i++)life.start();
  assert.ok(replies.includes('followDog'));
  assert.equal(model.pets[0].root.visible,false);
  life.update(1/60);
  assert.ok(replies.includes('radarDog'));
  assert.ok(scene.getObjectByName('Radar portátil')?.visible);
  body.z+=32;
  life.update(1/60);
  assert.ok(scene.children[0].position.distanceTo(new Vector3(body.x,body.y,body.z))<4);
  life.dispose();model.dispose();
  assert.equal(scene.children.length,0);
});
test('Gato · sube a una mesa, tira la taza al suelo y reanuda el paseo',()=>{
  const {model,life,replies}=home('cat');
  life.start();
  assert.equal(model.pets[0].controlled,true);
  for(let i=0;i<18;i++)life.update(.1);
  const top=model.pets[0].root.position.y;
  assert.ok(top>.4);
  for(let i=0;i<14;i++)life.update(.1);
  assert.ok(replies.includes('catPrank'));
  assert.ok(model.root.getObjectByName('Taza de cerámica')!.parent!.position.y<top);
  for(let i=0;i<31;i++)life.update(.1);
  assert.equal(model.pets[0].controlled,false);
  assert.equal(model.root.getObjectByName('Taza de cerámica'),undefined);
  life.dispose();model.dispose();
});
test('Cobaya · dos caricias, movimiento, cámara y devolución del mando',()=>{
  const {scene,model,life,replies}=home('cavy');
  life.start();
  assert.match(life.cue()!,/Pilotar/);
  life.start();assert.ok(replies.includes('cavyCar'));
  const camera=new PerspectiveCamera();
  assert.ok(life.rc&&life.active);
  for(let i=0;i<60;i++)life.steer(1/60,1,.21);
  life.camera(camera);
  assert.ok(camera.position.length()>35);
  assert.ok(parseInt(life.status().score)>5);
  life.pulse(true);
  assert.ok(!life.rc&&model.pets[0].root.visible);
  assert.equal(scene.children.length,0);
  life.dispose();model.dispose();
});
test('Radiocontrol · no atraviesa paredes ni se aleja más de 66 m',()=>{
  const scene=new Scene(),ground=new Ground([{x:0,z:3,y:1,w:6,h:2,d:.1,surface:'stone',color:'#656565'}]);
  const item=placeObject(initial(),'cavy',1,5);
  const car=buggy(scene,ground,item,{x:0,y:0,z:0,yaw:0});
  for(let i=0;i<240;i++)car.step(1/60,1,0);
  assert.ok(car.range<3);
  car.dispose();
  const free=buggy(scene,new Ground([]),item,{x:3150,y:0,z:1000,yaw:0});
  for(let i=0;i<300;i++)free.step(.1,1,0);
  assert.ok(free.range<=66&&free.range>64);
  free.dispose();
});
test('Silla de Iván · a pie, sobre coche en marcha y bajada segura',()=>{
  const scene=new Scene(),ground=new Ground([]),body=bodyAt(0,0);
  const cars=[{id:2,x:23,y:0,z:-2,h:1.55,w:1.86,d:4.2,speed:5,bus:false,yaw:0}];
  const seat=silla(scene,ground,body,()=>cars,()=>{});
  assert.equal(seat.deploy(0),undefined);
  assert.ok(seat.active&&seat.placement!.y<1.6);
  seat.pulse(true);assert.equal(seat.active,false);
  cars[0].x=0;
  seat.deploy(0);
  assert.ok(seat.placement!.y>2.6);
  cars[0].z=-1;seat.update(.1);
  assert.equal(body.z,-1);
  seat.stop();
  assert.ok(Math.abs(body.x)>1);
  seat.dispose();
  assert.equal(scene.children.length,0);
});
test('Verbena · coreografía a cuatro, esquiva mobiliario y libera la escena',()=>{
  const plan=initial();
  addToPlan(plan,placeObject(plan,'pool',2,2));
  const spots=formation(plan);
  assert.equal(spots.length,4);
  assert.ok(spots.every(p=>Math.max(Math.abs(p.x-2),Math.abs(p.z-2))>1.3));
  const pose=new Pose();
  for(let t=0;t<23;t+=.2)for(let id=0;id<4;id++){
    perform(pose,id,t,1,spots[id]);
    assert.ok(pose.point.every(v=>Number.isFinite(v.length())));
    assert.ok(pose.rotation.every(q=>Math.abs(q.length()-1)<.00001));
  }
  const scene=new Scene(),event=verbena(scene,true);
  event.step(1,2110000,true,plan);
  assert.ok(scene.children[0].visible);
  event.step(undefined,2111000,false);
  assert.ok(!scene.children[0].visible);
  event.dispose();assert.equal(scene.children.length,0);
});
