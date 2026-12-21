import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { bodyAt, bounds, canal, deck, dist, Ground, intersects, sea, works } from '../src/components/reflejo/ground';
import { MAX_PARTS } from '../src/components/reflejo/network/wire';
import { Support } from '../src/components/reflejo/structure';
import {buildCity, type Part} from '../src/components/reflejo/city';
import {controlAt} from '../src/components/reflejo/bridge';
import { commands, menus } from '../src/components/reflejo/controls';

const part=(args:Partial<Part>={}):Part=>({x:0,y:.5,z:0,w:1,h:1,d:1,surface:'tile',color:'#f67',...args});
const city=buildCity();
const step=1/90;

test('leaves move a player back to either bank, regardless of render rate',()=>{
 for(const rate of [15,30,60,90,120]){
  for(const z of [39.75,41.2,46.94,47.2,47.6,52.8,54.64]){
   const g=new Ground(works());
   const b=bodyAt(0,z);
   for(let i=0;i<rate*4;i++){
    b.vz=0;
    g.tide(b,1,1/rate);g.advance(b,1/rate);
    assert.ok(Number.isFinite(b.y));
   }
   assert.equal(g.opening,1);
   assert.ok(z<canal.center?b.z<canal.near:b.z>canal.far,JSON.stringify({b,z,rate}));
   assert.equal(b.y,0);
   assert.equal(controlAt(b),'muelle');
  }
 }
});

test('swimmers can pass under the lifted bridge and climb onto either quay',()=>{
 for(const side of [-1,1]){
  const g=new Ground(works());g.opening=1;
  const b=bodyAt(0,47.2,sea-.66);
  for(let i=0;i<330;i++){b.vz=side*3.7;g.tide(b,1,step);g.advance(b,step)}
  assert.equal(b.swimming,false);
  assert.equal(b.y,0);
  assert.ok(side*(b.z-47.2)>7.51);
 }
});
test('lowering a deck cannot trap a swimmer and restoring it leaves both quays connected',()=>{
 for(const z of [41,44,47.2,51,53.8]){
  const g=new Ground(works());g.opening=1;
  const b=bodyAt(0,z,sea-.66);
  for(let i=0;i<220;i++){g.tide(b,0,step);g.advance(b,step)}
  assert.ok(Math.abs(b.x)>canal.width*.5||b.y===0);
  assert.equal(g.opening,0);
 }
 assert.equal(deck(0,47.2,0),0);
 assert.equal(deck(0,47.2,1),null);
 assert.ok((deck(0,40.5,.51)??0)>0);
});

test('the scale model is permanent, the footbridge is reachable on foot',()=>{
 const g=new Ground([...city.parts,...works()]);
 const player=bodyAt();
 for(let i=0;i<1450;i++){player.vz=4.85;g.advance(player,step)}
 assert.ok(player.z>81);assert.equal(player.swimming,false);
 assert.equal(controlAt(bodyAt(3,6.7)),'maqueta');
 for(const item of g.pieces.slice(-works().length)){
  assert.equal(g.set(item.id,true),undefined);
  assert.equal(item.dead,false);
 }
});
test('the world stays in bounds, and a repaired wall moves the player to an unoccupied cell',()=>{
 const g=new Ground([part({h:2,w:3,d:4,y:1})]);
 const b=bodyAt(0,0);
 assert.equal(g.safe(b),false);
 g.recover(b);
 assert.equal(g.safe(b),true);
 b.x=bounds.east-.5;b.z=bounds.south-.5;
 b.vx=b.vz=8.35;
 for(let i=0;i<180;i++)g.advance(b,step);
 assert.ok(b.x<bounds.east&&b.z<bounds.south);
});
test('step height and oriented doors allow walking through a precise opening',()=>{
 const g=new Ground([part({y:.13,h:.26}),part({x:1.55,y:1.5,h:3,w:4,d:.25,ry:Math.PI/2})]);
 const b=bodyAt(-1.75,0);
 let high=0;
 for(let i=0;i<120;i++){b.vx=4.8;g.advance(b,step);high=Math.max(high,b.y)}
 assert.equal(high,.26);
 assert.ok(b.x<1.38);
 const hit=g.ray(new Vector3(0,1.3,0),new Vector3(1,0,0),3);
 assert.equal(hit.item?.id,1);assert.ok(Math.abs(hit.length-1.425)<.001);
 g.set(1,true);
 assert.equal(g.ray(new Vector3(0,1.3,0),new Vector3(1,0,0),3).item,undefined);
 assert.ok(g.ray(new Vector3(0,1.3,0),new Vector3(1,0,0),3,'repair').item);
 for(let i=0;i<40;i++){b.vx=4.8;g.advance(b,step)}
 assert.ok(b.x>2.3);
 assert.equal(intersects(b,g.pieces[1].box),false);
});
test('a canopy can lose one leg. Two cut supports drop it with its sign, never the neighbouring hall',()=>{
 const g=new Ground([
  part({x:-2}),part({x:2}),part({y:1.25,h:.5,w:5.1}),part({y:1.82,h:.64,w:3,solid:false}),
  part({x:6,w:3,h:5,y:2.5}),part({x:6,w:4,h:.5,y:5.25}),part({y:12,solid:false}),
 ]);
 const support=new Support(g);
 g.set(0,true);
 assert.deepEqual(support.unstable([0]),[]);
 g.set(1,true);
 const lost=support.unstable([1]);
 assert.deepEqual(lost.sort(),[2,3]);
 for(const id of lost)g.set(id,true);
 const rebuild=support.connected([3]);
 assert.ok(rebuild.includes(3)&&rebuild.includes(2)&&(rebuild.includes(0)||rebuild.includes(1)));
 assert.ok(!rebuild.includes(5));
});
test('all five seats point at the first mobile in both camera aspect ratios',()=>{
 const g=new Ground([...city.parts,...works()]);
 for(const seat of [0,1,2,3,4]){
  const dx=(seat%2?1:-1)*Math.ceil(seat/2)*.98;
  const yaw=Math.atan2(dx,16.5);
  for(const side of [.385,.81]){
   const focus=new Vector3(dx,1.4,9),front=new Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
   const camera=focus.clone().addScaledVector(front,-3.5).add(new Vector3(side*Math.cos(yaw),.74,-side*Math.sin(yaw)));
   const dir=focus.clone().addScaledVector(front,16.5).sub(camera).normalize();
   const h=g.ray(camera,dir,68);
   assert.ok(h.item&&!h.item.part.fixed,'Seat '+seat);
   assert.ok(h.point.z< -6&&h.point.z> -9.2,JSON.stringify(h.point));
   const broken=g.cluster(h.point,1.08,false,h.item);
   assert.ok(broken.length>=2&&broken.length<75);
  }
 }
});
test('all destinations allow a safe return after full removal and repair',()=>{
 const g=new Ground([...city.parts,...works()]);
 const b=bodyAt();
 for(const dead of [false,true,false]){
  for(const o of g.pieces)g.set(o.id,dead);
  for(const p of city.places){
   g.recover(b,p);
   assert.ok(g.safe(b,true),p.id);
   assert.ok(dist(p,b)<2.5,p.id);
  }
 }
 assert.ok(g.pieces.length<=MAX_PARTS, `The network must represent all ${g.pieces.length} physical parts`);
 assert.equal(g.broken.size,0);
});
test('touch actions have matching keyboard commands',()=>{
 assert.equal(commands.KeyX,'pulse');assert.equal(commands.KeyR,'repair');
 assert.equal(commands.KeyE,'lever');assert.equal(commands.KeyF,'grab');assert.equal(commands.Space,'leap');
 assert.equal(menus.KeyM,'map');assert.equal(menus.KeyI,'social');
});

test('a below-grade lintel loses its supports, a parked car is never a foundation',()=>{
 const g=new Ground([
  part({z:-109,y:-10.98,h:.36,w:14,d:5,fixed:true}),
  part({z:-109,y:-10.3}),part({z:-109,y:-9.91+.81,h:1.4}),
  part({z:-109,y:-8.26,h:.28,w:3}),
  part({z:-109,y:-9.15,h:2.06,x:1.19,automobile:'school'}),
  part({z:-109,y:-9.15,h:2.06,x:-1.19,carrier:4})
 ]);
 const support=new Support(g);
 g.set(2,true);
 assert.deepEqual(support.unstable([2]),[3]);
 g.set(3,true);
 assert.deepEqual(support.connected([3]),[3,2]);
 assert.equal(g.pieces[4].dead,false);
});
