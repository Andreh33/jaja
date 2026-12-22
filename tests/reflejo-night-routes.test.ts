import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { Scene } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { portals } from '../src/components/reflejo/vega/access';
import { field, outerLanes, sector, survey, type Valley } from '../src/components/reflejo/vega/data';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { foundations } from '../src/components/reflejo/vega/solid';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { driftZones, nightRoutes } from '../src/components/reflejo/vehicles/night-routes';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';

const read = (file:string) => JSON.parse(readFileSync('public/district/reflejo/vega/'+file+'.json','utf8'));
const data:Valley = read('valle');
survey(data,read('alturas-v1'));
outerLanes(data,read('vias-v1'));
supplement(data);
portals(data);
const ground = new Ground([]);
const map = foundations(data,ground);
const objects = furniture(new Scene(),ground,data,true);
const spec = trafficSpec({x:0,y:0,z:0,speed:0,yaw:0,steer:0,lights:0,id:1},5);
const car = vehiclePhysics(ground,{...spec,width:2,length:4.9,height:1.65});
after(() => { objects.dispose(); map.dispose(); });

// Check the road surface in the source map independently of the colliders.
function onRoad(x:number,z:number) {
  for(let i=field(x)-1;i<=field(x)+1;i++) for(let j=field(z)-1;j<=field(z)+1;j++) {
    for (const [a,b,c,d,w,kind,,type,quiet] of data.tiles[sector(i,j)]?.[1] ?? []) {
      if (kind>1 || type===2 || quiet || w<365) continue;
      const dx=c-a, dz=d-b, u=x*100-a, v=z*100-b;
      const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz || 1)));
      if ((u-dx*t)**2 + (v-dz*t)**2 <= (w*.5)**2) return true;
    }
  }
  return false;
}

type Point = {x:number; z:number};
function drive(a:Point,b:Point,offsets=[0,1.15,-1.15]) {
  const length=Math.hypot(b.x-a.x,b.z-a.z);
  assert.ok(length>0);
  const dx=(b.x-a.x)/length, dz=(b.z-a.z)/length, yaw=Math.atan2(dx,dz);
  const steps=Math.ceil(length/.3);
  for(let i=0;i<=steps;i++) {
    const x=a.x+dx*length*i/steps, z=a.z+dz*length*i/steps;
    assert.ok(onRoad(x,z),'Fuera de la calzada en '+[x,z]);
    map.focus(x,z);
    objects.focus(x,z);
    for(const offset of offsets) {
      const u=x+dz*offset, v=z-dx*offset;
      assert.ok(car.free(u,v,yaw,ground.surfaceHeight(u,v,0)),'Obstáculo en '+[u,v]);
    }
  }
  return length;
}

test('Parrillas sin obstáculos y orientación del coche alineada con la carrera',()=>{
  for(const {start} of [...nightRoutes,...driftZones]){
    const yaw=start.yaw+Math.PI;
    const at=(d:number)=>({x:start.x+d*Math.sin(yaw),z:start.z+d*Math.cos(yaw)});
    drive(at(-28),at(20));
  }
  for(const {start,path} of nightRoutes){
    assert.deepEqual(path[0],{x:start.x,z:start.z});
    const yaw=Math.atan2(path[1].x-start.x,path[1].z-start.z);
    assert.ok(Math.cos(yaw-start.yaw-Math.PI)>.999);
  }
});

test('Recorridos continuos con controles espaciados y llegada junto a Autos RS',()=>{
  const shop=data.places.find(p=>p[6]?.project==='autos-rs-montijo');
  const finish=nightRoutes.find(r=>r.name==='Colón de noche')?.path.at(-1);
  assert.ok(shop && finish && Math.hypot(shop[2]-finish.x,shop[3]-finish.z)<3);
  assert.ok(nightRoutes.length>=2);
  for (const [index,{path,gates,singleFile}] of nightRoutes.entries()){
    const distance=[0];
    for(let i=1;i<path.length;i++) distance.push(distance[i-1]+drive(path[i-1],path[i]));
    const length=distance[path.length-1];
    if(index<2) assert.ok(Math.abs(length-[936,2234][index])<15);
    let last=0;
    for (const gate of gates) {
      const gap=distance[gate]-distance[last];
      assert.ok(gap>=150 && gap<=430);
      last=gate;
    }
    assert.equal(last,path.length-1);
    for(const {from,to} of singleFile ?? []) assert.ok(from>=0 && to>from && to<length);
  }
});

test('Cada zona de derrape contiene un circuito transitable alrededor de una manzana',()=>{
  const blocks=[
    [[4638.23,-916.95],[4619.29,-809.05],[4706.14,-806.44],[4724.03,-901.54],[4675.87,-911.38]],
    [[2444.17,1555.42],[2452.36,1666.5],[2570.67,1656.64],[2577.33,1545.52]],
  ];
  for(const [i,block] of blocks.entries()){
    const {start,radius}=driftZones[i];
    const path=block.map(([x,z])=>({x,z}));
    let length=0;
    for(const [j,p] of path.entries()){
      assert.ok(Math.hypot(p.x-start.x,p.z-start.z)+3<radius);
      length+=drive(p,path[(j+1)%path.length],[0]);
    }
    assert.ok(length>350);
  }
});
