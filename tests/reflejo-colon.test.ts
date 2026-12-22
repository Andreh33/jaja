import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground,bodyAt } from '../src/components/reflejo/ground';
import { avenidaColon } from '../src/components/reflejo/vega/colon';
import { colonPaving,colonSolids,crossings,islands,line,raised } from '../src/components/reflejo/vega/colon-plano';
import { entry } from '../src/components/reflejo/vega/access';
import { type Valley, inside } from '../src/components/reflejo/vega/data';

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const roads=Object.values(data.tiles).flatMap(b=>b[1]).filter(([x,z])=>x>305000&&x<330000&&z> -40000&&z<18000);
const blocks=Object.values(data.tiles).flatMap(b=>b[0]).filter(r=>r[6].some((x,i,a)=>
  i%2===0&&Math.abs(line(a[i+1]/100).x-x/100)<24&&a[i+1]>-32000&&a[i+1]<9300));

test('Colón • all new fixtures leave traffic lanes, shop doors and both pump lanes clear',()=>{
  const parts=colonSolids(),g=new Ground([]),drop=g.fixtures(parts);
  try{
    for(const p of parts){
      const c=Math.cos(p.ry??0),s=Math.sin(p.ry??0);
      for(const u of [-.5,.5])for(const v of [-.5,.5]){
        const x=p.x+u*c*p.w+v*s*p.d,z=p.z-u*s*p.w+v*c*p.d;
        for(const [a,b,r,t,w] of roads){
          const q=Math.max(0,Math.min(1,((x*100-a)*(r-a)+(z*100-b)*(t-b))/((r-a)**2+(t-b)**2||1)));
          const gap=Math.hypot(x*100-a-q*(r-a),z*100-b-q*(t-b));
          assert.ok(gap>w/2,'lane obstruction at '+x+','+z);
        }
        assert.ok(!blocks.some(row=>inside(row,x,z)),'inside a building at '+x+','+z);
      }
    }
    for(const row of blocks){
      const door=entry(row);
      if(!door)continue;
      for(let d=.15;d<=4;d+=.15)assert.ok(g.safe(bodyAt(door.x+d*Math.sin(door.yaw),
        door.z+d*Math.cos(door.yaw),.075),true),'door '+row[4]);
    }
    for(const d of [5.4,6.1,10.8,11.3])for(let z=-20;z<12;z+=.14){
      const p=line(z,d);
      assert.ok(g.safe(bodyAt(p.x,p.z,.12),true));
    }
  }finally{drop();}
});

test('Colón • desktop and mobile geometries match the station canopy and raised crossings',()=>{
  for(const mobile of [false,true]){
    const texture=new T.Texture(),[g]=avenidaColon(mobile,texture);
    g.updateMatrixWorld(true);
    try {
      const m=g.getObjectByName('Alcorques y mobiliario') as T.Mesh;
      const rays=(x:number,z:number)=>new T.Raycaster(new T.Vector3(x,9,z),new T.Vector3(0,-1,0)).intersectObject(m);
      assert.ok(m.geometry.getAttribute('position').array.every(Number.isFinite));
      assert.ok(g.children.length<=3);
      for(const {x,z} of islands){
        const hits=rays(x,z);
        assert.ok(hits[0].point.y>5);
        assert.ok(hits.some(h=>h.point.y>1.8&&h.point.y<2));
      }
      for(const z of crossings){
        const p=line(z,.356),level=colonPaving(p.x,p.z);
        const stripe=rays(p.x,p.z)[0].point.y;
        if(raised(z))assert.ok(level&&level>.12&&stripe-level>.004&&stripe-level<.011);
        else assert.ok(level===undefined&&stripe<.051);
      }
    } finally {
      g.userData.dispose?.();
      g.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
      texture.dispose();
    }
  }
});
