import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { bridgeSolids,cauces,loadRivers,riversReady,type Rivers } from '../src/components/reflejo/vega/cauces';

const rivers:Rivers=JSON.parse(readFileSync('public/district/reflejo/vega/terreno-v1-cauces.json','utf8'));

test('IGR-HI channels, reservoirs and seasonal beds cover both towns and exclude the original district',()=>{
  const counts=new Array<number>(6).fill(0);
  for(const [name,kind,width,path] of rivers.rows) {
    counts[kind]++;
    assert.equal(typeof rivers.names[name],'string');
    assert.ok(width>=0 && width<=200);
    assert.ok(kind<4?path.length>=4:path.length>=6);
    assert.equal(path.length%2,0);
    for(let i=0;i<path.length;i+=2) {
      const x=path[i]*.1,z=path[i+1]*.1;
      assert.ok(Math.min(Math.hypot(x-3469.19,z+675.32),Math.hypot(x-2722.25,z-876.75))<=15000.1);
      assert.ok(x>350 || x< -500 || Math.abs(z)>1000);
    }
  }
  assert.ok(counts.every(n=>n>100));
  for (const name of ['Río Guadiana','Arroyo de las Cabrillas','Arroyo de San Gregorio','Canal de Montijo','Río Lácara','Embalse de los Canchales'])
    assert.ok(rivers.names.includes(name),name);
  for(const [id,border] of rivers.lakes) {
    assert.ok(rivers.rows[id][1]>=4);
    assert.ok(border.length>=6);
  }
});

test('Clear traffic and walking paths across the bridge, with solid rails, tree trunks and garden fence',()=>{
  const ground=new Ground([]);
  const fixtures=bridgeSolids(),drop=ground.fixtures(fixtures);
  try {
    assert.equal(fixtures.filter(p=>p.surface==='wood').length,36);
    const yaw=Math.atan2(3.16,8.52),c=Math.cos(yaw),s=Math.sin(yaw);
    for(const lane of [-4.47,-3.65,-2.5,-1.2,0,1.2,2.5,3.65,4.47]) {
      for(let d=-5;d<=5;d+=.17)
        assert.equal(ground.safe({x:3065.75+c*lane-d*s,y:.05,z:388.16+s*lane+d*c}),Math.abs(lane)<4);
    }
    for(const p of fixtures)assert.equal(ground.safe({x:p.x,y:0,z:p.z}),false);
  } finally {drop();}
});

test('Water geometry streams on demand and disposes across long jumps, including the large Canchales reservoir',async t=>{
  let count=0;
  t.mock.method(globalThis,'fetch',async()=>({ok:++count>1,json:async()=>rivers}));
  await assert.rejects(loadRivers());
  assert.equal(riversReady(),undefined);
  await Promise.all([loadRivers(),loadRivers()]);
  assert.equal(riversReady(),rivers);
  assert.equal(count,2);
  const shore=rivers.rows.find(row=>rivers.names[row[0]]==='Embalse de los Canchales')![3];
  for(const mobile of [true,false]){
    const scene=new T.Scene();
    const water=cauces(scene,()=>0,mobile);
    try {
      let time=0;
      function visit(x:number,z:number){
        for(let i=0;i<90;i++)water.update(x,z,time+=1/60);
        let faces=0;
        scene.traverseVisible(node=>{
          if(!(node instanceof T.Mesh))return;
          const vertices=node.geometry.getAttribute('position');
          for(const n of vertices.array)assert.ok(Number.isFinite(n));
          faces+=node.geometry.getIndex().count/3;
        });
        return faces;
      }
      assert.equal(visit(0,0),0);
      assert.ok(visit(3065,388)>2500);
      assert.ok(scene.getObjectByName('Puente del arroyo de las Cabrillas'));
      scene.updateMatrixWorld(true);
      const down=(x:number,z:number)=>new T.Raycaster(new T.Vector3(x,4,z),new T.Vector3(0,-1,0));
      const bed=(x:number,z:number)=>down(x,z).intersectObject(scene).filter(hit=>
        hit.object instanceof T.Mesh && hit.object.geometry.hasAttribute('channel'));
      for(const [x,z] of [[3065,388.69],[3052,391.0268],[3079,388.0122],[2734.8,475.035]]){
        const waterHits=bed(x,z);
        assert.ok(waterHits.length>0 && waterHits.every(hit=>hit.point.y<(x<2800?-2:-3)));
      }
      assert.equal(bed(2694.9,491.3).length,0);
      const deck=scene.getObjectByName('Calle Cabrilla · paso y carril bici')!;
      const ribbon=down(3061.92,387.91).intersectObject(deck).map(hit=>hit.point.y);
      assert.equal(ribbon.filter(y=>y>.13).length,1);
      assert.ok(ribbon.some(y=>y<-.34));
      assert.ok(down(2933.94,422.99).intersectObject(deck)[0].point.y>.16);
      assert.ok(visit(6172,3040)>50);
      assert.equal(scene.getObjectByName('Puente del arroyo de las Cabrillas'),undefined);
      assert.ok(visit(shore[0]*.1,shore[1]*.1)>500);
      assert.ok(visit(-128,4244)>50);
      assert.ok(visit(3065,388)>2500);
    } finally {water.dispose();water.dispose();}
    assert.equal(scene.children.length,0);
  }
});
