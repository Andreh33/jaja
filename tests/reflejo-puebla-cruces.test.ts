import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground,bodyAt } from '../src/components/reflejo/ground';
import { getValley } from '../src/components/reflejo/vega/data';
import { fabric } from '../src/components/reflejo/vega/geometry';
import { entry,portals } from '../src/components/reflejo/vega/access';
import { foundations } from '../src/components/reflejo/vega/solid';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { crucesPuebla,crucesSolids,pueblaFront } from '../src/components/reflejo/vega/cruces-puebla';

async function district(){
  const original=globalThis.fetch;
  globalThis.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
  try{return await getValley()}finally{globalThis.fetch=original}
}

test('Cabrilla y Federico García Lorca · 8, 8 y 10 bandas visibles sobre los pavimentos vecinos',async()=>{
  const data=await district();
  const lanes=Object.values(data.tiles).flatMap(tile=>tile[1]);
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const [x,z,count] of [[2954.853,477.69,8],[2951.77,464.649,8],[2105.437,1274.809,10]]){
    const nearby=lanes.filter(l=>Math.hypot(l[0]*.01-x,l[1]*.01-z)<80);
    const route=nearby.find(l=>
      (x<2200?l[0]===210560:l[0]===(z>470?295911:294755)) && l[3]===(x<2200?128301:47117))!;
    const mesh=fabric([[],nearby],material,data.places).body;
    const a=Math.atan2(route[3]-route[1],route[2]-route[0]),c=Math.cos(a),s=Math.sin(a);
    const pitch=(route[4]*.01-.25)/count;
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    const top=(u:number,v:number)=>{
      ray.ray.origin.set(x+c*u-s*v,.4,z+s*u+c*v);
      return ray.intersectObject(mesh)[0].point.y;
    };
    for(let i=0;i<count;i++){
      const v=(i-(count-1)*.5)*pitch;
      for(const u of [-1,0,1])assert.ok(Math.abs(top(u,v)-.033)<.001);
      if(i+1<count)assert.ok(top(0,v+pitch*.5)<.029);
    }
    for(const side of [-1,1]){
      const curb=side*(route[4]*.005+.1);
      assert.ok(Math.abs(top(0,curb)-.052)<.003);
    }
    mesh.geometry.dispose();
  }
  material.dispose();
});

test('Cabrilla y Gabino · siete puertas transitables y libres de geometría en las dos calidades',async()=>{
  const data=await district(),ground=new Ground([]),scene=new T.Scene();
  portals(data);
  const props=furniture(scene,ground,data,false),walls=foundations(data,ground);
  const rows=Object.values(data.tiles).flatMap(tile=>tile[0]);
  const groups=[true,false].flatMap(mobile=>crucesPuebla(data,mobile,new T.Texture()));
  for(const g of groups)g.updateMatrixWorld(true);
  try{
    for(const id of [17674,17676,14413,14414,14389,14391,14392]){
      const door=entry(rows.find(r=>r[4]===id)!)!;
      assert.equal(pueblaFront(id,door.face),id!==17676);
      assert.equal(groups.filter(g=>g.userData.shellId===id).length,2);
      const {x,z,yaw}=door;
      walls.focus(x,z);props.focus(x,z);
      const dir=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
      const from=new T.Vector3(x,1.44,z).addScaledVector(dir,-1);
      const length=id===17674?4.8:6;
      for(const s of [-.31,0,.31]){
        const a=from.clone().add(new T.Vector3(dir.z*s,0,-dir.x*s));
        const ray=new T.Raycaster(a,dir,0,length);
        assert.equal(ray.intersectObjects(groups,true).length,0,'Puerta '+id);
      }
      const p=bodyAt(from.x,from.z,ground.floor(from.x,from.z));
      p.grounded=true;
      for(let j=0;j<48;j++){
        p.vx=dir.x*length/(48*.032);p.vz=dir.z*length/(48*.032);
        ground.advance(p,.032);
      }
      const to=from.addScaledVector(dir,length);
      assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<.18,'Paso '+id);
    }
  }finally{walls.dispose();props.dispose()}
});

test('Cabrilla y Gabino · postes, tiestos y anexo conservan el margen de calzada',async()=>{
  const data=await district(),lanes=Object.values(data.tiles).flatMap(tile=>tile[1]);
  const parts=crucesSolids(data);
  assert.equal(parts.filter(p=>p.shape==='cylinder').length,3);
  assert.equal(parts.filter(p=>p.x<2200).length,3);
  for(const p of parts){
    const c=Math.cos(p.ry??0),s=Math.sin(p.ry??0);
    for(const [x,z,u,v,width] of lanes){
      if(Math.hypot(x*.01-p.x,z*.01-p.z)>100)continue;
      const dx=u-x,dz=v-z;
      for(const a of [-.5,0,.5])for(const b of [-.5,0,.5]){
        const px=p.x+c*p.w*a+s*p.d*b,pz=p.z-s*p.w*a+c*p.d*b;
        const t=T.MathUtils.clamp(((px*100-x)*dx+(pz*100-z)*dz)/(dx*dx+dz*dz||1),0,1);
        assert.ok(Math.hypot(px-(x+dx*t)*.01,pz-(z+dz*t)*.01)-width*.005>.4);
      }
    }
  }
});
