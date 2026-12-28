import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {bodyAt,Ground,radius} from '../src/components/reflejo/ground';
import {model} from '../src/components/reflejo/paseantes/model';
import {motion} from '../src/components/reflejo/paseantes/motion';
import type {Person} from '../src/components/reflejo/paseantes/rig';
import {portals} from '../src/components/reflejo/vega/access';
import {getValley,type Valley} from '../src/components/reflejo/vega/data';
import {furniture} from '../src/components/reflejo/vega/furniture';
import {neighbours} from '../src/components/reflejo/vega/neighbours';
import {streetMeetings,stroll,walkingSpace,type Stroll} from '../src/components/reflejo/vega/promenade';
import {foundations} from '../src/components/reflejo/vega/solid';

const walk:Stroll={x:0,z:0,key:'acera',length:7,side:1,phase:0,dx:0,dz:-1,
 y:0,yaw:0,speed:1.13,pause:3.85,bag:false,rank:0};

test('Los ocho modelos de calle conservan los presupuestos de los tres niveles de detalle',()=>{
 for(const level of [0,1,2] as const)for(let style=0;style<8;style++){
  const g=model(style,level,undefined,true);
  const a=g.attributes;
  assert.ok(g.index&&g.index.count/3<=[7000,1600,500][level]);
  assert.ok(a.position.array.every(Number.isFinite));
  assert.ok(a.normal.array.every(Number.isFinite));
  assert.ok(a.uv.array.every(Number.isFinite));
  const lids=new Set<number>();
  for(let i=0;i<a.joint.count;i++){
   const finish=a.finish.getX(i);
   if(level>0)assert.ok(finish<=6);
   if(finish!==26)continue;
   assert.equal(a.joint.getX(i),2);
   assert.ok(Math.abs(a.expression.getX(i)-.9)<.01);
   lids.add(Math.sign(a.position.getX(i)));
  }
  assert.equal(lids.size,level===0&&style!==0&&style!==7?2:0);
  g.dispose();
 }
});

test('Al frenar y dar media vuelta, un talón o una puntera conserva el apoyo',()=>{
 for(const fps of [30,60,120])for(const id of [1,6]){
  const p:Person={id,body:bodyAt(0,0),yaw:0,scale:1,speed:0,talk:0,distance:0,look:0,stunned:false};
  const figure=motion(new Ground([]),p);
  const previous=Array.from({length:4},()=>new Vector3());
  const point=new Vector3();
  for(let frame=0;frame<fps*20;frame++){
   stroll(walk,frame/fps,p);
   figure.update(1/fps,frame/fps,0);
   let lowest=Infinity,slip=Infinity;
   for(let i=0;i<4;i++){
    const q=previous[i];
    point.set(0,-.085,i%2?-.192:.075).applyMatrix4(figure.rig[i<2?11:14]);
    lowest=Math.min(lowest,point.y);
    if(point.y<.002&&q.y<.002)slip=Math.min(slip,Math.hypot(point.x-q.x,point.z-q.z));
    q.copy(point);
   }
   assert.ok(Math.abs(lowest)<.004,'Apoyo perdido en '+frame+' a '+fps+' Hz');
   if(frame>2&&slip!==Infinity)assert.ok(slip<.005,'Deslizamiento de '+slip+' m');
  }
 }
});

test('El paso por la tienda queda libre y los vecinos visibles conservan su itinerario',()=>{
 const space=walkingSpace(),path={...walk,length:18};
 space.reserve(-2,-6,2,-6);
 const route=space.fit(path)!;
 assert.equal(route.key,path.key);
 assert.ok(route.z<=-6.8);
 assert.ok(Math.abs(route.z-route.length+18)<.00001);
 const previous=new Map([[0,route]]);
 const close=streetMeetings([path],{x:0,z:-10},11,previous,space,new Set([route.key]));
 assert.equal(close.length,1);
 assert.equal(close[0],route);
 const pair=streetMeetings([route],{x:0,z:-10},11,new Map());
 assert.equal(pair.length,2);
 const a={id:1,body:bodyAt(),yaw:0,scale:1,speed:0,talk:0,distance:0,look:0,stunned:false} as Person;
 const b={...a,id:2,body:bodyAt()};
 for(let i=0;i<25;i++){
  stroll(pair[0],i*.31,a);stroll(pair[1],i*.31,b);
  assert.equal(a.conversation,-b.conversation!);
  assert.equal(a.talk,0);
  assert.equal(b.talk,0);
 }
});

test('Los clientes, las parejas y los vecinos de ambas plazas mantienen sitio al moverse la cámara',async t=>{
 const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>data}));
 await getValley();
 const scene=new Scene(),ground=new Ground([]);
 const base=foundations(data,ground),posts=furniture(scene,ground,data,true);
 const crowd=neighbours(scene,ground,true);
 t.after(()=>{crowd.dispose();posts.dispose();base.dispose()});
 const eye=new PerspectiveCamera(65,1.8,.05,1100);
 const sites=[{x:3490,z:-660},{x:2722,z:868},{x:3173.24,z:-100.82}];
 for(const id of [16697,8616,10700])sites.push(portals(data).find(shop=>shop.id===id)!);
 let now=1800000000000;
 for(const {x,z} of sites){
  base.focus(x,z);posts.focus(x,z);
  now+=3300;
  let pairs=0;
  const previous=new Map<number,{x:number;z:number;frame:number}>();
  for(let frame=0;frame<800;frame++){
   const phase=frame*.033;
   eye.position.set(x+6.24*Math.sin(phase),1.58,z+5.92*Math.cos(phase));
   eye.lookAt(x,1.55,z);
   crowd.update(now+=100,eye);
   for(const [i,p] of crowd.people.entries()){
    if(Math.hypot(p.body.x-x,p.body.z-z)>20)continue;
    assert.ok(ground.safe(p.body));
    const key=p.id,last=previous.get(key);
    if(last&&last.frame+1===frame){
     const dist=Math.hypot(p.body.x-last.x,p.body.z-last.z);
     assert.ok(dist<.36,'Salto al reasignar una acera en '+x+', '+z+' para '+key);
    }
    previous.set(key,{x:p.body.x,z:p.body.z,frame});
    for(let j=i+1;j<crowd.people.length;j++){
     const other=crowd.people[j].body;
     const gap=Math.hypot(p.body.x-other.x,p.body.z-other.z);
     assert.ok(gap>=2*radius,'Paso ocupado en '+x+', '+z+' por '+key+' y '+crowd.people[j].id);
     pairs++;
    }
   }
  }
  assert.ok(pairs>1000,'Demasiado pocas interacciones en '+x+', '+z);
 }
});
