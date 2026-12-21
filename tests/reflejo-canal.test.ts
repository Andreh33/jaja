import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Ground,bodyAt,canal,sea,works } from '../src/components/reflejo/ground';
import { walkingClock,strideTime } from '../src/components/reflejo/locomotion';
import { footMaterial,footfall,type Floor } from '../src/components/reflejo/footfall';

test('closed handrails separate pedestrians from swimmers without teleporting between sides',()=>{
 for(const side of [-1,1]){
  const ground=new Ground(works());
  for(const swimming of [false,true]){
   const b=bodyAt(swimming?4*side:0,canal.center,swimming?sea-.66:0);
   b.swimming=swimming;
   for(let i=0;i<180;i++){
    b.vx=(swimming?-side:side)*2.82;
    ground.advance(b,strideTime);
    assert.ok(ground.safe(b,true));
    assert.equal(b.swimming,swimming);
   }
   assert.ok(Math.abs(Math.abs(b.x)-(swimming?2.448:1.712))<.001);
  }
  const obstruction=ground.ray(new Vector3(0,.98,canal.center),new Vector3(side,0,0),5,'camera');
  assert.ok(obstruction.length>1.91&&obstruction.length<2.1);
 }
});
test('clear quay exits climb continuously at both banks at 30, 60 and 144 frames per second',()=>{
 for(const sign of [-1,1])for(const frequency of [30,60,144]){
  const ground=new Ground(works());
  const edge=sign>0?canal.far:canal.near;
  const b=bodyAt(6,edge-sign*.26,sea-.66);
  b.swimming=true;
  const clock=walkingClock(b,ground);
  let climb=0,last=b.y;
  for(let i=0;i<frequency;i++){
   const visual=clock.tick(1/frequency,true,dt=>{
    b.vz=sign*2.83;
    ground.advance(b,dt);
    if(ground.mounting(b))climb++;
   });
   assert.ok(Math.abs(visual.eye-last)<.317,frequency+'Hz eye jumped out of canal');
   assert.ok(!Number.isNaN(visual.y));last=visual.eye;
  }
  assert.ok(climb>=54&&climb<=60);
  assert.equal(ground.mounting(b),false);
  assert.ok(b.grounded&&ground.safe(b,true)&&!b.swimming);
  assert.ok((b.z-edge)*sign>.53);
 }
});
test('a mooring post in the landing area keeps a swimmer clear of the obstacle',()=>{
 const ground=new Ground(works());
 const b=bodyAt(2.52,canal.near+.46,sea-.66);
 b.swimming=true;
 for(let i=0;i<130;i++){
  b.vz=-2.83;ground.advance(b,strideTime);
  assert.equal(ground.mounting(b),false);
 }
 assert.ok(b.swimming&&b.z>canal.near);
});
test('the bridge uses timber underfoot and falls silent when the deck moves away',()=>{
 const ground=new Ground([]);
 assert.equal(ground.floorSound(0,canal.center,0),'wood');
 ground.opening=1;
 assert.equal(ground.floorSound(0,canal.center,sea-.66),'wading');
 assert.equal(footMaterial({map:'calzada',surface:'stone'}),'asphalt');
 assert.equal(footMaterial({map:'granito',surface:'slate'}),'ceramic');
});
test('all footstep surfaces have headroom, a clean tail and distinct dry and wet samples',()=>{
 const profiles:Floor[]=['asphalt','paving','wood','steel','ceramic','earth','felt','wading'];
 const levels=new Set<string>();
 for(const kind of profiles){
  const dry=footfall(kind,3,false),wet=footfall(kind,3,true);
  const energy=Math.sqrt(dry.reduce((sum,v)=>sum+v*v,0)/dry.length);
  assert.ok(dry.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
  assert.ok(energy>.012&&energy<.29);
  assert.ok(Math.abs(dry.at(-1)!)<.0002);
  assert.notDeepEqual(dry,wet);
  levels.add(energy.toFixed(5));
 }
 assert.equal(levels.size,profiles.length);
});
test('the water current clears a closing bridge without a sideways jump or an instant lift',()=>{
 for(const z of [40.3,41,44,47.2,51,53.8,54.45]){
  for(const x of [-1.67,-.59,0,.59,1.67]){
   for(const initial of [1,.41,.13]){
    const ground=new Ground(works());ground.opening=initial;
    const b=bodyAt(x,z,sea-.66);b.swimming=true;
    let last=x;
    for(let i=0;i<260;i++){
     ground.tide(b,0,strideTime);ground.advance(b,strideTime);
     assert.ok(Math.abs(last-b.x)<.04);
     assert.equal(b.y,sea-.66);
     assert.ok(ground.safe(b,true),JSON.stringify({x,z,initial,b,i,angle:ground.opening}));
     last=b.x;
    }
    assert.ok(Math.abs(b.x)>canal.width/2);
    assert.ok(b.swimming);
   }
  }
 }
});
test('stepping onto either quay from a rising leaf has no final impulse in position',()=>{
 for(const z of [39.76,41,44,47.2,51,53.8,54.58]){
  const ground=new Ground(works()),b=bodyAt(0,z);
  for(let i=0;i<240;i++){
   const last=b.z;
   ground.tide(b,1,strideTime);ground.advance(b,strideTime);
   assert.ok(Math.abs(b.z-last)<.095);
   assert.ok(ground.safe(b,true));
  }
  assert.equal(b.y,0);
  assert.equal(b.swimming,false);
 }
});

test('the first-person near plane stays outside all four quay walls until above the landing',()=>{
 for(const [x,z,dx,dz] of [[6,canal.near+.59,0,-1],[6,canal.far-.59,0,1],[canal.x-.59,45,1,0],[-canal.x+.59,45,-1,0]]){
  const g=new Ground(works());const b=bodyAt(x,z,sea-.66);
  assert.ok(b.swimming);
  const c=walkingClock(b,g);
  const progress:number[]=[];
  for(let n=0;n<170;n++){
   const visual=c.tick(1/120,true,dt=>{b.vx=2.83*dx;b.vz=2.83*dz;g.advance(b,dt)});
   if(g.mounting(b))progress.push(g.ascent(b));
   if(visual.eye+.932<.206){
    assert.ok(Math.abs(visual.x)<canal.x-.353);
    assert.ok(visual.z>canal.near+.353&&visual.z<canal.far-.353);
   }
  }
  assert.ok(progress.length>=55);
  assert.ok(progress.every((x,i)=>!i||x>progress[i-1]));
  assert.equal(g.ascent(b),-1);
  assert.ok(b.grounded&&b.y===0&&!b.swimming);
 }
});
