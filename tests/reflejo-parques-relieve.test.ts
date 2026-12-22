import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {border,centers,gate,grass,ponds,type Pair} from '../src/components/reflejo/vega/parques-plano';
import {sections,surface} from '../src/components/reflejo/vega/parques-relieve';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {getValley,addresses} from '../src/components/reflejo/vega/data';
import {foundations} from '../src/components/reflejo/vega/solid';
import {loadTerrain} from '../src/components/reflejo/vega/altimetry';
import {contours} from '../src/components/reflejo/vega/contours';

test('Parques · continuidad de barandillas y muretes sobre la altura cartográfica',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
 try{await Promise.all([loadTerrain(),getValley()])}finally{globalThis.fetch=previous}
 const data=await getValley(),terrain=contours(new T.Scene(),false),ground=new Ground([]);
 const solids=foundations(data,ground);
 try{
  for(const [i,[cx,cz]] of centers.entries()){
   solids.focus(cx,cz);
   for(let n=0;n<40;n++)terrain.update(cx,cz,100*i+n/30,0);
   const roads=Object.values(data.tiles).flatMap(tile=>tile[1]).filter(([x,z])=>
    Math.abs(x*.01-cx)<150&&Math.abs(z*.01-cz)<150);
   border(i,(a,b,depth)=>{
    if(depth>1)return;
    const cuts=sections(centers[i],a,b);
    const point=(t:number):Pair=>[cx+a[0]+t*(b[0]-a[0]),cz+a[1]+t*(b[1]-a[1])];
    for(let k=1;k<cuts.length;k++){
     const left=cuts[k-1],right=cuts[k];
     const y=terrain.relativeRise(...point(left)),h=terrain.relativeRise(...point(right));
     for(let j=0;j<=16;j++){
      const t=j/16,[x,z]=point(left+(right-left)*t);
      assert.ok(Math.abs(terrain.relativeRise(x,z)-y-t*(h-y))<.002);
      for(const [u,v,w,d,width] of roads){
       const dx=w-u,dz=d-v,run=Math.hypot(dx,dz);
       if(!run)continue;
       const along=((x-u*.01)*dx+(z-v*.01)*dz)/run;
       if(along< -1.65||along>run*.01+1.65)continue;
       const lateral=Math.abs(((x-u*.01)*dz-(z-v*.01)*dx)/run);
       assert.ok(lateral>width*.005+.75,'El muro invade la calzada o su margen');
      }
     }
    }
   });
   for(const [outline,step] of [[grass[i],5],[ponds[i],2.5]] as const){
    const g=surface(outline,centers[i],step);
    const p=g.attributes.position,index=g.index!;
    let area=0;
    for(let k=0;k<index.count;k+=3){
     const [a,b,c]=[0,1,2].map(n=>index.getX(k+n));
     const width=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a));
     assert.ok(width>0);area+=width*.5;
     for(const axis of ['getX','getZ'] as const){
      const coords=[a,b,c].map(id=>p[axis](id));
      assert.ok(Math.max(...coords)-Math.min(...coords)<=step+.001);
     }
    }
    const expected=Math.abs(T.ShapeUtils.area(outline.map(([x,z])=>new T.Vector2(x,z))));
    assert.ok(Math.abs(expected-area)<.01);
    g.dispose();
   }
  }
  const entrances=[gate,[-25.54,39],[-11.12,39],[30,39],[45.8,-17.756]];
  const points=entrances.map(([x,z])=>({x:x+centers[1][0],z:z+centers[1][1]}));
  points.push(...addresses(data).filter(p=>p.id.startsWith('vega-local-patos-')));
  assert.equal(points.length,7);
  for(const p of points){
   solids.focus(p.x,p.z);
   const b=bodyAt();
   ground.recover(b,p);
   assert.ok(ground.safe(b,true)&&Math.hypot(b.x-p.x,b.z-p.z)<.01);
  }
 }finally{terrain.dispose();solids.dispose()}
});
