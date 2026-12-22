import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { model } from '../src/components/reflejo/paseantes/model';
import { motion } from '../src/components/reflejo/paseantes/motion';
import { joint } from '../src/components/reflejo/paseantes/rig';
import { loadTerrain } from '../src/components/reflejo/vega/altimetry';
import { contours } from '../src/components/reflejo/vega/contours';
import { getValley, marketPlot } from '../src/components/reflejo/vega/data';
import { mercadona } from '../src/components/reflejo/vega/mercadona';
import { stroll, walksNear } from '../src/components/reflejo/vega/promenade';
import { railStops } from '../src/components/reflejo/vega/rail-stops';
import { shoppingBags } from '../src/components/reflejo/vega/shopping-bags';
import { foundations } from '../src/components/reflejo/vega/solid';

// Displace vertices before interpolation, just as the terrain shader does.
// A height lookup at the query point alone misses long, unsplit asphalt faces.
function surface(root: T.Object3D, rise: (x: number, z: number) => number) {
  root.updateMatrixWorld(true);
  const mesh = root.children.find(m => m instanceof T.Mesh && !(m instanceof T.InstancedMesh) &&
    m.geometry.attributes.coat) as T.Mesh;
  const { position, normal } = mesh.geometry.attributes, ix = mesh.geometry.index!;
  const cells = new Map<number, T.Triangle[]>(), cell = (x: number) => Math.floor(x/4);
  const vertex = (i: number) => {
    const v = new T.Vector3().fromBufferAttribute(position, ix.getX(i)).applyMatrix4(mesh.matrixWorld);
    v.y += rise(v.x,v.z);
    return v;
  };
  for (let i=0; i<ix.count; i+=3) {
    const j = ix.getX(i);
    if (normal.getY(j)<.96 || position.getY(j)<.015 || position.getY(j)>.18) continue;
    const t = new T.Triangle(vertex(i),vertex(i+1),vertex(i+2));
    const {min,max} = new T.Box3().setFromPoints([t.a,t.b,t.c]);
    for (let x=cell(min.x); x<=cell(max.x); x++) for (let z=cell(min.z); z<=cell(max.z); z++) {
      const key=x*10000+z;
      if (!cells.has(key)) cells.set(key,[]);
      cells.get(key)!.push(t);
    }
  }
  const ray = new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)), hit = new T.Vector3();
  return (v:T.Vector3) => {
    let y = -Infinity;
    ray.origin.set(v.x,30,v.z);
    for (const t of cells.get(cell(v.x)*10000+cell(v.z))??[])
      if (ray.intersectTriangle(t.a,t.b,t.c,false,hit)) y=Math.max(y,hit.y);
    return v.y+rise(v.x,v.z)-y;
  };
}

test('Contacto de neumáticos, peatones y bolsas con las mallas reales de Montijo',async()=>{
  const previous = globalThis.fetch;
  globalThis.fetch = async p => new Response(readFileSync('public'+String(p).split('?')[0]));
  try { await Promise.all([loadTerrain(),getValley()]); } finally { globalThis.fetch=previous; }
  const data = await getValley(), ground = new Ground([]), solids=foundations(data,ground);
  const bagsRoot = new T.Group(), bags = shoppingBags(bagsRoot,2);
  const bag = bagsRoot.children[0] as T.InstancedMesh, bp = bag.geometry.attributes.position;
  const v = new T.Vector3(), m = new T.Matrix4(), [cx,cz] = marketPlot.at;
  try {
    for (const mobile of [true,false]) {
      const terrain=contours(new T.Scene(),mobile), texture=new T.Texture();
      const station=railStops(mobile,{value:0}).children.find(m=>m.name==='Estación de Montijo')!;
      const market=mercadona(mobile,texture);
      market.position.set(cx,0,cz);
      for (const root of [station,market]) {
        const {x,z}=root.position;
        solids.focus(x,z);
        for (let t=0;t<45;t++) terrain.update(x,z,t/30+(root===station?0:100),0);
        const gap=surface(root,terrain.relativeRise);
        const cars=root.children.find(m=>m instanceof T.InstancedMesh && m.geometry.attributes.coat) as T.InstancedMesh;
        const {position:p,coat}=cars.geometry.attributes;
        assert.equal(cars.count,root===market?63:5);
        for (let i=0;i<cars.count;i++) {
          const contacts=[Infinity,Infinity,Infinity,Infinity];
          cars.getMatrixAt(i,m);
          m.premultiply(cars.matrixWorld);
          for (let k=0;k<p.count;k++) {
            if (coat.getX(k)!==3 || p.getY(k)>.146) continue;
            const side=(p.getX(k)<0?0:1)+(p.getZ(k)<0?0:2);
            contacts[side]=Math.min(contacts[side],gap(v.fromBufferAttribute(p,k).applyMatrix4(m)));
          }
          for (const d of contacts) assert.ok(Math.abs(d)<.01,root.name+' · rueda '+i+' · '+d);
        }
        if (root!==market) continue;
        const paths=walksNear(data,ground,{x,z},65).filter(p=>/^(market|arcade)\//.test(p.key));
        assert.equal(paths.length,4);
        for (const [i,path] of paths.entries()) {
          const id=i+65, body=bodyAt();
          const person={id,body,scale:.994+.081*Math.sin(id*2.849),yaw:0,speed:0,distance:0,talk:0,look:0,stunned:false};
          const proxy:Ground=Object.create(ground);
          proxy.footHeight=()=>body.y;
          const fig=motion(proxy,person), shape=model(id%8,0);
          const {position,joint:bone}=shape.attributes;
          const shoes=[];
          for (let k=0;k<position.count;k++)
            if (bone.getX(k)===joint.leftFoot || bone.getX(k)===joint.rightFoot) shoes.push(k);
          for (let j=0;j<125;j++) {
            const t=j*.55;
            stroll(path,t,person);
            body.y=ground.surfaceHeight(body.x,body.z,0);
            fig.update(1/6,t,0);
            let d=Infinity;
            for (const k of shoes) d=Math.min(d,gap(v.fromBufferAttribute(position,k).applyMatrix4(fig.rig[bone.getX(k)])));
            assert.ok(Math.abs(d)<.012,path.key+' · suela '+d);
            bags.begin(); bags.draw(person,fig.rig,t); bags.end();
            assert.equal(bag.count,1);
            bag.getMatrixAt(0,m);
            for (let k=0;k<bp.count;k++) if (bp.getY(k)<-.41)
              assert.ok(gap(v.fromBufferAttribute(bp,k).applyMatrix4(m))>.12,path.key+' · bolsa');
          }
          shape.dispose();
        }
      }
      texture.dispose();
      terrain.dispose();
    }
  } finally { bags.dispose(); solids.dispose(); }
});
