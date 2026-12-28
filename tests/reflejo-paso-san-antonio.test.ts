import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DoubleSide, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { entry } from '../src/components/reflejo/vega/access';
import { inside, survey, type Valley } from '../src/components/reflejo/vega/data';
import { failure, lots, partition } from '../src/components/reflejo/vega/fracture';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { fabric, frontage } from '../src/components/reflejo/vega/geometry';
import { muebles } from '../src/components/reflejo/vega/hogar';
import { masking } from '../src/components/reflejo/vega/masking';
import { alignStreets } from '../src/components/reflejo/vega/replanteo';
import { foundations } from '../src/components/reflejo/vega/solid';
import { supplement } from '../src/components/reflejo/vega/supplement';

const read = (file:string) => JSON.parse(readFileSync('public/district/reflejo/vega/'+file+'.json','utf8'));
const data:Valley = read('valle');
survey(data,read('alturas-v1'));
supplement(data);
alignStreets(data);
const {rows,starts} = lots(data);
const passage = [[3729.42,-599.72],[3726.75,-594.95],[3726.55,-589],[3723.8,-582]];

function town() {
  const ground = new Ground([]), masks = masking();
  const walls = foundations(data,ground,masks), props = furniture(new Scene(),ground,data,true);
  function focus(x:number,z:number) {
    walls.focus(x,z);
    props.focus(x,z);
  }
  function walk(points:number[][], width=3) {
    focus(points[0][0],points[0][1]);
    const body = bodyAt(points[0][0],points[0][1],ground.surfaceHeight(points[0][0],points[0][1],0));
    for (let i=1;i<points.length;i++) {
      const [x,z] = points[i-1], [u,v] = points[i], dx = u-x, dz = v-z;
      const d = Math.hypot(dx,dz), n = Math.ceil(d/.08);
      for (let j=0;j<n;j++) {
        focus(body.x,body.z);
        for (const shift of [-width/2,-width/4,0,width/4,width/2]) {
          const a=body.x-dz*shift/d, b=body.z+dx*shift/d;
          assert.ok(ground.safe(bodyAt(a,b,ground.surfaceHeight(a,b,0))),a+', '+b);
        }
        body.vx = dx*60/n;
        body.vz = dz*60/n;
        ground.advance(body,1/60);
        assert.ok(body.grounded);
      }
      assert.ok(Math.hypot(body.x-u,body.z-v)<.001);
    }
  }
  return {ground,walls,masks,walk,focus,dispose() { props.dispose(); walls.dispose(); }};
}

test('San Antonio 19 · paso de cebra, pilar y salida a la plaza tras daños y reparación', () => {
  const {ground,walls,masks,walk,dispose} = town();
  const row = rows[9670], plan = partition(row,starts[9670]);
  const material = new MeshBasicMaterial({side:DoubleSide});
  const {body} = fabric([[row],[]],material,data.places,masks);
  const probe = new Vector3(3726,1.5,-590), up = new Vector3(0,1,0);
  const overhead = new Raycaster(probe,up,0,6);
  const clear = ground.fixtures(muebles(plan,failure(plan,new Set()),data));
  try {
    assert.equal(entry(row)?.face,5);
    assert.ok(!frontage([row],data).some(f=>f.edgeId===14));
    walk(passage);
    const start = new Vector3(3729.42,1.63,-599.72), end = new Vector3(3724.8,1.63,-582);
    const through = new Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end));
    assert.equal(through.intersectObject(body).length,0);
    const [hit] = overhead.intersectObject(body);
    assert.ok(Math.abs(hit.point.y-2.92)<.001);
    assert.ok(Math.abs(hit.distance-ground.extension!.roofRay!(probe,up,6))<.001);
    assert.equal(ground.extension!.ceiling!(3726,-590,0),2.92);
    const pier = bodyAt(3730.24,-591.97,.085);
    assert.equal(ground.safe(pier),false);
    clear();
    masks.set(row[4],true);
    assert.equal(overhead.intersectObject(body).length,0);
    walls.change(row[4],{plan,state:failure(plan,new Set([plan.base[0].key]))});
    walk(passage.slice().reverse());
    assert.equal(ground.safe(pier),false);
    walls.change(row[4],{plan,state:failure(plan,new Set(plan.cells.map(c=>c.key)))});
    assert.equal(ground.safe(pier),true);
    assert.equal(ground.extension!.ceiling!(3726,-590,0),Infinity);
    masks.set(row[4],false);
    walls.change(row[4]);
    walk(passage);
    assert.equal(ground.safe(pier),false);
    assert.equal(overhead.intersectObject(body)[0].distance,hit.distance);
  } finally {
    body.geometry.dispose();
    material.dispose();
    dispose();
  }
});

test('Montijo · se camina entre las dos bocas de Modesto Cabezas y se bordea la nave de Felipe Trigo', () => {
  const {walk,focus,ground,dispose} = town();
  try {
    const park = [[3700.5,-345.85],[3695.40,-342.52],[3704.77,-305.66],[3715.2,-267.89],
      [3728.05,-230.12],[3725.28,-233.39]];
    walk(park);
    walk(park.slice().reverse());
    walk([[4151.2,-373.8],[4145.23,-375.2],[4117.06,-391.5],[4100.18,-401.35],[4094.8,-407.3]]);
    focus(4124.93,-389.87);
    assert.ok(inside(rows[12279],4124.93,-389.87));
    assert.equal(ground.safe(bodyAt(4124.93,-389.87)),false);
  } finally {
    dispose();
  }
});

test('Accesos compartidos · el turismo cabe, las señales miran a la boca correcta y se pasa a pie en ambos sentidos', () => {
  const {walk,focus,ground,dispose} = town();
  const material = new MeshBasicMaterial({side:DoubleSide});
  const car = vehiclePhysics(ground,trafficSpec({x:0,z:0,y:0,speed:0,id:5,yaw:0,steer:0,lights:0},5));
  const paths = [
    [[4545.06,-1089.71],[4556.45,-1059.42],[4566.9,-1029.4],[4560.9,-995],
      [4555.9,-965],[4550.8,-935],[4544.2,-899],[4535.5,-850.89]],
    [[3613.11,-1159.61],[3632.27,-1111.39]],
    [[2812.3,908.89],[2828.73,906.46],[2851.67,900.75],[2865.90,894.05],[2883.94,883.48]],
    [[2648.72,1016.66],[2648.3,1004.01],[2646.99,996.71],[2646.77,958.4]],
    [[3479.16,-850.68],[3493.13,-857.38],[3501.18,-861.25]],
    [[3544.81,-698.13],[3560.8,-671.62],[3573.82,-646.32],[3590.25,-621.02]],
  ];
  try {
    for (const path of paths) {
      walk(path,1);
      walk(path.slice().reverse(),1);
      for (let i=1;i<path.length;i++) {
        const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z,yaw=Math.atan2(dx,dz);
        const n=Math.ceil(Math.hypot(dx,dz)/.16);
        for (let j=0;j<=n;j++) {
          const a=x+dx*j/n,b=z+dz*j/n;
          focus(a,b);
          assert.ok(car.free(a,b,yaw,ground.surfaceHeight(a,b,0)),a+', '+b);
        }
      }
    }
    for (const [id,x,z,u,v] of [
      [17080,2813.87,907.88,2819.04,906.562],
      [15474,2650.8,1016.83,2650.689,1012.607],
      [9198,3494.66,-856.47,3497.45,-857.273],
      [8665,3494.66,-856.47,3490.281,-857.267],
      [9854,3545.36,-697.51,3546.783,-698.897],
    ]) {
      const {body}=fabric([[rows[id]],[]],material,data.places);
      const from=new Vector3(x,1.65,z),centre=new Vector3(u,2.44,v);
      const ray=new Raycaster(from,centre.clone().sub(from).normalize());
      const hit=ray.intersectObject(body)[0];
      assert.ok(hit && hit.point.distanceTo(centre)<.03, String(id));
      assert.ok(hit.face!.normal.dot(ray.ray.direction)<-.1, String(id));
      body.geometry.dispose();
    }
  } finally {
    material.dispose();
    dispose();
  }
});
