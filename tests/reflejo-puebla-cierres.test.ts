import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { madrono, courtWalls, madronoGround } from '../src/components/reflejo/pistas-madrono';
import { type Valley, survey, outerLanes } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { entry, portals } from '../src/components/reflejo/vega/access';
import { foundations } from '../src/components/reflejo/vega/solid';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { fresno, fresnoFront } from '../src/components/reflejo/vega/fresno';
import { fresnoSolids, type Pair } from '../src/components/reflejo/vega/fresno-plano';
import { madrono as garden } from '../src/components/reflejo/vega/madrono';
import { heightWindow } from '../src/components/reflejo/vega/contours';
import { decodeTerrain } from '../src/components/reflejo/vega/altimetry';
import { fabric } from '../src/components/reflejo/vega/geometry';

const base='public/district/reflejo/vega/';
const load=(name:string)=>JSON.parse(readFileSync(base+name+'.json','utf8'));
const data:Valley=load('valle');
survey(data,load('alturas-v1'));
outerLanes(data,load('vias-v1'));
supplement(data);
portals(data);

function route(visit:(walk:(x:number,z:number,u:number,v:number)=>void,
  safe:(x:number,z:number)=>boolean)=>void) {
  const ground=new Ground([]),walls=foundations(data,ground);
  ground.fixtures(courtWalls());
  const props=furniture(new T.Scene(),ground,data,false);
  function focus(x:number,z:number){walls.focus(x,z);props.focus(x,z)}
  function safe(x:number,z:number){
    focus(x,z);
    return ground.safe(bodyAt(x,z,ground.floor(x,z)),true);
  }
  function walk(x:number,z:number,u:number,v:number){
    focus((x+u)/2,(z+v)/2);
    const p=bodyAt(x,z,ground.footHeight(x,z,ground.floor(x,z)));
    p.grounded=true;
    const steps=Math.ceil(Math.hypot(u-x,v-z)/.145),dt=.032;
    for(let i=0;i<steps;i++){
      p.vx=(u-x)/steps/dt;
      p.vz=(v-z)/steps/dt;
      ground.advance(p,dt);
    }
    assert.ok(Math.hypot(p.x-u,p.z-v)<.21,'Bloqueo en '+[p.x,p.z]+' hacia '+[u,v]);
  }
  try{visit(walk,safe)}finally{walls.dispose();props.dispose()}
}

test('Patos e IES · portilla oeste, retranqueo oriental y paso peatonal y rodado',()=>{
  route((walk,safe)=>{
    walk(2877.8,1303.19,2894.5,1304.96);
    assert.ok(safe(2974.8,1271.244));
    assert.ok(!safe(2975.23,1271.244));
    walk(2995.24,1221,2995.24,1275);
    walk(3042,1221,3042,1251);
    assert.ok(!safe(3090,1233.9));
  });
});

test('Plaza del Almendro y pistas · los ocho accesos siguen transitables con mobiliario',()=>{
  const {x,z,yaw}=madrono,c=Math.cos(yaw),s=Math.sin(yaw);
  const local=(u:number,v:number):Pair=>[x+c*u+s*v,z-s*u+c*v];
  route((walk,safe)=>{
    walk(3170.57,833.87,3186.57,833.87);
    walk(3248.57,839.27,3232.57,839.27);
    for(const d of [-1,1]){
      walk(...local(-9.7,44*d),...local(-9.7,24*d));
      for(const row of [-10.5,10.5])walk(...local(20*d,row),...local(5*d,row));
      assert.ok(!safe(...local(13.5*d,0)));
    }
  });
});

test('El Fresno · las jambas y hojas no tapan portales ni invaden la calzada',()=>{
  const tiles=Object.values(data.tiles),rows=tiles.flatMap(q=>q[0]);
  const lanes=tiles.flatMap(q=>q[1]).filter(([x,z])=>Math.hypot(x*.01-3240,z*.01-800)<130);
  const groups=[true,false].map(flag=>fresno(data,flag,new T.Texture()));
  for(const set of groups){
    assert.equal(set.length,2);
    for(const g of set)g.updateMatrixWorld(true);
  }
  route((walk)=>{
    for(const [id,d] of [[18700,7],[18702,9],[18699,16],[18693,7],[18703,5]]){
      const door=entry(rows.find(r=>r[4]===id)!)!;
      assert.ok(!fresnoFront(id,door.face));
      const dir=new T.Vector3(Math.sin(door.yaw),0,Math.cos(door.yaw));
      const a=new T.Vector3(door.x,1.45,door.z).addScaledVector(dir,-1);
      const b=a.clone().addScaledVector(dir,d+1);
      walk(a.x,a.z,b.x,b.z);
      const ray=new T.Raycaster(a,dir,0,d+1);
      for(const set of groups)assert.equal(ray.intersectObjects(set,true).length,0);
    }
  });
  assert.ok(lanes.length>0);
  for(const p of fresnoSolids())for(const [x,z,u,v,width] of lanes){
    const dx=u-x,dz=v-z;
    const t=T.MathUtils.clamp(((100*p.x-x)*dx+(100*p.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
    const r=Math.hypot(p.x-(x+t*dx)*.01,p.z-(z+t*dz)*.01)-width*.005;
    assert.ok(r>.5*Math.hypot(p.w,p.d)+.58);
  }
});

// Compare the shader's interpolated vertex lift with terrain sampled in the
// interior of each triangle. A coarse diagonal can swallow an entire path.
test('Santo Toribio y Madroño · césped y canchas siguen el relieve a menos de 5 mm',async()=>{
  const raw=readFileSync(base+'terreno-v1.bin');
  const terrain=await decodeTerrain(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
  const grid=heightWindow();
  grid.fill(terrain,3180,650);
  function check(g:T.Group,level:number,minimumArea:number){
    let area=0;
    g.updateMatrixWorld(true);
    g.traverse(o=>{
      if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh)return;
      const p=o.geometry.getAttribute('position'),index=o.geometry.index;
      const at=(i:number)=>new T.Vector3().fromBufferAttribute(p,index?index.getX(i):i)
        .applyMatrix4(o.matrixWorld);
      for(let i=0;i<(index?.count??p.count);i+=3){
        const points=[at(i),at(i+1),at(i+2)];
        if(points.some(v=>Math.abs(v.y-level)>.00001))continue;
        area+=new T.Triangle(...points).getArea();
        const lift=points.map(v=>grid.sample(v.x,v.z));
        for(const [a,b,c] of [[.5,.5,0],[.5,0,.5],[0,.5,.5],[.333,.333,.334]]){
          const q=points[0].clone().multiplyScalar(a).addScaledVector(points[1],b).addScaledVector(points[2],c);
          const y=lift[0]*a+lift[1]*b+lift[2]*c;
          assert.ok(Math.abs(y-grid.sample(q.x,q.z))<.005,g.name+' en '+[q.x,q.z]);
        }
      }
    });
    assert.ok(area>=minimumArea);
  }
  check(garden(true,new T.Texture()),.128,2300);
  check(madronoGround(true),.113,1079);
  grid.texture.dispose();
});

test('Patos, El Acebo y El Fresno · cebras visibles y bordillos rebajados',()=>{
  const roads=Object.values(data.tiles).flatMap(tile=>tile[1]);
  const start=new T.Vector3(),ray=new T.Raycaster(start,new T.Vector3(0,-1,0));
  const top=(group:T.Object3D,x:number,z:number,yaw:number,offset:number)=>{
    start.set(x+Math.sin(yaw)*offset,1,z+Math.cos(yaw)*offset);
    return ray.intersectObject(group,true)[0].point.y;
  };
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const [x,z,id] of [[2878.28,1304.313,287372],[3287.152,810.197,328651]]){
    const row=roads.find(l=>l[0]===id&&l[3]>l[1])!;
    const mesh=fabric([[],[row]],mat,data.places).body;
    const yaw=Math.atan2(row[1]-row[3],row[2]-row[0]);
    for(let i=-2;i<=2;i++)
      assert.ok(Math.abs(top(mesh,x,z,yaw,i*.93)-.033)<.001);
    for(const s of [-1,1])
      assert.ok(top(mesh,x,z,yaw,s*(row[4]/200+.1))<.08);
  }
  mat.dispose();
  const g=fresno(data,true,new T.Texture())[0];
  g.updateMatrixWorld(true);
  for(let i=-3;i<=3;i++)
    assert.ok(Math.abs(top(g,3248.295,807.879,.101141,i*.724)-.048)<.001);
  for(const s of [-1,1]){
    const edge=top(g,3248.295,807.879,.101141,3.126*s);
    assert.ok(edge>.033&&edge<.075);
  }
});
