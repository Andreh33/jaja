import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { edge, segments, survey, type Valley, type Shell } from '../src/components/reflejo/vega/data';
import { entry, landmarks, opening, portals, walls } from '../src/components/reflejo/vega/access';
import { Batch, building, finish } from '../src/components/reflejo/vega/geometry';
import { casaPozoquebrao } from '../src/components/reflejo/vega/casa-pozoquebrao';
import { supplement } from '../src/components/reflejo/vega/supplement';

const load = (name:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+name+'.json','utf8'));
const data:Valley=load('valle');
survey(data,load('alturas-v1'));
supplement(data);
portals(data);
const rows=Object.values(data.tiles).flatMap(([buildings])=>buildings)
  .filter(row=>row[1]<4&&!landmarks.has(row[4])&&!casaPozoquebrao(row[4]));

test('Vega streets keep distant detail while party walls, courtyards and special shops stay blind',()=>{
  let fronts=0,industrial=0,blind=0,panels=0;
  for(const row of rows){
    const b=new Batch();
    building(b,row);
    let at=0;
    segments(row,(i,j)=>{
      const code=b.uv[at+2], floors=Math.floor((code-32)/8);
      const isShed=row[1]===1;
      const bay=isShed?2.625:code%4===1?3:1.5;
      assert.ok(floors>=0&&floors<=7);
      assert.equal(code%4===2,isShed);
      if(floors>0){
        assert.ok(row[8].some(([face,place])=>face===i&&place===-1));
        assert.ok(i<row[5][0]);
        fronts++;
        if(isShed)industrial++;
      } else blind++;
      const x0=b.uv[at];
      let prev:number|undefined;
      walls(row,i,j,(x,z,u,v,base,top)=>{
        // Each existing panel is still one quad, including both jambs
        // and the lintel. Its two sides use the same height and bay grid.
        panels++;
        assert.equal(b.uv[at+2],code);
        assert.equal(b.uv[at+11],code);
        if(prev!==undefined)assert.ok(Math.abs(prev-b.uv[at])<1e-4);
        assert.ok(Math.abs(top-base+2*b.uv[at+1])<1e-5);
        assert.ok(Math.abs(b.uv[at+7])<1e-5);
        assert.ok(Math.hypot(x-b.pts[at],z-b.pts[at+2],u-b.pts[at+3],v-b.pts[at+5])<1e-6);
        prev=b.uv[at+3];
        at+=12;
      });
      if(floors>0){
        // No half-window on a corner or the cut line of a shop.
        for(const x of [x0,prev!])assert.ok(Math.abs(Math.abs(x/bay-Math.round(x/bay))-.5)<1e-5);
        if(opening(row,i))assert.ok(Math.abs(x0+prev!)<1e-5);
      }
    });
  }
  assert.ok(fronts>14000 && industrial>1200 && blind>90000 && panels>130000);
});

test('The exterior shader addresses the outward side and never closes a playable portal',()=>{
  for(const kind of [0,1]){
    const row:Shell=rows.find(r=>r[1]===kind&&r[0]>=500&&entry(r)?.face===0&&edge(r,0,1).w>7)!;
    const door=entry(row)!;
    const b=new Batch();
    building(b,row);
    const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
    const mesh=b.build(mat);
    const outward=new T.Vector3(Math.sin(door.yaw),0,Math.cos(door.yaw));
    const normal=new T.Vector3().fromBufferAttribute(mesh.geometry.getAttribute('normal'),0);
    assert.ok(normal.dot(outward)<-.99999);
    for(const y of [.5,1.77,2.1,2.38]){
      const ray=new T.Raycaster(new T.Vector3(door.x,y,door.z).add(outward),outward.clone().negate(),0,1.05);
      assert.equal(ray.intersectObject(mesh).length>0,y>2.29);
    }
    mesh.geometry.dispose();
    mat.dispose();
  }
});

test('The shared street material unpacks building finishes before sampling the 16-cell atlas',()=>{
  const canopy=new T.Texture<HTMLImageElement>(),slot={value:canopy},active={value:0};
  const paint=finish({canopy,wet:active,sunset:active,atlasSet:{
    albedo:slot,normalSheet:slot,active,heightActive:active,dispose(){}
  }});
  const shader={...T.ShaderLib.standard,defines:{},uniforms:{}} as T.WebGLProgramParametersWithUniforms;
  paint.onBeforeCompile(shader,{} as T.WebGLRenderer);
  const src=shader.fragmentShader;
  const start=src.indexOf('float elevationCode=');
  const sampling=src.indexOf('vec3 tint=readPigment(clamp(pattern,0.,15.),atlasPoint,atlasDx,atlasDy)');
  const gradient=src.indexOf('vec2 atlasDx=dFdx(atlasPoint)');
  const hit=src.indexOf('reliefHitUV(vegaNormal');
  assert.ok(start>0&&start<gradient&&gradient<hit&&hit<sampling);
  assert.ok(src.includes('elevationCode>=0. && !gl_FrontFacing'));
  assert.ok(src.includes('courses>.5 && length(vViewPosition)>28.'));
  paint.dispose();
  canopy.dispose();
});
