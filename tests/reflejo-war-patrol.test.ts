import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import type {Player} from '../src/components/reflejo/network/types';
import {director} from '../src/components/reflejo/war/director';
import {Score} from '../src/components/reflejo/war/rules';

function deploy(ground:Ground){
 const sound={hit(){},emit(){}} as unknown as Parameters<typeof director>[2];
 const fx={impact(){},trace(){}} as unknown as Parameters<typeof director>[3];
 return director(ground,true,sound,fx,new Score(),()=>{});
}
function team():Player[]{
 return [[-105,-65],[0,-65],[102,32],[-80,60]].map(([x,z],i)=>({
  id:'friend'+i,seat:i+1,online:true,avatar:{kind:0,color:0},
  pose:{x,y:0,z,yaw:0,pitch:0,action:0}
 }));
}
test('Reflejo · distant entries flank every active teammate even in five different streets',()=>{
 const ground=new Ground([]),round=deploy(ground);
 const body=bodyAt(97,-75),eye=new Vector3(body.x,1.56,body.z),gaze=new Vector3(0,0,-1);
 const players=team(),all=new Map<string,{x:number;z:number}>([['home',body],...players.map(p=>[p.id,p.pose] as const)]);
 const targets=new Set<string>(),arrived=new Set<number>(),fired=new Set<string>();
 const sides=new Set<number>();
 for(let i=0;i<30*18;i++){
  round.update(1/30,eye,gaze,body,players);
  for(const enemy of round.enemies){
   const id=enemy.target!;
   assert.ok(all.has(id));
   targets.add(id);
   if(!arrived.has(enemy.id)){
    arrived.add(enemy.id);
    for(const pos of all.values())assert.ok(Math.hypot(pos.x-enemy.x,pos.z-enemy.z)>19);
   }
   if(enemy.shot>0)fired.add(id);
   if(enemy.seen)sides.add(enemy.stray);
  }
  if(fired.size===5&&sides.size===2)break;
 }
 assert.equal(targets.size,5);
 assert.equal(fired.size,5);
 assert.equal(sides.size,2);
 players[0].online=false;
 round.update(1/30,eye,gaze,body,players);
 assert.ok(round.enemies.every(o=>o.target!==players[0].id));
 round.dispose();
});

test('Reflejo · guards investigate the last visible corner when the player ducks behind a wall',()=>{
 const g=new Ground([{x:22,z:0,y:2,w:.3,d:19,h:4,surface:'brick',color:'#ccc'}]);
 const round=deploy(g),body=bodyAt(19,0),eye=new Vector3(19,1.55,0),dir=new Vector3(0,0,-1);
 round.skip();
 round.update(1/30,eye,dir,body);
 const guard=round.enemies[0];
 Object.assign(guard,bodyAt(13,-6));
 round.update(1/30,eye,dir,body);
 assert.equal(guard.seen,true);
 assert.equal(guard.lastSeen?.x,19);
 body.x=26;body.z=-5;eye.set(26,1.55,-5);
 for(let i=0;i<19;i++)round.update(1/30,eye,dir,body);
 assert.equal(guard.seen,false);
 assert.equal(guard.lastSeen?.x,19);
 assert.ok(guard.dx>0&&guard.dz>.25);
 g.set(0,true);
 for(let i=0;i<13;i++)round.update(1/30,eye,dir,body);
 assert.equal(guard.lastSeen?.x,26);
 round.dispose();
});
