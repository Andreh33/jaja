import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground,bodyAt } from '../src/components/reflejo/ground';
import { type Valley, survey, outerLanes } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { entry,portals } from '../src/components/reflejo/vega/access';
import { foundations } from '../src/components/reflejo/vega/solid';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { porches,porcheSolids,porcheFront } from '../src/components/reflejo/vega/porches';

const load=(name:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+name+'.json','utf8'));
const data:Valley=load('valle');
survey(data,load('alturas-v1'));
outerLanes(data,load('vias-v1'));
supplement(data);
portals(data);

test('María Enríquez · tres entradas con escalón y acera continua',()=>{
  const ground=new Ground([]),walls=foundations(data,ground),props=furniture(new T.Scene(),ground,data,false);
  const rows=Object.values(data.tiles).flatMap(tile=>tile[0]);
  const groups=[true,false].flatMap(m=>porches(data,m,new T.Texture()));
  assert.equal(groups.length,6);
  for(const g of groups)g.updateMatrixWorld(true);
  walls.focus(2677,-647);props.focus(2677,-647);
  function traverse(a:T.Vector3,b:T.Vector3){
    const player=bodyAt(a.x,a.z,ground.floor(a.x,a.z));
    player.grounded=true;
    const steps=Math.ceil(a.distanceTo(b)/.145),dt=.032;
    for(let i=0;i<steps;i++){
      player.vx=(b.x-a.x)/steps/dt;
      player.vz=(b.z-a.z)/steps/dt;
      ground.advance(player,dt);
    }
    assert.ok(Math.hypot(player.x-b.x,player.z-b.z)<.11);
  }
  try{
    for(const id of [2826,2825,2823]){
      const door=entry(rows.find(r=>r[4]===id)!)!;
      assert.ok(porcheFront(id,door.face));
      const dir=new T.Vector3(Math.sin(door.yaw),0,Math.cos(door.yaw));
      const lateral=new T.Vector3(dir.z,0,-dir.x);
      for(const d of [-.28,0,.28]){
        const a=new T.Vector3(door.x,1.43,door.z).addScaledVector(dir,-1).addScaledVector(lateral,d);
        const b=a.clone().addScaledVector(dir,6);
        for(const y of [.4,1.43,1.88]){
          const ray=new T.Raycaster(a.clone().setY(y),dir,0,6);
          assert.equal(ray.intersectObjects(groups,true).length,0);
        }
        traverse(a,b);
        traverse(b,a);
      }
    }
    const block=groups[0];
    for(const depth of [-3.34,-3.78,-4.06]){
      const point=(x:number)=>block.localToWorld(new T.Vector3(x,0,depth));
      traverse(point(-6.8),point(14.45));
    }
  }finally{walls.dispose();props.dispose()}
});

test('María Enríquez · ambas filas de la celosía conservan los cuatro pétalos calados',()=>{
  for(const mobile of [true,false]){
    const house=porches(data,mobile,new T.Texture()).find(g=>g.userData.shellId===2825)!;
    house.updateMatrixWorld(true);
    const dir=new T.Vector3(0,0,-1).transformDirection(house.matrixWorld);
    for(const row of [.746,1.012]){
      const clear=(x:number,y:number)=>{
        const from=house.localToWorld(new T.Vector3(2.00625+x,row+y,-4.31));
        return new T.Raycaster(from,dir,0,.61).intersectObject(house,true).length===0;
      };
      assert.ok(clear(0,0));
      for(const s of [-1,1]){
        assert.ok(clear(.09*s,0)&&clear(0,.09*s));
        for(const t of [-1,1])assert.ok(!clear(.08*s,.08*t));
      }
    }
  }
});

test('María Enríquez · los muretes dejan al menos 1,65 m hasta la calzada',()=>{
  const lanes=Object.values(data.tiles).flatMap(t=>t[1])
    .filter(r=>data.names[r[6]]==='Calle María Enríquez');
  assert.ok(lanes.length);
  const parts=porcheSolids(data);
  assert.equal(parts.filter(p=>p.h<.3).length,3);
  assert.ok(parts.some(p=>p.h>1));
  for(const p of parts){
    const c=Math.cos(p.ry??0),s=Math.sin(p.ry??0);
    for(const a of [-.5,0,.5])for(const b of [-.5,.5]){
      const px=p.x+c*p.w*a+s*p.d*b,pz=p.z-s*p.w*a+c*p.d*b;
      for(const [x,z,u,v,w] of lanes){
        const dx=u-x,dz=v-z;
        const t=T.MathUtils.clamp(((px*100-x)*dx+(pz*100-z)*dz)/(dx*dx+dz*dz||1),0,1);
        assert.ok(Math.hypot(px-(x+t*dx)*.01,pz-(z+t*dz)*.01)-w*.005>1.65);
      }
    }
  }
});
