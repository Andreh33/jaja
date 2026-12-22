import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { getValley } from '../src/components/reflejo/vega/data';
import { loadTerrain } from '../src/components/reflejo/vega/altimetry';
import { contours } from '../src/components/reflejo/vega/contours';
import { fabric } from '../src/components/reflejo/vega/geometry';
import { cabrillas } from '../src/components/reflejo/vega/cauces-cabrillas';
import { cabrillasLevel, channelStart } from '../src/components/reflejo/vega/cabrillas-lecho';

test('Cabrillas · el STOP pisa asfalto continuo y el recorte de la boca del tubo queda cerrado',async()=>{
  const previous=globalThis.fetch;
  globalThis.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
  try { await Promise.all([loadTerrain(),getValley()]); } finally { globalThis.fetch=previous; }
  const data=await getValley(), terrain=contours(new T.Scene(),true);
  const lanes=Object.values(data.tiles).flatMap(tile=>tile[1]).filter(([x,z,a,b])=>
    Math.min(x,a)<309000 && Math.max(x,a)>302000 && Math.min(z,b)<41200 && Math.max(z,b)>35400);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const roads=fabric([[],lanes],mat,data.places).body;
  function grade(mesh:T.Mesh) {
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+terrain.relativeRise(p.getX(i),p.getZ(i)));
    mesh.geometry.computeBoundingSphere();
  }
  try {
    for(let n=0;n<45;n++)terrain.update(3048.878,383.949,n/30);
    grade(roads);
    const branch=cabrillas(true,{value:0});
    const mesh=branch.group.children[0] as T.Mesh;
    grade(mesh);
    const {position:p,coat}=mesh.geometry.attributes;
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.1);
    let count=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      if(coat.getX(i)!==6 || x<3054 || x>3059.7 || z<381.7 || z>386)continue;
      ray.ray.origin.set(x,1,z);
      const surfaces=ray.intersectObject(mesh);
      const asphalt=surfaces.find(hit=>coat.getX(hit.face!.a)===7);
      assert.ok(asphalt);
      const slabs=ray.intersectObject(roads)[0];
      if(slabs)assert.ok(asphalt.point.y>slabs.point.y+.004);
      const clearance=p.getY(i)-asphalt.point.y;
      assert.ok(clearance>.004 && clearance<.021);
      const level=cabrillasLevel(x,z,0);
      assert.ok(level && Math.abs(level+terrain.relativeRise(x,z)-asphalt.point.y)<.005);
      count++;
    }
    assert.ok(count>60);
    branch.dispose();

    for(let n=0;n<45;n++)terrain.update(2739.856,479.966,100+n/30);
    const mouth=cabrillas(false,{value:0});
    const culvert=mouth.group.children[0] as T.Mesh;
    grade(culvert);
    const camera=new T.PerspectiveCamera(63,928/516,.04,600);
    camera.position.set(2739.856,2.4,479.966);
    camera.lookAt(2730,.6,486);
    camera.updateMatrixWorld(true);
    // Screen-space samples in the former opening between the deck and banks.
    for(const [x,y] of [[748,377],[785,397],[819,420],[811,411],[843,439],[860,472]]){
      const look=new T.Raycaster();
      look.setFromCamera(new T.Vector2(x/464-1,1-y/258),camera);
      const contact=look.intersectObject(culvert)[0];
      assert.ok(contact && contact.point.x>=channelStart-.01 && contact.point.y> -1.5);
    }
    mouth.dispose();
  } finally {terrain.dispose();roads.geometry.dispose();mat.dispose();}
});
