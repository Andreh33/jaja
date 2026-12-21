import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Frame} from '../src/components/reflejo/city/kit';
import {district} from '../src/components/reflejo/expansion';
import {bodyAt,Ground,type Body} from '../src/components/reflejo/ground';
import {cableStations} from '../src/components/reflejo/poniente/cable';
import {rollingStock} from '../src/components/reflejo/poniente/cableCar';
import {carFloor,driveGroup,lane,local,platform,run,site,stations,supports} from '../src/components/reflejo/poniente/cableLine';
import {dispatch} from '../src/components/reflejo/poniente/cableService';
import {westHeight} from '../src/components/reflejo/poniente/terrain';

function build(){
 const frame=new Frame({parts:[],places:[]});
 cableStations(frame);
 const ground=new Ground(frame.city.parts);
 return {ground,service:dispatch(ground),places:frame.city.places};
}
function at(u:number,z:number,y:number){
 const p=site(u,z);
 return bodyAt(p.x,p.z,y);
}
function near(a:number,b:number,tolerance=.001){assert.ok(Math.abs(a-b)<tolerance,a+' ≠ '+b)}
function tick(service:ReturnType<typeof dispatch>,b:Body,seconds:number,fps=60){
 for(let i=0;i<seconds*fps;i++)service.advance(1/fps,b);
}

test('Both fast travel points have a walkable approach and a continuous return trip in the live district',()=>{
 const city=district(),ground=new Ground(city.parts);
 for(const station of stations){
  const place=city.places.find(p=>p.id===station.id)!;
  const service=dispatch(ground);
  assert.ok(place);
  const b=bodyAt();
  ground.recover(b,place);
  near(b.x,place.x);
  near(b.z,place.z);
  near(b.y,station.y);
  assert.equal(service.cue(b),'');
  assert.equal(service.use(b),false);
  for(let i=0;i<242;i++){
   b.vx=-Math.sin(place.yaw)*2.28;
   b.vz=-Math.cos(place.yaw)*2.28;
   ground.advance(b,1/60);
  }
  for(const fps of [30,120]){
   const uphill=b.y<10;
   assert.equal(service.cue(b),uphill?'Subir a la cima':'Bajar al valle');
   assert.ok(service.use(b));
   assert.equal(service.use(b),false);
   let closed=false;
   for(let i=0;i<17*fps;i++){
    const prev={...b};
    service.advance(1/fps,b);
    assert.ok(ground.safe(b,true),'cabin intersects a world collider');
    assert.ok(Math.hypot(b.x-prev.x,b.y-prev.y,b.z-prev.z)<12/fps);
    if(service.opening===0)closed=true;
   }
   assert.ok(closed);
   assert.equal(service.opening,1);
   assert.equal(service.riding(),false);
   const target=stations[uphill?1:0];
   near(b.x,target.x);near(b.y,target.y+platform);near(b.z,target.z);
   assert.equal(b.grounded,true);
  }
 }
});

test('Moving cabins clear the elevation field and all trestles, including both saddle transitions',()=>{
 const {ground}=build();
 for(let i=0;i<=1000;i++){
  const t=i*.001,y=carFloor(t);
  for(const side of [-1,1]){
   const b=at(side*lane,t*run,y);
   assert.ok(ground.safe(b,true));
   for(const lateral of [-1,0,1])for(const offset of [-1.53,1.53]){
    const p=site(side*lane+lateral,t*run+offset);
    assert.ok(y-.11>westHeight(p.x,p.z),'insufficient sill clearance at '+t);
   }
  }
 }
 for(const t of supports){
  const l=carFloor(t)-carFloor(t-.0001),r=carFloor(t+.0001)-carFloor(t);
  near(l,r,.0001);
 }
});

test('Boarding from either edge of a platform does not clip the brass handrail',()=>{
 const {ground,service}=build();
 for(const start of [0,1]){
  for(const lateral of [-.61,0,.61])for(const z of [-2.27,-1,0,1,1.9]){
   const b=at(lateral,start*run+z*(start?-1:1),platform+32*start);
   assert.ok(ground.safe(b,true));
   assert.ok(service.use(b));
   for(let i=0;i<120;i++){
    service.advance(1/120,b);
    assert.ok(ground.safe(b,true));
   }
   service.leave(b);
   assert.equal(service.riding(),false);
  }
 }
});

test('A destroyed drive releases the rider, prevents travel until repaired and leaves both spawns safe',()=>{
 const {ground,service,places}=build();
 const b=at(0,0,platform);
 for(let i=0;i<4;i++){
  ground.recover(b,{...stations[0],y:platform});
  assert.ok(service.use(b));
  tick(service,b,5);
  const piece=ground.groups.get(driveGroup+i)![0];
  ground.set(piece.id,true);
  service.advance(.02,b);
  assert.equal(service.enabled,false);
  assert.equal(service.riding(),false);
  assert.equal(b.grounded,false);
  for(let j=0;j<180;j++)ground.advance(b,1/60);
  assert.ok(b.grounded&&ground.safe(b,true));
  ground.recover(b,stations[0]);
  assert.equal(service.cue(b),'');
  assert.equal(service.use(b),false);
  ground.set(piece.id,false);
  assert.equal(service.enabled,true);
 }
 for(const piece of ground.pieces)ground.set(piece.id,true);
 for(const place of places){
  ground.recover(b,place);
  near(b.x,place.x);near(b.z,place.z);near(b.y,place.y!);
  assert.ok(ground.safe(b,true));
 }
});

test('Midair departure releases control and the empty cabin reaches the next platform',()=>{
 const {ground,service}=build();
 const b=at(0,run,32+platform);
 assert.ok(service.use(b));
 tick(service,b,6);
 assert.equal(service.cue(b),'Saltar del teleférico');
 assert.equal(service.use(b),true);
 assert.equal(service.riding(),false);
 assert.ok(!b.grounded&&ground.safe(b,true));
 const snapshot={...b};
 tick(service,b,13);
 assert.deepEqual(b,snapshot);
 assert.equal(service.cue(at(0,0,platform)),'Subir a la cima');
});

test('Peer poses reproduce the correct lane and a lost peer releases the line',()=>{
 const {service}=build();
 const b=at(0,0,platform);
 for(const side of [-1,1]){
  service.peers([{pose:at(side*lane,.316*run,carFloor(.316))}]);
  tick(service,b,.3);
  near(service.progress,side<0?.684:.316);
  assert.equal(service.use(b),false);
  service.peers([]);
  tick(service,b,6);
  assert.equal(service.opening,1);
  assert.equal(service.cue(b),'Subir a la cima');
 }
});

test('Car geometry follows the two opposed lines and releases every shared GPU resource once',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),cars=rollingStock(scene);
 const resources=new Set<T.BufferGeometry|T.Material>();
 let disposed=0;
 scene.traverse(o=>{
  if(o instanceof T.Mesh){
   resources.add(o.geometry);
   resources.add(o.material);
   assert.ok(o.geometry.boundingSphere.radius>0);
  }
 });
 for(const resource of resources)resource.addEventListener('dispose',()=>disposed++);
 cars.update(.37,0,0,.2,.3,camera,true);
 scene.updateMatrixWorld();
 for(const [name,side] of [['Alba',1],['Ocaso',-1]] as const){
  const p=scene.getObjectByName(name)!.getWorldPosition(new T.Vector3());
  const {distance,lateral}=local(p.x,p.z);
  near(lateral,side*lane);
  near(distance,(side>0?.37:.63)*run);
  near(p.y,carFloor(distance/run));
 }
 cars.update(.5,0,0,1,1,camera,false);
 assert.equal(scene.children[0].visible,false);
 cars.dispose();
 assert.equal(scene.children.length,0);
 assert.equal(disposed,resources.size);
});

test('The occupied docking lane accepts walk-ins while an empty track cannot start a ride',()=>{
 const {ground,service}=build();
 for(const group of ground.groups.values())assert.ok(group.length<=5);
 for(const stop of [0,1]){
  const side=stop?-1:1;
  const empty=at(-side*lane,run*stop,32*stop+.101);
  assert.equal(service.cue(empty),'');
  assert.equal(service.use(empty),false);
  const b=at(side*lane,run*stop,32*stop+.101);
  assert.ok(service.use(b));
  for(let i=0;i<60;i++){
   service.advance(1/60,b);
   near(local(b.x,b.z).lateral,side*lane);
   assert.ok(ground.safe(b,true));
  }
  service.leave(b);
 }
});

test('Signage, decorative attachments and both repeat builds stay within the tramway allocation',()=>{
 const first=new Frame({parts:[],places:[]}),second=new Frame({parts:[],places:[]});
 cableStations(first);cableStations(second);
 assert.deepEqual(first.city,second.city);
 const {parts}=first.city;
 assert.ok(parts.length<=1150);
 assert.ok(parts.reduce((sum,p)=>sum+(p.extra?.length??0),0)<=4600);
 const signs=parts.filter(p=>p.text);
 assert.ok(signs.length<=5&&signs.every(p=>p.text!.length<=22));
 for(const part of parts.flatMap(p=>[p,...p.extra??[]])){
  assert.ok([part.w,part.h,part.d].every(n=>Number.isFinite(n)&&n>0));
  assert.ok([part.x,part.y,part.z].every(Number.isFinite));
 }
});
