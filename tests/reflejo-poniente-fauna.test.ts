import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Frame} from '../src/components/reflejo/city/kit';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {poniente} from '../src/components/reflejo/poniente';
import {westHeight,wild} from '../src/components/reflejo/poniente/terrain';
import {wildlife} from '../src/components/reflejo/poniente/fauna';
import {colonies} from '../src/components/reflejo/poniente/fauna-roam';
import {model} from '../src/components/reflejo/poniente/fauna-model';
import {skeleton} from '../src/components/reflejo/poniente/fauna-rig';
import {skin} from '../src/components/reflejo/poniente/fauna-shadow';
import {legs,rigs,skull,boneCount} from '../src/components/reflejo/poniente/fauna-anatomy';

const f=new Frame({parts:[],places:[]});
poniente(f);
const ground=new Ground(f.city.parts);

test('wildlife reacts to visitors without wandering into the roads, cave or coastal viewpoint',()=>{
 const group=colonies(ground),start=colonies(ground);
 assert.deepEqual(group,start);
 assert.ok(group.length>=16);
 const fled=new Set<string>(),jumped=new Set<string>();
 for(let frame=0;frame<140;frame++){
  group.forEach((a,i)=>{
   const at=start[i],visitor=bodyAt(at.x+.32,at.z+.48,at.y);
   a.step(1/30,visitor,ground,group,.3,.44);
   if(a.escape&&Math.hypot(a.x-at.x,a.z-at.z)>.17)fled.add(a.kind);
   if(a.lift>.08)jumped.add(a.kind);
   assert.ok(wild(a.x,a.z,a.reach));
   assert.ok(a.x>=-183||a.z< -64||a.z> -15);
   assert.ok(a.x>=-170||a.z<=133);
   assert.equal(a.y,westHeight(a.x,a.z));
  });
 }
 assert.deepEqual([...fled].sort(),['ibex','partridge','rabbit']);
 assert.deepEqual([...jumped].sort(),['partridge','rabbit']);
});

test('native anatomy stays attached with planted feet and a grazing muzzle above the visible mesh',()=>{
 const models={rabbit:model('rabbit'),ibex:model('ibex'),partridge:model('partridge')};
 const pose=skeleton(),p=new T.Vector3();
 for(const mesh of Object.values(models)){
  assert.ok(mesh.indices.length<13500);
  for(const i of mesh.indices)assert.ok(i<mesh.bone.length);
  for(let i=0;i<mesh.bone.length;i++){
   assert.ok(mesh.bone[i]<boneCount);
   assert.ok(p.fromArray(mesh.normal,3*i).lengthSq()>.97);
   assert.ok(Number.isFinite(p.fromArray(mesh.color,3*i).lengthSq()));
  }
 }
 for(const a of colonies(ground)){
  const mesh=models[a.kind],rig=rigs[a.kind];
  for(let t=0;t<8;t+=.31){
   const bones=pose(a,t,.6);
   for(let i=0;i<(rig.fore?4:2);i++){
    const leg=i<2?rig.hind:rig.fore!;
    p.set(0,-leg.ankle,0).applyMatrix4(bones[legs+i*3+2]);
    assert.ok(Math.abs(p.y-westHeight(p.x,p.z)-skin)<.042,a.kind+' foot');
   }
   for(let i=0;i<mesh.bone.length;i++){
    if(mesh.bone[i]!==skull)continue;
    p.fromArray(mesh.position,i*3).applyMatrix4(bones[skull]);
    assert.ok(p.y>westHeight(p.x,p.z)+skin-.02,a.kind+' grazing');
   }
  }
 }
});

test('animals and contact shadows use two shared draws, no physics IDs, and fully dispose',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),visitor=bodyAt();
 const initial=ground.pieces.length;
 const life=wildlife(scene,ground);
 assert.equal(ground.pieces.length,initial);
 assert.equal(scene.children.length,2);
 const focal=colonies(ground)[0];
 camera.position.set(focal.x,focal.y+1,focal.z+2);
 camera.lookAt(focal.x,focal.y,focal.z);
 life.update(1/60,.5,visitor,camera,0,.4);
 let disposed=0;
 for(const child of scene.children){
  assert.ok(child instanceof T.Mesh&&child.visible);
  const g=child.geometry as T.BufferGeometry,mat=child.material as T.MeshStandardMaterial;
  const n=g.drawRange.count;
  assert.ok(n>0&&n<=g.index!.count);
  for(let i=0;i<n;i++)assert.ok(g.index!.getX(i)<g.getAttribute('position').count);
  g.addEventListener('dispose',()=>disposed++);
  mat.addEventListener('dispose',()=>disposed++);
  mat.map?.addEventListener('dispose',()=>disposed++);
 }
 camera.position.set(0,2,2);
 life.update(1/60,1,visitor,camera,1,.6);
 assert.ok(scene.children.every(item=>!item.visible));
 life.dispose();
 assert.equal(disposed,5);
 assert.equal(scene.children.length,0);
});
