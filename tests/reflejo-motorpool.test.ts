import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,InstancedMesh,Matrix4,MeshBasicMaterial,PerspectiveCamera,Scene,Vector3} from 'three';
import {Frame,p,Q} from '../src/components/reflejo/city/kit';
import type {City} from '../src/components/reflejo/city';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {showroomCar} from '../src/components/reflejo/vehicles/garage';
import {cars} from '../src/components/reflejo/vehicles/stage';
import {coachwork} from '../src/components/reflejo/city/panels';
import {motorpool} from '../src/components/reflejo/vehicles/motorpool';
import {cruise} from '../src/components/reflejo/vehicles/cruise';

const models=['school','kuga','occasion'] as const;
const close=(a:number,b:number,epsilon=1e-8)=>assert.ok(Math.abs(a-b)<epsilon,`${a} vs ${b}`);
const identity=new Matrix4();
function same(a:Matrix4,b:Matrix4,eps?:number){
 a.elements.forEach((value,i)=>close(value,b.elements[i],eps));
}
function garage(){
 const city:City={places:[],parts:[]};
 for(const [index,model] of models.entries()) showroomCar(new Frame(city, -16+index*14,0,69,Q*(index-1)),model);
 new Frame(city).box(0,1,-1,1,2,1,p.steel);
 const ground=new Ground(city.parts);
 const visible=new Map<number,Matrix4|undefined>();
 const controls:number[][]=[];
 const pool=motorpool(ground,{
  update(part,matrix){visible.set(part.id,matrix?.clone())},
  signals(id,lights,speed,driven,door){controls.push([id,lights,speed,Number(driven),door??0])}
 });
 return {ground,visible,controls,...pool};
}

test('every car moves its colliders and plates with it, leaving the showroom walkable',()=>{
 const {ground,apply,rig,ids,visible}=garage();
 assert.equal(ids.length,3);
 assert.equal(ids[0],0);
 const parts=JSON.stringify(ground.pieces.map(p=>p.part));
 for(const [index,id] of ids.entries()){
  const {rest}=rig.spec(id);
  const x=24.03+index*23.94,z=17.95;
  const pose={...rest,x,y:.08,z,yaw:1.04,speed:14,lights:3,steer:-.87};
  const owned=ground.pieces.filter(o=>o.id===id||o.part.carrier===id);
  assert.equal(ground.safe(bodyAt(rest.x,rest.z)),false);
  apply(pose,-.021,.031,3.54,true,.2);
  assert.equal(ground.safe(bodyAt(rest.x,rest.z)),true);
  assert.equal(ground.safe(bodyAt(x,z)),false);
  const local=new Set(ground.local(x,z,3));
  assert.deepEqual(local,new Set(owned));
  const chassis=ground.pieces[id];
  const here=ground.ray(new Vector3(x,4,z),new Vector3(0,-1,0),6,'aim',o=>o.id===id);
  assert.equal(here.item,chassis);
  assert.equal(ground.ray(new Vector3(rest.x,4,rest.z),new Vector3(0,-1,0),6).item,undefined);
  for(const piece of owned){
   same(visible.get(piece.id)!,piece.matrix);
   same(piece.matrix.clone().multiply(piece.inverse),identity);
   const center=new Vector3().setFromMatrixPosition(piece.matrix);
   close(piece.hull.centerX,center.x);
   close(piece.hull.centerZ,center.z);
   assert.ok(piece.box.getCenter(new Vector3()).distanceTo(center)<1e-7);
   assert.ok(ground.local(center.x,center.z,.001).includes(piece));
  }
 }
 assert.equal(JSON.stringify(ground.pieces.map(p=>p.part)),parts);
 assert.equal(ground.revision,0);
 assert.equal(ground.safe(bodyAt(0,-1)),false);
});

test('impounding a showroom car leaves the entire damaged rig on site until the player has left',t=>{
 const {ground,rig,ids}=garage();
 const body=bodyAt(21,18);
 type Host=Parameters<typeof cruise>[0];
 const blocks:Partial<Host['blocks']>={update(){},signals(){}};
 const api=cruise({ground,body,blocks:blocks as Host['blocks'],active:()=>true,room:()=>null,
  sound:{hit(){},emit(){},motor(){}},notify(){},changed(){}});
 t.after(()=>api.dispose());
 const id=ids[0],rest=rig.spec(id).rest,pose={...rest,x:24,z:18,yaw:0,damage:1};
 api.loadGarage({cars:[pose],active:id,special:false,outside:false});
 const members=ground.pieces.filter(o=>o.id===id||o.part.carrier===id);
 const matrices=members.map(o=>o.matrix.clone());
 const officer={x:pose.x+1.43,z:pose.z-.18};
 api.impound(id,officer);
 api.network(0,.1);
 assert.ok(Math.hypot(body.x-officer.x,body.z-officer.z)>=.85);
 assert.ok(ground.safe(body));
 assert.equal(api.enter(),false);
 api.summon('school');
 assert.equal(api.driving,false);
 assert.equal(ground.safe(bodyAt(rest.x,rest.z)),true);
 assert.equal(ground.safe(bodyAt(pose.x,pose.z)),false);
 members.forEach((o,i)=>same(o.matrix,matrices[i]));
 body.x=240;
 api.network(1,.1);
 assert.equal(ground.safe(bodyAt(rest.x,rest.z)),false);
 assert.equal(ground.safe(bodyAt(pose.x,pose.z)),true);
});

test('missing wheels travel as repair targets and never reappear until the workshop reinstalls them',()=>{
 const {ground,apply,rig,ids,visible,reset}=garage();
 const id=ids[1];
 const tyre=ground.pieces.find(o=>o.part.carrier===id&&o.part.shape==='tyre')!;
 const home=tyre.matrix.clone();
 const pose={...rig.spec(id).rest,x:60,z:-87,yaw:0,speed:7};
 ground.set(tyre.id,true);
 apply(pose,0,0,.14,true,0);
 assert.ok(visible.has(tyre.id));
 assert.equal(visible.get(tyre.id),undefined);
 const at=new Vector3().setFromMatrixPosition(tyre.matrix);
 const top=at.clone().add(new Vector3(0,3,0));
 const match=(o:{id:number})=>o.id===tyre.id;
 assert.equal(ground.ray(top,new Vector3(0,-1,0),4,'aim',match).item,undefined);
 assert.equal(ground.ray(top,new Vector3(0,-1,0),4,'repair',match).item,tyre);
 assert.ok(ground.cluster(at,.17,true).includes(tyre.id));
 ground.set(tyre.id,false);
 assert.equal(ground.ray(top,new Vector3(0,-1,0),4,'aim',match).item,tyre);
 apply({...pose,x:60.37},0,0,3.2,true,0);
 same(visible.get(tyre.id)!,tyre.matrix);
 ground.set(tyre.id,true);
 reset();
 assert.ok(tyre.matrix.equals(home));
 assert.equal(visible.get(tyre.id),undefined);
 assert.equal(ground.broken.has(tyre.id),true);
 assert.equal(ground.revision,3);
});

test('stationary snapshots change doors or lights without resending the chassis and cannot poison the grid',()=>{
 const {ground,apply,rig,ids,visible,controls,reset}=garage();
 const id=ids[2];
 const pose={...rig.spec(id).rest};
 const anchor=ground.pieces[id].matrix.clone();
 apply(pose,0,0,0,true,.58);
 assert.deepEqual(controls,[[id,0,0,1,.58]]);
 pose.lights=3;
 apply(pose,0,0,0,true,.99);
 apply(pose,0,0,0,true,.99);
 assert.deepEqual(controls.at(-1),[id,3,0,1,.99]);
 assert.equal(controls.length,2);
 assert.equal(visible.size,0);
 pose.x=29.4;
 apply(pose,0,0,0,false,0);
 const parked=ground.pieces[id].matrix.clone();
 visible.clear();
 for(let i=0;i<320;i++) apply({...pose},0,0,0,false,0);
 apply({...pose,id:-1},0,0,0,false,0);
 apply({...pose,x:Infinity},0,0,0,false,0);
 apply({...pose,yaw:NaN},0,0,0,false,0);
 assert.equal(visible.size,0);
 assert.equal(controls.length,3);
 assert.ok(ground.pieces[id].matrix.equals(parked));
 reset();
 assert.ok(ground.pieces[id].matrix.equals(anchor));
 assert.deepEqual(controls.at(-1),[id,0,0,0,0]);
 apply(pose,0,0,0,false,0);
 assert.ok(ground.pieces[id].matrix.equals(parked));
});

test('long drives and room corrections keep the spatial index exact across edge cells',()=>{
 const {ground,ids,apply,rig,reset}=garage();
 const initial=ground.pieces.map(o=>o.matrix.clone());
 const grid=(ground as unknown as {grid:Map<number,typeof ground.pieces>}).grid;
 const id=ids[0];
 const pose={...rig.spec(id).rest};
 const located=(v:number)=>Math.floor(v/6);
 function check(){
  const counts=new Map<number,number>();
  for(const [key,pieces] of grid){
   assert.ok(pieces.length>0);
   assert.equal(new Set(pieces).size,pieces.length);
   for(const o of pieces){
    const {min,max}=o.box;
    let valid=false;
    for(let i=located(min.x);i<=located(max.x);i++)
     for(let j=located(min.z);j<=located(max.z);j++)
      if(i*8192+j===key)valid=true;
    assert.ok(valid);
    counts.set(o.id,(counts.get(o.id)??0)+1);
   }
  }
  for(const o of ground.pieces){
   const {min,max}=o.box;
   assert.equal(counts.get(o.id),(located(max.x)-located(min.x)+1)*(located(max.z)-located(min.z)+1));
  }
 }
 for(let frame=0;frame<1180;frame++){
  pose.x=frame%121===0?8100:frame%50===0?-194:24+12*Math.sin(frame*.025);
  pose.z=frame%121===0?-12350:frame%50===0?140:12+12*Math.sin(frame*.01);
  pose.steer=Math.sin(frame*.02);
  pose.yaw=frame*.017;
  apply(pose,.02,.031,frame*.13,true,0);
  if(frame%17===0)check();
 }
 reset();
 for(const o of ground.pieces)assert.ok(initial[o.id].equals(o.matrix));
 check();
});

test('a moving Golf retains its interior controls, branding, lights and articulated door at the new stop',()=>{
 const scene=new Scene(),city:City={places:[],parts:[]};
 showroomCar(new Frame(city,-8,0,71,Q),'school');
 const ground=new Ground(city.parts);
 const mat=new MeshBasicMaterial();
 const labels=new Map<number,Matrix4>();
 const stage=cars({
  scene,ground,baseShape:s=>coachwork(s)??new BoxGeometry(),mat,inlay:mat,crystal:mat,
  finish:new Proxy({} as Parameters<typeof cars>[0]['finish'],{get:()=>[.5,.5,.5,.5]}),
  surface:()=>[1,2,3,4],reflectionLayer:5,
  lettering(piece,m){labels.set(piece.id,(m??piece.matrix).clone())}
 });
 const {ids:[id],apply,rig,reset}=motorpool(ground,stage);
 const camera=new PerspectiveCamera();
 const pose={...rig.spec(id).rest,x:118,z:-126,speed:13,yaw:-.31,lights:3};
 const body=scene.getObjectByName('Carrocería · school')!;
 const near=scene.getObjectByName('Detalle · school')!;
 const fascia=near.getObjectByName('fascia-school');
 const shell=near.getObjectByName('golf-skin');
 assert.ok(fascia instanceof InstancedMesh&&shell instanceof InstancedMesh);
 const led=fascia.geometry.attributes.signals;
 const decal=ground.pieces.find(o=>o.part.brand&&o.part.w===.983)!;
 apply(pose,0,0,1.3,true,0);
 camera.position.set(118,2,-126);
 stage.prepare(camera);
 assert.ok(body.visible&&near.visible);
 close(led.getX(0),1);
 close(led.getY(0),1);
 close(led.getZ(0),13);
 close(led.getW(0),1);
 const matrix=new Matrix4();
 shell.getMatrixAt(0,matrix);
 same(matrix,ground.pieces[id].matrix,.00001);
 same(labels.get(decal.id)!,decal.matrix);
 pose.speed=0;
 pose.lights=0;
 apply(pose,0,0,1.3,false,1);
 const door=new Vector3().setFromMatrixPosition(labels.get(decal.id)!);
 assert.ok(door.distanceTo(new Vector3().setFromMatrixPosition(decal.matrix))>.24);
 close(led.getW(0),0);
 close(led.getX(0),0);
 reset();
 stage.prepare(camera);
 assert.equal(body.visible,false);
 same(labels.get(decal.id)!,decal.matrix);
 stage.dispose();
 mat.dispose();
 assert.equal(scene.children.length,0);
});
