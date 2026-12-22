import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { contours, heightWindow } from '../src/components/reflejo/vega/contours';
import { loadTerrain } from '../src/components/reflejo/vega/altimetry';
import { streetPaving } from '../src/components/reflejo/vega/aceras';
import { field, sector, type Valley, type Lane } from '../src/components/reflejo/vega/data';
import { fabric } from '../src/components/reflejo/vega/geometry';
import { ribbons } from '../src/components/reflejo/war/salvo/ribbon';
import { pass } from '../src/components/reflejo/vega/pass';

const file = readFileSync('public/district/reflejo/vega/terreno-v1.bin');
const terrain = () => Promise.resolve(new Response(Uint8Array.from(file)));
const town = () => JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8')) as Valley;

test('La bajada desde Campo de la Iglesia y la cuesta de Pintor Velázquez mantienen su pendiente a pie y entre ejes', async t=>{
  t.mock.method(globalThis,'fetch',terrain);
  const source=await loadTerrain(), window=heightWindow();
  for (const [route,minDrop,maxDrop] of [
    [[[3434.08,-832.4],[3442.4,-805.96],[3450.73,-779.52],[3451.93,-773.67]],4.15,4.7],
    [[[2205,1275],[2205,1251]],.58,.74],
  ] as const) {
    const [x,z]=route[0];
    window.fill(source,x,z);
    const start=window.sample(x,z);
    let height=start, previous=0;
    for (let i=1;i<route.length;i++) {
      const [a,b]=route[i-1],[u,v]=route[i];
      const length=Math.hypot(u-a,v-b), steps=Math.ceil(length/.25);
      const dx=(u-a)/length,dz=(v-b)/length;
      for (let j=1;j<=steps;j++) {
        const px=a+(u-a)*j/steps,pz=b+(v-b)*j/steps;
        const y=window.sample(px,pz);
        assert.ok(y<height && height-y<.025,'salto o inversión al caminar');
        const grade=(window.sample(px-1.3*dx,pz-1.3*dz)-window.sample(px+1.3*dx,pz+1.3*dz))/2.6;
        assert.ok(grade>0 && grade<.095);
        if (previous) assert.ok(Math.abs(grade-previous)<.008,'cambio brusco entre ejes');
        previous=grade;
        height=y;
      }
    }
    assert.ok(start-height>minDrop && start-height<maxDrop);
  }
  window.texture.dispose();
});

test('Street height is local, independent of streamed sectors and follows lowered kerbs', () => {
  const data = town();
  const lane: Lane = [100000,20000,104000,20000,600,0,0,0,0];
  const crossing: Lane = [100000,19800,100000,21300,400,0,0,0,0];
  data.tiles = { [sector(field(1020),field(200))]: [[],[lane,crossing]] };
  const at=streetPaving(data);
  assert.equal(at(1010,200),.02);
  assert.equal(at(1010,204),.075);
  assert.equal(at(1010,203.1),.082);
  assert.equal(at(1000,204),.02,'crossing wins over sidewalk');
  assert.ok(Math.abs(at(1005,203.105)-.0535)<1e-8);
  assert.equal(at(1005,203.3),.075);
  assert.equal(at(1010,217),0);
  assert.equal(at(1030,202.98),.02,'adjacent streaming cell');
  assert.equal(at(NaN,0),0);
  for(const [x,z] of [[3469,-675],[2722,877],[6172,3040],[2963.25,-1235.21]]){
    const row: Lane = [(x-12)*100,z*100,(x+12)*100,z*100,640,0,0,0,0];
    data.tiles[sector(field(x),field(z))]=[[],[row]];
    assert.equal(at(x,z),0,'authored surface keeps its height');
  }
});

test('A steep stretch of Calle Tentudía has no airborne kerbs or long unsupported slabs', async t=>{
  t.mock.method(globalThis,'fetch',terrain);
  const relief=heightWindow(), source=await loadTerrain();
  relief.fill(source,3445,-1320);
  const data=town();
  const lanes=data.tiles[sector(field(3446),field(-1320))][1];
  const material=new T.MeshStandardMaterial();
  const mesh=fabric([[],lanes],material,data.places).body;
  const g=mesh.geometry, pos=g.getAttribute('position'), uv=g.getAttribute('surfaceRef'), idx=g.index!.array;
  let kerbs=0,asphalt=0;
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i],b=idx[i+1],c=idx[i+2];
    const y=pos.getY(a), region=Math.round(uv.getZ(a));
    const profile=region===6 && Math.max(y,pos.getY(b),pos.getY(c))<.09 && (y!==pos.getY(b)||y!==pos.getY(c));
    if(profile)kerbs++;
    else if(region===3)asphalt++;
    else continue;
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
      const x=pos.getX(u),z=pos.getZ(u),dx=pos.getX(v),dz=pos.getZ(v);
      assert.ok(Math.hypot(dx-x,dz-z)<(profile?5.01:6.01));
      const h=(relief.sample(x,z)+relief.sample(dx,dz))*.5;
      assert.ok(Math.abs(h-relief.sample((x+dx)*.5,(z+dz)*.5))<.025);
    }
  }
  assert.ok(kerbs>10 && asphalt>10);
  g.dispose();material.dispose();relief.texture.dispose();
});

test('Patrol, contact marks and world tracer endpoints share CPU relief, leaving hands alone', async t=>{
  t.mock.method(globalThis,'fetch',terrain);
  const source=await loadTerrain(), grid=heightWindow(), scene=new T.Scene();
  const ctrl=contours(scene,false);
  const fx=new T.Group();
  fx.name='Guerra · efectos';
  scene.add(fx);
  const trail=ribbons(fx,4,false);
  const strip=fx.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
  strip.visible=true;
  const objects=['Guerra · patrulla','Huellas','Contacto · Neumáticos','Guerra · arsenal'].map(name=>{
    const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
    mesh.name=name;mesh.castShadow=true;scene.add(mesh);return mesh;
  });
  const shader=(m:T.Material,v='#include <project_vertex>\n#include <worldpos_vertex>')=>{
    const s={vertexShader:v,uniforms:{}} as T.WebGLProgramParametersWithUniforms;
    m.onBeforeCompile(s,{} as T.WebGLRenderer);
    return s.vertexShader;
  };
  const x=3446,z=-1320;
  grid.fill(source,x,z);
  for(let i=1;i<=12;i++)ctrl.update(x,z,i*.12);
  scene.onBeforeRender({} as T.WebGLRenderer,scene,new T.Camera(),new T.BufferGeometry(),objects[0].material,new T.Group());
  for(const mesh of objects.slice(0,3)){
    assert.match(shader(mesh.material),/texelFetch\(vegasHeight/);
    assert.match(shader(mesh.customDepthMaterial!),/vegasRise/);
  }
  assert.doesNotMatch(shader(objects[3].material),/vegasRise/);
  const vertex=shader(strip.material,strip.material.vertexShader);
  assert.match(vertex,/vegasOffset\(tail\.xz\)/);
  assert.match(vertex,/vegasOffset\(nose\.xz\)/);
  for(const [u,v] of [[x,z],[x+5,z+15],[x+12.35,z-8.73]]){
    assert.ok(Math.abs(ctrl.relativeRise(u,v)-(grid.sample(u,v)-grid.sample(x,z)))<1e-6);
  }
  assert.equal(ctrl.relativeRise(50,90),0);
  ctrl.update(x,z,2,-3);
  assert.equal(ctrl.relativeRise(x,z+30),0);
  grid.texture.dispose();ctrl.dispose();trail.dispose();
  for(const mesh of objects){mesh.geometry.dispose();mesh.material.dispose()}
});

test('Terrain LOD boundaries have no open edges, slivers or sliding cells under streets', t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document');
  const nop=()=>{};
  const ctx={fillRect:nop,strokeRect:nop,fillText:nop,beginPath:nop,moveTo:nop,lineTo:nop,stroke:nop};
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>ctx})}});
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'document',prior);
    else Reflect.deleteProperty(globalThis,'document');
  });
  const mat=new T.MeshStandardMaterial(), world=pass(mat);
  const land=world.ground.getObjectByName('Terreno · Vegas Bajas') as T.Mesh;
  const pos=land.geometry.getAttribute('position'), ids=land.geometry.index!.array;
  const edges=new Map<number,number>();
  const key=(a:number,b:number)=>Math.min(a,b)*pos.count+Math.max(a,b);
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i], b=ids[i+1], c=ids[i+2];
    const area=(pos.getZ(b)-pos.getZ(a))*(pos.getX(c)-pos.getX(a))-
      (pos.getX(b)-pos.getX(a))*(pos.getZ(c)-pos.getZ(a));
    assert.ok(area>0);
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
      const e=key(u,v);
      edges.set(e,(edges.get(e)??0)+1);
    }
  }
  for(const [e,count] of edges){
    if(count===2)continue;
    const a=Math.floor(e/pos.count), b=e%pos.count;
    assert.equal(count,1);
    assert.ok([pos.getX.bind(pos),pos.getZ.bind(pos)].some(axis=>Math.abs(axis(a))===1000&&axis(a)===axis(b)));
  }
  assert.ok(ids.length/3<42000);
  const vertices=new Set<number>();
  function collect(x:number,z:number,verify:boolean) {
    world.update(x,z);
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)+land.position.x, v=pos.getZ(i)+land.position.z;
      if(Math.abs(u-3469)>365||Math.abs(v+675)>365)continue;
      if(verify)assert.ok(vertices.has(u*10000+v));
      else vertices.add(u*10000+v);
    }
  }
  collect(3469,-675,false);
  collect(3503,-640,true);
  world.dispose();mat.dispose();
});
