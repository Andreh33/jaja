import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, BoxGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { defaultFov, drivingLens, fieldOfView, scopeLens, walkingLens } from '../src/components/reflejo/lens';
import { reliefBudget } from '../src/components/reflejo/parallax';
import { valleyHaze } from '../src/components/reflejo/horizon/air';
import { field, sector, type Valley, type Shell } from '../src/components/reflejo/vega/data';
import { heightWindow } from '../src/components/reflejo/vega/contours';
import { masking } from '../src/components/reflejo/vega/masking';
import { behindPanel, streetVisibility } from '../src/components/reflejo/vega/visibility';

test('La visión panorámica respeta el visor, el formato vertical y la cámara de conducción',()=>{
  assert.equal(defaultFov,76);
  assert.deepEqual([-3,76.4,120,NaN].map(fieldOfView),[60,76,94,76]);
  assert.equal(walkingLens(76,false),76);
  assert.equal(walkingLens(94,true),98);
  assert.equal(drivingLens(68,73),73);
  assert.ok(drivingLens(76,73)>73);
  assert.equal(drivingLens(94,90),98);
  for(const wide of [60,76,94,98]){
    assert.equal(scopeLens(wide,70,1,0),wide);
    assert.equal(scopeLens(wide,70,28/70,1),28);
    assert.equal(scopeLens(wide,70,.7,.5),(wide+28)/2);
  }
});

test('El relieve limita muestras por dispositivo y la niebla conserva el límite de recuperación',()=>{
  assert.equal(reliefBudget('performance',false,false),0);
  assert.equal(reliefBudget('ultra',true,true),0);
  assert.equal(reliefBudget('balanced',true,false),6);
  assert.equal(reliefBudget('balanced',false,false),12);
  assert.equal(reliefBudget('ultra',false,false),16);
  assert.ok(valleyHaze(780,false,2)<valleyHaze(500,true,2));
  assert.ok(valleyHaze(780,false,50)<valleyHaze(780,false,2));
  assert.ok(valleyHaze(0,false,2)>valleyHaze(500,true,2));
});

test('Una esquina visible, una abertura o superar el muro impiden ocultar la manzana',()=>{
  const wall={x:-6,z:-5,u:6,v:-5,low:0,top:4,key:0,id:1};
  const eye=new Vector3(0,1.7,0);
  const target=new Box3(new Vector3(-12,-1,-190),new Vector3(12,12,-160));
  assert.ok(behindPanel(eye,target,wall,0,4));
  assert.ok(!behindPanel(eye,target,{...wall,u:-1},0,4));
  assert.ok(!behindPanel(eye,target,{...wall,x:1},0,4));
  assert.ok(!behindPanel(eye,target,wall,0,1.8));
  assert.ok(!behindPanel(eye,target.clone().translate(new Vector3(0,0,188)),wall,0,4));
  assert.ok(!behindPanel(new Vector3(0,5,0),target,wall,0,4));
});

test('Una rotura o giro de cámara recupera el sector en el mismo fotograma, incluso en pendiente',()=>{
  const id=sector(field(1200),field(-5));
  const row:Shell=[640,0,0,2,4199,[4],[119400,-500,120600,-500,120600,-700,119400,-700],[0,1,2,0,2,3],[]];
  const data:Valley={tiles:{[id]:[[row],[]]},plazas:[],places:[],squares:[],streets:[],names:[],network:[]};
  const camera=new PerspectiveCamera(76,1.7,.05,835);
  camera.position.set(1200,1.7,0);
  camera.updateMatrixWorld();
  const material=new MeshBasicMaterial();
  const near=new Mesh(new BoxGeometry(),material),far=new Mesh(new BoxGeometry(22,12,16).translate(1200,5,-170),material);
  near.castShadow=true;
  const masks=masking();
  const patches=new Map([[id,{body:near,dist:10}],[id-2,{body:far,dist:170}]]);
  const occlude=streetVisibility(data,patches,masks,()=>0,()=>{});
  occlude(camera);
  assert.equal(near.visible,true);
  assert.equal(far.visible,false);
  masks.set(row[4],true);
  occlude(camera);
  assert.equal(far.visible,true);
  assert.equal(far.frustumCulled,false);
  camera.rotation.y=Math.PI;
  camera.updateMatrixWorld();
  occlude(camera);
  assert.equal(far.visible,false);
  camera.rotation.y=0;
  camera.position.y=25;
  camera.updateMatrixWorld();
  masks.set(row[4],false);
  occlude(camera);
  assert.equal(far.visible,true);
  camera.position.x=0;
  occlude(camera);
  assert.equal(far.frustumCulled,true);
  near.geometry.dispose();far.geometry.dispose();
  material.dispose();
});

test('Las copas vuelven en el mismo giro, respetan la pendiente y el ajuste de distancia',()=>{
  const data:Valley={tiles:{},plazas:[],places:[],squares:[],streets:[],names:[],network:[]};
  const camera=new PerspectiveCamera(38,1,.05,835);
  const material=new MeshBasicMaterial(),geo=new BoxGeometry();
  const trees=new InstancedMesh(geo,material,1);
  trees.setMatrixAt(0,new Matrix4().makeTranslation(1200,1,-33));
  const sector={body:new Mesh(geo,material),dist:132,trees,foliageInRange:true};
  const occlude=streetVisibility(data,new Map([[1,sector]]),masking(),()=>0,box=>{box.max.y+=25});
  camera.position.set(1200,25,0);
  for(const angle of [0,Math.PI,0]){
    camera.rotation.y=angle;
    camera.updateMatrixWorld();
    occlude(camera);
    assert.equal(trees.visible,angle===0);
  }
  sector.foliageInRange=false;
  occlude(camera);
  assert.equal(trees.visible,false);
  trees.dispose();geo.dispose();material.dispose();
});

test('El volumen de visibilidad contiene la elevación interpolada, incluso entre muestras',()=>{
  const grid=heightWindow();
  grid.fill({contains:()=>true,elevation:(x,z)=>189+8*Math.sin(x/47)+4*Math.cos(z/17),
    slope:()=>({dx:0,dz:0,degrees:0,percent:0})},2300,160);
  const bounds=new Box3(new Vector3(2215,0,91),new Vector3(2385,10,212));
  for(const fade of [.3,1]){
    grid.origin.z=grid.sample(2300,160);
    grid.origin.w=fade;
    const expanded=bounds.clone();
    grid.range(expanded);
    assert.ok(expanded.containsBox(bounds));
    for(let x=2215;x<=2385;x+=3)for(let z=91;z<=212;z+=3){
      const offset=(grid.sample(x,z)-grid.origin.z)*fade;
      assert.ok(expanded.min.y<=offset+1e-6&&expanded.max.y>=10+offset-1e-6);
    }
  }
  grid.texture.dispose();
});
