import test from 'node:test';
import assert from 'node:assert/strict';
import {Frame} from '../src/components/reflejo/city/kit';
import {bodyAt, Ground, motionBounds, pieceAt, RUN_SPEED, WALK_SPEED} from '../src/components/reflejo/ground';
import {mechanisms} from '../src/components/reflejo/city/motion';
import {sculpt} from '../src/components/reflejo/city/geometry';
import {westHeight} from '../src/components/reflejo/poniente/terrain';
import {road} from '../src/components/reflejo/poniente/routes';
import {mountainPass} from '../src/components/reflejo/poniente/pass';
import {litoral} from '../src/components/reflejo/poniente/litoral';

function site(){
  const f=new Frame({parts:[],places:[]});
  litoral(f);
  return f;
}

test('The salt mill and its hidden storehouse fit the cliff, even at the last guardrail',()=>{
  const {parts}=site().city;
  assert.deepEqual(parts,site().city.parts);
  const trims=parts.flatMap(p=>p.extra??[]);
  assert.ok(parts.length<=375&&trims.length<=1060);
  assert.ok(parts.filter(p=>p.text).length<=1);
  for(const p of parts.concat(trims)){
    assert.ok(!p.text||p.text.length<=22);
    assert.ok(p.w>0&&p.h>0&&p.d>0);
    const {min,max}=pieceAt(p,-1).box;
    assert.ok(min.x>=-214&&max.x<=-170&&min.z>=133&&max.z<=160.4);
  }
  for(const p of trims)assert.ok(!p.extra&&!p.motion&&!p.text);
});

test('The pair of sails stays in the demolition index during rotation and resumes after repair',()=>{
  const world=new Ground(site().city.parts);
  const sails=world.pieces.filter(o=>o.part.shape==='millWing');
  const box=sails.map(motionBounds);
  const drive=mechanisms(world,{update(){}});
  assert.equal(sails.length,2);
  let elapsed=0;
  for(const dead of [false,true,false]){
    for(const o of sails)world.set(o.id,dead);
    const initial=sails[0].matrix.clone();
    for(let i=0;i<80;i++){
      elapsed+=.213;
      drive.update(elapsed);
      const a=sails[0].matrix.elements,b=sails[1].matrix.elements;
      assert.ok(Math.abs(a[4]*b[4]+a[5]*b[5])<1e-5);
      for(let j=0;j<2;j++)assert.ok(box[j].containsBox(sails[j].box));
    }
    assert.equal(initial.equals(sails[0].matrix),dead);
  }
});

test('Glazed tiles and mill meshes have valid world-space normals and fit their unit hulls',()=>{
  for(const shape of ['millWing','millCourse','millRoof','salinas','millWheel'] as const){
    const geometry=sculpt(shape)!;
    geometry.computeBoundingBox();
    const box=geometry.boundingBox!;
    for(const axis of ['x','y','z'] as const){
      assert.ok(Math.abs(box.min[axis]+.5)<.00001);
      assert.ok(Math.abs(box.max[axis]-.5)<.00001);
    }
    const normals=geometry.getAttribute('normal');
    for(let i=0;i<normals.count;i++){
      const n=Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i));
      assert.ok(Math.abs(n-1)<.00001,shape+' normal '+i);
    }
    geometry.dispose();
  }
});

test('The road connects to the grinding floor, spare exit and lower arcade in both directions',()=>{
  const f=site();
  mountainPass(f);
  const world=new Ground(f.city.parts);
  const a=road.at(104.5),b=road.at(104.5,-4.75);
  const approach=[[a.x,a.z,westHeight(a.x,a.z)],[b.x,b.z]];
  const routes=[
    [...approach,[-204,148],[-204,151.61],[-202.38,152.26],[-202.38,154.84],[-204,155.71],[-204,157.911,12.43]],
    [...approach,[-203,148],[-199.978,149.223],[-199.978,156.446,12.43]],
    [[-204,157.911,12.43],[-204,158.39],[-199.24,158.39],[-199.133,156.627],
      [-188.83,156.627,6.83],[-188.83,158.331],[-197.36,158.331],[-198.73,158.012],[-207,158.012,6.83]],
  ];
  for(const path of routes)for(const route of [path,[...path].reverse()]){
    for(const speed of [WALK_SPEED,RUN_SPEED]){
      const [x0,z0,y0]=route[0];
      const body=bodyAt(x0,z0,y0);
      assert.ok(world.safe(body,true));
      for(const [x,z,y] of route.slice(1)){
        const gap=()=>Math.hypot(x-body.x,z-body.z);
        const limit=10+Math.ceil(gap()*60/speed);
        for(let i=0;i<limit&&gap()>.001;i++){
          const scale=Math.min(speed/gap(),60);
          body.vx=(x-body.x)*scale;
          body.vz=(z-body.z)*scale;
          const previous=body.y;
          world.advance(body,1/60);
          assert.ok(Math.abs(body.y-previous)<.345);
        }
        assert.ok(gap()<.001,'blocked en route to '+x+', '+z);
        assert.ok(world.safe(body,true));
        if(y!==undefined)assert.ok(Math.abs(body.y-y)<.01,'altitude at '+x+', '+z);
      }
    }
  }
});
