import {Vector3} from 'three';
import {miniature,reliefHit} from '../src/components/reflejo/relief';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {booking} from '../src/components/reflejo/fare';
import {district} from '../src/components/reflejo/expansion';
import {foley,fracture,type Cue} from '../src/components/reflejo/foley';
import {readMix,keepMix,defaultMix} from '../src/components/reflejo/mix';
import {throughWell} from '../src/components/reflejo/visibility';
import {portals} from '../src/components/reflejo/geography';

test('a ticket is dispensed at any booth and punched inside a surviving carriage, with a return even after demolition',()=>{
 const city=district(),g=new Ground(city.parts);
 const sound={emit(){},hit(){},note(){}};
 const p=bodyAt();
 const pass=booking(g,city.places,sound,o=>g.recover(p,o));
 const gates=g.pieces.filter(o=>o.part.text?.startsWith('BILLETES'));
 assert.equal(gates.length,4);
 for(const gate of gates){
  const {x,z}=gate.part;
  const booth=bodyAt(x,z+1.276,-5.4);
  assert.ok(g.safe(booth,true));
  assert.equal(pass.cue(booth),'Sacar billete');
  assert.equal(pass.use(booth),true);assert.equal(pass.use(booth),false);
  assert.equal(pass.ticket(booth)?.stage,'issue');pass.step(5);
  assert.equal(pass.ticket(booth)?.stage,'pocket');
  pass.reset();g.set(gate.id,true);
  assert.equal(pass.cue(booth),'');g.set(gate.id,false);
 }
 for(const demolished of [false,true]){
  const gate=gates[1].part;
  const booth=bodyAt(gate.x,gate.z+1.276,-5.4);
  if(demolished){
   for(const o of g.pieces)if(Math.hypot(o.part.x,o.part.z-94.4)<12&&o.part.y>8)g.set(o.id,true);
  }
  assert.equal(pass.use(booth),true);
  assert.equal(pass.use(bodyAt(-6.65,-116,-10.8)),false);
  const carriage=bodyAt(-6.65,-120.88,-10.19);
  assert.equal(pass.cue(carriage),'Picar billete');
  Object.assign(p,carriage);
  assert.ok(pass.use(carriage));assert.ok(pass.travelling);
  pass.step(.78);assert.equal(pass.ticket(carriage)?.stage,'crossing');
  pass.step(1.37);assert.equal(pass.ticket(p)?.stage,'view');
  assert.equal(p.y>25, !demolished);
  assert.ok(g.safe(p,true));
  pass.step(4);assert.ok(pass.use(p));
  assert.equal(p.y,-5.4);assert.equal(pass.ticket(p),undefined);
 }
});

test('portal selection keeps every line of sight that crosses a stairwell, including tight corners',()=>{
 for(const [w,n,e,s] of portals){
  for(const x of [w,w+.1,e-.1,e])for(const z of [n,n+.1,s-.1,s]){
   for(const y of [1.579,4,35,54]){
    for(const dx of [-5,1.3,15])for(const dz of [-5,2,14]){
     const eye={x:x+dx,y,z:z+dz};
     const factor=(y+6)/(y+.32);
     const mx=eye.x-dx*factor,mz=eye.z-dz*factor;
     const slab={west:mx-.1,east:mx+.1,low:-6.1,high:-5.9,north:mz-.1,south:mz+.1};
     assert.ok(throughWell(slab,eye));
    }
   }
  }
 }
 assert.equal(throughWell({west:-8,east:8,low:-11,high:-8,north:-131,south:-108},{x:0,y:1.6,z:8}),false);
});

test('one shot foley is bounded, tapered, independent of browser and material-specific',()=>{
 for(const cue of ['fracture','timber','shatter','alloy','leaves','impact','burst','rifle','shotgun','sniper','clip','rocket','strike','train','horn','brake','splash','vault','door'] as Cue[]){
  const clip=foley(cue);
  assert.deepEqual(foley(cue),clip);
  assert.ok(clip.every(x=>Number.isFinite(x)&&Math.abs(x)<.901),cue);
  assert.ok(clip.some(x=>Math.abs(x)>.5),cue);
  assert.ok(Math.abs(clip[clip.length-1])<.01);
 }
 assert.equal(fracture('glass'),'shatter');
 assert.equal(fracture('brick'),'fracture');
 assert.equal(fracture('steel'),'alloy');
 assert.equal(fracture('wood'),'timber');
});
test('audio works with normal preferences even when storage cannot be accessed',()=>{
 keepMix(false,defaultMix);
 assert.deepEqual(readMix(),{enabled:true,levels:defaultMix});
});

test('a parallax-corrected shot on the brass relief reaches the real roof and can repair it',()=>{
 const house={x:93,y:14,z:-114,h:9,w:7,d:9,color:'#224647',surface:'stone' as const};
 const g=new Ground([house,{...house,y:-1,z:-41,x:44}]);
 const eye=new Vector3(3.47,1.71,6.45);
 const dir=miniature(new Vector3(93,14,-114),new Vector3()).sub(eye).normalize();
 const first=reliefHit(g,eye,dir);
 assert.equal(first?.item?.id,0);
 assert.ok(first&&g.pieces[0].box.distanceToPoint(first.point)<1e-6);
 assert.ok(first&&first.surface.distanceTo(eye.clone().addScaledVector(dir,eye.distanceTo(first.surface)))<1e-6);
 g.set(0,true);
 assert.equal(reliefHit(g,eye,dir)?.item,undefined);
 assert.equal(reliefHit(g,eye,dir,true)?.item?.id,0);
 assert.equal(reliefHit(g,eye,new Vector3(1,-.01,0).normalize()),undefined);
 const lever=new Vector3(4.91,1,5);
 assert.equal(reliefHit(g,new Vector3(4.91,2,5),lever.set(0,-1,0)),undefined);
 const obstacle=eye.clone().addScaledVector(dir,.52);
 const hidden=new Ground([house,{...house,x:obstacle.x,y:obstacle.y,z:obstacle.z,h:.1,w:.1,d:.1,fixed:true}]);
 assert.equal(reliefHit(hidden,eye,dir),undefined);
});
