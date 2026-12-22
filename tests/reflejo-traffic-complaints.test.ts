import assert from 'node:assert/strict';
import test,{type TestContext} from 'node:test';
import {Group,Mesh,Scene,SkinnedMesh,Sprite} from 'three';
import {Ground} from '../src/components/reflejo/ground';
import {roadTraffic} from '../src/components/reflejo/traffic';
import {complaints} from '../src/components/reflejo/traffic/complaints';
import {commuterBase} from '../src/components/reflejo/vehicles/force-impact';
import {trafficSize} from '../src/components/reflejo/vehicles/traffic-physics';
import {rush} from '../src/components/reflejo/vega/rush';
import type {Valley} from '../src/components/reflejo/vega/data';

const actor='Conductor · Reclamación',phrase='¿Dónde te has sacado el carnet?';
function environment(t:TestContext,spanish:boolean){
 const noop=()=>{};
 const ctx={scale:noop,fillRect:noop,fillText:noop,save:noop,restore:noop,beginPath:noop,rect:noop,clip:noop};
 const spoken:SpeechSynthesisUtterance[]=[];
 const speech={
  speaking:false,cancel(){speech.speaking=false},
  getVoices:()=>[{lang:'es-ES',localService:false},{lang:spanish?'es-ES':'en-GB',localService:true}],
  speak(line:SpeechSynthesisUtterance){spoken.push(line);speech.speaking=true},
 };
 class Line {constructor(public text:string){}}
 const window={speechSynthesis:speech,SpeechSynthesisUtterance:Line};
 for(const [key,value] of Object.entries({window,Image:class {},document:{createElement:()=>({getContext:()=>ctx})}})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(()=>previous?void Object.defineProperty(globalThis,key,previous):void Reflect.deleteProperty(globalThis,key));
 }
 return {speech,spoken};
}

test('Distrito · tras el choque el conductor abre, gesticula, habla una vez y regresa al asiento',t=>{
 const {speech,spoken}=environment(t,true);
 const scene=new Scene(),ground=new Ground([{...trafficSize(5),x:0,z:0,ry:0,traffic:5,automobile:'occasion',fixed:true,surface:'steel',color:'#aaaaaa'}]);
 const mix={emit(){},voiceVolume:.25};
 const ride=roadTraffic(scene,ground,false,mix);
 t.after(()=>ride.dispose());
 let player={x:0,y:0,z:0},frame=0;
 const until=(end:number)=>{for(;frame<=end;frame++)ride.advance(18000+frame*1000/60,player,[],true)};
 until(0);
 const start=ride.motion(0)!;
 player={x:start.x-4,y:0,z:start.z-1};
 ride.impact(0,-2,9,2);
 until(92);
 assert.equal(scene.getObjectByName(actor),undefined);
 until(140);
 const person=scene.getObjectByName(actor);
 assert.ok(person instanceof SkinnedMesh);
 const hips=person.skeleton.bones[0].position,hand=person.skeleton.bones[5].position;
 assert.ok(hips.y<.65);
 until(192);
 assert.ok(hips.y>.86&&hips.x>1.3);
 const caption=scene.getObjectByName(phrase);
 assert.ok(caption instanceof Sprite&&caption.visible);
 const before=hand.clone();
 until(220);
 assert.ok(before.distanceTo(hand)>.065);
 assert.equal(spoken.length,1);
 assert.equal(spoken[0].text,phrase);
 assert.ok(spoken[0].voice?.localService);
 assert.ok(spoken[0].volume>0&&spoken[0].volume<=mix.voiceVolume);
 mix.voiceVolume=0;
 until(225);
 assert.ok(!speech.speaking&&caption.visible);
 until(401);
 assert.ok(hips.y<.65&&!caption.visible);
 until(425);
 assert.ok(!person.parent&&!caption.parent);
 assert.equal(spoken.length,1);
});

test('Montijo móvil · sin voz española local se lee el globo y al retirar el coche se restaura la cabina',t=>{
 const {spoken}=environment(t,false);
 const data:Valley={names:['Avenida'],places:[],streets:[],network:[],squares:[],plazas:[],tiles:{0:[[],[
  [300000,-70000,320000,-70000,700,1,0,0,0],[320000,-70000,320000,-50000,700,1,0,0,0],
  [320000,-50000,300000,-50000,700,1,0,0,0],[300000,-50000,300000,-70000,700,1,0,0,0],
 ]]}};
 const scene=new Scene(),ground=new Ground([]);
 ground.extension={roof:()=>0,blocked:()=>false};
 const traffic=rush(scene,ground,data,true,{voiceVolume:.9});
 t.after(()=>traffic.dispose());
 const target=()=>Array.from(traffic.targets()).find(t=>t.id===commuterBase+4);
 for(let i=0;i<400&&!target();i++)traffic.update(3085,-712,100000,0);
 const car=target()!;
 assert.ok(car.onImpact);
 car.onImpact(0,7,-1.7);
 for(let i=1;i<=95;i++)traffic.update(car.x-4,car.z-1,100000+i*1000/30,0);
 const person=scene.getObjectByName(actor),bubble=scene.getObjectByName(phrase);
 assert.ok(person instanceof SkinnedMesh&&bubble instanceof Sprite&&bubble.visible);
 assert.equal(spoken.length,0);
 const cabin=person.parent!.getObjectByName('Conductor y asientos');
 assert.ok(cabin instanceof Mesh);
 const empty=cabin.geometry;
 assert.ok(traffic.withdraw(car.id));
 assert.ok(!person.parent&&!bubble.parent);
 assert.notEqual(cabin.geometry,empty);
});

test('Las puertas bloqueadas, los coches lejanos y los límites de actores impiden nuevas salidas',t=>{
 environment(t,true);
 const scene=new Scene(),ground=new Ground([]),car=new Group(),other=new Group();
 const player={x:500,y:0,z:0};
 car.position.x=other.position.x=500;
 ground.extension={roof:()=>0,blocked:()=>true};
 const drivers=complaints(scene,ground,true);
 t.after(()=>drivers.dispose());
 assert.equal(drivers.update(car,5.25,1.8,1,player),undefined);
 ground.extension.blocked=()=>false;
 assert.equal(drivers.update(car,5.3,1.8,1,player),0);
 assert.equal(drivers.update(car,4.7,1.8,1,player),1);
 assert.equal(drivers.update(other,5.2,1.8,1,player),undefined);
 drivers.update(car,3,1.8,1,{...player,x:540});
 assert.ok(!drivers.out(car));
 assert.equal(drivers.update(other,5.3,1.8,1,player),0);
 drivers.clear();
 assert.equal(other.children.length,0);
});
