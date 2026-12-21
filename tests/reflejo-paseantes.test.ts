import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Ground} from '../src/components/reflejo/ground';
import {paseantes} from '../src/components/reflejo/paseantes';
import {routes} from '../src/components/reflejo/paseantes/routes';
import type {instrument} from '../src/components/reflejo/sound';

function street(compact:boolean,sun?:T.DirectionalLight){
 const scene=new T.Scene(),ground=new Ground([]);
 if(sun)scene.add(sun);
 const camera=new T.PerspectiveCamera(60,1.8,.05,460);
 const {body}=routes(ground).people[0];
 const target=new T.Vector3(body.x,body.y+1.23,body.z);
 camera.position.copy(target);camera.position.z+=4;
 camera.lookAt(target);
 const steps:number[][]=[],cues:string[]=[];
 const sound={enabled:true,step(_floor:string,...args:number[]){steps.push(args)},emit(cue:string){cues.push(cue)}};
 const crowd=paseantes(scene,ground,compact,sound as unknown as ReturnType<typeof instrument>);
 let time=0;
 function frames(n:number,dt=1/60,hidden=false){
  for(let i=0;i<n;i++)crowd.update(dt,time+=1/60,camera,0,.4,hidden);
 }
 const dir=new T.Vector3(0,0,-1);
 const distance=()=>crowd.trace(camera.position,dir,25);
 const root=scene.getObjectByName('Paseantes')!;
 return {scene,root,crowd,camera,target,frames,distance,dir,steps,cues};
}

test('Pause freezes pedestrians while the camera remains live. War masks bodies, aiming and hits',()=>{
 const {crowd,target,frames,distance,dir,root,cues}=street(false);
 frames(1,0);
 const start=distance();
 assert.ok(start>3.64&&start<4.2);
 frames(25,0);
 assert.equal(distance(),start);
 frames(1,1/60,true);
 assert.equal(root.visible,false);
 assert.equal(distance(),Infinity);
 assert.equal(crowd.impact(target,2,.75,dir),0);
 assert.equal(cues.length,0);
 frames(1,0);
 assert.equal(root.visible,true);
 assert.equal(crowd.impact(target,.42,.75,dir),1);
 assert.deepEqual(cues,['vault']);
 frames(24);
 crowd.reset();frames(1,0);
 assert.equal(distance(),start);
 crowd.dispose();
});

test('Mobile limbs follow the sun at every frame, even when the district reuses its shadow map',()=>{
 const sun=new T.DirectionalLight(0xffdead,4.62);
 sun.castShadow=true;sun.shadow.autoUpdate=false;
 sun.position.set(.72,.389,.52);
 const {root,frames,crowd}=street(true,sun);
 frames(4);
 const marks=root.children.find(c=>c instanceof T.InstancedMesh)!;
 const batches=root.children.filter(c=>c instanceof T.BatchedMesh);
 assert.ok(batches.length&&batches.every(batch=>!batch.castShadow));
 const n=marks.count;
 const initial=new T.Matrix4(),next=new T.Matrix4();
 marks.getMatrixAt(0,initial);
 sun.position.x*=-1;
 frames(1);
 marks.getMatrixAt(0,next);
 assert.ok(next.elements[12]>initial.elements[12]+1);
 sun.intensity=0;frames(2);
 assert.ok(marks.count>0&&marks.count<n);
 assert.equal(sun.shadow.needsUpdate,false);
 crowd.dispose();
});

test('Detail levels share poses. No duplicate draws, offscreen feet or surviving meshes on disposal',()=>{
 const {scene,root,crowd,camera,frames,target,steps,distance}=street(true);
 frames(120);
 camera.position.z+=10;frames(2);
 camera.position.z+=23;frames(2);
 const batches=root.children.filter(c=>c instanceof T.BatchedMesh);
 assert.equal(batches.length,3);
 const stamps=root.children.find(c=>c instanceof T.InstancedMesh)!;
 assert.equal(root.children.length,4);
 let cleaned=0;
 for(const mesh of [...batches,stamps])mesh.geometry.addEventListener('dispose',()=>cleaned++);
 for(let i=0;i<batches[0].instanceCount;i++){
  assert.ok(batches.filter(b=>b.getVisibleAt(i)).length<=1);
 }
 camera.position.set(target.x,150,target.z);camera.lookAt(target);frames(2);
 assert.ok(root.children.every(c=>!c.visible));
 assert.ok(steps.length>0&&steps.length<=12);
 crowd.dispose();crowd.dispose();
 assert.equal(cleaned,4);
 assert.equal(scene.children.length,0);
 assert.equal(distance(),Infinity);
 assert.equal(crowd.impact(target,1,1),0);
});
