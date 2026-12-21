import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3 as V} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {rest,type Person} from '../src/components/reflejo/paseantes/rig';
import {hits} from '../src/components/reflejo/paseantes/impact';
import {traffic} from '../src/components/reflejo/paseantes/traffic';

const walker=(id:number,x=0,z=0):Person=>({
 id,body:bodyAt(x,z),scale:1,yaw:0,speed:0,distance:0,talk:0,look:0,stunned:false
});
function range(ground:Ground,people:Person[]){
 const rigs=people.map(({body})=>rest.map(([x,y,z])=>new Matrix4().makeTranslation(body.x+x,body.y+y,body.z+z)));
 const shots:{id:number;velocity:V;point:V}[]=[];
 const interaction=hits(ground,people,p=>rigs[p.id],(p,v,point)=>shots.push({id:p.id,velocity:v.clone(),point:point.clone()}));
 return {...interaction,rigs,shots};
}

test('Pulse ray resolves the visible surface in front of a solid, including separated limbs',()=>{
 const {trace,rigs}=range(new Ground([]),[walker(0,0,-3),walker(1)]);
 const forward=new V(0,0,-1);
 assert.ok(Math.abs(trace(new V(0,1.3,5),forward,68)-4.828)<1e-5);
 assert.equal(trace(new V(0,1.3,5),forward,4.7),Infinity);
 assert.equal(trace(new V(0,.27,5),forward,68),Infinity);
 assert.ok(trace(new V(.087,.27,5),forward,68)<5);
 assert.equal(trace(new V(0,1.91,5),forward,68),Infinity);
 assert.equal(trace(new V(.5,1.11,5),forward,68),Infinity);
 rigs[1][5].setPosition(.63,1.11,0);
 assert.ok(trace(new V(.5,1.11,5),forward,68)<5);
 assert.equal(trace(new V(0,1.25,0),forward,68),0);
 assert.ok(trace(new V(0,2,0),new V(0,-1,0),68)<.25);
 assert.equal(trace(new V(0,1,1),new V(),68),Infinity);
});

test('Blast uses articulated reach, local falloff, directional force and occlusion by walls',()=>{
 const ground=new Ground([{x:0,y:1,z:1,w:6,h:2,d:.24,surface:'stone',color:'#ffffff'}]);
 const {impact,shots}=range(ground,[walker(0),walker(1,1.3),walker(2,0,2),walker(3,10)]);
 const at=new V(0,1.31,.172),direction=new V(0,0,-1);
 assert.equal(impact(at,3,1,direction),2);
 assert.deepEqual(shots.map(s=>s.id),[0,1]);
 assert.ok(shots[0].velocity.y>8&&shots[0].velocity.z<-8);
 assert.ok(shots[1].velocity.x>0&&shots[1].velocity.y<shots[0].velocity.y);
 assert.equal(impact(at,3,0),0);
 assert.equal(impact(at,0,1),0);
 assert.deepEqual(at,new V(0,1.31,.172));
 assert.deepEqual(direction,new V(0,0,-1));
 ground.set(0,true);
 assert.equal(impact(at,3,1),3);
 assert.equal(impact(new V(.192,.82,0),.02,.52),1);
});

test('A vehicle uses its live, rotated footprint and only strikes once per passage',()=>{
 const ground=new Ground([{x:-3,y:.62,z:0,w:1.8,h:1,d:4,surface:'steel',color:'#abc',automobile:'school',ry:Math.PI*.5}]);
 const chassis=ground.pieces[0],flow=traffic(ground);
 const p=walker(0),off=walker(1,0,1.28),above=walker(2);above.body.y=2.1;
 const shots:V[]=[];
 const tick=(x:number,t:number,dt=.05)=>{
  chassis.matrix.setPosition(x,.62,0);
  flow.sample(dt);
  flow.collide(dt,t,[p,off,above],(person,v)=>{
   assert.equal(person.id,0);
   shots.push(v.clone());
  });
 };
 tick(-3,0);assert.equal(shots.length,0);
 tick(-2,1);assert.equal(shots.length,1);
 assert.ok(shots[0].x>8&&shots[0].y>5);
 tick(-1,1.05);assert.equal(shots.length,1);
 tick(9,2);tick(-1,2.1);assert.equal(shots.length,1);
 tick(.3,2.2,0);assert.equal(shots.length,1);
 chassis.dead=true;tick(1.3,3);assert.equal(shots.length,1);
 chassis.dead=false;flow.reset();tick(.3,4);assert.equal(shots.length,2);
 assert.ok(shots[1].x<0);
 assert.equal(chassis.part.x,-3);
});
