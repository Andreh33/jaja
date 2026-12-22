import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import type { Valley } from '../src/components/reflejo/vega/data';
import { entry } from '../src/components/reflejo/vega/access';
import { linderos } from '../src/components/reflejo/vega/linderos';
import { townDetails } from '../src/components/reflejo/vega/carrasco';
import { eli, escaparates } from '../src/components/reflejo/vega/herradores';
import { surtidores } from '../src/components/reflejo/vega/herradores-fuente';

const v: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const houses=Object.values(v.tiles).flatMap(([rows])=>rows);
const roads=Object.values(v.tiles).flatMap(([,rows])=>rows).filter(r=>r[5]<2);

test('Individual facades clear the street and keep the playable door opening at both detail levels',()=>{
  for(const mobile of [true,false]){
    const groups=linderos(v,mobile,new T.Texture());
    for(const site of [...townDetails,...escaparates,eli]){
      const group=groups.find(g=>g.name==='Linderos · '+site.name)!;
      group.updateMatrixWorld(true);
      const positions=(group.children[0] as T.Mesh).geometry.getAttribute('position');
      const local=site===eli?roads.filter(([a,b,c,d])=>
        Math.min(a,c)<(site.x+10)*100 && Math.max(a,c)>(site.x-10)*100 &&
        Math.min(b,d)<(site.z+10)*100 && Math.max(b,d)>(site.z-10)*100):[];
      for(let j=0;j<positions.count;j++){
        const point=new T.Vector3().fromBufferAttribute(positions,j);
        assert.ok(Number.isFinite(point.lengthSq()),site.name);
        if(site!==eli||point.y>=2.2)continue;
        group.localToWorld(point);
        const here=new T.Vector2(point.x,point.z);
        assert.ok(local.length>0);
        for(const [a,b,c,d,w] of local){
          const p=new T.Vector2(a*.01,b*.01),dir=new T.Vector2((c-a)*.01,(d-b)*.01);
          const t=here.clone().sub(p).dot(dir)/(dir.lengthSq()||1);
          assert.ok(p.addScaledVector(dir,Math.max(0,Math.min(1,t))).distanceTo(here)>w*.005+.65);
        }
      }
      if(!site.shell)continue;
      const door=entry(houses.find(r=>r[4]===site.shell)!);
      if(!door||Math.hypot(site.x-door.x,site.z-door.z)>.1)continue;
      for(const x of [-.47,0,.47])for(const y of [.35,1.3,1.98]){
        const ray=new T.Raycaster(group.localToWorld(new T.Vector3(x,y,1)),
          new T.Vector3(0,0,-1).applyQuaternion(group.quaternion),0,1.1);
        assert.equal(ray.intersectObject(group,true).length,0,site.name+' '+x+' '+y);
      }
    }
  }
});

test('All seven independent water jets use the world clock and dusk value',()=>{
  for(const mobile of [true,false]){
    const group=new T.Group();
    surtidores(group,mobile);
    const jets=group.children[0] as T.Points<T.BufferGeometry,T.ShaderMaterial>;
    const p=jets.geometry.getAttribute('position');
    assert.deepEqual([...new Set(Array.from({length:p.count},(_,i)=>p.getX(i)))],[-3,-2,-1,0,1,2,3]);
    group.userData.tick(24.1,.95);
    assert.equal(jets.material.uniforms.clock.value,24.1);
    assert.equal(jets.material.uniforms.shade.value,.95);
  }
});
