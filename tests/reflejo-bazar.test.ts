import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground,bodyAt } from '../src/components/reflejo/ground';
import { survey,edge,type Valley } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { portals } from '../src/components/reflejo/vega/access';
import { partition } from '../src/components/reflejo/vega/fracture';
import { muebles } from '../src/components/reflejo/vega/hogar';
import { foundations } from '../src/components/reflejo/vega/solid';
import { fabric,frontage } from '../src/components/reflejo/vega/geometry';
import { chinaHao } from '../src/components/reflejo/vega/bazar-interior';
import { discoteca } from '../src/components/reflejo/vega/discoteca';
import { terrazas } from '../src/components/reflejo/terrazas';
import { salaWorld,salaLocal,salaYaw } from '../src/components/reflejo/vega/bazar-entrada';
import { bazar } from '../src/components/reflejo/vega/bazar';
import { bazarOpening,oranges } from '../src/components/reflejo/vega/bazar-entrada';

const read=(file:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+file+'.json','utf8'));

for(const mobile of [false,true])test('China Hao · estanterías sólidas, caja y pasillo de entrada '+(mobile?'móvil':'PC'),()=>{
 const g=new Ground([]),built=foundations(data,g);
 const row=blocks.find(b=>b[4]===7146)!;
 const front=frontage([row],data).find(f=>f.edgeId===4)!;
 built.focus(front.x,front.z);
 const {group,parts}=chinaHao(front,mobile),drop=g.fixtures(parts);
 try{
  assert.equal(parts.length,18);
  for(const part of parts)assert.ok(!g.safe(bodyAt(part.x,part.z,.085)));
  for(let t=-1;t<=5.2;t+=.1){
   const x=front.x-t*Math.sin(front.yaw),z=front.z-t*Math.cos(front.yaw);
   assert.ok(g.safe(bodyAt(x,z,g.floor(x,z)),true),'pasillo a '+t);
  }
 }finally{drop();built.dispose();group.clear()}
});

test('Discoteca · cruzar el umbral, consumir en la barra y salir al derribar el local',async()=>{
 const g=new Ground([]),built=foundations(data,g),scene=new T.Scene();
 let open=true,volume=0;
 const d=discoteca(scene,g,true,{dance(level){volume=level;return 0}},()=>open);
 const bar=terrazas(scene,g,true,undefined,d.ready);
 const door=salaWorld(0,3.8),b=bodyAt(door.x,door.z);
 built.focus(b.x,b.z);
 try{
  d.update(.016,b);
  for(let i=0;!d.ready()&&i<100;i++)await new Promise(r=>setTimeout(r,10));
  assert.ok(d.ready());
  for(let i=0;i<128;i++){
   b.vx=-3*Math.sin(salaYaw);b.vz=-3*Math.cos(salaYaw);
   g.advance(b,.025);d.update(.025,b);
  }
  assert.ok(salaLocal(b.x,b.z).z< -5);
  assert.ok(volume>.8);assert.ok(!bar.cue(b));
  Object.assign(b,salaWorld(-2.61,-5.85));
  assert.equal(bar.cue(b),'Pedir una copa');
  assert.ok(bar.start(b));assert.equal(bar.cue(b),'Dejar la copa');
  bar.pulse(true);
  for(let i=0;i<80;i++)bar.update(.025,i*.025,b);
  assert.ok(bar.status().meter!<.8);
  open=false;d.update(.016,b);bar.update(.016,2,b);
  assert.ok(!bar.active&&!bar.cue(b));assert.equal(volume,0);
 }finally{bar.dispose();d.dispose();built.dispose()}
 assert.equal(scene.children.length,0);
});
const data:Valley=read('valle');
survey(data,read('alturas-v1'));
supplement(data);
portals(data);
const tiles=Object.values(data.tiles);
const blocks=tiles.flatMap(b=>b[0]).filter(r=>r[6].some((x,i,a)=>
  i%2===0&&Math.hypot(3290-x*.01,-367-a[i+1]*.01)<105));
const streets=tiles.flatMap(b=>b[1]).filter(r=>Math.hypot(r[0]/100-3282,r[1]/100+404)<86);
const doors=[[7148,1],[7148,2],[7150,10],[7146,4]].map(([id,i])=>{
  const row=blocks.find(r=>r[4]===id)!;
  const e=edge(row,i,(i+1)%row[5][0]),gap=bazarOpening(id,i);
  return {row,e,c:Math.cos(e.yaw),s:Math.sin(e.yaw),lo:gap?.[0]??-.85,hi:gap?.[1]??.85,depth:gap?12:6};
});

test('Bazar · los accesos nuevos y originales quedan transitables con los muebles cargados',()=>{
  const g=new Ground([]),objects=foundations(data,g);
  objects.focus(3298,-397);
  try{
    for(const {row,e,c,s,lo,hi,depth} of doors){
      const drop=g.fixtures(muebles(partition(row,0),{roof:false,gone:new Set(),tiltX:0,tiltZ:0},data));
      try{
        for(let u=lo+.48;u<=hi-.37;u+=.34)for(let v=-4;v<depth;v+=.15){
          const x=e.x+u*c-v*s,z=e.z-u*s-v*c;
          assert.ok(g.safe(bodyAt(x,z,g.floor(x,z)),true),'paso obstruido en '+row[4]+' a '+v);
        }
      }finally{drop()}
    }
  }finally{objects.dispose()}
  for(const [x,z] of oranges)for(const [a,b,r,t,w] of streets){
    const q=Math.max(0,Math.min(1,((x*100-a)*(r-a)+(z*100-b)*(t-b))/((r-a)**2+(t-b)**2||1)));
    assert.ok(Math.hypot(x*100-a-q*(r-a),z*100-b-q*(t-b))>w/2+60);
  }
});

for(const mobile of [true,false])test('Bazar · rótulo visible desde Colón y huecos despejados en '+(mobile?'móvil':'escritorio'),()=>{
  const scene=new T.Scene();
  scene.add(...bazar(data,mobile,new T.Texture()));
  const {body}=fabric([blocks,streets],new T.MeshBasicMaterial({side:T.DoubleSide}),data.places);
  scene.add(body);
  scene.updateMatrixWorld(true);
  for(const {e,c,s,lo,hi,depth} of doors){
    for(let u=lo+.48;u<=hi-.37;u+=.68){
      const p=new T.Vector3(e.x+u*c+4*s,1.53,e.z-u*s+4*c);
      const ray=new T.Raycaster(p,new T.Vector3(-s,0,-c),0,4+depth);
      assert.equal(ray.intersectObject(scene).length,0);
    }
  }
  const {e,c,s}=doors[3],camera=new T.Vector3(3260,1.74,-301);
  for(let k=0;k<5;k++){
    const u=-12.34+k*1.763;
    const target=new T.Vector3(e.x+c*u,8.067,e.z-s*u);
    const ray=new T.Raycaster(camera,target.sub(camera).normalize());
    const hit=ray.intersectObject(scene)[0];
    assert.equal(hit?.object.parent?.name,'Bazar · frente Donoso Cortés');
    assert.ok(hit.point.y>7.5);
  }
});
