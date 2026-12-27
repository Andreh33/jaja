import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,SkinnedMesh} from 'three';
import {memoria,localChronicle,knownResidents} from '../src/components/reflejo/pueblo/memoria';
import {gestures} from '../src/components/reflejo/pueblo/gestos';
import {vecinos} from '../src/components/reflejo/pueblo/vecinos';
import {elders,balconies} from '../src/components/reflejo/pueblo/sitios';
import {sellers} from '../src/components/reflejo/pueblo/negocios';
import {Ground} from '../src/components/reflejo/ground';

function fakeStore(value=''){
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem(){return value},setItem(_:string,v:string){value=v},
 }});
 return {stored:()=>value,restore(){
  if(previous)Object.defineProperty(globalThis,'localStorage',previous);else Reflect.deleteProperty(globalThis,'localStorage');
 }};
}

test('El vecindario recuerda personas y coches por municipio y comerciante, sin almacenar ubicaciones',()=>{
 const store=fakeStore();
 try{
  let now=Date.now()-40000;
  const n=elders[0],stall=sellers[2];
  const m=memoria(()=>now);
  m.remember('family',n.x,n.z);
  m.remember('bargain',stall.x,stall.z);
  m.remember('family',n.x,n.z,undefined,'andres');
  m.remember('newsPolice',n.x,n.z,10);
  m.remember('newsPolice',n.x,n.z,10);
  now+=31000;
  m.remember('newsPolice',n.x,n.z,10);
  m.flush();
  assert.ok(!store.stored().includes(String(n.x)));
  const after=memoria();
  assert.equal(after.familiarity(stall),1);
  assert.equal(after.familiarity(sellers[3]),0);
  assert.equal(after.familiarity(n),1);
  assert.equal(after.familiarity(elders[1]),0);
  assert.ok(knownResidents().has('andres'));
  assert.equal(after.seenCar(10,n.x,n.z),true);
  assert.match(after.rumor(balconies[0])!,/Sierra/);
  assert.equal(after.rumor(balconies[2]),undefined);
  const papers=localChronicle();
  assert.equal(papers.length,4);assert.equal(papers[0].count,2);
  assert.match(papers[0].detail,/Sierra/);
  assert.equal(memoria(()=>now+8*86400000).familiarity(n),0);
 }finally{store.restore()}
});

test('El diario ignora entradas dañadas, caducadas, futuras y nombres manipulados',()=>{
 const now=Date.now();
 const ok={at:now,area:'puebla',count:1,cue:'family'};
 const store=fakeStore(JSON.stringify([{...ok,at:0},{...ok,at:now+60000},{...ok,cue:'__proto__'},
  {...ok,who:'constructor'},{...ok,area:'constructor'},null,ok]));
 try{assert.equal(localChronicle().length,1)}finally{store.restore()}
});

test('El saludo termina aunque sigas delante. Al perder el contacto se recupera sin teletransporte',()=>{
 const move=gestures(elders[0]);
 let highest=0;
 for(let i=0;i<140;i++){
  const pose=move(i/30,.8,2,false,false,true,true);
  highest=Math.max(highest,pose.wave);
  if(i===2)assert.ok(pose.head>pose.torso&&pose.eyes>0);
  if(i>75)assert.equal(pose.wave,0);
 }
 assert.ok(highest>.65);
 const rear=move(4.7,3.1,2,false,false,true,true);
 assert.ok(rear.head<.81&&rear.head>.1);
 assert.equal(move(4.8,0,2,false,false,false,true).wave,0);
});

test('Una vecina se gira hacia quien habla y permanece callada durante la respuesta',()=>{
 const step=gestures(balconies[1]);
 for(let i=0;i<30;i++)step(i/30,.14,9,false,false,true,false,undefined,-1.2);
 const s=step(1,.14,9,false,false,true,false,undefined,-1.2);
 assert.ok(s.head<-.6);assert.equal(s.opening,0);
});

test('Primer plano con mirada, articulación y alturas propias, sin cambiar las anclas de la escena',()=>{
 const scene=new Scene(),mouth={speaking:true,opening:.68};
 const driver={selected:0,carHits:0,pedestrianHits:0,driving:false,taking:false,vehicle:undefined,carOnly:false};
 const view=vecinos(scene,new Ground([]),false,elders,new Map([[elders[0],mouth]]));
 try{
  const owner=scene.getObjectByName('Vegas Bajas · Cosas de pueblo')!;
  view.update(1,elders[0],undefined,driver,false);
  const actor=owner.children[1],face=actor.children[0] as SkinnedMesh;
  assert.equal(face.morphTargetInfluences![0],.68);
  assert.ok(face.geometry.morphAttributes.position![2].array.some(v=>v!==0));
  mouth.opening=0;view.update(1.05,elders[0],undefined,driver,false);
  assert.equal(face.morphTargetInfluences![0],0);
  view.update(2,elders[1],undefined,driver,false);
  assert.notEqual(face.scale.y,owner.children[2].children[0].scale.y);
  assert.equal(actor.position.y,elders[0].y);
 }finally{view.dispose()}
});
