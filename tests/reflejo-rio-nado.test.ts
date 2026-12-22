import test,{before} from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { remotePerformance } from '../src/components/reflejo/figures/performance';
import { getValley, outerLanes } from '../src/components/reflejo/vega/data';
import { foundations } from '../src/components/reflejo/vega/solid';
import { aguaNavegable, ribera } from '../src/components/reflejo/vega/ribera';
import { streamZ } from '../src/components/reflejo/vega/cabrillas-lecho';
import { loadRivers, riversReady } from '../src/components/reflejo/vega/cauces';
import { trackBed, trackRails, trackSlab } from '../src/components/reflejo/vega/guadiana-paso';
import { Batch } from '../src/components/reflejo/vega/geometry';

before(async()=>{
  const prior=globalThis.fetch;
  globalThis.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
  try{
    const [data]=await Promise.all([getValley(),loadRivers()]);
    outerLanes(data,JSON.parse(readFileSync('public/district/reflejo/vega/vias-v1.json','utf8')));
  }finally{globalThis.fetch=prior;}
});

test('El Guadiana conserva profundidad y continuidad en las curvas y los dos amarres',()=>{
  const rivers=riversReady()!;
  for(const [x,z] of [[3809.25,4509.85],[4075.97,4433.52]])assert.equal(aguaNavegable(x,z),.047);
  for(const [x,z] of [[3803.64,4508.58],[4075,4428.2],[3065,388],[2730,476]])
    assert.equal(aguaNavegable(x,z),undefined);
  let samples=0;
  for(const [name,kind,,line] of rivers.rows){
    if(kind!==1||rivers.names[name]!=='Río Guadiana')continue;
    for(let i=2;i<line.length;i+=2){
      const x=line[i-2]*.1,z=line[i-1]*.1,u=line[i]*.1-x,v=line[i+1]*.1-z;
      const length=Math.hypot(u,v),count=Math.ceil(length);
      for(let j=0;j<count;j++)for(let d=-4;d<=4;d+=2){
        const level=aguaNavegable(x+u*j/count-v*d/length,z+v*j/count+u*d/length);
        assert.equal(level,.047);
        samples++;
      }
    }
  }
  assert.ok(samples>200000);
});

test('Entrar, nadar en multijugador y salir caminando o saltando sin perder la cota',async()=>{
  const g=new Ground([]),fixtures=foundations(await getValley(),g);
  try{
    for(const jump of [false,true])for(const [x,z,dx,dz] of [
      [3803.64,4508.58,.46,.888],[4075,4428.2,.1,.995]
    ]){
      fixtures.focus(x,z);
      const p=bodyAt(x,z,g.floor(x,z));
      let wet=0,rose=false;
      for(let i=0;i<320;i++){
        p.vx=3*dx;p.vz=3*dz;
        if(jump&&wet===135&&!rose){p.vy=8.6;p.grounded=false;rose=true;}
        g.advance(p,1/30);
        assert.ok(g.safe(p,true));
        if(p.swimming){
          wet++;
          assert.equal(g.floorSound(p.x,p.z,p.y),'wading');
          if(wet===118){
            assert.equal(p.y,-.613);
            const pose={...p,action:0,pitch:0,yaw:0};
            assert.ok(remotePerformance(pose,pose,1/30,1,p.y,g).swimming);
          }
        }
      }
      assert.equal(rose,jump);
      assert.ok(wet>=135&&p.grounded&&!p.swimming&&p.y>=0&&Math.hypot(p.x-x,p.z-z)>31);
    }
    const p=bodyAt(3065,streamZ(3065),-3.1);
    g.advance(p,1/30);
    assert.ok(p.swimming&&p.y< -3);
    const cyclist=bodyAt(3065,streamZ(3065),0);
    g.advance(cyclist,1/30);
    assert.ok(!cyclist.swimming&&cyclist.y>=0);
  }finally{fixtures.dispose();}
});

test('La pista de tierra conserva su trazado y deja pasar por debajo sin cortar el nado',async()=>{
  const g=new Ground([]),fixtures=foundations(await getValley(),g);
  const batch=new Batch();
  trackBed(batch);
  const deck=batch.build(new T.MeshBasicMaterial());
  try{
    for(const [x,z,u,v,water] of [
      [4076.50,4412,18.05,47.3,0],[4094.55,4459.30,-18.05,-47.3,0],[4071.2,4439.7,30.3,-4,1]
    ]){
      const p=bodyAt(x,z,g.floor(x,z));
      const steps=Math.ceil(Math.hypot(u,v)*10);
      for(let i=1;i<=steps;i++){
        p.vx=u/steps*30;p.vz=v/steps*30;
        g.advance(p,1/30);
        assert.ok(g.safe(p,true));
        assert.ok(Math.hypot(p.x-x-u*i/steps,p.z-z-v*i/steps)<.002);
        assert.equal(p.swimming,!!water);
        if(!water&&i%20===0){
          const ray=new T.Raycaster(new T.Vector3(p.x,4,p.z),new T.Vector3(0,-1,0));
          const hit=ray.intersectObject(deck)[0];
          assert.ok(hit&&Math.abs(hit.point.y-p.y)<.003);
        }
      }
    }
  }finally{fixtures.dispose();deck.geometry.dispose();deck.material.dispose();}
});

test('Las barandillas descansan en los márgenes del paso y dejan cuatro metros libres',()=>{
  const rails=trackRails(),slab=trackSlab(),b=new Batch();
  trackBed(b);
  assert.equal(rails.length,2);
  for(const rail of rails){
    assert.ok(Math.abs((rail.y-rail.h/2)-(slab.y+slab.h/2))<.001);
    assert.equal(rail.ry,slab.ry);
  }
  const [a,c]=rails;
  assert.ok(Math.hypot(a.x-c.x,a.z-c.z)-a.w>=3.98);
  const angle=slab.ry!,high=[0,0];
  for(let i=0;i<b.pts.length;i+=3){
    if(b.pts[i+1]<=slab.y+slab.h/2+.001)continue;
    const u=(b.pts[i]-slab.x)*Math.cos(angle)-(b.pts[i+2]-slab.z)*Math.sin(angle);
    assert.ok(Math.abs(u)>=1.974&&Math.abs(u)<slab.w/2);
    if(b.pts[i+1]>3.5)high[u>0?1:0]++;
  }
  assert.ok(high.every(n=>n>80));
});

test('El bosque usa instancias, deja los embarcaderos libres y una garza levanta el vuelo',()=>{
  for(const mobile of [true,false]){
    const scene=new T.Scene(),atlas=new T.Texture(),life=ribera(scene,mobile,atlas);
    try{
      const get=(name:string)=>scene.getObjectByName(name) as T.InstancedMesh;
      life.update(3803.64,4508.58,0,0);
      const bark=get('Eucaliptos · troncos'),bird=get('Garzas');
      assert.ok(bark.count>=70&&bark.count<=(mobile?98:188));
      assert.equal(bark.count,get('Eucaliptos · copas').count);
      assert.ok(get('Nenúfares').count>0 && get('Espadañas').count>45);
      const m=new T.Matrix4();
      const crowns=get('Eucaliptos · copas'),point=new T.Vector3();
      const p=crowns.geometry.getAttribute('position');
      for(let i=0;i<bark.count;i++){
        bark.getMatrixAt(i,m);
        const {x,z}=new T.Vector3().setFromMatrixPosition(m);
        assert.ok(Math.hypot(x-3809.25,z-4509.85)>3);
        assert.equal(aguaNavegable(x,z),undefined);
        crowns.getMatrixAt(i,m);
        for(let j=0;j<p.count;j++){
          point.fromBufferAttribute(p,j).applyMatrix4(m);
          if(point.y<1.79)assert.equal(aguaNavegable(point.x,point.z),undefined,'ramas en el paso de la canoa');
        }
      }
      const grove=get('Arboledas de fondo');
      assert.ok(grove.count>20 && grove.geometry.index!.count/3<110);
      assert.equal(grove.geometry.getAttribute('uv').count,grove.geometry.getAttribute('position').count);
      assert.equal(grove.material,crowns.material);
      grove.getMatrixAt(grove.count-1,m);
      assert.ok(Math.hypot(m.elements[12]-3803.64,m.elements[14]-4508.58)>216);
      bird.getMatrixAt(0,m);
      assert.ok(m.elements[13]<1);
      life.update(3803.64,4508.58,2,0);
      bird.getMatrixAt(0,m);
      assert.ok(m.elements[13]>3);
      life.update(3000,400,3,0);
      assert.equal(bird.parent?.visible,false);
    }finally{life.dispose();atlas.dispose();}
    assert.equal(scene.children.length,0);
  }
});
