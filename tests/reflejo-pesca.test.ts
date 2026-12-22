import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {before,test} from 'node:test';
import * as T from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {mapArrival} from '../src/components/reflejo/rendezvous';
import {pesca} from '../src/components/reflejo/pesca';
import {canoas,amarres} from '../src/components/reflejo/canoa';
import {basicGear,lures,methods} from '../src/components/reflejo/pesca-reglas';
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
    assert.equal(game.status().button,'Lanzar');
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
  game.pulse(true);game.pulse(false);
  assert.equal(game.status().button,'Lanzar');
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
 const prepare=()=>{tap();assert.equal(game.status().button,'Lanzar');tap()};
 prepare();until('Esperar');tap();
 assert.equal(game.status().score,'Demasiado pronto');
 seconds(.4);prepare();until('Clavar');seconds(2.4);
 assert.equal(game.status().score,'El pez se escapó');
 seconds(.4);prepare();until('Clavar');game.pulse(true);seconds(3);
 assert.equal(game.status().score,'Se rompió el sedal');
 game.pulse(false);prepare();until('Clavar');tap();seconds(4);
 assert.equal(game.status().score,'Se soltó el anzuelo');
 finish();
});

for(const aboard of [false,true])test('El lance admite desplazamiento y la recogida vuelve al pescador '+(aboard?'en canoa':'a pie'),()=>{
 const scene=new T.Scene(),ground=new Ground([]),canoe=canoas(scene,ground,true);
 const bank=sites[0],b=bodyAt(bank.x,bank.z);
 const gear={...basicGear,method:2,lure:1,line:3,reel:3};
 let caught=false;
 const game=pesca(scene,ground,true,undefined,{
  boat:()=>canoe.active?canoe.eye:undefined,gear:()=>gear,catch:()=>{caught=true},
 });
 try{
  if(aboard){
   b.x=amarres[0].x;b.z=amarres[0].z;
   assert.ok(canoe.start(b));canoe.fishing(true);
  }
  const pose=game.start(b,aboard?amarres[0].yaw:bank.yaw)!;
  const origin={x:b.x,z:b.z};
  const buoy=()=>scene.getObjectByName('Boya de dos tonos')!.getWorldPosition(new T.Vector3());
  const tick=()=>game.update(1/60,0,b,pose.yaw,pose.pitch);
  game.pulse(true);game.pulse(false);
  for(let i=0;i<30;i++)tick();
  const hand=scene.getObjectByName('Guante · recoger cebo')!;
  assert.ok(hand.visible);
  game.pulse(true);game.pulse(false);
  for(let i=0;i<78;i++)tick();
  assert.ok(!hand.visible);
  const first=buoy();
  for(let i=0;i<120;i++){
   if(aboard)canoe.step(1/60,1,0);
   else{b.x+=.083*Math.cos(bank.yaw);b.z-=.083*Math.sin(bank.yaw)}
   tick();
  }
  const second=buoy();
  assert.ok(Math.hypot(b.x-origin.x,b.z-origin.z)>6.4);
  assert.ok(Math.hypot(first.x-second.x,first.z-second.z)<.2);
  assert.ok(aguaDePesca(second.x,second.z));
  for(let i=0;i<300&&game.status().button!=='Clavar';i++)tick();
  assert.equal(game.status().button,'Clavar');
  game.pulse(true);
  let end=Infinity;
  for(let i=0;i<900&&!caught;i++){
   const {tension}=game.status();
   if(tension!==undefined){
    if(tension>.72)game.pulse(false);
    if(tension<.35)game.pulse(true);
    const point=buoy();
    end=Math.hypot(b.x-point.x,b.z-point.z);
   }
   tick();
  }
  assert.ok(caught);
  assert.ok(end<(aboard?3:4.2));
  game.resolve(true);
  game.pulse(true);game.pulse(false);
  game.pulse(true);game.pulse(false);
  b.x+=130;tick();assert.equal(game.status().score,'Te alejaste del lance');
 }finally{game.dispose();canoe.dispose()}
});

for(const mobile of [false,true])test('Cada cebo se recoge en la mano y sigue a la cámara antes de lanzar en '+(mobile?'móvil':'PC'),()=>{
 const scene=new T.Scene(),player=bodyAt(sites[0].x,sites[0].z);
 const camera=new T.PerspectiveCamera(mobile?79:68,mobile?.44:1.75,.055,835);
 let gear=basicGear;
 const game=pesca(scene,new Ground([]),mobile,undefined,{gear:()=>gear,boat:()=>undefined,catch(){}});
 try{
  assert.ok(game.start(player));
  const hand=scene.getObjectByName('Guante · recoger cebo')!;
  for(const [method,m] of methods.entries())for(const lure of m.lures){
   gear={...basicGear,method,lure};
   game.update(1/60,0,player,0,0);
   assert.equal(game.status().button,'Cebo');
   assert.ok(!hand.visible);
   game.pulse(true);
   for(let i=0;i<35;i++)game.update(1/60,0,player,0,0);
   game.pulse(false);
   assert.equal(game.status().button,'Lanzar');
   assert.ok(game.status().hint.includes(lures[lure].name));
   const mesh=scene.getObjectByName('Aparejo · '+lures[lure].name+(method===3?' con plomo':''))!;
   assert.ok(hand.visible&&mesh.visible);
   for(const pitch of [-1.12,-.19,.8]){
    const yaw=1.2+pitch;
    player.x+=.12;
    game.update(1/30,0,player,yaw,pitch);
    camera.position.copy(hand.parent!.position);camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
    const pos=mesh.getWorldPosition(new T.Vector3());
    assert.ok(pos.distanceTo(hand.getWorldPosition(new T.Vector3()))<.12);
    pos.project(camera);
    assert.ok(Math.max(Math.abs(pos.x),Math.abs(pos.y))<.8);
   }
  }
  game.stop();
  assert.ok(!hand.parent!.visible);
 }finally{game.dispose()}
});
