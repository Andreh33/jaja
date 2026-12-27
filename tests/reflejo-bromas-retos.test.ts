import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene} from 'three';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {retos,layout,line} from '../src/components/reflejo/bromas/retos';
import {bromas} from '../src/components/reflejo/bromas';
import type {RoomClient} from '../src/components/reflejo/network/types';

function setup(){
 const scene=new Scene(),ground=new Ground([]),body=bodyAt(1000,196);
 const messages:string[]=[],voices:string[]=[];
 const game=retos(scene,ground,body,message=>messages.push(message),cue=>voices.push(cue));
 function tick(seconds:number,playing=true){
  for(let i=0;i<Math.round(30*seconds);i++)game.step(1/30,playing,false);
 }
 return {game,tick,scene,ground,body,messages,voices};
}
test('Chispa corre, para al pausar y devuelve la copia si te acercas a pie',async()=>{
 const {game,tick,scene,body,voices,messages}=setup();
 try{
  await game.start('puppy',0);
  const puppy=scene.getObjectByName('Chispa · el llavero')!;
  assert.ok(puppy.getObjectByName('Llaves escondidas'));
  const start=puppy.position.clone();
  tick(30,false);assert.ok(start.equals(puppy.position));
  tick(3);assert.ok(puppy.position.z-start.z>3);
  assert.match(game.status(),/Chispa/);
  body.z=puppy.position.z-3;
  const before=puppy.position.clone();
  tick(1.7);assert.ok(before.distanceTo(puppy.position)>1);
  Object.assign(body,puppy.position);
  tick(.3);
  assert.deepEqual(voices,['keysHide','keysFound']);
  assert.match(messages.at(-1)!,/recuperado/);
  assert.ok(game.best.puppy>0);assert.equal(game.mode,undefined);
  assert.equal(scene.children.length,0);
 }finally{game.cancel()}
});
test('Las vecinas esperan en orden, se sientan y dejan la plaza libre al acabar',async()=>{
 const {game,tick,scene,body,voices,messages}=setup();
 try{
  await game.start('chairs',0);
  tick(.1);
  assert.match(game.status(),/amarilla/);
  Object.assign(body,scene.getObjectByName('Silla azul')!.position);
  tick(1);assert.match(game.status(),/0\/3/);
  for(const name of ['amarilla','roja','azul']){
   const chair=scene.getObjectByName('Silla '+name)!;
   Object.assign(body,chair.position);
   tick(.75);
   assert.ok(chair.children[1].visible);
  }
  tick(2);
  assert.deepEqual(voices,['grannyGossip','chair']);
  assert.match(messages.at(-1)!,/Tres vecinas/);
  assert.ok(game.best.chairs>0);
  assert.equal(scene.children.length,0);
 }finally{game.cancel()}
});
test('Chispa y las sillas no atraviesan paredes ni invaden el agua',()=>{
 const ground=new Ground([{x:1000,z:199,y:1.75,h:3.5,w:8,d:.45,surface:'stone',color:'#123455'}]);
 const body=bodyAt(1000,196);
 assert.equal(line(ground,body,bodyAt(1000,202)),undefined);
 const plan=layout(ground,body,0,'puppy')!;
 assert.ok(plan&&Math.abs(plan.angle)>.48);
 ground.extension={blocked:()=>false,water:()=>2,roof:()=>0};
 assert.equal(layout(ground,body,0,'puppy'),undefined);
 assert.equal(layout(ground,body,0,'chairs'),undefined);
});
test('Salir, subir a un coche o agotar el tiempo limpian los objetos y no dan marca',async()=>{
 const {game,tick,scene}=setup();
 const pending=game.start('puppy',0);
 game.cancel();
 await pending;assert.equal(scene.children.length,0);
 await game.start('puppy',0);
 game.step(.05,true,true);
 assert.equal(scene.children.length,0);
 await game.start('chairs',0);
 tick(27);
 assert.equal(scene.children.length,0);
 assert.deepEqual(game.best,{puppy:0,chairs:0});
});
test('Solo en solitario, sin inmovilizar ningún coche ni emitir eventos de sala',()=>{
 const {body,ground,scene}=setup();
 const msgs:string[]=[];
 const driver={driving:false,inTrunk:false,vehicle:undefined,hideKeys(){throw Error('bloqueo inesperado')},
  exit(){return false},prankCar(){return undefined},boardTrunk(){return false}};
 let room:RoomClient|null=null;
 const state=bromas({scene,ground,body,camera:new PerspectiveCamera(),driver,
  room:()=>room,talk(){},notify:m=>msgs.push(m)});
 try{
  state.act('puppy');assert.equal(state.panel().challenge,'puppy');
  room={serverTime:()=>12345,sample:()=>[],play(){throw Error('evento inesperado')}} as unknown as RoomClient;
  state.step(.05,true);
  assert.equal(state.panel().challenge,undefined);
  state.act('chairs');
  assert.match(msgs.at(-1)!,/solitario/);assert.equal(state.panel().challenge,undefined);
 }finally{state.dispose()}
});
