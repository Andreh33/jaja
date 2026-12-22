import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground,bodyAt } from '../src/components/reflejo/ground';
import { avenidaColon } from '../src/components/reflejo/vega/colon';
import { colonPaving,colonSolids,crossings,islands,kiosk,line,raised } from '../src/components/reflejo/vega/colon-plano';
import { colonFacade } from '../src/components/reflejo/vega/colon-edificios';
import { frontage as streetShops } from '../src/components/reflejo/vega/colon-frentes';
import { frontage } from '../src/components/reflejo/vega/geometry';
import { facades } from '../src/components/reflejo/vega/facades';
import { Yard } from '../src/components/reflejo/vega/puebla';
import { entry } from '../src/components/reflejo/vega/access';
import { type Valley, inside, survey } from '../src/components/reflejo/vega/data';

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
      const roof=rays(kiosk.x,kiosk.z)[0].point.y;
      assert.ok(roof>2.65&&roof<2.77);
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

test('Colón • displays at the street line stay outside the projecting ground floors',()=>{
  const yard=new Yard(),seen:number[]=[];
  streetShops(yard,(i,x,y,z,w)=>{
    seen.push(i);
    for (const distance of [-.46,0,.46]) {
      const [u,,v]=yard.point(x+w*distance,y,z);
      assert.ok(!blocks.some(r=>inside(r,u,v)),'recessed sign '+i);
      const [a,,b]=yard.point(x+w*distance,y,-.15);
      assert.ok(blocks.some(r=>inside(r,a,b)),'unsupported sign '+i);
    }
  },false);
  assert.deepEqual(seen,[1,2,3]);
});

test('Colón • both sides and corners share the existing doors and roof heights',()=>{
  const heights=JSON.parse(readFileSync('public/district/reflejo/vega/alturas-v1.json','utf8'));
  for(const measured of [true,false]){
    const lots=structuredClone(blocks);
    const original=lots.map(r=>r[8].slice());
    if(measured)survey({...data,tiles:{0:[lots,[]]}},heights);
    const fronts=frontage(lots,data);
    assert.deepEqual(lots.map(r=>r[8]),original);
    const branch=fronts.find(f=>f.shellId===5054&&f.edgeId===0)!;
    assert.equal(branch.project,'gonzalez-del-viejo');
    assert.equal(colonFacade(branch,false),undefined);
    const fitted=fronts.filter(f=>colonFacade(f,true));
    const keys=fitted.map(f=>f.shellId+':'+f.edgeId);
    assert.equal(new Set(keys).size,fitted.length);
    for (const key of ['5997:0','5998:1','5941:1','7040:9','7041:1','6011:1','6016:0',
      '5054:18','6021:7','7062:11','7062:12','6018:2','6017:2','7067:1','7071:0','6061:1',
      '6058:1','7064:6','7117:13']) assert.ok(keys.includes(key),'missing street face '+key);
    for (const mobile of [false,true]) {
      const names=new Set<string>();
      for (const f of fitted) {
        const parts=colonFacade(f,mobile)!;
        const tag=f.shellId+':'+f.edgeId;
        const s=Math.sin(f.yaw),c=Math.cos(f.yaw);
        for(const p of parts){
          assert.ok(Number.isFinite(p.x+p.y+p.z+p.w+p.h+p.d)&&p.w>0&&p.h>0&&p.d>=0,tag);
          assert.ok(Math.abs(p.x)+p.w/2<=f.w/2+.001,tag);
          assert.ok(p.y+p.h*Math.abs(Math.cos(p.rx))/2<=f.h+.01,tag);
          if(p.label)names.add(p.label.text);
          if(!p.label&&p.code!==6&&p.code!==19)continue;
          const x=f.x+c*p.x+s*p.z,z=f.z-s*p.x+c*p.z;
          assert.ok(!lots.some(r=>inside(r,x,z)&&r[0]*.01>=p.y),'occluded window '+tag);
        }
        if(!f.threshold)continue;
        const model=facades([f],mobile);
        model.updateMatrixWorld(true);
        try {
          for (const u of [-.41,0,.41]) {
            const from=new T.Vector3(f.x+c*u+s,1.56,f.z-s*u+c);
            const ray=new T.Raycaster(from,new T.Vector3(-s,0,-c),0,1.05);
            assert.equal(ray.intersectObject(model,true).length,0,'door '+tag);
          }
        } finally {
          model.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}});
        }
      }
      assert.deepEqual(names,new Set(['WINNER','VERSUS','Bar La Morena','TABACOS']));
    }
  }
});
