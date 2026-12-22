import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { survey, type Valley } from '../src/components/reflejo/vega/data';
import { landmarks, portals, thresholdOffset } from '../src/components/reflejo/vega/access';
import { Batch, building, frontage } from '../src/components/reflejo/vega/geometry';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { roofPoints, roofIndices } from '../src/components/reflejo/vega/cubiertas';
import { warehouse } from '../src/components/reflejo/vega/naves';
import { facades } from '../src/components/reflejo/vega/facades';

const load=(name:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+name+'.json','utf8'));
const data:Valley=load('valle');
survey(data,load('alturas-v1'));
supplement(data);
portals(data);
const rows=Object.values(data.tiles).flatMap(([volumes])=>volumes).filter(r=>r[1]===1&&!landmarks.has(r[4]));
const fronts=frontage(rows,data).filter(f=>!f.project);

test('Las cubiertas industriales siguen su cumbrera en metros y se conservan al caer',()=>{
  let lights=0,slopes=0;
  for(const row of rows){
    const only=new Batch(),full=new Batch();
    building(only,row,true);
    building(full,row);
    const pitch=roofPoints(row);
    assert.deepEqual(full.uv.slice(-only.uv.length),only.uv);
    assert.equal(only.ids.length,row[7].length+(pitch?roofIndices.length:0));
    const code=only.uv[2];
    assert.ok(code===28||code===29);
    for(let i=0;i<only.uv.length;i+=3){
      const xy=Math.hypot(only.pts[i]-only.pts[0],only.pts[i+2]-only.pts[2]);
      const uv=Math.hypot(only.uv[i]-only.uv[0],only.uv[i+1]-only.uv[1]);
      assert.ok(Math.abs(uv-xy)<1e-7);
      assert.equal(only.uv[i+2],code);
    }
    if(code===29){
      assert.deepEqual(row[5],[4]);
      lights++;
    }
    if(pitch){
      slopes++;
      const end=only.uv.length;
      assert.ok(Math.abs(only.uv[end-5])+Math.abs(only.uv[end-2])<1e-7);
      assert.ok(only.uv[end-6]<0&&only.uv[end-3]>0);
    }
  }
  assert.ok(rows.length>1500&&slopes>800&&lights>180);
});

test('Carpinteros y Zona Industrial conservan escaparates, rótulos, lamas y oficina en móvil',()=>{
  const front=(id:number)=>fronts.find(f=>f.shellId===id&&f.threshold)!;
  for(const mobile of [true,false]){
    const carpinteros=warehouse(front(13352),mobile);
    assert.deepEqual(carpinteros.flatMap(p=>p.label?[p.label.text]:[]),['TOLDOS Y TAPICERÍA','de la O','GLS']);
    assert.equal(carpinteros.filter(p=>p.x<0&&p.h>2.65&&p.code===19).length,3);
    const puebla=warehouse(front(14936),mobile);
    assert.ok(puebla.filter(p=>p.code===7&&p.y>6).length>=4);
    assert.ok(puebla.some(p=>p.x>10&&p.code===19&&p.y>5&&p.w>6.5));
    assert.ok(puebla.some(p=>p.x>10&&p.code===34&&p.h>4));
  }
});

test('Las naves mantienen despejados los huecos físicos y no invaden las fincas vecinas',()=>{
  for(const mobile of [false,true]){
    let inspected=0;
    const ray=new T.Raycaster(new T.Vector3(0,1.687,.72),new T.Vector3(0,0,-1),0,1.98);
    for(const f of fronts){
      for(const p of warehouse(f,mobile)){
        assert.ok(Number.isFinite(p.x+p.y+p.z+p.w+p.h+p.d));
        assert.ok(Math.abs(p.x)+p.w*.5<=f.w*.5+.001);
        assert.ok(p.y>=p.h*.5-.001&&p.y+p.h*.5<=f.h+.001);
      }
      if(!f.threshold)continue;
      const group=facades([{...f,x:0,z:0,yaw:0}],mobile);
      for(const x of [-.365,0,.365]){
        ray.ray.origin.x=thresholdOffset(f.shellId)+x;
        assert.equal(ray.intersectObject(group,true).length,0,'Puerta '+f.shellId);
      }
      for(const mesh of group.children)if(mesh instanceof T.Mesh){
        mesh.geometry.dispose(); mesh.material.dispose();
      }
      inspected++;
    }
    assert.ok(inspected>1000);
  }
});
