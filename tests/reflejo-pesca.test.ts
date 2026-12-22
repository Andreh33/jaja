import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {before,test} from 'node:test';
import * as T from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {mapArrival} from '../src/components/reflejo/rendezvous';
import {pesca} from '../src/components/reflejo/pesca';
import {castAt,landing} from '../src/components/reflejo/pesca-orilla';
import {loadRivers} from '../src/components/reflejo/vega/cauces';
import {addresses,getValley} from '../src/components/reflejo/vega/data';
import {foundations} from '../src/components/reflejo/vega/solid';
import {loadTerrain} from '../src/components/reflejo/vega/altimetry';
import {contours} from '../src/components/reflejo/vega/contours';
import {aguaDePesca} from '../src/components/reflejo/vega/ribera';

const sites=[
 {x:3803.64,z:4508.58,y:0,yaw:-2.6642,name:'Río Guadiana'},
 {x:11174.47,z:-7315.89,y:0,yaw:-.6998,name:'Los Canchales'}
];
before(async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async path=>new Response(readFileSync('public'+String(path).split('?')[0]));
 try{await Promise.all([loadRivers(),loadTerrain(),getValley()])}finally{globalThis.fetch=previous}
});

test('Las llegadas del mapa sitúan a los cinco participantes junto a agua pescable',async()=>{
 const data=await getValley(),scene=new T.Scene(),ground=new Ground([]);
 const sites=addresses(data).filter(p=>p.id.startsWith('vega-local-pesca-'));
 assert.equal(sites.length,2);
 const fixtures=foundations(data,ground),terrain=contours(scene,true);
 const game=pesca(scene,ground,true);
 assert.ok(ground.extension);
 ground.extension.relativeRise=terrain.relativeRise;
 try{
  for(const place of sites){
   fixtures.focus(place.x,place.z);
   for(let seat=0;seat<5;seat++){
    const b=bodyAt();
    ground.recover(b,mapArrival(ground,place,seat));
    for(let i=0;i<34;i++)terrain.update(b.x,b.z,i/30,b.y);
    assert.ok(b.grounded&&ground.safe(b,true)&&!b.swimming);
    assert.equal(game.cue(b),'Pescar');
    const pose=game.start(b);
    assert.ok(pose);
    game.pulse(true);game.pulse(false);
    for(let j=0;j<60;j++)game.update(1/30,j/30,b,pose.yaw,pose.pitch);
    const float=scene.getObjectByName('Boya de dos tonos');
    assert.ok(float);
    const {x,y,z}=float.getWorldPosition(new T.Vector3());
    assert.ok(aguaDePesca(x,z));
    assert.ok(Math.abs(y-terrain.relativeRise(x,z)-.058)<.02);
    game.stop();
   }
  }
 }finally{game.dispose();terrain.dispose();fixtures.dispose()}
});

test('Las dos llegadas están en tierra y cada lance permitido termina en agua',()=>{
 const shore=landing();
 for(const b of sites){
  const place=shore(b);
  assert.ok(place);
  assert.ok(Math.abs(place.yaw-b.yaw)<.001);
  assert.equal(aguaDePesca(b.x,b.z),false);
  const short=castAt(b,place,b.yaw,.16),long=castAt(b,place,b.yaw,1);
  assert.ok(short&&long&&short.far+2<long.far);
  for(const delta of [-2,-.4,0,.4,2]){
   const cast=castAt(b,place,b.yaw+delta,.91);
   assert.ok(cast);
   for(const r of [cast.lip,(cast.lip+cast.far)/2,cast.far]){
    const x:number=b.x-r*Math.sin(cast.yaw),z:number=b.z-r*Math.cos(cast.yaw);
    assert.ok(aguaDePesca(x,z));
    assert.equal(shore({x,z,y:0}),undefined);
   }
  }
 }
});

function session(hz:number,index:number,mobile:boolean){
 const scene=new T.Scene(),game=pesca(scene,new Ground([]),mobile);
 const b=sites[index];
 assert.equal(game.cue({x:1,y:0,z:1}),undefined);
 assert.equal(game.start({...b,y:2}),undefined);
 assert.equal(game.cue(b),'Pescar');
 assert.equal(scene.children.length,0);
 const pose=game.start(b);
 assert.ok(pose);
 const {yaw,pitch}=pose;
 assert.equal(game.status().title,b.name);
 const tick=()=>game.update(1/hz,0,b,yaw,pitch);
 const seconds=(n:number)=>{for(let i=0;i<Math.round(hz*n);i++)tick()};
 const until=(button:string)=>{
  for(let i=0;i<hz*14&&game.status().button!==button;i++)tick();
  assert.equal(game.status().button,button);
 };
 const launch=()=>{
  game.pulse(true);seconds(.91);game.pulse(false);
  assert.equal(game.status().button,'Lance');
 };
 const finish=()=>{
  game.stop();
  assert.equal(game.active,false);
  assert.equal(scene.children[0].visible,false);
  game.dispose();assert.equal(scene.children.length,0);
 };
 return {scene,game,b,yaw,pitch,tick,seconds,until,launch,finish};
}

for(const hz of [24,30,60,144]){
 test('Se puede clavar, dosificar la tensión y sacar especies distintas a '+hz+' Hz',()=>{
  const {scene,game,b,yaw,pitch,tick,seconds,until,launch,finish}=session(hz,hz<60?1:0,hz<60);
  const species=new Set<string>();
  for(let i=0;i<6;i++){
   launch();until('Clavar');
   const frozen=game.status();
   for(let j=0;j<90;j++)game.update(0,1000+j,b,yaw,pitch);
   assert.deepEqual(game.status(),frozen);
   game.pulse(true);
   for(let j=0;j<hz*18&&game.status().button!=='Repetir';j++){
    const t=game.status().meter;
    if(t!==undefined){
     assert.ok(t>=0&&t<=1);
     if(t>.75)game.pulse(false);
     if(t<.34)game.pulse(true);
    }
    tick();
   }
   game.pulse(false);
   const {score,title}=game.status();
   assert.match(score,/ · \d+ cm · \d+,\d\d kg$/);
   if(i===0)assert.equal(title,'¡Nuevo récord!');
   species.add(score.split(' · ')[0]);
   scene.updateMatrixWorld(true);
   scene.traverseVisible(object=>{
    assert.ok(object.matrixWorld.elements.every(Number.isFinite));
    if(object instanceof T.Mesh)assert.ok(object.geometry.attributes.position.array.every(Number.isFinite));
   });
   seconds(.39);
  }
  assert.equal(species.size,4);
  game.stop();game.start(sites[hz<60?0:1]);
  assert.match(game.status().score,/6 capturas · Récord/);
  finish();
 });
}

test('Anticiparse, ignorar una picada, tensar de más y dejar el sedal flojo permiten reintentar',()=>{
 const {game,seconds,until,finish}=session(30,0,true);
 const tap=()=>{game.pulse(true);game.pulse(false)};
 tap();until('Esperar');tap();
 assert.equal(game.status().score,'Demasiado pronto');
 seconds(.4);tap();until('Clavar');seconds(2.4);
 assert.equal(game.status().score,'El pez se escapó');
 seconds(.4);tap();until('Clavar');game.pulse(true);seconds(3);
 assert.equal(game.status().score,'Se rompió el sedal');
 game.pulse(false);tap();until('Clavar');tap();seconds(4);
 assert.equal(game.status().score,'Se soltó el anzuelo');
 finish();
});
