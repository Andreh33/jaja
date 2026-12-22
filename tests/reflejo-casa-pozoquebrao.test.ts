import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { cal, fachadaPozo } from '../src/components/reflejo/vega/casa-pozoquebrao';
import { roofDistance, roofHeight, roofPoints } from '../src/components/reflejo/vega/cubiertas';
import { type Valley } from '../src/components/reflejo/vega/data';
import { facades } from '../src/components/reflejo/vega/facades';
import { fabric, frontage, wallPaint } from '../src/components/reflejo/vega/geometry';
import { foundations } from '../src/components/reflejo/vega/solid';

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const rows=Object.values(data.tiles).flatMap(tile=>tile[0]).filter(row=>[16759,16760,16761].includes(row[4]));
const fronts=frontage(rows,data);

test('Pozoquebrao · cuatro vidrios altos, rejas, voladizo y garaje al lado derecho del carril bici',()=>{
  assert.equal(rows.length,3);
  assert.equal(fronts.length,4);
  for (const mobile of [true,false]) for (const f of fronts) {
    const parts=fachadaPozo(f,mobile);
    assert.ok(parts.some(p=>p.code===2 && p.h===.65));
    const panes=parts.filter(p=>p.code===30);
    if (f.shellId===16761) {
      assert.equal(panes.filter(p=>p.y>3 && p.h>3*p.w).length,4);
      assert.equal(panes.filter(p=>p.y<3 && p.x>2.8).length,1);
    } else if (f.shellId===16759) {
      assert.equal(panes.filter(p=>p.w>.95).length,2);
    } else if (f.edgeId===1) {
      assert.equal(panes.length,2);
      assert.ok(parts.some(p=>p.z===1.4 && p.h>1.4 && p.y-p.h/2>2.8));
    } else {
      assert.equal(panes.length,0);
      assert.ok(parts.some(p=>p.w===4.5 && p.x-p.w/2>1 && p.h>2.4));
    }
  }
});

test('Pozoquebrao · tres umbrales transitables y las tres azoteas sin caballete invisible',()=>{
  const ground=new Ground([]), solids=foundations(data,ground), body=bodyAt();
  const doors=fronts.filter(f=>f.threshold);
  assert.equal(doors.length,3);
  const scene=new T.Scene(), material=new T.MeshBasicMaterial({side:T.DoubleSide});
  const shell=fabric([rows,[]],material,data.places).body;
  scene.add(shell);
  try {
    for (const mobile of [true,false]) {
      const details=facades(fronts,mobile);
      scene.add(details);
      scene.updateMatrixWorld(true);
      for (const f of doors) {
        const s=Math.sin(f.yaw), c=Math.cos(f.yaw);
        const row=rows.find(r=>r[4]===f.shellId)!;
        solids.focus(f.x,f.z);
        for (let i=-12;i<=12;i++) {
          body.x=f.x+i*s/10;
          body.z=f.z+i*c/10;
          body.y=ground.surfaceHeight(body.x,body.z,0);
          assert.ok(ground.safe(body,true));
        }
        for (const offset of [-.32,0,.32]) for (const y of [.35,1.55,2.01]) {
          const eye=new T.Vector3(f.x+s+offset*c,y,f.z+c-offset*s);
          const ray=new T.Raycaster(eye,new T.Vector3(-s,0,-c),0,1.8);
          assert.equal(ray.intersectObject(scene,true).length,0,'Puerta '+f.shellId);
        }
        assert.deepEqual(wallPaint(row),{col:cal,brick:false});
        assert.equal(roofPoints(row),undefined);
        const p=new T.Vector3(f.x-2*s,f.h+4,f.z-2*c), down=new T.Vector3(0,-1,0);
        const hit=new T.Raycaster(p,down).intersectObject(scene,true)[0];
        assert.ok(Math.abs(hit.distance-4)<.001);
        assert.ok(Math.abs(roofHeight(row,p.x,p.z)-f.h)<.001);
        assert.ok(Math.abs(roofDistance(row,p,down,8)-4)<.001);
      }
      scene.remove(details);
      details.traverse(m=>{
        if (m instanceof T.InstancedMesh) {
          m.dispose(); m.geometry.dispose(); m.material.dispose();
        }
      });
    }
  } finally { solids.dispose(); shell.geometry.dispose(); material.dispose(); }
});
