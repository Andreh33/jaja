import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {getValley,type Lane} from '../src/components/reflejo/vega/data';
import {loadTerrain} from '../src/components/reflejo/vega/altimetry';
import {furniture} from '../src/components/reflejo/vega/furniture';
import {foundations} from '../src/components/reflejo/vega/solid';
import {entry,thresholdOffset} from '../src/components/reflejo/vega/access';
import {partition,lots,failure} from '../src/components/reflejo/vega/fracture';
import {fabric,frontage} from '../src/components/reflejo/vega/geometry';
import {streetPaving,railFixtures} from '../src/components/reflejo/vega/aceras';
import {aljucen,aljucenSolids,patioAljucen} from '../src/components/reflejo/vega/aljucen';
import {rondaVigara} from '../src/components/reflejo/vega/ronda-vigara';

async function valley(){
  const previous=global.fetch;
  global.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
  try {await Promise.all([loadTerrain(),getValley()]);} finally {global.fetch=previous;}
  return getValley();
}

function frame(row:Lane){
  const [a,b,u,v]=row,x=a*.01,z=b*.01,d=Math.hypot(u-a,v-b),c=(u-a)/d,s=(v-b)/d;
  return {
    at:(t:number,q:number)=>[x+c*t-s*q,z+s*t+c*q] as const,
    q:(px:number,pz:number)=>c*(pz-z)-s*(px-x),
  };
}

const ronda=[5465,6463,6481,6508];
test('Ronda del Valle · dos escaparates, vados, aparcamiento y cruce de José Alarcón',async()=>{
  const data=await valley(),tiles=Object.values(data.tiles);
  const lanes=tiles.flatMap(t=>t[1]),paving=streetPaving(data);
  const fronts=frontage(tiles.flatMap(t=>t[0]).filter(r=>ronda.includes(r[4])),data);
  assert.equal(fronts.length,5);
  for(const mobile of [false,true])for(const f of fronts){
    const parts=rondaVigara(f,mobile)!;
    assert.ok(parts.every(p=>Number.isFinite(p.x+p.y+p.z+p.w+p.h+p.d)&&p.w>0&&p.h>0));
    if(f.shellId===6508){
      assert.ok(parts.some(p=>p.label?.text==='EDUARDO VIGARA FERRETERÍA'));
      assert.ok(parts.filter(p=>p.code===30&&p.h>2).length>=5);
    }
    if(f.shellId===5465)assert.ok(parts.some(p=>p.label?.text==='40'));
  }
  const roads=[[315605,314222,18.75],[314222,312838,6.609],[317682,315605,17.35]].map(([x,u,t])=>{
    const r=lanes.find(a=>a[0]===x&&a[2]===u)!;
    for(const sign of x===317682?[-1,1]:[-1]){
      const [px,pz]=frame(r).at(t,sign*2.905);
      assert.ok(Math.abs(paving(px,pz)-.04279)<.001);
    }
    return r;
  });
  const rails=railFixtures(roads,data);
  const near=(x:number,z:number)=>rails.some(p=>Math.hypot(p.x-x,p.z-z)<.31);
  assert.ok(!near(3141.299,-810.363));
  assert.ok(near(3134.347,-811.839));
  const mat=new T.MeshBasicMaterial();
  const {trees,body}=fabric([[],roads],mat,data.places);
  assert.equal(trees.filter(([x,z])=>Math.hypot(x-3142.22,z+816.95)<22).length,5);
  body.geometry.dispose();mat.dispose();
});

test('Aljucén y Ronda · cierres dentro del patio, toldos completos y diez portales practicables',async()=>{
  const data=await valley(),tiles=Object.values(data.tiles),ground=new Ground([]);
  const walls=foundations(data,ground),props=furniture(new T.Scene(),ground,data,true);
  try {
    const houses=tiles.flatMap(t=>t[0]).filter(r=>aljucen(r[4]));
    // Elvira Quintana meets the first measured section at its revised
    // junction. Both streets must share that point after the survey.
    const lanes=tiles.flatMap(t=>t[1]).filter(r=>[416150,417708,419828].includes(r[0])&&r[6]===73);
    assert.ok(tiles.some(t=>t[1].some(r=>r[0]===416150&&r[1]===-105624&&r[2]===415010)));
    assert.equal(houses.length,6);assert.equal(lanes.length,3);
    const fences=houses.flatMap(r=>aljucenSolids(r,entry(r)?.face));
    assert.equal(fences.length,10);
    const lot=lots(data);
    for(const row of houses){
      const id=row[4],face=entry(row)?.face,plan=partition(row,lot.starts[id]);
      assert.deepEqual(aljucenSolids(row,face,plan.cells),[]);
      const fence=aljucenSolids(row,face)[0];
      walls.focus(fence.x,fence.z);
      walls.change(id,{plan,state:failure(plan,new Set([plan.first]))});
      assert.ok(!ground.safe(bodyAt(fence.x,fence.z,.075),true));
      walls.change(id);
    }
    for(const p of fences){
      walls.focus(p.x,p.z);
      assert.ok(!ground.safe(bodyAt(p.x,p.z,.075),true));
      const yaw=p.ry??0;
      for(const s of [-1,1]){
        const x=p.x+s*p.w*.5*Math.cos(yaw),z=p.z-s*p.w*.5*Math.sin(yaw);
        const lane=lanes.find(r=>x>=r[0]*.01&&x<=r[2]*.01)!;
        assert.ok(-frame(lane).q(x,z)-p.d*.5-lane[4]*.005>1.72);
      }
    }
    const patios=frontage(houses,data);
    for(const mobile of [false,true]){
      const awnings=patios.map(f=>patioAljucen(f,mobile)!.filter(p=>p.rx< -1.05&&p.d===0));
      assert.equal(awnings.filter(a=>a.length).length,6);
      for(const strips of awnings.filter(a=>a.length)){
        assert.equal(new Set(strips.map(p=>p.colour)).size,3);
        assert.ok(strips.every(p=>p.y-p.h*.5>2.29));
      }
    }
    const fronts=frontage(tiles.flatMap(t=>t[0]).filter(r=>ronda.includes(r[4])),data);
    const doors=[...patios,...fronts].filter(f=>f.threshold);
    assert.equal(doors.length,10);
    for(const f of doors){
      walls.focus(f.x,f.z);props.focus(f.x,f.z);
      const c=Math.cos(f.yaw),s=Math.sin(f.yaw);
      for(const delta of [-.21,0,.21])for(let n=-.26;n<4.56;n+=.125){
        const u=thresholdOffset(f.shellId)+delta;
        const x=f.x+c*u+s*n,z=f.z-s*u+c*n;
        assert.ok(ground.safe(bodyAt(x,z,ground.floor(x,z)),true),'Portal '+f.shellId+' a '+n);
      }
    }
  }finally{props.dispose();walls.dispose();}
});
