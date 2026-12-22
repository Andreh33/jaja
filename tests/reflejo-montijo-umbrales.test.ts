import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {loadTerrain} from '../src/components/reflejo/vega/altimetry';
import {contours} from '../src/components/reflejo/vega/contours';
import {getValley} from '../src/components/reflejo/vega/data';
import {foundations} from '../src/components/reflejo/vega/solid';
import {furniture,furniturePlan} from '../src/components/reflejo/vega/furniture';
import {line,schoolFence} from '../src/components/reflejo/vega/colon-plano';
import {stops,railPoint} from '../src/components/reflejo/vega/rail-corridor';
import {isaacMesh} from '../src/components/reflejo/vega/parques-isaac';
import {centers} from '../src/components/reflejo/vega/parques-plano';
import {fabric} from '../src/components/reflejo/vega/geometry';
import {streetPaving} from '../src/components/reflejo/vega/aceras';
import {mercadona} from '../src/components/reflejo/vega/mercadona';

type Point={x:number;z:number};
const gates=[
  {x:3521.272,z:-1139.943,yaw:Math.atan2(6.72,37.37)},
  {x:3650.714,z:-1180.21,yaw:Math.atan2(19.16,23.56)},
];
function at(g:typeof gates[number],u:number,v:number){
  const c=Math.cos(g.yaw),s=Math.sin(g.yaw);
  return {x:g.x+u*c+v*s,z:g.z-u*s+v*c};
}

async function valley(){
  const previous=global.fetch;
  global.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
  try {await Promise.all([loadTerrain(),getValley()]);} finally {global.fetch=previous;}
  return getValley();
}

test('Montijo · paso desde la calzada con barandillas, mobiliario y fachadas activos',async()=>{
  const data=await valley(),ground=new Ground([]),walls=foundations(data,ground);
  const props=furniture(new T.Scene(),ground,data,true);
  function focus(p:Point){walls.focus(p.x,p.z);props.focus(p.x,p.z);}
  function walk(a:Point,b:Point){
    focus(a);
    const body=bodyAt(a.x,a.z,ground.footHeight(a.x,a.z,0));
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    for(let i=0;i<Math.ceil((d+.4)*60/2.2);i++){
      body.vx=2.2*dx/d;body.vz=2.2*dz/d;
      ground.advance(body,1/60);
      if(Math.hypot(body.x-b.x,body.z-b.z)<.08)return body;
    }
    assert.fail('Corte de paso en '+body.x+', '+body.z+' hacia '+b.x+', '+b.z);
  }
  try {
    for(const u of [9,40]){
      const start=railPoint(stops[0].distance+u,1,u===9?23:24);
      const end=railPoint(stops[0].distance+u,1,4.4);
      assert.equal(walk(start,end).y,.608);
    }
    for(const [x,z] of [[3110.5,187],[3105.5,214]])walk({x,z},{x:3135,z});
    walk({x:3184,z:243},{x:3184,z:218});
    walk({x:3180.99,z:-125.63},{x:3166.76,z:-130.38});
    walk(line(-142.27),line(-142.27,11));
    for(const [a,b] of schoolFence){
      for(const t of [0,.25,.5,.75,1]){
        const x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z);
        assert.ok(!ground.safe(bodyAt(x,z,.075),true),'Hueco en CEPA '+x+','+z);
      }
    }
    for(const [i,g] of gates.entries()){
      for(const u of i?[-.71,0,.71]:[-1.45,-.5,0,1.08,1.45]){
        const a=at(g,u,6.21),b=at(g,u,-7.21);
        walk(a,b);walk(b,a);
      }
      const ramp=at(g,0,3.265);
      assert.ok(Math.abs(ground.floor(ramp.x,ramp.z)-.051)<.003);
    }
    walk({x:3656.61,z:-1174.908},{x:3644.818,z:-1185.512});
    const plan=furniturePlan(data);
    for(const id of [26623,27296,27297,27298,27299,27300,28074,29926,30081,30082,30083,30084,32504,32505,32506]){
      const p=plan.find(p=>p.id===id)!;
      assert.ok(p);
      focus(p);
      assert.ok(!ground.local(p.x,p.z,.12).some(q=>q.part.x===p.x&&q.part.z===p.z),String(id));
    }
  }finally{props.dispose();walls.dispose();}
});

test('Entradas de Mercadona · el firme de los vados queda a la vista sobre la malla de acera',async()=>{
  const data=await valley(),terrain=contours(new T.Scene(),true);
  for(let i=0;i<45;i++)terrain.update(3113,187,i/30);
  const lanes=Object.values(data.tiles).flatMap(tile=>tile[1]).filter(r=>
    Math.abs(r[0]*.01-3113)<54&&Math.abs(r[1]*.01-200)<71);
  const {body,trees}=fabric([[],lanes],new T.MeshBasicMaterial({side:T.DoubleSide}),data.places);
  const texture=new T.Texture(),lot=mercadona(true,texture);
  lot.position.set(3184,0,187);lot.updateMatrixWorld(true);
  const paving=lot.children.find(m=>m instanceof T.Mesh&&!(m instanceof T.InstancedMesh)&&
    m.geometry.attributes.coat) as T.Mesh;
  const ray=new T.Raycaster();
  function displace(mesh:T.Mesh){
    const p=mesh.geometry.attributes.position,v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
      p.setY(i,p.getY(i)+terrain.relativeRise(v.x,v.z));
    }
    mesh.geometry.computeBoundingSphere();
  }
  try{
    displace(body);displace(paving);
    for(const z of [185,187,190,212,214,218]){
      for(let x=z<200?3115:3110;x<3129;x+=.5){
        const base=terrain.relativeRise(x,z);
        ray.set(new T.Vector3(x,base+.159,z),new T.Vector3(0,-1,0));
        const road=ray.intersectObject(body,false)[0]?.point.y??-Infinity;
        const apron=ray.intersectObject(paving,false)[0]?.point.y;
        assert.ok(apron>road&&apron-base>.06,'Vado oculto en '+x+', '+z);
        if(Number.isFinite(road))assert.ok(apron-base>.077,'El acceso debe superar la acera');
      }
    }
    assert.ok(!trees.some(([x,z])=>x>3107&&x<3124&&z>210&&z<220));
    const ronda=Object.values(data.tiles).flatMap(tile=>tile[1]).filter(r=>r[0]===326324&&r[1]===-97776);
    assert.ok(ronda.length);
    const frontage=fabric([[],ronda],body.material,data.places);
    assert.ok(!frontage.trees.some(([x,z])=>Math.hypot(x-3242.868,z+958.483)<.2));
    frontage.body.geometry.dispose();
  }finally{
    terrain.dispose();texture.dispose();body.geometry.dispose();body.material.dispose();
    lot.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    lot.userData.dispose?.();
  }
});

test('Isaac Peral · malla continua solo fuera de los pasos y con secciones cortas',()=>{
  const net=isaacMesh(centers[0]);
  net.position.set(3588,0,-1235);net.updateMatrixWorld(true);
  try{
    const p=net.geometry.attributes.position;
    assert.ok(p.count<300);
    for(let k=0;k<p.count;k+=2){
      assert.equal(p.getX(k),p.getX(k+1));assert.equal(p.getZ(k),p.getZ(k+1));
      assert.ok(p.getY(k+1)-p.getY(k)>.95);
    }
    for(const gate of gates)for(const d of [0,5]){
      const {x,z}=at(gate,d,2);
      const dir=new T.Vector3(-Math.sin(gate.yaw),0,-Math.cos(gate.yaw));
      const hits=new T.Raycaster(new T.Vector3(x,1.21,z),dir,0,4).intersectObject(net);
      assert.equal(hits.length!==0,d!==0);
    }
  }finally{net.geometry.dispose();net.material.dispose();}
});

test('Paz, Puente y Calzada Romana · continuidad del rebaje incluso entre tramos de calle',async()=>{
  const data=await valley(),pave=streetPaving(data);
  const roads=Object.values(data.tiles).flatMap(tile=>tile[1]);
  // Distances projected from the clear width of each garage to the kerb.
  for(const [x,z,start,end] of [
    [290828,-115265,23.192,25.842],
    [271587,75202,30.815,31.845],[271869,72030,0,1.862],
    [320722,121146,36.897,40.059],[324704,120709,0,2.69],
  ]){
    const r=roads.find(row=>row[0]===x&&row[1]===z)!;
    const neighbors=roads.filter(([u,v])=>Math.abs(u-x)<6600&&Math.abs(v-z)<6600);
    const {body}=fabric([[],neighbors],new T.MeshBasicMaterial({side:T.DoubleSide}),data.places);
    const d=Math.hypot(r[2]-x,r[3]-z),dx=(r[2]-x)/d,dz=(r[3]-z)/d;
    const n=Math.ceil((end-start)/.1);
    try{
      for(let i=0;i<=n;i++){
        const t=start+(end-start)*i/n;
        const u=x*.01+dx*t-dz*2.905,v=z*.01+dz*t+dx*2.905;
        const ray=new T.Raycaster(new T.Vector3(u,.117,v),new T.Vector3(0,-1,0));
        const top=ray.intersectObject(body,false)[0]?.point.y;
        assert.ok(Math.abs(top-.043)<.002,'Salto en el borde de calzada '+u+', '+v);
        assert.ok(Math.abs(top-pave(u,v))<.002);
      }
    }finally{body.geometry.dispose();body.material.dispose();}
  }
});
