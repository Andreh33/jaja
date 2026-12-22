import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { carmenAmigo, carmenSections, carmenSolids } from '../src/components/reflejo/vega/carmen-amigo';
import { Batch } from '../src/components/reflejo/vega/geometry';
import { railFixtures, sidewalk } from '../src/components/reflejo/vega/aceras';
import { supplement } from '../src/components/reflejo/vega/supplement';
import type { Valley, Lane } from '../src/components/reflejo/vega/data';
import { roadInk } from '../src/components/reflejo/road-wear';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
supplement(data);
const lanes = Object.values(data.tiles).flatMap(t=>t[1]).filter(r=>r[5]<3);
const avenue = lanes.filter(r=>data.names[r[6]]==='Avenida Carmen Amigo');
const solids = carmenSolids(data);

function setback(x: number, z: number, lane: Lane) {
  const u=x-lane[0]*.01, v=z-lane[1]*.01;
  const dx=(lane[2]-lane[0])*.01, dz=(lane[3]-lane[1])*.01;
  const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(u-dx*t,v-dz*t)-lane[4]*.005;
}

test('Carmen Amigo · los pasos coinciden en los tramos de una, dos y tres calzadas',()=>{
  for (const [x,count] of [[1999,1],[2214,2],[2696,3]]) {
    const lanes=avenue.filter(r=>(r[0]-100*x)*(r[2]-100*x)<0);
    assert.equal(lanes.length,count);
    for(const lane of lanes) {
      const b=new Batch();
      sidewalk(b,lane,[],data.places);
      let vertices=0;
      for(let j=0;j<b.pts.length;j+=3) if (b.uv[j+2]===roadInk &&
          Math.abs(b.pts[j]-x)<1.53 && b.pts[j+1]===.033) vertices++;
      assert.ok(vertices>=20);
    }
  }
});

test('Carmen Amigo · caben vehículos, cruces peatonales y acceso de reparto',()=>{
  assert.ok(avenue.length>20);
  assert.ok(solids.length>=75);
  for (const p of solids) {
    const c=Math.cos(p.ry??0),s=Math.sin(p.ry??0);
    for(const i of [-.5,0,.5]) for(const j of [-.5,.5]) {
      const x=p.x+i*p.w*c+j*p.d*s, z=p.z-i*p.w*s+j*p.d*c;
      assert.ok(lanes.every(r=>setback(x,z,r)>.07),'ocupación de carril en '+x+', '+z);
      for(const cross of [1999,2214,2696]) assert.ok(Math.abs(x-cross)>2);
    }
  }
  assert.ok(solids.some(p=>p.x>2794 && p.w>2 && p.z<1206));
  assert.ok(solids.some(p=>p.x>2017 && p.x<2056 && p.h>1.5));
  const rails=railFixtures(avenue,data);
  for(const p of rails) {
    assert.ok(!(p.x>2581 && p.x<2613 && p.z<1226));
    assert.ok(!(p.x>2502 && p.x<2511 && p.z<1234));
  }
});

test('Carmen Amigo · las dos calidades conservan fachadas, pintura apoyada y lotes acotados',()=>{
  for (const mobile of [true,false]) {
    const canopy=new T.Texture();
    const groups=carmenSections.flatMap(cx=>carmenAmigo(data,cx,mobile,canopy));
    const ids=groups.map(g=>g.userData.shellId).filter(Boolean);
    assert.deepEqual(ids,[14625,15780]);
    let mark=0, yellow=0;
    for(const g of groups) {
      assert.ok(g.userData.carmenRange<=(mobile?230:319));
      const mesh=g.getObjectByName('Alcorques y mobiliario') as T.Mesh;
      const { position,coat,color }=mesh.geometry.attributes;
      assert.ok(position.array.every(Number.isFinite));
      assert.ok(mesh.geometry.index!.count/3 < 13500);
      for(let i=0;i<position.count;i++) if(coat.getX(i)===roadInk) {
        const x=g.position.x+position.getX(i),z=g.position.z+position.getZ(i);
        assert.ok(position.getY(i)>.095 && position.getY(i)<.11);
        assert.ok(avenue.every(r=>setback(x,z,r)>.2));
        if(color.getZ(i)<.2) yellow++;
        mark++;
      }
      g.userData.dispose?.();
    }
    assert.ok(mark>60 && yellow>8);
    canopy.dispose();
  }
});
